// The wallpapers of the MacBook, in the whole window: large, with the time in glass, the switch of the PS5's « Médias »
// (src/scripts/media), their download for Mac, and the door to macOS.
import { $, coarse, D, el, esc, focusOn, icon, reduced, t, thrifty } from '../core/dom';
import { phase } from '../core/math';
import { enter, swap, up, type WallpapersRoute } from '../core/route';
import { tone } from '../core/sound';
import { glassClock, type GlassClock } from '../../scripts/media/glass';
import { Worlds } from '../../scripts/media/worlds';
import { LAPTOP } from './canvases';
import { dateHere, onMinute, timeHere } from './clock';
import { fillInstall, isMac, sizeOf, startDownload } from './install';
import { laptop } from './laptop';
import { inside, staying, visiting, type Door } from './portal';

type Spot = [number, number];
const { worlds } = D, many = worlds.length, RATIO = 1.6;
const view = $('#worlds'), face = $('#wFilm'), ui = $('#wUi'), how = $('#wHow'), title = $('#wName');
let shown = -1, moving = !reduced.matches, idle = 0;
let carousel: Worlds | null = null, queue: [number, Spot | null] | null = null, portal: Spot | null = null, alone = false, glass: GlassClock | null = null;
const cards: HTMLElement[] = [];

export const wallpapers: Door<WallpapersRoute> = {
  screen: () => LAPTOP,
  face, enter: 1500, leave: 1050, least: 220, walk: [0, 0.8], spread: [0.8, 1],
  // The picture keeps its own proportions all the way, and covers the window.
  end() { const w = Math.max(innerWidth, innerHeight * RATIO), h = w / RATIO; return { x: (innerWidth - w) / 2, y: (innerHeight - h) / 2, w, h }; },
  open(r) {
    moving = !reduced.matches;
    nameMoving();
    view.hidden = false;
    view.className = '';
    how.hidden = true;
    ui.inert = false;
    tone(318);
    wallpapers.show(r);
  },
  show(r) { put(r.i); openInstall(!!r.how); },
  draw(at) {
    face.style.opacity = String(phase(at, [0.3, 0.5]));
    $('#wDark').style.opacity = String(phase(at, [0.25, 0.9]));
    view.classList.toggle('there', at > 0.86 && staying(wallpapers));
  },
  arrived() {
    if (!how.contains(document.activeElement)) focusOn(title);
    rewind();
    lively();
    glassTime();
  },
  leaving() {
    clearTimeout(idle);
    view.className = view.classList.contains('glass') ? 'glass' : '';
    openInstall(false);
    laptop.show(Math.max(0, shown));
    tone(300);
  },
  closed() {
    view.hidden = true;
    glass?.stop();
    if (carousel?.busy) carousel.pause(); else carousel?.release();
    queue = null;
    shown = -1;
  },
};

/** Each wallpaper arrives with its own effect, and a click opens a portal where the pointer is. Quick presses add up
 *  instead of getting lost. */
function put(k: number) {
  if (k === shown && carousel) return;
  const first = shown < 0;
  shown = k;
  if (!carousel) {
    face.style.backgroundImage = `url(${worlds[k].tiny})`;
    carousel = new Worlds(face, worlds, { start: k, still: thrifty() });
    carousel.onFrame = (c) => glass?.through(c, carousel!.video);
    carousel.vids.forEach((v, j) => v.addEventListener('timeupdate', () => { if (v.duration) cards[j].style.setProperty('--pos', (v.currentTime / v.duration).toFixed(3)); }));
    if (!moving) carousel.pause();
    if (!reduced.matches) carousel.warm([...new Set([worlds[(k + 1) % many].fx, 'portal' as const, ...worlds.map((w) => w.fx)])]);
  } else if (first) {
    face.style.backgroundImage = `url(${worlds[k].tiny})`;
    if (carousel.busy) queue = [k, null]; else carousel.jump(k);
    if (moving) carousel.resume();
  } else turn(k, portal);
  portal = null;
  if (first || reduced.matches) fill(k);
  else {
    view.classList.add('turning');
    setTimeout(() => { view.classList.remove('turning'); if (shown === k) fill(k); }, 420);
  }
}
async function turn(k: number, from: Spot | null): Promise<void> {
  const c = carousel!;
  if (c.busy) { queue = k === c.target ? null : [k, from]; return; }
  if (k === c.i) return;
  if (!moving) c.prefetch(k);
  hold();
  await c.go(k, reduced.matches ? 'fade' : from ? 'portal' : worlds[k].fx, from ?? undefined);
  if (!inside(wallpapers)) { c.release(); return; }
  c.prefetch((k + 1) % many);
  rewind();
  if (queue) { const [next, where] = queue; queue = null; return turn(next, where); }
}
function fill(k: number) {
  const w = worlds[k], get = $('#wGet');
  title.textContent = w.name;
  $('#wText').textContent = w.text;
  $('#wNote').textContent = w.note;
  $('#wCount').textContent = t.walls.count(k + 1, many);
  get.innerHTML = `${icon('cv')} ${t.walls.get}<small>${sizeOf(w)}</small>`;
  get.setAttribute('aria-label', t.walls.getAria(w.name, sizeOf(w)));
  cards.forEach((b, i) => b.setAttribute('aria-current', String(i === k)));
  if (!alone) $('#wSaid').textContent = t.walls.said(k + 1, many, w.name);
  alone = false;
  if (!how.hidden) fillInstall(w);
}
const upcoming = () => (queue ? queue[0] : shown);
function step(d: number, from: Spot | null = null, byItself = false) {
  if (!staying(wallpapers) || visiting()!.at < 0.86) return;
  const k = (upcoming() + d + many) % many;
  alone = byItself;
  portal = from;
  if (!byItself) tone(340 + k * 22);
  swap({ v: 'wallpapers', i: k });
  if (!byItself) lively();
}
// The slideshow: the bar of the card fills in twelve seconds, then the next wallpaper comes. It waits while someone reads,
// points at the controls or uses the keyboard, behind another window, and when the wallpapers are stopped.
const used = (...more: string[]) => !!ui.querySelector(':focus-visible:not(h2)') || !!ui.querySelector(['#wInfo:hover', '#wNav:hover', ...more].join());
function hold() { view.classList.toggle('held', !moving || !staying(wallpapers) || !how.hidden || document.hidden || !!carousel?.busy || used('.step:hover')); }
function rewind() { view.classList.remove('auto'); void view.offsetWidth; view.classList.toggle('auto', moving); hold(); }
/** A still pointer: only the wallpaper and the time remain, as on a locked screen. Anything brings the rest back. */
function lively() {
  view.classList.remove('idle');
  clearTimeout(idle);
  hold();
  if (!staying(wallpapers) || !how.hidden || coarse.matches) return;
  idle = window.setTimeout(() => { if (staying(wallpapers) && how.hidden && !used()) view.classList.add('idle'); }, 5200);
}
function nameMoving() {
  const b = $('#wStill'), say = moving ? t.walls.pause : t.walls.go;
  b.innerHTML = icon(moving ? 'pause' : 'play');
  b.title = say;
  b.setAttribute('aria-label', say);
}
function openInstall(on: boolean) {
  if (on === !how.hidden) return;
  how.hidden = !on;
  view.classList.toggle('how', on);
  ui.inert = on;
  hold();
  if (on) { fillInstall(worlds[shown]); $('#wHowIn').scrollTop = 0; focusOn($('#wHowTitle')); } else if (staying(wallpapers)) focusOn($('#wGet'));
  lively();
}
/** The time in liquid glass, as on the locked Mac of « Médias »: the wallpaper bends through the digits. Without WebGL,
 *  the text stays. */
