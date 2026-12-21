/** הקיט הוא מנוע השמע היחיד; תוצאת כשל מגיעה מהמנוע עצמו. */
import {
	getAssetUrl,
	getCardAudioUrl,
	getLetterAudioUrl,
	praiseAudioUrl
} from '$lib/services/assets';
import { language } from '$lib/services/language';
import {
	playAudioResult,
	speakTextResult,
	type AudioCompletion,
	type AudioError,
	type Result
} from 'learn-booster-kit';
import type { Occurrence, AssignedMedia } from '$lib/game/session-types';

export { playAudio } from 'learn-booster-kit';
export function speak(text: string, interrupt = true) {
	return speakTextResult(text, { interrupt, useFully: false });
}
/** שם האות מהקלטה; בלי הקלטה או בכשל — הקראת הדפדפן. */
async function playLetterResult(
	char: string,
	signal?: AbortSignal
): Promise<Result<AudioCompletion, AudioError>> {
	const src = getLetterAudioUrl(char);
	if (src) {
		const recorded = await playAudioResult(src, { signal });
		if (recorded.isOk() || signal?.aborted) return recorded;
	}
	return speakTextResult(language.letterNames[char] ?? char, { useFully: false, signal });
}
export function speakLetter(char: string) {
	return playLetterResult(char);
}
export function playSuccess() {
	return playAudioResult(getAssetUrl('ui_sounds/success.mp3'), { volume: 0.5 });
}
export function playError() {
	return playAudioResult(getAssetUrl('ui_sounds/error.wav'), { volume: 0.3 });
}

export async function playWordResult(
	occurrence: Occurrence,
	signal: AbortSignal,
	media?: AssignedMedia
): Promise<Result<AudioCompletion, AudioError>> {
	const src = media ? media.audio : getCardAudioUrl(occurrence.cardId, occurrence.targetWord);
	if (src) {
		const recorded = await playAudioResult(src, { signal });
		if (recorded.isOk() || signal.aborted) return recorded;
	}
	return speakTextResult(media?.spokenText ?? media?.vocalizedText ?? occurrence.targetWord, {
		useFully: false,
		signal
	});
}

export async function playFeedbackResult(
	occurrence: Occurrence,
	signal: AbortSignal,
	media?: AssignedMedia
): Promise<Result<AudioCompletion, AudioError>> {
	const success = await playAudioResult(getAssetUrl('ui_sounds/success.mp3'), {
		volume: 0.5,
		signal
	});
	if (signal.aborted) return success;
	const word = await playWordResult(occurrence, signal, media);
	if (signal.aborted) return word;
	const recordedPraise = await playAudioResult(praiseAudioUrl, { signal });
	const praise =
		recordedPraise.isOk() || signal.aborted
			? recordedPraise
			: await speakTextResult(language.ttsWellDone, { useFully: false, signal });
	return success.isErr() ? success : word.isErr() ? word : praise;
}

export async function playInputSoundResult(
	sound: 'none' | 'error' | 'letter',
	letter: string | undefined,
	signal: AbortSignal,
	privateInput = false
): Promise<Result<AudioCompletion, AudioError>> {
	// אין לפנות לקובץ CDN לפי האות שהתלמיד הקליד במפגש אישי.
	const sayLetter = (char: string) =>
		privateInput
			? speakTextResult(language.letterNames[char] ?? char, { useFully: false, signal })
			: playLetterResult(char, signal);
	if (sound === 'none')
		return letter ? sayLetter(letter) : speakTextResult('', { useFully: false, signal });
	const outcome = await playAudioResult(
		getAssetUrl(sound === 'error' ? 'ui_sounds/error.wav' : 'ui_sounds/success.mp3'),
		{ volume: sound === 'error' ? 0.3 : 0.5, signal }
	);
	if (!letter || signal.aborted) return outcome;
	const spoken = await sayLetter(letter);
	return outcome.isErr() ? outcome : spoken;
}
