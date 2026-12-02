import { describe, expect, it } from 'vitest';
import { defaultShelves } from '$lib/data/words';
import {
	applyContentChange,
	cloneShelves,
	decodeShelves,
	parseCardDraft,
	type Shelf
} from './content-model';
import { decodeSelection, parseCardQuery } from './selection';
import { auditAssetCoverage, decodeManifest } from './assets-model';
import manifest from '$lib/data/available-assets.json';

const sample: Shelf[] = [
	{
		id: 's',
		name: 'Shelf',
		coverBoxId: 'b',
		boxes: [
			{
				id: 'b',
				name: 'Box',
				coverCardId: 'a',
				cards: [
					{ id: 'a', word: 'A' },
					{ id: 'c', word: 'C' }
				]
			}
		]
	}
];
function freeze<T>(value: T): T {
	if (value && typeof value === 'object') {
		Object.freeze(value);
		for (const child of Object.values(value)) freeze(child);
	}
	return value;
}

describe('content boundaries and pure changes', () => {
	it('replays CRUD against frozen input and repairs only orphan covers', () => {
		const source = freeze(cloneShelves(sample));
		const before = JSON.stringify(source);
		const change = { kind: 'delete-card', shelfId: 's', boxId: 'b', cardId: 'a' } as const;
		const first = applyContentChange(source, change)._unsafeUnwrap();
		expect(first).toEqual(applyContentChange(source, change)._unsafeUnwrap());
		expect(first.removedCardIds).toEqual(['a']);
		expect(first.shelves[0].boxes[0].coverCardId).toBeUndefined();
		expect(first.shelves[0].coverBoxId).toBe('b');
		expect(first.shelves[0].boxes[0].cards).toEqual([{ id: 'c', word: 'C' }]);
		expect(JSON.stringify(source)).toBe(before);
		const removedBox = applyContentChange(source, {
			kind: 'delete-box',
			shelfId: 's',
			boxId: 'b'
		})._unsafeUnwrap();
		expect(removedBox.shelves[0].coverBoxId).toBeUndefined();
		expect(removedBox.removedCardIds).toEqual(['a', 'c']);
	});
	it('validates defaults and never shares mutable descendants', () => {
		const before = JSON.stringify(defaultShelves);
		const decoded = decodeShelves(defaultShelves)._unsafeUnwrap();
		expect(decoded.repaired).toBe(false);
		decoded.shelves[0].boxes[0].cards[0].word = 'changed';
		expect(JSON.stringify(defaultShelves)).toBe(before);
	});
	it('rejects malformed/future/duplicate persisted data', () => {
		for (const value of [
			null,
			2,
			{},
			[{ id: 's', name: 'S', boxes: 'bad' }],
			{ schemaVersion: 50, shelves: [] },
			[...sample, ...sample]
		])
			expect(decodeShelves(value).isErr()).toBe(true);
		expect(
			applyContentChange(sample, {
				kind: 'delete-card',
				shelfId: 's',
				boxId: 'b',
				cardId: 'missing'
			}).isErr()
		).toBe(true);
	});
	it('normalizes whitespace without removing visible characters or imposing length limits', () => {
		expect(parseCardDraft({ word: '  A-12   B  ' })._unsafeUnwrap().word).toBe('A-12 B');
		expect(parseCardDraft({ word: 'A'.repeat(1000) }).isOk()).toBe(true);
		for (const word of ['', '  ', '\u200bA', 'A\nB', '\u0000', '\u0301'])
			expect(parseCardDraft({ word }).isErr()).toBe(true);
	});
	it('keeps explicit empty, removed membership and corrupt selections distinct', () => {
		const box = sample[0].boxes[0];
		expect(decodeSelection(null, box)._unsafeUnwrap().ids).toEqual(['a', 'c']);
		expect(decodeSelection('[]', box)._unsafeUnwrap().ids).toEqual([]);
		expect(decodeSelection('["gone","a","a"]', box)._unsafeUnwrap()).toMatchObject({
			ids: ['a'],
			missingIds: ['gone']
		});
		for (const raw of ['oops', '{}', '[3]', 'null'])
			expect(decodeSelection(raw, box).isErr()).toBe(true);
		expect(parseCardQuery('', box)._unsafeUnwrap().ids).toEqual([]);
		expect(parseCardQuery('gone', box)._unsafeUnwrap().ids).toEqual([]);
	});
	it('audits all default ids without equating manifest coverage with image correctness', () => {
		const report = auditAssetCoverage(defaultShelves, decodeManifest(manifest)._unsafeUnwrap());
		expect(report.total).toBe(112);
		expect(report.covered).toHaveLength(43);
		expect(report.missing).toHaveLength(69);
		expect(report.missing.some((card) => card.id === 'plate')).toBe(true);
		expect(decodeManifest({ assets: {} }).isErr()).toBe(true);
	});
});
