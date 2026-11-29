import { type } from 'arktype';
import { err, ok, type Result, type ValidationError } from 'learn-booster-kit';

export const CardSchema = type({ id: 'string > 0', word: 'string > 0' });
export const BoxSchema = type({
	id: 'string > 0',
	name: 'string > 0',
	cards: CardSchema.array(),
	'color?': 'string',
	'coverCardId?': 'string'
});
export const ShelfSchema = type({
	id: 'string > 0',
	name: 'string > 0',
	boxes: BoxSchema.array(),
	'color?': 'string',
	'coverBoxId?': 'string'
});
export const ShelvesSchema = ShelfSchema.array();
export type Card = typeof CardSchema.infer;
export type Box = typeof BoxSchema.infer;
export type Shelf = typeof ShelfSchema.infer;
export type ContentError =
	| ValidationError
	| { kind: 'missing-content'; id: string }
	| { kind: 'unsupported-version'; version: unknown };
export interface DecodedShelves {
	shelves: Shelf[];
	repaired: boolean;
	warnings: string[];
}

/** משכפל תוכן בלי לשתף מערכי ברירת מחדל או תמונת מצב קודמת. */
export function cloneShelves(shelves: readonly Shelf[]): Shelf[] {
	return shelves.map((shelf) => ({
		...shelf,
		boxes: shelf.boxes.map((box) => ({ ...box, cards: box.cards.map((card) => ({ ...card })) }))
	}));
}

/** מסיר רק הפניות שער יתומות; אינו בוחר שער חלופי בשם המורה. */
export function repairCoverReferences(shelves: readonly Shelf[]): Shelf[] {
	return shelves.map((shelf) => {
		const { coverBoxId, ...rest } = shelf;
		return {
			...rest,
			...(coverBoxId && shelf.boxes.some((box) => box.id === coverBoxId) ? { coverBoxId } : {}),
			boxes: shelf.boxes.map((box) => {
				const { coverCardId, ...boxRest } = box;
				return {
					...boxRest,
					cards: box.cards.map((card) => ({ ...card })),
					...(coverCardId && box.cards.some((card) => card.id === coverCardId)
						? { coverCardId }
						: {})
				};
			})
		};
	});
}

/** מאמת נתונים חיצוניים ומתקן רק הפניות שער על עותק. */
export function decodeShelves(input: unknown): Result<DecodedShelves, ContentError> {
	if (input && typeof input === 'object' && 'schemaVersion' in input) {
		return err({ kind: 'unsupported-version', version: input.schemaVersion });
	}
	const parsed = ShelvesSchema(input);
	if (parsed instanceof type.errors) return err({ kind: 'validation', summary: parsed.summary });
	const ids = new Set<string>();
	for (const shelf of parsed) {
		for (const item of [shelf, ...shelf.boxes, ...shelf.boxes.flatMap((box) => box.cards)]) {
			if (ids.has(item.id)) return err({ kind: 'validation', summary: 'duplicate-id' });
			ids.add(item.id);
			if ('word' in item && parseCardDraft({ word: item.word }).isErr())
				return err({ kind: 'validation', summary: 'invalid-word' });
			if (('word' in item ? item.word : item.name).trim().length === 0) {
				return err({ kind: 'validation', summary: 'empty-text' });
			}
		}
	}
	const shelves = repairCoverReferences(parsed);
	const repaired = parsed.some(
		(shelf, i) =>
			shelf.coverBoxId !== shelves[i].coverBoxId ||
			shelf.boxes.some((box, j) => box.coverCardId !== shelves[i].boxes[j].coverCardId)
	);
	return ok({ shelves, repaired, warnings: repaired ? ['orphan-cover'] : [] });
}

