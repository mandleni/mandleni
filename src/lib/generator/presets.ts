import { Genre, Mood } from "@/lib/types";
import { ScaleType } from "./theory";

export type Waveform = "sine" | "triangle" | "saw" | "square";

export interface DrumStyle {
  /** 16-step grids per instrument, 1 = hit, values 0-1 for accent velocity. */
  kick: number[];
  snare: number[];
  hat: number[];
  swing: number; // 0-0.3, delays odd 16th notes
}

export interface BassHit {
  beat: number;
  degreeStep: number; // 0=root, 2=third, 4=fifth, 6=seventh (scale-step offsets)
}

export interface GenrePreset {
  label: string;
  tempo: [number, number];
  leadWave: Waveform;
  padWave: Waveform;
  bassWave: Waveform;
  progressions: number[][]; // scale-degree roots, 0-indexed
  drums: DrumStyle;
  brightness: number; // 0-1, controls lowpass cutoff
  useArp: boolean;
  usePad: boolean;
  bassPattern: BassHit[];
}

const FOUR_ON_FLOOR: DrumStyle = {
  kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
  snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
  hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0.6],
  swing: 0,
};

const BOOM_BAP: DrumStyle = {
  kick: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0],
  snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0.3],
  hat: [1, 0, 0.6, 0, 1, 0, 0.6, 0.4, 1, 0, 0.6, 0, 1, 0, 0.6, 0.4],
  swing: 0.18,
};

const ROCK_BACKBEAT: DrumStyle = {
  kick: [1, 0, 0, 0.3, 0, 0, 1, 0, 1, 0, 0, 0.3, 0, 0, 1, 0],
  snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
  hat: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  swing: 0,
};

const BALLAD_SPARSE: DrumStyle = {
  kick: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
  snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
  hat: [0.5, 0, 0, 0.3, 0.5, 0, 0, 0.3, 0.5, 0, 0, 0.3, 0.5, 0, 0, 0.3],
  swing: 0.1,
};

const NONE_DRUMS: DrumStyle = {
  kick: new Array(16).fill(0),
  snare: new Array(16).fill(0),
  hat: new Array(16).fill(0),
  swing: 0,
};

const TRAP_HAT: DrumStyle = {
  kick: [1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0],
  snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
  hat: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  swing: 0,
};

export const GENRE_PRESETS: Record<Genre, GenrePreset> = {
  pop: {
    label: "Pop",
    tempo: [100, 122],
    leadWave: "triangle",
    padWave: "sine",
    bassWave: "triangle",
    progressions: [[0, 4, 5, 3], [5, 3, 0, 4], [0, 5, 3, 4]],
    drums: FOUR_ON_FLOOR,
    brightness: 0.75,
    useArp: false,
    usePad: true,
    bassPattern: [
      { beat: 0, degreeStep: 0 },
      { beat: 1, degreeStep: 0 },
      { beat: 2, degreeStep: 4 },
      { beat: 3, degreeStep: 0 },
    ],
  },
  synthwave: {
    label: "Synthwave",
    tempo: [84, 104],
    leadWave: "saw",
    padWave: "saw",
    bassWave: "square",
    progressions: [[5, 3, 0, 4], [0, 5, 3, 4]],
    drums: FOUR_ON_FLOOR,
    brightness: 0.65,
    useArp: true,
    usePad: true,
    bassPattern: [
      { beat: 0, degreeStep: 0 },
      { beat: 0.5, degreeStep: 0 },
      { beat: 1, degreeStep: 0 },
      { beat: 1.5, degreeStep: 0 },
      { beat: 2, degreeStep: 4 },
      { beat: 2.5, degreeStep: 4 },
      { beat: 3, degreeStep: 0 },
      { beat: 3.5, degreeStep: 0 },
    ],
  },
  lofi: {
    label: "Lo-fi",
    tempo: [68, 84],
    leadWave: "sine",
    padWave: "sine",
    bassWave: "sine",
    progressions: [[1, 4, 0, 5], [0, 3, 1, 4]],
    drums: BOOM_BAP,
    brightness: 0.35,
    useArp: false,
    usePad: true,
    bassPattern: [
      { beat: 0, degreeStep: 0 },
      { beat: 1.5, degreeStep: 4 },
      { beat: 2, degreeStep: 0 },
      { beat: 3, degreeStep: 4 },
    ],
  },
  edm: {
    label: "EDM",
    tempo: [124, 132],
    leadWave: "saw",
    padWave: "saw",
    bassWave: "square",
    progressions: [[5, 3, 0, 4], [0, 4, 5, 3]],
    drums: FOUR_ON_FLOOR,
    brightness: 0.9,
    useArp: true,
    usePad: true,
    bassPattern: [
      { beat: 0, degreeStep: 0 },
      { beat: 0.5, degreeStep: 0 },
      { beat: 1, degreeStep: 0 },
      { beat: 1.5, degreeStep: 0 },
      { beat: 2, degreeStep: 0 },
      { beat: 2.5, degreeStep: 0 },
      { beat: 3, degreeStep: 0 },
      { beat: 3.5, degreeStep: 0 },
    ],
  },
  hiphop: {
    label: "Hip-Hop",
    tempo: [78, 96],
    leadWave: "square",
    padWave: "sine",
    bassWave: "square",
    progressions: [[0, 3, 1, 4], [1, 4, 0, 0]],
    drums: TRAP_HAT,
    brightness: 0.55,
    useArp: false,
    usePad: true,
    bassPattern: [
      { beat: 0, degreeStep: 0 },
      { beat: 0.75, degreeStep: 0 },
      { beat: 2, degreeStep: 4 },
      { beat: 2.5, degreeStep: 0 },
    ],
  },
  rock: {
    label: "Rock",
    tempo: [110, 140],
    leadWave: "square",
    padWave: "saw",
    bassWave: "triangle",
    progressions: [[0, 3, 4, 0], [5, 3, 0, 4]],
    drums: ROCK_BACKBEAT,
    brightness: 0.7,
    useArp: false,
    usePad: false,
    bassPattern: [
      { beat: 0, degreeStep: 0 },
      { beat: 0.5, degreeStep: 0 },
      { beat: 1, degreeStep: 0 },
      { beat: 1.5, degreeStep: 0 },
      { beat: 2, degreeStep: 4 },
      { beat: 2.5, degreeStep: 4 },
      { beat: 3, degreeStep: 0 },
      { beat: 3.5, degreeStep: 0 },
    ],
  },
  cinematic: {
    label: "Cinematic",
    tempo: [66, 90],
    leadWave: "sine",
    padWave: "sine",
    bassWave: "sine",
    progressions: [[0, 5, 3, 4], [5, 3, 4, 0]],
    drums: BALLAD_SPARSE,
    brightness: 0.5,
    useArp: false,
    usePad: true,
    bassPattern: [{ beat: 0, degreeStep: 0 }],
  },
  acoustic: {
    label: "Acoustic",
    tempo: [80, 104],
    leadWave: "triangle",
    padWave: "sine",
    bassWave: "sine",
    progressions: [[0, 4, 5, 3], [0, 3, 4, 4]],
    drums: BALLAD_SPARSE,
    brightness: 0.55,
    useArp: false,
    usePad: false,
    bassPattern: [
      { beat: 0, degreeStep: 0 },
      { beat: 2, degreeStep: 4 },
    ],
  },
  jazz: {
    label: "Jazz",
    tempo: [90, 116],
    leadWave: "triangle",
    padWave: "sine",
    bassWave: "sine",
    progressions: [[1, 4, 0, 0], [2, 5, 1, 4]],
    drums: BOOM_BAP,
    brightness: 0.5,
    useArp: false,
    usePad: true,
    bassPattern: [
      { beat: 0, degreeStep: 0 },
      { beat: 1, degreeStep: 2 },
      { beat: 2, degreeStep: 4 },
      { beat: 3, degreeStep: 6 },
    ],
  },
  ambient: {
    label: "Ambient",
    tempo: [60, 76],
    leadWave: "sine",
    padWave: "sine",
    bassWave: "sine",
    progressions: [[0, 5, 3, 4]],
    drums: NONE_DRUMS,
    brightness: 0.3,
    useArp: false,
    usePad: true,
    bassPattern: [{ beat: 0, degreeStep: 0 }],
  },
};

