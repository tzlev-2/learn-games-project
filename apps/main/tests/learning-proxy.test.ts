import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { proxyLearningRequest } from '../src/lib/server/learning-proxy';

const origin = 'https://learn-games.tzlev.ovh';

describe('חיבור המשחקים לשרת הלמידה', () => {
	it('מעביר את הבקשה כמות שהיא, עם הכתובת, ההרשאה והגוף', async () => {
		const request = new Request(origin + '/v1/pairings/claim?x=1', {
			method: 'POST',
			headers: { origin, authorization: 'Bearer x' },
			body: '{"a":1}'
		});
		let seen: Request | undefined;
		const reply = await proxyLearningRequest(request, {
			async fetch(input) {
				seen = input;
				return new Response('ok', { status: 201 });
			}
		});
		assert.equal(seen, request);
		assert.equal(await seen!.text(), '{"a":1}');
		assert.equal(reply?.status, 201);
	});

	it('אינו נוגע בעמודים, במשחקים או בשמות דומים', async () => {
		for (const path of ['/', '/v1', '/v10/device', '/games/wordys/v1/device', '/api/embed-check']) {
			const service = { fetch: () => assert.fail('לא מצופה פנייה לשרת') };
			assert.equal(await proxyLearningRequest(new Request(origin + path), service), null);
		}
	});

	it('בלי חיבור מחזיר 404, ובתקלה מחזיר 503 שמאפשר שליחה חוזרת', async () => {
		const request = () => new Request(origin + '/v1/device');
		assert.equal((await proxyLearningRequest(request(), undefined))?.status, 404);
		const broken = {
			async fetch(): Promise<Response> {
				throw new Error('down');
			}
		};
		const reply = await proxyLearningRequest(request(), broken);
		assert.equal(reply?.status, 503);
		assert.equal(reply?.headers.get('cache-control'), 'private, no-store');
	});
});
