import { readDocument } from 'learning-core/document';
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
  return readDocument(raw, metadataFormat);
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

/** רק מתאם התוכן שמתאם את הסרת ההפניות רשאי לבקש מחיקה. */
export interface MediaStore {
  create(document: MediaDocument): Promise<Result<PrivateResource>>;
  read(workspaceId: string, resource: Resource): Promise<Result<MediaDocument>>;
  remove(workspaceId: string, resource: Resource): Promise<Result<boolean>>;
}
