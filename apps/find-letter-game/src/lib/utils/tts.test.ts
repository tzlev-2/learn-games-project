import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { speak } from './tts';

vi.mock('idb-keyval', () => ({
	createStore: vi.fn(() => ({})),
	get: vi.fn(async () => undefined),
	set: vi.fn(async () => undefined)
}));

describe('static TTS base URL', () => {
	const audioBlob = new Blob(['recording'], { type: 'audio/mpeg' });
	const fetchAudio = vi.fn();
	const playAudio = vi.fn();
	const speakFallback = vi.fn();
	const createObjectURL = vi.fn(() => 'blob:recording');

	beforeEach(() => {
		vi.clearAllMocks();
		fetchAudio.mockResolvedValue({ ok: true, blob: async () => audioBlob });
		vi.stubGlobal('fetch', fetchAudio);
		vi.stubGlobal('speechSynthesis', { cancel: vi.fn(), speak: speakFallback });
		vi.stubGlobal('SpeechSynthesisUtterance', class {
			constructor(public text: string) {}
		});
		vi.stubGlobal('Audio', class {
			onended: (() => void) | null = null;
			onerror: (() => void) | null = null;

			play() {
				playAudio();
				this.onended?.();
				return Promise.resolve();
			}
		});
		vi.stubGlobal('URL', class extends URL {
			static createObjectURL = createObjectURL;
			static revokeObjectURL = vi.fn();
		});
	});

	afterEach(() => {
		vi.unstubAllEnvs();
		vi.unstubAllGlobals();
	});

	it('plays the prepared file from this build without fetching', async () => {
		vi.stubEnv('VITE_STATIC_BASE_URL', 'https://audio.example.test');
		const match = vi.fn(async () => ({ ok: true, blob: async () => audioBlob }));
		vi.stubGlobal('caches', { match });
		await speak('Fa');
		expect(match).toHaveBeenCalledWith(
			'https://audio.example.test/shared/tts/find-letter/Fa.mp3',
			{ cacheName: 'find-letter-game:v1:/find-letter:audio:test' }
		);
		expect(fetchAudio).not.toHaveBeenCalled();
		expect(createObjectURL).toHaveBeenCalledExactlyOnceWith(audioBlob);
		expect(playAudio).toHaveBeenCalledOnce();
	});

	it.each([
		{ name: 'missing env', env: undefined, baseUrl: 'https://static.tzlev.ovh' },
		{ name: 'empty env', env: '', baseUrl: 'https://static.tzlev.ovh' },
		{ name: 'env override', env: 'https://audio.example.test', baseUrl: 'https://audio.example.test' }
	])('fetches and plays the recording without WebSpeech: $name', async ({ env, baseUrl }) => {
		vi.stubEnv('VITE_STATIC_BASE_URL', env);

		await speak('Fa');

		expect(fetchAudio).toHaveBeenCalledExactlyOnceWith(`${baseUrl}/shared/tts/find-letter/Fa.mp3`);
		expect(createObjectURL).toHaveBeenCalledExactlyOnceWith(audioBlob);
		expect(playAudio).toHaveBeenCalledOnce();
		expect(speakFallback).not.toHaveBeenCalled();
	});
});
