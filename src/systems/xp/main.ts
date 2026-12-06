// Windows XP, édition MMC (fan-made tribute): mounted by src/scripts/os.ts when XP is the chosen system.
// Boot screen → welcome screen (the visitor profiles) → desktop. Within a browser session a reload resumes the
// desktop directly. The browser address follows the window in front, so /projets/<slug>/ reopens that project.
// Loaded by hand (not `import './xp.css'`), so Astro does not hoist it into every console page.
import xpCss from './xp.css?url';
import { unlock } from '../../scripts/sound';
import { pageLang } from '../registry';
import { logoffDialog, msgbox, shutdownDialog } from './dialogs';
import { createDesktop } from './desktop';
import { closeMenus } from './menu';
import { bootScreen, logonScreen, safeOffScreen, sessionScreen, wait } from './screens';
import { createStartMenu, rememberProject } from './start';
import { STR } from './strings';
import { createTaskbar } from './taskbar';
import { busyCursor, initCursors } from './cursors';
import { applyRoot, getSet, onSet, setSet } from './settings';
import { initMenubars } from './menubars';
import { initTips } from './tips';
import { xsnd } from './sounds';
import type { Ctx, XData } from './types';
import { WALLPAPERS } from './wallpaper';
import { WM } from './wm';

function loadCss() {
  return new Promise<void>((resolve) => {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = xpCss;
    l.onload = l.onerror = () => resolve();
    document.head.appendChild(l);
  });
}

