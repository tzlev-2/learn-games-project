import type { ConfigOverrides, MediaError } from 'learn-booster-kit';

interface SaveTexts {
	invalid: string;
	storageError: string;
	conflict: string;
}

/** הודעת שמירה לפי סוג הכשל האמיתי, במקום הודעת "לא ניתן לשמור" כללית. */
export function saveErrorMessage(kind: string, text: SaveTexts): string {
	if (kind === 'validation') return text.invalid;
	if (kind === 'conflict') return text.conflict;
	return text.storageError;
}

/** שינוי שמחליף את מקור הסרטונים — רק אז בודקים שהמקור החדש נטען. */
export function changesVideoSource(patch: ConfigOverrides): boolean {
	return (
		patch.rewardType === 'video' ||
		patch.video?.source !== undefined ||
		patch.video?.googleDriveFolderUrl !== undefined
	);
}

/** פירוט השגיאה כפי שהתקבלה, כולל הודעת הדפדפן כשיש. */
export function mediaErrorDetail(error: MediaError): string {
	const cause = error.cause;
	const inner =
		cause instanceof Error
			? cause.message
			: cause && typeof cause === 'object' && 'summary' in cause
				? String((cause as { summary: unknown }).summary)
				: '';
	return inner && inner !== error.summary ? `${error.summary} (${inner})` : error.summary;
}
