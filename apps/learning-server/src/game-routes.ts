/** הנתיבים בשני מקורות הדפדפן זהים בהרצה מקומית ובניסוי. */
export const letterBase = '/find-letter';

export function gameLink(path: string) {
  if (path === '/wordys') return '/select';
  if (path === letterBase || path === letterBase + '/') return letterBase + '/';
}

/** אין ברירת מחדל של HTML לקובץ חסר, לבקשת API או למשחק אחר. */
export function letterAsset(path: string) {
  if (!path.startsWith(letterBase + '/')) return;
  const file = path.slice(letterBase.length + 1);
  if (!file || /^(play|settings|assessment)\/?$/.test(file)) return 'index.html';
  if (['service-worker.js', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'].includes(file))
    return file;
  if (/^_app\/[\w./-]+$/.test(file) && !file.split('/').some((s) => !s || s === '.' || s === '..'))
    return file;
}
