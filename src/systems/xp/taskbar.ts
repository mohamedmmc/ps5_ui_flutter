// The taskbar of each version. XP: the green « démarrer », Quick Launch, one button per window. Vista: the orb on
// black glass, Quick Launch (Show Desktop, Flip 3D). 7: the Superbar, programs pinned and grouped, thumbnails of
// their windows, jump lists, Aero Peek in the corner. 11: centred, Start, Search, Task View, the pinned apps, the
// clock on two lines. The notification area has the language, Boot Camp (restart in macOS), the upgrade, the network,
// the volume and the clock. No balloons: the visit is never interrupted by notifications.
import { isMuted, setMuted, unlock } from '../../scripts/sound';
import { flagSvg, iconImg } from './icons';
import { closeMenus, popup, type MenuItem } from './menu';
import { getSet, setSet } from './settings';
import { xsnd } from './sounds';
import { theme } from './theme';
import type { Ctx } from './types';
import { esc, winDate } from './util';
import { MSG_ICON, V } from './win';
import type { Win, WM } from './wm';

/** Which button a window belongs to on 7's and 11's taskbar (a program's windows share one; each project has its own). */
const groupOf = (w: Win) => (w.id.startsWith('project:') ? w.id : w.id.startsWith('oe-') ? 'outlook' : w.id.split(/[:-]/)[0]);
type Pin = { key: string; icon: string; label: string; target: string };

