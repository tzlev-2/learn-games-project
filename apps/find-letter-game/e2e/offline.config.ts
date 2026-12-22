import { mergeConfig } from "vite";
import config from "../vite.config";
// בניית קבלה מקומית בלבד. משלבים את הרכיב בזיכרון לפני שהחיבור של צוות המוצר מוכן.
export default mergeConfig(config, {
  build: { sourcemap: false },
  plugins: [
    {
      name: "test-offline-panel",
      enforce: "pre",
      transform(source: string, id: string) {
        if (
          !source.includes("OfflinePanel") &&
          id.endsWith("/src/routes/settings/_components/GameSettingsFields.svelte")
        ) {
          return source
            .replace(
              '<script lang="ts">',
              '<script lang="ts">\n import OfflinePanel from "$lib/components/OfflinePanel.svelte";',
            )
            .replace('<div class="fields">', '<div class="fields">\n <OfflinePanel/>');
        }
      },
    },
  ],
});
