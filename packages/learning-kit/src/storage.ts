import { get, update, del } from 'idb-keyval';
import {
	emptyHistory,
	HISTORY_VERSION,
	historySchema,
	migrateHistory,
	type History,
	type MigrationError,
	type Evaluator,
} from 'learning-core';

export interface LearningStorage {
	read(key: string): Promise<unknown>;
	update(key: string, transform: (raw: unknown) => unknown): Promise<void>;
	remove(key: string): Promise<void>;
}

export const indexedDbStorage: LearningStorage = { read: get, update, remove: del };

export function memoryStorage(): LearningStorage {
	const map = new Map<string, unknown>();
	return {
		async read(key) {
			return map.get(key);
		},
		async update(key, transform) {
			map.set(key, transform(map.get(key)));
		},
		async remove(key) {
			map.delete(key);
		},
	};
}

export type StorageFailure = MigrationError | 'storage';
export type HistoryAction = 'clear' | ((h: History) => History);
type Result = { ok: true; history: History } | { ok: false; reason: StorageFailure };

// חריגה פנימית עוצרת את פעולת העדכון לפני put גם כאשר טאב אחר החליף את הרשומה.
class BlockedRecord extends Error {
	constructor(readonly reason: MigrationError) {
		super(reason);
	}
}

export async function accessHistory(
	storage: LearningStorage,
	key: string,
	accepts: Evaluator['accepts'],
	action?: HistoryAction,
): Promise<Result> {
	function decode(raw: unknown) {
		if (raw === undefined) return { history: emptyHistory(), from: HISTORY_VERSION };
		const result = migrateHistory(raw);
		if (!result.ok) throw new BlockedRecord(result.reason);
		if (result.history.events?.some((e) => !accepts(e))) throw new BlockedRecord('invalid');
		return result;
	}
	try {
		if (!action) {
			const loaded = decode(await storage.read(key));
			if (loaded.from === HISTORY_VERSION) return { ok: true, history: loaded.history };
		}
		let saved: History | undefined;
		await storage.update(key, (raw) => {
			// בודקים שוב בתוך העסקה ולא מסתמכים על העותק מהקריאה המקדימה.
			const { history } = decode(raw);
			const next = action === 'clear' ? emptyHistory() : action ? action(history) : history;
			if (!historySchema.allows(next) || next.events?.some((e) => !accepts(e)))
				throw new BlockedRecord('invalid');
			saved = next;
			return next;
		});
		return saved ? { ok: true, history: saved } : { ok: false, reason: 'storage' };
	} catch (error) {
		return { ok: false, reason: error instanceof BlockedRecord ? error.reason : 'storage' };
	}
}

export function parse(raw: unknown): History | undefined {
	if (raw === undefined) return emptyHistory();
	const result = migrateHistory(raw);
	return result.ok ? result.history : undefined;
}
