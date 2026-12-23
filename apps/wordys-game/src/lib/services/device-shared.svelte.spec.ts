import { expect, it, vi } from 'vitest';
import { createGameDevice, createLetterDevice } from 'platform-client/device';
import {
	connectionFor,
	createDeviceStore,
	createHttpApi,
	letters,
	target,
	type DeviceApi,
	type TrackingApi
} from 'platform-client';

const info = { workspaceId: 'w', learnerId: 'l', deviceId: 'd', expiresAt: null, nickname: 'test' };
const grant = { ...info, token: 'test-device-credential' };
const event = {
	id: 'e1',
	session: 'practice',
	at: 123,
	type: 'question.attempt',
	data: {
		question: 'q1',
		target: 'a',
		selected: 'b',
		attempt: 1,
		elapsedMs: 120,
		correct: false,
		board: '["a","b"]',
		boardVersion: 1,
		voice: true,
		grid: '2x3'
	}
};
const wordys = {
	gameId: 'wordys-game',
	skillId: 'spelling',
	content: { id: 'list', revision: 1 }
} as const;
const unavailable: TrackingApi = { send: async () => ({ ok: false, reason: 'storage' }) };

it('restores a cold start before verification and cancels capture on revocation in another tab', async () => {
	const name = 'device-' + crypto.randomUUID();
	const store = createDeviceStore(name);
	const second = createDeviceStore(name);
	const initial = connectionFor(grant, true);
	expect((await store.choose(null, initial)).ok).toBe(true);
	await store.setTracking(grant, letters.gameId, 0, true);
	await store.cache(grant, { schemaVersion: 1, ...target(grant), collections: [] });

	let release!: () => void;
	const wait = new Promise<void>((resolve) => {
		release = resolve;
	});
	let revoked = false;
	const identity: DeviceApi = {
		start: async () => ({ ok: false, reason: 'invalid' }),
		preview: async () => ({ ok: false, reason: 'invalid' }),
		claim: async () => ({ ok: false, reason: 'invalid' }),
		verify: async () => {
			await wait;
			return revoked ? { ok: false, reason: 'forbidden' } : { ok: true, value: info };
		}
	};
	const device = createGameDevice({ game: letters.gameId, identity, store, tracking: unavailable });
	const words = createGameDevice({
		game: wordys.gameId,
		identity,
		store: second,
		tracking: unavailable
	});
	const close = device.connect();
	const finish = words.connect();
	try {
		await vi.waitFor(() => expect(device.status.loaded && words.status.loaded).toBe(true));
		expect(device.status.download).toBe('loading');
		const save = device.capture(letters);
		expect(device.capture(wordys)).toBeUndefined();
		expect(await save?.([event])).toBe(true);
		release();
		await vi.waitFor(() => expect(words.status.download).toBe('ready'));
		await words.status.setTracking(false);
		await device.status.refresh();
		expect(device.status.tracking).toBe(true);
		expect(await save?.([{ ...event, id: 'e2' }])).toBe(true);
		expect(device.status.pending).toBe(2);
		expect(words.status.pending).toBe(0);
		expect(words.capture(wordys)).toBeUndefined();

		// אין הודעת ערוץ בין הפעולות. עסקת השמירה עצמה חייבת לזהות בחירה שהתיישנה.
		await second.setTracking(grant, letters.gameId, 1, false);
		await second.setTracking(grant, letters.gameId, 2, true);
		expect(await save?.([{ ...event, id: 'late' }])).toBe(false);
		expect(device.status.issue).toBeNull();
		const recent = device.capture(letters);
		expect(recent).toBeDefined();
		expect(await store.count(grant, letters.gameId)).toEqual({ ok: true, value: 2 });

		// גם לשונית שאין לה מעקב פעיל מפנה את הנתונים של שתי הפעילויות.
		revoked = true;
		await words.status.refresh();
		await vi.waitFor(() => expect(device.status.connected).toBe(false));
		expect(words.status.issue).toBe('revoked');
		expect(device.status.issue).toBe('revoked');
		expect(await recent?.([event])).toBe(false);
		expect(await store.active()).toEqual({ ok: true, value: null });
	} finally {
		release();
		close();
		finish();
		indexedDB.deleteDatabase(name);
	}
});

