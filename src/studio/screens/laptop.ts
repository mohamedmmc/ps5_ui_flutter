// The MacBook shows the animated wallpapers of « Médias », like a locked Mac. A click walks up to its screen
// (screens/wallpapers.ts).
import { D, el, loadPic, reduced, thrifty } from '../core/dom';
import { clamp } from '../core/math';
import { cover, gradient, label, round } from '../core/paint';
import { rename } from '../scene/hotspots';
import type { Renderer } from '../../scripts/media/fx';
import { playing, slow } from './alive';
import { brush, canvases, LAPTOP, show } from './canvases';
import { dateHere, timeHere } from './clock';

const { worlds, stay } = D, many = worlds.length, W = canvases[LAPTOP].width, H = canvases[LAPTOP].height;
const tiny: (HTMLImageElement | null)[] = [], large: (HTMLImageElement | null)[] = [];
const indexAt = (time: number) => Math.floor(time / stay) % many;
// `held`: the picture to show until the film is there, or until it has reached it.
let film: HTMLVideoElement | null = null, failed = false, now = 0, held = 0, lit = 0, over = false, named = -1;

// The film cuts from one wallpaper to the next: here the switch of the PS5 plays between the last picture of one and the
// first ones of the other. Without WebGL the last picture fades away.
const SW = 960, SH = 602;
const snap = el('canvas', { width: SW, height: SH }), mix = el('canvas', { width: SW, height: SH });
const snapped = snap.getContext('2d')!, mixed = mix.getContext('2d')!;
let kept = -1, melting: '' | 'fx' | 'fade' = '', gone = 0, fx: typeof import('../../scripts/media/fx') | null = null, engine: Renderer | null | undefined;
function melt(k: number) {
  gone = 1;
  if (fx && engine === undefined) {
    // The engine measures its canvas on the page, so it lives there, out of sight.
    const room = el('div', { className: 'backstage' }), gl = el('canvas');
    room.setAttribute('aria-hidden', 'true');
    room.append(gl);
    document.body.append(room);
    try { engine = new fx.Renderer(gl); } catch { engine = null; }
  }
  if (!fx || !engine?.ok || slow()) { melting = 'fade'; return; }
  melting = 'fx';
  mixed.drawImage(snap, 0, 0);
  const e = engine, effect = worlds[k].fx;
  e.run(effect, () => ({ el: snap, w: SW, h: SH }), () => (film && film.readyState > 1 ? { el: film, w: film.videoWidth, h: film.videoHeight } : null), {
    origin: [0.5, 0.5], ms: fx.DURATION[effect], onFirst() {}, onDraw() { mixed.drawImage(e.canvas, 0, 0, SW, SH); },
  }).then((ok) => (melting = ok ? '' : 'fade'), () => (melting = ''));
}

function draw() {
  const c = brush(LAPTOP), full = (pic: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement) => cover(c, pic, 0, 0, W, H);
  c.globalAlpha = 1;
  if (melting === 'fx') full(mix);
  else if (held < 0 && film && film.readyState > 1) {
    full(film);
    if (melting) { c.globalAlpha = clamp(gone); full(snap); c.globalAlpha = 1; }
  } else {
    const pic = large[now] ?? tiny[now];
    if (pic) full(pic); else { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); }
  }
  c.fillStyle = gradient(c, 0, 0, 0, H, '#0008', '#0000', '#0000', '#000000b0');
  c.fillRect(0, 0, W, H);
  c.textAlign = 'center';
  label(c, dateHere(), W / 2, 88, 37, '#ffffffe0', 520);
  label(c, timeHere(), W / 2, 206, 134, '#ffffffdb', 600, -3);
  c.textAlign = 'left';
  const w = 148, h = 92, gap = 22, x0 = (W - many * w - (many - 1) * gap) / 2, y = H - h - 34;
  for (let k = 0; k < many; k++) {
    const x = x0 + k * (w + gap), on = k === now, pic = tiny[k];
    c.globalAlpha = on ? 1 : 0.88;
    if (pic) cover(c, pic, x, y, w, h, 17);
    c.globalAlpha = 1;
    round(c, x, y, w, h, 17, null, on ? '#fff' : '#ffffff66', on ? 6 : 2.5);
  }
  if (lit <= 0) return;
  // Under the pointer: this screen opens.
  c.globalAlpha = lit;
  c.fillStyle = '#0006';
  c.fillRect(0, 0, W, H);
  round(c, W / 2 - 64, H / 2 - 38, 128, 128, 64, '#fff');
  c.strokeStyle = '#15151f';
  c.lineWidth = 9;
  c.lineCap = c.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const a = W / 2, b = H / 2 + 26;
    c.beginPath();
    c.moveTo(a + s * 8, b - s * 8);
    c.lineTo(a + s * 27, b - s * 27);
    c.moveTo(a + s * 6, b - s * 27);
    c.lineTo(a + s * 27, b - s * 27);
    c.lineTo(a + s * 27, b - s * 6);
    c.stroke();
  }
  c.globalAlpha = 1;
}
const push = () => { draw(); show(LAPTOP); };

export const laptop = {
  get now() { return now; },
  step(dt: number) {
    lit = clamp(lit + (over ? dt : -dt) / 180);
    if (film) {
      if (film.paused) film.play().catch(() => {});
      if (held >= 0 && !film.seeking && film.readyState > 2 && indexAt(film.currentTime) === held) held = -1;
      if (held < 0) {
        const k = indexAt(film.currentTime), left = stay - (film.currentTime % stay);
        if (k === now && left < 0.3 && film.readyState > 1) { snapped.drawImage(film, 0, 0, SW, SH); kept = k; }
        if (k !== now) { if (kept === now && !reduced.matches) melt(k); kept = -1; now = k; }
        if (melting === 'fade') { gone -= dt / 650; if (gone <= 0) melting = ''; }
      }
    } else if (!failed && !thrifty()) {
      film = el('video', { muted: true, loop: true, playsInline: true, preload: 'auto', src: D.files.wallpapers });
      // The effects of the switch come with the film: with less motion, they are never needed.
      if (!reduced.matches) import('../../scripts/media/fx').then((m) => (fx = m)).catch(() => {});
      film.onerror = () => { film = null; failed = true; held = now; };
    }
    push();
    if (named !== now) { named = now; rename('laptop'); }
  },
  rest() { if (film && !film.paused) film.pause(); },
  /** The pointer or the keyboard is on it: the sharp picture of this wallpaper is fetched, in case it opens. */
  hold(on: boolean) {
    over = on;
    if (on) loadPic(worlds[now].poster).then((pic) => (large[now] = pic)).catch(() => {});
    if (!playing()) { lit = on ? 1 : 0; push(); }
  },
  /** Back from the large view: the same wallpaper is on the desk. */
  show(k: number) {
    now = held = k;
    lit = 0;
    over = false;
    melting = '';
    kept = -1;
    rename('laptop');
    if (film) film.currentTime = (k * stay + stay * 0.35) % (stay * many);
    push();
  },
  async ready() {
    await Promise.all(worlds.map(async (w, k) => { tiny[k] = await loadPic(w.tiny).catch(() => null); }));
    push();
  },
};
