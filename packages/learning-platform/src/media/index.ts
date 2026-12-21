import { allowed, library, type Result, type Scope } from '../contracts';
import { id, principal, type Principal, type Publication, type Resource } from '../schemas/v1';
import { metadataV1, privateResource } from './schemas/v1';

export { privateResource };
export const maxUploadBytes = 5 * 1024 * 1024;
export const metadataFormat = { version: 1, schema: metadataV1 } as const;
export type MediaMetadata = typeof metadataV1.infer;
export type MediaKind = 'image' | 'audio';
export type PrivateResource = typeof privateResource.infer;
export type MediaDocument = { metadata: MediaMetadata; bytes: Uint8Array<ArrayBuffer> };

/** אין מסמכי מדיה ישנים חסרי גרסה. כשל זיהוי אינו יוצר מסמך חדש. */
export function readMetadata(raw: unknown) {
  if (
    raw &&
    typeof raw === 'object' &&
    'schemaVersion' in raw &&
    typeof raw.schemaVersion === 'number' &&
    Number.isSafeInteger(raw.schemaVersion) &&
    raw.schemaVersion > metadataFormat.version
  )
    return { ok: false, reason: 'future' } as const;
  return metadataFormat.schema.allows(raw)
    ? ({ ok: true, value: raw, from: metadataFormat.version } as const)
    : ({ ok: false, reason: 'invalid' } as const);
}

/** רק קורא ספרייה רשאי לצרף ממנה קובץ ליעד שבסמכותו לפרסם. */
export function mayAttach(actor: Principal, target: Scope) {
  return (
    principal.allows(actor) &&
    (target.learnerId === '' || id.allows(target.learnerId)) &&
    allowed(actor, library(target.workspaceId), 'library.read') &&
    allowed(actor, target, target.learnerId ? 'content.publish' : 'library.publish')
  );
}

/** מוודא שהגרסה מופיעה באוסף האישי בתפקיד אחד מוגדר. */
export function referencedAs(content: Publication, ref: PrivateResource): MediaKind | undefined {
  const match = (other?: Resource) =>
    other?.provider === ref.provider && other.key === ref.key && other.version === ref.version;
  const image = content.items.some((item) => item.type === 'word' && match(item.image));
  const audio = content.items.some((item) => match(item.audio));
  if (image === audio) return undefined;
  return image ? 'image' : 'audio';
}

/** כתיבה בלבד של גרסה חדשה. התשובה לעולם אינה כוללת מיקום פיזי. */
export interface MediaStore {
  create(document: MediaDocument): Promise<Result<PrivateResource>>;
  read(workspaceId: string, resource: Resource): Promise<Result<MediaDocument>>;
}
