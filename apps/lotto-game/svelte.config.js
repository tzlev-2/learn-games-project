import adapter from '@sveltejs/adapter-cloudflare';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

const lg = process.env.LG_BUILD === '1';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	// Consult https://svelte.dev/docs/kit/integrations
	// for more information about preprocessors
	preprocess: vitePreprocess(),

	kit: {
		adapter: adapter({ config: lg ? 'wrangler.lg.jsonc' : 'wrangler.jsonc' }),
		paths: { base: lg ? '/games/lotto' : '', relative: false }
	},
	vitePlugin: {
		inspector: true,
	}

};

export default config;
