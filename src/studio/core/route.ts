// One address per view. Each level (library, project, media, full screen, a screen one walks into) adds an entry to the
// browser's history, so its Back button goes up one level and never leaves the studio by mistake.
import { stat, type SystemId } from '../../systems/registry';
import { TEXTS } from '../texts';
import { area, D, t } from './dom';
import { go, leave } from '../screens/portal';
import { system } from '../screens/system';
import { wallpapers } from '../screens/wallpapers';
import { library, openLibrary } from '../pages/library';
import { about } from '../pages/about';
import { contact } from '../pages/contact';
import { help } from '../pages/help';
import { hide } from '../pages/dialog';
import { sheet } from '../pages/sheet';

export type Tab = 'home' | 'tour' | 'cinema';
export type SheetRoute = { v: 'sheet'; i: number; from: 'desk' | 'library'; tab: Tab; lens?: number };
export type WallpapersRoute = { v: 'wallpapers'; i: number; how?: boolean };
export type SystemRoute = { v: 'system'; id: SystemId };
type Page = 'library' | 'about' | 'contact' | 'help';
export type Route = { v: 'desk' } | { v: Page } | SheetRoute | WallpapersRoute | SystemRoute;

const first: Route = { v: 'desk' };
let trail: Route[] = [first], shown = '';
const base = document.title, name = D.me.name;
export const here = () => trail[trail.length - 1];
export const below = (): Route | undefined => trail[trail.length - 2];

/** The address of a view, after the #: its words are those of the page's language. */
export function hashOf(r: Route): string {
  if (r.v === 'desk') return '';
  if (r.v === 'sheet') return `#${D.items[r.i].slug}${t.tabs[r.tab] ? `/${t.tabs[r.tab]}` : ''}`;
  if (r.v === 'wallpapers') return `#${t.rooms.wallpapers}/${D.worlds[r.i].id}`;
  if (r.v === 'system') return `#${D.systems.find((s) => s.id === r.id)!.slug}`;
  return `#${t.rooms[r.v]}`;
}
/** Both languages are understood: a link keeps working when the page changes language. */
function parse(hash: string): Route | null {
  let word = '', more = '';
  try { [word = '', more = ''] = decodeURIComponent(hash.slice(1)).split('/'); } catch {}
  const i = D.items.findIndex((p) => p.slug === word);
  const both = Object.values(TEXTS);
  if (i >= 0) return { v: 'sheet', i, from: 'desk', tab: (['tour', 'cinema'] as const).find((k) => both.some((x) => x.tabs[k] === more)) ?? 'home' };
  const sys = D.systems.find((s) => s.slug === word);
  if (sys) return { v: 'system', id: sys.id };
  const v = (Object.keys(t.rooms) as (keyof typeof t.rooms)[]).find((k) => both.some((x) => x.rooms[k] === word));
  return v === 'wallpapers' ? { v, i: Math.max(0, D.worlds.findIndex((w) => w.id === more)) } : v ? { v } : null;
}
const address = (r: Route) => location.pathname + location.search + hashOf(r);
function save(way: 'pushState' | 'replaceState') {
  try { history[way]({ trail }, '', address(here())); } catch {}
}
interface Place { key: string; url: string | null; index: number }
interface Places { entries(): Place[]; currentEntry: Place | null; traverseTo(key: string): { committed: Promise<unknown>; finished: Promise<unknown> } }
/** Back to a view of the studio, never by a blind number: the browser drops views when its history is full, and an
 *  address typed while the page loads takes the place of the last one. Where the view cannot be found for sure, the
 *  address is corrected on the spot. */
