import { NextRequest, NextResponse } from "next/server";
import { generateTrack } from "@/lib/generator";
import { GENRE_PRESETS, MOOD_PRESETS } from "@/lib/generator/presets";
import { Genre, GenerateRequest, Mood } from "@/lib/types";

export const runtime = "nodejs";

const VALID_GENRES = new Set(Object.keys(GENRE_PRESETS));
const VALID_MOODS = new Set(Object.keys(MOOD_PRESETS));
const VALID_DURATIONS = new Set([15, 30, 45, 60]);

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const b = body as Record<string, unknown>;

  const prompt = typeof b.prompt === "string" ? b.prompt.trim().slice(0, 500) : "";
  if (!prompt) {
    return NextResponse.json({ error: "A prompt is required" }, { status: 400 });
  }

  const genres: Genre[] = Array.isArray(b.genres)
    ? (b.genres.filter((g): g is Genre => typeof g === "string" && VALID_GENRES.has(g)) as Genre[]).slice(0, 3)
    : [];

  const mood: Mood = typeof b.mood === "string" && VALID_MOODS.has(b.mood) ? (b.mood as Mood) : "happy";

  const durationSec = VALID_DURATIONS.has(b.durationSec as number)
    ? (b.durationSec as GenerateRequest["durationSec"])
    : 30;

  const vocalMode: GenerateRequest["vocalMode"] = b.vocalMode === "lyrics" ? "lyrics" : "instrumental";
  const lyrics =
    vocalMode === "lyrics" && typeof b.lyrics === "string" ? b.lyrics.trim().slice(0, 2000) : undefined;

  if (vocalMode === "lyrics" && !lyrics) {
    return NextResponse.json({ error: "Lyrics are required in lyrics mode" }, { status: 400 });
  }

  const title = typeof b.title === "string" ? b.title.trim().slice(0, 80) : undefined;

  const request: GenerateRequest = { prompt, genres, mood, durationSec, vocalMode, lyrics, title };

  try {
    const { wav, meta } = generateTrack(request);
    const metaHeader = encodeURIComponent(JSON.stringify(meta));

    return new NextResponse(new Uint8Array(wav), {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        "Content-Length": String(wav.length),
        "X-Track-Meta": metaHeader,
        "Access-Control-Expose-Headers": "X-Track-Meta",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Generation failed", err);
    return NextResponse.json({ error: "Generation failed" }, { status: 500 });
  }
}
