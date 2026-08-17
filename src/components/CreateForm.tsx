"use client";

import { useState } from "react";
import { GenerateRequest, Genre, Mood } from "@/lib/types";
import { GENRE_PRESETS } from "@/lib/generator/presets";

const GENRE_OPTIONS = Object.entries(GENRE_PRESETS).map(([key, preset]) => ({
  key: key as Genre,
  label: preset.label,
}));

const MOOD_OPTIONS: { key: Mood; label: string }[] = [
  { key: "energetic", label: "Energetic" },
  { key: "happy", label: "Happy" },
  { key: "chill", label: "Chill" },
  { key: "melancholic", label: "Melancholic" },
  { key: "epic", label: "Epic" },
  { key: "dark", label: "Dark" },
  { key: "romantic", label: "Romantic" },
  { key: "dreamy", label: "Dreamy" },
];

const DURATION_OPTIONS: GenerateRequest["durationSec"][] = [15, 30, 45, 60];

export default function CreateForm({
  onGenerate,
  isGenerating,
}: {
  onGenerate: (request: GenerateRequest) => void;
  isGenerating: boolean;
}) {
  const [prompt, setPrompt] = useState("");
  const [title, setTitle] = useState("");
  const [genres, setGenres] = useState<Genre[]>([]);
  const [mood, setMood] = useState<Mood>("happy");
  const [durationSec, setDurationSec] = useState<GenerateRequest["durationSec"]>(30);
  const [vocalMode, setVocalMode] = useState<GenerateRequest["vocalMode"]>("instrumental");
  const [lyrics, setLyrics] = useState("");

  function toggleGenre(g: Genre) {
    setGenres((prev) => {
      if (prev.includes(g)) return prev.filter((x) => x !== g);
      if (prev.length >= 3) return prev;
      return [...prev, g];
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim() || isGenerating) return;
    if (vocalMode === "lyrics" && !lyrics.trim()) return;
    onGenerate({
      prompt: prompt.trim(),
      title: title.trim() || undefined,
      genres,
      mood,
      durationSec,
      vocalMode,
      lyrics: vocalMode === "lyrics" ? lyrics.trim() : undefined,
    });
  }

  const canSubmit = prompt.trim().length > 0 && !isGenerating && (vocalMode === "instrumental" || lyrics.trim().length > 0);

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-5 space-y-5"
    >
      <div>
        <label className="block text-sm font-medium text-neutral-300 mb-1.5">
          Describe your song
        </label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="A dreamy synthwave track for a late-night drive, nostalgic and hopeful..."
          rows={3}
          maxLength={500}
          className="w-full resize-none rounded-xl border border-neutral-700 bg-neutral-950 px-3.5 py-3 text-sm placeholder:text-neutral-600 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="block text-sm font-medium text-neutral-300">Styles</span>
          <span className="text-xs text-neutral-500">{genres.length}/3</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {GENRE_OPTIONS.map((g) => (
            <button
              key={g.key}
              type="button"
              onClick={() => toggleGenre(g.key)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors border ${
                genres.includes(g.key)
                  ? "border-purple-500 bg-purple-500/20 text-purple-200"
                  : "border-neutral-700 bg-neutral-950 text-neutral-400 hover:border-neutral-600 hover:text-neutral-200"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-neutral-600">
          Leave blank to auto-detect a style from your description.
        </p>
      </div>

      <div>
        <span className="block text-sm font-medium text-neutral-300 mb-1.5">Mood</span>
        <div className="grid grid-cols-4 gap-2">
          {MOOD_OPTIONS.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setMood(m.key)}
              className={`rounded-lg px-2 py-1.5 text-xs font-medium transition-colors border ${
                mood === m.key
                  ? "border-purple-500 bg-purple-500/20 text-purple-200"
                  : "border-neutral-700 bg-neutral-950 text-neutral-400 hover:border-neutral-600 hover:text-neutral-200"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <span className="block text-sm font-medium text-neutral-300 mb-1.5">Duration</span>
          <div className="flex gap-2">
            {DURATION_OPTIONS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDurationSec(d)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors border ${
                  durationSec === d
                    ? "border-purple-500 bg-purple-500/20 text-purple-200"
                    : "border-neutral-700 bg-neutral-950 text-neutral-400 hover:border-neutral-600 hover:text-neutral-200"
                }`}
              >
                {d}s
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="block text-sm font-medium text-neutral-300 mb-1.5">Vocals</span>
          <div className="flex rounded-lg border border-neutral-700 bg-neutral-950 p-0.5">
            <button
              type="button"
              onClick={() => setVocalMode("instrumental")}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                vocalMode === "instrumental" ? "bg-purple-500/20 text-purple-200" : "text-neutral-400"
              }`}
            >
              Instrumental
            </button>
            <button
              type="button"
              onClick={() => setVocalMode("lyrics")}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                vocalMode === "lyrics" ? "bg-purple-500/20 text-purple-200" : "text-neutral-400"
              }`}
            >
              Custom Lyrics
            </button>
          </div>
        </div>
      </div>

      {vocalMode === "lyrics" && (
        <div>
          <label className="block text-sm font-medium text-neutral-300 mb-1.5">Lyrics</label>
          <textarea
            value={lyrics}
            onChange={(e) => setLyrics(e.target.value)}
            placeholder={"Write one line per line, e.g.\nWalking through the neon rain\nChasing echoes of your name"}
            rows={5}
            maxLength={2000}
            className="w-full resize-none rounded-xl border border-neutral-700 bg-neutral-950 px-3.5 py-3 text-sm placeholder:text-neutral-600 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
          />
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-neutral-300 mb-1.5">
          Title <span className="text-neutral-600 font-normal">(optional)</span>
        </label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Auto-generated from your prompt if left blank"
          maxLength={80}
          className="w-full rounded-xl border border-neutral-700 bg-neutral-950 px-3.5 py-2.5 text-sm placeholder:text-neutral-600 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
        />
      </div>

      <button
        type="submit"
        disabled={!canSubmit}
        className="w-full rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 py-3 text-sm font-semibold text-white transition-opacity disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90"
      >
        {isGenerating ? "Generating..." : "Create Track"}
      </button>
    </form>
  );
}
