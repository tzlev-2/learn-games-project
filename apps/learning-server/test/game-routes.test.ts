import { expect, test } from 'bun:test';
import { gameLink, letterAsset } from '../src/game-routes';

test('teacher links use fixed destinations on the tablet origin', () => {
  expect(gameLink('/wordys')).toBe('/select');
  expect(gameLink('/find-letter')).toBe('/find-letter/');
  expect(gameLink('/find-letter/')).toBe('/find-letter/');
  expect(gameLink('/pair')).toBeUndefined();
  expect(gameLink('/pair', 'portal')).toBe('/pair');
  for (const path of [
    '/v1/login',
    '/find-letter/play',
    '/find-letter//example.org',
    '/wordys/other'
  ])
    expect(gameLink(path)).toBeUndefined();
});

test('direct views, worker and immutable assets stay under the letter game', () => {
  for (const route of ['', 'play', 'settings/', 'assessment']) {
    expect(letterAsset('/find-letter/' + route)).toBe('index.html');
  }
  for (const file of [
    '_app/immutable/entry/index.A-2.js',
    '_app/version.json',
    'service-worker.js',
    'manifest.webmanifest',
    'icon-192.png',
    'icon-512.png'
  ])
    expect(letterAsset('/find-letter/' + file)).toBe(file);
  for (const path of [
    '/find-letter-other/',
    '/find-letter/unknown',
    '/find-letter/v1/device',
    '/find-letter/_app/%2f',
    '/find-letter/_app/../index.html',
    '/find-letter/service-worker.js/abc',
    '/game/device/current'
  ])
    expect(letterAsset(path)).toBeUndefined();
});
