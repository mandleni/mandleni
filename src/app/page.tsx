"use client";

import { useEffect, useState } from "react";
import Sidebar, { View } from "@/components/Sidebar";
import CreateForm from "@/components/CreateForm";
import TrackCard from "@/components/TrackCard";
import Player from "@/components/Player";
import { GenerateRequest, Track, TrackServerMeta } from "@/lib/types";
import { deleteTrack, getAllTracks, saveTrack } from "@/lib/db";

export default function Home() {
  const [view, setView] = useState<View>("create");
  const [tracks, setTracks] = useState<Track[]>([]);
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    getAllTracks()
      .then((t) => {
        setTracks(t);
        if (t.length) setActiveTrackId(t[0].id);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  async function handleGenerate(request: GenerateRequest) {
    setIsGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: "Generation failed" }));
        throw new Error(body.error ?? "Generation failed");
      }
      const metaHeader = res.headers.get("X-Track-Meta");
      if (!metaHeader) throw new Error("Missing track metadata from server");
      const meta = JSON.parse(decodeURIComponent(metaHeader)) as TrackServerMeta;
      const blob = await res.blob();

      const track: Track = {
        id: meta.id,
        title: meta.title,
        prompt: request.prompt,
        genres: request.genres,
        mood: request.mood,
        vocalMode: request.vocalMode,
        lyrics: request.lyrics,
        lyricLines: meta.lyricLines,
        tempo: meta.tempo,
        keyName: meta.keyName,
        seed: meta.seed,
        durationSec: meta.durationSec,
        structure: meta.structure,
        createdAt: Date.now(),
        audioBlob: blob,
      };

      await saveTrack(track);
      setTracks((prev) => [track, ...prev]);
      setActiveTrackId(track.id);
      setView("library");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleDelete(id: string) {
    setTracks((prev) => prev.filter((t) => t.id !== id));
    if (activeTrackId === id) {
      setActiveTrackId(null);
      setIsPlaying(false);
    }
    await deleteTrack(id).catch(() => {});
  }

  const activeTrack = tracks.find((t) => t.id === activeTrackId) ?? null;

  return (
    <div className="flex h-screen flex-col md:flex-row">
      <Sidebar view={view} onChangeView={setView} trackCount={tracks.length} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-neutral-800 px-4 py-3 md:hidden">
          <span className="text-lg font-bold">Cadence</span>
          <div className="flex gap-1">
            <button
              onClick={() => setView("create")}
              className={`rounded-lg px-3 py-1.5 text-sm ${view === "create" ? "bg-neutral-800" : "text-neutral-400"}`}
            >
              Create
            </button>
            <button
              onClick={() => setView("library")}
              className={`rounded-lg px-3 py-1.5 text-sm ${view === "library" ? "bg-neutral-800" : "text-neutral-400"}`}
            >
              Library
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="mx-auto max-w-5xl">
            {error && (
              <div className="mb-4 rounded-lg border border-red-900 bg-red-950/60 px-4 py-3 text-sm text-red-300">
                {error}
              </div>
            )}

            {view === "create" ? (
              <div className="mx-auto max-w-xl">
                <h1 className="mb-1 text-2xl font-bold">Create a track</h1>
                <p className="mb-6 text-sm text-neutral-500">
                  Describe a vibe, pick a style and mood, and Cadence composes an original piece —
                  melody, chords, bass and drums generated from scratch.
                </p>
                <CreateForm onGenerate={handleGenerate} isGenerating={isGenerating} />
                {isGenerating && (
                  <div className="mt-4 flex items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-900/60 px-4 py-3 text-sm text-neutral-400">
                    <span className="h-2 w-2 animate-ping rounded-full bg-purple-500" />
                    Composing your track — arranging chords, melody, bass and drums...
                  </div>
                )}
              </div>
            ) : (
              <div>
                <div className="mb-6 flex items-center justify-between">
                  <h1 className="text-2xl font-bold">Your Library</h1>
                  <button
                    onClick={() => setView("create")}
                    className="rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 px-4 py-2 text-sm font-semibold"
                  >
                    + New track
                  </button>
                </div>
                {!loaded ? (
                  <p className="text-sm text-neutral-500">Loading library...</p>
                ) : tracks.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-neutral-800 py-16 text-center">
                    <p className="text-sm text-neutral-500">
                      No tracks yet. Head to Create to generate your first song.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                    {tracks.map((t) => (
                      <TrackCard
                        key={t.id}
                        track={t}
                        isActive={t.id === activeTrackId}
                        isPlaying={isPlaying}
                        onSelect={() => setActiveTrackId(t.id)}
                        onDelete={() => handleDelete(t.id)}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </main>

        <Player key={activeTrack?.id ?? "none"} track={activeTrack} onPlayingChange={setIsPlaying} />
      </div>
    </div>
  );
}