function back(steps: number) {
  const nav = (window as { navigation?: Places }).navigation, now = nav?.currentEntry;
  if (!nav || !now) { history.go(-steps); return; }
  const goal = nav.entries()[now.index - steps];
  if (goal?.url !== new URL(address(here()), location.href).href) { save('replaceState'); return; }
  const way = nav.traverseTo(goal.key);
  way.committed.catch(() => {});
  way.finished.catch(() => {});
}
export function enter(r: Route) { trail = [...trail, r]; save('pushState'); render(); }
export function swap(r: Route) { trail = [...trail.slice(0, -1), r]; save('replaceState'); render(); }
/** Up to the nearest level of that kind, or one level up. */
export function up(v?: Route['v']) {
  const end = trail.length - 1;
  const k = v ? trail.slice(0, end).map((r) => r.v).lastIndexOf(v) : end - 1;
  if (k < 0) { swap(v === 'library' ? { v } : first); return; }
  trail = trail.slice(0, k + 1);
  render();
  back(end - k);
}
export const openProject = (i: number, from: SheetRoute['from'] = 'desk') => enter({ v: 'sheet', i, from, tab: 'home' });

/** A direct link opens its view above the desk: going back then shows the desk. What is inside a screen waits for the
 *  3D desk: it is returned, to be opened once the desk is there. */
export function firstRoute(): (() => void) | undefined {
  const old = (history.state as { trail?: Route[] } | null)?.trail, r = parse(location.hash);
  const inside = (x: Route | null) => x?.v === 'system' || x?.v === 'wallpapers';
  if (old?.length && hashOf(old[old.length - 1]) === decodeURIComponent(location.hash)) {
    trail = old;
    if (inside(here())) swap(first);
    return;
  }
  save('replaceState');
  if (!r) return;
  if (inside(r)) return () => { if (here().v === 'desk') enter(r); };
  if (r.v === 'sheet' && r.tab !== 'home') { trail = [...trail, { ...r, tab: 'home' }]; save('pushState'); }
  trail = [...trail, r];
  save('pushState');
}

/** One more view opened, for the audience measurement. The tabs of a project count once; a system says it by itself. */
let told = '';
function tell(r: Route) {
  const [a, b] = r.v === 'sheet' ? ['sheet', D.items[r.i].slug] : r.v === 'wallpapers' ? [r.v, D.worlds[r.i].id] : [r.v];
  if (a + b === told) return;
  told = a + b;
  if (r.v !== 'desk' && r.v !== 'system') stat('open', a, b);
}

/** The view that shows comes after going up, not after opening one more level. */
let depth = 1, rising = false;
export const goingBack = () => rising;

const pages = { library, about, contact, help };
/** Shows what the address says. Everything that opens or closes in the studio comes through here. */
export function render() {
  const r = here(), key = JSON.stringify(r);
  if (key === shown) return;
  shown = key;
  rising = trail.length < depth;
  depth = trail.length;
  tell(r);
  const title = r.v === 'desk' ? '' : r.v === 'sheet' ? D.items[r.i].name : r.v === 'system' ? D.systems.find((s) => s.id === r.id)!.name : t.titles[r.v];
  document.title = title ? `${title} · ${name}` : base;
  if (r.v === 'system' || r.v === 'wallpapers') { hide(); intoScreen(r); return; }
  leave();
  if (r.v === 'desk') hide(); else if (r.v === 'sheet') sheet(r);
  else pages[r.v]();
}
function intoScreen(r: SystemRoute | WallpapersRoute) { if (r.v === 'system') go(system, r); else go(wallpapers, r); }
/** The camera is back at the desk: if the address asks for a screen by now, it goes there. */
export function settled() { const r = here(); if (r.v === 'system' || r.v === 'wallpapers') intoScreen(r); }

export function initRoute() {
  addEventListener('popstate', (e) => {
    if (e.state?.trail) trail = e.state.trail;
    else { trail = [...trail, parse(location.hash) ?? first]; save('replaceState'); }
    render();
    // The tab takes the title this view had when it was put in the history: say the right one again.
    const title = document.title;
    document.title = '';
    document.title = title;
  });
  area.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-go]');
    if (!b) return;
    if (b.dataset.go === 'library') openLibrary(); else enter({ v: b.dataset.go as Page });
  });
  // The same view, in the other language.
  const other = area.querySelector<HTMLAnchorElement>('#lang');
  if (other) other.onclick = () => { other.hash = location.hash; };
}
