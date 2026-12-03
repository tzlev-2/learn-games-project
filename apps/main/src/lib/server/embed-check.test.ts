import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkEmbed, inspectEmbedHeaders, publicEmbedUrl } from './embed-check';

const origin = 'https://integration.learn-games.tzlev.ovh';
const resource = new URL('https://preview.aac-board.tzlev.ovh/sets');
afterEach(() => vi.useRealTimers());

describe('כותרות הטמעה', () => {
	it.each([
		[{}, 'embeddable'],
		[{ 'x-frame-options': 'DENY' }, 'blocked'],
		[{ 'x-frame-options': 'sameorigin' }, 'blocked'],
		[{ 'content-security-policy': "frame-ancestors 'none'" }, 'blocked'],
		[{ 'content-security-policy': "frame-ancestors 'self'" }, 'blocked'],
		[{ 'content-security-policy': `frame-ancestors 'self' ${origin}` }, 'embeddable'],
		[{ 'content-security-policy': 'frame-ancestors https://*.tzlev.ovh' }, 'embeddable'],
		[
			{ 'content-security-policy': 'frame-ancestors https://*.learn-games.tzlev.ovh:443' },
			'embeddable'
		],
		[
			{ 'content-security-policy': 'frame-ancestors https://*.learn-games.tzlev.ovh:8443' },
			'blocked'
		],
		[{ 'content-security-policy': 'frame-ancestors https://evil-tzlev.ovh' }, 'blocked'],
		[{ 'content-security-policy': "default-src 'none'" }, 'embeddable'],
		[{ 'content-security-policy-report-only': "frame-ancestors 'none'" }, 'embeddable'],
		[{ 'content-security-policy': `frame-ancestors ${origin}, frame-ancestors 'self'` }, 'blocked'],
		[
			{ 'content-security-policy': `frame-ancestors ${origin}`, 'x-frame-options': 'DENY' },
			'embeddable'
		]
	] as const)('מפרש %j', (headers, status) => {
		expect(inspectEmbedHeaders(new Headers(headers), resource, origin).status).toBe(status);
	});
	it('מפרש self ו-SAMEORIGIN מול מקור המשאב הסופי', () => {
		expect(
			inspectEmbedHeaders(
				new Headers({ 'x-frame-options': 'SAMEORIGIN' }),
				resource,
				resource.origin
			).status
		).toBe('embeddable');
		expect(
			inspectEmbedHeaders(
				new Headers({ 'content-security-policy': "frame-ancestors 'self'" }),
				resource,
				resource.origin
			).status
		).toBe('embeddable');
	});
});

describe('בקשת הבדיקה', () => {
	it.each([
		'http://example.com',
		'https://localhost',
		'https://127.0.0.1',
		'https://169.254.169.254/',
		'https://[::1]/',
		'https://user:pass@example.com',
		'https://example.com:8443',
		'https://service.internal',
		'garbage'
	])('דוחה יעד לא ציבורי %s', (value) => {
		expect(publicEmbedUrl(value)).toBeUndefined();
	});
	it('מזהה Access לפני בקשה לדף הכניסה, גם כשדף ההפניה חוסם iframe', async () => {
		const fetcher = vi
			.fn<typeof fetch>()
			.mockResolvedValue(
				new Response(null, {
					status: 302,
					headers: {
						location:
							'https://team.cloudflareaccess.com/cdn-cgi/access/login/preview.aac-board.tzlev.ovh',
						'x-frame-options': 'DENY'
					}
				})
			);
		expect(await checkEmbed(resource.href, origin, fetcher)).toEqual({
			status: 'login-required',
			reason: 'login-redirect'
		});
		expect(fetcher).toHaveBeenCalledTimes(1);
	});
	it('עוקב אחרי הפניה יחסית, לא מעביר credentials ולא קורא גוף', async () => {
		const final = new Response('body must not be read', {
			headers: { 'content-security-policy': `frame-ancestors ${origin}` }
		});
		const text = vi.spyOn(final, 'text');
		const fetcher = vi
			.fn<typeof fetch>()
			.mockResolvedValueOnce(new Response(null, { status: 307, headers: { location: '/board' } }))
			.mockResolvedValueOnce(final);
		expect((await checkEmbed(resource.href, origin, fetcher)).status).toBe('embeddable');
		expect(fetcher.mock.calls[1][0]).toBe('https://preview.aac-board.tzlev.ovh/board');
		expect(fetcher.mock.calls[0][1]).toMatchObject({
			redirect: 'manual',
			credentials: 'omit',
			headers: { Accept: 'text/html' }
		});
		expect(text).not.toHaveBeenCalled();
	});
	it('מגביל לחמש הפניות ולא עוקב לכתובת פרטית', async () => {
		let n = 0;
		const fetcher = vi
			.fn<typeof fetch>()
			.mockImplementation(
				async () => new Response(null, { status: 302, headers: { location: `/hop-${++n}` } })
			);
		expect((await checkEmbed(resource.href, origin, fetcher)).reason).toBe('redirect-limit');
		expect(fetcher).toHaveBeenCalledTimes(6);
		fetcher
			.mockReset()
			.mockResolvedValue(
				new Response(null, { status: 302, headers: { location: 'https://127.0.0.1' } })
			);
		expect((await checkEmbed(resource.href, origin, fetcher)).reason).toBe('unsafe-redirect');
		expect(fetcher).toHaveBeenCalledTimes(1);
	});
	it('מזהה HTTP authentication ודפי כניסה מוכרים', async () => {
		const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 401 }));
		expect((await checkEmbed(resource.href, origin, fetcher)).status).toBe('login-required');
		fetcher
			.mockReset()
			.mockResolvedValue(
				new Response(null, { status: 302, headers: { location: '/auth/login?next=/board' } })
			);
		expect((await checkEmbed(resource.href, origin, fetcher)).status).toBe('login-required');
		expect(fetcher).toHaveBeenCalledTimes(1);
	});
	it('מחזיר unreachable לכשל רשת, 404 ולולאה', async () => {
		const fetcher = vi.fn<typeof fetch>().mockRejectedValue(new Error('network'));
		expect((await checkEmbed(resource.href, origin, fetcher)).reason).toBe('network-error');
		fetcher.mockResolvedValue(new Response(null, { status: 404 }));
		expect((await checkEmbed(resource.href, origin, fetcher)).reason).toBe('http-404');
		fetcher.mockResolvedValue(
			new Response(null, { status: 302, headers: { location: resource.href } })
		);
		expect((await checkEmbed(resource.href, origin, fetcher)).reason).toBe('redirect-loop');
	});
	it('מפסיק לאחר timeout כולל גם אם fetch לא מסיים', async () => {
		vi.useFakeTimers();
		const fetcher = vi.fn<typeof fetch>().mockImplementation(() => new Promise(() => {}));
		const result = checkEmbed(resource.href, origin, fetcher, 5000);
		await vi.advanceTimersByTimeAsync(5000);
		expect(await result).toEqual({ status: 'unreachable', reason: 'timeout' });
		expect(fetcher.mock.calls[0][1]?.signal?.aborted).toBe(true);
	});
});
