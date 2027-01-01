// What a project is made of, in HTML: its presentation, its guided tour, its videos and captures.
import type { Item } from '../types';
import { D, esc, icon, link, t } from '../core/dom';
import { state } from '../core/state';
import type { SheetRoute } from '../core/route';

const s = t.sheet;
export const pad = (v: number) => String(v).padStart(2, '0');
const tool = (id: string, say: string, glyph: string, cls = '') => `<button type="button" id="${id}" class="icon" aria-label="${say}" title="${say}">${icon(glyph, cls)}</button>`;
/** The name, cut where it reads best, or the logo of the project. */
function title(p: Item) {
  if (p.logo) return `<img src="${p.logo}" alt="${esc(p.name)}">`;
  const [a, b] = p.heading.split('|');
  if (!p.breaks || !b) return esc(p.name);
  return p.breaks === 'em' ? `${esc(a)} <br><em>${esc(b)}</em>` : `${esc(a)} <br>${esc(b)}`;
}
function device(p: Item, j: number, cls: string) {
  const shot = p.shots[j];
  return shot ? `<button type="button" data-frame="${j}" class="device ${cls} ${shot.ar < 0.68 ? 'handset' : 'widescreen'}" style="--ratio:${shot.ar}" aria-label="${s.enlarge} · ${esc(shot.title)}"><img draggable="false" alt="" src="${shot.mid}"></button>` : '';
}
const showroom = (p: Item) => `<div id="showroom" class="${p.look}"><div id="models">${p.look === 'mobiles' ? device(p, 2, 'second') + device(p, 1, 'third') + device(p, 0, 'first') : device(p, 0, 'first') + (p.look === 'combo' || p.look === 'tools' ? device(p, 1, 'second') : '')}</div></div>`;
/** The products of the same family, by the people who use them. */
function family(i: number) {
  const one = (n: number, who: string) => { const p = D.items[n]; return `<button type="button" data-kin="${n}" ${n === i ? 'aria-current="true"' : ''} aria-label="${esc(p.name)} · ${who}" title="${esc(p.name)}"><img alt="" src="${p.icon}"><small>${esc(p.genre.split(' · ')[0])}</small></button>`; };
  return `<div id="family"><p>${s.family}</p><div role="group" aria-label="${s.familyAria}">${D.family.map(({ who, items }) => { const [a, b = ''] = who.split('|'); return `<div class="kin" style="--n:${items.length}"><span>${a}${b ? `<i>${b}</i>` : ''}</span><div>${items.map((n) => one(n, a + b)).join('')}</div></div>`; }).join('')}</div></div>`;
}
function calls(p: Item) {
  const first = p.site ? link(p.site, p.visit ?? (p.playable && p.game ? s.play : s.site), 'act mainAct') : p.closed ? `<button type="button" id="guided" class="act mainAct">${icon('steps')} ${s.guided}</button>` : '';
  const watch = `<button type="button" id="watch" class="act">${icon(p.clips.length ? 'play' : 'big')} ${p.clips.length ? (p.clips[0].film ? s.trailer : s.demo) : s.screens}</button>`;
  return `<div class="calls">${first}${watch}${p.closed && p.source ? link(p.source, s.source, 'act') : ''}</div>`;
}
const proofs = (p: Item) => `<ol id="proofs">${p.proofs.map(({ label, clip, shot }, n) => `<li><button type="button" ${clip === null ? `data-frame="${shot}"` : `data-clip="${clip}"`} aria-label="${clip === null ? s.enlarge : s.readVideo} · ${esc(label)}"><img alt="" src="${clip === null ? p.shots[shot!].mid : p.clips[clip].card}">${clip === null ? '' : icon('play')}</button><span><b>${n + 1}</b>${esc(label)}</span></li>`).join('')}</ol>`;

