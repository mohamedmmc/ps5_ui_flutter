// The Windows family, édition MMC (fan-made tribute): XP, Vista, 7 and 11, mounted by src/scripts/os.ts when one
// of them is the chosen system. One engine (windows, programs, projects) and a design layer per version (win.ts,
// theme.ts, themes/*). Boot screen → welcome screen (the visitor profiles) → desktop. Within a browser session a
// reload resumes the desktop directly. The browser address follows the window in front, so /projets/<slug>/ reopens
// that project. Loaded by hand (not `import './xp.css'`), so Astro does not hoist it into every console page.
import xpCss from './xp.css?url';
import { unlock } from '../../scripts/sound';
import { homeOf, isFun, pageLang, sessionKey, stat, type SystemId } from '../registry';
import { logoffDialog, msgbox, shutdownDialog } from './dialogs';
import { createDesktop } from './desktop';
import { overrideIcons } from './icons';
import { closeMenus } from './menu';
import { bootScreen, logonScreen, safeOffScreen, sessionScreen, sessionText, wait } from './screens';
import { createStartMenu, rememberProject } from './start';
import { STR } from './strings';
import { createTaskbar } from './taskbar';
import { busyCursor, initCursors } from './cursors';
import { applyLook } from './looks';
import { applyRoot, getSet, onSet, setSet } from './settings';
import { initMenubars } from './menubars';
import { initTips } from './tips';
import { overrideSounds, xsnd } from './sounds';
import { loadTheme } from './theme';
import type { Ctx, XData } from './types';
import { defaultWall, useWallpapers, wallpaperCss } from './wallpaper';
import { ED, FB_URL, V, WALL_KEY, WIN, winStrings } from './win';
import type { Edition, LookPage } from './edition';
import { applyReal, loadReal, lockWall, preloadSounds } from './real';
import { WM } from './wm';

/** Where each version changes its look (edition.ts › appearance.panel); each module answers `openLook`. */
const LOOK_PANEL: Record<Edition['appearance']['panel'], () => Promise<{ openLook: (wm: WM, ctx: Ctx, page: LookPage) => unknown }>> = {
  display: () => import('./apps/settings'),
  personalize: () => import('./apps/personalize'),
  settings: () => import('./apps/settings11'),
};

function loadCss(href: string) {
  return new Promise<void>((resolve) => {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = href;
    l.onload = l.onerror = () => resolve();
    document.head.appendChild(l);
  });
}

/** The visitor's click at the log-on screen opens the full screen (a computer, never a phone or a tablet). Esc leaves. */
function fullScreen() {
  const d = document.documentElement;
  if (document.fullscreenElement || !d.requestFullscreen || !document.fullscreenEnabled) return;
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches || innerWidth < 900) return;
  d.requestFullscreen({ navigationUI: 'hide' }).then(() => {
    // the Windows key and Alt+Tab reach the page instead of the computer's own system (Escape still leaves)
    (navigator as Navigator & { keyboard?: { lock?: (k: string[]) => Promise<void> } }).keyboard?.lock?.(['MetaLeft', 'MetaRight', 'Tab']).catch(() => {});
  }).catch(() => {});
}