const DraftSchema = type({ word: 'string' });
/** מנרמל רווחים, ושומר סימנים גלויים ללא מגבלת אורך חדשה. */
export function parseCardDraft(input: unknown): Result<{ word: string }, ValidationError> {
	const parsed = DraftSchema(input);
	if (parsed instanceof type.errors) return err({ kind: 'validation', summary: 'invalid-word' });
	if (/[\p{Cc}\p{Cf}\p{Cs}]/u.test(parsed.word))
		return err({ kind: 'validation', summary: 'unsupported-character' });
	const word = parsed.word.trim().replace(/\s+/gu, ' ');
	if (!word || !/[\p{L}\p{N}\p{P}\p{S}]/u.test(word))
		return err({ kind: 'validation', summary: 'empty-word' });
	return ok({ word });
}

export type ContentChange =
	| { kind: 'add-shelf'; shelf: Shelf }
	| { kind: 'update-shelf'; shelfId: string; name: string; color?: string; coverBoxId?: string }
	| { kind: 'add-box'; shelfId: string; box: Box }
	| {
			kind: 'update-box';
			shelfId: string;
			boxId: string;
			name: string;
			color?: string;
			coverCardId?: string;
	  }
	| { kind: 'save-card'; shelfId: string; boxId: string; card: Card; existing: boolean }
	| { kind: 'delete-shelf'; shelfId: string }
	| { kind: 'delete-box'; shelfId: string; boxId: string }
	| { kind: 'delete-card'; shelfId: string; boxId: string; cardId: string };
export interface ContentCandidate {
	shelves: Shelf[];
	removedCardIds: string[];
}

/** כל פעולות העריכה טהורות וניתנות לשחזור מאותו קלט. */
export function applyContentChange(
	source: readonly Shelf[],
	change: ContentChange
): Result<ContentCandidate, ContentError> {
	let candidate = cloneShelves(source);
	if (change.kind === 'add-shelf') {
		candidate = [...candidate, { ...change.shelf, name: change.shelf.name.trim() }];
	} else {
		const shelf = candidate.find((item) => item.id === change.shelfId);
		if (!shelf) return err({ kind: 'missing-content', id: change.shelfId });
		if (change.kind === 'delete-shelf')
			candidate = candidate.filter((item) => item.id !== shelf.id);
		else if (change.kind === 'update-shelf') {
			shelf.name = change.name.trim();
			if (change.color !== undefined) shelf.color = change.color;
			if (change.coverBoxId !== undefined) shelf.coverBoxId = change.coverBoxId;
		} else if (change.kind === 'add-box')
			shelf.boxes = [...shelf.boxes, { ...change.box, name: change.box.name.trim() }];
		else {
			const box = shelf.boxes.find((item) => item.id === change.boxId);
			if (!box) return err({ kind: 'missing-content', id: change.boxId });
			if (change.kind === 'delete-box')
				shelf.boxes = shelf.boxes.filter((item) => item.id !== box.id);
			else if (change.kind === 'update-box') {
				box.name = change.name.trim();
				if (change.color !== undefined) box.color = change.color;
				if (change.coverCardId !== undefined) box.coverCardId = change.coverCardId;
			} else if (change.kind === 'delete-card') {
				if (!box.cards.some((card) => card.id === change.cardId))
					return err({ kind: 'missing-content', id: change.cardId });
				box.cards = box.cards.filter((card) => card.id !== change.cardId);
			} else {
				const draft = parseCardDraft(change.card);
				if (draft.isErr()) return err(draft.error);
				const exists = box.cards.some((card) => card.id === change.card.id);
				if (exists !== change.existing) return err({ kind: 'missing-content', id: change.card.id });
				const card = { id: change.card.id, word: draft.value.word };
				box.cards = exists
					? box.cards.map((item) => (item.id === card.id ? { ...item, word: card.word } : item))
					: [...box.cards, card];
			}
		}
	}
	const valid = decodeShelves(candidate);
	if (valid.isErr()) return err(valid.error);
	const remaining = new Set(
		valid.value.shelves.flatMap((shelf) =>
			shelf.boxes.flatMap((box) => box.cards.map((card) => card.id))
		)
	);
	return ok({
		shelves: valid.value.shelves,
		removedCardIds: source.flatMap((shelf) =>
			shelf.boxes.flatMap((box) =>
				box.cards.filter((card) => !remaining.has(card.id)).map((card) => card.id)
			)
		)
	});
}
