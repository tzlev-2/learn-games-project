import {
	createDeviceStore,
	createHttpApi,
	download,
	deliver,
	grantActive,
	sameGrant,
	type Collection,
	type Connection,
	type Challenge,
	type Grant,
	type ContentApi,
	type DeviceApi,
	type TrackingApi,
	type DeviceStore
} from 'platform-client';
import type { PracticeSource, SessionController } from '$lib/game/session-controller.svelte';
import { assignmentCards } from '$lib/game/assignment';
import type { SessionCard } from '$lib/game/session-types';

interface Providers {
	identity: DeviceApi;
	content: ContentApi;
	tracking: TrackingApi;
	store: DeviceStore;
}
interface Practice {
	cards: SessionCard[];
	source: PracticeSource;
	key: string;
}

async function playable(blob: Blob, kind: 'audio' | 'image') {
	try {
		if (kind === 'image') {
			const image = await createImageBitmap(blob);
			image.close();
		} else {
			const context = new OfflineAudioContext(1, 1, 44100);
			await context.decodeAudioData(await blob.arrayBuffer());
		}
		return true;
	} catch {
		return false;
	}
}

export const assignedPath = '/game/device/current?paired=1';

export function createPracticeDevice({ identity, content, tracking, store }: Providers) {
	let current = $state.raw<Connection | null>(null);
	let challenge = $state.raw<Challenge | null>(null);
	let library = $state.raw<Collection[] | null>(null);
	let practice = $state.raw<Practice | null>(null);
	let issue = $state<'pair' | 'waiting' | 'expired' | 'revoked' | 'storage' | null>(null);
	let downloadState = $state<'idle' | 'loading' | 'offline' | 'failed' | 'ready'>('idle');
	let delivery = $state<'idle' | 'sending' | 'offline' | 'failed' | 'gap' | 'conflict'>('idle');
	let pending = $state(0);
	let writing = $state(0);
	let busy = $state(false);
	let shellReady = $state(false);
	let controller = new AbortController();
	let session: SessionController | undefined;
	let channel: BroadcastChannel | undefined;
	let timer: ReturnType<typeof setTimeout>;
	let retry: ReturnType<typeof setTimeout>;
	let queued = false;

	function stopPractice() {
		if (!practice) return;
		session?.exit();
		for (const card of practice.cards) {
			if (card.media?.image) URL.revokeObjectURL(card.media.image);
			if (card.media?.audio) URL.revokeObjectURL(card.media.audio);
		}
		practice = null;
	}
	function reset() {
		controller.abort();
		controller = new AbortController();
		clearTimeout(timer);
		clearTimeout(retry);
		stopPractice();
		library = current = challenge = null;
		issue = null;
		downloadState = delivery = 'idle';
		busy = queued = false;
		writing = pending = 0;
		return controller.signal;
	}
	async function disconnect(reason: typeof issue = null) {
		const previous = current?.grant;
		const signal = reset();
		issue = reason;
		if (!previous) return;
		const removed = await store.choose(previous, null);
		if (signal.aborted) return;
		if (removed.ok) channel?.postMessage('changed');
		else issue = 'storage';
	}
	function scheduleExpiry(deadline: number) {
		clearTimeout(timer);
		const remaining = deadline - Date.now();
		if (remaining <= 0) void disconnect('expired');
		else timer = setTimeout(() => scheduleExpiry(deadline), Math.min(remaining, 2147483647));
	}
	function allowed(grant: Grant) {
		return current && sameGrant(current.grant, grant) && grantActive(grant, Date.now());
	}
	async function count(grant: Grant, signal: AbortSignal) {
		const result = await store.count(grant);
		if (signal.aborted) return;
		if (result.ok) pending = result.value;
		else issue = 'storage';
	}

	async function sync() {
		if (!current?.tracking || !allowed(current.grant)) return;
		if (delivery === 'sending') {
			queued = true;
			return;
		}
		const { grant } = current;
		const { signal } = controller;
		if (!navigator.onLine) {
			delivery = 'offline';
			return;
		}
		delivery = 'sending';
		const result = await deliver({ identity, store, grant, signal }, tracking);
		if (signal.aborted) return;
		if (!result.ok && result.reason === 'forbidden') return disconnect('revoked');
		delivery = result.ok
			? 'idle'
			: result.reason === 'gap' || result.reason === 'conflict'
				? result.reason
				: result.reason === 'storage'
					? 'offline'
					: 'failed';
		await count(grant, signal);
		if (!signal.aborted && queued) {
			queued = false;
			if (result.ok) void sync();
		}
	}
	async function refresh() {
		if (!current || downloadState === 'loading') return;
		const { grant } = current;
		const { signal } = controller;
		if (!allowed(grant)) return disconnect('expired');
		downloadState = 'loading';
		await count(grant, signal);
		if (signal.aborted) return;
		// בחזרה לרשת כל מסלול מאמת מחדש את ההרשאה לפני טעינה או שידור.
		if (current.tracking && pending > 0) void sync();
		if (navigator.onLine) {
			const result = await download({ identity, store, grant, signal }, content, playable);
			if (signal.aborted) return;
			if (!result.ok && result.reason === 'forbidden') return disconnect('revoked');
			if (result.ok) {
				library = result.value.collections;
				downloadState = 'ready';
				return;
			}
			downloadState = result.reason === 'storage' ? 'offline' : 'failed';
		} else downloadState = 'offline';
		const saved = await store.cache(grant);
		if (signal.aborted) return;
		if (!saved.ok) {
			issue = 'storage';
			return;
		}
		library = saved.value?.collections ?? null;
	}
	async function restore() {
		const signal = reset();
		busy = true;
		const result = await store.active();
		if (signal.aborted) return;
		busy = false;
		if (!result.ok) {
			issue = 'storage';
			return;
		}
		current = result.value;
		if (!current) return;
		if (current.grant.expiresAt !== null) scheduleExpiry(current.grant.expiresAt);
		if (!signal.aborted) await refresh();
	}
	async function save(next: Connection) {
		const { signal } = controller;
		busy = true;
		const result = await store.choose(current?.grant ?? null, next);
		if (signal.aborted) return;
		busy = false;
		if (!result.ok) {
			issue = 'storage';
			return;
		}
		channel?.postMessage('changed');
		await restore();
	}
	async function pair() {
		if (current || busy) return;
		const signal = reset();
		busy = true;
		const result = await identity.start(signal);
		if (signal.aborted) return;
		busy = false;
		if (!result.ok) {
			issue = 'pair';
			return;
		}
		challenge = result.value;
		scheduleExpiry(challenge.expiresAt);
	}
	async function claim() {
		if (!challenge || busy) return;
		const { signal } = controller;
		busy = true;
		const result = await identity.claim(challenge, signal);
		if (signal.aborted) return;
		busy = false;
		if (result.ok) {
			clearTimeout(timer);
			challenge = null;
			await save({ schemaVersion: 2, grant: result.value, tracking: false });
			// הדפדפן רשאי לדחות את בקשת האחסון המתמיד גם אחרי שהצימוד נשמר בהצלחה.
			if (result.value.expiresAt === null && allowed(result.value)) {
				void navigator.storage?.persist?.().catch(() => false);
			}
		} else issue = result.reason === 'pending' ? 'waiting' : 'pair';
	}

	function prepare(collection: Collection) {
		if (!current || !library?.includes(collection) || !allowed(current.grant)) return false;
		stopPractice();
		const { grant, tracking: enabled } = current;
		const { signal } = controller;
		const activity = {
			gameId: 'wordys-game',
			skillId: 'spelling',
			content: { id: collection.id, revision: collection.data.revision }
		};
		const source: PracticeSource = {
			allowed: () => !signal.aborted && !!allowed(grant),
			async record(events) {
				if (!enabled || !source.allowed()) return false;
				writing++;
				const saved = await store.append(grant, activity, events);
				if (signal.aborted) return false;
				writing--;
				if (!saved.ok) {
					issue = 'storage';
					return false;
				}
				await count(grant, signal);
				if (signal.aborted) return true;
				clearTimeout(retry);
				retry = setTimeout(() => void sync(), 250);
				return true;
			}
		};
		const cards = assignmentCards(collection, (blob) => URL.createObjectURL(blob));
		if (!cards.length) return false;
		practice = { cards, source, key: JSON.stringify(activity.content) };
		return true;
	}
	function connect(owner: SessionController) {
		session = owner;
		if ('BroadcastChannel' in window) {
			channel = new BroadcastChannel('wordys-device');
			channel.onmessage = ({ data }) => {
				if (data === 'changed') void restore();
			};
		}
		if ('serviceWorker' in navigator) {
			void navigator.serviceWorker.ready.then(() => {
				shellReady = true;
			});
		}
		void restore();
		function resume() {
			if (!document.hidden && current) void refresh();
		}
		function offline() {
			if (current) downloadState = 'offline';
		}
		window.addEventListener('online', resume);
		window.addEventListener('offline', offline);
		window.addEventListener('pageshow', resume);
		document.addEventListener('visibilitychange', resume);
		const poll = setInterval(resume, 30000);
		return () => {
			reset();
			session = undefined;
			channel?.close();
			clearInterval(poll);
			window.removeEventListener('online', resume);
			window.removeEventListener('offline', offline);
			window.removeEventListener('pageshow', resume);
			document.removeEventListener('visibilitychange', resume);
			void store.close();
		};
	}
	return {
		get connected() {
			return !!current;
		},
		get nickname() {
			return current?.grant.nickname;
		},
		get tracking() {
			return current?.tracking ?? false;
		},
		get collections() {
			return library?.filter((c) => c.data.items.some((item) => item.type === 'word'));
		},
		get code() {
			return challenge?.code;
		},
		get expiresAt() {
			return challenge?.expiresAt ?? current?.grant.expiresAt;
		},
		get issue() {
			return issue;
		},
		get download() {
			return downloadState;
		},
		get delivery() {
			return delivery;
		},
		get busy() {
			return busy;
		},
		get writing() {
			return writing;
		},
		get pending() {
			return pending;
		},
		get shellReady() {
			return shellReady;
		},
		get practice() {
			return practice;
		},
		setTracking: (enabled: boolean) =>
			current && !busy ? save({ ...current, tracking: enabled }) : undefined,
		disconnect: () => disconnect(),
		pair,
		claim,
		refresh,
		connect,
		prepare,
		stopPractice
	};
}

const api = createHttpApi();
export const device = createPracticeDevice({
	identity: api,
	content: api,
	tracking: api,
	store: createDeviceStore()
});
