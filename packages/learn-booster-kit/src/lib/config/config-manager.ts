import pkg from "../../../package.json" with { type: "json" };

import {
  getActiveProfile,
  initializeProfiles,
  getProfilesRecoveryError, getProfilesRevision, prepareActiveProfileConfig, publishProfilesCandidate,
  getActiveProfileGameSettings,
  setActiveProfileGameSettings,
  addProfilesListener,
} from "./profile-manager";
import { getDefaultBoosterConfig } from "./default-config";
import { getRegisteredGameSchemaVersion } from "./migrations";
import { loadVideoUrlsResult } from "../video/video-loader";
import { decodeBoosterConfig, decodeProfiles, isRecord, mergeConfigCandidate, type ConfigError, type Decoded } from './config-validation';
import { readStored, writeStored, parseStored, CONFIG_KEY, PROFILES_KEY } from './config-storage';
import { OldConfigSchema } from "../../schemas";
import { type } from "arktype";
import { env } from "./env";
import { ok, err, type Result, type ValidationError } from "../result";

import type { BoosterConfig, OldConfig, ConfigOverrides } from "../../types";

const OLD_LOCAL_STORAGE_KEY = "gingim-booster-config";

const GOOGLE_DRIVE_DEFAULT_FOLDER = env.VITE_GOOGLE_DRIVE_DEFAULT_FOLDER ?? "";

const SITE_DEFAULT_URL = env.VITE_SITE_DEFAULT_UTL ?? "";

type ConfigChangeListener = (config: BoosterConfig) => void;
const listeners: ConfigChangeListener[] = [];

export const defaultConfig = getDefaultBoosterConfig();
import { writable } from 'svelte/store';
export const configStore = writable<BoosterConfig>(structuredClone(defaultConfig));

let isConfigInitialized = false;

let appConfig: BoosterConfig = structuredClone(defaultConfig);

export function addConfigListener(callback: ConfigChangeListener): () => void {
  listeners.push(callback);
  return () => {
    const index = listeners.indexOf(callback);
    if (index !== -1) {
      listeners.splice(index, 1);
    }
  };
}

function notifyConfigListeners(): void {
  const newConfig = structuredClone(appConfig);
  listeners.forEach((listener) => { try { listener(newConfig); } catch (cause) { console.error("Config listener failed", cause); } });
  configStore.set(newConfig);
}

let configRevision = 0;
let unsubscribeProfiles: (() => void) | undefined;
let configRecoveryError: ConfigError | null = null;
let configWarnings: string[] = [];
export function getConfigWarnings(): readonly string[] { return [...configWarnings]; }
export function getConfigRecoveryError(): ConfigError | null { return configRecoveryError; }

/** מיזוג ואימות מועמד מבודד, בלי טעינת מדיה, כתיבה או שינוי ה-global. */
function prepareConfigCandidateResult(updates: ConfigOverrides): Result<BoosterConfig, ConfigError> {
  let merged: unknown;
  try { merged = mergeConfigCandidate(appConfig, updates); }
  catch (cause) { return err({ kind: 'validation', summary: 'Invalid config patch', cause }); }
  if (isRecord(merged) && isRecord(merged.video) && merged.video.googleDriveFolderUrl === '') {
    merged.video.googleDriveFolderUrl = GOOGLE_DRIVE_DEFAULT_FOLDER;
  }
  const candidate = decodeBoosterConfig(merged, false);
  if (candidate.isErr()) return err(candidate.error);
  return ok(candidate.value.value);
}

/** האם השינוי מחליף את מקור הסרטונים — ואז הרשימה השמורה כבר אינה שייכת אליו. */
function changesVideoSource(updates: ConfigOverrides): boolean {
  return updates.video?.source !== undefined || updates.video?.googleDriveFolderUrl !== undefined ||
    updates.rewardType === 'video';
}

/** אימות וטעינת מדיה במועמד מבודד, ללא כתיבה או שינוי ה-global. משמש לתצוגה מקדימה. */
export async function preparePreviewConfigResult(updates: ConfigOverrides): Promise<Result<BoosterConfig, ConfigError>> {
  const candidate = prepareConfigCandidateResult(updates);
  if (candidate.isErr()) return candidate;
  const value = candidate.value;
  // רשימה מפורשת שייכת למקור שנבחר; החלפת מקור בלי רשימה טוענת אותו מחדש.
  const needsLoad = value.rewardType === 'video' && updates.video?.videos === undefined &&
    (value.video.videos.length === 0 || changesVideoSource(updates));
  if (needsLoad) {
    const loaded = await loadVideoUrlsResult(value);
    if (loaded.isErr()) return err({ kind: 'media-load', summary: 'Video source failed', cause: loaded.error });
    value.video.videos = loaded.value.videos;
  }
  return ok(value);
}

