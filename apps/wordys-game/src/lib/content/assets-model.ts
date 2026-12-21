import { err, ok, type Result, type ValidationError } from 'learn-booster-kit';
import type { Shelf } from './content-model';
import { readManifest } from '../migrations/readers';
import { ManifestV1 as ManifestSchema } from '../migrations/schemas/manifest-v1';
export { ManifestSchema };
export type AssetsManifest = typeof ManifestSchema.infer;
export function decodeManifest(input: unknown): Result<AssetsManifest, ValidationError> {
	const parsed = readManifest(input);
	return parsed.ok ? ok(parsed.value) : err({ kind: 'validation', summary: parsed.reason });
}
export interface AssetCoverage {
	total: number;
	covered: { id: string; word: string }[];
	missing: { id: string; word: string; shelfId: string; boxId: string }[];
}
/** מיפוי מניפסט בלבד, ללא טענה שהקבצים נטענים או תואמים למילה. */
export function auditAssetCoverage(
	shelves: readonly Shelf[],
	manifest: AssetsManifest
): AssetCoverage {
	const files = new Set(manifest.assets.images.files);
	const cards = shelves.flatMap((shelf) =>
		shelf.boxes.flatMap((box) =>
			box.cards.map((card) => ({ ...card, shelfId: shelf.id, boxId: box.id }))
		)
	);
	return {
		total: cards.length,
		covered: cards.filter((card) => files.has(`${card.id}.png`)),
		missing: cards.filter((card) => !files.has(`${card.id}.png`))
	};
}
