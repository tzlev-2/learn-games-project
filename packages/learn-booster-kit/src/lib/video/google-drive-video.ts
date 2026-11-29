import { type } from 'arktype';
import { err, ok, type Result } from '../result';
import type { MediaError } from './media-result';
import type { DriveFile } from "../../types";
import { env } from "../config/env";

const key = env.VITE_GOOGLE_DRIVE_API_TOKEN ?? "";

if (!key) {
    console.error(
        '[learn-booster] VITE_GOOGLE_DRIVE_API_TOKEN חסר או לא מוגדר. ' +
        'קריאות ל-Google Drive API ייכשלו. הגדר את המשתנה בקובץ .env'
    );
}

const baseUrl = new URL('https://www.googleapis.com');

export const getVideoUrl = (fileId: string): string => {

    const url = new URL(baseUrl);

    url.pathname = '/drive/v3/files/' + fileId;

    url.searchParams.append('alt', 'media');
    url.searchParams.append('key', key);

    return url.toString();
};

const DriveFilesSchema = type({ files: type({ id: 'string', name: 'string', mimeType: 'string' }).array() });

export async function getFilesFromGDriveResult(folderId: string): Promise<Result<DriveFile[], MediaError>> {
    if (!key) return err({ kind: 'unavailable', summary: 'Drive API key unavailable' });
    if (!folderId || !/^[a-zA-Z0-9_-]+$/.test(folderId)) return err({ kind: 'invalid-source', summary: 'Invalid Drive folder id' });
    const url = new URL(baseUrl);
    url.pathname = '/drive/v3/files';
    url.searchParams.set('key', key);
    url.searchParams.set('q', `'${folderId}' in parents and trashed = false and mimeType contains 'video/'`);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);
    try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) return err({ kind: 'network', summary: `Drive HTTP ${response.status}` });
        const raw: unknown = await response.json();
        const checked = DriveFilesSchema(raw);
        if (checked instanceof type.errors) return err({ kind: 'invalid-source', summary: checked.summary });
        return ok(checked.files);
    } catch (cause) { return err({ kind: controller.signal.aborted ? 'timeout' : 'network', summary: 'Drive request failed', cause }); }
    finally { clearTimeout(timeout); }
}
export const getFilesFromGDrive = async (folderId: string): Promise<DriveFile[]> => {
    const result = await getFilesFromGDriveResult(folderId);
    return result.isOk() ? result.value : [];
};
export async function getFolderVideosUrlsResult(folderId: string): Promise<Result<string[], MediaError>> {
    const files = await getFilesFromGDriveResult(folderId);
    return files.map(items => items.map(file => getVideoUrl(file.id)));
}
export const getFolderVideosUrls = async (folderId: string): Promise<string[]> => {
    const result = await getFolderVideosUrlsResult(folderId);
    return result.isOk() ? result.value : [];
};

export function extractGoogleDriveFolderId(url: string): string {
    if (!url) return url;

    try {
        const urlObj = new URL(url);
        if (urlObj.hostname === 'drive.google.com') {
            const matches = url.match(/folders\/([a-zA-Z0-9-_]+)/);
            if (matches && matches[1]) {
                return matches[1];
            }
        }
    } catch {
        // אם ה-URL לא תקין, נחזיר את הערך המקורי
    }
    return url;
}
