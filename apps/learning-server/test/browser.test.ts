import { test, expect } from 'bun:test';
import { browserEndpoint } from '../src/browser';

const teacher = 'http://localhost:3100';
const game = 'http://127.0.0.1:3101';
const learner = '/v1/workspaces/w/learners/s';
const services = {
  auth: () =>
    new Response('auth', {
      headers: [
        ['set-cookie', 'a=1'],
        ['set-cookie', 'b=1']
      ]
    }),
  api: () => new Response('api'),
  frontend: () => new Response('app')
};
const portal = browserEndpoint('teacher', teacher, services);
const tablet = browserEndpoint('game', game, services);

test('teacher mutations are origin-bound and the OAuth callback retains both cookies', async () => {
  for (const origin of [game, 'null', 'https://other.invalid', '']) {
    const headers = new Headers();
    if (origin) headers.set('origin', origin);
    expect((await portal(new Request(teacher + learner, { method: 'POST', headers }))).status).toBe(
      403
    );
  }
  expect(
    (await portal(new Request(teacher + '/v1/me', { headers: { 'sec-fetch-site': 'same-site' } })))
      .status
  ).toBe(403);
  const response = await portal(
    new Request(teacher + '/api/auth/callback/google', {
      headers: { 'sec-fetch-site': 'cross-site' }
    })
  );
  expect(response.headers.getSetCookie()).toEqual(['a=1', 'b=1']);
  expect(response.headers.get('cache-control')).toContain('no-store');
  expect(await response.text()).toBe('auth');
  expect((await portal(new Request(teacher + '/games/wordys/'))).status).toBe(403);
  expect(
    (await portal(new Request(teacher + '/v1/me', { headers: { host: 'other.invalid' } }))).status
  ).toBe(403);
});

test('the game API accepts only pairing or authenticated device routes', async () => {
  const headers = { authorization: 'Bearer synthetic' };
  for (const path of [
    '/v1/me',
    '/api/auth/sign-in/social',
    learner + '/sessions',
    learner + '/devices',
    learner + '/sessions/s/summary',
    learner + '/sessions/s/events',
    '/v1/workspaces/w/content'
  ]) {
    expect((await tablet(new Request(game + path, { headers }))).status).toBe(403);
  }
  for (const path of [
    '/v1/device',
    learner + '/content',
    learner + '/content/set?revision=1',
    learner + '/media/key/1?contentId=set&revision=1'
  ]) {
    expect(await (await tablet(new Request(game + path, { headers }))).text()).toBe('api');
    expect(
      (await tablet(new Request(game + path, { headers: { ...headers, cookie: 's=test' } }))).status
    ).toBe(403);
    expect((await portal(new Request(teacher + path, { headers }))).status).toBe(403);
  }
  const options = { method: 'POST', headers: { origin: game } };
  for (const path of ['', '/preview', '/claim'])
    expect(await (await tablet(new Request(game + '/v1/pairings' + path, options))).text()).toBe(
      'api'
    );
  expect(
    (
      await portal(
        new Request(teacher + '/v1/pairings', { method: 'POST', headers: { origin: teacher } })
      )
    ).status
  ).toBe(403);
  const request = new Request(game + learner + '/sessions/id/events', {
    method: 'POST',
    headers: { ...headers, origin: game }
  });
  const result = await tablet(request);
  expect(result.headers.get('cache-control')).toContain('no-store');
  expect(await result.text()).toBe('api');
});
