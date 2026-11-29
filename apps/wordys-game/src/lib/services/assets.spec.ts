import { describe, expect, it } from 'vitest';
import { getCardAudioUrl, getCardImageState, getCardImageUrl } from './assets';

describe('asset source decisions', () => {
	it('does not reuse a recording after editing the source word', () => {
		expect(getCardAudioUrl('chocolate', 'שוקולד')).toMatch(/chocolate\.wav$/);
		expect(getCardAudioUrl('chocolate', 'שוקולד חדש')).toBeNull();
		expect(getCardAudioUrl('custom', 'new')).toBeNull();
	});
	it('does not claim CDN coverage or trigger image IO while reading an unknown state', () => {
		expect(getCardImageUrl('plate')).toBe('');
		expect(getCardImageState({ id: 'plate' })).toMatchObject({ status: 'loading' });
		expect(getCardImageState({ id: 'plate' })).toMatchObject({ status: 'loading' });
	});
});
