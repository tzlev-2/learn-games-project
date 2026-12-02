import { describe, expect, it, vi } from 'vitest';
import { getCardAudioUrl, getCardImageState, getCardImageUrl } from './assets';

describe('asset source decisions', () => {
	it('does not reuse a recording after editing the source word', () => {
		expect(getCardAudioUrl('chocolate', 'שוקולד')).toMatch(/\/audio\/chocolate\.wav\?v=/);
		expect(getCardAudioUrl('chocolate', 'שוקולד חדש')).toBeNull();
		expect(getCardAudioUrl('custom', 'new')).toBeNull();
	});
	it('does not claim CDN coverage or trigger image IO while reading an unknown state', () => {
		expect(getCardImageUrl('plate')).toBe('');
		expect(getCardImageState({ id: 'plate' })).toMatchObject({ status: 'loading' });
		expect(getCardImageState({ id: 'plate' })).toMatchObject({ status: 'loading' });
	});
});

describe('טעינה מראש של קול הסבב', () => {
	it('טוען פעם אחת את צלילי המשוב ואת הקלטות המילים, ומדלג על מה שכבר נטען', async () => {
		const loaded: string[] = [];
		class FakeAudio {
			preload = '';
			src = '';
			load() {
				loaded.push(this.src);
			}
			removeAttribute() {}
		}
		vi.stubGlobal('Audio', FakeAudio);
		const { preloadSessionAudio, getCardAudioUrl, getAssetUrl } = await import('./assets');
		const card = { id: 'snack', word: 'חטיף' };
		const first = preloadSessionAudio([card, { id: 'not-a-card', word: 'x' }]);
		expect(first).toContain(getAssetUrl('ui_sounds/success.mp3'));
		expect(first).toContain(getAssetUrl('ui_sounds/error.wav'));
		const recorded = getCardAudioUrl(card.id, card.word);
		if (recorded) expect(first).toContain(recorded);
		expect(loaded).toEqual(first);
		expect(preloadSessionAudio([card])).toEqual([]);
		vi.unstubAllGlobals();
	});
});

describe('הקלטות אותיות', () => {
	it('ממפה אותיות, כולל סופיות, לקובץ הקלטה עם גרסה, ומחזיר null לתו בלי הקלטה', async () => {
		const { getLetterAudioUrl } = await import('./assets');
		expect(getLetterAudioUrl('א')).toMatch(/\/audio\/letters\/alef\.wav\?v=/);
		expect(getLetterAudioUrl('ץ')).toMatch(/\/audio\/letters\/tsadi_sofit\.wav\?v=/);
		expect(getLetterAudioUrl(' ')).toBeNull();
	});
});
