// Exécuter…, Rechercher and Aide et support (the Control Panel and its applets live in settings.ts).
import { msgbox } from '../dialogs';
import { flagSvg, iconImg } from '../icons';
import { pane, paneLink } from './project';
import { V } from '../win';
import type { Ctx } from '../types';
import { esc, findProject, menubar } from '../util';
import type { WM } from '../wm';

/** « Exécuter… »: a program, a project (loosely: « kitty »), a URL. */
export function openRun(wm: WM, ctx: Ctx) {
  const { D, S } = ctx;
  const fr = D.lang === 'fr';
  return wm.open({
    id: 'run',
    title: fr ? 'Exécuter' : 'Run',
    icon: 'run',
    dialog: true,
    width: Math.min(400, innerWidth - 24),
    build: (body, win) => {
      body.classList.add('xrun');
      body.innerHTML = `<div class="xmb">${iconImg('run', 32)}<p>${esc(fr ? 'Entrez le nom d’un programme, dossier, document ou ressource Internet, et Windows l’ouvrira pour vous.' : 'Type the name of a program, folder, document, or Internet resource, and Windows will open it for you.')}</p></div>
        <label class="xfield">${esc(fr ? 'Ouvrir :' : 'Open:')} <input type="text" list="xrun-list" autocomplete="off" spellcheck="false" autofocus></label>
        <datalist id="xrun-list">${['notepad', 'cmd', 'winver', 'winamp', 'msnmsgr', 'iexplore', 'wmplayer', 'winmine', 'sol', 'eps5e', 'pinball', 'tour', 'limewire', 'control', 'explorer', ...D.projects.map((p) => p.slug)].map((x) => `<option value="${x}">`).join('')}</datalist>
        <div class="xmb-btns"><button type="button" class="xbtn" data-a="ok">${esc(S.ok)}</button><button type="button" class="xbtn" data-a="cancel">${esc(S.cancel)}</button></div>`;
      const input = body.querySelector('input') as HTMLInputElement;
      const go = () => {
        const target = resolveCommand(ctx, input.value);
        win.close();
        if (target) ctx.open(target);
        else if (input.value.trim()) msgbox(wm, S, { title: input.value.trim(), text: S.notFound(input.value.trim()), icon: 'error' });
      };
      // OK stays greyed while the box is empty, as on XP
      const ok = body.querySelector<HTMLButtonElement>('[data-a="ok"]')!;
      const paintOk = () => { ok.disabled = !input.value.trim(); };
      paintOk();
      input.addEventListener('input', paintOk);
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (input.value.trim()) go(); } });
      body.addEventListener('click', (e) => {
        const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
        if (a === 'ok') go();
        else if (a === 'cancel') win.close();
      });
      setTimeout(() => input.focus(), 50);
    },
  });
}

