import { err, ok, type Result } from "../result";
import type { MediaError, OwnedVideoUrl } from "../video/media-result";
import type { FullyKiosk } from "../../types";
import { FullyItemSchema } from "../../schemas";
import { type } from "arktype";

const MOVIES_PATH = "/sdcard/Movies/";
const BASE_URL = "https://localhost";

export const isFullyKiosk = (): boolean =>
  typeof window !== "undefined" && !!window.fully;

declare global {
  interface Window {
    fully?: FullyKiosk;
  }
}

export function getFileList(): string[] | false {
  if (!isFullyKiosk()) {
    throw new Error("fully-kiosk API is not available");
  }

  const fileListStr = window.fully!.getFileList(MOVIES_PATH);
  if (!fileListStr) {
    return false;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(fileListStr);
  } catch {
    console.error("[fully-kiosk] Invalid JSON from getFileList");
    return false;
  }

  const result = FullyItemSchema.array()(parsed);
  if (result instanceof type.errors) {
    console.error(
      "[fully-kiosk] getFileList response invalid:",
      result.summary,
    );
    return false;
  }

  const mp4Files = result.filter(
    (item) => item.type === "file" && item.name.endsWith(".mp4"),
  );
  return mp4Files.map((item) => BASE_URL + MOVIES_PATH + item.name);
}

export async function getVideoBlobResult(
  videoUrl: string,
  signal?: AbortSignal,
): Promise<Result<OwnedVideoUrl, MediaError>> {
  if (!videoUrl.startsWith(BASE_URL + "/"))
    return err({ kind: "invalid-source", summary: "Invalid local video URL" });
  const controller = new AbortController();
  let timedOut = false;
  const cancel = () => controller.abort();
  if (signal?.aborted)
    return err({ kind: "cancelled", summary: "Video load cancelled" });
  signal?.addEventListener("abort", cancel, { once: true });
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 30_000);
  try {
    const response = await fetch(videoUrl, { signal: controller.signal });
    if (!response.ok)
      return err({ kind: "network", summary: `Video HTTP ${response.status}` });
    const blob = await response.blob();
    if (controller.signal.aborted)
      return err({
        kind: timedOut ? "timeout" : "cancelled",
        summary: "Video load aborted",
      });
    if (blob.size === 0)
      return err({ kind: "empty-source", summary: "Empty video blob" });
    const url = URL.createObjectURL(blob);
    let released = false;
    return ok({
      url,
      release() {
        if (!released) {
          released = true;
          URL.revokeObjectURL(url);
        }
      },
    });
  } catch (cause) {
    return err({
      kind: timedOut
        ? "timeout"
        : controller.signal.aborted
          ? "cancelled"
          : "network",
      summary: "Video fetch failed",
      cause,
    });
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", cancel);
  }
}
export async function getVideoBlob(videoUrl: string): Promise<string> {
  const loaded = await getVideoBlobResult(videoUrl);
  if (loaded.isErr()) throw loaded.error;
  // בתאימות הישנה אין handle; שחרור בעת יציאה נשאר רק ב-adapter.
  window.addEventListener("unload", loaded.value.release, { once: true });
  return loaded.value.url;
}
