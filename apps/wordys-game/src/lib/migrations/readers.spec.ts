import { describe, expect, it } from 'vitest';
import { type } from 'arktype';
import manifest from '../data/available-assets.json';
import { readDocument } from './document';
import {
	readImage,
	readManifest,
	readOldWords,
	readSelection,
	readShelves,
	readArchive
} from './readers';
import { readSettings, settingsHistory } from './settings-history';
import { decodeLocal } from './local-content';

describe('גרסאות מסמכים מקומיים', () => {
	it('מאמת מקור, כל יעד ביניים והגרסה האחרונה', () => {
		const source = Object.freeze({ schemaVersion: 1, showWord: false });
		const result = readSettings(source);
		expect(result.ok && result.value.wordDisplayMode).toBe('hidden');
		if (!result.ok) return;
		expect(readSettings(result.value)).toEqual({ ...result, from: 5 });
		expect(readSettings(source)).toEqual(result);
		expect(readDocument(source, { ...settingsHistory, steps: {} })).toEqual({
			ok: false,
			reason: 'missing_step'
		});
		for (const bad of [
			{ schemaVersion: 3, showWord: true },
			{ schemaVersion: 2, showWord: 'true' },
			null
		]) {
			expect(
				readDocument(source, {
					...settingsHistory,
					steps: { ...settingsHistory.steps, 1: () => bad }
				}).ok
			).toBe(false);
		}
		expect(
			readDocument(source, {
				...settingsHistory,
				steps: { ...settingsHistory.steps, 4: () => ({ schemaVersion: 5 }) }
			}).ok
		).toBe(false);
		const legacy = { schema: type('string[]'), upgrade: () => ({ schemaVersion: 1 }) };
		expect(
			readDocument([], {
				version: 1,
				schema: type({ schemaVersion: '1' }),
				legacy: [legacy, legacy]
			}).ok
		).toBe(false);
	});

	it('דוחה גרסה פגומה או עתידית גם אם שאר השדות מתאימים', () => {
		const image = { id: 'a', blob: new Blob(['x']), savedAt: 1 };
		const archive = {
			exportedAt: '2026-01-01T00:00:00.000Z',
			wordys_shelves: [],
			selections: {},
			images: []
		};
		for (const schemaVersion of [null, '1', 0, -1, 0.5, 2, 99]) {
			expect(readShelves({ schemaVersion, shelves: [] }).ok).toBe(false);
			expect(readSelection({ schemaVersion, ids: [] }).ok).toBe(false);
			expect(readImage({ ...image, schemaVersion }).ok).toBe(false);
			expect(readManifest({ ...manifest, schemaVersion }).ok).toBe(false);
			expect(readArchive({ ...archive, schemaVersion }).ok).toBe(false);
		}
		expect(readArchive(archive).ok).toBe(false);
		expect(readSelection({ ids: [] }).ok).toBe(false);
		expect(readShelves({ shelves: [] }).ok).toBe(false);
		expect(readImage({ ...image, schemaVersion: 9 })).toEqual({ ok: false, reason: 'future' });
		expect(readImage({ ...image, extra: true }).ok).toBe(false);
		expect(readImage({ ...image, blob: new Blob() }).ok).toBe(false);
		const legacyManifest: Partial<typeof manifest> = { ...manifest };
		delete legacyManifest.schemaVersion;
		expect(readManifest(legacyManifest)).toMatchObject({ ok: true, value: manifest });
	});

	it('מזהה פורמט לפי המפתח בלבד ושומר גם בחירה ריקה וכפילויות', () => {
		const values = Object.freeze(['gone', 'gone', '']);
		const selected = readSelection(values);
		expect(selected).toMatchObject({ ok: true, value: { schemaVersion: 1, ids: values } });
		if (selected.ok)
			expect(readSelection(selected.value)).toMatchObject({ ok: true, value: selected.value });
		expect(decodeLocal({ wordys_shelves: '[]', wordys_selection_a: '[]' })._unsafeUnwrap()).toEqual(
			{ shelves: [], selections: { wordys_selection_a: [] } }
		);
		expect(decodeLocal({ unrelated: '[]' }).isErr()).toBe(true);
		expect(readOldWords([{ id: 'a', word: 'word' }]).ok).toBe(false);
		expect(readOldWords({ schemaVersion: 1, shelves: [] }).ok).toBe(false);
		expect(readShelves([{ id: 'a', word: 'word', imageUrl: 'legacy' }]).ok).toBe(false);
	});
});
