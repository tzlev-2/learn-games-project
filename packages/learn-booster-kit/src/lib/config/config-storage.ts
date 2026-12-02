import { err, ok, type Result } from "../result";
import type { ConfigError } from "./config-validation";

export const CONFIG_KEY = "learn-booster-config";
export const PROFILES_KEY = "learn-booster-profiles:v1";
export function readStored(key: string): Result<string | null, ConfigError> {
  try {
    return ok(localStorage.getItem(key));
  } catch (cause) {
    return err({
      kind: "storage",
      key,
      summary: "Unable to read storage",
      cause,
    });
  }
}
export function parseStored(raw: string): Result<unknown, ConfigError> {
  try {
    return ok(JSON.parse(raw));
  } catch (cause) {
    return err({ kind: "validation", summary: "Invalid stored JSON", cause });
  }
}

export interface StoredWrite {
  key: string;
  value: string;
  expected?: string | null;
  backupMigration?: boolean;
}

/** snapshot לפיצוי בכל כתיבה; גיבוי durable רק לפני החלפת raw שעבר migration/repair. */
export function writeStored(entries: StoredWrite[]): Result<void, ConfigError> {
  const previous: {
    key: string;
    raw: string | null;
    backupMigration: boolean;
  }[] = [];
  for (const entry of entries) {
    const read = readStored(entry.key);
    if (read.isErr()) return err(read.error);
    if (entry.expected !== undefined && read.value !== entry.expected)
      return err({
        kind: "conflict",
        key: entry.key,
        summary: "Storage changed during operation",
      });
    previous.push({
      key: entry.key,
      raw: read.value,
      backupMigration: entry.backupMigration === true,
    });
  }
  try {
    for (const old of previous) {
      if (old.backupMigration && old.raw !== null) {
        // מפתח immutable לפי התוכן: גיבוי קודם אינו נדרס בהמשך.
        const backupKey = `${old.key}:raw-backup:${hash(old.raw)}`;
        const existing = localStorage.getItem(backupKey);
        if (existing !== null && existing !== old.raw)
          throw new Error("Backup key collision");
        if (existing === null) localStorage.setItem(backupKey, old.raw);
      }
    }
  } catch (cause) {
    return err({
      kind: "storage",
      summary: "Raw backup failed; no data overwritten",
      cause,
    });
  }
  let written = 0;
  try {
    for (const entry of entries) {
      localStorage.setItem(entry.key, entry.value);
      written++;
    }
    return ok(undefined);
  } catch (cause) {
    let compensationCause: unknown;
    for (const old of previous.slice(0, written).reverse()) {
      try {
        if (old.raw === null) localStorage.removeItem(old.key);
        else localStorage.setItem(old.key, old.raw);
      } catch (failure) {
        compensationCause = failure;
      }
    }
    return err({
      kind: compensationCause ? "compensation" : "storage",
      summary: "Storage commit failed",
      key: entries[written]?.key,
      cause,
      compensationCause,
    });
  }
}
function hash(text: string): string {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++)
    hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(16);
}
