// The geometry of the desk: the camera, and a flat surface laid on a screen in perspective.
import type { Pose, Quad, Vec } from '../types';

export type Point = [number, number];
export const clamp = (x: number, a = 0, b = 1) => Math.min(Math.max(x, a), b);
export const ease = (t: number) => t * t * (3 - 2 * t);
export const blend = (a: number, b: number, t: number) => a + (b - a) * t;
/** How far a movement is between two moments of a visit, eased. */
export const phase = (t: number, [from, to]: readonly [number, number]) => ease(clamp((t - from) / (to - from)));
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (v: Vec) => v.map((x) => x / Math.hypot(...v)) as Vec;
export const middle = (q: Quad) => [0, 1, 2].map((k) => q.reduce((s, p) => s + p[k], 0) / 4) as Vec;

/** The projection of a camera (Blender's, 36 mm wide). */
export function matrix([eye, at, focal]: Pose, aspect: number) {
  const fw = norm(at.map((x, i) => x - eye[i]) as Vec), rt = norm([fw[1], -fw[0], 0]);
  const up = [-rt[1] * fw[2], rt[0] * fw[2], rt[1] * fw[0] - rt[0] * fw[1]].map((x) => -x) as Vec;
  const x = rt.map((k) => (k * focal) / 18) as Vec, y = up.map((k) => (k * focal * aspect) / 18) as Vec, z = fw.map((k) => (k * 41) / 39) as Vec;
  return new Float32Array([x[0], y[0], z[0], fw[0], x[1], y[1], z[1], fw[1], x[2], y[2], z[2], fw[2], -dot(x, eye), -dot(y, eye), -dot(z, eye) - 80 / 39, -dot(fw, eye)]);
}
/** Where a point of the desk is in the picture, from 0 to 1. */
export function project(m: Float32Array, [x, y, z]: Vec): Point {
  const a = (i: number) => m[i] * x + m[i + 4] * y + m[i + 8] * z + m[i + 12];
  return [0.5 + (0.5 * a(0)) / a(3), 0.5 - (0.5 * a(1)) / a(3)];
}
/** Where to stand to face a screen, so close that it just fills the picture and its border leaves it. */
export function facing(plane: Quad, ratio: number, lens = 46): Pose {
  const mid = middle(plane), [u, v] = [plane[1], plane[3]].map((p) => p.map((a, k) => a - plane[0][k]) as Vec);
  const n = norm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const far = (Math.min(Math.hypot(...u), Math.hypot(...v) * ratio) * 0.49 * lens) / 18;
  return [mid.map((a, k) => a + n[k] * far) as Vec, mid, lens];
}
export const mix = (a: Pose, b: Pose, k: number): Pose => [a[0].map((v, j) => blend(v, b[0][j], k)) as Vec, a[1].map((v, j) => blend(v, b[1][j], k)) as Vec, blend(a[2], b[2], k)];
/** Closer to an object, straight from where one stands, until it takes a good part of the picture. */
export function closer([eye, , lens]: Pose, mid: Vec, w: number, h: number, ratio: number): Pose {
  const far = (Math.max(w, h * ratio) * 0.8 * lens) / 18, d = Math.hypot(...mid.map((v, k) => v - eye[k])), k = Math.min(0.86, far / d);
  return [mid.map((v, j) => blend(v, eye[j], k)) as Vec, mid, lens];
}
/** The CSS transform that lays a surface of W × H on four points of the page (from the top left, turning right). */
export function laid(points: Point[], W: number, H: number) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = points;
  const dx = x0 - x1 + x2 - x3, dy = y0 - y1 + y2 - y3;
  const a = x1 - x2, b = x3 - x2, c = y1 - y2, d = y3 - y2, det = a * d - b * c;
  if (Math.abs(det) < 0.1) return 'none';
  const g = (dx * d - b * dy) / det, h = (a * dy - dx * c) / det;
  return `matrix3d(${[(x1 * (1 + g) - x0) / W, (y1 * (1 + g) - y0) / W, 0, g / W, (x3 * (1 + h) - x0) / H, (y3 * (1 + h) - y0) / H, 0, h / H, 0, 0, 1, 0, x0, y0, 0, 1].join(',')})`;
}
