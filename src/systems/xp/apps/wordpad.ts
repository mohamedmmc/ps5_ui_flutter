// WordPad: the résumé as a document of the era (Times New Roman on a white page, a ruler, the format bar),
// editable but never saved. « Imprimer » opens the real PDF résumé.
import { iconImg } from '../icons';
import type { Ctx } from '../types';
import { esc } from '../util';
import type { WM } from '../wm';

export function openWordPad(wm: WM, ctx: Ctx) {
  const { D } = ctx;
  const fr = D.lang === 'fr';
  const P = D.person;
  const top = D.projects.filter((p) => !p.parent && !p.archived).slice(0, 6);
  const T = fr
    ? { title: 'CV.doc - WordPad', profile: 'PROFIL', skills: 'COMPÉTENCES', exp: 'PROJETS ET EXPÉRIENCES', more: `Et ${D.projects.length - top.length} autres projets : voir « Mes projets ».`, contact: 'Contact', print: 'Imprimer (version PDF)', status: 'Pour obtenir de l’aide, appuyez sur F1' }
    : { title: 'Resume.doc - WordPad', profile: 'PROFILE', skills: 'SKILLS', exp: 'PROJECTS AND EXPERIENCE', more: `And ${D.projects.length - top.length} more projects: see “My Projects”.`, contact: 'Contact', print: 'Print (PDF version)', status: 'For Help, press F1' };
  const doc = `
    <h1>${esc(P.name)}</h1>
    <p class="wp-sub"><b>${esc(P.role)}</b> · ${esc(P.location)} · ${esc(P.available)}</p>
    <p class="wp-sub">${esc(P.email)} · ${esc(P.phone)} · ${esc(P.linkedin.replace(/^https?:\/\/(www\.)?/, ''))}</p>
    <hr>
    <h2>${T.profile}</h2>${D.profile.bio.map((b) => `<p>${esc(b)}</p>`).join('')}
    <p class="wp-stats">${D.profile.stats.map(([v, l]) => `<b>${esc(v)}</b> ${esc(l)}`).join(' · ')}</p>
    <h2>${T.skills}</h2><ul>${D.profile.skills.map(([k, v]) => `<li><b>${esc(k)} :</b> ${esc(v)}</li>`).join('')}</ul>
    <h2>${T.exp}</h2>
    ${top.map((p) => `<h3>${esc(p.name)} <span>· ${esc(p.role)} · ${esc(p.period)}</span></h3><p>${esc(p.summary)}</p><ul>${p.highlights.slice(0, 3).map((h) => `<li>${esc(h)}</li>`).join('')}</ul>`).join('')}
    <p><i>${esc(T.more)}</i></p>`;
  return wm.open({
    id: 'wordpad',
    title: T.title,
    icon: 'wordpad',
    width: 820,
    height: 620,
    minWidth: 360,
    cls: 'xw-wordpad',
    build: (body) => {
      body.innerHTML = `
        <div class="xw-menu">${(fr ? ['Fichier', 'Édition', 'Affichage', 'Insertion', 'Format', '?'] : ['File', 'Edit', 'View', 'Insert', 'Format', 'Help']).map((m) => `<span>${m}</span>`).join('')}</div>
        <div class="xw-tools xwp-bar">
          <button type="button" class="xtb" data-x="print" title="${esc(T.print)}">${iconImg('pdf', 18)}<span>${esc(T.print)}</span></button>
          <i class="xtb-sep"></i>
          <select disabled><option>Times New Roman</option></select><select disabled><option>12</option></select>
          <button type="button" class="xtb xwp-f" data-cmd="bold"><b>G</b></button><button type="button" class="xtb xwp-f" data-cmd="italic"><i>I</i></button><button type="button" class="xtb xwp-f" data-cmd="underline"><u>S</u></button>
          <i class="xtb-sep"></i>
          <button type="button" class="xtb xwp-f" data-cmd="justifyLeft">≡</button><button type="button" class="xtb xwp-f" data-cmd="justifyCenter">☰</button>
        </div>
        <div class="xwp-ruler"><div>${[...Array(17)].map((_, i) => `<i data-n="${i}"></i>`).join('')}</div></div>
        <div class="xwp-area"><article class="xwp-page" contenteditable="true" spellcheck="false">${doc}</article></div>
        <div class="xw-status"><span>${esc(T.status)}</span><span>NUM</span></div>`;
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        if (t.closest('[data-x="print"]')) { ctx.open('cv'); return; }
        const cmd = t.closest<HTMLElement>('[data-cmd]')?.dataset.cmd;
        if (cmd) { page.focus(); document.execCommand(cmd); paintCmds(); }
      });
      // G / I / S keep the text selection (the press must not take the focus away) and show their state
      const page = body.querySelector('.xwp-page') as HTMLElement;
      const paintCmds = () => body.querySelectorAll<HTMLElement>('[data-cmd]').forEach((b) => { try { b.classList.toggle('on', document.queryCommandState(b.dataset.cmd!)); } catch {} });
      body.querySelectorAll('[data-cmd]').forEach((b) => b.addEventListener('mousedown', (e) => e.preventDefault()));
      page.addEventListener('keyup', paintCmds);
      page.addEventListener('mouseup', paintCmds);
    },
  });
}
