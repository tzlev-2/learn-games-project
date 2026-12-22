import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { sveltekit } from "@sveltejs/kit/vite";
import devtoolsJson from "vite-plugin-devtools-json";

export default defineConfig({
  ssr: { noExternal: ['learning-engine', 'learning-core', 'learning-kit', 'learning-evaluators'] },
  optimizeDeps: { exclude: ['learning-engine', 'learning-core', 'learning-kit', 'learning-evaluators'] },
  plugins: [tailwindcss(), sveltekit(), devtoolsJson()],
  server: {
    host: true,
    open: true,
    allowedHosts: true,
  },
  envDir: "../../",
  build: {
    sourcemap: process.env.LG_CF_TEST !== '1',
    minify: false,
  },
});
