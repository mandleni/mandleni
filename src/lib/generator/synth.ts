import { Waveform } from "./presets";

export const SAMPLE_RATE = 44100;

export interface Envelope {
  attack: number;
  decay: number;
  sustain: number;
  release: number;
}

export function envelopeAt(t: number, durSec: number, env: Envelope): number {
  const { attack, decay, sustain, release } = env;
  if (t < 0) return 0;
  if (t < attack) return attack > 0 ? t / attack : 1;
  if (t < attack + decay) {
    const d = decay > 0 ? (t - attack) / decay : 1;
    return 1 - (1 - sustain) * d;
  }
  if (t < durSec) return sustain;
  if (t < durSec + release) {
    return release > 0 ? sustain * (1 - (t - durSec) / release) : 0;
  }
  return 0;
}

function oscSample(phase: number, wave: Waveform): number {
  const p = phase - Math.floor(phase);
  switch (wave) {
    case "sine":
      return Math.sin(2 * Math.PI * p);
    case "triangle":
      return 4 * Math.abs(p - 0.5) - 1;
    case "saw":
      return 2 * p - 1;
    case "square":
      return p < 0.5 ? 1 : -1;
  }
}

/** Renders a single sustained note into the buffer (additive, mono). */
export function addNote(
  buf: Float32Array,
  startSample: number,
  freqHz: number,
  durSec: number,
  wave: Waveform,
  env: Envelope,
  gain: number,
  detune = 0
): void {
  const totalSec = durSec + env.release;
  const totalSamples = Math.min(
    Math.floor(totalSec * SAMPLE_RATE),
    buf.length - startSample
  );
  if (totalSamples <= 0) return;
  const f2 = freqHz * Math.pow(2, detune / 1200);
  for (let i = 0; i < totalSamples; i++) {
    const idx = startSample + i;
    if (idx < 0 || idx >= buf.length) continue;
    const t = i / SAMPLE_RATE;
    const env_ = envelopeAt(t, durSec, env);
    if (env_ <= 0) continue;
    const phase = (idx * f2) / SAMPLE_RATE;
    buf[idx] += oscSample(phase, wave) * env_ * gain;
  }
}

/** Simple detuned two-oscillator pad/lead note for a fuller sound. */
export function addRichNote(
  buf: Float32Array,
  startSample: number,
  freqHz: number,
  durSec: number,
  wave: Waveform,
  env: Envelope,
  gain: number
): void {
  addNote(buf, startSample, freqHz, durSec, wave, env, gain * 0.65, -6);
  addNote(buf, startSample, freqHz, durSec, wave, env, gain * 0.65, 6);
}

let noiseSeed = 12345;
function fastNoise(): number {
  // xorshift32, fast + deterministic-enough for texture (not composition).
  noiseSeed ^= noiseSeed << 13;
  noiseSeed ^= noiseSeed >>> 17;
  noiseSeed ^= noiseSeed << 5;
  noiseSeed |= 0;
  return (noiseSeed / 2147483648) % 1;
}

function ampEnvExp(t: number, decaySec: number): number {
  if (t < 0) return 0;
  return Math.exp((-5 * t) / Math.max(decaySec, 0.001));
}

export function addKick(buf: Float32Array, startSample: number, gain = 1): void {
  const dur = 0.28;
  const n = Math.min(Math.floor(dur * SAMPLE_RATE), buf.length - startSample);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const idx = startSample + i;
    if (idx < 0 || idx >= buf.length) continue;
    const t = i / SAMPLE_RATE;
    const freq = 150 * Math.exp(-t * 28) + 42;
    phase += freq / SAMPLE_RATE;
    const amp = ampEnvExp(t, 0.16);
    const click = t < 0.003 ? (1 - t / 0.003) * 0.6 : 0;
    buf[idx] += (Math.sin(2 * Math.PI * phase) * amp + (fastNoise() * 2 - 1) * click) * gain;
  }
}

export function addSnare(buf: Float32Array, startSample: number, gain = 1): void {
  const dur = 0.18;
  const n = Math.min(Math.floor(dur * SAMPLE_RATE), buf.length - startSample);
  let hp = 0;
  let prevX = 0;
  for (let i = 0; i < n; i++) {
    const idx = startSample + i;
    if (idx < 0 || idx >= buf.length) continue;
    const t = i / SAMPLE_RATE;
    const raw = fastNoise() * 2 - 1;
    // one-pole highpass to thin the noise out
    hp = 0.92 * (hp + raw - prevX);
    prevX = raw;
    const noiseAmp = ampEnvExp(t, 0.11);
    const tone = Math.sin(2 * Math.PI * 190 * t) * ampEnvExp(t, 0.05) * 0.35;
    buf[idx] += (hp * noiseAmp * 0.8 + tone) * gain;
  }
}

export function addHat(
  buf: Float32Array,
  startSample: number,
  gain = 1,
  open = false
): void {
  const dur = open ? 0.22 : 0.055;
  const n = Math.min(Math.floor(dur * SAMPLE_RATE), buf.length - startSample);
  let hp1 = 0;
  let hp2 = 0;
  let prev1 = 0;
  let prev2 = 0;
  for (let i = 0; i < n; i++) {
    const idx = startSample + i;
    if (idx < 0 || idx >= buf.length) continue;
    const t = i / SAMPLE_RATE;
    const raw = fastNoise() * 2 - 1;
    hp1 = 0.9 * (hp1 + raw - prev1);
    prev1 = raw;
    hp2 = 0.9 * (hp2 + hp1 - prev2);
    prev2 = hp1;
    const amp = ampEnvExp(t, dur * 0.4);
    buf[idx] += hp2 * amp * gain * 0.5;
  }
}

/** One-pole lowpass filter applied in-place, cutoff in [0,1] mapped to ~300-14000 Hz. */
export function lowpass(buf: Float32Array, cutoff01: number): void {
  const cutoffHz = 300 + Math.pow(Math.max(0, Math.min(1, cutoff01)), 1.4) * 13700;
  const rc = 1 / (2 * Math.PI * cutoffHz);
  const dt = 1 / SAMPLE_RATE;
  const alpha = dt / (rc + dt);
  let y = 0;
  for (let i = 0; i < buf.length; i++) {
    y += alpha * (buf[i] - y);
    buf[i] = y;
  }
}

/** Feedback delay (slap/echo bus effect) applied in-place. */
export function delayEcho(
  buf: Float32Array,
  delaySec: number,
  feedback: number,
  mix: number
): void {
  const delaySamples = Math.round(delaySec * SAMPLE_RATE);
  if (delaySamples <= 0 || delaySamples >= buf.length) return;
  for (let i = delaySamples; i < buf.length; i++) {
    buf[i] += buf[i - delaySamples] * feedback * mix;
  }
}

export function normalizeAndClip(buf: Float32Array, targetPeak = 0.9): void {
  let peak = 0;
  for (let i = 0; i < buf.length; i++) {
    const a = Math.abs(buf[i]);
    if (a > peak) peak = a;
  }
  const scale = peak > 0 ? targetPeak / peak : 1;
  for (let i = 0; i < buf.length; i++) {
    buf[i] = Math.tanh(buf[i] * scale * 1.1);
  }
}
