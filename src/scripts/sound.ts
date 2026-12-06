// UI sounds (Web Audio): synthesized, plus the recorded Windows ones (sample()). Muted state lives on <html class="muted"> + localStorage.
let ctx: AudioContext | null = null;
let master: GainNode | null = null;

export const isMuted = () => document.documentElement.classList.contains('muted');

/** Master level of the UI sounds, 0–1 (Windows XP's volume slider). */
let level = 0.5;
export function setVolume(v: number) {
  level = Math.max(0, Math.min(1, v)) * 0.5;
  if (master && ctx && !isMuted()) master.gain.setTargetAtTime(level, ctx.currentTime, 0.05);
}

export function setMuted(m: boolean) {
  document.documentElement.classList.toggle('muted', m);
  try { localStorage.setItem('mmc-sound', m ? 'off' : 'on'); } catch {}
  if (master && ctx) master.gain.setTargetAtTime(m ? 0 : level, ctx.currentTime, 0.05);
}

/** A burst of filtered noise (paper crumple, disk clicks). */
export function noise(dur: number, { vol = 0.08, delay = 0, freq = 2000, q = 0.8, type = 'bandpass' as BiquadFilterType } = {}) {
  if (!ctx || !master || isMuted()) return;
  const t = ctx.currentTime + delay;
  const n = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

/** Must be called from a user gesture before the first sound. */
export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = isMuted() ? 0 : level;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
}

const samples = new Map<string, Promise<AudioBuffer | null>>();
/** Fetches and decodes a recorded sound once (the real Windows ones); null when the browser cannot read it. */
export function loadSample(url: string) {
  unlock();
  if (!ctx) return Promise.resolve(null);
  let p = samples.get(url);
  if (!p) {
    const c = ctx;
    p = fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then((b) => c.decodeAudioData(b)).catch(() => null);
    samples.set(url, p);
  }
  return p;
}
/** Plays a recorded sound through the same volume and mute as the synthesized ones; `fallback` if it cannot be read. */
export function sample(url: string, { vol = 0.9, fallback }: { vol?: number; fallback?: () => void } = {}) {
  if (!ctx || !master || isMuted()) return;
  const c = ctx, m = master;
  loadSample(url).then((buf) => {
    if (!buf) { fallback?.(); return; }
    if (isMuted()) return;
    const s = c.createBufferSource();
    s.buffer = buf;
    const g = c.createGain();
    g.gain.value = vol;
    s.connect(g).connect(m);
    s.start();
  });
}

/** One synthesized note (also the building block of the boot manager and Windows XP sounds). */
export function tone(freq: number, dur: number, { type = 'sine' as OscillatorType, vol = 0.12, attack = 0.005, delay = 0, glide = 0 } = {}) {
  if (!ctx || !master || isMuted()) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (glide) o.frequency.exponentialRampToValueAtTime(freq * glide, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export const sfx = {
  move: () => tone(1320, 0.05, { vol: 0.05, type: 'triangle' }),
  ok: () => { tone(880, 0.12, { vol: 0.09 }); tone(1320, 0.18, { vol: 0.07, delay: 0.06 }); },
  back: () => tone(660, 0.12, { vol: 0.07, glide: 0.7 }),
  open: () => { tone(520, 0.5, { vol: 0.06, attack: 0.02, glide: 1.5 }); tone(1040, 0.35, { vol: 0.04, delay: 0.08 }); },
  boot: () => {
    // Slow airy chord, then a bright chime when the logo finishes drawing.
    [261.6, 392, 523.3, 659.3].forEach((f, i) => tone(f, 3.2, { vol: 0.045, attack: 0.9, delay: i * 0.12 }));
    tone(1568, 1.4, { vol: 0.035, attack: 0.01, delay: 1.6 });
    tone(2093, 1.6, { vol: 0.025, attack: 0.01, delay: 1.75 });
  },
};
