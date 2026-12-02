import { describe, it, expect } from 'vitest';
import { parseReturnTarget, parseLocalRoute, adminLink, selectionLink } from './return-target';
const origin = 'https://wordys.example';
describe('safe navigation A05/A07', () => {
	it.each([
		'/',
		'/select',
		'/select/shelf-1',
		'/game/shelf-1/box-1?cards=',
		'/game/shelf-1/box-1?cards=a%2Cb&extra=1'
	])('preserves a valid local route %s', (path) => {
		expect(parseReturnTarget(path, origin)._unsafeUnwrap()).toBe(path);
	});
	it.each([
		'//evil.test',
		'https://evil.test/',
		'/admin/settings',
		'/game/x',
		'/select/x/y/z',
		'/game/x/%2Fadmin',
		'/game/x/%5cevil',
		'/select?x=%00',
		'/select\\evil',
		'/select\n'
	])('rejects an unsafe target %s', (path) => {
		expect(parseReturnTarget(path, origin).isErr()).toBe(true);
	});
	it('encodes the return query once across nested admin routes', () => {
		const target = '/game/shelf-1/box-1?cards=a%2Cb&extra=1';
		const link = new URL(adminLink('/admin/shelves?tab=1', target), origin);
		expect(link.searchParams.get('returnUrl')).toBe(target);
		expect(link.searchParams.get('tab')).toBe('1');
		expect(parseLocalRoute(selectionLink('shelf 1', 'box')).isErr()).toBe(true);
	});
});
