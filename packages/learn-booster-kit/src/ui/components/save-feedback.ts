import { language } from "../language";

/** הודעת שמירה נפרדת ממדיה; גם שגיאה ישנה נשארת כשל מפורש. */
export function settingsSaveErrorMessage(error: unknown): string {
  const details = typeof error === "object" && error !== null ? error : {};
  const kind =
    "reason" in details
      ? details.reason
      : "kind" in details
        ? details.kind
        : undefined;
  if (kind === "conflict") return language.settings.saveConflictError;
  if (kind === "storage" || kind === "compensation")
    return language.settings.saveStorageError;
  if (kind === "validation" || kind === "unsupported-version")
    return language.settings.saveValidationError;
  return language.settings.saveError;
}