it('pairs the letter client without content, retries the same batch and disconnects both games', async () => {
	const name = 'device-' + crypto.randomUUID();
	const open = indexedDB.open.bind(indexedDB);
	const redirect = vi
		.spyOn(indexedDB, 'open')
		.mockImplementation((id, version) => open(id === 'learn-games-device' ? name : id, version));
	const posts: string[] = [];
	const unexpected: string[] = [];
	const original = globalThis.fetch;
	const respond = (value: unknown) => Response.json({ ok: true, value });
	const fake: typeof fetch = async (input, init) => {
		const path = String(input);
		if (!path.startsWith('/v1/')) return original(input, init);
		if (path === '/v1/pairings')
			return respond({
				code: '12345678',
				claimToken: 'test-pairing-credential',
				expiresAt: Date.now() + 300000
			});
		if (path === '/v1/pairings/claim') return respond(grant);
		if (path === '/v1/device') return respond(info);
		if (path === '/v1/workspaces/w/learners/l/sessions/practice/events') {
			posts.push(String(init?.body));
			if (posts.length === 1) return new Response(null, { status: 503 });
			return respond({ accepted: 0, duplicates: 1, nextSequence: 2 });
		}
		unexpected.push(path);
		return new Response(null, { status: 404 });
	};
	vi.stubGlobal('fetch', fake);
	const device = createLetterDevice();
	const api = createHttpApi();
	const peer = createGameDevice({
		game: 'wordys-game',
		identity: api,
		tracking: api,
		store: createDeviceStore()
	});
	const close = device.connect();
	const finish = peer.connect();
	try {
		await vi.waitFor(() => expect(device.loaded && peer.status.loaded).toBe(true));
		expect(device.capture()).toBeUndefined();
		await device.pair();
		expect(device.code).toBe('12345678');
		await device.claim();
		await vi.waitFor(() => expect(peer.status.connected).toBe(true));
		expect(device.nickname).toBe(info.nickname);
		expect(device.capture()).toBeUndefined();
		await peer.status.setTracking(true);
		await device.refresh();
		expect(device.tracking).toBe(false);
		await device.setTracking(true);
		const save = device.capture();
		expect(await save?.([event])).toBe(true);
		await vi.waitFor(() => expect(device.delivery).toBe('offline'));
		expect(device.pending).toBe(1);
		await device.refresh();
		await vi.waitFor(() => expect(device.pending).toBe(0));
		expect(posts).toHaveLength(2);
		expect(posts[0]).toBe(posts[1]);
		expect(JSON.parse(posts[0])).toEqual({
			schemaVersion: 1,
			...letters,
			events: [{ id: event.id, sequence: 1, type: event.type, at: event.at, data: event.data }]
		});
		expect(unexpected).toEqual([]);
		await peer.status.disconnect();
		await vi.waitFor(() => expect(device.connected).toBe(false));
		expect(await save?.([event])).toBe(false);
	} finally {
		close();
		finish();
		vi.unstubAllGlobals();
		redirect.mockRestore();
		indexedDB.deleteDatabase(name);
	}
});

it.each([
	['forbidden', 403, 'failed'],
	['conflict', 409, 'conflict'],
	['gap', 409, 'gap']
] as const)('isolates a %s response, then cancels on device denial', async (reason, code, issue) => {
	const name = 'device-' + crypto.randomUUID();
	const store = createDeviceStore(name);
	await store.choose(null, connectionFor(grant));
	await store.setTracking(grant, letters.gameId, 0, true);
	await store.append(grant, letters, [event], 1);
	await store.append(grant, letters, [{ ...event, id: 'later' }], 1);
	await store.append(grant, letters, [{ ...event, id: 'new', session: 'second' }], 1);
	let revoked = false;
	const requests: string[] = [];
	const api = createHttpApi(async (path) => {
		if (String(path) === '/v1/device') return Response.json({ ok: true, value: info });
		const session = String(path).split('/').at(-2)!;
		requests.push(session);
		if (revoked) return Response.json({ ok: false, reason: 'unauthorized' }, { status: 401 });
		if (session === 'practice')
			return Response.json({ ok: false, reason }, { status: code });
		return Response.json({ ok: true, value: { accepted: 1, duplicates: 0, nextSequence: 2 } });
	});
	const { status, connect } = createGameDevice({
		game: letters.gameId,
		store,
		identity: api,
		tracking: api
	});
	const close = connect();
	try {
		await vi.waitFor(() => expect(status.delivery).toBe(issue));
		expect(status.connected).toBe(true);
		expect(requests).toEqual(['practice', 'second']);
		expect(status.pending).toBe(2);
		revoked = true;
		await status.refresh();
		await vi.waitFor(() => expect(status.issue).toBe('revoked'));
		expect(await store.active()).toEqual({ ok: true, value: null });
	} finally {
		close();
		indexedDB.deleteDatabase(name);
	}
});

it('binds letter consent to one local profile and preserves it when Wordys changes', async () => {
	const name = 'device-' + crypto.randomUUID();
	const store = createDeviceStore(name);
	const identity: DeviceApi = {
		start: async () => ({ ok: false, reason: 'invalid' }),
		preview: async () => ({ ok: false, reason: 'invalid' }),
		claim: async () => ({ ok: false, reason: 'invalid' }),
		verify: async () => ({ ok: true, value: info })
	};
	let profile = 'first';
	const device = createGameDevice({
		game: letters.gameId,
		profile: () => profile,
		identity,
		store,
		tracking: unavailable
	});
	await store.choose(null, connectionFor(grant));
	const close = device.connect();
	try {
		await vi.waitFor(() => expect(device.status.loaded).toBe(true));
		await device.status.setTracking(true);
		const save = device.capture(letters);
		expect(save).toBeDefined();
		await store.setTracking(grant, 'wordys-game', 0, true);
		await device.status.refresh();
		expect(device.status.tracking).toBe(true);
		profile = 'second';
		expect(device.status.tracking).toBe(false);
		expect(device.status.otherProfile).toBe(true);
		expect(device.capture(letters)).toBeUndefined();
		expect(await save?.([event])).toBe(false);
		await device.status.setTracking(true);
		expect(device.status.tracking).toBe(true);
		expect(await save?.([event])).toBe(false);
		expect(await device.capture(letters)?.([event])).toBe(true);
		profile = 'first';
		expect(device.status.tracking).toBe(false);
	} finally {
		close();
		indexedDB.deleteDatabase(name);
	}
});
