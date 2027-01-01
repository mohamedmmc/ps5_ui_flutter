// A page comes out of what was clicked, and goes back into it: the camera walks up to the object of the desk while the
// page, laid on it, grows to its place. The same idea as the screens one walks into (screens/portal.ts), for the window
// of the projects. From a button, only the page moves.
import type { Pose, Quad, Vec } from '../types';
import { $, D, frm, reduced, upright } from '../core/dom';
import { blend, clamp, closer, ease, facing, laid, mix, phase, project, type Point } from '../core/math';
import { still } from '../core/motion';
import { state } from '../core/state';
import { deskPose, invalidate, ratio } from './stage';
import { objectOf, type DeskObject } from './hotspots';

type Span = readonly [number, number];
/** An object of the desk (its surface, and where to stand to look at it), or something of the page. */
export type Origin = { quad: Quad; stand(): Pose } | { box(): DOMRect | undefined };
// Parts of the movement, from 0 to 1: when the page can be seen, and when it leaves the border of what it came from.
const WALK = { enter: 980, leave: 760, seen: [0.3, 0.58] as Span, spread: [0.44, 1] as Span };
const STEP = { enter: 560, leave: 380, seen: [0, 0.36] as Span, spread: [0, 1] as Span };
const manner = (o: Origin) => ('quad' in o ? WALK : STEP);
const out = (t: number) => 1 - (1 - t) ** 3;

// ---------- what was clicked
let pressed: { e: Element; at: number } | null = null;
document.addEventListener('click', (e) => { const b = (e.target as Element).closest?.('button,a'); pressed = b ? { e: b, at: performance.now() } : null; }, true);

const box = (find: () => Element | null | undefined): Origin => ({ box: () => { const r = find()?.getBoundingClientRect(); return r?.width ? r : undefined; } });
export const boxOf = (selector: string) => box(() => $(selector));
function object({ at: [c, w, h], plane }: DeskObject): Origin {
  const [l, r, y, low, high] = [c[0] - w / 2, c[0] + w / 2, c[1], c[2] - h / 2, c[2] + h / 2];
  if (plane !== undefined) return { quad: D.planes[plane], stand: () => facing(D.planes[plane], ratio()) };
  return { quad: [[l, y, low], [r, y, low], [r, y, high], [l, y, high]], stand: () => closer(deskPose(), c, w, h, ratio()) };
}
/** Where a page of this kind comes from: what has just been clicked, or the object that stands for it. */
export function originOf(kind: string): Origin {
  const b = pressed && performance.now() - pressed.at < 900 && pressed.e.isConnected ? pressed.e : null;
  pressed = null;
  const thing = b && objectOf(b);
  if (thing) return object(thing);
  // The left monitor shows the project of the dock: one enters by it.
  if (b && !b.closest('#icons,#readTitle')) return b.closest('#spot') && kind === 'project' ? boxOf('#spotArt') : box(() => b);
  const own = objectOf({ project: 'monitor', bio: 'about', tiny: 'mug' }[kind] ?? '');
  return own && !(upright.matches && frm.getBoundingClientRect().bottom < 60) ? object(own) : boxOf('#dock [data-go=library]');
}

// ---------- the camera
let from: Pose | null = null, to: (() => Pose) | null = null, walked = 1, lasts = 1;
/** Where one stands now. `desk`: where the desk would have the camera. */
export function standing(desk: Pose): Pose {
  if (walked >= 1 && !to) return desk;
  return mix(from ?? desk, to?.() ?? desk, ease(walked));
}
/** Walks up to an object, or back to the desk. `part`: how much of the way. */
export function walk(o: Origin | null, part = 1, ms = o ? 760 : 860) {
  const stand = o && 'quad' in o ? o.stand : null;
  if ((!stand && !to) || (stand && reduced.matches)) return;
  from = standing(deskPose());
  to = stand && (() => mix(deskPose(), stand(), part));
  walked = still() || !state.driver ? 1 : 0;
  lasts = ms;
  fresh = true;
  if (!to && walked >= 1) from = null;
  invalidate();
}

// ---------- the pages on their way
interface Move { face: HTMLElement; origin: Origin; at: number; start: number; goal: 0 | 1; clock: number; ms: number; end?: () => void; guard: number }
const moves = new Map<HTMLElement, Move>();
export const onTheWay = (face: HTMLElement) => moves.has(face);

