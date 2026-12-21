import { browserEndpoint, type BrowserHandler } from './browser';
import { teacherSite, wordysSite } from './local-sites';
import type { Cleanup } from './local-stores';

interface LocalOptions {
  teacherPort: number;
  gamePort: number;
  connect: (
    teacherOrigin: string,
    close: Cleanup[]
  ) => Promise<{
    auth: BrowserHandler;
    api: BrowserHandler;
  }>;
}

/** שני מארחים שונים כדי שגם עוגייה ללא הגבלת פורט תישאר אצל המורה. */
export async function serveLocal({ teacherPort, gamePort, connect }: LocalOptions) {
  const close: Cleanup[] = [];
  const shutdown = async () => {
    const errors: unknown[] = [];
    for (const stop of close.splice(0).reverse()) {
      try {
        await stop();
      } catch (error) {
        errors.push(error);
      }
    }
    if (errors.length) throw Error('Could not close local resources');
  };
  try {
    const teacherAssets = teacherSite();
    const gameAssets = await wordysSite();
    const waiting = () => new Response(null, { status: 503 });
    let teacher: BrowserHandler = waiting;
    let game: BrowserHandler = waiting;
    const dashboard = Bun.serve({
      hostname: '127.0.0.1',
      port: teacherPort,
      development: false,
      fetch: (req) => teacher(req)
    });
    close.push(() => dashboard.stop(true));
    const tablet = Bun.serve({
      hostname: '127.0.0.1',
      port: gamePort,
      development: false,
      fetch: (req) => game(req)
    });
    close.push(() => tablet.stop(true));
    const teacherOrigin = 'http://localhost:' + dashboard.port;
    const gameOrigin = tablet.url.origin;
    const cleanups: Cleanup[] = [];
    try {
      const services = await connect(teacherOrigin, cleanups);
      teacher = browserEndpoint('teacher', teacherOrigin, { ...services, frontend: teacherAssets });
      game = browserEndpoint('game', gameOrigin, { ...services, frontend: gameAssets });
    } finally {
      close.unshift(...cleanups);
    }
    return { teacherOrigin, gameOrigin, shutdown };
  } catch (error) {
    await shutdown();
    throw error;
  }
}
