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
import { ok } from 'learning-platform';
import { defaultCollections, defaultEdition, isDefault } from 'learning-platform/defaults';
import type { PracticeSource, SessionController } from '$lib/game/session-controller.svelte';
import { assignmentCards } from '$lib/game/assignment';
import { defaultAssets, saveDefaults, visibleShelves } from '$lib/game/default-practice';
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
	/** המסך שממנו נפתח התרגול, ואליו חוזרים ביציאה. */
	back: string;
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
	let attempt = 0;

	const collections = $derived(
		library?.filter((c) => c.data.items.some((item) => item.type === 'word'))
	);
	const shelves = $derived(visibleShelves(collections ?? []));
	const assigned = $derived(
		collections?.filter(({ id }) => !defaultCollections.some((ready) => ready.id === id)) ?? []
	);

	// האוספים המוכנים כלולים במשחק. אין צורך להוריד כל אחד מהם מהשרת.
	const editions: ContentApi = {
		...content,
		async read(grant, signal, ref) {
			const edition = defaultEdition(ref);
			return edition ? ok(edition) : content.read(grant, signal, ref);
		}
	};

	const wanted = $derived((library ?? []).filter(({ id }) => isDefault(id)));
	const wantedKey = $derived(wanted.map(({ id }) => id).join());
	let savedKey = $state<string>();
	let saving: { key: string; abort: AbortController } | undefined;
	let retryAt = 0;

	/** התרגול זמין מיד. התמונות וההקלטות של האוספים המוכנים נשמרות ברקע. */
	async function saveMedia() {
		const key = wantedKey;
		if (key === savedKey || key === saving?.key || Date.now() < retryAt) return;
		saving?.abort.abort();
		const task = (saving = { key, abort: new AbortController() });
		const complete = await saveDefaults(wanted, task.abort.signal);
		if (saving !== task) return;
		saving = undefined;
		if (complete) savedKey = key;
		else retryAt = Date.now() + 600_000;
	}

	function show(next: Collection[] | null) {
		library = next;
		if (next) void saveMedia();
	}

	function stopPractice() {
		attempt++;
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
			saving?.abort.abort();
			saving = undefined;
			library = null;
		},
		async update(transfer) {
			const { grant, signal } = transfer;
			const result = await download(transfer, editions, playable);
			if (signal.aborted) return result;
			if (result.ok) show(result.value.collections);
			else if (result.reason !== 'forbidden') {
				const saved = await store.cache(grant);
				if (!saved.ok) return saved;
				if (!signal.aborted) show(saved.value?.collections ?? null);
			}
			return result;
		}
	});

	/** מחזיר שקר כשאין הרשאה, או כשהתרגול בוטל בזמן שהקבצים נטענו. */
	async function prepare(id: string, back = '/select') {
		const allowed = client.access();
		const collection = collections?.find((c) => c.id === id);
		if (!allowed || !collection) return false;
		stopPractice();
		const current = attempt;
		const assets = isDefault(id) ? await defaultAssets(collection) : collection.assets;
		if (current !== attempt || !allowed()) return false;
		const content = { id, revision: collection.data.revision };
		const record = client.capture({ gameId: 'wordys-game', skillId: 'spelling', content });
		const source: PracticeSource = { allowed, record: record ?? (async () => false) };
		const cards = assignmentCards({ ...collection, assets }, (blob) => URL.createObjectURL(blob));
		practice = { cards, source, key: JSON.stringify(content), back };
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
		get offlineReady() {
			return status.shellReady && savedKey === wantedKey;
		},

		get collections() {
			return collections;
		},
		/** אוספים שהמורה הקצה. הם מוצגים לפני המדפים המוכנים. */
		get assigned() {
			return assigned;
		},
		get shelves() {
			return shelves;
		},
		get practice() {
			return practice;
		},
		setTracking: status.setTracking,
		disconnect: status.disconnect,
		pair: status.pair,
		claim: status.claim,
		refresh() {
			retryAt = 0;
			return status.refresh();
		},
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
