import { type } from 'arktype';
import { err, ok, type Result, type ValidationError } from 'learn-booster-kit';
import type { Box } from './content-model';

const SelectionSchema = type('string[]');
export interface DecodedSelection {
	ids: string[];
	missingIds: string[];
	source: 'default' | 'explicit';
}

function membership(
	ids: readonly string[],
	box: Box,
	source: DecodedSelection['source']
): DecodedSelection {
	const unique = [...new Set(ids)];
	const members = new Set(box.cards.map((card) => card.id));
	return {
		ids: unique.filter((id) => members.has(id)),
		missingIds: unique.filter((id) => !members.has(id)),
		source
	};
}

/** מפתח חסר בלבד בוחר הכול; בחירה ריקה נשארת ריקה. */
export function decodeSelection(
	raw: string | null,
	box: Box
): Result<DecodedSelection, ValidationError> {
	if (raw === null)
		return ok(
			membership(
				box.cards.map((card) => card.id),
				box,
				'default'
			)
		);
	let value: unknown;
	try {
		value = JSON.parse(raw);
	} catch {
		return err({ kind: 'validation', summary: 'invalid-selection-json' });
	}
	const parsed = SelectionSchema(value);
	if (parsed instanceof type.errors) return err({ kind: 'validation', summary: parsed.summary });
	return ok(membership(parsed, box, 'explicit'));
}

/** הפרמטר כבר פוענח פעם אחת ע"י URLSearchParams; אין decode נוסף. */
export function parseCardQuery(
	raw: string | null,
	box: Box
): Result<DecodedSelection, ValidationError> {
	return raw === null
		? decodeSelection(null, box)
		: ok(membership(raw.split(',').filter(Boolean), box, 'explicit'));
}