/** שתי הכתיבות מסתיימות לפני פרסום המועמד; כשל משאיר את snapshot הקודם. */
export async function updateConfigResult(updates: ConfigOverrides): Promise<Result<BoosterConfig, ConfigError>> {
  if (configRecoveryError) return err(configRecoveryError);
  const recovery = getProfilesRecoveryError();
  if (recovery) return err(recovery);
  const revision = configRevision;
  const profileRevision = getProfilesRevision();
  const beforeConfig = readStored(CONFIG_KEY);
  const beforeProfiles = readStored(PROFILES_KEY);
  if (beforeConfig.isErr()) return err(beforeConfig.error);
  if (beforeProfiles.isErr()) return err(beforeProfiles.error);
  // שמירת הגדרה אינה תלויה בטעינת סרטונים: הרשימה נטענת כשהמחזק מופעל,
  // ובדיקת המקור נעשית בנפרד דרך loadVideoUrlsResult.
  const prepared = prepareConfigCandidateResult(updates);
  if (prepared.isErr()) return err(prepared.error);
  if (updates.video?.videos === undefined && changesVideoSource(updates)) prepared.value.video.videos = [];
  if (revision !== configRevision || profileRevision !== getProfilesRevision())
    return err({ kind: 'conflict', summary: 'Config or active profile changed while saving' });
  return commitConfigCandidateResult(prepared.value, beforeConfig.value, beforeProfiles.value);
}

function commitConfigCandidateResult(candidate: BoosterConfig, beforeConfig: string | null, beforeProfiles: string | null): Result<BoosterConfig, ConfigError> {
  // נתון חדש מטאב אחר, ובייחוד גרסה עתידית, אינו נדרס גם כשלא הגיע storage event.
  const migrationBackups = new Set<string>();
  for (const [key, raw, decoder] of [[CONFIG_KEY, beforeConfig, decodeBoosterConfig], [PROFILES_KEY, beforeProfiles, decodeProfiles]] as const) {
    if (raw === null) continue;
    const parsed = parseStored(raw);
    if (parsed.isErr()) return err(parsed.error);
    const decoded = decoder(parsed.value);
    if (decoded.isErr()) return err(decoded.error);
    if (decoded.value.migrated) migrationBackups.add(key);
  }
  const profiles = prepareActiveProfileConfig(candidate);
  let configJson: string; let profilesJson: string;
  try { configJson = JSON.stringify(candidate); profilesJson = JSON.stringify(profiles); }
  catch (cause) { return err({ kind: 'validation', summary: 'Config and profiles must be serializable JSON', cause }); }
  const saved = writeStored([
    { key: CONFIG_KEY, value: configJson, expected: beforeConfig, backupMigration: migrationBackups.has(CONFIG_KEY) },
    { key: PROFILES_KEY, value: profilesJson, expected: beforeProfiles, backupMigration: migrationBackups.has(PROFILES_KEY) },
  ]);
  if (saved.isErr()) { if (saved.error.kind === 'compensation') configRecoveryError = saved.error; return err(saved.error); }
  appConfig = structuredClone(candidate); configRevision++; configWarnings = [];
  publishProfilesCandidate(profiles);
  notifyConfigListeners();
  return ok(structuredClone(appConfig));
}

export async function updateConfig(updates: Partial<BoosterConfig>): Promise<BoosterConfig> {
  const result = await updateConfigResult(updates);
  if (result.isErr()) throw result.error;
  return result.value;
}
export async function tempConfig(updates: Partial<BoosterConfig>): Promise<BoosterConfig> {
  const normalized = updates.booster?.siteUrl === ''
    ? { ...updates, booster: { ...updates.booster, siteUrl: SITE_DEFAULT_URL } } : updates;
  const result = await preparePreviewConfigResult(normalized);
  if (result.isErr()) throw result.error;
  return result.value;
}

