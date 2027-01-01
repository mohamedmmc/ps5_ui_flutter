import { D, esc, link, t } from '../core/dom';
import { show } from './dialog';

export function about() {
  const { me } = D;
  const out = (url: string, text: string) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>`;
  show('bio', `<div class="detail"><img class="portrait" src="${me.photo}" alt="${esc(me.name)}"><section class="stack"><span class="label">${esc(me.role)}</span><h2 id="panelTitle">${esc(me.name)}</h2>${t.bio.map((p) => `<p>${p}</p>`).join('')}
    <div class="row">${link(me.cv, t.cv, 'primary', 'cv')}<a class="outline" href="${me.profile}">${t.profile}</a><button type="button" data-go="contact" class="outline">${t.contactMe}</button></div>
    <div class="creditLine">${t.ps5By} ${out('https://sketchfab.com/3d-models/playstation-5-8d8b7fcfe5bb4278984fea6a386f09d6', 'Unconid')} · ${out('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')} · ${t.ps5Note} <a href="${me.terms}">${t.terms}</a></div></section></div>`);
}
