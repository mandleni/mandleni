import { randomUUID } from "crypto";
import { GenerateRequest, TrackServerMeta } from "@/lib/types";
import { generateComposition } from "./compose";
import { encodeWav } from "./wav";
import { hashString } from "./rng";

function deriveTitle(request: GenerateRequest): string {
  if (request.title && request.title.trim()) return request.title.trim().slice(0, 80);
  const words = request.prompt.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    const picked = words.slice(0, 5).join(" ");
    return (picked[0]?.toUpperCase() ?? "") + picked.slice(1);
  }
  const moodLabel = request.mood ? request.mood[0].toUpperCase() + request.mood.slice(1) : "New";
  const genreLabel = request.genres[0] ? request.genres[0][0].toUpperCase() + request.genres[0].slice(1) : "Track";
  return `${moodLabel} ${genreLabel}`;
}

export function generateTrack(request: GenerateRequest): { wav: Buffer; meta: TrackServerMeta } {
  const seedBase = hashString(
    `${request.prompt}|${request.genres.join(",")}|${request.mood}|${request.vocalMode}|${request.lyrics ?? ""}`
  );
  const seed = (seedBase ^ (Date.now() & 0xffffffff) ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;

  const composition = generateComposition(request, seed);
  const wav = encodeWav(composition.buffer);

  const meta: TrackServerMeta = {
    id: randomUUID(),
    title: deriveTitle(request),
    tempo: composition.tempo,
    keyName: composition.keyName,
    seed,
    durationSec: composition.durationSec,
    structure: composition.structure,
    lyricLines: composition.lyricLines,
  };

  return { wav, meta };
}
