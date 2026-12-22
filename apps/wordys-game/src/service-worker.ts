/// <reference lib="webworker" />
import { base, build, version } from '$service-worker';

const worker = self as unknown as ServiceWorkerGlobalScope;
const prefix = 'wordys-shell-' + base + '-';
const name = prefix + version;
const home = base + '/';
const assets = new Set(build);

// רשימה סגורה של קוד ומסך פתיחה ציבורי. אין כאן תשובות API, מדיה או כתובות תלמיד.
worker.addEventListener('install', (event) => {
	event.waitUntil(
		(async () => {
			const cache = await caches.open(name);
			await cache.addAll(
				[home, ...assets].map((path) => new Request(path, { credentials: 'omit', cache: 'reload' }))
			);
		})()
	);
});
worker.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			for (const old of await caches.keys())
				if (old.startsWith(prefix) && old !== name) await caches.delete(old);
			await worker.clients.claim();
		})()
	);
});
worker.addEventListener('fetch', (event) => {
	const request = event.request;
	const url = new URL(request.url);
	if (url.origin !== worker.location.origin || request.method !== 'GET') return;
	// במסלול הניסוי היישום השני מתקין עובד משלו גם כשזה הביקור הראשון בו.
	if (url.pathname === '/find-letter' || url.pathname.startsWith('/find-letter/')) return;
	if (assets.has(url.pathname) && !url.search) {
		event.respondWith(
			caches.open(name).then(async (cache) => (await cache.match(request)) ?? fetch(request))
		);
	} else if (
		request.mode === 'navigate' &&
		url.pathname.startsWith(home) &&
		/^(?:$|select(?:\/|$)|game\/|settings$|admin(?:\/|$))/.test(url.pathname.slice(home.length))
	) {
		event.respondWith(
			fetch(request).catch(async () => {
				if (url.pathname !== home || url.search) return Response.redirect(new URL(home, url));
				return (await (await caches.open(name)).match(home)) ?? Response.error();
			})
		);
	}
});
