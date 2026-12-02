import { err, ok, type Result } from "../result";
import type { MediaError } from "./media-result";
import type { Config, VideoItem, VideoList } from "../../types";
import {
  extractGoogleDriveFolderId,
  getFolderVideosUrls,
  getFolderVideosUrlsResult,
} from "./google-drive-video";
import { shuffleArray } from "../utils/shuffle-array";
import { getFileList } from "../fully-kiosk/fully-kiosk";
import { log } from "../logger.svelte";
import { env } from "../config/env";

const devMode = import.meta.env.DEV,
  selfUrl = import.meta.url;

export function urlsToVideoItems(
  urls: string[],
  defaultMimeType: string = "video/mp4",
): VideoList {
  return urls.map((url) => {
    let mimeType = defaultMimeType;
    const extension = url.split(".").pop()?.toLowerCase();

    if (extension) {
      switch (extension) {
        case "mp4":
          mimeType = "video/mp4";
          break;
        case "webm":
          mimeType = "video/webm";
          break;
        case "ogg":
        case "ogv":
          mimeType = "video/ogg";
          break;
        case "mov":
          mimeType = "video/quicktime";
          break;
        case "avi":
          mimeType = "video/x-msvideo";
          break;
        case "wmv":
          mimeType = "video/x-ms-wmv";
          break;
        case "flv":
          mimeType = "video/x-flv";
          break;
        case "m3u8":
          mimeType = "application/x-mpegURL";
          break;
        case "ts":
          mimeType = "video/MP2T";
          break;
        case "3gp":
          mimeType = "video/3gpp";
          break;
        case "mkv":
          mimeType = "video/x-matroska";
          break;
      }
    }

    return { url, mimeType };
  });
}

export function createLocalVideoItem(): VideoItem {
  const baseUrl = new URL(selfUrl).origin.toString();
  const localVideo = new URL("videos/video.webm", baseUrl).toString();
  const fallbackVideo =
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4";

  const url = fallbackVideo;
  const extension = url.split(".").pop()?.toLowerCase();
  const mimeType = "video/mp4";

  void localVideo;
  void extension;
  void devMode;

  return { url, mimeType };
}

export async function loadGoogleDriveVideos(
  folderUrl?: string,
): Promise<VideoList> {
  if (!folderUrl) {
    console.warn("לא סופקה כתובת URL של תיקיית גוגל דרייב");
    return [];
  }

  try {
    const googleDriveFolderId = extractGoogleDriveFolderId(folderUrl);
    const driveUrls = await getFolderVideosUrls(googleDriveFolderId);

    if (driveUrls.length > 0) {
      return urlsToVideoItems(driveUrls);
    } else {
      console.warn("לא נמצאו סרטונים בתיקיית גוגל דרייב");
      return [];
    }
  } catch (error) {
    console.error("שגיאה בקבלת סרטונים מגוגל דרייב:", error);
    return [];
  }
}

export async function loadDefaultGoogleDriveVideos(): Promise<VideoList> {
  const rawDefaultFolder = env.VITE_GOOGLE_DRIVE_DEFAULT_FOLDER;

  if (!rawDefaultFolder) {
    console.error(
      "[learn-booster] VITE_GOOGLE_DRIVE_DEFAULT_FOLDER חסר או לא מוגדר. " +
        "לא ניתן לטעון סרטונים מתיקיית ברירת המחדל",
    );
    return [];
  }

  try {
    const defaultFolderId = extractGoogleDriveFolderId(rawDefaultFolder);
    const driveUrls = await getFolderVideosUrls(defaultFolderId);

    if (driveUrls.length > 0) {
      return urlsToVideoItems(driveUrls);
    } else {
      console.warn("לא נמצאו סרטונים בתיקיית גוגל דרייב ברירת המחדל");
      return [];
    }
  } catch (error) {
    console.error("שגיאה בקבלת סרטונים מתיקיית ברירת המחדל:", error);
    return [];
  }
}

export async function loadLocalVideos(): Promise<VideoList> {
  try {
    if (window.fully) {
      const fileList = getFileList();
      if (fileList && fileList.length > 0) {
        return urlsToVideoItems(fileList);
      } else {
        console.warn("לא נמצאו סרטונים מקומיים ב-Fully Kiosk");
      }
    }

    return [createLocalVideoItem()];
  } catch (error) {
    console.error("שגיאה בטעינת סרטונים מקומיים:", error);
    return [createLocalVideoItem()];
  }
}

export interface LoadedVideos {
  videos: VideoList;
  source: Config["video"]["source"];
  fallback: boolean;
}

/** אותה טעינה עם מקור/fallback מפורשים ושגיאה במקום רשימה ריקה מטעה. */
export async function loadVideoUrlsResult(
  config: Config,
): Promise<Result<LoadedVideos, MediaError>> {
  if (config.rewardType !== "video")
    return err({ kind: "invalid-source", summary: "Reward is not video" });
  try {
    let videos: VideoList = [];
    let fallback = false;
    if (config.video.source === "local") {
      if (typeof window !== "undefined" && window.fully) {
        const files = getFileList();
        if (files && files.length) videos = urlsToVideoItems(files);
        else return err({ kind: "empty-source", summary: "No local videos" });
      } else {
        videos = config.video.videos.length
          ? structuredClone(config.video.videos)
          : [createLocalVideoItem()];
        fallback = config.video.videos.length === 0;
      }
    } else if (config.video.source === "google-drive") {
      const requested = config.video.googleDriveFolderUrl;
      const defaultFolder = env.VITE_GOOGLE_DRIVE_DEFAULT_FOLDER;
      let firstFailure: MediaError | undefined;
      if (requested) {
        const result = await getFolderVideosUrlsResult(
          extractGoogleDriveFolderId(requested),
        );
        if (result.isOk()) videos = urlsToVideoItems(result.value);
        else firstFailure = result.error;
      }
      if (videos.length === 0 && defaultFolder && requested !== defaultFolder) {
        fallback = true;
        const result = await getFolderVideosUrlsResult(
          extractGoogleDriveFolderId(defaultFolder),
        );
        if (result.isErr()) return err(result.error);
        videos = urlsToVideoItems(result.value);
      }
      if (!videos.length && firstFailure) return err(firstFailure);
    } else
      return err({
        kind: "unavailable",
        summary: "Video source is not supported",
      });
    if (!videos.length)
      return err({ kind: "empty-source", summary: "No videos in source" });
    return ok({
      videos: shuffleArray([...videos]),
      source: config.video.source,
      fallback,
    });
  } catch (cause) {
    return err({ kind: "network", summary: "Video load failed", cause });
  }
}
export async function loadVideoUrls(config: Config): Promise<VideoList> {
  const loaded = await loadVideoUrlsResult(config);
  return loaded.isOk() ? loaded.value.videos : [];
}

export function getRandomVideo(videos: VideoList): VideoItem | undefined {
  if (videos.length === 0) return undefined;

  const randomIndex = Math.floor(Math.random() * videos.length);
  return videos[randomIndex];
}