function glassTime() {
  glass ??= glassClock($<HTMLCanvasElement>('#wGlass'), 'Outfit, sans-serif');
  if (!glass.ok || !staying(wallpapers)) return;
  glass.set(timeHere());
  view.classList.add('glass');
  glass.start(carousel!.video);
  glass.intro(reduced.matches ? 0 : 700);
}

export function initWallpapers() {
  worlds.forEach((w, k) => {
    const b = el('button', { type: 'button', innerHTML: `<img alt="" src="${w.tiny}"><span class="nm">${esc(w.name)}</span><span class="bar"></span>` });
    b.onclick = () => {
      const r = b.getBoundingClientRect();
      if (k !== upcoming()) step(k - upcoming() + many, [(r.left + r.width / 2) / innerWidth, (r.top + r.height / 2) / innerHeight]);
    };
    b.onpointerenter = b.onfocus = () => carousel?.prefetch(k);
    $('.bar', b).onanimationend = () => step(1, null, true);
    cards.push(b);
    $('#wRail').append(b);
  });
  for (const k of ['pointermove', 'pointerdown', 'keydown', 'focusin'] as const) view.addEventListener(k, lively);
  view.addEventListener('focusout', () => setTimeout(hold));
  document.addEventListener('visibilitychange', () => { if (!inside(wallpapers)) return; if (document.hidden) carousel?.pause(); else if (moving) carousel?.resume(); hold(); });
  $('#wPrev').onclick = () => step(-1);
  $('#wNext').onclick = () => step(1);
  $('#wLeave').onclick = () => up('desk');
  $('#wMac').onclick = () => enter({ v: 'system', id: 'mac' });
  // The wallpaper itself: the next one opens where it was clicked.
  ui.addEventListener('click', (e) => { if (e.target === ui) step(1, [e.clientX / innerWidth, e.clientY / innerHeight]); });
  $('#wStill').onclick = () => { moving = !moving; nameMoving(); if (moving) carousel?.resume(); else carousel?.pause(); rewind(); };
  $('#wGet').onclick = () => { if (isMac) startDownload(worlds[shown]); enter({ v: 'wallpapers', i: shown, how: true }); };
  $('#wHowClose').onclick = () => up();
  view.addEventListener('pointerdown', (e) => { if (!how.hidden && !how.contains(e.target as Node)) { e.preventDefault(); up(); } });
  addEventListener('keydown', (e) => {
    if (!inside(wallpapers) || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') { e.preventDefault(); up(); } else if (how.hidden && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); step(e.key === 'ArrowLeft' ? -1 : 1); }
  });
  let down: Touch | null = null;
  view.addEventListener('touchstart', (e) => { down = e.touches.length === 1 && !how.contains(e.target as Node) ? e.touches[0] : null; }, { passive: true });
  view.addEventListener('touchend', (e) => {
    if (!down) return;
    const dx = e.changedTouches[0].clientX - down.clientX, dy = e.changedTouches[0].clientY - down.clientY;
    down = null;
    if (Math.abs(dx) > 46 && Math.abs(dy) < Math.abs(dx) * 0.7) step(dx < 0 ? 1 : -1);
  }, { passive: true });
  onMinute(() => { $('#wDay').textContent = dateHere(); $('#wHour').textContent = timeHere(); glass?.set(timeHere()); });
  addEventListener('resize', () => { if (inside(wallpapers) && glass?.ok) glass.resize(); });
}
