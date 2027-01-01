// Walking into a screen of the desk, and back out of it. One model for all of them: a `Door` says what is behind a
// screen (a system, the wallpapers…), and this file moves the camera, lays the page on the screen in perspective, then
// lets it take the window. A visit remembers the screen it went in by: whatever happens inside, it comes out of that one.
import { area, D, focusOn, frm, reduced } from '../core/dom';
import { blend, clamp, facing, laid, matrix, phase, project, type Point } from '../core/math';
import { settled } from '../core/route';
import { tone } from '../core/sound';
import { state } from '../core/state';
import { hideTip, objectButton } from '../scene/hotspots';
import { invalidate, ratio, settle, towards } from '../scene/stage';
import { closeMenus } from '../ui/menu';
import { stir } from './alive';
import { LAPTOP } from './canvases';
import { stopFilm } from './monitor';

type Span = readonly [number, number];
export interface Door<R = any> {
  /** The screen it opens in, for a given address (src/studio/screens/canvases.ts). */
  screen(r: R): number;
  /** What is laid on the screen, and the region that holds it. */
  face: HTMLElement;
  /** Going in and coming out, in milliseconds; coming out of an unfinished visit takes at least `least`. */
  enter: number; leave: number; least: number;
  /** When the camera walks, and when the surface leaves the border of the screen: parts of the visit, from 0 to 1. */
  walk: Span; spread: Span;
  /** Where the surface ends, in the window. By default, all of it. */
  end?(): { x: number; y: number; w: number; h: number };
  /** The camera waits in front of the screen until this is true. */
  ready?(): boolean;
  /** The visit begins. `inside`: one was already in this screen, behind another door. */
  open(r: R, inside: boolean): void;
  /** The address changed without leaving. */
  show(r: R): void;
  /** At each picture: how far the visit is, how far the surface has spread, and its four corners in the window. */
  draw(at: number, spread: number, corners: Point[]): void;
  arrived(): void;
  leaving(): void;
  /** Nobody looks at it any more. */
  closed(): void;
}
interface Visit { door: Door; screen: number; at: number; start: number; from: number; duration: number; moving: boolean; back: boolean; opener: HTMLElement | null }

let visit: Visit | null = null;
export const visiting = () => visit;
export const inside = (door: Door) => visit?.door === door;
/** One is in front of this door, and not on the way back. */
export const staying = (door: Door) => inside(door) && !visit!.back;
/** Doors that are fading out behind another one. */
const closing = new Map<Door, number>();
const keepOpen = (door: Door) => { clearTimeout(closing.get(door)); closing.delete(door); };

export function go<R>(door: Door<R>, r: R) {
  if (!state.driver) return;
  if (!visit) begin(door, r);
  else if (visit.door === door) { if (!visit.back) door.show(r); }
  else if (!visit.moving && !visit.back) handOver(door, r);
  else leave();
  invalidate();
}
function begin(door: Door, r: unknown) {
  const opener = document.activeElement as HTMLElement | null;
  stopFilm();
  closeMenus();
  hideTip();
  settle();
  visit = { door, screen: door.screen(r), at: 0, start: performance.now(), from: 0, duration: reduced.matches ? 1 : door.enter, moving: true, back: false, opener: opener && area.contains(opener) ? opener : null };
  area.inert = true;
  area.classList.add('engaged');
  area.scrollTop = 0;
  keepOpen(door);
  door.open(r, false);
}
/** From one door to another behind the same screen (the wallpapers of the Mac, then the Mac itself): the camera does not
 *  move, the new one covers the old one, which closes once it can no longer be seen. */
function handOver(door: Door, r: unknown) {
  const old = visit!.door;
  visit!.door = door;
  keepOpen(door);
  closing.set(old, window.setTimeout(() => { closing.delete(old); old.closed(); }, reduced.matches ? 0 : 480));
  old.leaving();
  door.open(r, true);
  if (visit?.door === door) door.arrived();
}
/** Back to the desk, out of the screen one came in by. */
export function leave() {
  if (!visit || visit.back) return;
  const v = visit;
  v.door.leaving();
  Object.assign(v, { back: true, from: v.at, start: performance.now(), moving: true, duration: reduced.matches ? 1 : Math.max(v.door.least, v.door.leave * v.at) });
  area.classList.remove('engaged');
  invalidate();
}
/** One step of the visit: gives the camera to draw the desk with. */
export function drive(still: Float32Array, now: number) {
  const v = visit!, d = v.door, wide = ratio();
  let at = v.moving ? clamp((now - v.start) / v.duration) : 1;
  if (v.back) at = v.from * (1 - at);
  else if (v.moving && at > 0.6 && d.ready && !d.ready()) { at = 0.6; v.start = now - 0.6 * v.duration; }
  v.at = at;
  const near = phase(at, d.walk), spread = phase(at, d.spread);
  const camera = !state.driver!.flat && near > 0 ? matrix(towards(facing(D.planes[v.screen], wide), near), wide) : still;
  const { x, y, w, h } = d.end?.() ?? { x: 0, y: 0, w: innerWidth, h: innerHeight };
  const desk = frm.getBoundingClientRect(), goal: Point[] = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const corners = [...D.planes[v.screen]].reverse().map((point, i) => {
    const [px, py] = project(camera, point);
    return [blend(desk.left + px * desk.width, goal[i][0], spread), blend(desk.top + py * desk.height, goal[i][1], spread)] as Point;
  });
  Object.assign(d.face.style, { width: `${w}px`, height: `${h}px`, transform: spread < 1 ? laid(corners, w, h) : x || y ? `translate(${x}px,${y}px)` : 'none' });
  d.draw(at, spread, corners);
  if (!v.back && at >= 1 && v.moving) { v.moving = false; d.arrived(); } else if (v.back && at <= 0) land();
  return camera;
}
function land() {
  const { door, opener, screen } = visit!;
  visit = null;
  door.closed();
  area.inert = false;
  area.classList.remove('engaged');
  if (!document.querySelector('dialog[open]')) focusOn(opener?.isConnected && opener.offsetParent ? opener : objectButton(screen === LAPTOP ? 'laptop' : 'console'));
  tone(291);
  invalidate();
  stir();
  settled();
}
addEventListener('resize', () => { if (visit) invalidate(); });
