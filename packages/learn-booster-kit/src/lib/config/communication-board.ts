import { type } from "arktype";
import { defineGameSettings } from "./game-settings";

const BoardUrlSchema = type("string").narrow((value) => {
  if (!value.trim()) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
});
const BoardSettingsSchema = type({ url: BoardUrlSchema });
export type CommunicationBoardSettings = typeof BoardSettingsSchema.infer;

/** מסמך נלווה באותו store: ברירת מחדל למשחק ודריסות דלילות לכל פרופיל. */
export function defineCommunicationBoardSettings(gameId: string) {
  return defineGameSettings({
    gameId: `kit:communication-board:${gameId}`,
    defaults: { url: "" },
    schema: BoardSettingsSchema,
    currentVersion: 1,
    migrate: (data) => data,
  });
}
