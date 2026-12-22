import { createGameDevice } from 'platform-client/device';
import {
	createDeviceStore,
	createHttpApi,
	download,
	type Collection,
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
	let library = $state.raw<Collection[] | null>(null);
	let practice = $state.raw<Practice | null>(null);
	let session: SessionController | undefined;

	function stopPractice() {
		if (!practice) return;
		session?.exit();
		for (const card of practice.cards) {
			if (card.media?.image) URL.revokeObjectURL(card.media.image);
			if (card.media?.audio) URL.revokeObjectURL(card.media.audio);
		}
		practice = null;
	}

	const client = createGameDevice({
		game: 'wordys-game',
		identity,
		tracking,
		store,
		clear() {
			stopPractice();
			library = null;
		},
		async update(transfer) {
			const { grant, signal } = transfer;
			const result = await download(transfer, content, playable);
			if (signal.aborted) return result;
			if (result.ok) library = result.value.collections;
			else if (result.reason !== 'forbidden') {
				const saved = await store.cache(grant);
				if (!saved.ok) return saved;
				if (!signal.aborted) library = saved.value?.collections ?? null;
			}
			return result;
		}
	});

	function prepare(collection: Collection) {
		const allowed = client.access();
		if (!allowed || !library?.includes(collection)) return false;
		stopPractice();
		const content = { id: collection.id, revision: collection.data.revision };
		const record = client.capture({ gameId: 'wordys-game', skillId: 'spelling', content });
		const source: PracticeSource = { allowed, record: record ?? (async () => false) };
		const cards = assignmentCards(collection, (blob) => URL.createObjectURL(blob));
		if (!cards.length) return false;
		practice = { cards, source, key: JSON.stringify(content) };
		return true;
	}

	function connect(owner: SessionController) {
		session = owner;
		const close = client.connect();
		return () => {
			close();
			session = undefined;
		};
	}

	const { status } = client;
	return {
		get loaded() {
			return status.loaded;
		},
		get connected() {
			return status.connected;
		},
		get nickname() {
			return status.nickname;
		},
		get tracking() {
			return status.tracking;
		},
		get code() {
			return status.code;
		},
		get expiresAt() {
			return status.expiresAt;
		},
		get issue() {
			return status.issue;
		},
		get download() {
			return status.download;
		},
		get delivery() {
			return status.delivery;
		},
		get busy() {
			return status.busy;
		},
		get writing() {
			return status.writing;
		},
		get pending() {
			return status.pending;
		},
		get shellReady() {
			return status.shellReady;
		},

		get collections() {
			return library?.filter((c) => c.data.items.some((item) => item.type === 'word'));
		},
		get practice() {
			return practice;
		},
		setTracking: status.setTracking,
		disconnect: status.disconnect,
		pair: status.pair,
		claim: status.claim,
		refresh: status.refresh,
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
