import { fail, id, ok, type Result } from 'learning-platform';
import {
  maxUploadBytes,
  privateResource,
  readMetadata,
  type MediaDocument,
  type MediaStore,
  type PrivateResource
} from '../../../learning-platform/src/media';

const maxHeader = 2048;
export const maxObjectBytes = 4 + maxHeader + maxUploadBytes;
type Bytes = Uint8Array<ArrayBuffer>;

interface Objects {
  create(name: string, bytes: Bytes): Promise<Result<boolean>>;
  read(name: string): Promise<Result<Bytes>>;
  remove(name: string): Promise<Result<boolean>>;
}

// הקידומת מסמנת את מבנה המעטפת הפיזית. מזהה הסביבה הוא ASCII מאומת.
function objectName(workspaceId: string, ref: PrivateResource) {
  const workspace = btoa(workspaceId).replaceAll('/', '_').replaceAll('+', '-').replaceAll('=', '');
  return `media-v1/${workspace}/${ref.key}/${ref.version}`;
}

async function versionOf(bytes: Bytes) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// גרסת המשאב כוללת את הכותרת והקובץ יחד. אין חלון שבו ניתן לקבל רק אחד מהם.
function pack({ metadata, bytes }: MediaDocument): Bytes | null {
  if (!readMetadata(metadata).ok || bytes.length !== metadata.size) return null;
  const header = new TextEncoder().encode(JSON.stringify(metadata));
  if (header.length > maxHeader) return null;
  const object = new Uint8Array(4 + header.length + bytes.length);
  new DataView(object.buffer).setUint32(0, header.length);
  object.set(header, 4);
  object.set(bytes, 4 + header.length);
  return object;
}

function unpack(
  object: Bytes,
  workspaceId: string,
  resource: PrivateResource
): Result<MediaDocument> {
  if (object.length < 4 || object.length > maxObjectBytes) return fail('corrupt');
  const length = new DataView(object.buffer, object.byteOffset).getUint32(0);
  if (!length || length > maxHeader || length + 4 >= object.length) return fail('corrupt');
  try {
    const header = new TextDecoder('utf-8', { fatal: true }).decode(object.subarray(4, length + 4));
    const result = readMetadata(JSON.parse(header));
    if (!result.ok) return fail('corrupt');
    const metadata = result.value;
    const bytes = object.subarray(4 + length);
    if (
      metadata.workspaceId !== workspaceId ||
      metadata.key !== resource.key ||
      metadata.size !== bytes.length
    )
      return fail('corrupt');
    return ok({ metadata, bytes });
  } catch {
    return fail('corrupt');
  }
}

/** מעטפת אחת לשני הספקים. קריאה אינה משנה את המקור גם במקרה של שגיאה. */
export function mediaStore(objects: Objects): MediaStore {
  return {
    async remove(workspaceId, resource) {
      if (!id.allows(workspaceId) || !privateResource.allows(resource)) return fail('invalid');
      try {
        return await objects.remove(objectName(workspaceId, resource));
      } catch {
        return fail('storage');
      }
    },
    async create(document) {
      try {
        const bytes = pack(document);
        if (!bytes) return fail('invalid');
        const ref: PrivateResource = {
          provider: 'private',
          key: document.metadata.key,
          version: await versionOf(bytes)
        };
        const written = await objects.create(objectName(document.metadata.workspaceId, ref), bytes);
        if (!written.ok) return written;
        return written.value ? ok(ref) : fail('conflict');
      } catch {
        return fail('storage');
      }
    },
    async read(workspaceId, resource) {
      if (!id.allows(workspaceId) || !privateResource.allows(resource)) return fail('invalid');
      try {
        const object = await objects.read(objectName(workspaceId, resource));
        if (!object.ok) return object;
        const decoded = unpack(object.value, workspaceId, resource);
        if (!decoded.ok) return decoded;
        if ((await versionOf(object.value)) !== resource.version) return fail('corrupt');
        return decoded;
      } catch {
        return fail('storage');
      }
    }
  };
}
