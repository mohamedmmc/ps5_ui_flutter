// On a phone the monitor is too small to read: the chosen project is shown again under the desk, in large.
import { $, $$, D, el, esc, t, upright } from '../core/dom';
import { arrive, depart } from '../core/motion';
import { openProject } from '../core/route';
import { state } from '../core/state';
import { choose } from './dock';

const spot = $('#spot'), { featured } = D;
let shown = -1;
export function paintSpot() {
  const n = state.chosen, k = featured.indexOf(n), p = D.items[n];
  $$('#trio button').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.pick) === n)));
  if (!upright.matches || shown === n) return;
  const art = $<HTMLImageElement>('#spotArt img'), x = shown < 0 ? 0 : Math.sign(n - shown) * 46;
  if (shown >= 0) depart(art, { x: -x, ms: 420 });
  shown = n;
  spot.style.setProperty('--tint', p.accent);
  $('#spotHead').textContent = k < 0 ? t.spotLast : t.spot;
  $('#spotCount').innerHTML = k < 0 ? '' : `0${k + 1}<i>/</i>0${featured.length}`;
  spot.classList.toggle('phone', p.shots[0].ar < 0.8);
  art.src = p.shots[0].mid;
  if (x) { arrive(art, { x }); arrive($$('#spotKind,#spotName'), { x: x / 2, wait: 60 }); }
  const [kind, detail] = p.card ?? [p.genre, p.year];
  $('#spotKind').innerHTML = `${esc(kind)}<i>/</i>${esc(detail)}`;
  $('#spotName').textContent = p.name;
  $('#spotOpen').setAttribute('aria-label', `${t.seeProject} · ${p.name}`);
}
export function initSpot() {
  featured.forEach((n) => {
    const p = D.items[n], b = el('button', { type: 'button', innerHTML: `<img alt="" src="${p.icon}"><span>${esc(p.title)}</span>` });
    b.dataset.pick = String(n);
    b.onclick = () => choose(n);
    $('#trio').append(b);
  });
  $('#spotOpen').onclick = $('#spotArt').onclick = () => openProject(state.chosen);
  $('#allWork small').textContent = String(D.items.length);
  let down: Touch | null = null;
  spot.addEventListener('touchstart', (e) => { down = e.touches.length === 1 && (e.target as Element).closest('#spotCard') ? e.touches[0] : null; }, { passive: true });
  spot.addEventListener('touchend', (e) => {
    if (!down) return;
    const dx = e.changedTouches[0].clientX - down.clientX, dy = e.changedTouches[0].clientY - down.clientY;
    down = null;
    if (Math.abs(dx) < 48 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
    choose(featured[(Math.max(0, featured.indexOf(state.chosen)) + (dx < 0 ? 1 : -1) + featured.length) % featured.length]);
  }, { passive: true });
}
