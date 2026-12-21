import { describe, it, expect, afterEach } from 'vitest';
import { createLearningTracker } from 'learning-kit/tracker';
import { spelling } from 'learning-evaluators';
import {
	createDeviceStore,
	deliver,
	target,
	type Connection,
	type DeviceApi,
	type DeviceStore,
	type Envelope,
	type TrackingApi,
	type Transfer
} from 'platform-client';

const grant = {
	deviceId: 'device',
	workspaceId: 'workspace',
	learnerId: 'learner',
	token: 'synth-device-token-0000000000',
	nickname: 'sample',
	expiresAt: 1000
};
const connection: Connection = { schemaVersion: 2, grant, tracking: true };
const activity = {
	gameId: 'wordys-game',
	skillId: 'spelling',
	content: { id: 'words', revision: 4 }
};
const event = {
	id: 'e1',
	session: 'session',
	type: 'word.started',
	at: 10,
	data: { word: 'sample', beginner: false }
};
const identity: DeviceApi = {
	start: async () => ({ ok: false, reason: 'invalid' }),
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
			async (events) => (await store.append(grant, activity, events)).ok
		);
		const signal = { type: event.type, data: event.data };
		expect(await session.emitBatch(Array.from({ length: 1000 }, () => signal))).toBe(true);
		expect(await session.emitBatch([signal, signal])).toBe(true);
		expect(await store.count(grant)).toEqual({ ok: true, value: 11 });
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
		const transfer = (): Transfer => ({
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
			expect(await store.count(grant)).toEqual({ ok: true, value: 11 });
			await store.close();
			store = createDeviceStore(name, now);
		}
		expect(
			(await store.confirm(grant, attempts[0], { accepted: 1, duplicates: 0, nextSequence: 2 })).ok
		).toBe(false);
		mode = 'success';
		expect(await deliver(transfer(), destination)).toEqual({ ok: true, value: 1002 });
		for (const row of attempts.slice(1, 4)) expect(row).toEqual(attempts[0]);
		const events = attempts.slice(3).flatMap((row) => row.value.events);
		expect(events.map((e) => e.sequence)).toEqual(events.map((_, i) => i + 1));
		expect(new Set(events.map((e) => e.id)).size).toBe(1002);
		expect(await store.count(grant)).toEqual({ ok: true, value: 0 });
		await store.close();
		expect(await session.emit(signal)).toBe(true);
		const row = await store.first(grant);
		expect(row.ok && row.value?.value.events[0].sequence).toBe(1003);
	});
	it('isolates pending events on switch, rejects cross-context writes, disabled tracking and expired access', async () => {
		await setup();
		await store.append(grant, activity, [event]);
		await store.cache(grant, { schemaVersion: 1, ...target(grant), collections: [] });
		const other = { ...grant, workspaceId: 'other', deviceId: 'second' };
		await store.choose(grant, { ...connection, grant: other });
		expect(await store.count(other)).toEqual({ ok: true, value: 0 });
		expect(await store.cache(other)).toEqual({ ok: true, value: null });
		expect((await store.append(grant, activity, [event])).ok).toBe(false);
		expect((await store.cache(grant)).ok).toBe(false);
		expect((await store.choose(grant, null)).ok).toBe(false);
		await store.choose(other, { ...connection, tracking: false });
		expect((await store.append(grant, activity, [event])).ok).toBe(false);
		expect((await store.first(grant)).ok).toBe(false);
		await store.choose(grant, connection);
		const row = await store.first(grant);
		expect(row.ok && row.value?.value.content).toEqual(activity.content);
		expect(
			(await store.append(grant, { ...activity, content: { id: 'words', revision: 5 } }, [event]))
				.ok
		).toBe(false);
		time = 1000;
		expect((await store.cache(grant)).ok).toBe(false);
		expect((await store.append(grant, activity, [event])).ok).toBe(false);
		expect((await store.first(grant)).ok).toBe(false);
	});
	it('rejects future data without writes, even on disconnect', async () => {
		await setup();
		const key = [grant.workspaceId, grant.learnerId, grant.deviceId];
		await transaction((tx) => {
			tx.objectStore('library').put({ schemaVersion: 2 }, key);
			tx.objectStore('cursor').put({ schemaVersion: 2 }, [...key, event.session]);
			tx.objectStore('envelope').put({ schemaVersion: 2 }, [...key, event.session, 1]);
		});
		const future = { ok: false, reason: 'unsupported' };
		expect(await store.append(grant, activity, [event])).toEqual(future);
		expect(await store.first(grant)).toEqual(future);
		expect(
			await store.cache(grant, { schemaVersion: 1, ...target(grant), collections: [] })
		).toEqual(future);
		await transaction((tx) => {
			tx.objectStore('connection').put({ schemaVersion: 3 }, 'active');
		});
		expect(await store.choose(grant, null)).toEqual(future);
		expect(await store.active()).toEqual(future);
	});
	it('rolls back a failed local write including the cursor, and serializes concurrent input', async () => {
		await setup();
		const key = [grant.workspaceId, grant.learnerId, grant.deviceId, event.session, 1];
		await transaction((tx) => tx.objectStore('envelope').add(null, key));
		expect(await store.append(grant, activity, [event])).toEqual({ ok: false, reason: 'storage' });
		await transaction((tx) => tx.objectStore('envelope').delete(key));
		const writes = await Promise.all(
			[event, { ...event, id: 'e2' }].map((e) => store.append(grant, activity, [e]))
		);
		expect(writes).toEqual([
			{ ok: true, value: 1 },
			{ ok: true, value: 2 }
		]);
		await transaction((tx) => tx.objectStore('envelope').delete(key));
		expect(await store.first(grant)).toEqual({ ok: false, reason: 'gap', nextSequence: 1 });
	});
});
