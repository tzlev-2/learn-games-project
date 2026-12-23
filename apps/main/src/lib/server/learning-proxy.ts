interface LearningService {
	fetch(request: Request): Promise<Response>;
}

const noStore = { 'cache-control': 'private, no-store' };

/**
 * מעביר את נתיבי המכשיר לשרת הלמידה דרך חיבור שירות, באותה כתובת ציבורית.
 * השרת עצמו בודק מקור, הרשאת מכשיר ורשימת נתיבים סגורה. אין כאן גישה לחשבון מורה.
 */
export async function proxyLearningRequest(
	request: Request,
	service: LearningService | undefined
): Promise<Response | null> {
	if (!new URL(request.url).pathname.startsWith('/v1/')) return null;
	if (!service) return new Response(null, { status: 404, headers: noStore });
	try {
		return await service.fetch(request);
	} catch (error) {
		console.error('Learning service request failed', error);
		return Response.json({ ok: false, reason: 'storage' }, { status: 503, headers: noStore });
	}
}
