import { err, ok, type Result } from 'learn-booster-kit';

export interface ImageError {
	kind: 'image';
	reason: 'unavailable' | 'empty' | 'type' | 'decode' | 'dimensions' | 'cancelled' | 'timeout';
	cause?: unknown;
}
export interface ImageFacts {
	width: number;
	height: number;
}

/** מאמת עובדות פענוח ללא DOM או IO. */
export function validateImageFacts(facts: ImageFacts): Result<ImageFacts, ImageError> {
	return Number.isSafeInteger(facts.width) &&
		facts.width > 0 &&
		Number.isSafeInteger(facts.height) &&
		facts.height > 0
		? ok({ ...facts })
		: err({ kind: 'image', reason: 'dimensions' });
}

/** פענוח מקור נגיש לדפדפן; טעינה אינה הוכחה להתאמה הסמנטית של האיור. */
export function decodeImageUrl(
	url: string,
	signal?: AbortSignal
): Promise<Result<ImageFacts, ImageError>> {
	if (typeof Image === 'undefined')
		return Promise.resolve(err({ kind: 'image', reason: 'unavailable' }));
	if (signal?.aborted) return Promise.resolve(err({ kind: 'image', reason: 'cancelled' }));
	let image: HTMLImageElement;
	try {
		image = new Image();
	} catch (cause) {
		return Promise.resolve(err({ kind: 'image', reason: 'unavailable', cause }));
	}
	return new Promise((resolve) => {
		let settled = false;
		const finish = (result: Result<ImageFacts, ImageError>) => {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			signal?.removeEventListener('abort', cancel);
			image.onload = null;
			image.onerror = null;
			image.removeAttribute('src');
			resolve(result);
		};
		const cancel = () => finish(err({ kind: 'image', reason: 'cancelled' }));
		const timer = setTimeout(() => finish(err({ kind: 'image', reason: 'timeout' })), 15000);
		image.onload = () =>
			finish(validateImageFacts({ width: image.naturalWidth, height: image.naturalHeight }));
		image.onerror = (cause) => finish(err({ kind: 'image', reason: 'decode', cause }));
		signal?.addEventListener('abort', cancel, { once: true });
		try {
			image.src = url;
		} catch (cause) {
			finish(err({ kind: 'image', reason: 'decode', cause }));
		}
	});
}

/** MIME אינו מאשר תמונה: נדרש פענוח בפועל, וה-URL הזמני תמיד משתחרר. */
export async function decodeImage(
	blob: Blob,
	signal?: AbortSignal
): Promise<Result<ImageFacts, ImageError>> {
	if (!(blob instanceof Blob) || blob.size === 0) return err({ kind: 'image', reason: 'empty' });
	if (blob.type && !blob.type.startsWith('image/')) return err({ kind: 'image', reason: 'type' });
	let url: string;
	try {
		url = URL.createObjectURL(blob);
	} catch (cause) {
		return err({ kind: 'image', reason: 'unavailable', cause });
	}
	try {
		return await decodeImageUrl(url, signal);
	} finally {
		URL.revokeObjectURL(url);
	}
}
