// audio.js — one job: sound, made in code — cannon booms, splashes and coins
// from the Web Audio API, no audio files, no network.

export function makeAudio() {
  return { ctx: null, muted: false, creakTimer: 8 };
}

function ensure(audio) {
  if (!audio.ctx) {
    try {
      audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
  return audio.ctx;
}

function noiseBuffer(ctx, seconds) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function playNoise(audio, { duration, freq, gain, type = 'lowpass' }) {
  const ctx = ensure(audio);
  if (!ctx || audio.muted) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx, duration);
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  src.connect(filter);
  filter.connect(g);
  g.connect(ctx.destination);
  src.start();
  src.stop(ctx.currentTime + duration);
}

function playTone(audio, { freq, freqEnd, duration, gain, type = 'sine' }) {
  const ctx = ensure(audio);
  if (!ctx || audio.muted) return;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, ctx.currentTime + duration);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

export function playCannon(audio) {
  playNoise(audio, { duration: 0.5, freq: 320, gain: 0.5 });
  playTone(audio, { freq: 90, freqEnd: 40, duration: 0.4, gain: 0.4, type: 'triangle' });
}

export function playSplash(audio) {
  playNoise(audio, { duration: 0.35, freq: 1200, gain: 0.18, type: 'bandpass' });
}

export function playCoin(audio) {
  playTone(audio, { freq: 880, duration: 0.12, gain: 0.18 });
  playTone(audio, { freq: 1318, duration: 0.2, gain: 0.15 });
}

export function playHit(audio) {
  playNoise(audio, { duration: 0.25, freq: 500, gain: 0.3 });
}

export function playCreak(audio, dt) {
  audio.creakTimer -= dt;
  if (audio.creakTimer <= 0) {
    audio.creakTimer = 9 + Math.random() * 8;
    playTone(audio, { freq: 140, freqEnd: 90, duration: 0.7, gain: 0.05, type: 'sawtooth' });
  }
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}