/** What a typed name opens (Run dialog and the command prompt's `start`). */
export function resolveCommand(ctx: Ctx, raw: string): string | null {
  const q = raw.trim().toLowerCase().replace(/\.exe$/, '');
  if (!q) return null;
  const map: Record<string, string> = {
    notepad: 'notepad', cmd: 'cmd', command: 'cmd', winver: 'about', winamp: 'winamp', msnmsgr: 'msn', msn: 'msn', iexplore: 'ie', ie: 'ie',
    wmplayer: 'wmp', winmine: 'minesweeper', minesweeper: 'minesweeper', demineur: 'minesweeper', sol: 'solitaire', solitaire: 'solitaire',
    control: 'control', explorer: 'computer', 'mes projets': 'folder:projects', projets: 'folder:projects', projects: 'folder:projects',
    cv: 'cv', readme: 'readme', 'lisez-moi': 'readme', sysdm: 'sysprops', 'sysdm.cpl': 'sysprops', 'desk.cpl': 'display', help: 'help', bsod: 'bsod',
    mspaint: 'paint', paint: 'paint', pbrush: 'paint', calc: 'calc', write: 'wordpad', wordpad: 'wordpad', msimn: 'outlook', outlook: 'outlook', nero: 'nero',
    dfrg: 'defrag', 'dfrg.msc': 'defrag', defrag: 'defrag', wupdmgr: 'update', taskmgr: 'taskmgr', 'main.cpl': 'mouse', 'mmsys.cpl': 'sounds', 'timedate.cpl': 'datetime',
    epsxe: 'emu', eps5e: 'emu', psx: 'emu', ps5: 'emu', emulateur: 'emu', emulator: 'emu', drwtsn32: 'explorercrash', limewire: 'p2p', p2p: 'p2p', kazaa: 'p2p', emule: 'p2p', utorrent: 'p2p', bittorrent: 'p2p',
    tour: 'tour', tourstart: 'tour', visite: 'tour', pinball: 'pinball', flipper: 'pinball',
    'appwiz.cpl': 'addremove', 'nusrmgr.cpl': 'users', 'ncpa.cpl': 'netconn', 'control folders': 'folderopts',
    rstrui: 'sysrestore', 'restauration du système': 'sysrestore', 'system restore': 'sysrestore', bootcamp: 'bootcamp', 'boot camp': 'bootcamp', macos: 'bootcamp', mac: 'bootcamp', winver: 'about', gadgets: 'gadgets', sidebar: 'gadgets', 'ms-settings:': 'settings', settings: 'settings', 'ms-settings:windowsupdate': 'settings:update', anytime: 'anytime', wuapp: 'update',
  };
  if (map[q]) return map[q];
  if (/^https?:\/\//.test(q) || /^www\./.test(q) || /\.(com|tn|fr|dev|io|app)(\/|$)/.test(q)) return `ie:${/^https?:/.test(q) ? q : `http://${q}`}`;
  const p = findProject(ctx.D.projects, q);
  return p ? `project:${p.slug}` : null;
}

export function openHelp(wm: WM, ctx: Ctx) {
  const { D, S } = ctx;
  const fr = D.lang === 'fr';
  const topics: [string, string][] = fr
    ? [
        ['Qu’est-ce que ce site ?', `Le portfolio de ${D.person.name}, ${D.person.role}. Chaque programme est un projet réel : ouvrez « Mes projets » pour tous les voir.`],
        ['Revenir à la console', 'Démarrer › Arrêter l’ordinateur › Redémarrer, puis choisissez « MMC Console » dans le menu de démarrage.'],
        ['Contacter Mohamed', `Double-cliquez sur MSN Messenger, ou écrivez à ${D.person.email}.`],
        ['Raccourcis', 'Ctrl+Échap : menu Démarrer. Entrée : ouvrir l’icône sélectionnée. Clic droit sur le bureau : propriétés.'],
        ['Mentions', `Hommage fan-made, non affilié à Microsoft. Windows, ${V.name}, Internet Explorer, Windows Media Player et MSN Messenger sont des marques de Microsoft Corporation ; Winamp appartient à ses propriétaires. Icônes, fonds d’écran et sons recréés pour ce site.`],
      ]
    : [
        ['What is this site?', `The portfolio of ${D.person.name}, ${D.person.role}. Every program is a real project: open “My Projects” to see them all.`],
        ['Back to the console', 'Start › Turn Off Computer › Restart, then pick “MMC Console” in the boot menu.'],
        ['Contact Mohamed', `Double-click MSN Messenger, or write to ${D.person.email}.`],
        ['Shortcuts', 'Ctrl+Esc: Start menu. Enter: open the selected icon. Right-click the desktop: properties.'],
        ['Legal', `Fan-made tribute, not affiliated with Microsoft. Windows, ${V.name}, Internet Explorer, Windows Media Player and MSN Messenger are trademarks of Microsoft Corporation; Winamp belongs to its owners. Icons, wallpapers and sounds recreated for this site.`],
      ];
  return wm.open({
    id: 'help',
    title: S.help,
    icon: 'help',
    width: 700,
    height: 500,
    cls: 'xw-app',
    build: (body) => {
      body.innerHTML = `<div class="xhelp-head">${flagSvg('hp', 'xhelp-flag')}<b>${esc(S.help)}</b></div>
        <div class="xw-doc xhelp"><button type="button" class="xhelp-tour" data-tour>${iconImg('tour', 32)}<span><b>${esc(fr ? 'Visite guidée de MMC XP' : 'Take a tour of MMC XP')}</b>${esc(fr ? 'Découvrez le portfolio en une minute, en images et en musique.' : 'Discover the portfolio in one minute, with pictures and music.')}</span></button>${topics.map(([h, t]) => `<section><h3>${iconImg('help', 16)}${esc(h)}</h3><p>${esc(t)}</p></section>`).join('')}</div>`;
      body.querySelector('[data-tour]')!.addEventListener('click', () => ctx.open('tour'));
    },
  });
}

/** Rechercher: a search pane on the left, the matching projects on the right (name, category, stack). */
export function openSearch(wm: WM, ctx: Ctx, initial = '') {
  const { D, S } = ctx;
  const fr = D.lang === 'fr';
  return wm.open({
    id: 'search',
    title: fr ? 'Résultats de la recherche' : 'Search Results',
    icon: 'search',
    width: 760,
    height: 520,
    cls: 'xw-app',
    build: (body) => {
      body.innerHTML = `${menubar([S.file, S.edit, S.view, S.favorites, S.tools, S.helpMenu])}
        <div class="xw-split">
          <aside class="xtp xsearch"><p><b>${esc(fr ? 'Que voulez-vous rechercher ?' : 'What do you want to search for?')}</b></p>
            <label class="xfield-l">${esc(fr ? 'Tout ou partie du nom, une techno, une catégorie :' : 'All or part of a name, a technology, a category:')}</label>
            <input type="search" class="xinput" value="${esc(initial)}" autofocus>
            <button type="button" class="xbtn" data-go>${esc(S.search)}</button></aside>
          <div class="xw-doc xe xe-tiles" role="listbox"></div>
        </div>
        <div class="xw-status"><span class="xe-count"></span></div>`;
      const input = body.querySelector('input') as HTMLInputElement;
      const list = body.querySelector('.xe') as HTMLElement;
      const count = body.querySelector('.xe-count') as HTMLElement;
      const run = () => {
        const q = input.value.trim().toLowerCase();
        const hits = D.projects.filter((p) => !q || [p.name, p.category, p.tagline, ...p.tech].join(' ').toLowerCase().includes(q));
        list.innerHTML = hits.map((p) => `<button type="button" class="xe-i" data-t="project:${p.slug}">${iconImg(p.icon, 48)}<span><b>${esc(p.name)}</b><small>${esc(p.category)}</small><small>${p.year}</small></span></button>`).join('');
        count.textContent = S.items(hits.length);
      };
      run();
      input.addEventListener('input', run);
      body.addEventListener('click', (e) => {
        const it = (e.target as HTMLElement).closest<HTMLElement>('[data-t]');
        if (it) ctx.open(it.dataset.t!);
        if ((e.target as HTMLElement).closest('[data-go]')) run();
      });
      setTimeout(() => input.focus(), 50);
    },
  });
}
