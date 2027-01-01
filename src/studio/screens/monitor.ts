// The left monitor: the project of the dock. Its picture first, composed for this screen, then a silent film of it.
import type { Item } from '../types';
import { $, D, el, loadPic, t, thrifty } from '../core/dom';
import { clamp, ease } from '../core/math';
import { say, still } from '../core/motion';
import { arrow, cover, glow, gradient, label, round } from '../core/paint';
import { state } from '../core/state';
import { playing } from './alive';
import { brush, canvases, MONITOR, show } from './canvases';

type Pics = HTMLImageElement[];
type Art = { icon: Promise<HTMLImageElement | null>; tiny: Promise<Pics> | null; sharp: Promise<Pics | null> };
const arts = new Map<number, Art>();
let turn = 0, side = 0, last = -1;

/** The pictures of a project for this screen: very small at once, then sharp. Fetched once. */
export function artOf(n: number): Art {
  const p = D.items[n], all = (list: string[]) => Promise.all(list.map(loadPic));
  if (!arts.has(n)) arts.set(n, { icon: loadPic(p.icon).catch(() => null), tiny: p.tiny.length ? all(p.tiny).catch(() => []) : null, sharp: all(p.art).catch(() => null) });
  return arts.get(n)!;
}

// This screen never jumps either: what it shows slides away under what comes, from the side of the dock it comes from.
const under = el('canvas', { width: 1440, height: 810 }), over = el('canvas', { width: 1440, height: 810 });
let melting = 0, born = 0;
const settled = () => !melting;
/** `same`: the same picture, sharper. It takes the place of the first one without starting again. */
function melt(draw: (c: CanvasRenderingContext2D) => void, same = false, slide = 0) {
  const c = brush(MONITOR);
  // `near`: how much larger than the screen, so that a picture can slide without uncovering its edge.
  const put = (pic: HTMLCanvasElement, alpha = 1, near = 0, way = 0) => {
    const w = 1440 * (1 + near), h = 810 * (1 + near);
    c.globalAlpha = alpha;
    c.drawImage(pic, (1440 - w) * 0.5 * (1 - way), (810 - h) / 2, w, h);
    c.globalAlpha = 1;
  };
  draw(over.getContext('2d')!);
  if (still() || last < 0) { put(over); show(MONITOR); return; }
  if (same && melting) return;
  under.getContext('2d')!.drawImage(canvases[MONITOR], 0, 0);
  cancelAnimationFrame(melting);
  born = performance.now();
  const step = () => {
    const k = ease(clamp((performance.now() - born) / 460)), far = slide ? 0.13 : 0;
    put(under, 1, far * k, -slide);
    put(over, k, far * (1 - k), slide);
    show(MONITOR);
    melting = k < 1 ? requestAnimationFrame(step) : 0;
  };
  step();
}
/** Shows a project, then its film. */
export async function preview(n: number) {
  stopFilm(false);
  const mine = ++turn, art = artOf(n), logo = D.items[n].screen ? null : await art.icon;
  if (mine !== turn) return;
  say($('#readTitle span'), D.items[n].title);
  if (n !== last) side = last < 0 ? 0 : Math.sign(n - last);
  let done = false, seen = false;
  const put = (pics: Pics | null, sharp: boolean) => {
    if (!pics?.length || done || mine !== turn) return;
    done = sharp;
    melt((c) => compose(c, D.items[n], pics, logo), seen, seen ? 0 : side);
    seen = true;
    last = n;
    side = 0;
  };
  art.tiny?.then((pics) => put(pics, false));
  put(await art.sharp, true);
  if (mine === turn) cue(n);
}

