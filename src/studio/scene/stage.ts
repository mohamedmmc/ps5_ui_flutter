// The camera of the desk and the loop that draws it: turning and zooming with a pointer, two fingers, the wheel, and
// the size of the desk between the header and the dock. It only draws when something moved.
import { gesture } from '../core/audience';
import type { Pose } from '../types';
import { $, $$, area, D, frm, panel, reduced, smooth, upright } from '../core/dom';
import { clamp, matrix, mix } from '../core/math';
import { state } from '../core/state';
import { drive, visiting } from '../screens/portal';
import { hideTip, litScreen, placeSpots } from './hotspots';
import { carry, standing } from './passage';
import type { Glow } from './renderer';
import { paintDock } from '../ui/dock';

type View = { x: number; z: number; zoom: number; px: number; pz: number };
/** Where the camera is, and where it is going. `px`, `pz`: the small lean towards the pointer. */
const view: View = { x: 0, z: 0, zoom: 0, px: 0, pz: 0 }, aim: View = { ...view };
const keys = Object.keys(view) as (keyof View)[];
const pointers = new Map<number, { x: number; y: number; sx: number; sy: number }>();
let canvas = $<HTMLCanvasElement>('#space');
let intro = 0, moved = false, last = 0, frameId = 0, queued = false, dirty = true, rest = 0, startDist = 0, startZoom = 0, seen: Float32Array | null = null;

export const surface = () => canvas;
export const ratio = () => canvas.width / canvas.height;
/** A hand is on the desk, or it is still opening. */
export const busy = () => pointers.size > 0 || !!intro;
/** The last press dragged the desk: the click that ends it opens nothing. */
export const dragged = () => moved;

/** The camera for a view of the desk, and that same camera on its way to another pose. */
function pose(v: View): Pose {
  const [eye, to, lens] = D.cams[0], x = v.x + v.px, z = v.z + v.pz;
  return [[x, eye[1] + v.zoom * 3.44 + x * x * 0.032, eye[2] + z], [x * 0.137, to[1], to[2] + z * 0.075], lens * (1 + v.zoom * 0.07)];
}
export const deskPose = () => pose(view);
export const towards = (end: Pose, k: number) => mix(standing(deskPose()), end, k);
export const cameraAt = (v: Partial<View>) => matrix(pose({ x: 0, z: 0, zoom: 0, px: 0, pz: 0, ...v }), ratio());
export const aimed = (): Readonly<View> => aim;
export function aimAt(v: Partial<View>) { Object.assign(aim, v); intro = 0; mark(); invalidate(); }

export function wake() { if (!queued && !document.hidden) { queued = true; frameId = requestAnimationFrame(frame); } }
export function invalidate() { dirty = true; wake(); }

/** The light of a screen under the pointer comes and goes softly. */
const glow: Glow = [-1, 0, -1, 0];
function light(dt: number) {
  const id = litScreen(), step = reduced.matches ? 1 : dt / 0.17;
  if (id !== glow[0]) { glow[2] = glow[0]; glow[3] = glow[1]; glow[0] = id; glow[1] = 0; }
  const moving = glow[1] < 1 || glow[3] > 0;
  glow[1] = Math.min(1, glow[1] + step);
  glow[3] = Math.max(0, glow[3] - step);
  return moving;
}
const same = (m: Float32Array) => !!seen && m.every((v, i) => v === seen![i]);
function frame(ms: number) {
  queued = false;
  const driver = state.driver;
  if (!driver || document.hidden) return;
  const gap = (ms - last) * 0.001, dt = clamp(gap, 0, 0.034);
  last = ms;
  if (intro && !driver.flat) {
    const u = clamp((ms - intro - 80) / 1550);
    view.zoom = 0.86 * (1 - u * u * (3 - 2 * u));
    view.z = 0.34 * view.zoom;
    if (u >= 1) { intro = 0; view.z = 0; view.zoom = 0; }
  }
  let moving = false;
  if (!intro) for (const k of keys) {
    const d = aim[k] - view[k];
    if (Math.abs(d) > 0.00025) { view[k] += d * (reduced.matches ? 1 : 1 - Math.exp(-dt * (pointers.size ? 26 : 10))); moving = true; } else view[k] = aim[k];
  }
  dirty = false;
  const still = driver.flat ? cameraAt({}) : matrix(standing(deskPose()), ratio());
  const m = visiting() ? drive(still, ms) : still;
  if (light(dt)) moving = true;
  driver.paint(m, ms * 0.001, glow, reduced.matches, Math.abs(view.x) * 2 + Math.abs(view.z) * 4 + view.zoom);
  if (carry(m, gap)) moving = true;
  // The clickable zones only follow the camera and the window, not the lights of the room.
  if (!same(m)) { seen = m; placeSpots(m); }
  clearTimeout(rest);
  if (moving || intro || visiting()?.moving || dirty) wake();
  else if (!driver.flat && !reduced.matches && !panel.open && !visiting()) rest = window.setTimeout(wake, 1000 / 12);
}

