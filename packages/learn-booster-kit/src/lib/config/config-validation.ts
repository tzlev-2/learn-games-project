import { type } from 'arktype';
import { BoosterConfigSchema, ProfilesStateSchema, GameSettingsEntrySchema } from '../../schemas';
import type { BoosterConfig, ProfilesState } from '../../types';
import { ok, err, type Result } from '../result';
import { getDefaultBoosterConfig } from './default-config';
import { runStateMigrations, runBoosterConfigMigrations, runGameSettingsMigrations } from './migrations';

export interface ConfigError {
  kind: 'validation' | 'unsupported-version' | 'storage' | 'conflict' | 'compensation' | 'media-load';
  summary: string;
  cause?: unknown;
  compensationCause?: unknown;
  key?: string;
}
export interface Decoded<T> {
  value: T;
  warnings: string[];
  migrated: boolean;
  raw: unknown;
}
export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** מועמד JSON פרטי, גם כאשר ממשק Svelte שולח record/array ריאקטיבי. */
function cloneConfigValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(cloneConfigValue);
  if (isRecord(value)) return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, cloneConfigValue(item)])
  );
  return structuredClone(value);
}

/** מיזוג פרטי של מועמד: מערכים מוחלפים, אף ארגומנט אינו משתנה. */
export function mergeConfigCandidate(base: unknown, patch: unknown): unknown {
  if (!isRecord(base) || !isRecord(patch)) return cloneConfigValue(patch);
  let result = cloneConfigValue(base) as Record<string, unknown>;
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    const next = isRecord(value) && isRecord(result[key])
      ? mergeConfigCandidate(result[key], value) : cloneConfigValue(value);
    result = { ...result, [key]: next };
  }
  return result;
}

/** פענוח משותף לכל גבולות הקונפיג; תיקון שדות מספריים מותר רק בקריאה היסטורית. */
function decodeBoosterConfigInternal(raw: unknown, repair = true): Result<Decoded<BoosterConfig>, ConfigError> {
  if (!isRecord(raw)) return err({ kind: 'validation', summary: 'Config must be a record' });
  const version = raw.schemaVersion ?? 1;
  if (!Number.isSafeInteger(version) || (version !== 1 && version !== 2)) {
    return err({ kind: 'unsupported-version', summary: `Unsupported booster config version: ${version}` });
  }
  const defaults = getDefaultBoosterConfig();
  const merged = mergeConfigCandidate(defaults, raw);
  if (!isRecord(merged)) return err({ kind: 'validation', summary: 'Invalid config' });
  const warnings: string[] = [];
  for (const [field, min] of [['turnsPerReward', 1], ['rewardDisplayDurationMs', 1000]] as const) {
    const value = merged[field];
    if (repair && (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min)) {
      merged[field] = defaults[field];
      warnings.push(field);
    }
  }
  const migrated: unknown = runBoosterConfigMigrations(merged);
  const checked = BoosterConfigSchema(migrated);
  if (checked instanceof type.errors) return err({ kind: 'validation', summary: checked.summary });
  const safeUrl = (url: string) => { try { const parsed = new URL(url, 'https://local.invalid'); return ['https:', 'http:', 'blob:'].includes(parsed.protocol); } catch { return false; } };
  if (checked.video.videos.some(item => !item.url.trim() || !safeUrl(item.url)) ||
      (checked.booster.siteUrl.trim() && !safeUrl(checked.booster.siteUrl)))
    return err({ kind: 'validation', summary: 'Invalid media URL' });
  return ok({ value: structuredClone(checked), warnings, migrated: version !== 2 || warnings.length > 0, raw });
}

