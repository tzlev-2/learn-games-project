import { describe, it, expect, afterEach } from 'vitest';
import { createLearningTracker } from 'learning-kit/tracker';
import { spelling } from 'learning-evaluators';
import {
	createDeviceStore,
	connectionFor,
	deliver,
	letters,
	target,
	type Connection,
	type DeviceApi,
	type DeviceStore,
	type Envelope,
	type TrackingApi
} from 'platform-client';

const grant = {
	deviceId: 'device',
	workspaceId: 'workspace',
	learnerId: 'learner',
	token: 'synth-device-token-0000000000',
	nickname: 'sample',
	expiresAt: 1000
};
const connection: Connection = connectionFor(grant, true);
const activity = {
	gameId: 'wordys-game',
	skillId: 'spelling',
	content: { id: 'words', revision: 4 }
} as const;
const game = activity.gameId;
const event = {
	id: 'e1',
	session: 'session',
	type: 'word.started',
	at: 10,
	data: { word: 'sample', beginner: false }
};
const letter = {
	id: 'e2',
	session: 'letters',
	type: 'question.attempt',
	at: 20,
	data: {
		question: 'q1',
		target: 'a',
		selected: 'b',
		correct: false,
		attempt: 1,
		elapsedMs: 200,
		grid: '2x3',
		boardVersion: 1,
		board: '["a","b"]',
		voice: true
	}
};
const identity: DeviceApi = {
	start: async () => ({ ok: false, reason: 'invalid' }),
	preview: async () => ({ ok: false, reason: 'invalid' }),
	claim: async () => ({ ok: false, reason: 'invalid' }),
	verify: async () => ({ ok: true, value: grant })
};
let serial = 0;
let name: string;
let store: DeviceStore;
let time = 42;
const now = () => time;
async function setup() {
	time = 42;
	name = 'wordys-test-' + crypto.randomUUID();
	store = createDeviceStore(name, now);
	expect(await store.choose(null, connection)).toEqual({ ok: true, value: connection });
}

async function transaction(action: (tx: IDBTransaction) => void) {
	const db = await new Promise<IDBDatabase>((resolve, reject) => {
		const r = indexedDB.open(name);
		r.onsuccess = () => resolve(r.result);
		r.onerror = () => reject(r.error);
	});
	const tx = db.transaction(['envelope', 'cursor', 'connection', 'library'], 'readwrite');
	const done = new Promise<void>((resolve, reject) => {
		tx.oncomplete = () => resolve();
		tx.onabort = () => reject(tx.error);
	});
	action(tx);
	await done;
	db.close();
}
afterEach(async () => {
	await store.close();
	indexedDB.deleteDatabase(name);
});

