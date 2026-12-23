/** הנתיבים בשני מקורות הדפדפן זהים בהרצה מקומית ובניסוי. */
export const letterBase = '/find-letter';

export type GameSite = 'worker' | 'portal';

/** בפורטל כל משחק יושב תחת הנתיב הקבוע שלו באתר המשחקים. */
export function gameLink(path: string, site: GameSite = 'worker') {
  if (path === '/wordys') return site === 'portal' ? '/games/wordys/select' : '/select';
  // דף החיבור בקישור נמצא רק בפורטל. האסימון נשאר אחרי # ואינו נשלח לשרת בהפניה.
  if (path === '/pair') return site === 'portal' ? '/pair' : undefined;
  if (path === letterBase || path === letterBase + '/')
    return site === 'portal' ? '/games/find-letter/' : letterBase + '/';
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
