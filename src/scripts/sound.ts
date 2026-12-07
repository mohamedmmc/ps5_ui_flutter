// UI sounds (Web Audio): the recorded ones of each system (sample(): the PS5's here, Windows' and the Mac's in their
// shells), and synthesized notes for what has no recording. Muted state lives on <html class="muted"> + localStorage.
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
const bytes = new Map<string, Promise<ArrayBuffer | null>>();
const fetchBytes = (url: string) => fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
/** Downloads recorded sounds ahead (no AudioContext needed yet), so the first one plays on time. */
export function warm(urls: string[]) {
  for (const u of urls) if (!bytes.has(u) && !samples.has(u)) bytes.set(u, fetchBytes(u));
}
/** Fetches and decodes a recorded sound once (the real Windows, Mac and PS5 ones); null when the browser cannot read it. */
export function loadSample(url: string) {
  unlock();
  if (!ctx) return Promise.resolve(null);
  let p = samples.get(url);
  if (!p) {
    const c = ctx;
    const b = bytes.get(url) ?? fetchBytes(url);
    bytes.delete(url);
    p = b.then((ab) => (ab ? c.decodeAudioData(ab) : null)).then((buf) => (buf ? trimLead(c, buf) : null)).catch(() => null);
    samples.set(url, p);
  }
  return p;
}
/** Drops the silence an MP3 starts with (the encoder's padding), so a click sounds on the click. */
function trimLead(c: BaseAudioContext, buf: AudioBuffer) {
  const d = buf.getChannelData(0);
  let i = 0;
  while (i < d.length && Math.abs(d[i]) < 0.0005) i++;
  const from = Math.max(0, i - Math.round(buf.sampleRate * 0.002));
  if (from < buf.sampleRate * 0.004 || from >= d.length) return buf;
  const out = c.createBuffer(buf.numberOfChannels, buf.length - from, buf.sampleRate);
  for (let ch = 0; ch < buf.numberOfChannels; ch++) out.copyToChannel(buf.getChannelData(ch).subarray(from), ch);
  return out;
}
const lastStart = new Map<string, number>();
/** Stops a recorded sound that is playing, fading it out over `fade` seconds. */
export type Stop = (fade?: number) => void;
/**
 * Plays a recorded sound through the same volume and mute as the synthesized ones; `fallback` if it cannot be read.
 * `wait`: the most seconds it may come late (a click that sounds half a second after the click is worse than none).
 */
export function sample(url: string, { vol = 0.9, fallback, wait = Infinity }: { vol?: number; fallback?: () => void; wait?: number } = {}): Stop {
  if (!ctx || !master || isMuted()) return () => {};
  const c = ctx, m = master, asked = performance.now();
  let src: AudioBufferSourceNode | null = null, g: GainNode | null = null, stopped = false;
  loadSample(url).then((buf) => {
    if (stopped) return;
    if (!buf) { fallback?.(); return; }
    if (isMuted() || performance.now() - asked > wait * 1000) return;
    // the same sound asked twice at once (a menu's click and the folder it opens) plays once
    if (c.currentTime - (lastStart.get(url) ?? -1) < 0.04) return;
    lastStart.set(url, c.currentTime);
    src = c.createBufferSource();
    src.buffer = buf;
    g = c.createGain();
    g.gain.value = vol;
    src.connect(g).connect(m);
    src.start();
  });
  return (fade = 0.3) => {
    stopped = true;
    if (!src || !g) return;
    const t = c.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(g.gain.value, t);
    g.gain.linearRampToValueAtTime(0, t + fade);
    src.stop(t + fade + 0.05);
  };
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

/** The console's first sounds, synthesized: they only play now where the browser cannot read the PS5's own. */
const synth = {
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

// The PS5's own interface sounds (public/media/ps5/sounds/, © Sony Interactive Entertainment, thanked in Settings):
// each one named after the PS5 sound it is, levelled against the others (the files keep their original level).
const PS5 = '/media/ps5/sounds/';
const ps5 = (file: string, vol: number, fallback?: () => void, wait = 0.4) => (): Stop => sample(PS5 + file, { vol, fallback, wait });

export const sfx = {
  /** Focus moves (« Navigate »). */
  move: ps5('move.wav', 0.34, synth.move),
  /** Confirm, launch (the PS5's select). */
  ok: ps5('ok.mp3', 0.44, synth.ok),
  /** A menu, a card or a viewer opens / closes (« Open Options », « Close Options »). */
  open: ps5('open.mp3', 0.16, synth.open),
  back: ps5('back.mp3', 0.16, synth.back),
  /** The quick menu, which is the PS5's control center. */
  ccOpen: ps5('cc-open.mp3', 0.16, synth.open),
  ccClose: ps5('cc-close.mp3', 0.22, synth.back),
  /** A visitor picked at the intro: the home menu loads (« Log on »). */
  logon: ps5('logon.mp3', 0.22, synth.ok, Infinity),
  /** The console turns off for another system (« Log out »). */
  logout: ps5('logout.mp3', 0.23, undefined, Infinity),
  /** The startup chimes; the intro fades them out when a visitor is picked. */
  boot: ps5('boot.mp3', 0.22, synth.boot, Infinity),
};

/** Downloads the PS5 sounds once the page has settled (not on the systems' pages, nor when the sound is off). */
export function warmConsole() {
  if (isMuted() || document.documentElement.matches('.os-xp, .os-mac')) return;
  const go = () => {
    // the startup chimes and « Log on » only while the intro is on screen
    const intro = document.getElementById('intro') ? ['boot.mp3', 'logon.mp3'] : [];
    warm(['move.wav', 'ok.mp3', 'open.mp3', 'back.mp3', 'cc-open.mp3', 'cc-close.mp3', 'logout.mp3', ...intro].map((f) => PS5 + f));
  };
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(go, { timeout: 2500 });
  else setTimeout(go, 1200);
}
