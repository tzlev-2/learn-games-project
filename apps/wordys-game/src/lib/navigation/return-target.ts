import { type } from 'arktype';
import { err, ok, type Result } from 'learn-booster-kit';

export interface RouteError {
	kind: 'invalid-route' | 'invalid-return-target';
}
const routeId = type('string > 0').narrow((value) => !/[\u0000-\u0020\u007f/\\?#]/u.test(value));
const routeParts = type('string[]');

/** פענוח יחיד של המזהים; query נשאר שלם ומנוהל ב-URLSearchParams. */
export function parseLocalRoute(
	pathname: string
): Result<{ kind: 'home' | 'select' | 'game'; ids: string[] }, RouteError> {
	if (pathname === '/') return ok({ kind: 'home', ids: [] });
	let segments: string[];
	try {
		segments = pathname.split('/').slice(1).map(decodeURIComponent);
	} catch {
		return err({ kind: 'invalid-route' });
	}
	const parsed = routeParts(segments);
	if (parsed instanceof type.errors) return err({ kind: 'invalid-route' });
	const [kind, ...ids] = parsed;
	if (
		(kind !== 'select' && kind !== 'game') ||
		(kind === 'game' && ids.length !== 2) ||
		ids.length > 2 ||
		ids.some((id) => routeId(id) instanceof type.errors)
	)
		return err({ kind: 'invalid-route' });
	return ok({ kind, ids });
}

/** יעד מקומי ברשימה סגורה; אין redirect חיצוני או לולאת ניהול. */
export function parseReturnTarget(raw: unknown, origin: string): Result<string, RouteError> {
	if (
		typeof raw !== 'string' ||
		!raw.startsWith('/') ||
		raw.startsWith('//') ||
		/[\\\u0000-\u0020\u007f]/u.test(raw)
	)
		return err({ kind: 'invalid-return-target' });
	try {
		const url = new URL(raw, origin);
		if (url.origin !== origin || url.hash || parseLocalRoute(url.pathname).isErr())
			return err({ kind: 'invalid-return-target' });
		// קידוד של slash/backslash/control בתוך מזהה אינו דרך לעקוף allowlist.
		const decoded = decodeURIComponent(raw);
		if (/[\\\u0000-\u001f\u007f]/u.test(decoded)) return err({ kind: 'invalid-return-target' });
		return ok(url.pathname + url.search);
	} catch {
		return err({ kind: 'invalid-return-target' });
	}
}

/** היעד כבר מאומת אצל הקורא; פרמטרים קיימים בנתיב נשמרים. */
export function adminLink(path: string, returnTarget: string): string {
	const url = new URL(path, 'https://wordys.invalid');
	url.searchParams.set('returnUrl', returnTarget);
	return url.pathname + url.search;
}
export function selectionLink(shelfId: string, boxId: string): string {
	return `/select/${encodeURIComponent(shelfId)}/${encodeURIComponent(boxId)}`;
}
