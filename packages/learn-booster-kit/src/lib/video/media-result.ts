export interface MediaError {
  kind:
    | "empty-source"
    | "network"
    | "invalid-source"
    | "playback"
    | "blocked"
    | "unavailable"
    | "timeout"
    | "cancelled";
  summary: string;
  cause?: unknown;
}
export interface OwnedVideoUrl {
  url: string;
  /** משחרר רק URL שנוצר עבור handle זה, פעם אחת. */
  release(): void;
}