const INK = '#151325';
function compose(c: CanvasRenderingContext2D, p: Item, [main, second]: Pics, logo: HTMLImageElement | null) {
  c.save();
  c.fillStyle = '#0d111e';
  c.fillRect(0, 0, 1440, 810);
  if (p.screen) {
    cover(c, main, 0, 0, 1440, 810);
    if (p.screen === 'caption') {
      c.fillStyle = gradient(c, 0, 420, 0, 810, '#05081c00', '#060818e6');
      c.fillRect(0, 420, 1440, 395);
      c.textAlign = 'center';
      c.font = '68px Georgia,serif';
      c.fillStyle = '#fff2cb';
      c.fillText(p.name, 720, 718);
      arrow(c, 1017, 675, 38, '#fff2cb');
    }
  } else {
    if (p.look === 'film') {
      cover(c, main, 70, -60, 1710, 958);
      c.fillStyle = gradient(c, 0, 0, 1160, 20, '#0c0719fc', '#0b0815a9', '#11071a00');
      c.fillRect(0, 0, 1190, 810);
    } else devices(c, p, main, second ?? main);
    words(c, p, logo);
  }
  c.restore();
}
/** The captures, held by the devices they were taken on. */
function devices(c: CanvasRenderingContext2D, p: Item, main: HTMLImageElement, second: HTMLImageElement) {
  c.fillStyle = gradient(c, 0, 0, 1420, 700, '#0c0f20', '#15192c', `${p.accent}b0`);
  c.fillRect(0, 0, 1440, 810);
  glow(c, 1195, 350, 678, `${p.accent}80`);
  for (let j = 0; j < 4; j++) {
    c.beginPath();
    c.arc(1130, 455, 390 + j * 64, 0, Math.PI * 2);
    c.lineWidth = 2;
    c.strokeStyle = `${p.accent}64`;
    c.stroke();
  }
  const device = (pic: HTMLImageElement, x: number, y: number, w: number, tilt: number, phone = false) => {
    const h = (w * pic.height) / pic.width, r = phone ? 42 : 14;
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    c.shadowOffsetY = 29;
    c.shadowBlur = 64;
    c.shadowColor = '#04051bbf';
    round(c, -w / 2 - 12, -h / 2 - 12, w + 24, h + 24, r + 12, '#111318', '#adb2bc', 3);
    c.shadowColor = 'transparent';
    cover(c, pic, -w / 2, -h / 2, w, h, r);
    c.restore();
  };
  if (p.look === 'mobiles') {
    device(second, 1300, 453, 315, 0.151, true);
    device(main, 992, 405, Math.min(368, (704 * main.width) / main.height), -0.085, true);
  } else if (p.look === 'tools') {
    device(second, 1195, 302, 490, 0.04);
    device(main, 1042, 497, 535, -0.044);
  } else {
    device(main, 1176, 398, 821, -0.059);
    if (p.look === 'combo') device(second, 899, 528, 206, 0.059, true);
  }
}
function words(c: CanvasRenderingContext2D, p: Item, logo: HTMLImageElement | null) {
  let lines = p.heading.split('|');
  if (lines.length === 1 && p.heading.length > 13) {
    const all = p.heading.split(' ');
    if (all.length > 1) lines = [all.slice(0, -1).join(' '), all[all.length - 1]];
  }
  if (logo) cover(c, logo, 79, 92, 102, 102, 26);
  label(c, p.year, 216, 160, 48, '#fff8ea', 500, 2);
  c.font = '615 130px Outfit';
  const size = Math.min(142, (130 * 690) / Math.max(...lines.map((l) => c.measureText(l).width)));
  lines.forEach((l, k) => label(c, l, 74, lines.length > 1 ? 316 + k * Math.min(size * 1.02, 128) : 388, size, '#fff', 615, -0.046 * size));
  label(c, p.genre, 80, 526, 47, '#fff7f4', 410, -0.75);
  // the button: as wide as its word
  c.font = '570 47px Outfit, sans-serif';
  const w = Math.round(c.measureText(t.discover).width) + 155;
  round(c, 79, 606, w, 104, 55, p.accent);
  label(c, t.discover, 124, 674, 47, INK, 570, -0.7);
  arrow(c, 79 + w - 77, 643, 32, INK);
}

