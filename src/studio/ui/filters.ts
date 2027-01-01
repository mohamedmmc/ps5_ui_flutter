// The categories of the dock and of the library, and the search.
import type { Item } from '../types';
import { $, D, el, t, tip } from '../core/dom';
import { state } from '../core/state';
import { litScreen, hideTip } from '../scene/hotspots';
import { choose } from './dock';
import { menu } from './menu';

export const facets: { name: string; short?: string; has: (p: Item, i: number) => boolean }[] = [
  { name: t.facets.all, has: () => true },
  { name: t.facets.spot, has: (_, i) => D.featured.includes(i) },
  { name: t.facets.apps, has: (p) => p.mobile },
  { name: t.facets.games, has: (p) => p.game },
  { name: t.facets.web, has: (p) => p.web && !p.game },
  { name: t.facets.family, short: t.familyShort, has: (p) => p.family },
  { name: t.facets.archives, has: (p) => p.archived },
];
const everything = D.items.map((_, i) => i);
/** The projects of a category, in the order of the dock. */
export const filtered = (f = state.filter) => everything.filter((i) => facets[f].has(D.items[i], i));
const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').toLowerCase();
// Everything the cards and the sheets say: names, year, role, state, chapters…
const words = D.items.map((p) => fold([p.name, p.title, p.genre, p.year, p.role, p.state, p.shelf, p.tech, p.text, ...p.platforms, ...p.steps.flatMap((s) => [s.title, s.text])].join(' ')));
export function results(f = state.filter) {
  const keys = fold(state.query).trim().split(/\s+/);
  return filtered(f).filter((i) => keys.every((k) => words[i].includes(k)));
}

let changed = -Infinity;
/** The dock has just changed under the pointer: it does not point at anything yet. */
export const justFiltered = () => performance.now() - changed < 280;
export function setFilter(f: number) {
  changed = performance.now();
  if (!tip.hidden || litScreen() >= 0) hideTip();
  state.filter = f;
  const list = filtered();
  choose(list.includes(state.chosen) ? state.chosen : list[0]);
}
export function initFilters() {
  const box = $('#menu'), m = menu($('#filterBtn'), box, () => state.filter);
  facets.forEach((f, j) => {
    const b = el('button', { type: 'button', tabIndex: -1, innerHTML: `<span>${f.name}</span><small>${filtered(j).length}</small>` });
    b.setAttribute('role', 'menuitemradio');
    b.onclick = () => { state.query = ''; setFilter(j); m.close(); };
    box.append(b);
  });
}
export function paintFilters(count: number) {
  const f = facets[state.filter], b = $('#filterBtn');
  [...$('#menu').children].forEach((x, i) => x.setAttribute('aria-checked', String(i === state.filter)));
  $('span', b).textContent = f.short ?? f.name;
  b.setAttribute('aria-label', `${t.filter} · ${f.name} · ${count}`);
  b.title = `${f.name} · ${t.projects(count)}`;
  b.classList.toggle('selected', state.filter !== 0);
}
