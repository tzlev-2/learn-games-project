import { fail, ok, type Result } from '../contracts';
import { png, jpeg } from './images';
import { wav, mp3 } from './audio';
import { maxUploadBytes, readMetadata, type MediaDocument, type MediaMetadata } from './index';

type Origin = Pick<MediaMetadata, 'key' | 'workspaceId' | 'subject' | 'receivedAt'>;

const formats = {
  'image/png': png,
  'image/jpeg': jpeg,
  'audio/wav': wav,
  'audio/mpeg': mp3
} satisfies Record<MediaMetadata['mime'], (data: Uint8Array) => unknown>;

/** סוגים מדויקים בלבד, ללא פרמטרים או בחירת מפענח לפי שם הקובץ. */
export function supportedMime(mime: string | undefined): mime is keyof typeof formats {
  return mime !== undefined && Object.hasOwn(formats, mime);
}

/** אימות סוג וקלט לפני כתיבה. הסוג המוצהר בוחר מפענח ואינו מספיק בפני עצמו. */
export function prepareUpload(
  origin: Origin,
  mime: string,
  data: Uint8Array
): Result<MediaDocument> {
  if (data.length > maxUploadBytes) return fail('too_large');
  if (!supportedMime(mime)) return fail('invalid');
  const parsed = formats[mime](data);
  if (!parsed) return fail('invalid');
  const { bytes, ...properties } = parsed;
  const validated = readMetadata({
    ...origin,
    ...properties,
    schemaVersion: 1,
    scope: 'library',
    mime,
    size: bytes.length
  });
  return validated.ok ? ok({ metadata: validated.value, bytes }) : fail('invalid');
}
