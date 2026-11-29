import { defaultShelves } from '$lib/data/words';
import rawManifest from '$lib/data/available-assets.json';
import { decodeShelves } from './content-model';
import { auditAssetCoverage, decodeManifest } from './assets-model';

/** תוצר קריאה בלבד להשלמת המלאי; אינו מאשר התאמה סמנטית או רשת. */
export function auditDefaultAssets() {
	return decodeShelves(defaultShelves).andThen((content) =>
		decodeManifest(rawManifest).map((manifest) => auditAssetCoverage(content.shelves, manifest))
	);
}
