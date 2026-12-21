import { type } from 'arktype';
const AssetListSchema = type({ path: 'string', files: 'string[]' });
export const LegacyManifest = type({
	generatedOn: 'string',
	lastUpdatedOn: 'string',
	assets: {
		manifest: 'string[]',
		audio: AssetListSchema,
		images: AssetListSchema,
		ui_sounds: AssetListSchema
	}
});

export const ManifestV1 = LegacyManifest.merge({ schemaVersion: '1' });