export async function mountXp() {
  await loadCss();
  const lang = pageLang();
  const S = STR[lang];
  const root = document.createElement('div');
  root.id = 'xp';
  root.lang = lang;
  document.body.appendChild(root);
  applyRoot(root);
  onSet(() => applyRoot(root));
  // « Qualité couleur : moyenne (16 bits) »: colours squeezed to a few levels per channel
  root.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="xp16" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="discrete" tableValues="0 .2 .4 .6 .8 1"/><feFuncG type="discrete" tableValues="0 .14 .28 .42 .57 .71 .85 1"/><feFuncB type="discrete" tableValues="0 .2 .4 .6 .8 1"/></feComponentTransfer></filter></svg>');
  initCursors(root);
  initTips(root);
  const startPath = location.pathname;
  if (location.search.includes('os=')) history.replaceState(null, '', location.pathname + location.hash);

  const dataP: Promise<XData> = fetch(`/os/${lang}.json`).then((r) => {
    if (!r.ok) throw new Error(`XP data ${r.status}`);
    return r.json();
  });

  let fullBoot = true;
  let saved: string | null = null;
  try {
    saved = sessionStorage.getItem('mmc-xp-session');
    fullBoot = sessionStorage.getItem('mmc-os-boot') === 'xp' || !saved;
    sessionStorage.removeItem('mmc-os-boot');
  } catch {}

  if (fullBoot) await bootScreen(root, S, dataP);
  const D = await dataP;
  D.profiles.push({ id: 'admin', label: D.person.name.split(' ')[0], slug: 'mmcai', msg: '', pic: D.person.photo });
  const bySlug = (slug: string) => D.projects.find((p) => p.slug === slug);

  // ---------- one session (desktop + taskbar + Start menu) per log-on ----------
  let wm: WM;
  let tb: ReturnType<typeof createTaskbar>;
  let sm: ReturnType<typeof createStartMenu>;
  let desk: ReturnType<typeof createDesktop>;
  const ctx: Ctx = {
    D, S, root, bySlug,
    profile: saved ?? 'recruiter',
    open: (t) => open(t),
    wm: () => wm,
    setWallpaper: (id) => setWallpaper(id),
    desk: () => desk,
  };
  initMenubars(root, ctx);

  const syncAddress = () => {
    const w = wm.active;
    const path = (w && !w.minimized && w.opts.path) || (wm.list().some((x) => x.opts.path === location.pathname && !x.minimized) ? location.pathname : D.paths.home);
    if (path !== location.pathname) history.replaceState(null, '', path);
    document.title = w ? `${w.opts.title} · Windows XP` : `${D.person.name} · Windows XP`;
  };

  /** A painted wallpaper (wallpaper.ts) or one of the animated ones of « Médias » (a looping muted video). */
  function setWallpaper(id: string) {
    const wall = desk.el.querySelector('.xp-wall') as HTMLElement;
    wall.querySelector('video')?.remove();
    const vid = D.wallpapers.find((w) => w.id === id);
    if (vid) {
      wall.style.background = `#000 url(${vid.poster}) center / cover no-repeat`;
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !document.documentElement.classList.contains('calm')) {
        const v = document.createElement('video');
        v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true;
        v.setAttribute('aria-hidden', 'true');
        v.poster = vid.poster;
        v.src = innerWidth < 900 ? vid.videoSmall : vid.video;
        wall.appendChild(v);
        v.play().catch(() => {});
      }
    } else if (id === 'paint') {
      let img = '', mode = 'center';
      try { img = localStorage.getItem('mmc-xp-paint') || ''; mode = localStorage.getItem('mmc-xp-paint-mode') || 'center'; } catch {}
      wall.style.background = img ? (mode === 'tile' ? `#3a6ea5 url(${img}) 0 0 / auto repeat` : `#3a6ea5 url(${img}) center / auto no-repeat`) : WALLPAPERS.colline.css;
    } else wall.style.background = (WALLPAPERS[id] ?? WALLPAPERS.colline).css;
    try { localStorage.setItem('mmc-xp-wall', id); } catch {}
  }

  function session(profile: string, first: boolean) {
    ctx.profile = profile;
    try { sessionStorage.setItem('mmc-xp-session', profile); } catch {}
    desk = createDesktop(root, ctx, {
      onBackground: () => { wm?.blurAll(); sm?.close(); },
      onProperties: () => open('display'),
    });
    let wall = 'colline';
    try { wall = localStorage.getItem('mmc-xp-wall') || 'colline'; } catch {}
    setWallpaper(wall);
    tb = createTaskbar(root, ctx, () => wm, () => sm.toggle());
    wm = new WM(desk.layer, S, () => { tb.render(wm.list(), wm.active); syncAddress(); }, (id) => tb.rect(id));
    sm = createStartMenu(root, ctx, { onToggle: (on) => { tb.setStartOpen(on); root.classList.toggle('xp-start-open', on); }, startButton: tb.start });
    root.classList.add('xp-on');
    if (first) {
      root.classList.add('xp-arrive');
      setTimeout(() => root.classList.remove('xp-arrive'), 1600);
      xsnd.startup();
    }
    import('./apps/screensavers').then((m) => m.startIdle(ctx)).catch(() => {});
  }
  /** `keepPath`: restart and shut down keep the address, so the next system opens the same page (a project…). */
  function teardown(keepPath = false) {
    closeMenus();
    sm?.close();
    wm?.list().forEach((w) => { w.opts.onClose?.(); w.el.remove(); });
    root.querySelectorAll('.xp-desk, .xp-taskbar, .xs, .xm, .xsd, .xsd-dim, .xclip').forEach((e) => e.remove());
    root.classList.remove('xp-on', 'xp-gray');
    if (!keepPath) history.replaceState(null, '', D.paths.home);
    document.title = `${D.person.name} · Windows XP`;
  }

  // ---------- what every icon, menu item, command and link opens ----------
  async function open(target: string) {
    unlock();
    sm?.close();
    busyCursor(root);
    // too many programs at once and Explorer gives up, like the real one did (once per visitor)
    setTimeout(() => { if (wm.list().filter((w) => !w.opts.dialog && !w.minimized).length >= 8) import('./apps/extras').then((m) => m.crowdCrash(ctx)).catch(() => {}); }, 1500);
    const [kind, ...rest] = target.split(':');
    const arg = rest[0] ?? '';
    const tail = rest.join(':');
    switch (kind) {
      case 'project': {
        const p = bySlug(arg);
        if (!p) return;
        xsnd.open();
        rememberProject(p.slug);
        (await import('./apps/project')).openProject(wm, ctx, p);
        return;
      }
      case 'folder':
        xsnd.open();
        (await import('./apps/explorer')).openExplorer(wm, ctx, tail);
        return;
      case 'computer': xsnd.open(); (await import('./apps/explorer')).openExplorer(wm, ctx, 'computer'); return;
      case 'drive': (await import('./apps/explorer')).openDrive(wm, ctx, arg); return;
      case 'viewer': {
        const p = bySlug(arg);
        if (p?.gallery.length) (await import('./apps/viewer')).openViewer(wm, ctx, p, Number(rest[1]) || 0);
        return;
      }
      case 'readme': (await import('./apps/notepad')).openReadme(wm, ctx); return;
      case 'note': (await import('./apps/notepad')).openNote(wm, ctx, arg); return;
      case 'notepad': (await import('./apps/notepad')).openNotepad(wm, ctx); return;
      case 'about': (await import('./apps/notepad')).openAbout(wm, ctx); return;
      case 'sysprops': (await import('./apps/system')).openSysProps(wm, ctx); return;
      case 'control': (await import('./apps/settings')).openControl(wm, ctx); return;
      case 'display': (await import('./apps/settings')).openDisplay(wm, ctx); return;
      case 'mouse': (await import('./apps/settings')).openMouse(wm, ctx); return;
      case 'sounds': (await import('./apps/settings')).openSounds(wm, ctx); return;
      case 'datetime': (await import('./apps/settings')).openDateTime(wm, ctx); return;
      case 'taskbarprops': (await import('./apps/settings')).openTaskbarProps(wm, ctx); return;
      case 'folderopts': (await import('./apps/settings')).openFolderOpts(wm, ctx); return;
      case 'addremove': (await import('./apps/settings')).openAddRemove(wm, ctx); return;
      case 'users': (await import('./apps/settings')).openUsers(wm, ctx); return;
      case 'netconn': (await import('./apps/settings')).openNetConn(wm, ctx); return;
      case 'taskmgr': (await import('./apps/settings')).openTaskMgr(wm, ctx); return;
      case 'paint': (await import('./apps/paint')).openPaint(wm, ctx); return;
      case 'calc': (await import('./apps/calc')).openCalc(wm, ctx); return;
      case 'wordpad': (await import('./apps/wordpad')).openWordPad(wm, ctx); return;
      case 'outlook': (await import('./apps/outlook')).openOutlook(wm, ctx, () => refreshMail()); return;
      case 'nero': (await import('./apps/tools')).openNero(wm, ctx); return;
      case 'defrag': (await import('./apps/tools')).openDefrag(wm, ctx); return;
      case 'update': (await import('./apps/tools')).openUpdate(wm, ctx); return;
      case 'tour': (await import('./apps/tour')).openTour(wm, ctx); return;
      case 'pinball': (await import('./apps/pinball')).openPinball(wm, ctx); return;
      case 'leopard': (await import('./apps/leopard')).openLeopardSetup(wm, ctx); return;
      case 'sysrestore': (await import('./apps/leopard')).openSysRestore(wm, ctx); return;
      // emu:auto (« Clique-moi ») runs the console's ISO; emu:<slug> (« Lancer dans ePS5e ») runs that game's ISO
      case 'emu': (await import('./apps/emu')).openEmu(wm, ctx, arg === 'auto' ? { auto: true } : arg ? { auto: true, slug: arg } : {}); return;
      case 'p2p': (await import('./apps/p2p')).openP2p(wm, ctx); return;
      case 'explorercrash': (await import('./apps/extras')).explorerCrash(ctx); return;
      case 'run': (await import('./apps/control')).openRun(wm, ctx); return;
      case 'help': (await import('./apps/control')).openHelp(wm, ctx); (await import('./apps/extras')).maybeAssistant(ctx); return;
      case 'search': (await import('./apps/control')).openSearch(wm, ctx, tail); return;
      case 'cmd': (await import('./apps/cmd')).openCmd(wm, ctx); return;
      case 'wmp': (await import('./apps/media')).openWmp(wm, ctx, tail); return;
      case 'winamp': (await import('./apps/media')).openWinamp(wm, ctx); return;
      case 'ie': (await import('./apps/net')).openIe(wm, ctx, tail); return;
      case 'msn': (await import('./apps/net')).openMsn(wm, ctx); return;
      case 'minesweeper': (await import('./apps/minesweeper')).openMinesweeper(wm, ctx); return;
      case 'solitaire': (await import('./apps/solitaire')).openSolitaire(wm, ctx); return;
      case 'bin': (await import('./apps/extras')).openBin(wm, ctx); return;
      case 'bsod': (await import('./apps/extras')).bsod(ctx); return;
      case 'cv': window.open(D.person.cv, '_blank', 'noopener'); return;
      case 'cvAts': window.open(D.person.cvAts, '_blank', 'noopener'); return;
      case 'url': window.open(tail, '_blank', 'noopener'); return;
      case 'mailto': location.href = `mailto:${D.person.email}`; return;
      case 'desktop': wm.list().filter((w) => !w.opts.dialog).forEach((w) => wm.minimize(w)); return;
      case 'lang': location.href = D.paths.other; return;
      case 'logoff': return logoff();
      case 'shutdown': return shutdown();
      case 'switchos': return restartInto();
      default: msgbox(wm, S, { title: 'Windows', text: S.notFound(target), icon: 'error' });
    }
  }

  /** The page the visitor landed on opens as a window. */
  function route(path: string) {
    const L = D.paths;
    const m = /^\/(?:projets|projects)\/([^/]+)\/$/.exec(path);
    if (m && bySlug(m[1])) return open(`project:${m[1]}`);
    if (path === L.library) return open('folder:projects');
    if (path === L.media) return open('wmp');
    if (path === L.profile) return open('sysprops');
    if (path !== L.home && path !== '/' && path !== '/fr/') msgbox(wm, S, { title: 'Windows', text: S.notFound(path), icon: 'error' });
  }

  // ---------- log off, shut down, restart ----------
  async function logoff() {
    const r = await logoffDialog(root, S);
    if (!r) return;
    xsnd.shutdown();
    teardown();
    const scr = await sessionScreen(root, S.loggingOff, 1500);
    scr.remove();
    const prof = await logonScreen(root, D, S, () => shutdown(true));
    session(prof, true);
    afterLogon(prof);
  }
  async function restartInto() {
    xsnd.shutdown();
    teardown(true);
    const scr = await sessionScreen(root, S.loggingOff, 1000);
    (scr.querySelector('.xl-msg') as HTMLElement).textContent = S.shuttingDown;
    await wait(1400);
    scr.remove();
    const { runBootManager } = await import('../bootmgr');
    runBootManager('xp', { skipShutdown: true, onCancel: () => location.reload() });
  }
  async function shutdown(fromLogon = false) {
    const r = await shutdownDialog(root, S);
    if (!r) return;
    root.classList.remove('xp-gray');
    if (r === 'standby') {
      const z = document.createElement('div');
      z.className = 'xoff xoff-sleep';
      root.appendChild(z);
      await wait(400);
      await new Promise<void>((res) => { const w = () => { removeEventListener('keydown', w); z.removeEventListener('pointerdown', w); res(); }; addEventListener('keydown', w); z.addEventListener('pointerdown', w); });
      z.remove();
      return;
    }
    xsnd.shutdown();
    if (!fromLogon) teardown(true);
    root.querySelectorAll('.xl').forEach((e) => e.remove());
    const scr = await sessionScreen(root, fromLogon ? S.shuttingDown : S.loggingOff, fromLogon ? 1800 : 1200);
    if (!fromLogon) {
      (scr.querySelector('.xl-msg') as HTMLElement).textContent = S.shuttingDown;
      await wait(1700);
    }
    scr.remove();
    const { runBootManager } = await import('../bootmgr');
    if (r === 'off') await safeOffScreen(root, S);
    runBootManager('xp', { skipShutdown: true, onCancel: () => location.reload() });
  }

  /** The envelope in the notification area while Outlook Express has unread mail. */
  async function refreshMail() {
    const { unread } = await import('./apps/outlook');
    tb?.setMail(unread(ctx) > 0);
  }

  /** `landing`: the visitor came for a page (a project…): its window opens alone, without the recruiter's Lisez-moi on top. */
  function afterLogon(profile: string, landing = false) {
    setTimeout(() => { refreshMail(); }, 4000);
    if (profile === 'recruiter' && !landing) setTimeout(() => open('readme'), 900);
  }

  // Ctrl+Échap opens the Start menu, as on the real thing.
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && e.ctrlKey && e.shiftKey) { e.preventDefault(); open('taskmgr'); return; }
    if (e.key === 'Escape' && e.ctrlKey && sm) { e.preventDefault(); sm.toggle(); }
  });

  // ---------- go ----------
  if (fullBoot) {
    const prof = await logonScreen(root, D, S, () => shutdown(true));
    session(prof, true);
    const landing = startPath !== D.paths.home && startPath !== '/' && startPath !== '/fr/';
    afterLogon(prof, landing);
    if (landing) route(startPath);
  } else {
    session(saved!, false);
    route(startPath);
    refreshMail();
  }
  // a door of another system asked for a program (Time Machine › 1995 → ePS5e), once
  try {
    const o = sessionStorage.getItem('mmc-xp-open');
    if (o) { sessionStorage.removeItem('mmc-xp-open'); setTimeout(() => open(o), 600); }
  } catch {}
}
