import { base } from '$app/paths';

/** מסלול אפליקציה נשאר באותו בסיס גם בבניית LG; אין שינוי לכתובת חיצונית. */
export function appPath(path: string): string {
	if (
		!base ||
		path === base ||
		path.startsWith(`${base}/`) ||
		!path.startsWith('/') ||
		path.startsWith('//')
	)
		return path;
	return `${base}${path}`;
}
export function localPath(path: string): string {
	return base && (path === base || path.startsWith(`${base}/`))
		? path.slice(base.length) || '/'
		: path;
}
