import { type } from "arktype";
import { BoosterConfigSchema } from "../../schemas";
import type { BoosterConfig } from "../../types";
import { ok, err, type Result } from "../result";
import { getDefaultBoosterConfig } from "./default-config";
import { runBoosterConfigMigrations } from "./migrations";

export interface ConfigError {
  kind:
    | "validation"
    | "unsupported-version"
    | "storage"
    | "conflict"
    | "compensation"
    | "media-load";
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
  typeof value === "object" && value !== null && !Array.isArray(value);

/** מועמד JSON פרטי, גם כאשר ממשק Svelte שולח record/array ריאקטיבי. */
function cloneConfigValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(cloneConfigValue);
  if (isRecord(value))
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, cloneConfigValue(item)]),
    );
  return structuredClone(value);
}

/** מיזוג פרטי של מועמד: מערכים מוחלפים, אף ארגומנט אינו משתנה. */
export function mergeConfigCandidate(base: unknown, patch: unknown): unknown {
  if (!isRecord(base) || !isRecord(patch)) return cloneConfigValue(patch);
  let result = cloneConfigValue(base) as Record<string, unknown>;
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    const next =
      isRecord(value) && isRecord(result[key])
        ? mergeConfigCandidate(result[key], value)
        : cloneConfigValue(value);
    result = { ...result, [key]: next };
  }
  return result;
}

/** פענוח משותף לכל גבולות הקונפיג; תיקון שדות מספריים מותר רק בקריאה היסטורית. */
function decodeBoosterConfigInternal(
  raw: unknown,
  repair = true,
): Result<Decoded<BoosterConfig>, ConfigError> {
  if (!isRecord(raw))
    return err({ kind: "validation", summary: "Config must be a record" });
  const version = raw.schemaVersion ?? 1;
  if (
    !Number.isSafeInteger(version) ||
    (version !== 1 && version !== 2 && version !== 3 && version !== 4)
  ) {
    return err({
      kind: "unsupported-version",
      summary: `Unsupported booster config version: ${version}`,
    });
  }
  const defaults = getDefaultBoosterConfig();
  const merged = mergeConfigCandidate(defaults, raw);
  if (!isRecord(merged))
    return err({ kind: "validation", summary: "Invalid config" });
  const warnings: string[] = [];
  for (const [field, min] of [
    ["turnsPerReward", 1],
    ["rewardDisplayDurationMs", 1000],
  ] as const) {
    const value = merged[field];
    if (
      repair &&
      (typeof value !== "number" || !Number.isSafeInteger(value) || value < min)
    ) {
      merged[field] = defaults[field];
      warnings.push(field);
    }
  }
  const migrated: unknown = runBoosterConfigMigrations(merged);
  const checked = BoosterConfigSchema(migrated);
  if (checked instanceof type.errors)
    return err({ kind: "validation", summary: checked.summary });
  const safeUrl = (url: string) => {
    try {
      const parsed = new URL(url, "https://local.invalid");
      return ["https:", "http:", "blob:"].includes(parsed.protocol);
    } catch {
      return false;
    }
  };
  if (
    checked.video.videos.some(
      (item) => !item.url.trim() || !safeUrl(item.url),
    ) ||
    (checked.booster.siteUrl.trim() && !safeUrl(checked.booster.siteUrl))
  )
    return err({ kind: "validation", summary: "Invalid media URL" });
  return ok({
    value: structuredClone(checked),
    warnings,
    migrated: version !== 4 || warnings.length > 0,
    raw,
  });
}

export function decodeBoosterConfig(
  raw: unknown,
  repair = true,
): Result<Decoded<BoosterConfig>, ConfigError> {
  try {
    return decodeBoosterConfigInternal(raw, repair);
  } catch (cause) {
    return err({ kind: "validation", summary: "Config decode failed", cause });
  }
}
