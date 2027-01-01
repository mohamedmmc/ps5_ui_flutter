// macOS Big Sur, édition MMC (fan-made tribute, 2021): mounted by src/scripts/os.ts when the Mac is the chosen system.
// A black screen, the apple and its progress bar, the chime; the login window over the blurred coast (a click or
// Return opens the session, and the full screen on a computer); then the desktop: the coast at dusk, the translucent
// menu bar (dated in 2021), the floating Dock, the icons on the right, Parallels Desktop and PS Remote Play among them. Within a
// browser session a reload resumes the desktop directly; the browser address follows the window in front, as under XP.
// Loaded by hand (not `import './mac.css'`), so Astro does not hoist it into every console page.
import macCss from './mac.css?url';
import { isMuted, noise, setVolume, tone, unlock } from '../../scripts/sound';
import { macSnd, preloadChime } from './sounds';
import { bootInto, homeOf, pageLang, stat, yearOf, SYSTEMS, type SystemId } from '../registry';
import { openCompose, openContacts, openFinder, openMail, openPreview, openProject, quickLook } from './apps';
import { openPhotos, openTv } from './media';
import { accentOf, openAbout, openParallels, openPrefs, openRemotePlay } from './prefs';
import { openTerminal } from './terminal';
import { appleSvg, micon } from './icons';
import { BIGSUR } from './wall';
import { MSTR, type MStrings } from './strings';
import { calm, coarse, esc, gly, phone, wheelSign, type MCtx, type MenuItem } from './types';
import { MWM, type MWin } from './wm';
import type { XData } from '../xp/types';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const YEAR = yearOf('mac');
/** The Mac lives in its year (2021): the real day and time, that year. */
const macDate = (d = new Date()) => { const x = new Date(d); x.setFullYear(YEAR); return x; };
const pref = (k: string) => { try { return localStorage.getItem(`mmc-mac-${k}`); } catch { return null; } };
/** A computer with a mouse and a wide screen: the full screen is offered there, never on a phone or a tablet. */
const bigScreen = () => !coarse() && innerWidth >= 900 && !!document.documentElement.requestFullscreen;

function loadCss() {
  return new Promise<void>((resolve) => {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = macCss;
    l.onload = l.onerror = () => resolve();
    document.head.appendChild(l);
  });
}

/** The startup chime of Big Sur's Macs, the real one (sounds.ts); a synthesised F-sharp major chord where it cannot play. */
function chime() {
  if (isMuted() || pref('chime') === '0') return;
  macSnd.chime(() => [185, 277.2, 370, 466.2, 554.4, 740].forEach((f, i) => {
    tone(f, 3.2, { type: 'sine', vol: 0.06 - i * 0.007, attack: 0.025 });
    tone(f * 1.003, 2.6, { type: 'triangle', vol: 0.012, attack: 0.03 });
  }));
}

/** The appearance and the accent colour, set on #mac before anything is painted. */
function applyLook(root: HTMLElement) {
  const ap = pref('appearance') || 'light';
  const dark = ap === 'dark' || (ap === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  root.classList.toggle('dark', dark);
  const ac = pref('accent');
  root.style.setProperty('--accent', accentOf(ac));
  root.classList.toggle('multi', !ac || ac === 'multi');
}

export async function mountMac() {
  await loadCss();
  const lang = pageLang();
  const S = MSTR[lang];
  const root = document.createElement('div');
  root.id = 'mac';
  root.lang = lang;
  applyLook(root);
  document.body.appendChild(root);
  const startPath = location.pathname;
  if (location.search.includes('os=')) history.replaceState(null, '', location.pathname + location.hash);
  unlock();
  setVolume(Number(pref('vol') ?? 100) / 100);
  if (!isMuted() && pref('chime') !== '0') preloadChime();

  const dataP: Promise<XData> = fetch(`/os/${lang}.json`).then((r) => {
    if (!r.ok) throw new Error(`Mac data ${r.status}`);
    return r.json();
  }).then((d: XData) => {
    // The same data serves every system: « home » is the page of the one that runs here.
    d.paths.home = homeOf('mac', lang);
    d.paths.other = homeOf('mac', lang === 'fr' ? 'en' : 'fr');
    return d;
  });
  // a full start the first time in this tab (or when asked), the login alone after a change of language
  let full = true, relogin = false;
  try {
    full = sessionStorage.getItem('mmc-os-boot') === 'mac' || !sessionStorage.getItem('mmc-mac-session');
    relogin = sessionStorage.getItem('mmc-mac-relogin') === '1';
    sessionStorage.removeItem('mmc-os-boot');
    sessionStorage.removeItem('mmc-mac-relogin');
  } catch {}
  if (full && !relogin) await bootScreen(root, dataP, S);
  const D = await dataP;
  const desk = desktop(root, D, S);
  if (full || relogin) await desk.login(true);
  try { sessionStorage.setItem('mmc-mac-session', '1'); } catch {}
  desk.route(startPath, full || relogin);
}

// ------------------------------------------------------------------ the boot: black, the apple, the progress bar
async function bootScreen(root: HTMLElement, data: Promise<unknown>, S: MStrings) {
  const el = document.createElement('div');
  el.className = 'mb-boot';
  el.setAttribute('role', 'progressbar');
  el.setAttribute('aria-label', S.loading);
  el.innerHTML = `<span class="mb-apple">${appleSvg('#fff')}</span><span class="mb-bar"><i></i></span>`;
  root.appendChild(el);
  const bar = el.querySelector('.mb-bar i') as HTMLElement;
  chime();
  const T = calm() ? 400 : 2600;
  const fill = bar.animate([{ width: '0%' }, { width: '18%', offset: 0.2 }, { width: '62%', offset: 0.7 }, { width: '86%' }], { duration: T, easing: 'cubic-bezier(0.3, 0.1, 0.4, 1)', fill: 'forwards' });
  await Promise.all([wait(T), data.catch(() => {})]);
  fill.cancel();
  bar.style.width = '100%';
  await wait(calm() ? 50 : 260);
  if (!calm()) await el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }).finished.catch(() => {});
  el.remove();
}

