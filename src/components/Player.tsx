"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Track } from "@/lib/types";
import CoverArt from "./CoverArt";

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60)
    .toString()
    .padStart(2, "0");
  return `${m}:${s}`;
}

export default function Player({
  track,
  onPlayingChange,
}: {
  track: Track | null;
  onPlayingChange: (playing: boolean) => void;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(track?.durationSec ?? 0);
  const [volume, setVolume] = useState(0.9);
  const [showLyrics, setShowLyrics] = useState(false);

  const audioUrl = useMemo(() => (track ? URL.createObjectURL(track.audioBlob) : null), [track]);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  useEffect(() => {
    if (audioRef.current && audioUrl) {
      const p = audioRef.current.play();
      if (p) p.catch(() => {});
    }
  }, [audioUrl]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  function ensureAnalyser() {
    if (!audioRef.current || sourceRef.current) return;
    try {
      const AudioCtx = window.AudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(audioRef.current);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      analyser.connect(ctx.destination);
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      sourceRef.current = source;
      startLoop();
    } catch {
      // Web Audio unavailable — visualizer is a nice-to-have, playback still works.
    }
  }

  function startLoop() {
    if (rafRef.current) return;
    const tick = () => {
      const analyser = analyserRef.current;
      const canvas = canvasRef.current;
      if (analyser && canvas) {
        const data = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(data);
        const ctx2d = canvas.getContext("2d");
        if (ctx2d) {
          const w = canvas.width;
          const h = canvas.height;
          ctx2d.clearRect(0, 0, w, h);
          const barCount = 32;
          const barWidth = w / barCount;
          for (let i = 0; i < barCount; i++) {
            const v = data[Math.floor((i / barCount) * data.length)] / 255;
            const barH = Math.max(2, v * h);
            ctx2d.fillStyle = `hsl(${280 + i * 3}, 80%, ${50 + v * 20}%)`;
            ctx2d.fillRect(i * barWidth + 1, h - barH, barWidth - 2, barH);
          }
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }

  function togglePlay() {
    if (!audioRef.current) return;
    ensureAnalyser();
    audioCtxRef.current?.resume();
    if (audioRef.current.paused) {
      audioRef.current.play().catch(() => {});
    } else {
      audioRef.current.pause();
    }
  }

  function handleSeek(e: React.ChangeEvent<HTMLInputElement>) {
    const t = Number(e.target.value);
    setCurrentTime(t);
    if (audioRef.current) audioRef.current.currentTime = t;
  }

  function handleVolume(e: React.ChangeEvent<HTMLInputElement>) {
    const v = Number(e.target.value);
    setVolume(v);
    if (audioRef.current) audioRef.current.volume = v;
  }

  const activeLyricIndex =
    track?.lyricLines.findIndex((l) => currentTime >= l.start && currentTime < l.end) ?? -1;

  if (!track) {
    return (
      <div className="border-t border-neutral-800 bg-neutral-950/95 px-4 py-4 text-center text-sm text-neutral-600">
        Generate a track to start listening.
      </div>
    );
  }

  const progressPct = duration > 0 ? (currentTime / duration) * 100 : 0;
  const volumePct = volume * 100;

  return (
    <div className="relative border-t border-neutral-800 bg-neutral-950/95 backdrop-blur px-4 py-3">
      {showLyrics && track.lyricLines.length > 0 && (
        <div className="absolute bottom-full left-0 right-0 mb-2 mx-4 max-h-64 overflow-y-auto rounded-xl border border-neutral-800 bg-neutral-950/98 p-4">
          <div className="space-y-1.5">
            {track.lyricLines.map((line, i) => (
              <p
                key={i}
                className={`text-sm transition-colors ${
                  i === activeLyricIndex ? "text-purple-300 font-semibold" : "text-neutral-500"
                }`}
              >
                {line.text}
              </p>
            ))}
          </div>
        </div>
      )}

      <audio
        ref={audioRef}
        src={audioUrl ?? undefined}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration)) setDuration(e.currentTarget.duration);
        }}
        onPlay={() => {
          setIsPlaying(true);
          onPlayingChange(true);
        }}
        onPause={() => {
          setIsPlaying(false);
          onPlayingChange(false);
        }}
        onEnded={() => {
          setIsPlaying(false);
          onPlayingChange(false);
        }}
      />

      <div className="flex items-center gap-3">
        <CoverArt seed={track.seed} className="h-12 w-12 shrink-0" playing={isPlaying} />

        <div className="min-w-0 w-40 shrink-0">
          <p className="truncate text-sm font-semibold">{track.title}</p>
          <p className="truncate text-xs text-neutral-500">
            {track.keyName} · {track.tempo} BPM
          </p>
        </div>

        <button
          onClick={togglePlay}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-black hover:bg-neutral-200"
          aria-label={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <rect x="5" y="4" width="5" height="16" />
              <rect x="14" y="4" width="5" height="16" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M6 4l15 8-15 8V4z" />
            </svg>
          )}
        </button>

        <span className="w-10 shrink-0 text-right text-xs tabular-nums text-neutral-500">
          {formatTime(currentTime)}
        </span>
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.01}
          value={currentTime}
          onChange={handleSeek}
          style={{ "--fill": `${progressPct}%` } as React.CSSProperties}
          className="h-1 flex-1 cursor-pointer rounded-full"
        />
        <span className="w-10 shrink-0 text-xs tabular-nums text-neutral-500">{formatTime(duration)}</span>

        <canvas ref={canvasRef} width={100} height={28} className="hidden shrink-0 sm:block" />

        <div className="hidden items-center gap-1.5 md:flex">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-neutral-500">
            <path d="M11 5 6 9H2v6h4l5 4V5z" />
          </svg>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={handleVolume}
            style={{ "--fill": `${volumePct}%` } as React.CSSProperties}
            className="h-1 w-20 cursor-pointer rounded-full"
          />
        </div>

        {track.lyricLines.length > 0 && (
          <button
            onClick={() => setShowLyrics((v) => !v)}
            className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              showLyrics ? "bg-purple-500/20 text-purple-200" : "text-neutral-400 hover:bg-neutral-900"
            }`}
          >
            Lyrics
          </button>
        )}

        <a
          href={audioUrl ?? undefined}
          download={`${track.title.replace(/[^a-z0-9]+/gi, "-")}.wav`}
          className="shrink-0 rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200"
          aria-label="Download"
          title="Download WAV"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 3v12m0 0-4-4m4 4 4-4M4 21h16" />
          </svg>
        </a>
      </div>
    </div>
  );
}
