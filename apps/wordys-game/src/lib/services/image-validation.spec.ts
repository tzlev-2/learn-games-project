import { afterEach, describe, expect, it, vi } from 'vitest';
import { decodeImageUrl } from './image-validation';

afterEach(() => vi.unstubAllGlobals());
describe('decoder availability failures', () => {
	it('returns a typed failure when the DOM decoder cannot be constructed', async () => {
		vi.stubGlobal(
			'Image',
			class {
				constructor() {
					throw new Error('unavailable');
				}
			}
		);
		expect((await decodeImageUrl('blob:test'))._unsafeUnwrapErr()).toMatchObject({
			kind: 'image',
			reason: 'unavailable'
		});
	});
});
