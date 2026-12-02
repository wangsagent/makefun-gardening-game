// audio.js — every sound in Sunnypatch is synthesized live with WebAudio.
// No audio files, no network: just oscillators and filtered noise.

let ctx = null;
let musicTimer = null;
let muted = false;

export function setMuted(value) {
  muted = value;
  if (muted) stopMusic();
}

export function isMuted() {
  return muted;
}

export function ensureAudio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (muted || !ctx) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, filterFreq) {
  if (muted || !ctx) return;
  const t0 = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t0);
}

export function playPlant() {
  ensureAudio();
  tone(320, 0.12, 'sine', 0.16, 0, 520);
  noiseBurst(0.08, 0.05, 900);
}

export function playWater() {
  ensureAudio();
  noiseBurst(0.35, 0.12, 1400);
  tone(700, 0.3, 'sine', 0.05, 0, 320);
}

export function playHarvest() {
  ensureAudio();
  tone(523, 0.12, 'triangle', 0.16);
  tone(659, 0.12, 'triangle', 0.16, 0.09);
  tone(784, 0.2, 'triangle', 0.18, 0.18);
}

export function playCoin() {
  ensureAudio();
  tone(988, 0.1, 'square', 0.07);
  tone(1319, 0.22, 'square', 0.07, 0.08);
}

export function playDay() {
  ensureAudio();
  tone(392, 0.15, 'sine', 0.12);
  tone(523, 0.15, 'sine', 0.12, 0.12);
  tone(659, 0.3, 'sine', 0.12, 0.24);
}

export function playError() {
  ensureAudio();
  tone(180, 0.15, 'sawtooth', 0.06, 0, 120);
}

export function playGoal() {
  ensureAudio();
  [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.15, i * 0.11));
}

// A gentle pentatonic music-box loop, one soft note at a time.
const MELODY = [523, 587, 659, 784, 880, 784, 659, 587, 659, 784, 1047, 880, 784, 659, 587, 523];

export function startMusic() {
  ensureAudio();
  if (!ctx || musicTimer || muted) return;
  let step = 0;
  musicTimer = setInterval(() => {
    if (muted || !ctx) return;
    tone(MELODY[step % MELODY.length], 0.5, 'sine', 0.045);
    if (step % 4 === 0) tone(MELODY[step % MELODY.length] / 2, 0.6, 'sine', 0.03);
    step += 1;
  }, 420);
}

export function stopMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}
