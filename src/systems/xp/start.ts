// The Start menu: two columns (programs on white, places on light blue), the visitor's avatar on top,
// « Tous les programmes » cascading into the projects (The Landlord unfolds into its DLC), log off and turn off below.
import { iconImg } from './icons';
import { closeMenus, popup, type MenuItem } from './menu';
import { getSet, onSet } from './settings';
import { esc } from './util';
import { PROFILE_SHELF } from './desktop';
import { xsnd } from './sounds';
import type { Ctx, XProject } from './types';

type Entry = { label: string; sub?: string; icon: string; target: string; bold?: boolean; menu?: () => MenuItem[] };

/** The projects opened last (newest first), shared with the console: « Mes documents récents ». */
export function recentProjects(): string[] {
  try { return JSON.parse(localStorage.getItem('mmc-recent') || '[]').filter((x: unknown) => typeof x === 'string'); } catch { return []; }
}
export function rememberProject(slug: string) {
  try { localStorage.setItem('mmc-recent', JSON.stringify([slug, ...recentProjects().filter((s) => s !== slug)].slice(0, 8))); } catch {}
}

export function createStartMenu(root: HTMLElement, ctx: Ctx, hooks: { onToggle: (open: boolean) => void; startButton: HTMLElement }) {
  const { S, D } = ctx;
  const prof = D.profiles.find((p) => p.id === ctx.profile) ?? D.profiles[0];
  const pinned: Entry[] = [
    { label: S.ieSub, sub: S.ie, icon: 'ie', target: 'ie', bold: true },
    { label: D.lang === 'fr' ? 'Courrier électronique' : 'E-mail', sub: 'Outlook Express', icon: 'outlook', target: 'outlook', bold: true },
  ];
  // the « most used » column: the fun programs of the era, the same for every visitor
  const fr = D.lang === 'fr';
  const recent: Entry[] = [
    { label: 'ePS5e', sub: fr ? 'Lancer la console PS5' : 'Launch the PS5 console', icon: 'emu', target: 'emu', bold: true },
    { label: S.msn, icon: 'msn', target: 'msn' },
    { label: S.winamp, icon: 'winamp', target: 'winamp' },
    { label: S.wmp, icon: 'wmp', target: 'wmp' },
    { label: 'LimeWire', icon: 'limewire', target: 'p2p' },
    { label: fr ? 'Flipper MMC' : 'MMC Pinball', icon: 'pinball', target: 'pinball' },
    { label: 'Paint', icon: 'paint', target: 'paint' },
    { label: fr ? 'Visite guidée de MMC XP' : 'Tour MMC XP', icon: 'tour', target: 'tour' },
  ];
  // the places column: the projects first, then the CV and the recent projects, and the ways to reach Mohamed
  const recentDocs = (): MenuItem[] => {
    const projects = recentProjects().map((s) => ctx.bySlug(s)).filter((p): p is XProject => !!p).slice(0, 6);
    return [
      { label: S.cv, icon: 'pdf', action: () => ctx.open('cv') },
      { label: S.cvAts, icon: 'pdf', action: () => ctx.open('cvAts') },
      ...(projects.length ? [{ sep: true } as MenuItem, ...projects.map((p) => ({ label: p.name, icon: p.icon, action: () => ctx.open(`project:${p.slug}`) }))] : []),
    ];
  };
  const connect = (): MenuItem[] => [
    { label: 'LinkedIn', icon: 'globe', action: () => ctx.open(`url:${D.person.linkedin}`) },
    { label: 'GitHub', icon: 'globe', action: () => ctx.open(`url:${D.person.github}`) },
    { label: `${S.email} · ${D.person.email}`, icon: 'outlook', action: () => ctx.open('mailto') },
  ];
  const places: (Entry | 'sep')[] = [
    { label: S.myProjects, icon: 'projects', target: 'folder:projects', bold: true },
    { label: S.myDocuments, icon: 'docs', target: 'folder:docs', bold: true },
    { label: S.recentDocs, icon: 'recent', target: '', bold: true, menu: recentDocs },
    { label: S.myPictures, icon: 'pictures', target: 'folder:pictures', bold: true },
    { label: S.myMusic, icon: 'music', target: 'winamp', bold: true },
    { label: S.myComputer, icon: 'computer', target: 'computer', bold: true },
    'sep',
    { label: S.controlPanel, icon: 'control', target: 'control' },
    { label: S.connectTo, icon: 'netconn', target: '', menu: connect },
    'sep',
    { label: S.help, icon: 'help', target: 'help' },
    { label: S.search, icon: 'search', target: 'search' },
    { label: S.run, icon: 'run', target: 'run' },
  ];

  const el = document.createElement('div');
  el.className = 'xs';
  el.hidden = true;
  el.setAttribute('role', 'menu');
  el.setAttribute('aria-label', S.start);
  el.innerHTML = `
    <div class="xs-head"><span class="xs-av">${iconImg(prof.pic ?? prof.id, 48)}</span><b></b></div>
    <div class="xs-body">
      <div class="xs-left"><div class="xs-pins"></div><hr><div class="xs-mfu"></div><hr><button type="button" class="xs-all"><span></span><i></i></button></div>
      <div class="xs-right"></div>
    </div>
    <div class="xs-foot">
      <button type="button" data-t="logoff">${iconImg('logoff', 22)}<span></span></button>
      <button type="button" data-t="shutdown">${iconImg('power', 22)}<span></span></button>
    </div>`;
  const paintUser = () => {
    const s = getSet();
    (el.querySelector('.xs-head b') as HTMLElement).textContent = s.userName || prof.label;
    (el.querySelector('.xs-av') as HTMLElement).innerHTML = iconImg(s.userPic || (prof.pic ?? prof.id), 48);
  };
  paintUser();
  onSet((_, ch) => { if ('userName' in ch || 'userPic' in ch) paintUser(); });
  (el.querySelector('.xs-all span') as HTMLElement).textContent = S.allPrograms;
  (el.querySelector('[data-t="logoff"] span') as HTMLElement).textContent = S.logOff;
  (el.querySelector('[data-t="shutdown"] span') as HTMLElement).textContent = S.shutDown;

  const item = (e: Entry, cls: string) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `xs-i ${cls}${e.bold ? ' bold' : ''}${e.menu ? ' has-sub' : ''}`;
    b.setAttribute('role', 'menuitem');
    if (e.menu) {
      b.setAttribute('aria-haspopup', 'menu');
      const openSub = () => {
        if (b.classList.contains('open')) return;
        el.querySelectorAll('.xs-i.open').forEach((x) => x.classList.remove('open'));
        b.classList.add('open');
        const r = b.getBoundingClientRect();
        popup(e.menu!(), r.right - 2, r.top, root, { keep: [el], onClose: () => b.classList.remove('open') });
      };
      b.addEventListener('click', (ev) => { ev.stopPropagation(); openSub(); (document.querySelector('.xm .xm-i') as HTMLElement | null)?.focus(); });
      b.addEventListener('pointerenter', () => setTimeout(() => { if (b.matches(':hover')) openSub(); }, 250));
      b.addEventListener('keydown', (ev) => { if (ev.key === 'ArrowRight') { ev.preventDefault(); openSub(); (document.querySelector('.xm .xm-i') as HTMLElement | null)?.focus(); } });
    } else b.dataset.t = e.target;
    b.innerHTML = `${iconImg(e.icon, cls === 'big' ? 32 : 24)}<span class="xs-l"><b></b>${e.sub ? '<small></small>' : ''}</span>`;
    (b.querySelector('b') as HTMLElement).textContent = e.label;
    if (e.sub) (b.querySelector('small') as HTMLElement).textContent = e.sub;
    return b;
  };
  pinned.forEach((e) => el.querySelector('.xs-pins')!.appendChild(item(e, 'big')));
  recent.forEach((e) => el.querySelector('.xs-mfu')!.appendChild(item(e, 'big')));
  const right = el.querySelector('.xs-right') as HTMLElement;
  places.forEach((e) => { if (e === 'sep') right.appendChild(document.createElement('hr')); else right.appendChild(item(e, 'small')); });
  root.appendChild(el);

  el.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-t]');
    if (!b) return;
    xsnd.click();
    close();
    ctx.open(b.dataset.t!);
  });

  // « Tous les programmes »
  const proj = (p: XProject): MenuItem => ({ label: p.name, icon: p.icon, action: () => ctx.open(`project:${p.slug}`) });
  const programs = (): MenuItem[] => {
    // « Projets »: one folder per shelf (the logon account's shelf first), then « Archives » in the order of the years
    const first = PROFILE_SHELF[ctx.profile];
    const shelfMenu = (id: string) => (D.shelves.find((s) => s.id === id)?.slugs ?? []).map((s) => ctx.bySlug(s)).filter((p): p is XProject => !!p).map(proj);
    const shelves = D.shelves.filter((s) => s.id !== 'classics').sort((a, b) => Number(b.id === first) - Number(a.id === first));
    return [
      { label: S.projects, icon: 'folder', sub: shelves.map((sh) => ({ label: sh.group, icon: 'folder', sub: shelfMenu(sh.id) })) },
      { label: S.archives, icon: 'folder', sub: shelfMenu('classics') },
      { sep: true },
      { label: S.accessories, icon: 'folder', sub: [
        { label: D.lang === 'fr' ? 'Outils système' : 'System Tools', icon: 'folder', sub: [
          { label: D.lang === 'fr' ? 'Défragmenteur de disque' : 'Disk Defragmenter', icon: 'defrag', action: () => ctx.open('defrag') },
          { label: D.lang === 'fr' ? 'Gestionnaire des tâches' : 'Task Manager', icon: 'perf', action: () => ctx.open('taskmgr') },
          { label: D.lang === 'fr' ? 'Informations système' : 'System Information', icon: 'sysinfo', action: () => ctx.open('sysprops') },
          { label: D.lang === 'fr' ? 'Restauration du système' : 'System Restore', icon: 'sysrestore', action: () => ctx.open('sysrestore') },
        ] },
        { sep: true },
        { label: D.lang === 'fr' ? 'Calculatrice' : 'Calculator', icon: 'calc', action: () => ctx.open('calc') },
        { label: S.cmd, icon: 'cmd', action: () => ctx.open('cmd') },
        { label: S.notepad, icon: 'notepad', action: () => ctx.open('notepad') },
        { label: 'Paint', icon: 'paint', action: () => ctx.open('paint') },
        { label: 'WordPad', icon: 'wordpad', action: () => ctx.open('wordpad') },
        { label: D.lang === 'fr' ? 'Explorateur Windows' : 'Windows Explorer', icon: 'explorer', action: () => ctx.open('folder:projects') },
        { label: D.lang === 'fr' ? 'Visite guidée de MMC XP' : 'Tour MMC XP', icon: 'tour', action: () => ctx.open('tour') },
      ] },
      { label: S.games, icon: 'folder', sub: [
        { label: S.minesweeper, icon: 'mine', action: () => ctx.open('minesweeper') },
        { label: S.solitaire, icon: 'cards', action: () => ctx.open('solitaire') },
        { label: D.lang === 'fr' ? 'Flipper MMC' : 'MMC Pinball', icon: 'pinball', action: () => ctx.open('pinball') },
        { label: 'ePS5e', icon: 'emu', action: () => ctx.open('emu') },
      ] },
      { sep: true },
      { label: S.ie, icon: 'ie', action: () => ctx.open('ie') },
      { label: S.wmp, icon: 'wmp', action: () => ctx.open('wmp') },
      { label: S.msn, icon: 'msn', action: () => ctx.open('msn') },
      { label: S.winamp, icon: 'winamp', action: () => ctx.open('winamp') },
      { label: 'Outlook Express', icon: 'outlook', action: () => ctx.open('outlook') },
      { label: 'Nero Burning ROM', icon: 'nero', action: () => ctx.open('nero') },
      { label: 'LimeWire', icon: 'limewire', action: () => ctx.open('p2p') },
      { label: 'Windows Update', icon: 'update', action: () => ctx.open('update') },
      { sep: true },
      { label: S.about, icon: 'computer', action: () => ctx.open('about') },
    ];
  };
  const all = el.querySelector('.xs-all') as HTMLElement;
  let allOpen = false;
  const openAll = () => {
    if (allOpen) return;
    allOpen = true;
    all.classList.add('on');
    const r = all.getBoundingClientRect();
    popup(programs(), r.right - 4, r.bottom - 30, root, { cls: 'xm-all', keep: [el], onClose: () => { allOpen = false; all.classList.remove('on'); } });
  };
  all.addEventListener('pointerenter', () => setTimeout(() => { if (all.matches(':hover')) openAll(); }, 250));
  all.addEventListener('click', (e) => { e.stopPropagation(); openAll(); (document.querySelector('.xm-all .xm-i') as HTMLElement | null)?.focus(); });
  el.querySelectorAll('.xs-i:not(.has-sub)').forEach((b) => b.addEventListener('pointerenter', () => { if (allOpen || el.querySelector('.xs-i.open')) closeMenus(); }));

  const outside = (e: PointerEvent) => {
    const t = e.target as Node;
    if (el.contains(t) || hooks.startButton.contains(t) || (t as Element).closest?.('.xm')) return;
    close();
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); hooks.startButton.focus(); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const bs = [...el.querySelectorAll<HTMLElement>('.xs-i, .xs-all, .xs-foot button')];
    const k = bs.indexOf(document.activeElement as HTMLElement);
    e.preventDefault();
    bs[(k + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length]?.focus();
  };

  // ---------- the classic Start menu (Taskbar and Start Menu Properties) ----------
  const cl = document.createElement('div');
  cl.className = 'xsc-menu';
  cl.hidden = true;
  cl.setAttribute('role', 'menu');
  const classicItems: (MenuItem & { t?: string })[] = [
    { label: 'Windows Update', icon: 'update', t: 'update' },
    { sep: true },
    { label: fr ? 'Programmes' : 'Programs', icon: 'folder', sub: programs() },
    { label: fr ? 'Documents' : 'Documents', icon: 'docs', sub: [
      { label: S.readme, icon: 'txt', action: () => ctx.open('readme') },
      { label: S.cv, icon: 'pdf', action: () => ctx.open('cv') },
      { label: S.cvAts, icon: 'pdf', action: () => ctx.open('cvAts') },
    ] },
    { label: fr ? 'Paramètres' : 'Settings', icon: 'control', sub: [
      { label: S.controlPanel, icon: 'control', action: () => ctx.open('control') },
      { label: fr ? 'Connexions réseau' : 'Network Connections', icon: 'netconn', action: () => ctx.open('netconn') },
      { label: fr ? 'Barre des tâches et menu Démarrer' : 'Taskbar and Start Menu', icon: 'taskbarProps', action: () => ctx.open('taskbarprops') },
    ] },
    { label: S.search, icon: 'search', sub: [{ label: fr ? 'Des fichiers ou des dossiers…' : 'For Files or Folders…', icon: 'search', action: () => ctx.open('search') }] },
    { label: S.help, icon: 'help', t: 'help' },
    { label: S.run, icon: 'run', t: 'run' },
    { sep: true },
    { label: `${S.logOff} ${getSet().userName || prof.label}…`, icon: 'logoff', t: 'logoff' },
    { label: `${fr ? 'Arrêter' : 'Shut Down'}…`, icon: 'power', t: 'shutdown' },
  ];
  cl.innerHTML = `<div class="xsc-band"><b>Windows <i>XP</i></b> ${esc(S.edition)}</div><div class="xsc-items"></div>`;
  const items = cl.querySelector('.xsc-items') as HTMLElement;
  classicItems.forEach((it) => {
    if (it.sep) { items.insertAdjacentHTML('beforeend', '<div class="xsc-sep"></div>'); return; }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'xsc-i';
    b.setAttribute('role', 'menuitem');
    b.innerHTML = `${iconImg(it.icon!, 24)}<span></span>${it.sub ? '<i class="xm-arr"></i>' : ''}`;
    (b.querySelector('span') as HTMLElement).textContent = it.label!;
    const sub = () => { const r = b.getBoundingClientRect(); cl.querySelectorAll('.xsc-i.open').forEach((x) => x.classList.remove('open')); b.classList.add('open'); popup(it.sub!, r.right - 2, r.top, root, { keep: [cl], onClose: () => b.classList.remove('open') }); };
    b.addEventListener('click', (e) => { e.stopPropagation(); if (it.sub) { sub(); return; } close(); xsnd.click(); ctx.open(it.t!); });
    b.addEventListener('pointerenter', () => { if (it.sub) setTimeout(() => { if (b.matches(':hover')) sub(); }, 200); else closeMenus(); });
    items.appendChild(b);
  });
  root.appendChild(cl);
  const isClassic = () => getSet().startStyle === 'classic';
  const outsideCl = (e: PointerEvent) => {
    const t = e.target as Node;
    if (cl.contains(t) || hooks.startButton.contains(t) || (t as Element).closest?.('.xm')) return;
    close();
  };

  function open() {
    if (isClassic()) {
      cl.hidden = false;
      hooks.onToggle(true);
      document.addEventListener('pointerdown', outsideCl, true);
      (cl.querySelector('.xsc-i') as HTMLElement | null)?.focus({ preventScroll: true });
      return;
    }
    el.hidden = false;
    hooks.onToggle(true);
    document.addEventListener('pointerdown', outside, true);
    el.addEventListener('keydown', keys);
    (el.querySelector('.xs-i') as HTMLElement | null)?.focus({ preventScroll: true });
  }
  function close() {
    if (!cl.hidden) { closeMenus(); cl.hidden = true; hooks.onToggle(false); document.removeEventListener('pointerdown', outsideCl, true); return; }
    if (el.hidden) return;
    closeMenus();
    el.hidden = true;
    hooks.onToggle(false);
    document.removeEventListener('pointerdown', outside, true);
    el.removeEventListener('keydown', keys);
  }
  return { el, open, close, toggle: () => (el.hidden && cl.hidden ? open() : close()), isOpen: () => !el.hidden || !cl.hidden };
}
