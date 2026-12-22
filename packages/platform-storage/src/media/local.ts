import { constants } from 'node:fs';
import { link, mkdir, open, rmdir, unlink } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fail, ok } from 'learning-platform';
import { maxObjectBytes, mediaStore } from './store';

function hasCode(error: unknown, code: string) {
  return error instanceof Error && 'code' in error && error.code === code;
}

/** ספרייה פרטית ייעודית מחוץ לשורש סטטי, במערכת קבצים שתומכת בקישור קשיח. */
export function localMediaStore(directory: string) {
  const root = resolve(directory);
  return mediaStore({
    async remove(name) {
      if (!directory.trim()) return fail('storage');
      const path = join(root, name);
      try {
        await unlink(path);
      } catch (error) {
        if (!hasCode(error, 'ENOENT')) return fail('storage');
      }
      // מסירים רק תיקיית מפתח ריקה, בלי לגעת בגרסאות אחרות.
      try {
        await rmdir(dirname(path));
      } catch (error) {
        if (!hasCode(error, 'ENOENT') && !hasCode(error, 'ENOTEMPTY')) return fail('storage');
      }
      return ok(true);
    },
    async create(name, bytes) {
      if (!directory.trim()) return fail('storage');
      const path = join(root, name);
      await mkdir(dirname(path), { recursive: true, mode: 0o700 });
      const tmp = path + '.' + crypto.randomUUID() + '.tmp';
      const file = await open(tmp, 'wx', 0o600);
      try {
        try {
          await file.writeFile(bytes);
          await file.sync();
        } finally {
          await file.close();
        }
        // קישור לקובץ סגור יוצר את השם הסופי בבת אחת, בלי לדרוס כותב מקביל.
        await link(tmp, path);
        return ok(true);
      } catch (error) {
        return hasCode(error, 'EEXIST') ? ok(false) : fail('storage');
      } finally {
        await unlink(tmp);
      }
    },
    async read(name) {
      if (!directory.trim()) return fail('storage');
      try {
        const file = await open(join(root, name), constants.O_RDONLY | constants.O_NOFOLLOW);
        try {
          const info = await file.stat();
          if (!info.isFile() || info.size > maxObjectBytes) return fail('corrupt');
          return ok(await file.readFile());
        } finally {
          await file.close();
        }
      } catch (error) {
        return hasCode(error, 'ENOENT') ? fail('not_found') : fail('storage');
      }
    }
  });
}
