// What the studio tells the audience measurement (src/scripts/stats.ts sends it, /ops/ shows it): the view that is open,
// what it was opened by, and a few gestures on the desk. What is counted is written in the terms (/cgu/, /terms/): a new
// moment here needs its words there.
import { stat } from '../../systems/registry';
import { objectOf } from '../scene/hotspots';
import { D } from './dom';
import type { Route } from './route';

/** Where a click comes from, when it is not an object of the desk. The first that fits wins. */
const PLACES: [string, string][] = [
  ['#navigator', 'dock'], ['#spot,#mobile', 'phone'], ['#cards', 'library'], ['header', 'menu'], ['#worlds', 'walls'], ['#inside', 'page'], ['footer,#deskTools', 'tools'],
];
let by = '', at = -1e9, fresh = true, told = '', way = '';

function from(e: Event) {
  const on = e.target as Element, thing = on.closest?.('#hot button');
  by = thing ? `object:${objectOf(thing)?.id}` : PLACES.find(([q]) => on.closest?.(q))?.[1] ?? 'keys';
  at = performance.now();
}
/** What the visitor has just used. A view nobody asked for (the slideshow of the wallpapers) has no way in, except the
 *  first one of the page: a shared link. */
const used = () => (performance.now() - at < 1500 ? by : fresh ? 'link' : '');
/** The way into the system that is open. */
export const wayIn = () => way || undefined;

const TABS = { home: 'sheet', tour: 'tour', cinema: 'media' } as const;
/** One more view. Going back to one that was already open only moves the time spent, it is not opened again. */
export function view(r: Route, back: boolean) {
  const [a, b] = r.v === 'sheet' ? [TABS[r.tab], D.items[r.i].slug] : r.v === 'wallpapers' ? [r.v, D.worlds[r.i].id] : r.v === 'system' ? [r.v, r.id] : [r.v];
  const now = b ? `${a}:${b}` : a, same = now === told;
  told = document.documentElement.dataset.view = now;
  if (same) return;
  dispatchEvent(new CustomEvent('mmc-view'));
  if (r.v === 'desk') return;
  way = used();
  fresh = false;
  // A system says that it starts by itself (screens/system.ts).
  if (way && !back && r.v !== 'system') stat('open', a, b, way);
}

const done = new Set<string>();
/** A gesture on the desk, once per page: turned, brought closer, sounds on, a search, the beat of TEMPORA! played. */
export function gesture(a: 'turn' | 'zoom' | 'sound' | 'search' | 'beat') {
  if (done.has(a)) return;
  done.add(a);
  stat('desk', a);
}
let seen = !document.hidden;
document.addEventListener('visibilitychange', () => { if (document.hidden) seen = false; });
/** The desk is there, in 3D or as a picture. Its time only counts when the page was looked at all along. */
export function ready(mode: '3d' | 'image') {
  if (done.has('ready')) return;
  done.add('ready');
  stat('ready', mode, seen ? String(Math.round(performance.now())) : undefined);
}
export const played = (slug: string, trailer: boolean) => stat('play', slug, trailer ? 'trailer' : 'clip');
/** The address was copied instead of clicked: an email, or the link of a project. */
export const copied = (what: string) => stat('out', what);

export function initAudience() {
  for (const k of ['pointerdown', 'click', 'keydown']) document.addEventListener(k, from, { capture: true, passive: true });
}
