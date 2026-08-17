export type Mood =
  | "energetic"
  | "happy"
  | "chill"
  | "melancholic"
  | "epic"
  | "dark"
  | "romantic"
  | "dreamy";

export type Genre =
  | "pop"
  | "synthwave"
  | "lofi"
  | "edm"
  | "hiphop"
  | "rock"
  | "cinematic"
  | "acoustic"
  | "jazz"
  | "ambient";

export interface GenerateRequest {
  prompt: string;
  genres: Genre[];
  mood: Mood;
  durationSec: 15 | 30 | 45 | 60;
  vocalMode: "instrumental" | "lyrics";
  lyrics?: string;
  title?: string;
}

export interface LyricLine {
  text: string;
  start: number;
  end: number;
}

export interface TrackServerMeta {
  id: string;
  title: string;
  tempo: number;
  keyName: string;
  seed: number;
  durationSec: number;
  structure: string[];
  lyricLines: LyricLine[];
}

export interface Track {
  id: string;
  title: string;
  prompt: string;
  genres: Genre[];
  mood: Mood;
  vocalMode: "instrumental" | "lyrics";
  lyrics?: string;
  lyricLines: LyricLine[];
  tempo: number;
  keyName: string;
  seed: number;
  durationSec: number;
  structure: string[];
  createdAt: number;
  audioBlob: Blob;
}
