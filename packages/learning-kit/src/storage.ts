import { get, update, del } from 'idb-keyval';
import { historySchema, type History } from 'learning-core';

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

export function parse(raw: unknown): History | undefined {
	if (raw === undefined) return { enabled: false, questions: [] };
	return historySchema.allows(raw) ? raw : undefined;
}
