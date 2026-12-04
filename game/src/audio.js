// audio.js — every sound the game makes, synthesised live with WebAudio.
// No audio files, no network: oscillators and filtered noise only. One job:
// make thrust, scanning and discovery sound like something.

export function createAudio() {
  return {
    ctx: null, muted: false, thrustGain: null, thrustOsc: null, thrustNoise: null,
  };
}

function ensureContext(audio) {
  if (audio.ctx) return audio.ctx;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx();
  audio.ctx = ctx;
  // The engine hum: a low sawtooth plus brown noise, silent until thrust.
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.value = 52;
  const noise = ctx.createBufferSource();
  const len = ctx.sampleRate;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.5;
  }
  noise.buffer = buf;
  noise.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  osc.connect(filter);
  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  noise.start();
  audio.thrustGain = gain;
  audio.thrustOsc = osc;
  return ctx;
}

export function unlockAudio(audio) {
  const ctx = ensureContext(audio);
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

function blip(audio, freq, dur, type = 'sine', vol = 0.12, when = 0) {
  if (!audio.ctx || audio.muted) return;
  const ctx = audio.ctx;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export function setThrustSound(audio, on) {
  if (!audio.ctx || !audio.thrustGain) return;
  const target = audio.muted || !on ? 0 : 0.05;
  audio.thrustGain.gain.setTargetAtTime(target, audio.ctx.currentTime, 0.08);
  if (audio.thrustOsc) {
    audio.thrustOsc.frequency.setTargetAtTime(on ? 64 : 52, audio.ctx.currentTime, 0.1);
  }
}

export function playScanTick(audio) { blip(audio, 880, 0.07, 'sine', 0.05); }

export function playScanDone(audio) {
  blip(audio, 523, 0.12, 'sine', 0.12);
  blip(audio, 659, 0.12, 'sine', 0.12, 0.09);
  blip(audio, 784, 0.22, 'sine', 0.14, 0.18);
}

export function playDiscovery(audio) {
  blip(audio, 392, 0.15, 'triangle', 0.14);
  blip(audio, 523, 0.15, 'triangle', 0.14, 0.1);
  blip(audio, 659, 0.3, 'triangle', 0.16, 0.2);
  blip(audio, 1046, 0.35, 'sine', 0.1, 0.3);
}

export function playClick(audio) { blip(audio, 660, 0.05, 'square', 0.04); }

export function playAlarm(audio) {
  blip(audio, 220, 0.18, 'square', 0.07);
  blip(audio, 175, 0.22, 'square', 0.07, 0.16);
}

export function playThud(audio) { blip(audio, 90, 0.25, 'sine', 0.18); }

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.thrustGain && audio.ctx) {
    audio.thrustGain.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.02);
  }
  return audio.muted;
}