describe('device IndexedDB', () => {
	it('restores legacy choices and partially confirmed Wordys queues without enabling letters', async () => {
		await setup();
		const { session, ...fields } = event;
		const key = [grant.workspaceId, grant.learnerId, grant.deviceId, session];
		const stream = { schemaVersion: 1, ...target(grant), session };
		const value = { schemaVersion: 1, ...activity, events: [{ ...fields, sequence: 2 }] };
		for (const schemaVersion of [1, 2]) {
			await transaction((tx) => {
				tx.objectStore('connection').put({ schemaVersion, grant, tracking: true }, 'active');
				tx.objectStore('cursor').put({ ...stream, ...activity, written: 2, confirmed: 1 }, key);
				tx.objectStore('envelope').put({ ...stream, value }, [...key, 2]);
			});
			await store.close();
			expect(await store.active()).toEqual({ ok: true, value: connection });
			expect((await store.append(grant, letters, [letter], 0)).ok).toBe(false);
			const row = await store.first(grant, game, 0);
			expect(row.ok && row.value?.value).toEqual(value);
			if (!row.ok || !row.value) return;
			expect(
				await store.confirm(grant, row.value, { accepted: 0, duplicates: 1, nextSequence: 3 }, game)
			).toEqual({ ok: true, value: true });
			expect(await store.count(grant, game)).toEqual({ ok: true, value: 0 });
		}
	});

	it('serializes choices across tabs, checks revisions at append and isolates the two queues', async () => {
		await setup();
		const peer = createDeviceStore(name, now);
		try {
			const [words, alphabet] = await Promise.all([
				store.setTracking(grant, game, 0, false),
				peer.setTracking(grant, letters.gameId, 0, true)
			]);
			expect(words.ok && alphabet.ok).toBe(true);
			expect(await store.active()).toEqual({
				ok: true,
				value: {
					...connection,
					tracking: {
						[game]: { enabled: false, revision: 1 },
						[letters.gameId]: { enabled: true, revision: 1 }
					}
				}
			});
			expect(await store.setTracking(grant, game, 0, true)).toEqual({
				ok: false,
				reason: 'conflict'
			});
			await peer.setTracking(grant, game, 1, true);
			expect((await store.append(grant, activity, [event], 0)).ok).toBe(false);
			expect((await store.append(grant, activity, [event], 2)).ok).toBe(true);
			expect(await peer.append(grant, letters, [{ ...letter, session: event.session }], 1)).toEqual(
				{ ok: false, reason: 'conflict' }
			);
			expect((await peer.append(grant, letters, [letter], 1)).ok).toBe(true);
			expect(await store.count(grant, letters.gameId)).toEqual({ ok: true, value: 1 });
			expect(await store.count(grant, game)).toEqual({ ok: true, value: 1 });
			await peer.setTracking(grant, game, 2, false);
			expect((await store.first(grant, game, 2)).ok).toBe(false);
			const next = await store.first(grant, letters.gameId, 1);
			expect(next.ok && next.value?.value).toEqual({
				schemaVersion: 1,
				...letters,
				events: [
					{ id: letter.id, at: letter.at, type: letter.type, data: letter.data, sequence: 1 }
				]
			});
			if (!next.ok || !next.value) return;
			const ack = { accepted: 1, duplicates: 0, nextSequence: 2 };
			expect((await peer.confirm(grant, next.value, ack, game)).ok).toBe(false);
			expect((await peer.confirm(grant, next.value, ack, letters.gameId)).ok).toBe(true);
			expect(await store.count(grant, letters.gameId)).toEqual({ ok: true, value: 0 });
			expect(await store.count(grant, game)).toEqual({ ok: true, value: 1 });
		} finally {
			await peer.close();
		}
	});

	it('purges only the cancelled grant and blocks late cache, append and receipt writes', async () => {
		await setup();
		const library = { schemaVersion: 1 as const, ...target(grant), collections: [] };
		await store.cache(grant, library);
		await store.append(grant, activity, [event], 0);
		await store.setTracking(grant, letters.gameId, 0, true);
		await store.append(grant, letters, [letter], 1);
		const first = await store.first(grant, game, 0);
		expect(first.ok && first.value).toBeTruthy();
		if (!first.ok || !first.value) return;
		const other = { ...grant, learnerId: 'other' };
		const unrelated = [other.workspaceId, other.learnerId, other.deviceId];
		await transaction((tx) => {
			tx.objectStore('library').put({ ...library, ...target(other) }, unrelated);
			tx.objectStore('cursor').put('unrelated', [...unrelated, 's']);
			tx.objectStore('envelope').put('unrelated', [...unrelated, 's', 1]);
		});
		expect((await store.choose(grant, null)).ok).toBe(true);
		expect((await store.cache(grant, library)).ok).toBe(false);
		expect((await store.append(grant, letters, [letter], 1)).ok).toBe(false);
		expect(
			(
				await store.confirm(
					grant,
					first.value,
					{ accepted: 1, duplicates: 0, nextSequence: 2 },
					game
				)
			).ok
		).toBe(false);
		const keys: Record<string, IDBValidKey[]> = {};
		await transaction((tx) => {
			for (const name of tx.objectStoreNames) {
				const request = tx.objectStore(name).getAllKeys();
				request.onsuccess = () => {
					keys[name] = request.result;
				};
			}
		});
		expect(keys).toEqual({
			connection: [],
			library: [unrelated],
			cursor: [[...unrelated, 's']],
			envelope: [[...unrelated, 's', 1]]
		});
	});
	it('keeps the active grant and tracking choice after a year offline until disconnected', async () => {
		await setup();
		const permanent = { ...connection, grant: { ...grant, expiresAt: null } };
		await store.choose(grant, permanent);
		const library = { schemaVersion: 1 as const, ...target(grant), collections: [] };
		await store.cache(permanent.grant, library);
		await store.close();
		time += 365 * 86_400_000;
		store = createDeviceStore(name, now);
		expect(await store.active()).toEqual({ ok: true, value: permanent });
		expect(await store.cache(permanent.grant)).toEqual({ ok: true, value: library });
		await store.choose(permanent.grant, null);
		expect((await store.cache(permanent.grant)).ok).toBe(false);
	});
	it('keeps tracker events across both display limits and reopen, replays identical unconfirmed batches', async () => {
		await setup();
		const tracker = createLearningTracker({
			gameId: activity.gameId,
			skillId: activity.skillId,
			evaluator: spelling,
			learner: () => undefined,
			uid: () => String(++serial),
			now
		});
		const session = tracker.startEventSession(
			async (events) => (await store.append(grant, activity, events, 0)).ok
		);
		const signal = { type: event.type, data: event.data };
		expect(await session.emitBatch(Array.from({ length: 1000 }, () => signal))).toBe(true);
		expect(await session.emitBatch([signal, signal])).toBe(true);
		expect(await store.count(grant, game)).toEqual({ ok: true, value: 11 });
		const attempts: Envelope[] = [];
		let mode: 'gap' | 'conflict' | 'storage' | 'success' = 'gap';
		const destination: TrackingApi = {
			async send(_, __, row) {
				attempts.push(row);
				if (mode !== 'success') return { ok: false, reason: mode, nextSequence: 1 };
				const events = row.value.events;
				const replay = events[0].sequence === 1;
				return {
					ok: true,
					value: {
						accepted: replay ? 0 : events.length,
						duplicates: replay ? events.length : 0,
						nextSequence: events[events.length - 1].sequence + 1
					}
				};
			}
		};
		const transfer = () => ({
			game,
			revision: 0,
			grant,
			identity,
			signal: new AbortController().signal,
			store,
			now
		});
		for (const reason of ['gap', 'conflict', 'storage'] as const) {
			mode = reason;
			expect(await deliver(transfer(), destination)).toEqual({
				ok: false,
				reason,
				nextSequence: 1
			});
			expect(await store.count(grant, game)).toEqual({ ok: true, value: 11 });
			await store.close();
			store = createDeviceStore(name, now);
		}
		expect(
			(
				await store.confirm(
					grant,
					attempts[0],
					{ accepted: 1, duplicates: 0, nextSequence: 2 },
					game
				)
			).ok
		).toBe(false);
		mode = 'success';
		expect(await deliver(transfer(), destination)).toEqual({ ok: true, value: 1002 });
		for (const row of attempts.slice(1, 4)) expect(row).toEqual(attempts[0]);
		const events = attempts.slice(3).flatMap((row) => row.value.events);
		expect(events.map((e) => e.sequence)).toEqual(events.map((_, i) => i + 1));
		expect(new Set(events.map((e) => e.id)).size).toBe(1002);
		expect(await store.count(grant, game)).toEqual({ ok: true, value: 0 });
		await store.close();
		expect(await session.emit(signal)).toBe(true);
		const row = await store.first(grant, game, 0);
		expect(row.ok && row.value?.value.events[0].sequence).toBe(1003);
	});
	it('isolates pending events on switch, rejects cross-context writes, disabled tracking and expired access', async () => {
		await setup();
		await store.append(grant, activity, [event], 0);
		await store.cache(grant, { schemaVersion: 1, ...target(grant), collections: [] });
		const other = { ...grant, workspaceId: 'other', deviceId: 'second' };
		await store.choose(grant, { ...connection, grant: other });
		expect(await store.count(other, game)).toEqual({ ok: true, value: 0 });
		expect(await store.cache(other)).toEqual({ ok: true, value: null });
		expect((await store.append(grant, activity, [event], 0)).ok).toBe(false);
		expect((await store.cache(grant)).ok).toBe(false);
		expect((await store.choose(grant, null)).ok).toBe(false);
		await store.choose(other, connectionFor(grant));
		expect((await store.append(grant, activity, [event], 0)).ok).toBe(false);
		expect((await store.first(grant, game, 0)).ok).toBe(false);
		await store.setTracking(grant, game, 0, true);
		const row = await store.first(grant, game, 1);
		expect(row.ok && row.value?.value.content).toEqual(activity.content);
		expect(
			(
				await store.append(
					grant,
					{ ...activity, content: { id: 'words', revision: 5 } },
					[event],
					1
				)
			).ok
		).toBe(false);
		time = 1000;
		expect((await store.cache(grant)).ok).toBe(false);
		expect((await store.append(grant, activity, [event], 0)).ok).toBe(false);
		expect((await store.first(grant, game, 0)).ok).toBe(false);
	});
	it('rejects future data without writes, even on disconnect', async () => {
		await setup();
		const key = [grant.workspaceId, grant.learnerId, grant.deviceId];
		await transaction((tx) => {
			tx.objectStore('library').put({ schemaVersion: 2 }, key);
			tx.objectStore('cursor').put({ schemaVersion: 3 }, [...key, event.session]);
			tx.objectStore('envelope').put({ schemaVersion: 3 }, [...key, event.session, 1]);
		});
		const future = { ok: false, reason: 'unsupported' };
		expect(await store.append(grant, activity, [event], 0)).toEqual(future);
		expect(await store.first(grant, game, 0)).toEqual(future);
		expect(
			await store.cache(grant, { schemaVersion: 1, ...target(grant), collections: [] })
		).toEqual(future);
		await transaction((tx) => {
			tx.objectStore('connection').put({ schemaVersion: 5 }, 'active');
		});
		expect(await store.choose(grant, null)).toEqual(future);
		expect(await store.active()).toEqual(future);
	});
	it('rolls back a failed local write including the cursor, and serializes concurrent input', async () => {
		await setup();
		const key = [grant.workspaceId, grant.learnerId, grant.deviceId, event.session, 1];
		await transaction((tx) => tx.objectStore('envelope').add(null, key));
		expect(await store.append(grant, activity, [event], 0)).toEqual({
			ok: false,
			reason: 'storage'
		});
		await transaction((tx) => tx.objectStore('envelope').delete(key));
		const writes = await Promise.all(
			[event, { ...event, id: 'e2' }].map((e) => store.append(grant, activity, [e], 0))
		);
		expect(writes).toEqual([
			{ ok: true, value: 1 },
			{ ok: true, value: 2 }
		]);
		await transaction((tx) => tx.objectStore('envelope').delete(key));
		expect(await store.first(grant, game, 0)).toEqual({
			ok: false,
			reason: 'gap',
			nextSequence: 1
		});
	});
});
