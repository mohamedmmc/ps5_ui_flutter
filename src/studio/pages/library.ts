// « Mes projets »: every project, by category, with a search. It comes back as it was left when a project was opened from it.
import { gesture } from '../core/audience';
import { $, D, el, esc, focusOn, icon, t } from '../core/dom';
import { arrive, rearrange } from '../core/motion';
import { enter, openProject } from '../core/route';
import { state } from '../core/state';
import { facets, results, setFilter } from '../ui/filters';
import { show } from './dialog';

const left = { card: -1, top: 0 };
export function openLibrary() { state.query = ''; left.card = -1; left.top = 0; enter({ v: 'library' }); }

export function library() {
  const back = left.card;
  const wait = show('library', `<div class="shelfTop"><div class="gridTop"><h2 id="panelTitle">${t.mine}</h2><label>${icon('search')}<input id="term" type="search" aria-label="${t.search}" placeholder="${t.searchHint}" autocomplete="off" enterkeyhint="search"></label><button type="button" id="foldFilters" aria-expanded="false" aria-controls="facets">${icon('funnel')}<span></span></button></div><div class="filters" id="facets" role="group" aria-label="${t.categories}"></div><p id="found" role="status"></p></div><div id="cards"></div>`);
  const cards = $('#cards'), term = $<HTMLInputElement>('#term'), row = $('#facets'), fold = $('#foldFilters');
  const where = () => (state.filter ? facets[state.filter].name : '');
  const wipe = () => { state.query = term.value = ''; draw(); focusOn(term); };
  /** Another category, without losing the search. */
  const category = (f: number) => { const q = state.query; setFilter(f); state.query = q; draw(); };
  /** Coming back from a project, everything is where it was; otherwise the projects take their places. */
  function draw(wait = 0) {
    const list = results(), q = state.query.trim();
    cards.scrollTop = 0;
    const fill = () => cards.replaceChildren(...list.map((i) => {
      const p = D.items[i], b = el('button', { type: 'button', innerHTML: `<img alt="" src="${p.icon}"><span>${esc(p.title)}<small>${p.year} · ${esc(p.name === p.title ? p.genre : p.name)}</small></span>` });
      b.dataset.card = String(i);
      b.onclick = () => { left.card = i; left.top = cards.scrollTop; openProject(i, 'library'); };
      return b;
    }));
    if (wait < 0) fill(); else rearrange(cards, 'card', fill, wait);
    $('#found').textContent = t.found(list.length, q, where());
    if (!list.length) {
      const all = results(0).length;
      cards.append(el('div', { className: 'nothing', innerHTML: `<p>${esc(t.nothing(q, where()))}</p><div class="row"><button type="button" class="outline" id="wipe">${t.clear}</button>${state.filter && all ? `<button type="button" class="primary" id="wider">${t.wider(all)}</button>` : ''}</div>` }));
      $('#wipe').onclick = wipe;
      const wider = $('#wider');
      if (wider) wider.onclick = () => { category(0); focusOn(term); };
    }
    [...row.children].forEach((b, j) => {
      const n = results(j).length;
      b.innerHTML = `${esc(facets[j].name)} <small>${n}</small>`;
      b.setAttribute('aria-pressed', String(state.filter === j));
      b.classList.toggle('none', !n);
    });
    $('span', fold).textContent = facets[state.filter].name;
    fold.classList.toggle('selected', state.filter !== 0);
  }
  facets.forEach((_, j) => {
    const b = el('button', { type: 'button' });
    b.onclick = () => { category(j); b.scrollIntoView({ block: 'nearest', inline: 'center' }); };
    row.append(b);
  });
  fold.onclick = () => {
    const on = row.classList.toggle('unfolded');
    fold.setAttribute('aria-expanded', String(on));
    if (on) arrive(row.children, { x: 18, step: 24 });
    if (on) row.children[state.filter].scrollIntoView({ block: 'nearest', inline: 'center' });
  };
  term.value = state.query;
  term.oninput = () => { state.query = term.value; draw(); gesture('search'); };
  term.onkeydown = (e) => {
    if (e.key === 'Escape' && term.value) { e.preventDefault(); e.stopPropagation(); wipe(); }
    if (e.key === 'ArrowDown') { e.preventDefault(); cards.querySelector('button')?.focus(); }
  };
  draw(back < 0 ? wait : -1);
  if (back < 0) return;
  cards.scrollTop = left.top;
  const card = $(`[data-card="${results().includes(state.chosen) ? state.chosen : back}"]`, cards);
  focusOn(card);
  card?.scrollIntoView({ block: 'nearest' });
}
