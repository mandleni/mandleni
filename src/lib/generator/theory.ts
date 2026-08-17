export const NOTE_NAMES = [
  "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B",
] as const;

export type ScaleType =
  | "major"
  | "minor"
  | "dorian"
  | "mixolydian"
  | "phrygian"
  | "minorPentatonic"
  | "majorPentatonic";

export const SCALES: Record<ScaleType, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  minorPentatonic: [0, 3, 5, 7, 10],
  majorPentatonic: [0, 2, 4, 7, 9],
};

// 7-note "harmony" scale used to build diatonic chords, even for genres whose
// melody scale is pentatonic (pentatonic notes are a subset so it still fits).
const HARMONY_PARENT: Record<ScaleType, ScaleType> = {
  major: "major",
  minor: "minor",
  dorian: "dorian",
  mixolydian: "mixolydian",
  phrygian: "phrygian",
  minorPentatonic: "minor",
  majorPentatonic: "major",
};

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function harmonyScaleType(scaleType: ScaleType): ScaleType {
  return HARMONY_PARENT[scaleType];
}

export function keyName(rootPitchClass: number, scaleType: ScaleType): string {
  const label = scaleType === "minor" || scaleType === "minorPentatonic" ? "minor" : scaleType;
  return `${NOTE_NAMES[rootPitchClass]} ${label}`;
}

/** Scale degree -> absolute midi note, given a root midi and octave offset in scale steps. */
export function degreeToMidi(scale: number[], rootMidi: number, degree: number): number {
  const len = scale.length;
  const octave = Math.floor(degree / len);
  const idx = ((degree % len) + len) % len;
  return rootMidi + octave * 12 + scale[idx];
}

/** Build a diatonic triad (root, third, fifth) stacking thirds on the harmony parent scale. */
export function buildTriad(scaleType: ScaleType, rootMidi: number, degree: number): number[] {
  const scale = SCALES[HARMONY_PARENT[scaleType]];
  return [
    degreeToMidi(scale, rootMidi, degree),
    degreeToMidi(scale, rootMidi, degree + 2),
    degreeToMidi(scale, rootMidi, degree + 4),
  ];
}

export function melodyScaleMidi(scaleType: ScaleType, rootMidi: number, span = 14): number[] {
  const scale = SCALES[scaleType];
  const notes: number[] = [];
  for (let d = 0; d < span; d++) notes.push(degreeToMidi(scale, rootMidi, d));
  return notes;
}