export function loadConfigResult(): Result<Decoded<BoosterConfig>, ConfigError> {
  configWarnings = [];
  const stored = readStored(CONFIG_KEY);
  if (stored.isErr()) { configRecoveryError = stored.error; return err(stored.error); }
  let raw = stored.value;
  if (raw === null) {
    const old = readStored(OLD_LOCAL_STORAGE_KEY);
    if (old.isErr()) { configRecoveryError = old.error; return err(old.error); }
    raw = old.value;
  }
  if (raw === null) { configRecoveryError = null; return ok({ value: structuredClone(appConfig), raw: null, warnings: [], migrated: false }); }
  const parsed = parseStored(raw);
  if (parsed.isErr()) { configRecoveryError = parsed.error; return err(parsed.error); }
  const decoded = decodeBoosterConfig(parsed.value);
  if (decoded.isErr()) { configRecoveryError = decoded.error; return err(decoded.error); }
  configRecoveryError = null; configWarnings = [...decoded.value.warnings];
  appConfig = structuredClone(decoded.value.value); configRevision++;
  notifyConfigListeners();
  return decoded;
}
export function loadConfigFromStorage(): boolean {
  const result = loadConfigResult();
  return result.isOk() && result.value.raw !== null;
}
export function saveConfigToStorage(): boolean {
  if (configRecoveryError || getProfilesRecoveryError()) return false;
  const configRaw = readStored(CONFIG_KEY), profilesRaw = readStored(PROFILES_KEY);
  if (configRaw.isErr() || profilesRaw.isErr()) return false;
  return commitConfigCandidateResult(appConfig, configRaw.value, profilesRaw.value).isOk();
}
export function resetConfig(): void {
  appConfig = structuredClone(defaultConfig); configRevision++;
  notifyConfigListeners();
}
export async function initializeConfig(): Promise<BoosterConfig> {
  unsubscribeProfiles?.();
  resetConfig();
  loadConfigResult();
  if (typeof window !== 'undefined' && window.config) {
    const old = OldConfigSchema(window.config);
    if (!(old instanceof type.errors)) {
      const decoded = decodeBoosterConfig(mergeConfigCandidate(appConfig, migrateOldConfig(old)));
      if (decoded.isOk()) appConfig = decoded.value.value;
    }
  }
  await initializeProfiles(appConfig);
  const active = getActiveProfile();
  if (active) appConfig = structuredClone(active.boosterConfig);
  // מדיה נטענת לפי בקשה/נגן. init אינו משנה raw או ממתין לרשת חיצונית.
  appConfig = { ...appConfig, appVersion: pkg.version, envVals: getEnvVals() };
  isConfigInitialized = true; configRevision++;
  let lastProfileConfig = JSON.stringify(active?.boosterConfig);
  unsubscribeProfiles = addProfilesListener(next => {
    const active = next.activeProfileId ? next.profiles[next.activeProfileId] : undefined;
    const signature = JSON.stringify(active?.boosterConfig);
    if (signature === lastProfileConfig) return;
    lastProfileConfig = signature;
    if (active && signature !== JSON.stringify(appConfig)) {
      appConfig = structuredClone(active.boosterConfig); configRevision++;
      notifyConfigListeners();
    }
  });
  notifyConfigListeners();
  return structuredClone(appConfig);
}

export function getRandomVideo():
  | { url: string; mimeType: string }
  | undefined {
  const videos = appConfig.video.videos;
  if (videos.length === 0) return undefined;

  const randomIndex = Math.floor(Math.random() * videos.length);
  return videos[randomIndex];
}

export function getAllConfig(): Readonly<BoosterConfig> {
  if (!isConfigInitialized) {
    throw new Error(
      "מערכת ההגדרות לא אותחלה. יש לקרוא ל-initializeConfig לפני השימוש ב-getAllConfig",
    );
  }

  return Object.freeze(structuredClone(appConfig));
}

// === Game Settings API ===
//
// helpers נוחים לקריאה ושמירה של הגדרות-משחק תחת `profile.gameSettings`.
// כל משחק מקבל namespace משלו לפי `gameId`, והקיט שומר את התוכן כ-`unknown`.
// המשחק עצמו אחראי על schema/validation של ההגדרות שלו.
//
// הסיבה שב-`updateGameSettings` אין שימוש ב-`updateConfig`/`deepMerge`:
// ה-`deepMerge` ימזג רקורסיבית. במקום זה אנו עושים **החלפה מלאה** של גוש
// ההגדרות-משחק תוך שמירה על ה-schemaVersion הנוכחי מהרישום.

/**
 * מחזיר את ההגדרות של משחק מסוים מתוך הפרופיל הפעיל,
 * או `undefined` אם אין הגדרות שמורות עבור `gameId` זה (פרופיל חדש או משחק חדש).
 */
export function getGameSettings<T = unknown>(gameId: string): T | undefined {
  const wrapped = getActiveProfileGameSettings(gameId);
  return wrapped?.data as T | undefined;
}

