// One way of moving for everything that appears, goes or changes: nothing in the studio pops in or out. What goes leaves
// its picture behind for a moment; under it, the page is already the real one, up to date and ready for the next click.
import { reduced } from './dom';
import { clamp } from './math';

const SOFT = 'cubic-bezier(.2,.8,.2,1)';
/** Nobody would see it move, or someone asked for less motion. */
export const still = () => reduced.matches || document.hidden;

/** Where something comes from or goes to, as a distance from its place; `wait` and `step`: when, and how far apart. */
export interface Way { x?: number; y?: number; scale?: number; ms?: number; wait?: number; step?: number }
type Some = Element | null | undefined | Iterable<Element>;
const list = (e: Some) => (!e ? [] : e instanceof Element ? [e] : [...e]);

/** Comes to its place. Several things follow each other, and the last one never waits long. */
export function arrive(what: Some, { x = 0, y = 0, scale = 1, ms = 460, wait = 0, step = 34 }: Way = {}) {
  if (still()) return;
  list(what).forEach((e, k) => e.animate([{ offset: 0, opacity: 0, translate: `${x}px ${y}px`, scale: String(scale) }], { duration: ms, delay: wait + Math.min(k * step, 300), easing: SOFT, fill: 'backwards' }));
}
/** What a list or a box had scrolled to, to be given back to its picture. */
export function scrolled(e: Element) {
  return [e, ...e.querySelectorAll('*')].map((x) => [x.scrollLeft, x.scrollTop]);
}
export function scrollLike(e: Element, was: number[][]) {
  [e, ...e.querySelectorAll('*')].forEach((x, k) => { const [l, t] = was[k] ?? []; if (l || t) x.scrollTo({ left: l, top: t, behavior: 'instant' }); });
}
/** The picture of something, laid exactly over it. */
function picture(e: HTMLElement) {
  const p = e.cloneNode(true) as HTMLElement, films = e.querySelectorAll('video');
  p.querySelectorAll('video').forEach((v, k) => {
    const film = films[k], size = `width:${film.clientWidth}px;height:${film.clientHeight}px;object-fit:contain`;
    if (film.readyState < 2) { const i = new Image(); i.src = film.poster; i.style.cssText = size; v.replaceWith(i); return; }
    const c = document.createElement('canvas');
    c.width = film.videoWidth;
    c.height = film.videoHeight;
    c.getContext('2d')!.drawImage(film, 0, 0);
    c.style.cssText = size;
    v.replaceWith(c);
  });
  p.classList.add('gone');
  p.inert = true;
  p.setAttribute('aria-hidden', 'true');
  Object.assign(p.style, { position: 'absolute', margin: '0', boxSizing: 'border-box', left: `${e.offsetLeft}px`, top: `${e.offsetTop}px`, width: `${e.offsetWidth}px`, height: `${e.offsetHeight}px` });
  return p;
}
/** To call just before something goes or changes: its picture stays where it was, and fades away. */
export function depart(e: HTMLElement | null | undefined, { x = 0, y = 0, scale = 1, ms = 280 }: Way = {}) {
  if (!e || still() || !e.offsetWidth) return;
  const p = picture(e), was = scrolled(e);
  e.after(p);
  scrollLike(p, was);
  vanish(p, { x, y, scale, ms });
}
/** Fades away, then is no longer there. */
export function vanish(e: HTMLElement, { x = 0, y = 0, scale = 1, ms = 280 }: Way = {}, end = () => e.remove()) {
  e.animate([{ offset: 1, opacity: 0, translate: `${x}px ${y}px`, scale: String(scale) }], { duration: ms, easing: 'ease-out', fill: 'forwards' });
  setTimeout(end, ms);
}
/** Another text in the same place. */
export function say(e: HTMLElement, text: string) {
  if (e.textContent === text) return;
  const first = !e.textContent;
  e.textContent = text;
  if (!first) arrive(e, { y: 7, ms: 300 });
}
/** A list whose things are named by `data-…`: those that stay glide to their new place, the new ones arrive. */
export function rearrange(host: HTMLElement, key: string, change: () => void, wait = 0) {
  if (still()) { change(); return; }
  const all = () => [...host.children].filter((e): e is HTMLElement => e instanceof HTMLElement);
  const was = new Map(all().map((e) => [e.dataset[key], e.getBoundingClientRect()]));
  change();
  const fresh: HTMLElement[] = [];
  for (const e of all()) {
    const from = was.get(e.dataset[key]), to = e.getBoundingClientRect();
    if (!from) { fresh.push(e); continue; }
    const x = from.x - to.x, y = clamp(from.y - to.y, -innerHeight, innerHeight);
    if (x || y) e.animate([{ offset: 0, translate: `${x}px ${y}px` }], { duration: 420, easing: SOFT });
  }
  arrive(fresh, { y: 16, scale: 0.97, step: 18, ms: 400, wait });
}