export async function mountXp() {
  const [T, R] = await Promise.all([loadTheme(), loadReal(WIN)]);
  await Promise.all([loadCss(xpCss), ...(T?.css ?? []).map(loadCss)]);
  if (T) { overrideIcons(T.icons); overrideSounds(T.sounds); useWallpapers(T.walls, T.wall); }
  // the real wallpapers, icons and sounds of the version, over the drawn ones
  if (R) { applyReal(R, WIN); preloadSounds(); }
  const lang = pageLang();
  const S = { ...STR[lang], ...winStrings(lang) } as typeof STR['fr'];
  const root = document.createElement('div');
  root.id = 'xp';
  root.lang = lang;
  root.dataset.win = WIN;
  root.classList.add(`w-${WIN}`);
  if (V.aero) root.classList.add('w-aero');
  if (V.modern) root.classList.add('w-modern');
  // the saved wallpaper, for 11's lock and sign-in screens (before the desktop paints it)
  { let w: string | null = null; try { w = localStorage.getItem(WALL_KEY); } catch {} root.style.setProperty('--w-wall', wallpaperCss(w)); }
  if (lockWall()) root.style.setProperty('--w-lock', `#0a2e72 url("${lockWall()}") center / cover no-repeat`);
  document.body.appendChild(root);
  applyRoot(root);
  applyLook(root);
  onSet((_, ch) => { applyRoot(root); if ('theme' in ch || 'looks' in ch) applyLook(root); });
  // « Qualité couleur : moyenne (16 bits) »: colours squeezed to a few levels per channel
  root.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="xp16" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="discrete" tableValues="0 .2 .4 .6 .8 1"/><feFuncG type="discrete" tableValues="0 .14 .28 .42 .57 .71 .85 1"/><feFuncB type="discrete" tableValues="0 .2 .4 .6 .8 1"/></feComponentTransfer></filter></svg>');
  initCursors(root);
  initTips(root);
  const startPath = location.pathname;
  if (location.search.includes('os=')) history.replaceState(null, '', location.pathname + location.hash);

  const dataP: Promise<XData> = fetch(`/os/${lang}.json`).then((r) => {
    if (!r.ok) throw new Error(`XP data ${r.status}`);
    return r.json();
  }).then((d: XData) => {
    // The same data serves every system: « home » is the page of the one that runs here.
    d.paths.home = homeOf(WIN, lang);
    d.paths.other = homeOf(WIN, lang === 'fr' ? 'en' : 'fr');
    return d;
  });

  let fullBoot = true;
  let saved: string | null = null;
  const SESSION = sessionKey(WIN);
  try {
    saved = sessionStorage.getItem(SESSION);
    fullBoot = sessionStorage.getItem('mmc-os-boot') === WIN || !saved;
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
    document.title = w ? `${w.opts.title} · ${V.name}` : `${D.person.name} · ${V.name}`;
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
      wall.style.background = img ? (mode === 'tile' ? `#3a6ea5 url(${img}) 0 0 / auto repeat` : `#3a6ea5 url(${img}) center / auto no-repeat`) : wallpaperCss(null);
    } else wall.style.background = wallpaperCss(id);
    try { localStorage.setItem(WALL_KEY, id); } catch {}
    // 11's lock and sign-in screens show the desktop's picture
    root.style.setProperty('--w-wall', vid ? `#000 url(${vid.poster}) center / cover no-repeat` : wall.style.background);
  }

  function session(profile: string, first: boolean) {
    ctx.profile = profile;
    try { sessionStorage.setItem(SESSION, profile); } catch {}
    desk = createDesktop(root, ctx, {
      onBackground: () => { wm?.blurAll(); sm?.close(); },
      onProperties: () => open('display'),
    });
    let wall = defaultWall();
    try { wall = localStorage.getItem(WALL_KEY) || defaultWall(); } catch {}
    setWallpaper(wall);
    tb = createTaskbar(root, ctx, () => wm, () => sm.toggle());
    wm = new WM(desk.layer, S, () => { tb.render(wm.list(), wm.active); syncAddress(); }, (id) => tb.rect(id));
    sm = createStartMenu(root, ctx, { onToggle: (on) => { tb.setStartOpen(on); root.classList.toggle('xp-start-open', on); }, startButton: tb.start });
    root.classList.add('xp-on');
    if (V.vista && getSet().sidebar !== false) import('./apps/gadgets').then((m) => m.openSidebar(ctx)).catch(() => {});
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
    root.querySelectorAll('.xp-desk, .xp-taskbar, .xs, .xm, .xsd, .xsd-dim, .xclip, .wsb, .wtb-pop, .wsw').forEach((e) => e.remove());
    root.classList.remove('xp-on', 'xp-gray');
    if (!keepPath) history.replaceState(null, '', D.paths.home);
    document.title = `${D.person.name} · ${V.name}`;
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
    stat('open', kind, kind === 'url' ? tail : arg);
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
      // the look: each version's own panel (XP's Display Properties, Vista's and 7's Personalization, 11's Settings)
      case 'display': case 'personalize': case 'wallpaper': case 'saver': case 'wincolor': case 'resolution':
        (await LOOK_PANEL[ED.appearance.panel]()).openLook(wm, ctx, kind === 'personalize' ? 'display' : kind as LookPage); return;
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
      // the upgrade door: Windows Update (XP, 11) or Windows Anytime Upgrade (Vista, 7), towards the next version
      case 'update': (await import('./apps/upgrade')).openUpgrade(wm, ctx, 'update'); return;
      case 'anytime': (await import('./apps/upgrade')).openUpgrade(wm, ctx, 'anytime'); return;
      case 'upgrade': (await import('./apps/upgrade')).openUpgrade(wm, ctx, 'update'); return;
      case 'hackintosh': (await import('./apps/hackintosh')).hackintosh(ctx); return;
      // Boot Camp: restart into macOS (the tray icon, the desktop icon, the Control Panel)
      case 'bootcamp': (await import('./apps/bootcamp')).askBootCamp(ctx); return;
      case 'bootcampcp': (await import('./apps/bootcamp')).openBootCampPanel(wm, ctx); return;
      case 'settings': if (V.eleven) (await import('./apps/settings11')).openSettings(wm, ctx, tail); else open('control'); return;
      case 'gadgets': if (V.vista) (await import('./apps/gadgets')).openSidebar(ctx, true); else msgbox(wm, S, { title: 'Windows', text: S.notFound(target), icon: 'error' }); return;
      case 'gadgetsinfo': (await import('./apps/gadgets')).gadgetsGallery(ctx); return;
      case 'flip': (await import('./apps/switcher')).flip3d(ctx); return;
      case 'taskview': (await import('./apps/switcher')).taskView(ctx); return;
      case 'tour': (await import('./apps/tour')).openTour(wm, ctx); return;
      case 'pinball': (await import('./apps/pinball')).openPinball(wm, ctx); return;
      case 'sysrestore': (await import('./apps/bootcamp')).openSysRestore(wm, ctx); return;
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
      // MSN (XP, Vista); from 7 on, Facebook in the browser, whose chat opens the same conversations
      case 'msn': if (V.fb) (await import('./apps/net')).openIe(wm, ctx, FB_URL); else (await import('./apps/net')).openMsn(wm, ctx); return;
      case 'chat': (await import('./apps/net')).openMsn(wm, ctx, (arg || 'me') as 'me' | 'oiia' | 'landy'); return;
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
      case 'logoff': return logoff(arg);
      case 'shutdown': return shutdown(false, arg);
      case 'lock': return lock();
      case 'switchos': return restartInto();
      case 'restartto': return restartTo(arg as SystemId);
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
    if (!isFun(path)) msgbox(wm, S, { title: 'Windows', text: S.notFound(path), icon: 'error' });
  }

  // ---------- log off, shut down, restart, lock ----------
  // XP asks in its big grey dialogs; Vista, 7 and 11 already know (the arrow of the Start menu's power button).
  const turnOff = () => shutdown(true, V.modern ? 'off' : '');
  const logon = (onPick?: () => void) => logonScreen(root, D, S, turnOff, onPick ?? fullScreen);
  async function logoff(choice = '') {
    const r = choice || (V.modern ? 'logoff' : await logoffDialog(root, S));
    if (!r) return;
    xsnd.logoff();
    teardown();
    const scr = await sessionScreen(root, S.loggingOff, 1500, S);
    scr.remove();
    if (T?.lock) await T.lock(root, D, S);
    const prof = await logon();
    session(prof, true);
    afterLogon(prof);
  }
  /** Win+L, « Verrouiller »: the welcome screen over the session; the same visitor finds it as it was. */
  async function lock() {
    sm?.close();
    closeMenus();
    if (T?.lock) await T.lock(root, D, S);
    const prof = await logon();
    if (prof === ctx.profile) return;
    teardown();
    session(prof, true);
    afterLogon(prof);
  }
  async function restartInto() {
    xsnd.shutdown();
    teardown(true);
    const scr = await sessionScreen(root, S.loggingOff, 1000, S);
    sessionText(scr, S.shuttingDown);
    await wait(1400);
    scr.remove();
    const { runBootManager } = await import('../bootmgr');
    runBootManager(WIN, { skipShutdown: true, onCancel: () => location.reload() });
  }
  /** Boot Camp and the upgrade door: this version's « Redémarrage… », then the other system boots, on the same page. */
  async function restartTo(id: SystemId) {
    if (!id) return;
    xsnd.shutdown();
    teardown(true);
    const scr = await sessionScreen(root, S.loggingOff, 1000, S);
    sessionText(scr, V.modern ? (lang === 'fr' ? 'Redémarrage…' : 'Restarting…') : S.shuttingDown);
    await wait(1500);
    const { bootInto } = await import('../registry');
    bootInto(id);
  }
  async function shutdown(fromLogon = false, choice = '') {
    const r = choice || (V.modern ? 'off' : await shutdownDialog(root, S));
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
    const scr = await sessionScreen(root, fromLogon ? S.shuttingDown : S.loggingOff, fromLogon ? 1800 : 1200, S);
    if (!fromLogon) {
      sessionText(scr, S.shuttingDown);
      await wait(1700);
    }
    scr.remove();
    const { runBootManager } = await import('../bootmgr');
    if (r === 'off') await safeOffScreen(root, S);
    runBootManager(WIN, { skipShutdown: true, onCancel: () => location.reload() });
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

  // ---------- keyboard: Start, Alt+Tab, Flip 3D, Snap, the Windows key's shortcuts ----------
  initKeys(ctx, { start: () => sm?.toggle(), startOpen: () => !!sm?.isOpen(), open, lock });

  // ---------- go ----------
  if (fullBoot) {
    if (T?.lock) await T.lock(root, D, S);
    const prof = await logon();
    session(prof, true);
    const landing = !isFun(startPath);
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

/**
 * The keys of a Windows PC. Ctrl+Échap (and the Windows key, alone) open Start; Alt+Tab switches windows (Vista and
 * later with thumbnails); Win+Tab: Flip 3D (Vista, 7), Task View (11); Win+D the desktop, Win+E Explorer, Win+R Run,
 * Win+L lock, Win+arrows snap (7, 11). A browser keeps some of them for itself unless the page is in full screen.
 */
function initKeys(ctx: Ctx, k: { start: () => void; startOpen: () => boolean; open: (t: string) => void; lock: () => void }) {
  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  let metaAlone = false;
  const switcher = () => import('./apps/switcher');
  addEventListener('keydown', (e) => {
    if (document.getElementById('bootmgr') || !ctx.root.classList.contains('xp-on')) return;
    if (e.key === 'Escape' && e.ctrlKey && e.shiftKey) { e.preventDefault(); k.open('taskmgr'); return; }
    if (e.key === 'Escape' && e.ctrlKey) { e.preventDefault(); k.start(); return; }
    if (e.key === 'Meta' || e.key === 'OS') { metaAlone = !e.repeat; return; }
    metaAlone = false;
    if (e.key === 'Tab' && e.altKey && !e.metaKey) { e.preventDefault(); switcher().then((m) => m.altTab(ctx, e.shiftKey)); return; }
    if (!e.metaKey) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key === 'Tab') { e.preventDefault(); if (V.eleven) switcher().then((m) => m.taskView(ctx)); else if (V.aero) switcher().then((m) => m.flip3d(ctx, e.shiftKey)); else switcher().then((m) => m.altTab(ctx, e.shiftKey)); return; }
    // on a Mac, Cmd+D, Cmd+E, Cmd+R and Cmd+L belong to the browser: only in full screen do they play Windows
    if (mac && !document.fullscreenElement) return;
    if (key === 'd') { e.preventDefault(); k.open('desktop'); }
    else if (key === 'e') { e.preventDefault(); k.open('computer'); }
    else if (key === 'r') { e.preventDefault(); k.open('run'); }
    else if (key === 'l') { e.preventDefault(); k.lock(); }
    else if (key.startsWith('Arrow') && V.snap) { e.preventDefault(); const w = ctx.wm().active; if (w) ctx.wm().snapKey(w, key); }
  });
  addEventListener('keyup', (e) => {
    if ((e.key === 'Meta' || e.key === 'OS') && metaAlone) {
      metaAlone = false;
      // the Windows key alone opens Start; on a Mac only in full screen (Cmd alone is part of the Mac's own gestures)
      if ((!mac || document.fullscreenElement) && ctx.root.classList.contains('xp-on') && !document.getElementById('bootmgr')) k.start();
    }
  });
  addEventListener('blur', () => { metaAlone = false; });
}
