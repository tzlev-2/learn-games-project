/**
 * צלילי משוב — דרך `createUiSounds` של הקיט.
 * הקבצים המשותפים נטענים מה-CDN, ללא עותק מקומי.
 */
import { createUiSounds } from "learn-booster-kit";

const staticBase = (import.meta.env.VITE_STATIC_BASE_URL || "https://static.tzlev.ovh").replace(/\/$/, "");

export const { playSuccess, playError } = createUiSounds({
  success: { src: `${staticBase}/shared/sounds/success.mp3?v1`, volume: 0.5 },
  error: { src: `${staticBase}/shared/sounds/error.wav?v1`, volume: 0.4 },
});
