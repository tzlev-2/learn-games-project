export interface EmbedCheckResult {
	status: 'embeddable' | 'blocked' | 'login-required' | 'unreachable';
	reason: string;
}

/** הבדיקה מיועדת לאתרי HTTPS ציבוריים בלבד, ללא credentials או פורטים פרטיים. */
export function publicEmbedUrl(value: string): URL | undefined {
	try {
		if (value.length > 2048) return;
		const url = new URL(value);
		const host = url.hostname.toLowerCase().replace(/\.$/, '');
		if (
			url.protocol !== 'https:' ||
			url.username ||
			url.password ||
			(url.port && url.port !== '443') ||
			!host.includes('.') ||
			/^[\d.]+$/.test(host) ||
			host.includes(':') ||
			/(^|\.)(localhost|local|internal|invalid|test)$/.test(host)
		)
			return;
    url.hostname = host;
    return url;
	} catch {
		return;
	}
}

/** זיהוי יעד כניסה על סמך URL בלבד; אין קריאה של תוכן או ניחוש לפי iframe.onload. */
export function isLoginUrl(url: URL): boolean {
	return (
		url.hostname.endsWith('.cloudflareaccess.com') ||
		url.hostname === 'cloudflareaccess.com' ||
		/^\/cdn-cgi\/access\/login(?:\/|$)/i.test(url.pathname) ||
		/^\/(?:login|signin|sign-in|auth\/login|accounts\/login)(?:\/|$)/i.test(url.pathname)
	);
}

function schemeMatches(source: string, target: string): boolean {
	return source === target || (source === 'http:' && target === 'https:');
}

function ancestorMatches(source: string, ancestor: URL, resource: URL): boolean {
	if (source === "'self'") return ancestor.origin === resource.origin;
	if (source === '*') return ['https:', 'http:'].includes(ancestor.protocol);
	if (/^[a-z][a-z\d+.-]*:$/i.test(source))
		return schemeMatches(source.toLowerCase(), ancestor.protocol);
	const match =
		/^(?:([a-z][a-z\d+.-]*):\/\/)?(\*|\*\.[a-z\d.-]+|[a-z\d.-]+)(?::(\*|\d+))?(\/[^;,]*)?$/i.exec(
			source
		);
	if (!match) return false;
	const [, scheme, hostname, port, path] = match;
	if (!schemeMatches(scheme ? `${scheme.toLowerCase()}:` : resource.protocol, ancestor.protocol))
		return false;
	const host = hostname.toLowerCase();
	if (
		host !== '*' &&
		(host.startsWith('*.')
			? !ancestor.hostname.endsWith(host.slice(1))
			: ancestor.hostname !== host)
	)
		return false;
	const targetPort = ancestor.port || (ancestor.protocol === 'https:' ? '443' : '80');
	if (
		port &&
		port !== '*' &&
		Number(port) !== Number(targetPort) &&
		!(port === '80' && targetPort === '443' && scheme === 'http')
	)
		return false;
	if (!port && ancestor.port) return false;
	// frame-ancestors נבדק מול origin של ההורה, ולכן הנתיב הזמין הוא השורש.
	return !path || path === '/';
}

/** כל מדיניות CSP נאכפת בנפרד; frame-ancestors נאכף גובר על XFO לפי CSP3. */
export function inspectEmbedHeaders(
	headers: Headers,
	resource: URL,
	portalOrigin: string
): EmbedCheckResult {
	const ancestor = new URL(portalOrigin);
	const policies = (headers.get('content-security-policy') ?? '').split(',');
	let hasAncestors = false;
	for (const policy of policies) {
		const directive = policy
			.split(';')
			.map((part) => part.trim().split(/\s+/))
			.find((parts) => parts[0]?.toLowerCase() === 'frame-ancestors');
		if (!directive) continue;
		hasAncestors = true;
		if (!directive.slice(1).some((source) => ancestorMatches(source, ancestor, resource))) {
			return { status: 'blocked', reason: 'csp-frame-ancestors' };
		}
	}
	if (!hasAncestors) {
		const xfo = (headers.get('x-frame-options') ?? '')
			.toUpperCase()
			.split(',')
			.map((value) => value.trim());
		if (
			xfo.includes('DENY') ||
			(xfo.includes('SAMEORIGIN') && resource.origin !== ancestor.origin)
		) {
			return { status: 'blocked', reason: 'x-frame-options' };
		}
	}
	return { status: 'embeddable', reason: 'headers-allow-embedding' };
}

/** בדיקת כותרות ללא עוגיות, ללא העברת כותרות הלקוח וללא קריאת גוף האתר. */
export async function checkEmbed(
	value: string,
	portalOrigin: string,
	fetcher: typeof fetch = globalThis.fetch,
	timeoutMs = 5000
): Promise<EmbedCheckResult> {
	const initial = publicEmbedUrl(value);
	if (!initial) return { status: 'unreachable', reason: 'invalid-public-https-url' };
	const controller = new AbortController();
	let timeout: ReturnType<typeof setTimeout>;
	const expired = new Promise<EmbedCheckResult>((resolve) => {
		timeout = setTimeout(() => {
			controller.abort();
			resolve({ status: 'unreachable', reason: 'timeout' });
		}, timeoutMs);
	});
	const inspect = async (): Promise<EmbedCheckResult> => {
		let current = initial;
		const visited = new Set<string>();
		try {
			for (let redirects = 0; redirects <= 5; redirects++) {
				if (isLoginUrl(current)) return { status: 'login-required', reason: 'login-redirect' };
				if (visited.has(current.href)) return { status: 'unreachable', reason: 'redirect-loop' };
				visited.add(current.href);
				const response = await fetcher(current.href, {
					method: 'GET',
					redirect: 'manual',
					credentials: 'omit',
					signal: controller.signal,
					headers: { Accept: 'text/html' }
				});
				void response.body?.cancel().catch(() => undefined);
				if ([301, 302, 303, 307, 308].includes(response.status)) {
					const location = response.headers.get('location');
					if (!location) return { status: 'unreachable', reason: 'redirect-without-location' };
					const next = publicEmbedUrl(new URL(location, current).href);
					if (!next) return { status: 'unreachable', reason: 'unsafe-redirect' };
					if (isLoginUrl(next)) return { status: 'login-required', reason: 'login-redirect' };
					current = next;
					continue;
				}
				if (response.status === 401 || response.headers.has('www-authenticate')) {
					return { status: 'login-required', reason: 'authentication-required' };
				}
				if (!response.ok) return { status: 'unreachable', reason: `http-${response.status}` };
				return inspectEmbedHeaders(response.headers, current, portalOrigin);
			}
			return { status: 'unreachable', reason: 'redirect-limit' };
		} catch {
			return {
				status: 'unreachable',
				reason: controller.signal.aborted ? 'timeout' : 'network-error'
			};
		}
	};
	try {
		return await Promise.race([inspect(), expired]);
	} finally {
		clearTimeout(timeout!);
	}
}
