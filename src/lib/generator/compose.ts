import { GenerateRequest, Genre, LyricLine, Mood } from "@/lib/types";
import { Rng } from "./rng";
import { GENRE_PRESETS, MOOD_PRESETS, GENRE_KEYWORDS, MOOD_KEYWORDS, GenrePreset, MoodPreset } from "./presets";
import {
  buildTriad,
  melodyScaleMidi,
  midiToFreq,
  keyName as formatKeyName,
  degreeToMidi,
  harmonyScaleType,
  SCALES,
  ScaleType,
} from "./theory";
import {
  SAMPLE_RATE,
  addRichNote,
  addNote,
  addKick,
  addSnare,
  addHat,
  lowpass,
  delayEcho,
  normalizeAndClip,
  Envelope,
} from "./synth";

type SectionType = "intro" | "verse" | "chorus" | "bridge" | "outro";
const VOCAL_SECTION_TYPES: SectionType[] = ["verse", "chorus", "bridge"];

interface SectionPlan {
  type: SectionType;
  bars: number;
  label: string;
}

interface BarInfo {
  section: SectionPlan;
  barInSection: number;
  startSec: number;
  degree: number;
}

export interface ComposeResult {
  buffer: Float32Array;
  tempo: number;
  keyName: string;
  structure: string[];
  lyricLines: LyricLine[];
  durationSec: number;
}

const RHYTHM_CELLS: number[][] = [
  [1, 1, 1, 1],
  [0.5, 0.5, 1, 1, 1],
  [1, 0.5, 0.5, 1, 1],
  [0.5, 0.5, 0.5, 0.5, 1, 1],
  [1.5, 0.5, 1, 1],
  [2, 1, 1],
  [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 1],
];

function inferGenres(prompt: string): Genre[] {
  const p = prompt.toLowerCase();
  const found: Genre[] = [];
  for (const [genre, words] of Object.entries(GENRE_KEYWORDS) as [Genre, string[]][]) {
    if (words.some((w) => p.includes(w))) found.push(genre);
  }
  return found;
}

function inferMood(prompt: string): Mood | null {
  const p = prompt.toLowerCase();
  for (const [mood, words] of Object.entries(MOOD_KEYWORDS) as [Mood, string[]][]) {
    if (words.some((w) => p.includes(w))) return mood;
  }
  return null;
}

function buildStructurePlan(
  durationTargetSec: number,
  tempo: number
): { sections: SectionPlan[]; secPerBar: number } {
  const secPerBar = (60 / tempo) * 4;
  const targetBars = Math.max(4, Math.round(durationTargetSec / secPerBar));

  const template: { type: SectionType; weight: number }[] =
    durationTargetSec <= 20
      ? [
          { type: "intro", weight: 2 },
          { type: "verse", weight: 4 },
          { type: "outro", weight: 2 },
        ]
      : durationTargetSec <= 35
      ? [
          { type: "intro", weight: 2 },
          { type: "verse", weight: 4 },
          { type: "chorus", weight: 4 },
          { type: "outro", weight: 2 },
        ]
      : durationTargetSec <= 50
      ? [
          { type: "intro", weight: 2 },
          { type: "verse", weight: 4 },
          { type: "chorus", weight: 4 },
          { type: "verse", weight: 4 },
          { type: "chorus", weight: 4 },
          { type: "outro", weight: 2 },
        ]
      : [
          { type: "intro", weight: 2 },
          { type: "verse", weight: 4 },
          { type: "chorus", weight: 4 },
          { type: "verse", weight: 4 },
          { type: "bridge", weight: 3 },
          { type: "chorus", weight: 4 },
          { type: "outro", weight: 2 },
        ];

  const weightSum = template.reduce((s, t) => s + t.weight, 0);
  const scale = targetBars / weightSum;
  const counts: Record<string, number> = {};

  const sections: SectionPlan[] = template.map((t) => {
    const bars = Math.max(1, Math.round(t.weight * scale));
    counts[t.type] = (counts[t.type] ?? 0) + 1;
    const cap = t.type[0].toUpperCase() + t.type.slice(1);
    const label = t.type === "verse" || t.type === "chorus" ? `${cap} ${counts[t.type]}` : cap;
    return { type: t.type, bars, label };
  });

  return { sections, secPerBar };
}

function estimateSyllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 1;
  const groups = w.match(/[aeiouy]+/g);
  let count = groups ? groups.length : 1;
  if (w.endsWith("e") && count > 1) count -= 1;
  return Math.max(1, count);
}

function lineSyllables(line: string): number {
  const words = line.split(/\s+/).filter(Boolean);
  if (!words.length) return 2;
  return Math.max(2, words.reduce((s, w) => s + estimateSyllables(w), 0));
}

function splitLyricsIntoLines(lyrics: string): string[] {
  const rawLines = lyrics
    .split(/\r?\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (rawLines.length > 1) return rawLines.slice(0, 40);

  const words = lyrics.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  for (let i = 0; i < words.length; i += 6) {
    lines.push(words.slice(i, i + 6).join(" "));
  }
  return lines.slice(0, 40);
}

function chordToneIndices(degree: number, span: number): number[] {
  const candidates = [degree, degree + 2, degree + 4, degree + 7, degree + 9, degree + 11];
  const filtered = candidates.filter((i) => i >= 0 && i < span);
  return filtered.length ? filtered : [Math.min(degree, span - 1)];
}

function pickMelodyIndex(
  rng: Rng,
  prevIdx: number,
  chordTones: number[],
  span: number,
  strong: boolean
): number {
  if (strong && rng.chance(0.7)) return rng.pick(chordTones);
  const step = rng.pick([-2, -1, -1, 1, 1, 2]);
  return Math.max(0, Math.min(span - 1, prevIdx + step));
}

export function generateComposition(request: GenerateRequest, seed: number): ComposeResult {
  const rng = new Rng(seed);

  let genrePool = request.genres.length ? request.genres : inferGenres(request.prompt);
  if (!genrePool.length) genrePool = ["pop"];
  const genreKey = rng.pick(genrePool);
  const genre: GenrePreset = GENRE_PRESETS[genreKey];

  const moodKey: Mood = request.mood ?? inferMood(request.prompt) ?? "happy";
  const mood: MoodPreset = MOOD_PRESETS[moodKey];

  const tempo = Math.round(
    Math.min(160, Math.max(55, rng.range(genre.tempo[0], genre.tempo[1]) * mood.tempoMod))
  );

  const rootPitchClass = rng.int(0, 11);
  const rootMidi = 48 + rootPitchClass;
  const scaleType: ScaleType = mood.scaleType;
  const harmonyScale = SCALES[harmonyScaleType(scaleType)];
  const kName = formatKeyName(rootPitchClass, scaleType);

  const progression = rng.pick(genre.progressions);
  const otherProgressions = genre.progressions.filter((p) => p !== progression);
  const bridgeProgression = otherProgressions.length ? rng.pick(otherProgressions) : progression;

  const { sections, secPerBar } = buildStructurePlan(request.durationSec, tempo);

  const wantVocals = request.vocalMode === "lyrics" && !!request.lyrics && request.lyrics.trim().length > 0;

  // ---- Pass A: lay out every bar with its absolute start time & chord degree ----
  const barPlan: BarInfo[] = [];
  let cursorSec = 0;
  let globalBar = 0;
  for (const section of sections) {
    const activeProgression = section.type === "bridge" ? bridgeProgression : progression;
    for (let b = 0; b < section.bars; b++) {
      barPlan.push({
        section,
        barInSection: b,
        startSec: cursorSec,
        degree: activeProgression[globalBar % activeProgression.length],
      });
      cursorSec += secPerBar;
      globalBar++;
    }
  }
  const musicalDurationSec = cursorSec;
  const tailSec = 1.4;
  const totalSamples = Math.ceil((musicalDurationSec + tailSec) * SAMPLE_RATE);
  const buffer = new Float32Array(totalSamples);

  const melodySpan = 15;
  const melodyScale = melodyScaleMidi(scaleType, rootMidi + 24, melodySpan);
  const vocalScale = melodyScaleMidi(scaleType, rootMidi + 21, melodySpan);
  const brightness = Math.max(0.15, Math.min(1, genre.brightness * mood.brightnessMod));

  let prevLeadIdx = Math.floor(melodySpan / 2);

  // ---- Pass B: instrumental layers (pad, bass, drums, non-vocal lead) ----
  for (const bar of barPlan) {
    const { section, barInSection, startSec, degree } = bar;
    const barStartSample = Math.round(startSec * SAMPLE_RATE);
    const energyFactor =
      section.type === "intro" ? 0.55 :
      section.type === "outro" ? 0.5 :
      section.type === "chorus" ? 1.0 :
      section.type === "bridge" ? 0.8 :
      0.8;
    const chordMidis = buildTriad(scaleType, rootMidi + 12, degree);

    if (genre.usePad) {
      if (section.type === "intro") {
        const env: Envelope = { attack: 0.6, decay: 0.3, sustain: 0.5, release: 0.8 };
        addRichNote(buffer, barStartSample, midiToFreq(chordMidis[0]), secPerBar * 0.98, genre.padWave, env, 0.035);
      } else {
        const env: Envelope = { attack: 0.25, decay: 0.3, sustain: 0.65, release: 0.6 };
        for (const note of chordMidis) {
          addRichNote(buffer, barStartSample, midiToFreq(note), secPerBar * 0.98, genre.padWave, env, 0.05 * energyFactor);
        }
      }
    }

    if (section.type !== "intro" || barInSection > 0) {
      const pattern = genre.bassPattern;
      for (let i = 0; i < pattern.length; i++) {
        const hit = pattern[i];
        const nextBeat = i + 1 < pattern.length ? pattern[i + 1].beat : 4;
        const durBeats = Math.max(0.2, nextBeat - hit.beat);
        const bassMidi = degreeToMidi(harmonyScale, rootMidi - 12, degree + hit.degreeStep);
        const startSample = barStartSample + Math.round((hit.beat / 4) * secPerBar * SAMPLE_RATE);
        const durSec = (durBeats / 4) * secPerBar * 0.95;
        const env: Envelope = { attack: 0.01, decay: 0.08, sustain: 0.75, release: 0.12 };
        addNote(buffer, startSample, midiToFreq(bassMidi), durSec, genre.bassWave, env, 0.16 * energyFactor);
      }
    }

    if (section.type !== "intro" || barInSection >= section.bars - 1) {
      const steps = 16;
      const stepSec = secPerBar / steps;
      for (let s = 0; s < steps; s++) {
        const swingOffset = genre.drums.swing && s % 2 === 1 ? genre.drums.swing * stepSec : 0;
        const stepSample = barStartSample + Math.round(s * stepSec * SAMPLE_RATE + swingOffset * SAMPLE_RATE);
        if (genre.drums.kick[s] > 0) addKick(buffer, stepSample, genre.drums.kick[s] * 0.9 * energyFactor);
        if (genre.drums.snare[s] > 0) addSnare(buffer, stepSample, genre.drums.snare[s] * 0.8 * energyFactor);
        if (genre.drums.hat[s] > 0) addHat(buffer, stepSample, genre.drums.hat[s] * 0.5 * energyFactor, s % 4 === 2 && rng.chance(0.15));
      }
    }

    const isVocalBar = wantVocals && VOCAL_SECTION_TYPES.includes(section.type);
    if (!isVocalBar) {
      const chordToneIdx = chordToneIndices(degree, melodySpan);
      const cell = rng.pick(RHYTHM_CELLS);
      let beatCursor = 0;
      for (const durBeats of cell) {
        const strong = beatCursor === 0 || beatCursor === 2;
        const idx = pickMelodyIndex(rng, prevLeadIdx, chordToneIdx, melodySpan, strong);
        prevLeadIdx = idx;
        const startSample = barStartSample + Math.round((beatCursor / 4) * secPerBar * SAMPLE_RATE);
        const durSec = (durBeats / 4) * secPerBar * 0.9;
        const shouldPlay = section.type !== "intro" || rng.chance(0.6);
        if (shouldPlay && (genre.useArp || rng.chance(0.85))) {
          const env: Envelope = { attack: 0.01, decay: 0.06, sustain: 0.7, release: 0.1 };
          addNote(buffer, startSample, midiToFreq(melodyScale[idx]), durSec, genre.leadWave, env, 0.1 * energyFactor);
        }
        beatCursor += durBeats;
      }
    }
  }

  // ---- Pass C: vocal melody + lyric line timing, spread over vocal bars ----
  const lyricLines: LyricLine[] = [];
  if (wantVocals) {
    const vocalBars = barPlan.filter((b) => VOCAL_SECTION_TYPES.includes(b.section.type));
    const vocalSpans = vocalBars.map((b) => ({ start: b.startSec, end: b.startSec + secPerBar, degree: b.degree }));
    const totalVocalSec = vocalSpans.reduce((s, v) => s + (v.end - v.start), 0);

    if (totalVocalSec > 0) {
      const lines = splitLyricsIntoLines(request.lyrics!.slice(0, 2000));
      const weights = lines.map(lineSyllables);
      const totalWeight = weights.reduce((s, w) => s + w, 0) || 1;

      const toAbsolute = (virtualT: number): { time: number; degree: number } => {
        let covered = 0;
        for (const span of vocalSpans) {
          const len = span.end - span.start;
          if (virtualT <= covered + len || span === vocalSpans[vocalSpans.length - 1]) {
            return { time: span.start + Math.max(0, Math.min(len, virtualT - covered)), degree: span.degree };
          }
          covered += len;
        }
        const last = vocalSpans[vocalSpans.length - 1];
        return { time: last.end, degree: last.degree };
      };

      let prevVocalIdx = Math.floor(melodySpan / 2);
      let cumWeight = 0;
      for (let li = 0; li < lines.length; li++) {
        const w = weights[li];
        const vStart = (cumWeight / totalWeight) * totalVocalSec;
        cumWeight += w;
        const vEnd = (cumWeight / totalWeight) * totalVocalSec;
        const from = toAbsolute(vStart);
        const to = toAbsolute(vEnd);
        const start = from.time;
        const end = Math.max(start + 0.3, to.time);
        lyricLines.push({ text: lines[li], start, end });

        const chordToneIdx = chordToneIndices(from.degree, melodySpan);
        const syllables = w;
        const usableDur = (end - start) * 0.92;
        const noteDur = usableDur / syllables;
        for (let n = 0; n < syllables; n++) {
          const idx = pickMelodyIndex(rng, prevVocalIdx, chordToneIdx, melodySpan, n === 0);
          prevVocalIdx = idx;
          const startSample = Math.round((start + n * noteDur) * SAMPLE_RATE);
          const env: Envelope = { attack: 0.02, decay: 0.05, sustain: 0.8, release: 0.09 };
          addRichNote(buffer, startSample, midiToFreq(vocalScale[idx]), noteDur * 0.85, genre.leadWave, env, 0.14);
        }
      }
    }
  }

  lowpass(buffer, brightness);
  const delayMix = brightness < 0.55 ? 0.22 : 0.1;
  delayEcho(buffer, (60 / tempo) * 0.5, 0.28, delayMix);
  normalizeAndClip(buffer, 0.92);

  return {
    buffer,
    tempo,
    keyName: kName,
    structure: sections.map((s) => s.label),
    lyricLines,
    durationSec: musicalDurationSec + tailSec,
  };
}