// ---------- the silent film
type Film = { video: HTMLVideoElement; turn: number; picture: HTMLCanvasElement | null; draw: (() => void) | null };
let film: Film | null = null, timer = 0;
/** Stops the film, and puts the picture of the project back unless another one is coming. */
export function stopFilm(restore = true) {
  clearTimeout(timer);
  if (!film) return;
  const f = film;
  film = null;
  f.video.pause();
  f.video.removeAttribute('src');
  f.video.load();
  if (restore && f.picture && f.turn === turn) { const { picture } = f; melt((c) => c.drawImage(picture, 0, 0)); }
}
/** The film starts a moment after the picture: a pointer that only passes over the dock starts nothing. */
function cue(n: number) {
  stopFilm();
  const p = D.items[n];
  if ((p.loop || p.clip) && !thrifty()) timer = window.setTimeout(() => { if (playing()) start(p).catch(() => stopFilm()); }, 730);
}
async function start(p: Item) {
  const video = el('video', { muted: true, playsInline: true, preload: 'auto', loop: !!p.loop }), f: Film = (film = { video, turn, picture: null, draw: null });
  const title = p.over ? await loadPic(p.over).catch(() => null) : null;
  if (film !== f) return;
  video.onerror = () => { if (film === f) stopFilm(); };
  video.src = (p.loop ?? p.clip)!;
  // Behind its logo, until enough of it is there to play to the end in one go.
  if (p.whole && video.readyState < 4) await new Promise<void>((go) => { video.addEventListener('canplaythrough', () => go(), { once: true }); setTimeout(go, 20000); });
  if (film !== f) return;
  while (!settled()) await new Promise((go) => setTimeout(go, 60));
  if (film !== f) return;
  await video.play();
  if (film !== f) return;
  const picture = (f.picture = el('canvas', { width: 1440, height: 810 }));
  picture.getContext('2d')!.drawImage(over, 0, 0);
  f.draw = p.loop ? loop(video, picture, title) : extract(video, picture, p);
}
/** A loop made for this screen: it covers it, and may keep the title of the project above it. */
function loop(video: HTMLVideoElement, picture: HTMLCanvasElement, title: HTMLImageElement | null) {
  const c = brush(MONITOR), born = performance.now();
  let before = -1;
  return () => {
    const now = video.currentTime;
    if (video.readyState < 2 || Math.abs(now - before) < 1 / 31) return;
    before = now;
    c.save();
    c.drawImage(picture, 0, 0);
    c.globalAlpha = clamp((performance.now() - born) / 700);
    const s = Math.max(1440 / video.videoWidth, 810 / video.videoHeight), W = video.videoWidth * s, H = video.videoHeight * s;
    c.drawImage(video, (1440 - W) / 2, (810 - H) / 2, W, H);
    if (title) c.drawImage(title, 0, 0, 1440, 810);
    c.restore();
    show(MONITOR);
  };
}
/** Ten seconds of one of its videos, whole, and the picture of the project for a moment between two turns. */
function extract(video: HTMLVideoElement, picture: HTMLCanvasElement, p: Item) {
  const c = brush(MONITOR);
  let before = -1, rest = 0;
  return () => {
    const now = video.currentTime, end = Math.min(video.duration || 10, 10);
    if (video.ended || now >= end - 0.03) {
      if (!rest) { rest = performance.now(); video.pause(); c.drawImage(picture, 0, 0); show(MONITOR); } else if (performance.now() - rest > 1900) { rest = 0; before = -1; video.currentTime = 0; video.play().catch(() => {}); }
      return;
    }
    if (rest || video.readyState < 2 || Math.abs(now - before) < 1 / 31) return;
    before = now;
    const w = video.videoWidth, h = video.videoHeight, tall = w < h, s = tall ? 744 / h : Math.min(1440 / w, 810 / h), W = w * s, H = h * s;
    c.save();
    c.drawImage(picture, 0, 0);
    c.globalAlpha = clamp(Math.min(now * 2.6, (end - now) * 2.6));
    if (tall) {
      c.fillStyle = '#131321';
      c.fillRect(750, 0, 696, 810);
      glow(c, 1084, 425, 498, `${p.accent}6f`);
      round(c, 1090 - W / 2 - 9, 24, W + 18, H + 18, 46, '#111219', '#cecedf', 4);
      c.beginPath();
      c.roundRect(1090 - W / 2, 33, W, H, 37);
      c.clip();
      c.drawImage(video, 1090 - W / 2, 33, W, H);
    } else {
      c.fillStyle = '#060718';
      c.fillRect(0, 0, 1440, 810);
      c.drawImage(video, (1440 - W) / 2, (810 - H) / 2, W, H);
      c.fillStyle = gradient(c, 0, 585, 0, 810, '#04051200', '#040512f1');
      c.fillRect(0, 585, 1440, 225);
      label(c, p.name, 60, 742, 59, '#fff', 555, -1.4);
      arrow(c, 1320, 692, 45, '#fff');
    }
    c.restore();
    show(MONITOR);
  };
}
export const monitor = {
  step() { film?.draw?.(); },
  rest() { stopFilm(); },
  cue() { if (!film) cue(state.preview < 0 ? state.chosen : state.preview); },
};
