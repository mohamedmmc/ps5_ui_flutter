// The objects of the desk one can click: a button laid over each of them, which follows the camera, its name under the
// pointer, and the way the camera brings back an object the keyboard has reached.
import type { Vec } from '../types';
import { $, coarse, el, frm, panel, tip } from '../core/dom';
import { clamp, project } from '../core/math';
import { state } from '../core/state';
import { menuOpen } from '../ui/menu';
import { justFiltered } from '../ui/filters';
import { aimAt, aimed, busy, cameraAt, dragged, freeZone, invalidate } from './stage';

export interface DeskObject {
  id: string;
  /** What it says; a function when what it shows changes. */
  name: string | (() => string);
  /** Its centre, its width and its height, in the scene. */
  at: [Vec, number, number];
  open: () => void;
  /** Its surface among the live ones (screens/canvases.ts): a page comes out of it exactly. */
  plane?: number;
  /** Its number in the shader: a screen or a picture that lights up under the pointer. */
  lit?: number;
  /** A monitor: the small objects in front of it do not share its space. */
  large?: boolean;
  /** Under the pointer, or no longer. */
  hover?: (on: boolean) => void;
}
type Spot = DeskObject & { button: HTMLButtonElement; say: () => string; mid: [number, number]; half: [number, number]; box: [number, number, number, number] };

const spots: Spot[] = [];
let active: Spot | null = null;
export const litScreen = () => active?.lit ?? -1;
export const objectButton = (id: string) => spots.find((s) => s.id === id)?.button ?? null;

/** The object of this button, or of this name. */
export const objectOf = (x: Element | string) => spots.find((s) => s.button === x || s.id === x);

export function addObject(o: DeskObject) {
  const button = el('button', { type: 'button' });
  const spot: Spot = { ...o, button, say: typeof o.name === 'string' ? () => o.name as string : o.name, mid: [0, 0], half: [0, 0], box: [0, 0, 0, 0] };
  button.setAttribute('aria-label', spot.say());
  button.onclick = (e) => { if (!dragged() || e.detail === 0) o.open(); };
  const enter = () => {
    if (busy()) return;
    o.hover?.(true);
    active = spot;
    tip.textContent = spot.say();
    tip.hidden = false;
    placeTip();
    invalidate();
  };
  button.onpointerenter = (e) => { if (e.pointerType === 'mouse' && !justFiltered() && !menuOpen() && !panel.open) enter(); };
  button.onfocus = () => { if (button.matches(':focus-visible')) { bring(spot); enter(); } };
  button.onpointerleave = button.onblur = () => { o.hover?.(false); hideTip(); invalidate(); };
  $('#hot').append(button);
  spots.push(spot);
}
/** What an object shows has changed: so does what it says. */
export function rename(id: string) {
  const s = spots.find((x) => x.id === id);
  if (!s) return;
  s.button.setAttribute('aria-label', s.say());
  if (active === s && !tip.hidden) { tip.textContent = s.say(); placeTip(); }
}
export function hideTip() { tip.hidden = true; active = null; }

function measure({ at: [c, w, h] }: Spot, m: Float32Array, W: number, H: number) {
  const [x, y] = project(m, c), [u] = project(m, [c[0] + w * 0.5, c[1], c[2]]), [, v] = project(m, [c[0], c[1], c[2] + h * 0.5]);
  return [x * W, y * H, Math.abs(u - x) * W, Math.abs(v - y) * H];
}
/** Two objects side by side share the space between their centres, in proportion to their size: each keeps its own. */
function share(a: Spot, b: Spot) {
  if (Math.min(a.box[2], b.box[2]) <= Math.max(a.box[0], b.box[0]) || Math.min(a.box[3], b.box[3]) <= Math.max(a.box[1], b.box[1])) return;
  const gap = (k: number) => Math.abs(a.mid[k] - b.mid[k]) / (a.half[k] + b.half[k] + 0.01), k = gap(0) > gap(1) ? 0 : 1;
  const [p, q] = a.mid[k] < b.mid[k] ? [a, b] : [b, a], edge = p.mid[k] + ((q.mid[k] - p.mid[k]) * p.half[k]) / (p.half[k] + q.half[k] + 0.01);
  p.box[k + 2] = Math.min(p.box[k + 2], edge);
  q.box[k] = Math.max(q.box[k], edge);
}
export function placeSpots(m: Float32Array) {
  const W = frm.clientWidth, H = frm.clientHeight, least = (coarse.matches ? 42 : 32) / 2;
  for (const s of spots) {
    const [x, y, rx, ry] = measure(s, m, W, H), hx = Math.max(rx, least), hy = Math.max(ry, least);
    s.mid = [x, y];
    s.half = [rx, ry];
    s.box = [x - hx, y - hy, x + hx, y + hy];
  }
  const small = spots.filter((s) => !s.large);
  small.forEach((a, i) => small.slice(i + 1).forEach((b) => share(a, b)));
  for (const { button, box } of spots) Object.assign(button.style, { left: `${box[0]}px`, top: `${box[1]}px`, width: `${box[2] - box[0]}px`, height: `${box[3] - box[1]}px` });
  placeTip();
}
function placeTip() {
  if (!active || tip.hidden) return;
  const rect = frm.getBoundingClientRect();
  tip.style.left = `${clamp(rect.left + active.mid[0], tip.offsetWidth * 0.5 + 6, innerWidth - tip.offsetWidth * 0.5 - 6)}px`;
  tip.style.top = `${clamp(rect.top + active.mid[1] - active.half[1] - 7, 55, innerHeight - 45)}px`;
}
/** The keyboard can reach an object the camera has left: bring it back gently, with the smallest move that shows it. */
function bring(s: Spot) {
  if (!state.driver || state.driver.flat) return;
  const W = frm.clientWidth, H = frm.clientHeight, rect = frm.getBoundingClientRect(), zone = freeZone(), now = aimed();
  const fits = (v: { x: number; z: number; zoom: number }) => {
    const [x, y, rx, ry] = measure(s, cameraAt(v), W, H), X = rect.left + x, Y = rect.top + y;
    return X - rx * 0.9 >= zone.left && X + rx * 0.9 <= zone.right && Y - ry * 0.8 >= zone.top - 6 && Y + ry * 0.8 <= zone.bottom + 6;
  };
  if (fits({ x: now.x, z: now.z, zoom: now.zoom })) return;
  let best: { x: number; z: number; zoom: number } | null = null, cost = Infinity;
  for (let zoom = now.zoom; ; zoom = Math.max(0, zoom - 0.1)) {
    for (const z of new Set([now.z, now.z * 0.5, 0])) for (let x = -2.5; x <= 2.5; x += 0.25) {
      const price = Math.abs(x - now.x) + (now.zoom - zoom) * 2.4 + Math.abs(z - now.z);
      if (price < cost && fits({ x, z, zoom })) { best = { x, z, zoom }; cost = price; }
    }
    if (best || zoom <= 0) break;
  }
  aimAt({ ...(best ?? { x: 0, z: 0, zoom: 0 }), px: 0, pz: 0 });
}
