// « Propriétés système »: the profile, as XP's System Properties sheet.
import { flagSvg, iconImg } from '../icons';
import type { Ctx } from '../types';
import { theme } from '../theme';
import { servicePack, V } from '../win';
import { esc, tabs, wireTabs } from '../util';
import type { WM } from '../wm';

export function openSysProps(wm: WM, ctx: Ctx) {
  const { D } = ctx;
  const fr = D.lang === 'fr';
  const T = fr
    ? { title: 'Propriétés système', tabs: ['Général', 'Nom de l’ordinateur', 'Matériel', 'Avancé'], system: 'Système :', registered: 'Utilisateur enregistré :', computer: 'Ordinateur :', desc: 'Description de l’ordinateur :', full: 'Nom complet de l’ordinateur :', group: 'Groupe de travail :', devices: 'Gestionnaire de périphériques', devHint: 'Le Gestionnaire de périphériques répertorie tous les composants installés sur cet ordinateur.', perf: 'Performances', perfHint: 'Effets visuels, planification du processeur, utilisation de la mémoire et mémoire virtuelle', contact: 'Contacter…', ok: 'OK', cancel: 'Annuler', apply: 'Appliquer', sp: `Version 2026\n${servicePack}`, projects: 'projets' }
    : { title: 'System Properties', tabs: ['General', 'Computer Name', 'Hardware', 'Advanced'], system: 'System:', registered: 'Registered to:', computer: 'Computer:', desc: 'Computer description:', full: 'Full computer name:', group: 'Workgroup:', devices: 'Device Manager', devHint: 'The Device Manager lists all the hardware devices installed on your computer.', perf: 'Performance', perfHint: 'Visual effects, processor scheduling, memory usage, and virtual memory', contact: 'Contact…', ok: 'OK', cancel: 'Cancel', apply: 'Apply', sp: `Version 2026\n${servicePack}`, projects: 'projects' };
  const P = D.person;
  const general = `
    <div class="xsp-gen">
      ${V.xp ? `<div class="xsp-logo">${flagSvg('sp', 'xsp-flag')}<div class="xsp-w"><small>Microsoft<sup>®</sup></small><b>Windows</b><i>xp</i></div></div>` : `<div class="xsp-logo xsp-logo-m">${theme()?.brand('sp', ctx.S) ?? ''}</div>`}
      <dl class="xsp-dl">
        <dt>${esc(T.system)}</dt><dd>Microsoft ${V.name}<br>${esc(ctx.S.edition)}<br>${esc(T.sp).replace('\n', '<br>')}</dd>
        <dt>${esc(T.registered)}</dt><dd>${esc(P.name)}<br>${esc(P.role)}<br><span class="xsp-mono">MMC-2026-146000-OEM</span></dd>
        <dt>${esc(T.computer)}</dt><dd>${esc(P.location)}<br>${esc(P.available)}<br>${D.projects.length} ${T.projects}</dd>
      </dl>
    </div>`;
  const name = `
    <p class="xsp-p">${D.profile.bio.map(esc).join('</p><p class="xsp-p">')}</p>
    <dl class="xsp-row"><dt>${esc(T.full)}</dt><dd>mohamedmelekchtourou.com</dd><dt>${esc(T.group)}</dt><dd>${esc(P.email)}</dd></dl>
    <div class="xsp-btns"><button type="button" class="xbtn" data-open="msn">${esc(T.contact)}</button><button type="button" class="xbtn" data-url="${esc(P.linkedin)}">LinkedIn</button><button type="button" class="xbtn" data-url="${esc(P.github)}">GitHub</button></div>`;
  const hardware = `
    <fieldset class="xfs"><legend>${esc(T.devices)}</legend><p class="xsp-p">${esc(T.devHint)}</p>
    <ul class="xtree">${D.profile.skills.map(([k, v]) => `<li><details open><summary>${iconImg('computer', 16)}${esc(k)}</summary><ul>${v.split(/,\s*/).map((x) => `<li>${iconImg('app', 16)}${esc(x)}</li>`).join('')}</ul></details></li>`).join('')}</ul></fieldset>`;
  const advanced = `
    <fieldset class="xfs"><legend>${esc(T.perf)}</legend><p class="xsp-p">${esc(T.perfHint)}</p>
    <div class="xsp-stats">${D.profile.stats.map(([v, l]) => `<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div></fieldset>`;
  return wm.open({
    id: 'sysprops',
    title: T.title,
    icon: 'sysinfo',
    width: 440,
    height: 520,
    resizable: false,
    path: D.paths.profile,
    cls: 'xw-sheet',
    build: (body, win) => {
      body.innerHTML = `<div class="xsheet">${tabs(T.tabs, [general, name, hardware, advanced])}</div>
        <div class="xsheet-btns"><button type="button" class="xbtn" data-ok>${esc(T.ok)}</button><button type="button" class="xbtn" data-ok>${esc(T.cancel)}</button><button type="button" class="xbtn" disabled>${esc(T.apply)}</button></div>`;
      wireTabs(body);
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        if (t.closest('[data-ok]')) { win.close(); return; }
        const url = t.closest<HTMLElement>('[data-url]')?.dataset.url;
        if (url) { window.open(url, '_blank', 'noopener'); return; }
        const op = t.closest<HTMLElement>('[data-open]')?.dataset.open;
        if (op) ctx.open(op);
      });
    },
  });
}
