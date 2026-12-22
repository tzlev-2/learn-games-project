import adapter from "@sveltejs/adapter-cloudflare";
import staticAdapter from "@sveltejs/adapter-static";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";

const lg = process.env.LG_BUILD === "1";
const pilot = process.env.LG_CF_TEST === "1";

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    adapter: pilot
      ? staticAdapter({ fallback: "index.html" })
      : adapter({ config: lg ? "wrangler.lg.jsonc" : "wrangler.jsonc" }),
    // רק סביבת הניסוי מגישה יישום סטטי עם הפעלה ללא רשת.
    serviceWorker: {
      register: pilot,
      files: (file) => ["icon-192.png", "icon-512.png", "manifest.webmanifest"].includes(file),
    },
    paths: {
      base: pilot ? "/find-letter" : lg ? "/games/find-letter" : "",
      relative: false,
    },
  },

  vitePlugin: {
    inspector: true,
  },
};

export default config;