export function home() {
  for (const k of keys) aim[k] = 0;
  aimAt({});
}
/** The desk stops following the pointer: a screen takes over. */
export function settle() { intro = 0; pointers.clear(); area.classList.remove('moving'); aim.px = aim.pz = 0; }
/** « Recentrer » appears as soon as the view is no longer the first one. */
function mark() { area.classList.toggle('adjusted', Math.abs(aim.x) + Math.abs(aim.z) + aim.zoom > 0.03); }

/** The part of the window the header and the dock leave free, from the top of the page. */
export function freeZone() {
  if (upright.matches) { const r = frm.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; }
  return { left: 0, right: innerWidth, top: $('#studio > header').getBoundingClientRect().bottom, bottom: $('#dock').getBoundingClientRect().top };
}
// From the lamps of the two pictures on the wall to the front of the mug, as a share of the width of the picture.
const above = 0.184, below = 0.217;
function frameDesk() {
  const s = frm.style;
  if (upright.matches) { s.width = s.height = s.top = ''; frm.classList.remove('soft', 'narrow'); return; }
  const { top, bottom } = freeZone(), wide = innerWidth, high = innerHeight, base = bottom - 8;
  const W = Math.min(wide, (base - top) / (above + below));
  const mid = Math.max(Math.min(high / 2, base - below * W), top + above * W);
  const H = Math.min(2 * Math.max(mid, high - mid), W * 0.66);
  s.width = `${W}px`;
  s.height = `${H}px`;
  s.top = `${mid - H / 2}px`;
  frm.classList.toggle('soft', mid - H / 2 > 1 || mid + H / 2 < high - 1);
  frm.classList.toggle('narrow', W < wide - 1);
}
export function resize() {
  paintDock();
  frameDesk();
  const W = frm.clientWidth, H = frm.clientHeight, scale = Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(2860000 / (W * H || 1)));
  canvas.width = Math.max(1, Math.round(W * scale));
  canvas.height = Math.max(1, Math.round(H * scale));
  seen = null;
  invalidate();
}
/** Another canvas: the first one belongs to WebGL for good. */
export function renewSurface(label: string) {
  const next = document.createElement('canvas');
  next.id = 'space';
  next.setAttribute('aria-label', label);
  next.style.cursor = 'default';
  canvas.replaceWith(next);
  canvas = next;
  intro = 0;
  resize();
  return next;
}
/** No approach when the visitor asked for less motion, or when a direct link opens on something else. */
export function open(approach: boolean) { intro = approach && !reduced.matches ? performance.now() : 0; invalidate(); }

export function initStage() {
  const distance = () => { const [a, b] = [...pointers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  frm.onpointerdown = (e) => {
    if (e.button !== 0) return;
    intro = 0;
    if (!pointers.size) moved = false;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
    if (pointers.size === 2) { startDist = distance(); startZoom = aim.zoom; }
    (e.target as Element).setPointerCapture?.(e.pointerId);
    hideTip();
    invalidate();
  };
  frm.onpointermove = (e) => {
    if (state.driver?.flat) return;
    const p = pointers.get(e.pointerId);
    if (!p) {
      if (!reduced.matches && !pointers.size && e.pointerType === 'mouse') {
        aim.px = (e.clientX / innerWidth - 0.5) * 0.47;
        aim.pz = (0.5 - e.clientY / innerHeight) * 0.21;
        invalidate();
      }
      return;
    }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (!moved && pointers.size < 2 && Math.abs(p.x - p.sx) + Math.abs(p.y - p.sy) < 5) return;
    moved = true;
    area.classList.add('moving');
    gesture(pointers.size === 2 ? 'zoom' : 'turn');
    if (pointers.size === 2) aim.zoom = clamp(startZoom + (distance() - startDist) / 300);
    else {
      aim.x = clamp(aim.x - (dx * 6.2) / frm.clientWidth, -2.52, 2.52);
      aim.z = clamp(aim.z + (dy * 4.5) / frm.clientHeight, -0.63, 1.71);
    }
    mark();
    invalidate();
  };
  frm.onpointerup = frm.onpointercancel = frm.onlostpointercapture = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    if (!pointers.size) area.classList.remove('moving');
  };
  frm.onpointerleave = () => { aim.pz = aim.px = 0; invalidate(); };
  frm.addEventListener('wheel', (e) => {
    if (state.driver?.flat || panel.open) return;
    e.preventDefault();
    gesture('zoom');
    aimAt({ zoom: clamp(aim.zoom - e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)) });
  }, { passive: false });
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(frameId); queued = false; } else invalidate(); });
  reduced.addEventListener('change', home);
  $$('[data-home]').forEach((b) => (b.onclick = () => { home(); if (upright.matches) area.scrollTo({ top: 0, behavior: smooth() }); }));
}
