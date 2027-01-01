// « Télécharger »: on a Mac the file comes at once, and the panel says how to install it, with the words of « Médias ».
import type { World } from '../types';
import { copied } from '../core/audience';
import { $, copyOn, D, el, esc, icon, t } from '../core/dom';

/** A Mac, and neither an iPhone nor an iPad that asks for the desktop site: only there does the download start at once. */
export const isMac = /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints < 2;
export const sizeOf = (w: World) => `${w.mb} ${t.walls.mb}`;

export function startDownload(w: World) {
  const a = el('a', { href: w.zip, download: w.zip.split('/').pop()!, hidden: true });
  document.body.append(a);
  a.click();
  a.remove();
}
export function fillInstall(w: World) {
  const h = D.how, say = (s: string) => esc(s).replaceAll('{t}', esc(w.name)), list = (items: string[]) => items.map((s) => `<li>${s}</li>`).join('');
  const steps = h.steps.map((s) => `<b>${say(s.t)}</b><span>${say(s.d)}</span>${s.keys ? `<span class="keys">${s.keys.map((k) => `<kbd>${esc(k)}</kbd>`).join('')}</span>` : ''}`);
  const credits = w.links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)}</a>`).join(', ');
  $('#wHowIn').innerHTML = `<p class="label">${esc(h.kicker)}</p><h2 id="wHowTitle" tabindex="-1">${say(h.title)}</h2><p>${esc(h.lead)}</p>
    <ul class="needs">${list([esc(h.needs), sizeOf(w), esc(h.time)])}</ul>
    <p class="said">${esc(isMac ? h.started : h.notMac)}</p>
    <div class="row"><a class="primary" href="${esc(w.zip)}" download>${icon('cv')} ${esc(h.get)} · ${sizeOf(w)}</a>${isMac ? '' : `<button type="button" class="outline" id="wCopy" aria-live="polite">${icon('copy')} ${esc(h.copy)}</button>`}</div>
    <ol>${list(steps)}</ol>
    <details><summary>${esc(h.good)}</summary><ul>${list(h.goodItems.map(say))}</ul></details>
    ${w.note || w.credit ? `<p class="credit">${esc([w.note, w.credit].filter(Boolean).join(' '))} ${credits}</p>` : ''}`;
  const copy = $('#wCopy');
  if (copy) copyOn(copy, new URL(w.zip, location.href).href, h.copied, () => copied(`zipcopy:${w.zip.split('/').pop()}`));
}
