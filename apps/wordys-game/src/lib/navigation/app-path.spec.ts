import { describe, expect, it, vi } from 'vitest';
const paths = vi.hoisted(() => ({ base: '' }));
vi.mock('$app/paths', () => ({
	get base() {
		return paths.base;
	}
}));
import { appPath, localPath } from './app-path';
import { parseReturnTarget } from './return-target';
describe.each(['', '/games/wordys'])('ניווט בבסיס %s', (base) => {
	it('שומר מזהים ושאילתה ומוסיף את הבסיס פעם אחת בלבד', () => {
		paths.base = base;
		const target = '/game/shelf/box?cards=apple&extra=keep';
		expect(appPath(target)).toBe(base + target);
		expect(appPath(appPath(target))).toBe(base + target);
		expect(localPath(base + target)).toBe(target);
		expect(appPath('/settings')).toBe(base + '/settings');
	});
	it('אינו הופך יעד חיצוני לכתובת מקומית ואינו מתיר חזרה חיצונית', () => {
		paths.base = base;
		expect(appPath('https://elsewhere.test/')).toBe('https://elsewhere.test/');
		expect(parseReturnTarget(localPath('//elsewhere.test/'), 'https://wordys.test').isErr()).toBe(
			true
		);
		expect(
			parseReturnTarget(
				localPath(base + '/game/s/b?cards=apple'),
				'https://wordys.test'
			)._unsafeUnwrap()
		).toBe('/game/s/b?cards=apple');
	});
});
