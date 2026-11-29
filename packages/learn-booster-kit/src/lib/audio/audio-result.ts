export interface AudioCompletion {
  engine: 'audio' | 'fully' | 'web-speech';
  reason: 'ended' | 'estimated';
}
export interface AudioError {
  kind: 'blocked' | 'playback' | 'unavailable' | 'timeout' | 'cancelled';
  summary: string;
  cause?: unknown;
}
