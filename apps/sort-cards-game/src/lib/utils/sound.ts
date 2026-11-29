/** צלילי משוב מה־CDN המשותף, דרך createUiSounds של הקיט. */
import { createUiSounds } from "learn-booster-kit";

const STATIC_BASE_URL: string =
  (import.meta.env?.VITE_STATIC_BASE_URL as string | undefined) ?? "https://static.tzlev.ovh";
const ASSETS_VERSION = "v1";

/** אותה תבנית URL משותפת כמו במשחק זיהוי האותיות. */
function soundUrl(filename: string): string {
  return `${STATIC_BASE_URL}/shared/sounds/${filename}?${ASSETS_VERSION}`;
}

export const { playSuccess, playError } = createUiSounds({
  success: { src: soundUrl("success.mp3"), volume: 0.5 },
  error: { src: soundUrl("error.wav"), volume: 0.4 },
});