export interface MoodPreset {
  scaleType: ScaleType;
  tempoMod: number; // multiplier
  brightnessMod: number; // multiplier
}

export const MOOD_PRESETS: Record<Mood, MoodPreset> = {
  energetic: { scaleType: "mixolydian", tempoMod: 1.08, brightnessMod: 1.15 },
  happy: { scaleType: "major", tempoMod: 1.02, brightnessMod: 1.1 },
  chill: { scaleType: "majorPentatonic", tempoMod: 0.92, brightnessMod: 0.85 },
  melancholic: { scaleType: "minor", tempoMod: 0.9, brightnessMod: 0.75 },
  epic: { scaleType: "minor", tempoMod: 1.0, brightnessMod: 1.05 },
  dark: { scaleType: "phrygian", tempoMod: 0.95, brightnessMod: 0.6 },
  romantic: { scaleType: "dorian", tempoMod: 0.94, brightnessMod: 0.8 },
  dreamy: { scaleType: "minorPentatonic", tempoMod: 0.9, brightnessMod: 0.7 },
};

export const GENRE_KEYWORDS: Record<Genre, string[]> = {
  pop: ["pop", "catchy", "radio", "mainstream"],
  synthwave: ["synthwave", "retro", "80s", "neon", "outrun"],
  lofi: ["lofi", "lo-fi", "chillhop", "study", "rain"],
  edm: ["edm", "dance", "club", "house", "festival", "drop"],
  hiphop: ["hip hop", "hiphop", "rap", "trap", "beat"],
  rock: ["rock", "guitar", "band", "punk", "metal"],
  cinematic: ["cinematic", "orchestral", "film", "trailer", "epic score"],
  acoustic: ["acoustic", "folk", "unplugged", "campfire"],
  jazz: ["jazz", "swing", "sax", "lounge"],
  ambient: ["ambient", "atmosphere", "drone", "meditation", "space"],
};

export const MOOD_KEYWORDS: Record<Mood, string[]> = {
  energetic: ["energetic", "upbeat", "hype", "powerful", "driving"],
  happy: ["happy", "joyful", "fun", "bright", "cheerful"],
  chill: ["chill", "relaxed", "laid back", "smooth", "calm"],
  melancholic: ["sad", "melancholic", "bittersweet", "longing", "blue"],
  epic: ["epic", "heroic", "triumphant", "grand"],
  dark: ["dark", "sinister", "tense", "villain", "horror"],
  romantic: ["romantic", "love", "tender", "intimate"],
  dreamy: ["dreamy", "ethereal", "floating", "nostalgic", "hazy"],
};
