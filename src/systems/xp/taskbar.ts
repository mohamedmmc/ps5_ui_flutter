// The taskbar: the green « démarrer » button, quick launch, one button per window, and the notification area
// (language, volume, clock). No balloons: the visit is never interrupted by notifications.
import { isMuted, setMuted, unlock } from '../../scripts/sound';
import { flagSvg, iconImg } from './icons';
import { popup } from './menu';
import { getSet, setSet } from './settings';
import { xsnd } from './sounds';
import type { Ctx } from './types';
import { xpDate } from './util';
import type { Win, WM } from './wm';

export function createTaskbar(root: HTMLElement, ctx: Ctx, wm: () => WM, onStart: () => void) {
  const { S, D } = ctx;
  const bar = document.createElement('div');
  bar.className = 'xp-taskbar';
  bar.innerHTML = `
    <button type="button" class="xp-start" aria-haspopup="menu" aria-expanded="false">${flagSvg('st', 'xp-start-flag')}<span></span></button>
    <div class="xp-ql" role="toolbar">
      <button type="button" data-ql="ie" title="${S.ie}">${iconImg('ie', 16)}</button>
      <button type="button" data-ql="desktop" title="${S.desktop}">${iconImg('desktopIcon', 16)}</button>
      <button type="button" data-ql="wmp" title="${S.wmp}">${iconImg('wmp', 16)}</button>
    </div>
    <div class="xp-tasks" role="toolbar"></div>
    <div class="xp-tray">
      <button type="button" class="xp-tray-b xp-lang" title="${S.trayLang}">${D.lang.toUpperCase()}</button>
      <button type="button" class="xp-tray-b xp-mail" data-open="outlook" hidden></button>
      <button type="button" class="xp-tray-b xp-upd" data-open="update" title="${D.lang === 'fr' ? 'Windows Update : des mises à jour sont prêtes' : 'Windows Update: updates are ready'}">${iconImg('shield', 16)}</button>
      <button type="button" class="xp-tray-b xp-wifi" data-open="netconn"></button>
      <button type="button" class="xp-tray-b xp-vol" title="${S.trayVolume}"></button>
      <span class="xp-clock" aria-live="off" data-open="datetime"></span>
    </div>`;
  (bar.querySelector('.xp-start span') as HTMLElement).textContent = S.start;
  root.appendChild(bar);
  const start = bar.querySelector('.xp-start') as HTMLElement;
  const tasks = bar.querySelector('.xp-tasks') as HTMLElement;
  start.addEventListener('click', (e) => { e.stopPropagation(); unlock(); onStart(); });

  bar.querySelectorAll<HTMLElement>('[data-ql]').forEach((b) =>
    b.addEventListener('click', () => {
      const q = b.dataset.ql!;
      if (q === 'desktop') {
        // show the desktop: minimize everything (a second click brings nothing back, as in XP's simple version)
        wm().list().filter((w) => !w.opts.dialog).forEach((w) => wm().minimize(w));
      } else ctx.open(q);
    }),
  );

  // language: same page in the other language (the system choice is kept)
  (bar.querySelector('.xp-lang') as HTMLElement).addEventListener('click', () => { location.href = D.paths.other; });

  const vol = bar.querySelector('.xp-vol') as HTMLElement;
  const paintVol = () => { vol.innerHTML = iconImg(isMuted() ? 'mute' : 'volume', 16); vol.setAttribute('aria-pressed', String(!isMuted())); };
  paintVol();
  vol.addEventListener('click', () => { unlock(); setMuted(!isMuted()); paintVol(); if (!isMuted()) xsnd.click(); });

  // tray icons that open a program or a settings applet (the clock opens on a double-click, as in XP)
  bar.querySelectorAll<HTMLElement>('.xp-tray [data-open]').forEach((b) => {
    if (b.classList.contains('xp-clock')) b.addEventListener('dblclick', () => ctx.open(b.dataset.open!));
    else b.addEventListener('click', () => ctx.open(b.dataset.open!));
  });
  const upd = bar.querySelector('.xp-upd') as HTMLElement;
  const paintUpd = () => { let d = false; try { d = localStorage.getItem('mmc-xp-updated') === '1'; } catch {} upd.hidden = d; };
  paintUpd();
  addEventListener('xp-updated', paintUpd);
  const wifi = bar.querySelector('.xp-wifi') as HTMLElement;
  const fr = D.lang === 'fr';
  const paintWifi = () => {
    const on = navigator.onLine;
    wifi.innerHTML = iconImg(on ? 'wifi' : 'wifiOff', 16);
    wifi.title = on ? (fr ? 'Connexion réseau sans fil (MMC_WIFI)\nVitesse : 54,0 Mbit/s\nForce du signal : Excellente\nÉtat : Connecté' : 'Wireless Network Connection (MMC_WIFI)\nSpeed: 54.0 Mbps\nSignal Strength: Excellent\nStatus: Connected') : (fr ? 'Connexion réseau sans fil : non connecté' : 'Wireless Network Connection: Not connected');
  };
  paintWifi();
  addEventListener('online', paintWifi);
  addEventListener('offline', paintWifi);

  // a real game controller plugged in: just the USB sound, no balloon
  addEventListener('gamepadconnected', () => {
    xsnd.usbIn();
  });
  addEventListener('gamepaddisconnected', () => xsnd.usbOut());

  // right-click on the taskbar
  bar.addEventListener('contextmenu', (e) => {
    if ((e.target as HTMLElement).closest('.xp-start, .xs')) return;
    e.preventDefault();
    popup([
      { label: fr ? 'Barres d’outils' : 'Toolbars', sub: [{ label: fr ? 'Lancement rapide' : 'Quick Launch', icon: getSet().quickLaunch ? 'restart' : undefined, action: () => setSet({ quickLaunch: !getSet().quickLaunch }) }] },
      { sep: true },
      { label: fr ? 'Cascade' : 'Cascade Windows', action: () => wm().list().filter((w) => !w.opts.dialog && !w.minimized).forEach((w, i) => { if (!w.maximized) { w.el.style.left = `${30 + i * 28}px`; w.el.style.top = `${20 + i * 26}px`; } w.focus(); }) },
      { label: fr ? 'Afficher le bureau' : 'Show the Desktop', action: () => wm().list().filter((w) => !w.opts.dialog).forEach((w) => wm().minimize(w)) },
      { label: fr ? 'Gestionnaire des tâches' : 'Task Manager', action: () => ctx.open('taskmgr') },
      { sep: true },
      { label: fr ? 'Verrouiller la barre des tâches' : 'Lock the Taskbar', disabled: true },
      { label: S.properties, action: () => ctx.open('taskbarprops') },
    ], e.clientX, e.clientY, root);
  });

  const clock = bar.querySelector('.xp-clock') as HTMLElement;
  const fmtT = new Intl.DateTimeFormat(D.lang, { hour: '2-digit', minute: '2-digit' });
  const fmtD = new Intl.DateTimeFormat(D.lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  // Windows XP lives in 2005: the real day and time, that year (the Date and Time sheet can travel elsewhere)
  const tick = () => { const n = new Date(); clock.textContent = fmtT.format(n); clock.title = fmtD.format(xpDate(n)); };
  tick();
  setInterval(tick, 10000);

  const buttons = new Map<string, HTMLElement>();
  function render(list: Win[], active: Win | null) {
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
    rect: (id: string) => buttons.get(id)?.getBoundingClientRect() ?? null,
    /** The envelope of « Vous avez du courrier » in the notification area. */
    setMail: (on: boolean) => {
      const m = bar.querySelector('.xp-mail') as HTMLElement;
      m.hidden = !on;
      m.innerHTML = iconImg('mail', 16);
      m.title = fr ? 'Vous avez du courrier non lu' : 'You have unread e-mail';
    },
    setStartOpen: (on: boolean) => { start.classList.toggle('on', on); start.setAttribute('aria-expanded', String(on)); },
  };
}
