/** היעדים המורשים לפריסה. מזהי משאבים והגדרות Access מגיעים מהסביבה ואינם נשמרים כאן. */
export const environments = {
  test: { worker: 'learn-games-test', teacher: 'test.learn-games.tzlev.ovh', portal: null },
  staging: {
    worker: 'learn-games-teachers-staging',
    teacher: 'staging.teachers.tzlev.ovh',
    portal: 'integration.learn-games.tzlev.ovh'
  },
  production: {
    worker: 'learn-games-teachers',
    teacher: 'teachers.tzlev.ovh',
    portal: 'learn-games.tzlev.ovh'
  }
} as const;
export type EnvironmentName = keyof typeof environments;

export function environmentName(value: string | undefined): EnvironmentName {
  if (value && Object.hasOwn(environments, value)) return value as EnvironmentName;
  throw new Error('LG_ENV must be test, staging or production');
}

interface Settings {
  ids: { identity: string; content: string; tracking: string };
  issuer: string;
  audience: string;
  deviceLifetime: string;
  workersSubdomain?: string;
}

/** בסביבה עם פורטל ה־Worker נגיש למשחקים רק דרך חיבור שירות, ולכן אין לו כתובת workers.dev. */
export function deployment(name: EnvironmentName, settings: Settings) {
  const { worker, teacher, portal } = environments[name];
  if (new Set(Object.values(settings.ids)).size !== 3)
    throw new Error('Separate databases required');
  if (!portal && !settings.workersSubdomain) throw new Error('Missing workers.dev subdomain');
  return {
    name: worker,
    main: '../../src/cloudflare/worker.ts',
    compatibility_date: '2026-03-05',
    workers_dev: !portal,
    preview_urls: false,
    routes: [{ pattern: teacher, custom_domain: true }],
    assets: {
      directory: './assets',
      binding: 'ASSETS',
      run_worker_first: true,
      html_handling: 'none'
    },
    d1_databases: (['identity', 'content', 'tracking'] as const).map((domain) => ({
      binding: domain.toUpperCase(),
      database_name: worker + '-' + domain,
      database_id: settings.ids[domain]
    })),
    r2_buckets: [{ binding: 'MEDIA', bucket_name: worker + '-media' }],
    // מונה בזיכרון של Cloudflare. כתובת הרשת אינה נשמרת במסד.
    ratelimits: [
      {
        name: 'PAIRING_LIMIT',
        namespace_id: { test: '2201', staging: '2202', production: '2203' }[name],
        simple: { limit: 20, period: 60 }
      }
    ],
    vars: {
      ACCESS_ISSUER: settings.issuer,
      ACCESS_AUD: settings.audience,
      DEVICE_LIFETIME_MS: settings.deviceLifetime,
      TEACHER_ORIGIN: 'https://' + teacher,
      GAME_ORIGIN:
        'https://' + (portal ?? worker + '.' + settings.workersSubdomain + '.workers.dev'),
      GAME_SITE: portal ? 'portal' : 'worker'
    }
  };
}
