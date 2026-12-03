import { json } from '@sveltejs/kit';
import { checkEmbed } from '$lib/server/embed-check';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
	const result = await checkEmbed(url.searchParams.get('url') ?? '', url.origin);
	return json(result, { headers: { 'cache-control': 'no-store' } });
};