export function createTaskbar(root: HTMLElement, ctx: Ctx, wm: () => WM, onStart: () => void) {
  const { S, D } = ctx;
  const fr = D.lang === 'fr';
  const bar = document.createElement('div');
  bar.className = `xp-taskbar wtb wtb-${V.id}`;
  const upLabel = V.xp ? (fr ? 'Windows Update : une mise à niveau est prête' : 'Windows Update: an upgrade is ready') : V.aero ? 'Windows Anytime Upgrade' : 'Windows Update';
  const tray = `
      <button type="button" class="xp-tray-b xp-lang" title="${S.trayLang}">${V.eleven ? (fr ? 'FRA' : 'ENG') : D.lang.toUpperCase()}</button>
      <button type="button" class="xp-tray-b xp-bc" title="Boot Camp" aria-label="Boot Camp" aria-haspopup="menu">${iconImg('bootcamp', 16)}</button>
      <button type="button" class="xp-tray-b xp-mail" data-open="outlook" hidden></button>
      <button type="button" class="xp-tray-b xp-upd" data-open="upgrade" title="${upLabel}" aria-label="${upLabel}">${iconImg('shield', 16)}</button>
      <button type="button" class="xp-tray-b xp-wifi" data-open="${V.eleven ? 'settings:network' : 'netconn'}"></button>
      <button type="button" class="xp-tray-b xp-vol" title="${S.trayVolume}"></button>
      <span class="xp-clock" aria-live="off" data-open="${V.eleven ? 'settings:time' : 'datetime'}"><b></b><small></small></span>`;
  const startFace = theme()?.startFace('st') ?? `${flagSvg('st', 'xp-start-flag')}<span></span>`;
  if (V.superbar) {
    bar.innerHTML = `
    <div class="wtb-c">
      <button type="button" class="xp-start" aria-haspopup="menu" aria-expanded="false" aria-label="${esc(S.start)}" title="${esc(S.start)}">${startFace}</button>
      ${V.eleven ? `<button type="button" class="wtb-b wtb-search" aria-label="${esc(S.search)}" title="${esc(S.search)}"><i></i></button><button type="button" class="wtb-b wtb-tv" aria-label="${fr ? 'Vue des tâches' : 'Task View'}" title="${fr ? 'Vue des tâches' : 'Task View'}"><i></i></button>` : ''}
      <div class="xp-tasks wtb-apps" role="toolbar" aria-label="${fr ? 'Programmes' : 'Programs'}"></div>
    </div>
    <div class="xp-tray">${V.eleven ? `<button type="button" class="xp-tray-b wtb-more" aria-label="${fr ? 'Afficher les icônes cachées' : 'Show hidden icons'}" title="${fr ? 'Afficher les icônes cachées' : 'Show hidden icons'}"></button>` : ''}${tray}</div>
    <button type="button" class="wtb-peek" aria-label="${fr ? 'Afficher le bureau' : 'Show desktop'}" title="${fr ? 'Afficher le bureau' : 'Show desktop'}"></button>`;
  } else {
    bar.innerHTML = `
    <button type="button" class="xp-start" aria-haspopup="menu" aria-expanded="false"${V.vista ? ` aria-label="${esc(S.start)}" title="${esc(S.start)}"` : ''}>${startFace}</button>
    <div class="xp-ql" role="toolbar">
      ${V.vista ? `<button type="button" data-ql="desktop" title="${fr ? 'Afficher le bureau' : 'Show desktop'}">${iconImg('desktopIcon', 16)}</button><button type="button" data-ql="flip" title="${fr ? 'Basculer entre les fenêtres' : 'Switch between windows'}">${iconImg('flip', 16)}</button><button type="button" data-ql="ie" title="${S.ie}">${iconImg('ie', 16)}</button>`
        : `<button type="button" data-ql="ie" title="${S.ie}">${iconImg('ie', 16)}</button><button type="button" data-ql="desktop" title="${S.desktop}">${iconImg('desktopIcon', 16)}</button><button type="button" data-ql="wmp" title="${S.wmp}">${iconImg('wmp', 16)}</button>`}
    </div>
    <div class="xp-tasks" role="toolbar"></div>
    <div class="xp-tray">${tray}</div>`;
    const sp = bar.querySelector('.xp-start > span:not(.w-orb)');
    if (sp) sp.textContent = S.start;
  }
  root.appendChild(bar);
  const start = bar.querySelector('.xp-start') as HTMLElement;
  const tasks = bar.querySelector('.xp-tasks') as HTMLElement;
  start.addEventListener('click', (e) => { e.stopPropagation(); unlock(); onStart(); });

  /** Show the desktop: every window down; a second click (7, 11) brings them back. */
  let shown: Win[] = [];
  const showDesktop = () => {
    const open = wm().list().filter((w) => !w.opts.dialog && !w.minimized);
    if (open.length) { shown = open; open.forEach((w) => wm().minimize(w)); }
    else if (V.superbar) { shown.filter((w) => wm().get(w.id)).forEach((w) => wm().focus(w)); shown = []; }
  };
  bar.querySelectorAll<HTMLElement>('[data-ql]').forEach((b) =>
    b.addEventListener('click', () => {
      const q = b.dataset.ql!;
      if (q === 'desktop') showDesktop();
      else ctx.open(q);
    }),
  );

  // language: same page in the other language (the system choice is kept)
  (bar.querySelector('.xp-lang') as HTMLElement).addEventListener('click', () => { location.href = D.paths.other; });
  // Boot Camp's icon: its menu (restart in macOS, the control panel)
  const bc = bar.querySelector('.xp-bc') as HTMLElement;
  const bcMenu = async (x: number, y: number) => { const { bootCampMenu } = await import('./apps/bootcamp'); popup(bootCampMenu(ctx), x, y, root, { cls: 'xm-up' }); };
  bc.addEventListener('click', (e) => { e.stopPropagation(); const r = bc.getBoundingClientRect(); bcMenu(r.left, r.top); });
  bc.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); bcMenu(e.clientX, e.clientY); });

  const vol = bar.querySelector('.xp-vol') as HTMLElement;
  const paintVol = () => { vol.innerHTML = iconImg(isMuted() ? 'mute' : 'volume', 16); vol.setAttribute('aria-pressed', String(!isMuted())); vol.setAttribute('aria-label', S.trayVolume); };
  paintVol();
  // the sound back on: Windows answers with its « Default Beep », as when the volume slider is let go
  vol.addEventListener('click', () => { unlock(); setMuted(!isMuted()); paintVol(); if (!isMuted()) xsnd.ding(); });

  // tray icons that open a program or a settings applet (the clock opens on a double-click on XP, a click later on)
  bar.querySelectorAll<HTMLElement>('.xp-tray [data-open]').forEach((b) => {
    if (b.classList.contains('xp-clock') && !V.modern) b.addEventListener('dblclick', () => ctx.open(b.dataset.open!));
    else b.addEventListener('click', () => ctx.open(b.dataset.open!));
  });
  const wifi = bar.querySelector('.xp-wifi') as HTMLElement;
  const paintWifi = () => {
    const on = navigator.onLine;
    wifi.innerHTML = iconImg(on ? 'wifi' : 'wifiOff', 16);
    wifi.title = on ? (fr ? 'Connexion réseau sans fil (MMC_WIFI)\nVitesse : 54,0 Mbit/s\nForce du signal : Excellente\nÉtat : Connecté' : 'Wireless Network Connection (MMC_WIFI)\nSpeed: 54.0 Mbps\nSignal Strength: Excellent\nStatus: Connected') : (fr ? 'Connexion réseau sans fil : non connecté' : 'Wireless Network Connection: Not connected');
    wifi.setAttribute('aria-label', wifi.title.split('\n')[0]);
  };
  paintWifi();
  addEventListener('online', paintWifi);
  addEventListener('offline', paintWifi);

  // 11: the hidden icons (Boot Camp, the mail, Windows Update) wait behind « ^ »
  const more = bar.querySelector('.wtb-more') as HTMLElement | null;
  if (more) {
    const hidden = [bc, bar.querySelector('.xp-mail') as HTMLElement, bar.querySelector('.xp-upd') as HTMLElement];
    const fly = document.createElement('div');
    fly.className = 'wtb-fly';
    fly.hidden = true;
    hidden.forEach((h) => fly.appendChild(h));
    root.appendChild(fly);
    more.addEventListener('click', (e) => {
      e.stopPropagation();
      fly.hidden = !fly.hidden;
      more.classList.toggle('on', !fly.hidden);
      if (!fly.hidden) { const r = more.getBoundingClientRect(), z = root.getBoundingClientRect(); fly.style.left = `${r.left - z.left + r.width / 2}px`; setTimeout(() => document.addEventListener('pointerdown', away, true), 0); }
    });
    const away = (e: Event) => { if (fly.contains(e.target as Node) || more.contains(e.target as Node)) return; fly.hidden = true; more.classList.remove('on'); document.removeEventListener('pointerdown', away, true); };
    fly.addEventListener('click', () => { fly.hidden = true; more.classList.remove('on'); });
  }
  bar.querySelector('.wtb-search')?.addEventListener('click', (e) => { e.stopPropagation(); onStart(); setTimeout(() => (root.querySelector('.xs .ws-search input') as HTMLElement | null)?.focus(), 30); });
  bar.querySelector('.wtb-tv')?.addEventListener('click', () => ctx.open('taskview'));

  // a real game controller plugged in: just the USB sound, no balloon
  addEventListener('gamepadconnected', () => xsnd.usbIn());
  addEventListener('gamepaddisconnected', () => xsnd.usbOut());

  // 7 and 11: the corner of the taskbar shows the desktop; on 7, hovering it looks through the windows (Aero Peek)
  const peek = bar.querySelector('.wtb-peek') as HTMLElement | null;
  if (peek) {
    let t = 0;
    peek.addEventListener('click', () => { root.classList.remove('w-peek'); showDesktop(); });
    if (V.seven) {
      peek.addEventListener('pointerenter', () => { t = window.setTimeout(() => root.classList.add('w-peek'), 500); });
      peek.addEventListener('pointerleave', () => { clearTimeout(t); root.classList.remove('w-peek'); });
    }
  }

  // right-click on the taskbar
  bar.addEventListener('contextmenu', (e) => {
    if ((e.target as HTMLElement).closest('.xp-start, .xs, .wtb-app, .xp-bc')) return;
    e.preventDefault();
    const items: MenuItem[] = V.eleven
      ? [{ label: fr ? 'Paramètres de la barre des tâches' : 'Taskbar settings', icon: 'settings', action: () => ctx.open('settings:personal') }, { label: fr ? 'Gestionnaire des tâches' : 'Task Manager', action: () => ctx.open('taskmgr') }]
      : [
        ...(V.xp || V.vista ? [{ label: fr ? 'Barres d’outils' : 'Toolbars', sub: [{ label: fr ? 'Lancement rapide' : 'Quick Launch', icon: getSet().quickLaunch ? 'restart' : undefined, action: () => setSet({ quickLaunch: !getSet().quickLaunch }) }] }, { sep: true } as MenuItem] : []),
        { label: fr ? 'Cascade' : 'Cascade Windows', action: () => wm().list().filter((w) => !w.opts.dialog && !w.minimized).forEach((w, i) => { if (!w.maximized) { w.el.style.left = `${30 + i * 28}px`; w.el.style.top = `${20 + i * 26}px`; } w.focus(); }) },
        { label: fr ? 'Afficher le bureau' : 'Show the Desktop', action: showDesktop },
        ...(V.aero ? [{ label: fr ? 'Basculer entre les fenêtres (Flip 3D)' : 'Switch between windows (Flip 3D)', action: () => ctx.open('flip') }] : []),
        { label: fr ? 'Gestionnaire des tâches' : 'Task Manager', action: () => ctx.open('taskmgr') },
        { sep: true },
        { label: fr ? 'Verrouiller la barre des tâches' : 'Lock the Taskbar', disabled: true },
        { label: S.properties, action: () => ctx.open('taskbarprops') },
      ];
    popup(items, e.clientX, e.clientY, root);
  });
  // 11: right-click on Start, the quick link menu (Windows+X)
  if (V.eleven) start.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const r = start.getBoundingClientRect();
    popup([
      { label: fr ? 'Applications et fonctionnalités' : 'Apps and Features', action: () => ctx.open('settings:apps') },
      { label: fr ? 'Système' : 'System', action: () => ctx.open('sysprops') },
      { label: fr ? 'Gestionnaire des tâches' : 'Task Manager', action: () => ctx.open('taskmgr') },
      { label: fr ? 'Paramètres' : 'Settings', action: () => ctx.open('settings') },
      { label: fr ? 'Explorateur de fichiers' : 'File Explorer', action: () => ctx.open('computer') },
      { label: S.search, action: () => ctx.open('search') },
      { label: S.run, action: () => ctx.open('run') },
      { sep: true },
      { label: fr ? 'Arrêter ou se déconnecter' : 'Shut down or sign out', sub: [
        { label: fr ? 'Se déconnecter' : 'Sign out', action: () => ctx.open('logoff:logoff') },
        { label: fr ? 'Mettre en veille' : 'Sleep', action: () => ctx.open('shutdown:standby') },
        { label: fr ? 'Arrêter' : 'Shut down', action: () => ctx.open('shutdown:off') },
        { label: fr ? 'Redémarrer' : 'Restart', action: () => ctx.open('shutdown:restart') },
      ] },
      { label: S.desktop, action: () => ctx.open('desktop') },
    ], r.left, r.top, root, { cls: 'xm-up' });
  });

  // the clock: the real time, in the version's year; Vista one line, 7 and 11 the date below
  const clock = bar.querySelector('.xp-clock') as HTMLElement;
  const fmtT = new Intl.DateTimeFormat(D.lang, { hour: '2-digit', minute: '2-digit' });
  const fmtS = new Intl.DateTimeFormat(D.lang, { day: '2-digit', month: '2-digit', year: 'numeric' });
  const fmtD = new Intl.DateTimeFormat(D.lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const tick = () => {
    const n = winDate();
    (clock.querySelector('b') as HTMLElement).textContent = fmtT.format(n);
    (clock.querySelector('small') as HTMLElement).textContent = V.superbar ? fmtS.format(n) : '';
    clock.title = fmtD.format(n);
  };
  tick();
  setInterval(tick, 10000);

  // ---------- one button per window (XP, Vista), or the pinned and grouped programs (7, 11) ----------
  const buttons = new Map<string, HTMLElement>();
  const pins: Pin[] = !V.superbar ? [] : V.eleven
    ? [
      { key: 'explorer', icon: 'explorer', label: fr ? 'Explorateur de fichiers' : 'File Explorer', target: 'folder:projects' },
      { key: 'ie', icon: 'ie', label: S.ie, target: 'ie' },
      { key: 'emu', icon: 'emu', label: 'ePS5e', target: 'emu' },
      { key: 'msn', icon: MSG_ICON, label: S.msn, target: 'msn' },
      { key: 'settings', icon: 'settings', label: fr ? 'Paramètres' : 'Settings', target: 'settings' },
    ]
    : [
      { key: 'ie', icon: 'ie', label: S.ie, target: 'ie' },
      { key: 'explorer', icon: 'explorer', label: fr ? 'Explorateur Windows' : 'Windows Explorer', target: 'folder:projects' },
      { key: 'wmp', icon: 'wmp', label: S.wmp, target: 'wmp' },
      { key: 'emu', icon: 'emu', label: 'ePS5e', target: 'emu' },
    ];
  const groups = new Map<string, { b: HTMLElement; wins: Win[]; pin?: Pin }>();
  function app(key: string, icon: string, label: string, pin?: Pin) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'wtb-app';
    b.dataset.key = key;
    b.innerHTML = `${iconImg(icon, V.eleven ? 24 : 32)}<i class="wtb-ind"></i>`;
    b.title = label;
    b.setAttribute('aria-label', label);
    const g = { b, wins: [] as Win[], pin };
    groups.set(key, g);
    b.addEventListener('click', () => {
      closeThumbs();
      if (!g.wins.length) { if (g.pin) ctx.open(g.pin.target); return; }
      if (g.wins.length === 1) { wm().toggleFromTask(g.wins[0].id); return; }
      // several windows: the next one comes to the front (the thumbnails show them all on hover)
      const k = g.wins.findIndex((w) => w === wm().active);
      wm().focus(g.wins[(k + 1) % g.wins.length]);
    });
    b.addEventListener('pointerenter', () => { if (g.wins.length && matchMedia('(hover: hover)').matches) thumbsSoon(g); });
    b.addEventListener('pointerleave', () => thumbsLater());
    b.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); closeThumbs(); jumpList(g, label, icon); });
    tasks.appendChild(b);
    return g;
  }
  pins.forEach((p) => app(p.key, p.icon, p.label, p));

  // the jump list of a program (right-click): its recent things, then open / pin / close
  function jumpList(g: { b: HTMLElement; wins: Win[]; pin?: Pin }, label: string, icon: string) {
    const key = g.b.dataset.key!;
    const recent = (() => {
      if (key === 'explorer') return [{ label: S.myProjects, icon: 'projects', action: () => ctx.open('folder:projects') }, { label: S.myDocuments, icon: 'docs', action: () => ctx.open('folder:docs') }, { label: S.myPictures, icon: 'pictures', action: () => ctx.open('folder:pictures') }];
      if (key === 'ie') return [{ label: 'LinkedIn', icon: 'globe', action: () => ctx.open(`url:${D.person.linkedin}`) }, { label: 'GitHub', icon: 'globe', action: () => ctx.open(`url:${D.person.github}`) }, { label: 'mohamedmelekchtourou.com', icon: 'globe', action: () => ctx.open('ie') }];
      if (key === 'emu') return D.projects.filter((p) => p.playable).slice(0, 5).map((p) => ({ label: p.name, icon: p.icon, action: () => ctx.open(`emu:${p.slug}`) }));
      if (key === 'wmp') return [{ label: fr ? 'Bandes-annonces des projets' : 'Project trailers', icon: 'video', action: () => ctx.open('wmp') }];
      return [];
    })();
    const items: MenuItem[] = [
      ...(recent.length ? [{ label: fr ? 'Récent' : 'Recent', disabled: true, bold: true } as MenuItem, ...recent, { sep: true } as MenuItem] : []),
      { label, icon, action: () => (g.pin ? ctx.open(g.pin.target) : g.wins[0] && wm().focus(g.wins[0])) },
      { label: g.pin ? (fr ? 'Détacher ce programme de la barre des tâches' : 'Unpin this program from taskbar') : (fr ? 'Épingler ce programme à la barre des tâches' : 'Pin this program to taskbar'), disabled: true },
      ...(g.wins.length ? [{ label: g.wins.length > 1 ? (fr ? 'Fermer toutes les fenêtres' : 'Close all windows') : (fr ? 'Fermer la fenêtre' : 'Close window'), action: () => [...g.wins].forEach((w) => wm().close(w)) }] : []),
    ];
    const r = g.b.getBoundingClientRect();
    popup(items, r.left, r.top, root, { cls: 'xm-up xm-jump' });
  }

  // the thumbnails of a program's windows, above its button; hovering one looks through the others (Aero Peek)
  let thumbT = 0, pop: HTMLElement | null = null, popKey = '';
  function closeThumbs() { clearTimeout(thumbT); pop?.remove(); pop = null; popKey = ''; root.classList.remove('w-peek'); root.querySelectorAll('.xw.peeked').forEach((x) => x.classList.remove('peeked')); }
  function thumbsLater() { clearTimeout(thumbT); thumbT = window.setTimeout(closeThumbs, 350); }
  function thumbsSoon(g: { b: HTMLElement; wins: Win[] }) {
    clearTimeout(thumbT);
    if (pop && popKey === g.b.dataset.key) return;
    thumbT = window.setTimeout(() => showThumbs(g), pop ? 0 : 400);
  }
  async function showThumbs(g: { b: HTMLElement; wins: Win[] }) {
    closeThumbs();
    if (!g.wins.length) return;
    pop = document.createElement('div');
    pop.className = 'wtb-pop';
    popKey = g.b.dataset.key!;
    const k = V.eleven ? 1 : 0.9;
    for (const w of g.wins) {
      const it = document.createElement('div');
      it.className = 'wtb-th';
      it.innerHTML = `<div class="wtb-th-h">${iconImg(w.opts.icon, 16)}<span></span><button type="button" class="wtb-th-x" aria-label="${esc(S.close)}" title="${esc(S.close)}"></button></div>`;
      (it.querySelector('span') as HTMLElement).textContent = w.opts.title;
      const box = document.createElement('button');
      box.type = 'button';
      box.className = 'wtb-th-b';
      box.setAttribute('aria-label', w.opts.title);
      box.appendChild(mini(w, 190 * k, 120 * k));
      it.appendChild(box);
      box.addEventListener('click', () => { closeThumbs(); wm().focus(w); });
      (it.querySelector('.wtb-th-x') as HTMLElement).addEventListener('click', (e) => { e.stopPropagation(); wm().close(w); it.remove(); if (!pop?.querySelector('.wtb-th')) closeThumbs(); });
      it.addEventListener('pointerenter', () => { if (!V.seven || w.minimized) return; root.classList.add('w-peek'); w.el.classList.add('peeked'); });
      it.addEventListener('pointerleave', () => { root.classList.remove('w-peek'); w.el.classList.remove('peeked'); });
      pop.appendChild(it);
    }
    pop.addEventListener('pointerenter', () => clearTimeout(thumbT));
    pop.addEventListener('pointerleave', () => thumbsLater());
    root.appendChild(pop);
    const r = g.b.getBoundingClientRect(), z = root.getBoundingClientRect();
    const left = Math.max(4, Math.min(r.left - z.left + r.width / 2 - pop.offsetWidth / 2, z.width - pop.offsetWidth - 4));
    pop.style.left = `${left}px`;
  }
  /** A copy of the window, scaled down (as Alt+Tab's). */
  function mini(w: Win, bw: number, bh: number) {
    const box = document.createElement('div');
    box.className = 'wsw-th';
    const ow = w.el.offsetWidth || parseFloat(w.el.style.width) || 640, oh = w.el.offsetHeight || parseFloat(w.el.style.height) || 460;
    const s = Math.min(bw / ow, bh / oh);
    const c = w.el.cloneNode(true) as HTMLElement;
    c.hidden = false;
    c.inert = true;
    c.classList.add('active', 'wsw-copy');
    c.classList.remove('peeked');
    Object.assign(c.style, { left: '0', top: '0', width: `${ow}px`, height: `${oh}px`, transform: `scale(${s})`, transformOrigin: 'top left', zIndex: '0' });
    box.style.width = `${Math.round(ow * s)}px`;
    box.style.height = `${Math.round(oh * s)}px`;
    box.appendChild(c);
    return box;
  }

  function render(list: Win[], active: Win | null) {
    if (V.superbar) {
      const keep = new Set(pins.map((p) => p.key));
      groups.forEach((g) => { g.wins = []; });
      for (const w of list) {
        if (w.opts.dialog || w.el.dataset.notask) continue;
        const key = groupOf(w);
        keep.add(key);
        const g = groups.get(key) ?? app(key, w.opts.icon, w.opts.title);
        g.wins.push(w);
      }
      for (const [key, g] of groups) {
        if (!keep.has(key)) { g.b.remove(); groups.delete(key); continue; }
        const on = g.wins.some((w) => w === active && !w.minimized);
        g.b.classList.toggle('run', g.wins.length > 0);
        g.b.classList.toggle('many', g.wins.length > 1);
        g.b.classList.toggle('on', on);
        g.b.setAttribute('aria-pressed', String(on));
        const label = g.wins.length ? g.wins.map((w) => w.opts.title).join(' · ') : g.pin?.label ?? '';
        g.b.title = label;
        g.b.setAttribute('aria-label', label);
      }
      if (pop && !groups.get(popKey)?.wins.length) closeThumbs();
      return;
    }
    const keep = new Set<string>();
    for (const w of list) {
      // dialogs, and a window that handed over to its skinned twin (WMP's skin mode), get no button
      if (w.opts.dialog || w.el.dataset.notask) continue;
      keep.add(w.id);
      let b = buttons.get(w.id);
      if (!b) {
        b = document.createElement('button');
        b.type = 'button';
        b.className = 'xp-task';
        b.innerHTML = `${iconImg(w.opts.icon, 16)}<span></span>`;
        b.addEventListener('click', () => wm().toggleFromTask(w.id));
        tasks.appendChild(b);
        buttons.set(w.id, b);
      }
      const title = w.opts.title;
      (b.querySelector('span') as HTMLElement).textContent = title;
      b.title = title;
      b.classList.toggle('on', w === active && !w.minimized);
      b.setAttribute('aria-pressed', String(w === active && !w.minimized));
    }
    for (const [id, b] of buttons) if (!keep.has(id)) { b.remove(); buttons.delete(id); }
  }

  return {
    el: bar,
    start,
    render,
    rect: (id: string) => {
      if (!V.superbar) return buttons.get(id)?.getBoundingClientRect() ?? null;
      const w = wm()?.get(id);
      return (w && groups.get(groupOf(w))?.b.getBoundingClientRect()) ?? null;
    },
    /** The envelope of « Vous avez du courrier » in the notification area. */
    setMail: (on: boolean) => {
      const m = root.querySelector('.xp-mail') as HTMLElement;
      m.hidden = !on;
      m.innerHTML = iconImg('mail', 16);
      m.title = fr ? 'Vous avez du courrier non lu' : 'You have unread e-mail';
    },
    setStartOpen: (on: boolean) => { start.classList.toggle('on', on); start.setAttribute('aria-expanded', String(on)); },
  };
}
