import type { Handle } from '@sveltejs/kit';
import { proxyGameRequest } from '$lib/server/game-proxy';
import { proxyLearningRequest } from '$lib/server/learning-proxy';

export const handle: Handle = async ({ event, resolve }) => {
	// request.url שומר גם את סיומת __data.json וה-query המקוריים של המשחק.
	return (
		(await proxyLearningRequest(event.request, event.platform?.env?.LEARNING)) ??
		(await proxyGameRequest(event.request)) ??
		resolve(event)
	);
};
