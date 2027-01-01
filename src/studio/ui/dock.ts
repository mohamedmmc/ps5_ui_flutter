// The dock: the projects of a category, a few at a time. The one under the pointer shows on the left monitor.
import { $, D, el, focusOn, panel, t } from '../core/dom';
import { arrive, depart, say } from '../core/motion';
import { openProject } from '../core/route';
import { tone } from '../core/sound';
import { state } from '../core/state';
import { preview } from '../screens/monitor';
import { filtered, paintFilters } from './filters';
import { paintSpot } from './spot';

const dock = $('#icons');
let timer = 0, page: number[] = [], pageOf = -1;
/** The project under the pointer becomes the chosen one as soon as the pointer rests on it: it is still there when the
 *  pointer reaches the monitor, and the title, the icon and the click all speak of the same project. */
function aim(n: number) { clearTimeout(timer); state.preview = -1; if (state.chosen === n) return; state.chosen = n; paintDock(); }

function button(n: number) {
  const p = D.items[n], b = el('button', { innerHTML: `<img alt="" src="${p.icon}">` });
  b.dataset.icon = String(n);
  b.setAttribute('aria-label', t.open(p.title));
  b.onpointerenter = (e) => {
    if (e.pointerType !== 'mouse' || panel.open) return;
    state.preview = n;
    preview(n);
    clearTimeout(timer);
    timer = window.setTimeout(() => { if (state.preview === n) aim(n); }, 130);
  };
  b.onpointerleave = () => { clearTimeout(timer); if (state.preview === n) { state.preview = -1; preview(state.chosen); } };
  b.onfocus = () => { if (b.matches(':focus-visible') && state.chosen !== n) { aim(n); preview(n); } };
  b.onclick = () => openProject(n);
  return b;
}
const room = () => (innerWidth < 355 ? 3 : innerWidth < 432 ? 4 : innerWidth < 630 ? 5 : innerWidth < 925 ? 6 : 7);
export function paintDock() {
  const list = filtered(), limit = Math.min(list.length, room());
  const stay = pageOf === state.filter && page.length === limit && page.includes(state.chosen);
  const first = stay ? list.indexOf(page[0]) : Math.max(0, Math.min(Math.floor(list.indexOf(state.chosen) / limit) * limit, list.length - limit));
  const now = list.slice(first, first + limit);
  pageOf = state.filter;
  if (now.join() !== page.join()) {
    const x = page.length ? 26 * (list.indexOf(page[0]) < 0 ? 0 : Math.sign(first - list.indexOf(page[0]))) : 0, known = page.length;
    if (known) depart(dock, { x: -x, scale: 0.97, ms: 220 });
    page = now;
    dock.replaceChildren(...page.map(button));
    if (known) arrive(dock.children, { x, y: x ? 0 : 10, step: 26, wait: 60 });
  }
  [...dock.children].forEach((b, i) => b.setAttribute('aria-current', String(page[i] === state.chosen)));
  paintFilters(list.length);
  say($('#readTitle span'), D.items[state.chosen].title);
  paintSpot();
}
export const inDock = () => page;
export const focusIcon = () => focusOn($(`[data-icon="${state.chosen}"]`, dock));

export function choose(n: number, play = true) {
  if (!filtered().includes(n)) { state.filter = 0; state.query = ''; }
  state.chosen = n;
  state.preview = -1;
  clearTimeout(timer);
  if (play) tone(336 + n * 7);
  paintDock();
  return preview(n);
}
/** The project that comes before or after the chosen one. */
export const neighbour = (d: number, list = filtered()) => list[(list.indexOf(state.chosen) + list.length + d) % list.length];

export function initDock() {
  $('#prev').onclick = () => choose(neighbour(-1));
  $('#next').onclick = () => choose(neighbour(1));
  $('#readTitle').onclick = () => openProject(state.chosen);
}
