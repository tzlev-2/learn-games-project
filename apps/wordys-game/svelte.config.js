import adapter from '@sveltejs/adapter-cloudflare';
import staticAdapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

const lg = process.env.LG_BUILD === '1';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	// Consult https://svelte.dev/docs/kit/integrations
	// for more information about preprocessors
	preprocess: vitePreprocess(),
	kit: {
		// adapter-auto only supports some environments, see https://svelte.dev/docs/kit/adapter-auto for a list.
		// If your environment is not supported, or you settled on a specific environment, switch out the adapter.
		// See https://svelte.dev/docs/kit/adapters for more information about adapters.
		adapter: process.env.LG_CF_TEST === '1'
			? staticAdapter({ fallback: 'index.html' })
			: adapter({ config: lg ? 'wrangler.lg.jsonc' : 'wrangler.jsonc' }),
		paths: { base: lg ? '/games/wordys' : '', relative: false },
		output: {
			// bundleStrategy: 'inline'

		}
	},

};

export default config;
