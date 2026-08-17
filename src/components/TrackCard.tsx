"use client";

import { Track } from "@/lib/types";
import CoverArt from "./CoverArt";
import { GENRE_PRESETS } from "@/lib/generator/presets";

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60)
    .toString()
    .padStart(2, "0");
  return `${m}:${s}`;
}

export default function TrackCard({
  track,
  isActive,
  isPlaying,
  onSelect,
  onDelete,
}: {
  track: Track;
  isActive: boolean;
  isPlaying: boolean;
  onSelect: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      onClick={onSelect}
      className={`group relative cursor-pointer rounded-xl border p-3 transition-colors ${
        isActive ? "border-purple-500 bg-purple-500/10" : "border-neutral-800 bg-neutral-900/50 hover:border-neutral-700"
      }`}
    >
      <CoverArt seed={track.seed} playing={isActive && isPlaying} className="aspect-square w-full mb-3" />
      <button
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        className="absolute right-4 top-4 rounded-full bg-black/60 p-1.5 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-black/80"
        aria-label="Delete track"
        title="Delete track"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      </button>
      <h3 className="truncate text-sm font-semibold text-neutral-100">{track.title}</h3>
      <div className="mt-1 flex items-center gap-1.5 text-xs text-neutral-500">
        <span>{formatDuration(track.durationSec)}</span>
        {track.genres.slice(0, 2).map((g) => (
          <span key={g} className="rounded-full bg-neutral-800 px-1.5 py-0.5">
            {GENRE_PRESETS[g]?.label ?? g}
          </span>
        ))}
        {track.vocalMode === "lyrics" && (
          <span className="rounded-full bg-neutral-800 px-1.5 py-0.5">Vocals</span>
        )}
      </div>
    </div>
  );
}
