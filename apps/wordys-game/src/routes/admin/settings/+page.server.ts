import { redirect } from '@sveltejs/kit';
import { base } from '$app/paths';
import type { PageServerLoad } from './$types';

/** הכתובת הקודמת נשארת זמינה גם בבניית השורש וגם דרך הנתיב המשולב. */
export const load: PageServerLoad = ({ url }) => {
	redirect(307, `${base}/settings${url.search}`);
};