/**
 * שומר הגדרות-משחק תחת `gameId`. החלפה מלאה (לא merge עומק) — כך
 * שמפתחות ישנים שלא נמצאים ב-`settings` החדשות נמחקים. שאר ההגדרות של
 * שאר המשחקים נשמרות כמובן.
 *
 * מחזיר `Result<BoosterConfig, ValidationError>` — לא זורק.
 *
 * @example
 * ```ts
 * const result = await updateGameSettings('find-letter-game', { cooldownMs: 3000 });
 * if (!result.success) {
 *   console.error(result.error.summary);
 *   return;
 * }
 * // result.value הוא BoosterConfig מעודכן
 * ```
 */
export async function updateGameSettings<T = unknown>(
  gameId: string,
  settings: T,
): Promise<Result<BoosterConfig, ValidationError>> {
  // קובע את ה-schemaVersion: המשחק כותב נתונים בצורה הנוכחית, לכן משחק רשום
  // מקבל את ה-currentVersion שלו. אחרת — הגרסה הקיימת, או 1 כברירת מחדל.
  // (בעבר נכתבה תמיד הגרסה הקיימת/1, ואז נתונים עדכניים סומנו כ-v1 והמיגרציה
  // הייתה רצה עליהם שוב בטעינה הבאה.)
  const existing = getActiveProfileGameSettings(gameId);
  const schemaVersion = getRegisteredGameSchemaVersion(gameId) ?? existing?.schemaVersion ?? 1;

  const wrapped = { schemaVersion, data: settings };

  try { setActiveProfileGameSettings(gameId, wrapped); }
  catch (cause) { return err({ kind: "validation", summary: "Game settings persistence failed: " + String(cause) }); }
  notifyConfigListeners();

  return ok(appConfig);
}

/**
 * נרשם לשינויים בהגדרות-משחק ספציפי. מחזיר callback unsubscribe.
 * ה-callback נקרא מיד עם הערך הנוכחי, ובכל פעם שהוא משתנה (כולל החלפת פרופיל).
 */
export function subscribeGameSettings<T = unknown>(
  gameId: string,
  callback: (settings: T | undefined) => void,
): () => void {
  let last: T | undefined = getGameSettings<T>(gameId);
  callback(last);

  // Listen to profile-manager changes (profile switch, game settings update)
  const unsub = addProfilesListener(() => {
    const current = getGameSettings<T>(gameId);
    if (current !== last) {
      last = current;
      callback(current);
    }
  });

  return unsub;
}

export function deepMerge<T extends Record<string, unknown>>(
  target: T,
  source: Partial<T>,
): T {
  for (const key in source) {
    const sourceValue = source[key];
    const targetValue = target[key];

    if (
      typeof sourceValue === "object" &&
      sourceValue !== null &&
      typeof targetValue === "object" &&
      targetValue !== null &&
      key in target
    ) {
      deepMerge(
        targetValue as Record<string, unknown>,
        sourceValue as Record<string, unknown>,
      );
    } else if (typeof target === "object" && target !== null) {
      target[key] = sourceValue as T[Extract<keyof T, string>];
    }
  }
  return target;
}

function cloneBoosterConfig(config: BoosterConfig): BoosterConfig {
  return typeof structuredClone === "function"
    ? structuredClone(config)
    : JSON.parse(JSON.stringify(config));
}

function getEnvVals() {
  const hostname = window.location.hostname,
    fullPath = window.location.href,
    isIframe = window.self !== window.top,
    selfUrl = import.meta.url,
    isDevServer = import.meta.env.DEV as boolean,
    devMode = import.meta.env.DEV,
    deployServer = env.VITE_PRJ_DOMAIN ?? "",
    isDeployServer = (hostname === deployServer);

  return {
    hostname, fullPath, isIframe,
    selfUrl, isDevServer, devMode,
    deployServer, isDeployServer,
    /** @deprecated gingim-specific, always false */
    isDirectToGamePage: false,
    /** @deprecated gingim-specific, always false */
    isGingim: false,
    /** @deprecated gingim-specific, always false */
    isGamePage: false,
    /** @deprecated gingim-specific, always false */
    isBoosterIframe: false,
    /** @deprecated gingim-specific, always false */
    isGamesListPage: false,
    /** @deprecated gingim-specific, always false */
    isGingimHomepage: false,
  };
}

function migrateOldConfig(old: OldConfig): Partial<BoosterConfig> {
  return {
    rewardType: old.mode === "app" ? "app" : "video",
    rewardDisplayDurationMs: old.videoDisplayTimeInMS,
    turnsPerReward: old.turnsPerVideo,
    video: {
      videos: old.videoUrls.map(url => ({ url, mimeType: "video/mp4" })),
      source: old.videoSource,
      googleDriveFolderUrl: old.googleDriveFolderUrl,
      hideProgressBar: old.hideVideoProgress,
    },
    app: { packageName: old.appName },
    system: old.systemConfig,
  };
}
