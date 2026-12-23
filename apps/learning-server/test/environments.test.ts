import { expect, test } from 'bun:test';
import { deployment, environmentName, environments } from '../src/cloudflare/environments';
import { gameLink } from '../src/game-routes';

const settings = {
  ids: { identity: 'a', content: 'b', tracking: 'c' },
  issuer: 'https://team.cloudflareaccess.com',
  audience: 'f'.repeat(64),
  deviceLifetime: 'until-revoked',
  workersSubdomain: 'account'
};

test('production uses the fixed public addresses and shares nothing with other environments', () => {
  const production = deployment('production', settings);
  expect(production.vars.TEACHER_ORIGIN).toBe('https://teachers.tzlev.ovh');
  expect(production.vars.GAME_ORIGIN).toBe('https://learn-games.tzlev.ovh');
  expect(production.workers_dev).toBe(false);
  const names = (Object.keys(environments) as (keyof typeof environments)[]).flatMap((name) => {
    const config = deployment(name, settings);
    return [
      config.name,
      config.routes[0].pattern,
      config.r2_buckets[0].bucket_name,
      config.ratelimits[0].namespace_id,
      ...config.d1_databases.map((d) => d.database_name)
    ];
  });
  expect(new Set(names).size).toBe(names.length);
  expect(JSON.stringify(production)).not.toContain('test');
});

test('the pilot keeps its worker address and an unknown target is refused', () => {
  const pilot = deployment('test', settings);
  expect(pilot.vars.GAME_ORIGIN).toBe('https://learn-games-test.account.workers.dev');
  expect(pilot.vars.GAME_SITE).toBe('worker');
  for (const name of [undefined, '', 'prod', 'toString'])
    expect(() => environmentName(name)).toThrow();
  expect(() =>
    deployment('production', { ...settings, ids: { identity: 'a', content: 'a', tracking: 'c' } })
  ).toThrow();
});

test('teacher links open the games under the portal paths', () => {
  expect(gameLink('/wordys', 'portal')).toBe('/games/wordys/select');
  expect(gameLink('/find-letter/', 'portal')).toBe('/games/find-letter/');
  expect(gameLink('/v1/login', 'portal')).toBeUndefined();
});
