// audio.js — tiny WebAudio synth: every sound in Ember Orbit is generated here,
// no audio files, all original. Exposes SoundCue players created from one shared
// AudioContext that must be unlocked by the first user gesture.

let ctx = null;
let master = null;
let muted = false;

export function initAudio() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain();
  master.gain.value = 0.28;
  master.connect(ctx.destination);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.28;
  return muted;
}

function tone({ freq = 440, freqEnd = null, type = 'square', dur = 0.12, vol = 1, delay = 0 }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (freqEnd !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise({ dur = 0.2, vol = 0.8, delay = 0 }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const frames = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const src = ctx.createBufferSource();
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.buffer = buf;
  src.connect(g).connect(master);
  src.start(t0);
}

// ---- game cues ----

export const sfx = {
  pulse() { tone({ freq: 520, freqEnd: 180, type: 'sawtooth', dur: 0.16, vol: 0.9 }); },
  kill(combo) { tone({ freq: 300 + Math.min(combo, 12) * 40, freqEnd: 700, dur: 0.09, vol: 0.7 }); },
  graze() { tone({ freq: 900, freqEnd: 1200, type: 'sine', dur: 0.05, vol: 0.25 }); },
  hit() { noise({ dur: 0.35, vol: 1 }); tone({ freq: 140, freqEnd: 50, type: 'square', dur: 0.3, vol: 0.8 }); },
  pickup() { tone({ freq: 660, dur: 0.07, vol: 0.5 }); tone({ freq: 990, dur: 0.07, vol: 0.5, delay: 0.07 }); },
  wave() { [440, 550, 660, 880].forEach((f, i) => tone({ freq: f, dur: 0.1, vol: 0.5, delay: i * 0.08 })); },
  gameover() { [330, 262, 220, 165].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.28, vol: 0.7, delay: i * 0.18 })); },
  start() { [220, 330, 440, 660, 880].forEach((f, i) => tone({ freq: f, dur: 0.09, vol: 0.5, delay: i * 0.06 })); },
  ringSwitch() { tone({ freq: 240, freqEnd: 320, type: 'triangle', dur: 0.06, vol: 0.4 }); },
};