/** מעטפת v1 עוברת במנוע הקיים, לפני אימות הפרופילים וה-dirty באותו decoder. */
function decodeProfilesInternal(raw: unknown): Result<Decoded<ProfilesState>, ConfigError> {
  if (!isRecord(raw)) return err({ kind: 'validation', summary: 'Profiles must be a record' });
  const version = raw.schemaVersion ?? 1;
  if (version !== 1 && version !== 2) return err({ kind: 'unsupported-version', summary: `Unsupported profiles version: ${version}` });
  if (!isRecord(raw.profiles)) return err({ kind: 'validation', summary: 'Profiles map must be a record' });
  // המנוע הישן מקבל רק מבנה שאפשר לפרק בבטחה.
  for (const profile of Object.values(raw.profiles)) {
    if (!isRecord(profile) || (version === 1 && !isRecord(profile.config)))
      return err({ kind: 'validation', summary: 'Invalid profile record' });
    if (version === 1 && profile.config && isRecord(profile.config) &&
      profile.config.gameSettings !== undefined && !isRecord(profile.config.gameSettings))
      return err({ kind: 'validation', summary: 'Invalid legacy game settings' });
  }
  if (version === 1 && raw.dirtyConfig != null && !isRecord(raw.dirtyConfig))
    return err({ kind: 'validation', summary: 'Invalid dirty config' });
  const migrated: unknown = runStateMigrations(raw);
  if (!isRecord(migrated) || !isRecord(migrated.profiles)) return err({ kind: 'validation', summary: 'Invalid migrated profiles' });
  const warnings: string[] = [];
  let changed = version !== 2;
  for (const [id, profile] of Object.entries(migrated.profiles)) {
    if (!isRecord(profile)) return err({ kind: 'validation', summary: 'Invalid profile' });
    const config = decodeBoosterConfig(profile.boosterConfig);
    if (config.isErr()) return err(config.error);
    profile.boosterConfig = config.value.value;
    changed ||= config.value.migrated;
    warnings.push(...config.value.warnings.map(field => `${id}.${field}`));
    if (profile.gameSettings !== undefined) {
      if (!isRecord(profile.gameSettings)) return err({ kind: 'validation', summary: 'Invalid game settings map' });
      for (const [gameId, wrapped] of Object.entries(profile.gameSettings)) {
        const checked = GameSettingsEntrySchema(wrapped);
        if (checked instanceof type.errors || !Number.isSafeInteger(checked.schemaVersion) || checked.schemaVersion < 1)
          return err({ kind: 'validation', summary: 'Invalid game settings entry' });
        const migratedSettings = runGameSettingsMigrations(gameId, checked);
        profile.gameSettings[gameId] = migratedSettings;
        changed ||= migratedSettings.schemaVersion !== checked.schemaVersion;
      }
    }
  }
  if (migrated.dirtyBoosterConfig != null) {
    const dirty = decodeBoosterConfig(migrated.dirtyBoosterConfig);
    if (dirty.isErr()) return err(dirty.error);
    migrated.dirtyBoosterConfig = dirty.value.value;
    changed ||= dirty.value.migrated;
    warnings.push(...dirty.value.warnings.map(field => `dirty.${field}`));
  } else migrated.dirtyBoosterConfig = null;
  const checked = ProfilesStateSchema(migrated);
  if (checked instanceof type.errors) return err({ kind: 'validation', summary: checked.summary });
  if (checked.order.some(id => !checked.profiles[id]) || new Set(checked.order).size !== checked.order.length ||
      Object.entries(checked.profiles).some(([id, p]) => id !== p.id) ||
      (checked.activeProfileId !== null && !checked.profiles[checked.activeProfileId]))
    return err({ kind: 'validation', summary: 'Invalid profile references' });
  return ok({ value: structuredClone(checked), warnings, migrated: changed, raw });
}

export function decodeBoosterConfig(raw: unknown, repair = true): Result<Decoded<BoosterConfig>, ConfigError> {
  try { return decodeBoosterConfigInternal(raw, repair); }
  catch (cause) { return err({ kind: 'validation', summary: 'Config decode failed', cause }); }
}
export function decodeProfiles(raw: unknown): Result<Decoded<ProfilesState>, ConfigError> {
  try { return decodeProfilesInternal(raw); }
  catch (cause) { return err({ kind: 'validation', summary: 'Profiles decode failed', cause }); }
}