/** Grows out of what it comes from, or goes back into it. `at`: from how far. */
export function carryTo(goal: 0 | 1, face: HTMLElement, origin: Origin, at: number, end?: () => void) {
  drop(face);
  const way = manner(origin), ms = goal ? way.enter * (1 - at) : Math.max(200, way.leave * at);
  const m: Move = { face, origin, at, start: at, goal, clock: 0, ms, end, guard: 0 };
  // Should the pictures of the desk stop coming, the page still gets there.
  m.guard = window.setTimeout(() => finish(m), ms * 2 + 700);
  moves.set(face, m);
  face.style.transformOrigin = '0 0';
  face.style.willChange = 'transform,opacity';
  lay(m, last);
  fresh = true;
  invalidate();
}
/** Takes a page off its way, and says how far it was. */
export function drop(face: HTMLElement) {
  const m = moves.get(face);
  if (!m) return 1;
  moves.delete(face);
  clearTimeout(m.guard);
  for (const k of ['transform', 'transformOrigin', 'willChange', 'opacity', 'clipPath', 'pointerEvents'] as const) face.style[k] = '';
  return m.at;
}
function finish(m: Move) {
  if (moves.get(m.face) !== m) return;
  if (m.goal) drop(m.face); else { moves.delete(m.face); clearTimeout(m.guard); }
  m.end?.();
}
let last: Float32Array | null = null, fresh = false;
/** One step of everything that is on its way, seen through this camera. True while something moves. */
export function carry(camera: Float32Array, gap: number) {
  // The desk was at rest, or a heavy page has just been built: the movement starts at its beginning all the same.
  const dt = fresh ? 0.016 : clamp(gap, 0, 0.05);
  fresh = false;
  last = camera;
  let moving = walked < 1;
  if (moving) { walked = Math.min(1, walked + (dt * 1000) / lasts); if (walked >= 1 && !to) from = null; }
  for (const m of [...moves.values()]) {
    m.clock = Math.min(1, m.clock + (dt * 1000) / m.ms);
    m.at = blend(m.start, m.goal, 'quad' in m.origin ? m.clock : m.goal ? out(m.clock) : ease(m.clock));
    if (m.clock >= 1) finish(m); else { lay(m, camera); moving = true; }
  }
  return moving;
}
/** The whole page around the part of it that fits on what it comes from: nothing is squeezed. */
function first(o: Origin, w: number, h: number, camera: Float32Array | null): { points: Point[]; cut: [number, number] } | null {
  if ('box' in o) {
    const r = o.box();
    if (!r) return null;
    const s = Math.max(r.width / w, r.height / h), W = w * s, H = h * s, x = r.x + (r.width - W) / 2, y = r.y + (r.height - H) / 2;
    return { points: [[x, y], [x + W, y], [x + W, y + H], [x, y + H]], cut: [(1 - r.width / W) / 2, (1 - r.height / H) / 2] };
  }
  if (!camera) return null;
  const [a, b, , d] = o.quad, u = b.map((v, k) => v - a[k]) as Vec, v = d.map((n, k) => n - a[k]) as Vec;
  const U = Math.hypot(...u), V = Math.hypot(...v), s = Math.max(U / w, V / h), ex = Math.min(2.4, (w * s) / U), ey = Math.min(2.4, (h * s) / V);
  const desk = frm.getBoundingClientRect();
  const point = (i: number, j: number) => {
    const [x, y] = project(camera, a.map((n, k) => n + u[k] * (0.5 + i * ex) + v[k] * (0.5 + j * ey)) as Vec);
    return [desk.left + x * desk.width, desk.top + y * desk.height] as Point;
  };
  return { points: [point(-0.5, 0.5), point(0.5, 0.5), point(0.5, -0.5), point(-0.5, -0.5)], cut: [(1 - 1 / ex) / 2, (1 - 1 / ey) / 2] };
}
function lay(m: Move, camera: Float32Array | null) {
  const { face, origin, at } = m, { seen, spread } = manner(origin);
  const x = face.offsetLeft, y = face.offsetTop, w = face.offsetWidth, h = face.offsetHeight, s = phase(at, spread), start = first(origin, w, h, camera);
  const goal: Point[] = [[0, 0], [w, 0], [w, h], [0, h]], full = w >= innerWidth - 1;
  // What it came from is out of sight: it only comes forward, or steps back.
  const points = start?.points.map(([px, py]) => [px - x, py - y] as Point) ?? goal.map(([px, py]) => [blend(w / 2, px, 0.9), blend(h / 2, py, 0.9)] as Point);
  const [cx, cy] = start?.cut ?? [0, 0], edge = full ? 0 : -130;
  const style = face.style;
  style.transform = laid(points.map((p, i) => [blend(p[0], goal[i][0], s), blend(p[1], goal[i][1], s)] as Point), w, h);
  style.opacity = String(phase(at, seen));
  style.clipPath = `inset(${blend(cy * h, edge, s)}px ${blend(cx * w, edge, s)}px round ${blend(Math.min(w, h) * 0.05, full ? 0 : 150, s)}px)`;
  // A second click, just after the one that opened it, does not fall on what is still far away.
  style.pointerEvents = clamp(s) < 0.6 ? 'none' : '';
}