// ------------------------------------------------------------------ the desktop
function desktop(root: HTMLElement, D: XData, S: MStrings) {
  const bySlug = (slug: string) => D.projects.find((p) => p.slug === slug);
  const first = D.person.name.split(' ')[0];
  const fr = D.lang === 'fr';
  root.innerHTML = `
    <div class="m-wall"></div>
    <div class="m-desk"><div class="m-band" hidden></div></div>
    <div class="m-layer"></div>
    <header class="m-bar">
      <button type="button" class="m-mi m-apple" data-m="apple" aria-label="Apple" aria-haspopup="menu">${appleSvg()}</button>
      <button type="button" class="m-mi m-app" data-m="app" aria-haspopup="menu"><b></b></button>
      ${S.menus.map((m, i) => `<button type="button" class="m-mi m-more" data-m="${i}" aria-haspopup="menu">${esc(m)}</button>`).join('')}
      <span class="m-right">
        <button type="button" class="m-mi m-x m-mc" data-m="mc" aria-haspopup="menu" aria-label="MouseCraft"><svg viewBox="0 0 14 20" aria-hidden="true"><rect x="1.2" y="1.2" width="11.6" height="17.6" rx="5.8" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M7 1.5v6.5M1.5 8h11" stroke="currentColor" stroke-width="1.2"/><rect class="wh" x="6.1" y="3" width="1.8" height="3.2" rx=".9" fill="currentColor"/></svg></button>
        <button type="button" class="m-mi m-x m-tmb" data-m="tm" aria-haspopup="menu" aria-label="${esc(S.timeMachine)}"><svg viewBox="0 0 18 16" aria-hidden="true"><path d="M3.6 8.6A5.6 5.6 0 1 0 5.2 4.2M3 3.2v2.8h2.8M9 4.8V8l2.2 1.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <span class="m-mi m-x m-batt" aria-hidden="true"><svg viewBox="0 0 26 13"><rect x=".7" y=".7" width="21.6" height="11.6" rx="3.2" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-width="1.2"/><rect x="2.4" y="2.4" width="16" height="8.2" rx="1.8" fill="currentColor"/><path d="M23.6 4.4v4.2c.9-.3 1.4-1.1 1.4-2.1s-.5-1.8-1.4-2.1Z" fill="currentColor" fill-opacity=".5"/></svg></span>
        <button type="button" class="m-mi m-x m-wifi" data-cc="1" aria-label="${esc(S.wifi)}"><svg viewBox="0 0 18 14" aria-hidden="true"><path d="M9 12.6 6.6 10a3.4 3.4 0 0 1 4.8 0ZM3.9 7.4a7.4 7.4 0 0 1 10.2 0l-1.3 1.3a5.6 5.6 0 0 0-7.6 0ZM1.2 4.6a11.2 11.2 0 0 1 15.6 0l-1.3 1.3a9.4 9.4 0 0 0-13 0Z" fill="currentColor"/></svg></button>
        <button type="button" class="m-mi m-x m-spot" aria-label="${esc(S.spotlight)}" aria-keyshortcuts="Meta+Space Control+Space"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="6.6" cy="6.6" r="4.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M10 10l4.4 4.4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg></button>
        <button type="button" class="m-mi m-x m-ccb" data-cc="1" aria-label="${esc(S.controlCenter)}"><svg viewBox="0 0 18 16" aria-hidden="true"><rect x="1" y="2" width="16" height="5" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="13.5" cy="4.5" r="1.6" fill="currentColor"/><rect x="1" y="9" width="16" height="5" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="4.5" cy="11.5" r="1.6" fill="currentColor"/></svg></button>
        <span class="m-mi m-x m-dndi" aria-hidden="true" hidden>${gly('moon')}</span>
        <button type="button" class="m-mi m-clock" aria-label="${esc(S.notifCenter)}"></button>
      </span>
    </header>
    <nav class="m-dock" aria-label="Dock"><div class="m-icons"></div></nav>
    <div class="m-dim" aria-hidden="true"></div>`;
  const wall = root.querySelector('.m-wall') as HTMLElement;
  const layer = root.querySelector('.m-layer') as HTMLElement;
  const dock = root.querySelector('.m-icons') as HTMLElement;
  const dockEl = root.querySelector('.m-dock') as HTMLElement;
  const deskEl = root.querySelector('.m-desk') as HTMLElement;
  const appName = root.querySelector('.m-app b') as HTMLElement;
  const clock = root.querySelector('.m-clock') as HTMLElement;
  const dim = root.querySelector('.m-dim') as HTMLElement;

  // ---------- the wallpaper: Big Sur (dynamic: dusk in light, night in dark), or one of Mohamed's animated ones ----------
  let wallId = 'bigsur';
  function paintWall() {
    if (wallId === 'bigsur' || wallId === 'bigsur-night') {
      wall.replaceChildren();
      const night = wallId === 'bigsur-night' || root.classList.contains('dark');
      wall.style.backgroundImage = `url("${night ? BIGSUR.night : BIGSUR.day}")`;
      root.style.setProperty('--wall', `url("${night ? BIGSUR.night : BIGSUR.day}")`);
    }
  }
  function setWall(id: string) {
    wall.replaceChildren();
    wall.style.backgroundImage = '';
    const vid = D.wallpapers.find((w) => w.id === id);
    if (!vid) { wallId = id === 'bigsur-night' ? id : 'bigsur'; paintWall(); }
    else {
      wallId = id;
      wall.style.backgroundImage = `url("${vid.poster}")`;
      root.style.setProperty('--wall', `url("${vid.poster}")`);
      if (!calm()) {
        const v = document.createElement('video');
        v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true;
        v.setAttribute('aria-hidden', 'true');
        v.poster = vid.poster;
        v.src = innerWidth < 900 ? vid.videoSmall : vid.video;
        wall.appendChild(v);
        v.play().catch(() => {});
      }
    }
    try { localStorage.setItem('mmc-mac-wall', wallId); } catch {}
  }
  setWall(pref('wall') || 'bigsur');

  // ---------- the clock, in 2021 ----------
  const fmtT = new Intl.DateTimeFormat(D.lang, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const fmtS = new Intl.DateTimeFormat(D.lang, { hour: '2-digit', minute: '2-digit' });
  const fmtD = new Intl.DateTimeFormat(D.lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const tick = () => { const n = macDate(); clock.textContent = (phone() ? fmtS : fmtT).format(n).replace(/,/g, ''); clock.title = fmtD.format(n); };
  tick();
  setInterval(tick, 10000);
  const mcBtn = root.querySelector('.m-mc') as HTMLElement;
  const paintMc = () => { const inv = wheelSign() < 0; mcBtn.classList.toggle('inv', inv); mcBtn.title = S.mcState(inv); };
  paintMc();

  // ---------- the Mac's settings: appearance, accent, Dock, brightness ----------
  function applyPrefs() {
    applyLook(root);
    paintWall();
    const size = Math.max(36, Math.min(72, Number(pref('dock-size') || 54)));
    root.style.setProperty('--dock', `${phone() ? Math.min(size, 44) : size}px`);
    root.classList.toggle('dock-hide', pref('dock-hide') === '1');
    root.classList.toggle('no-dots', pref('dock-dots') === '0');
    const b = Number(pref('bright') ?? 100);
    dim.style.opacity = String((100 - Math.max(30, Math.min(100, b))) / 100 * 0.8);
    (root.querySelector('.m-dndi') as HTMLElement).hidden = pref('dnd') !== '1';
    root.querySelector('.m-wifi')!.classList.toggle('off', pref('wifi') === '0');
    paintMc();
    measureRest();
  }
  const setPref = (k: string, v: string) => {
    try { localStorage.setItem(`mmc-mac-${k}`, v); } catch {}
    if (k === 'vol') setVolume(Number(v) / 100);
    applyPrefs();
  };
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => applyPrefs());

  // ---------- windows ----------
  const wm: MWM = new MWM(layer, () => { renderDock(); sync(); }, (id): DOMRect | null => {
    const t = dock.querySelector<HTMLElement>(`[data-min="${CSS.escape(id)}"]`) ?? dock.querySelector<HTMLElement>(`[data-app="${CSS.escape(wm.get(id)?.opts.appId ?? '')}"]`);
    return t?.getBoundingClientRect() ?? null;
  }, { close: S.closeBtn, min: S.minimize, zoom: S.zoom });

  const recentKey = 'mmc-recent';
  const remember = (slug: string) => {
    try {
      const r = (JSON.parse(localStorage.getItem(recentKey) || '[]') as unknown[]).filter((x): x is string => typeof x === 'string');
      localStorage.setItem(recentKey, JSON.stringify([slug, ...r.filter((s) => s !== slug)].slice(0, 8)));
    } catch {}
  };
  const recent = () => { try { return (JSON.parse(localStorage.getItem(recentKey) || '[]') as unknown[]).filter((x): x is string => typeof x === 'string' && !!bySlug(x)); } catch { return []; } };

  const ctx: MCtx = {
    D, S, root, wm, bySlug, year: YEAR, now: () => macDate(),
    open: (t) => open(t),
    setWall, wall: () => wallId,
    travel: (to, o) => travel(to, o),
    remember, recent,
    menu: (items, x, y) => { closeMenus(); closeStack(); buildMenu(items, x, y, null); },
    pref, setPref,
  };

  /** Everything that can be opened, by name: the Dock, the desktop, the menus, Spotlight and Launchpad all go through here. */
  function open(target: string) {
    const [kind, ...rest] = target.split(':');
    const arg = rest.join(':');
    stat('open', kind, arg);
    const known = new Set(wm.list().map((w) => w.id));
    let w: MWin | null | undefined = null;
    closeStack();
    if (kind === 'finder') w = openFinder(ctx, arg || 'projects');
    else if (kind === 'newfinder') w = openFinder(ctx, arg || 'projects', true);
    else if (kind === 'project') { const p = bySlug(arg); if (p) w = openProject(ctx, p); }
    else if (kind === 'ql') { const p = bySlug(arg); if (p) quickLook(ctx, { p }); else if (arg === 'cv' || arg === 'cvAts') quickLook(ctx, { cv: arg === 'cvAts' ? 'ats' : 'cv' }); return; }
    else if (kind === 'preview') w = openPreview(ctx, arg || 'cv');
    else if (kind === 'shots') w = openPreview(ctx, arg);
    else if (kind === 'mail') w = openMail(ctx);
    else if (kind === 'compose') w = openCompose(ctx);
    else if (kind === 'prefs') w = openPrefs(ctx, arg);
    else if (kind === 'about') w = openAbout(ctx);
    else if (kind === 'profile') w = openContacts(ctx);
    else if (kind === 'photos') w = openPhotos(ctx, arg || 'walls');
    else if (kind === 'tv') w = openTv(ctx, arg || 'now');
    else if (kind === 'parallels' || kind === 'bootcamp') w = openParallels(ctx, arg);
    else if (kind === 'terminal') w = openTerminal(ctx);
    else if (kind === 'remoteplay') w = openRemotePlay(ctx);
    else if (kind === 'url') { window.open(arg, '_blank', 'noopener'); return; }
    else if (['timemachine', 'spotlight', 'launchpad', 'missioncontrol', 'notif', 'cc'].includes(kind)) { closeMenus(); door(kind); return; }
    if (w && !known.has(w.id)) bounce(w.opts.appId);
  }

  // ---------- the address and the title follow the window in front ----------
  function sync() {
    const w = wm.active;
    appName.textContent = w ? w.opts.app : S.finder;
    const path = (w && !w.minimized && w.opts.path) || D.paths.home;
    if (path !== location.pathname) history.replaceState(null, '', path);
    document.title = w && w.opts.title ? `${w.opts.title} · macOS Big Sur` : `${D.person.name} · macOS Big Sur`;
  }

  // ---------- the doors drawn in extras.ts, loaded the first time one opens ----------
  async function door(kind: string) {
    const x = await import('./extras');
    if (kind === 'timemachine') x.timeMachine(ctx);
    else if (kind === 'spotlight') x.spotlight(ctx, root.querySelector('.m-spot') as HTMLElement);
    else if (kind === 'launchpad') x.launchpad(ctx);
    else if (kind === 'missioncontrol') x.missionControl(ctx);
    else if (kind === 'notif') x.notificationCenter(ctx, clock);
    else x.controlCenter(ctx, root.querySelector('.m-ccb') as HTMLElement);
  }
  root.querySelector('.m-spot')!.addEventListener('click', () => { closeMenus(); open('spotlight'); });
  root.querySelectorAll('[data-cc]').forEach((b) => b.addEventListener('click', () => { closeMenus(); open('cc'); }));
  clock.addEventListener('click', () => { closeMenus(); open('notif'); });

  // ---------- the Dock ----------
  type DockApp = { app: string; icon: string; label: string; t: string; small?: boolean };
  const DOCK: DockApp[] = [
    { app: 'finder', icon: 'finder', label: S.finder, t: 'finder:projects' },
    { app: 'launchpad', icon: 'launchpad', label: S.launchpad, t: 'launchpad' },
    { app: 'mail', icon: 'mail', label: S.mail, t: 'mail' },
    { app: 'photos', icon: 'photos', label: S.photos, t: 'photos' },
    { app: 'contacts', icon: 'contacts', label: S.contacts, t: 'profile', small: true },
    { app: 'tv', icon: 'tv', label: S.tv, t: 'tv' },
    { app: 'preview', icon: 'preview', label: S.preview, t: 'preview:cv', small: true },
    { app: 'timemachine', icon: 'timemachine', label: S.timeMachine, t: 'timemachine', small: true },
    { app: 'prefs', icon: 'prefs', label: S.prefs, t: 'prefs' },
    { app: 'terminal', icon: 'terminal', label: S.terminal, t: 'terminal', small: true },
  ];
  const appInfo = (id: string): { label: string; icon: string; t: string } | null => {
    const d = DOCK.find((x) => x.app === id);
    if (d) return d;
    const w = wm.list().find((x) => x.opts.appId === id);
    return w ? { label: w.opts.app, icon: w.opts.appIcon ?? w.opts.icon, t: '' } : null;
  };
  // Dock magnification state (see « the magnification under the pointer » below)
  const REACH = 150;
  let rest: number[] = [], px = 0, inside = false, amp = 0, raf = 0;
  function renderDock() {
    const running = new Set(wm.list().map((w) => w.opts.appId));
    const pinned = new Set(DOCK.map((d) => d.app));
    const extra = [...new Set(wm.list().map((w) => w.opts.appId))].filter((a) => !pinned.has(a));
    const mins = wm.list().filter((w) => w.minimized);
    const tile = (attrs: string, icon: string, label: string, on = false, cls = '') => `<button type="button" class="md-i${on ? ' run' : ''}${cls}" ${attrs} aria-label="${esc(label)}"><span class="md-l">${esc(label)}</span>${micon(icon, 96)}</button>`;
    const tiles = [
      ...DOCK.map((d) => tile(`data-app="${d.app}" data-t="${d.t}"`, d.icon, d.label, running.has(d.app), d.small ? ' md-small' : '')),
      ...extra.map((a) => { const w = wm.list().find((x) => x.opts.appId === a)!; return tile(`data-app="${esc(a)}"`, w.opts.appIcon ?? w.opts.icon, w.opts.app, true); }),
      '<i class="md-sep" aria-hidden="true"></i>',
      tile('data-app="stack" data-stack="1" aria-haspopup="menu"', 'projects', S.projects),
      tile('data-app="cv" data-t="preview:cv"', 'pdf', S.cv, false, ' md-small'),
      ...mins.map((w) => tile(`data-min="${esc(w.id)}"`, w.opts.icon, w.opts.title, false, ' md-min')),
      tile('data-app="trash" data-t="finder:trash"', 'trash', S.trash),
    ];
    dock.innerHTML = tiles.join('');
    measureRest();
    if (amp > 0) paint();
  }
  function bounce(app: string) {
    if (!app || calm()) return;
    dock.querySelector<HTMLElement>(`[data-app="${CSS.escape(app)}"] img`)?.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-20px)', offset: 0.28 }, { transform: 'translateY(0)', offset: 0.56 }, { transform: 'translateY(-7px)', offset: 0.78 }, { transform: 'translateY(0)' }], { duration: 720, easing: 'ease-out' });
  }
  // The magnification under the pointer. Each icon's size comes from its distance to the pointer measured on the Dock at
  // rest (never on icons already growing, which made it shake), along a bell curve; it is applied once per frame and
  // follows the pointer with no CSS transition, so it never trails behind. Only the overall strength eases in and out.
  const tilesOf = () => [...dock.querySelectorAll<HTMLElement>('.md-i')];
  function measureRest() {
    const bs = tilesOf();
    const kept = bs.map((b) => b.style.getPropertyValue('--s'));
    bs.forEach((b) => b.style.removeProperty('--s'));
    rest = bs.map((b) => { const r = b.getBoundingClientRect(); return r.left + r.width / 2; });
    bs.forEach((b, i) => { if (kept[i]) b.style.setProperty('--s', kept[i]); });
  }
  function paint() {
    const MAG = pref('dock-mag') === '0' ? 0 : 0.75;
    tilesOf().forEach((b, i) => {
      const d = Math.abs(px - (rest[i] ?? -1e6));
      const f = d < REACH ? (1 + Math.cos((Math.PI * d) / REACH)) / 2 : 0;
      const s = 1 + MAG * amp * f;
      if (s < 1.001) b.style.removeProperty('--s'); else b.style.setProperty('--s', s.toFixed(3));
    });
  }
  function frame() {
    raf = 0;
    const target = inside && !calm() && !coarse() ? 1 : 0;
    amp += (target - amp) * 0.28;
    if (Math.abs(target - amp) < 0.005) amp = target;
    paint();
    if (amp !== target) raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
  dockEl.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && amp === 0) measureRest(); });
  dockEl.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; inside = true; px = e.clientX; wake(); });
  dockEl.addEventListener('pointerleave', () => { inside = false; wake(); });
  addEventListener('resize', () => { applyPrefs(); if (amp > 0) paint(); tick(); placeIcons(); });
  // the hidden Dock comes up when the pointer touches the bottom of the screen
  root.addEventListener('pointermove', (e) => {
    if (!root.classList.contains('dock-hide')) return;
    const near = e.clientY > innerHeight - 6 || (dockEl.classList.contains('up') && e.clientY > dockEl.getBoundingClientRect().top - 30);
    dockEl.classList.toggle('up', near);
  });
  function activateApp(app: string) {
    const own = wm.byDepth().filter((w) => w.opts.appId === app);
    if (own.length) { own.forEach((w) => w.minimized && wm.restore(w)); own[0].focus(); return true; }
    return false;
  }
  dock.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.md-i');
    if (!b) return;
    if (b.dataset.stack) { stack(b); return; }
    const mid = b.dataset.min;
    if (mid) { const w = wm.get(mid); if (w) wm.restore(w); return; }
    const app = b.dataset.app!;
    if (app !== 'trash' && app !== 'cv' && activateApp(app)) return;
    if (b.dataset.t) open(b.dataset.t);
  });
  dock.addEventListener('contextmenu', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.md-i');
    if (!b) return;
    e.preventDefault();
    const app = b.dataset.app ?? '';
    const r = b.getBoundingClientRect();
    const own = wm.list().filter((w) => w.opts.appId === app);
    const items: MenuItem[] = b.dataset.stack
      ? [{ label: S.displayAs, disabled: true }, { label: S.stackFan, check: pref('stack') !== 'grid', action: () => setPref('stack', 'fan') }, { label: S.stackGrid, check: pref('stack') === 'grid', action: () => setPref('stack', 'grid') }, { sep: true }, { label: S.showInFinder, action: () => open('finder:projects') }]
      : app === 'trash' ? [{ label: S.open, action: () => open('finder:trash') }, { sep: true }, { label: S.emptyTrashDo, disabled: true }]
      : [
        ...own.map((w) => ({ label: w.opts.title || w.opts.app, check: w === wm.active, action: () => (w.minimized ? wm.restore(w) : w.focus()) })),
        ...(own.length ? [{ sep: true }] : []),
        { label: S.options, sub: [{ label: S.keepInDock, check: DOCK.some((d) => d.app === app), disabled: true }, { label: S.openAtLogin, disabled: true }, { sep: true }, { label: S.showInFinder, action: () => open('finder:apps') }] },
        { sep: true },
        own.length ? { label: S.quit(appInfo(app)?.label ?? ''), action: () => own.forEach((w) => w.close()) } : { label: S.open, action: () => b.click() },
      ];
    ctx.menu(items, r.left, r.top - 8);
    const m = root.querySelector('.m-menu:last-of-type') as HTMLElement | null;
    if (m) m.style.top = `${Math.max(28, r.top - m.offsetHeight - 10)}px`;
  });

  // ---------- the stack of projects: a fan above the Dock (a grid on a phone, or when asked) ----------
  function stack(from: HTMLElement) {
    if (root.querySelector('.m-stack')) { closeStack(); return; }
    const order = [...recent(), ...D.shelves.flatMap((s) => s.slugs)].filter((s, i, a) => a.indexOf(s) === i && bySlug(s));
    const grid = phone() || pref('stack') === 'grid';
    const list = order.slice(0, grid ? 15 : 9).map((s) => bySlug(s)!);
    const el = document.createElement('div');
    el.className = `m-stack${grid ? ' grid' : ''}`;
    el.setAttribute('role', 'menu');
    el.innerHTML = `${grid ? `<p class="ms-h">${esc(S.projects)}</p>` : ''}${list.map((p, k) => `<button type="button" role="menuitem" class="ms-i" data-t="project:${esc(p.slug)}" style="--k:${k}"><span class="ms-l">${esc(p.name)}</span>${micon(p.icon, 56)}</button>`).join('')}<button type="button" role="menuitem" class="ms-more" data-t="finder:projects" style="--k:${list.length}">${esc(S.stackMore(D.projects.length))} ›</button>`;
    root.appendChild(el);
    const r = from.getBoundingClientRect();
    if (grid) {
      const w = Math.min(innerWidth - 16, 460);
      el.style.width = `${w}px`;
      el.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
    } else el.style.left = `${Math.round(r.left + r.width / 2)}px`;
    el.style.bottom = `${Math.round(innerHeight - r.top + 12)}px`;
    // the icons spring out of the Dock one after the other
    if (!calm()) el.querySelectorAll<HTMLElement>('.ms-i, .ms-more').forEach((b, k) => b.animate([{ opacity: 0, translate: grid ? '0 20px' : `0 ${(k + 1) * 24}px` }, { opacity: 1, translate: '0 0' }], { duration: 240 + k * 22, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }));
    el.addEventListener('click', (e) => { const t = (e.target as HTMLElement).closest<HTMLElement>('[data-t]')?.dataset.t; if (t) { closeStack(); open(t); } });
    setTimeout(() => (el.querySelector('.ms-i') as HTMLElement | null)?.focus({ preventScroll: true }), 30);
  }
  function closeStack() { root.querySelector('.m-stack')?.remove(); }

  // ---------- the menus ----------
  let openMenu: { el: HTMLElement; btn: HTMLElement } | null = null;
  function closeMenus() { root.querySelectorAll('.m-menu').forEach((m) => m.remove()); openMenu?.btn.classList.remove('open'); openMenu = null; }
  function buildMenu(items: MenuItem[], x: number, y: number, btn: HTMLElement | null, level = 0): HTMLElement {
    const m = document.createElement('div');
    m.className = 'm-menu';
    m.setAttribute('role', 'menu');
    m.dataset.level = String(level);
    m.innerHTML = items.map((it, i) => it.sep ? '<hr>' : `<button type="button" role="menuitem" class="m-it${it.sub ? ' has-sub' : ''}" data-i="${i}"${it.disabled ? ' disabled' : ''}><i class="m-ck">${it.check ? '✓' : ''}</i><span>${esc(it.label)}</span>${it.key ? `<kbd>${esc(it.key)}</kbd>` : ''}${it.sub ? `<i class="m-sub">${gly('chevron')}</i>` : ''}</button>`).join('');
    root.appendChild(m);
    const w = m.offsetWidth, h = m.offsetHeight;
    m.style.left = `${Math.max(4, Math.min(innerWidth - w - 4, x))}px`;
    m.style.top = `${Math.max(26, Math.min(innerHeight - h - 4, y))}px`;
    if (!calm() && level === 0 && !btn) m.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 });
    m.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('.m-it');
      if (!b || (b as HTMLButtonElement).disabled) return;
      const it = items[Number(b.dataset.i)];
      if (it.sub) { openSub(b, it.sub, level); return; }
      closeMenus();
      it.action?.();
    });
    m.addEventListener('contextmenu', (e) => e.preventDefault());
    m.addEventListener('pointerover', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('.m-it');
      if (!b) return;
      const it = items[Number(b.dataset.i)];
      root.querySelectorAll<HTMLElement>('.m-menu').forEach((x) => { if (Number(x.dataset.level) > level) x.remove(); });
      if (it.sub && !(b as HTMLButtonElement).disabled) openSub(b, it.sub, level);
    });
    m.addEventListener('keydown', (e) => {
      const list = [...m.querySelectorAll<HTMLButtonElement>('.m-it:not([disabled])')];
      const i = list.indexOf(document.activeElement as HTMLButtonElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); list[(i + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % list.length]?.focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); const b = openMenu?.btn; closeMenus(); b?.focus(); }
      else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && level === 0 && btn) { e.preventDefault(); const bs = [...root.querySelectorAll<HTMLElement>('.m-bar [data-m]')].filter((x) => x.offsetParent); const k = bs.indexOf(btn); showMenu(bs[(k + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length]); }
    });
    if (!btn && level === 0) setTimeout(() => (m.querySelector('.m-it:not([disabled])') as HTMLElement | null)?.focus({ preventScroll: true }), 0);
    return m;
  }
  function openSub(b: HTMLElement, sub: MenuItem[], level: number) {
    root.querySelectorAll<HTMLElement>('.m-menu').forEach((x) => { if (Number(x.dataset.level) > level) x.remove(); });
    const r = b.getBoundingClientRect();
    const m = buildMenu(sub, r.right - 2, r.top - 5, null, level + 1);
    if (r.right + m.offsetWidth > innerWidth) m.style.left = `${Math.max(0, r.left - m.offsetWidth + 2)}px`;
  }
  function showMenu(btn: HTMLElement) {
    closeMenus();
    closeStack();
    const r = btn.getBoundingClientRect();
    const m = buildMenu(menuFor(btn.dataset.m!), r.left, r.bottom + 2, btn);
    btn.classList.add('open');
    openMenu = { el: m, btn };
    (m.querySelector('.m-it:not([disabled])') as HTMLElement | null)?.focus({ preventScroll: true });
  }
  root.querySelector('.m-bar')!.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-m]');
    if (!b) return;
    if (openMenu?.btn === b) closeMenus(); else showMenu(b);
  });
  root.querySelector('.m-bar')!.addEventListener('pointerover', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-m]');
    if (b && openMenu && openMenu.btn !== b) showMenu(b);
  });
  document.addEventListener('pointerdown', (e) => {
    const t = e.target as HTMLElement;
    if (root.querySelector('.m-menu') && !t.closest('.m-menu, .m-bar [data-m]')) closeMenus();
    if (root.querySelector('.m-stack') && !t.closest('.m-stack, [data-stack]')) closeStack();
  });

  const isFull = () => !!document.fullscreenElement;
  const toggleFull = () => { if (isFull()) document.exitFullscreen?.().catch(() => {}); else document.documentElement.requestFullscreen?.().catch(() => {}); };
  function menuFor(id: string): MenuItem[] {
    const act = wm.active;
    const finderFront = !act || act.opts.appId === 'finder';
    if (id === 'apple') {
      const rec = recent().slice(0, 8).map((s) => bySlug(s)!);
      return [
        { label: S.about, action: () => open('about') },
        { sep: true },
        { label: S.prefsDots, action: () => open('prefs') },
        { label: S.appStore, disabled: true },
        { sep: true },
        { label: S.recent, sub: rec.length ? [{ label: S.recentProjects, disabled: true }, ...rec.map((p) => ({ label: p.name, action: () => open(`project:${p.slug}`) }))] : [{ label: S.noRecent, disabled: true }] },
        { sep: true },
        { label: S.forceQuit, disabled: !wm.list().length, action: () => wm.closeAll() },
        { sep: true },
        { label: S.sleep, action: () => sleep() },
        { label: S.restart, action: () => restart() },
        { label: S.shutdown, action: () => restart() },
        { sep: true },
        { label: S.lock, action: () => login(false) },
        { label: S.logout(first), action: () => { wm.closeAll(); login(false); } },
      ];
    }
    if (id === 'mc') {
      const inv = wheelSign() < 0;
      return [
        { label: S.mcInvert, check: inv, action: () => setPref('mc', inv ? 'normal' : 'invert') },
        { label: S.mcSmooth, check: true, disabled: true },
        { sep: true },
        { label: S.mcAbout, action: () => open('project:mousecraft') },
      ];
    }
    if (id === 'tm') return [{ label: S.tmBackup, disabled: true }, { sep: true }, { label: S.tmEnter, action: () => open('timemachine') }, { label: `${S.paneTM}…`, action: () => open('prefs:tm') }];
    if (id === 'app') {
      const app = act ? act.opts.app : S.finder;
      return finderFront
        ? [{ label: S.aboutApp('Finder'), action: () => open('about') }, { sep: true }, { label: `${S.prefsDots}`, action: () => open('prefs') }, { sep: true }, { label: S.emptyTrashDo, disabled: true }, { sep: true }, { label: S.services, disabled: true }]
        : [{ label: S.aboutApp(app), action: () => (act!.opts.appId.startsWith('project:') ? open(act!.opts.appId) : open('about')) }, { sep: true }, { label: S.quit(app), action: () => wm.list().filter((w) => w.opts.appId === act!.opts.appId).forEach((w) => w.close()) }];
    }
    const k = Number(id);
    const view = (v: string) => () => { const f = (act?.opts.appId === 'finder' && act.id.startsWith('finder') ? act : null) ?? openFinder(ctx, 'projects'); f?.el.dispatchEvent(new CustomEvent('mac-view', { detail: v })); f?.focus(); };
    if (k === 0) return [
      { label: S.newWin, action: () => open('newfinder:projects') },
      { label: S.open, disabled: !(act?.opts.appId === 'finder'), action: () => act?.el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })) },
      { label: S.close, disabled: !act, action: () => act?.close() },
      { sep: true },
      { label: S.getInfo, action: () => open('about') },
      { label: S.quickLook, key: fr ? 'Espace' : 'Space', disabled: !(act?.opts.appId === 'finder'), action: () => act?.el.dispatchEvent(new CustomEvent('mac-ql')) },
    ];
    if (k === 1) return [{ label: S.undo, disabled: true }, { sep: true }, { label: S.cut, disabled: true }, { label: S.copy, disabled: true }, { label: S.paste, disabled: true }, { label: S.all, disabled: true }];
    if (k === 2) return [
      { label: S.asIcons, action: view('icons') }, { label: S.asList, action: view('list') }, { label: S.asGallery, action: view('gallery') },
      ...(bigScreen() ? [{ sep: true }, { label: isFull() ? S.fullScreenOff : S.fullScreenOn, action: toggleFull }] : []),
    ];
    if (k === 3) return [
      { label: S.recents, action: () => open('finder:recents') },
      { label: S.projects, action: () => open('finder:projects') },
      { label: S.documents, action: () => open('finder:docs') },
      { label: S.desktop, action: () => open('finder:desktop') },
      { label: S.hd, action: () => open('finder:hd') },
      { label: S.applications, action: () => open('finder:apps') },
      { sep: true },
      { label: S.launchpad, key: 'F4', action: () => open('launchpad') },
    ];
    if (k === 4) return [
      { label: S.minimize, disabled: !act || !!act.opts.panel, action: () => act && wm.minimize(act) },
      { label: S.zoom, disabled: !act || !!act.opts.panel, action: () => act && wm.zoom(act) },
      { sep: true },
      { label: S.missionControl, key: 'F3', action: () => open('missioncontrol') },
      { label: S.bringAll, disabled: !wm.list().length, action: () => wm.list().forEach((w) => w.minimized && wm.restore(w)) },
      ...(wm.list().length ? [{ sep: true }] : []),
      ...wm.list().map((w) => ({ label: w.opts.title || w.opts.app, check: w === act, action: () => (w.minimized ? wm.restore(w) : w.focus()) })),
    ];
    return [
      { label: S.help, action: () => open('profile') },
      { label: S.contact, action: () => open('compose') },
      { sep: true },
      { label: S.spotlight, key: fr ? '⌃ Espace' : '⌃ Space', action: () => open('spotlight') },
    ];
  }

  // ---------- the desktop icons: select, open, drag, rubber band ----------
  const DESK = [
    { id: 'hd', icon: 'hd', label: S.hd, t: 'finder:hd' },
    { id: 'projects', icon: 'projects', label: S.projects, t: 'finder:projects' },
    { id: 'cv', icon: 'pdf', label: S.cv, t: 'preview:cv', ql: 'ql:cv' },
    { id: 'parallels', icon: 'parallels', label: S.parallels, t: 'parallels' },
    { id: 'remoteplay', icon: 'remoteplay', label: S.remotePlay, t: 'remoteplay' },
  ];
  deskEl.insertAdjacentHTML('beforeend', DESK.map((d) => `<button type="button" class="m-dicon" data-id="${d.id}" data-t="${d.t}" aria-label="${esc(d.label)}">${micon(d.icon, 64)}<span>${esc(d.label)}</span></button>`).join(''));
  const icons = () => [...deskEl.querySelectorAll<HTMLElement>('.m-dicon')];
  const CELL_W = () => (phone() ? 88 : 100), CELL_H = () => (phone() ? 100 : 108);
  let spots: Record<string, [number, number]> = {};
  try { spots = JSON.parse(localStorage.getItem('mmc-mac-desk') || '{}') || {}; } catch {}
  /** Each icon in its spot: kept from the right edge (as the Mac arranges them), or down the right column by default. */
  function placeIcons() {
    const W = deskEl.clientWidth, H = deskEl.clientHeight - 90;
    const perCol = Math.max(1, Math.floor((H - 10) / CELL_H()));
    icons().forEach((el, i) => {
      const s = spots[el.dataset.id!];
      let x = W - 12 - CELL_W() * (Math.floor(i / perCol) + 1), y = 10 + (i % perCol) * CELL_H();
      if (s && !phone()) { x = W - s[0] - CELL_W(); y = s[1]; }
      el.style.left = `${Math.max(0, Math.min(W - CELL_W(), x))}px`;
      el.style.top = `${Math.max(0, Math.min(H, y))}px`;
    });
  }
  const saveSpots = () => {
    const W = deskEl.clientWidth;
    icons().forEach((el) => { spots[el.dataset.id!] = [Math.round(W - el.offsetLeft - CELL_W()), Math.round(el.offsetTop)]; });
    try { localStorage.setItem('mmc-mac-desk', JSON.stringify(spots)); } catch {}
  };
  placeIcons();
  const sel = (el: HTMLElement | null, add = false) => icons().forEach((x) => x.classList.toggle('sel', x === el || (add && x.classList.contains('sel'))));
  const openIcon = (el: HTMLElement) => { const t = el.dataset.t!; open(t); };
  deskEl.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const ic = (e.target as HTMLElement).closest<HTMLElement>('.m-dicon');
    closeMenus();
    if (ic) {
      if (!ic.classList.contains('sel')) sel(ic, e.shiftKey || e.metaKey);
      if (e.pointerType === 'touch' || phone()) return;
      // drag every selected icon along
      const moving = icons().filter((x) => x.classList.contains('sel'));
      const from = moving.map((x) => [x.offsetLeft, x.offsetTop]);
      const x0 = e.clientX, y0 = e.clientY;
      let dragging = false;
      const move = (m: PointerEvent) => {
        const dx = m.clientX - x0, dy = m.clientY - y0;
        if (!dragging && Math.hypot(dx, dy) < 4) return;
        if (!dragging) { dragging = true; ic.setPointerCapture(m.pointerId); moving.forEach((x) => x.classList.add('drag')); }
        moving.forEach((x, k) => { x.style.left = `${from[k][0] + dx}px`; x.style.top = `${from[k][1] + dy}px`; });
      };
      const up = () => {
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', up);
        if (dragging) { moving.forEach((x) => x.classList.remove('drag')); placeClamp(); saveSpots(); ic.dataset.dragged = '1'; setTimeout(() => delete ic.dataset.dragged, 0); }
      };
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
      return;
    }
    // a rubber band on the empty desktop
    if (!e.shiftKey) sel(null);
    if (e.pointerType === 'touch') return;
    const band = deskEl.querySelector('.m-band') as HTMLElement;
    const R = deskEl.getBoundingClientRect();
    const x0 = e.clientX - R.left, y0 = e.clientY - R.top;
    const before = new Set(icons().filter((x) => x.classList.contains('sel')));
    const move = (m: PointerEvent) => {
      const x1 = m.clientX - R.left, y1 = m.clientY - R.top;
      const l = Math.min(x0, x1), t = Math.min(y0, y1), w = Math.abs(x1 - x0), h = Math.abs(y1 - y0);
      if (w + h < 4) return;
      band.hidden = false;
      Object.assign(band.style, { left: `${l}px`, top: `${t}px`, width: `${w}px`, height: `${h}px` });
      icons().forEach((ic2) => {
        const a = ic2.offsetLeft, b = ic2.offsetTop, hit = a < l + w && a + ic2.offsetWidth > l && b < t + h && b + ic2.offsetHeight > t;
        ic2.classList.toggle('sel', hit || before.has(ic2));
      });
    };
    const up = () => { band.hidden = true; removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
  });
  const placeClamp = () => { const W = deskEl.clientWidth, H = deskEl.clientHeight - 90; icons().forEach((x) => { x.style.left = `${Math.max(0, Math.min(W - CELL_W(), x.offsetLeft))}px`; x.style.top = `${Math.max(0, Math.min(H, x.offsetTop))}px`; }); };
  deskEl.addEventListener('click', (e) => {
    const ic = (e.target as HTMLElement).closest<HTMLElement>('.m-dicon');
    if (ic && !ic.dataset.dragged && (coarse() || phone() || (e as PointerEvent).pointerType === 'touch')) openIcon(ic);
  });
  deskEl.addEventListener('dblclick', (e) => { const ic = (e.target as HTMLElement).closest<HTMLElement>('.m-dicon'); if (ic && !coarse()) openIcon(ic); });
  deskEl.addEventListener('keydown', (e) => {
    const ic = (e.target as HTMLElement).closest<HTMLElement>('.m-dicon');
    if (!ic) return;
    if (e.key === 'Enter') { e.preventDefault(); openIcon(ic); }
    else if (e.key === ' ') { e.preventDefault(); const d = DESK.find((x) => x.id === ic.dataset.id); if (d?.ql) open(d.ql); }
    else if (e.key.startsWith('Arrow')) { e.preventDefault(); const l = icons(), k = l.indexOf(ic); const n = l[(k + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : l.length - 1)) % l.length]; sel(n); n.focus(); }
  });
  deskEl.addEventListener('focusin', (e) => { const ic = (e.target as HTMLElement).closest<HTMLElement>('.m-dicon'); if (ic && !ic.classList.contains('sel')) sel(ic); });
  deskEl.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const ic = (e.target as HTMLElement).closest<HTMLElement>('.m-dicon');
    if (ic) {
      if (!ic.classList.contains('sel')) sel(ic);
      const d = DESK.find((x) => x.id === ic.dataset.id)!;
      ctx.menu([
        { label: S.open, action: () => openIcon(ic) },
        { sep: true },
        { label: S.getInfo, action: () => openIcon(ic) },
        { label: S.quickLook, disabled: !d.ql, action: () => d.ql && open(d.ql) },
        { sep: true },
        { label: S.moveToTrash, disabled: true },
      ], e.clientX, e.clientY);
      return;
    }
    sel(null);
    ctx.menu([
      { label: S.newFolder, disabled: true },
      { sep: true },
      { label: S.getInfo, action: () => open('about') },
      { sep: true },
      { label: S.changeWall, action: () => open('prefs:desktop') },
      { sep: true },
      { label: S.useStacks, disabled: true },
      { label: S.sortBy, sub: [{ label: S.byName, action: cleanUp }, { label: S.byKind, action: cleanUp }] },
      { label: S.cleanUp, action: cleanUp },
      { label: S.viewOptions, disabled: true },
    ], e.clientX, e.clientY);
  });
  function cleanUp() { spots = {}; try { localStorage.removeItem('mmc-mac-desk'); } catch {} placeIcons(); }
  // A click anywhere else (a window, the Dock, the menu bar) lets go of the selected icons, as on a Mac.
  root.addEventListener('pointerdown', (e) => {
    if (!(e.target as HTMLElement).closest('.m-desk')) sel(null);
  });

  // ---------- Cmd+Tab (Option+Tab in a browser): the app switcher ----------
  let sw: { el: HTMLElement; apps: string[]; i: number; mod: 'Meta' | 'Alt' } | null = null;
  function switcherApps() {
    const ids = [...new Set(wm.byDepth().map((w) => w.opts.appId))];
    if (!ids.includes('finder')) ids.push('finder');
    return ids;
  }
  function paintSw() {
    if (!sw) return;
    sw.el.querySelectorAll<HTMLElement>('.sw-i').forEach((b, k) => b.classList.toggle('on', k === sw!.i));
    (sw.el.querySelector('.sw-n') as HTMLElement).textContent = appInfo(sw.apps[sw.i])?.label ?? S.finder;
  }
  function openSw(mod: 'Meta' | 'Alt', back: boolean) {
    const apps = switcherApps();
    const el = document.createElement('div');
    el.className = 'm-sw';
    el.setAttribute('role', 'listbox');
    el.innerHTML = `<div class="sw-row">${apps.map((a, k) => { const inf = appInfo(a); return `<button type="button" class="sw-i" data-k="${k}" role="option" aria-label="${esc(inf?.label ?? a)}">${micon(inf?.icon ?? 'finder', 96)}</button>`; }).join('')}</div><p class="sw-n"></p>`;
    root.appendChild(el);
    sw = { el, apps, i: apps.length > 1 ? (back ? apps.length - 1 : 1) : 0, mod };
    paintSw();
    el.addEventListener('pointerover', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('.sw-i'); if (b && sw) { sw.i = Number(b.dataset.k); paintSw(); } });
    el.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('.sw-i'); if (b && sw) { sw.i = Number(b.dataset.k); endSw(true); } });
  }
  function endSw(go: boolean) {
    if (!sw) return;
    const app = sw.apps[sw.i];
    sw.el.remove();
    sw = null;
    if (!go) return;
    if (!activateApp(app)) open(app === 'finder' ? 'finder:projects' : appInfo(app)?.t || 'finder:projects');
  }
  addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && (e.metaKey || e.altKey) && !e.ctrlKey && !root.querySelector('.lg')) {
      e.preventDefault();
      if (!sw) openSw(e.metaKey ? 'Meta' : 'Alt', e.shiftKey);
      else { sw.i = (sw.i + (e.shiftKey ? sw.apps.length - 1 : 1)) % sw.apps.length; paintSw(); }
      return;
    }
    if (sw && e.key === 'Escape') { e.preventDefault(); endSw(false); return; }
    if (sw && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); sw.i = (sw.i + (e.key === 'ArrowRight' ? 1 : sw.apps.length - 1)) % sw.apps.length; paintSw(); return; }
    if (root.querySelector('.lg')) return;
    // Spotlight (Cmd+Space, Ctrl+Space), Mission Control (F3, Ctrl+Up), Launchpad (F4)
    if (e.key === ' ' && (e.metaKey || e.ctrlKey) && !e.altKey) { e.preventDefault(); open('spotlight'); }
    else if (e.key === 'F3' || (e.key === 'ArrowUp' && e.ctrlKey && !e.metaKey)) { e.preventDefault(); open('missioncontrol'); }
    else if (e.key === 'F4') { e.preventDefault(); open('launchpad'); }
    else if (e.key === 'Escape' && root.querySelector('.m-stack')) closeStack();
  });
  addEventListener('keyup', (e) => { if (sw && e.key === sw.mod) endSw(true); });
  addEventListener('blur', () => endSw(false));

  // ---------- the login window: the user over the blurred coast ----------
  function login(boot: boolean) {
    closeMenus();
    closeStack();
    return new Promise<void>((resolve) => {
      const el = document.createElement('div');
      el.className = 'lg';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-label', S.loginBtn);
      const other = D.lang === 'fr' ? 'EN' : 'FR';
      el.innerHTML = `<div class="lg-wall" aria-hidden="true"></div>
        <div class="lg-top"><button type="button" class="lg-lang" data-a="lang" title="${other === 'EN' ? 'English' : 'Français'}">${D.lang.toUpperCase()}</button><span class="lg-st" aria-hidden="true">${root.querySelector('.m-batt')!.innerHTML}${root.querySelector('.m-wifi')!.innerHTML}</span><time class="lg-time"></time></div>
        <div class="lg-user">
          <button type="button" class="lg-pic" data-a="in" aria-label="${esc(S.loginBtn)}"><img src="${esc(D.person.photo)}" alt="" width="104" height="104"></button>
          <p class="lg-name">${esc(D.person.name)}</p>
          <button type="button" class="lg-go" data-a="in"><span>${esc(S.loginBtn)}</span><i>${gly('fwd')}</i></button>
          <p class="lg-hint">${esc(S.loginHint)}</p>
        </div>
        <div class="lg-bottom">${[['sleep', 'moon', S.loginSleep], ['restart', 'restart', S.loginRestart], ['shutdown', 'power', S.loginShutdown]].map(([a, g, l]) => `<button type="button" data-a="${a}"><i>${gly(g)}</i><span>${esc(l)}</span></button>`).join('')}</div>`;
      root.appendChild(el);
      const time = el.querySelector('.lg-time') as HTMLElement;
      const lt = () => { time.textContent = fmtT.format(macDate()).replace(/,/g, ''); };
      lt();
      const timer = setInterval(lt, 10000);
      if (!calm()) {
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: boot ? 600 : 400, easing: 'ease-out' });
        el.querySelector('.lg-user')!.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: boot ? 200 : 0, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'backwards' });
      }
      let done = false;
      const enter = () => {
        if (done) return;
        done = true;
        clearInterval(timer);
        removeEventListener('keydown', keys, true);
        unlock();
        // on a computer, the session opens full screen (Esc leaves it); never on a phone or a tablet
        if (bigScreen() && !document.fullscreenElement) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
        // the session opens in silence, as on a real Mac
        const out = () => { el.remove(); resolve(); };
        if (calm()) out();
        else {
          el.querySelector('.lg-user')!.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.08)' }], { duration: 380, easing: 'ease-in', fill: 'forwards' });
          el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650, delay: 200, easing: 'ease-out', fill: 'forwards' }).finished.then(out, out);
        }
      };
      const keys = (e: KeyboardEvent) => {
        if (e.key === 'Enter' || (e.key === ' ' && !(e.target as HTMLElement).closest?.('button'))) { e.preventDefault(); e.stopPropagation(); enter(); }
      };
      addEventListener('keydown', keys, true);
      el.addEventListener('click', (e) => {
        const a = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a;
        if (a === 'in') enter();
        else if (a === 'sleep') sleep();
        else if (a === 'restart' || a === 'shutdown') restart();
        else if (a === 'lang') {
          try { sessionStorage.setItem('mmc-mac-relogin', '1'); } catch {}
          const alt = document.querySelector<HTMLLinkElement>(`link[rel="alternate"][hreflang="${other.toLowerCase()}"]`);
          location.href = alt ? new URL(alt.href).pathname : D.paths.other;
        }
      });
      setTimeout(() => (el.querySelector('.lg-go') as HTMLElement).focus({ preventScroll: true }), 80);
    });
  }

  // ---------- sleep, restart, travel ----------
  function sleep() {
    closeMenus();
    const el = document.createElement('div');
    el.className = 'slp';
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', S.wake);
    el.tabIndex = 0;
    root.appendChild(el);
    el.focus();
    if (!calm()) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, fill: 'backwards' });
    const wakeUp = () => { removeEventListener('keydown', wakeUp, true); el.remove(); if (!root.querySelector('.lg')) login(false); };
    setTimeout(() => { el.addEventListener('pointerdown', wakeUp); addEventListener('keydown', wakeUp, true); }, 500);
  }
  async function restart() {
    closeMenus();
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    const { runBootManager } = await import('../bootmgr');
    runBootManager('mac');
  }
  async function travel(to: SystemId, o: { path?: string; icon?: string; year?: number; launch?: boolean } = {}) {
    closeMenus();
    closeStack();
    const { timeTunnel, TINTS } = await import('../tunnel');
    const name = SYSTEMS.find((s) => s.id === to)!.name[D.lang];
    const year = o.year ?? yearOf(to);
    noise(0.4, { vol: 0.03, freq: 700 });
    await timeTunnel({ from: YEAR, to: year, behind: [root], icon: o.icon, label: S.tunnelTo(name, YEAR, year), tint: TINTS[to] });
    bootInto(to, { resume: true, path: o.path, launch: o.launch ?? !!o.path });
  }

  applyPrefs();
  renderDock();
  sync();

  // ---------- where this address leads ----------
  return {
    login,
    route(startPath: string, fresh: boolean) {
      if (fresh && !calm()) root.querySelectorAll<HTMLElement>('.m-dock, .m-desk').forEach((n) => n.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }));
      const L = D.paths;
      const m = /^\/(?:projets|projects)\/([^/]+)\/$/.exec(startPath);
      if (m && bySlug(m[1])) open(`project:${m[1]}`);
      else if (startPath === L.library) open('finder:projects');
      else if (startPath === L.media) open('photos');
      else if (startPath === L.profile) open('profile');
      else if (fresh) open('finder:projects');
    },
  };
}