function presentation(p: Item, i: number) {
  return `<section id="showcase">
    <div class="introCopy">
      <div class="kicker">${esc(p.kind ?? p.genre)}<i></i>${p.year}</div>
      <h2 id="panelTitle">${title(p)}</h2>
      <p class="proof"><span>${esc(p.maker ?? p.role)}</span>${p.metric ? `<span><b>${esc(p.metric.value)}</b> ${esc(p.metric.label)}</span>` : ''}</p>
      <p class="lead">${esc(p.text)}</p>
      ${calls(p)}
      ${p.picks.length ? `<div id="picks" role="group" aria-label="${s.picks}">${p.picks.map((k) => `<button type="button" data-pick-chapter="${k}">${esc(p.steps[k].title)}${icon('arr')}</button>`).join('')}</div>` : ''}
      ${p.credit ? `<p class="why">${esc(p.credit)}</p>` : ''}
      ${p.closed ? `<p class="why">${esc(s.why(p.closed, p.steps.length, p.shots.length, p.clips.length))}</p>` : ''}
      ${p.family ? family(i) : ''}
    </div>
    ${p.look === 'film' ? '' : showroom(p)}
    ${p.play === 'beat' ? `<div id="beat" role="group" aria-label="${s.beat}"></div>` : p.proofs.length ? proofs(p) : ''}
  </section>`;
}
function tour(p: Item) {
  return `<section id="tour" hidden>
    <section id="context">
      <div class="kicker">${p.year} <i></i> ${esc(p.state)}</div>
      <h3>${esc(p.name)}</h3>
      <p>${esc(p.role)}</p>
      <div class="techLine">${esc(p.tech)}</div>
      <div class="steps"><span id="stepName"></span>${tool('stepPrev', s.prevStep, 'chevron', 'left')}<button type="button" id="stepNext">${s.next} ${icon('chevron')}</button></div>
      <div id="features" role="group" aria-label="${s.steps}">${p.steps.map((ch, k) => `<button type="button" data-chapter="${k}" aria-pressed="false"><span>${pad(k + 1)}</span>${esc(ch.title)}${icon('arr')}</button>`).join('')}</div>
      <div class="further">${link(p.href, s.page, 'sheetLink')}${p.source ? link(p.source, s.source, 'sheetLink') : ''}<button type="button" id="share" class="sheetLink" aria-live="polite">${icon('copy')} ${s.share}</button></div>
    </section>
    <div id="focusShot"><button type="button" id="inspect">${icon('big')}<img alt=""></button>
      <div class="chapterInfo" aria-live="polite"><div><h4></h4><p></p></div>${p.metric ? `<span class="measure"><strong>${esc(p.metric.value)}</strong>${esc(p.metric.label)}</span>` : ''}</div>
    </div>
  </section>`;
}
function strip(p: Item) {
  const reel = (j: number, title: string, img: string, movie: boolean, ar: number) => `<button type="button" data-reel="${j}" aria-label="${movie ? s.read : s.see} · ${esc(title)}" title="${esc(title)}" class="${movie ? 'movie' : ''} ${ar < 0.8 ? 'vertical' : ''}"><img src="${img}" alt="" draggable="false" loading="lazy" decoding="async">${movie ? icon('play') : ''}</button>`;
  const v = p.clips.length;
  return `<div id="rushes">
    <div class="rushTitle"><span id="caption"></span><div class="counter">${tool('shotPrev', '', 'chevron', 'left')}<span id="counter"></span>${tool('shotNext', '', 'chevron')}</div></div>
    <div id="filmstrip" role="group" aria-label="${s.strip}">${p.clips.map((c, j) => reel(j, c.title, c.card, true, 1)).join('')}${p.shots.map((g, j) => reel(v + j, g.title, g.small, false, g.ar)).join('')}</div>
  </div>`;
}
/** The whole project. `list`: the projects one can turn to from here. */
export function sheetHTML(r: SheetRoute, list: number[]) {
  const p = D.items[r.i], library = r.from === 'library', film = p.look === 'film';
  const back = library ? (state.query.trim() ? s.backResults : s.backProjects) : s.studio;
  const paging = list.length > 1 ? `${tool('back', t.prevProject, 'chevron', 'left')}<span>${pad(list.indexOf(r.i) + 1)} <i>/</i> ${pad(list.length)}</span>${tool('forward', t.nextProject, 'chevron')}` : '';
  return `<div id="edition" class="p-${p.slug} ${film ? 'scenic' : 'product'}${p.family ? ' kinship' : ''}" style="--tint:${p.accent}">
    <div class="exterior"><div class="panorama"><img src="${p.back ?? p.shots[0][film ? 'full' : 'small']}" alt=""></div><div class="grain"></div></div>
    <div id="bar">
      <div class="route"><button type="button" id="return">${icon('arr', 'left')}<span>${back}</span></button>${library ? tool('toDesk', s.toStudio, 'orbit') : tool('collection', t.all, 'grid')}</div>
      <div class="switches" role="group" aria-label="${s.browse}"><button type="button" data-tab="home">${s.home}</button><button type="button" data-tab="tour">${s.tour}</button><button type="button" data-tab="cinema">${s.media} <small>${p.clips.length + p.shots.length}</small></button></div>
      <div class="paging">${paging}</div>
    </div>
    ${presentation(p, r.i)}
    ${tour(p)}
    <section id="theatre" hidden aria-label="${s.viewer}"><div id="playback"></div><button type="button" id="leaveMedia">${icon('arr', 'left')} ${s.backToProject}</button></section>
    ${strip(p)}
  </div>`;
}
