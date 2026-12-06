// Mac OS X Leopard, édition MMC (fan-made tribute, 2007): mounted by src/scripts/os.ts when the Mac is the chosen
// system. Grey boot screen and its spinner, the « Bienvenue » sequence the first time, then the desktop: the Aurora
// sky, the translucent menu bar (dated 2007), the Dock with its stack of projects. Within a browser session a reload
// resumes the desktop directly; the browser address follows the window in front, as under XP.
// Loaded by hand (not `import './mac.css'`), so Astro does not hoist it into every console page.
import macCss from './mac.css?url';
import { isMuted, noise, setMuted, setVolume, tone, unlock } from '../../scripts/sound';
import { bootInto, pageLang, yearOf, SYSTEMS } from '../registry';
import { esc, openAbout, openFinder, openMail, openPrefs, openPreview, openProfile, openProject, quickLook } from './apps';
import { appleSvg, micon } from './icons';
import { MSTR, type MStrings } from './strings';
import { wheelSign, type MCtx } from './types';
import { MWM, type MWin } from './wm';
import type { XData } from '../xp/types';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
const coarse = () => matchMedia('(hover: none)').matches;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const MAC_YEAR = 2007;
/** The Mac lives in 2007: the real day and time, that year. */
const macDate = (d = new Date()) => { const x = new Date(d); x.setFullYear(MAC_YEAR); return x; };

function loadCss() {
  return new Promise<void>((resolve) => {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = macCss;
    l.onload = l.onerror = () => resolve();
    document.head.appendChild(l);
  });
}

/** The startup chord: a soft major chord, synthesised (nothing recorded). */
function chime() {
  if (isMuted()) return;
  [185, 277.2, 370, 466.2, 554.4].forEach((f, i) => tone(f, 2.6, { type: 'sine', vol: 0.07 - i * 0.008, attack: 0.01 }));
  [370, 740].forEach((f) => tone(f, 2.2, { type: 'triangle', vol: 0.018, attack: 0.02 }));
}

export async function mountMac() {
  await loadCss();
  const lang = pageLang();
  const S = MSTR[lang];
  const root = document.createElement('div');
  root.id = 'mac';
  root.lang = lang;
  document.body.appendChild(root);
  const startPath = location.pathname;
  if (location.search.includes('os=')) history.replaceState(null, '', location.pathname + location.hash);
  unlock();
  try { setVolume(Number(localStorage.getItem('mmc-mac-vol') ?? 100) / 100); } catch {}

  const dataP: Promise<XData> = fetch(`/os/${lang}.json`).then((r) => {
    if (!r.ok) throw new Error(`Mac data ${r.status}`);
    return r.json();
  });
  let full = true;
  try {
    full = sessionStorage.getItem('mmc-os-boot') === 'mac' || !sessionStorage.getItem('mmc-mac-session');
    sessionStorage.removeItem('mmc-os-boot');
  } catch {}
  if (full) await bootScreen(root, dataP);
  const D = await dataP;
  let welcomed = false;
  try { welcomed = localStorage.getItem('mmc-mac-welcome') === '1'; } catch {}
  if (full && !welcomed) await welcome(root, S);
  try { sessionStorage.setItem('mmc-mac-session', '1'); localStorage.setItem('mmc-mac-welcome', '1'); } catch {}
  desktop(root, D, S, startPath, full);
}

// ------------------------------------------------------------------ the grey boot screen
async function bootScreen(root: HTMLElement, data: Promise<unknown>) {
  const el = document.createElement('div');
  el.className = 'mb-boot';
  el.innerHTML = `<span class="mb-apple">${appleSvg()}</span><span class="mb-spin" aria-hidden="true">${[...Array(12)].map((_, i) => `<i style="--i:${i}"></i>`).join('')}</span>`;
  root.appendChild(el);
  chime();
  await Promise.all([wait(calm() ? 300 : 2300), data.catch(() => {})]);
  if (!calm()) await el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, fill: 'forwards' }).finished.catch(() => {});
  el.remove();
}

// ------------------------------------------------------------------ « Bienvenue », the first time
function welcome(root: HTMLElement, S: MStrings) {
  return new Promise<void>((resolve) => {
    const el = document.createElement('div');
    el.className = 'mb-welcome';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', S.welcome[0]);
    el.innerHTML = `<div class="m-aurora"></div><p class="mb-word" aria-live="polite"></p><small>${esc(S.skip)}</small>`;
    root.appendChild(el);
    const word = el.querySelector('.mb-word') as HTMLElement;
    let done = false;
    const end = () => {
      if (done) return;
      done = true;
      removeEventListener('keydown', end, true);
      const out = () => { el.remove(); resolve(); };
      if (calm()) out(); else el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' }).finished.then(out, out);
    };
    el.addEventListener('pointerdown', end);
    addEventListener('keydown', end, true);
    const words = calm() ? S.welcome.slice(0, 1) : S.welcome;
    const each = calm() ? 1100 : 1350;
    words.forEach((w, i) => setTimeout(() => {
      if (done) return;
      word.textContent = w;
      const ar = /[؀-ۿ]/.test(w);
      word.dir = ar ? 'rtl' : 'ltr';
      word.lang = ar ? 'ar' : i === 0 ? root.lang : root.lang === 'fr' ? 'en' : 'fr';
      if (!calm()) word.animate([{ opacity: 0, transform: 'scale(0.92)', filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'none', offset: 0.35 }, { opacity: 1, transform: 'scale(1.03)', offset: 0.75 }, { opacity: 0, transform: 'scale(1.06)', filter: 'blur(4px)' }], { duration: each, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' });
    }, i * each));
    setTimeout(end, words.length * each + 150);
  });
}

// ------------------------------------------------------------------ the desktop
type MenuItem = { label?: string; key?: string; action?: () => void; disabled?: boolean; sep?: boolean; sub?: MenuItem[]; check?: boolean };

function desktop(root: HTMLElement, D: XData, S: MStrings, startPath: string, first: boolean) {
  const bySlug = (slug: string) => D.projects.find((p) => p.slug === slug);
  root.innerHTML = `
    <div class="m-wall"></div>
    <header class="m-bar">
      <button type="button" class="m-mi m-apple" data-m="apple" aria-label="Apple" aria-haspopup="menu">${appleSvg()}</button>
      <button type="button" class="m-mi m-app" data-m="app" aria-haspopup="menu"><b></b></button>
      ${S.menus.map((m, i) => `<button type="button" class="m-mi m-more" data-m="${i}" aria-haspopup="menu">${esc(m)}</button>`).join('')}
      <span class="m-right">
        <button type="button" class="m-mi m-mc" data-m="mc" aria-haspopup="menu" aria-label="MouseCraft"><svg viewBox="0 0 14 20" aria-hidden="true"><rect x="1" y="1" width="12" height="18" rx="6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M7 1v7M1.5 8h11" stroke="currentColor" stroke-width="1.3"/><rect class="wh" x="6" y="3" width="2" height="3.4" rx="1" fill="currentColor"/></svg></button>
        <button type="button" class="m-mi m-vol" aria-label="${esc(S.paneSound)}"><svg viewBox="0 0 20 16" aria-hidden="true"><path d="M2 5h4l5-4v14l-5-4H2z"/><path class="w" d="M14 4.5c2 2 2 5 0 7M16.5 2c3.4 3.4 3.4 8.6 0 12" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button>
        <span class="m-clock"></span>
        <button type="button" class="m-mi m-spot" aria-label="${esc(S.spotlight)}" aria-keyshortcuts="Meta+Space Control+Space"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="6.5" cy="6.5" r="4.6" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M10 10l4.6 4.6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button>
      </span>
    </header>
    <div class="m-desk">
      <button type="button" class="m-dicon" data-t="finder:hd">${micon('hd', 56)}<span>${esc(S.hd)}</span></button>
      <button type="button" class="m-dicon" data-t="finder:projects">${micon('projects', 56)}<span>${esc(S.projects)}</span></button>
      <button type="button" class="m-dicon" data-t="preview:cv">${micon('pdf', 56)}<span>${esc(S.cv)}</span></button>
    </div>
    <div class="m-layer"></div>
    <nav class="m-dock" aria-label="Dock"><div class="m-shelf"></div><div class="m-icons"></div></nav>`;
  const wall = root.querySelector('.m-wall') as HTMLElement;
  const layer = root.querySelector('.m-layer') as HTMLElement;
  const dock = root.querySelector('.m-icons') as HTMLElement;
  // Dock magnification state (see « the magnification under the pointer » below)
  const MAG = 0.62, REACH = 150;
  let rest: number[] = [], px = 0, inside = false, amp = 0, raf = 0;
  const appName = root.querySelector('.m-app b') as HTMLElement;
  const clock = root.querySelector('.m-clock') as HTMLElement;

  // ---------- the wallpaper: Aurora, or one of Mohamed's animated wallpapers ----------
  let wallId = 'aurora';
  function setWall(id: string) {
    wall.replaceChildren();
    wall.className = 'm-wall';
    const vid = D.wallpapers.find((w) => w.id === id);
    if (!vid) { id = 'aurora'; wall.classList.add('m-aurora'); wall.style.background = ''; }
    else {
      wall.style.background = `#000 url(${vid.poster}) center / cover no-repeat`;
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
    wallId = id;
    try { localStorage.setItem('mmc-mac-wall', id); } catch {}
  }
  try { setWall(localStorage.getItem('mmc-mac-wall') || 'aurora'); } catch { setWall('aurora'); }

  // ---------- the clock, in 2007 ----------
  const fmtT = new Intl.DateTimeFormat(D.lang, { weekday: 'short', hour: '2-digit', minute: '2-digit' });
  const fmtD = new Intl.DateTimeFormat(D.lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const tick = () => { const n = macDate(); clock.textContent = fmtT.format(n); clock.title = fmtD.format(n); };
  tick();
  setInterval(tick, 10000);
  const mc = root.querySelector('.m-mc') as HTMLElement;
  const paintMc = () => { const inv = wheelSign() < 0; mc.classList.toggle('inv', inv); mc.title = S.mcState(inv); };
  paintMc();
  const vol = root.querySelector('.m-vol') as HTMLElement;
  const paintVol = () => vol.classList.toggle('muted', isMuted());
  paintVol();
  vol.addEventListener('click', () => { setMuted(!isMuted()); paintVol(); if (!isMuted()) tone(660, 0.08, { vol: 0.05 }); });

  // ---------- windows ----------
  const wm = new MWM(layer, () => { renderDock(); sync(); }, (id) => {
    const t = dock.querySelector<HTMLElement>(`[data-min="${CSS.escape(id)}"]`) ?? dock.querySelector<HTMLElement>(`[data-app="${CSS.escape(appOf(id))}"]`);
    return t?.getBoundingClientRect() ?? null;
  }, { close: S.closeBtn, min: S.minimize, zoom: S.zoom });
  const appOf = (id: string) => (id === 'finder' ? 'finder' : id === 'mail' ? 'mail' : id === 'prefs' ? 'prefs' : id.startsWith('preview:cv') ? 'cv' : '');

  const remember = (slug: string) => {
    try {
      const r = (JSON.parse(localStorage.getItem('mmc-recent') || '[]') as unknown[]).filter((x): x is string => typeof x === 'string');
      localStorage.setItem('mmc-recent', JSON.stringify([slug, ...r.filter((s) => s !== slug)].slice(0, 8)));
    } catch {}
  };
  const recent = () => { try { return (JSON.parse(localStorage.getItem('mmc-recent') || '[]') as unknown[]).filter((x): x is string => typeof x === 'string' && !!bySlug(x)); } catch { return []; } };

  const ctx: MCtx = {
    D, S, root, wm, bySlug,
    open: (t) => open(t),
    setWall, wall: () => wallId,
    travel: (to, o) => travel(to, o),
    remember,
  };

  function open(target: string) {
    const [kind, ...rest] = target.split(':');
    const arg = rest.join(':');
    const known = new Set(wm.list().map((w) => w.id));
    let w: MWin | null | undefined = null;
    if (kind === 'finder') w = openFinder(ctx, arg || 'projects');
    else if (kind === 'project') { const p = bySlug(arg); if (p) w = openProject(ctx, p); }
    else if (kind === 'ql') { const p = bySlug(arg); if (p) quickLook(ctx, { p }); else if (arg === 'cv') quickLook(ctx, { cv: 'cv' }); return; }
    else if (kind === 'preview') w = openPreview(ctx, arg || 'cv');
    else if (kind === 'shots') w = openPreview(ctx, arg);
    else if (kind === 'mail') w = openMail(ctx);
    else if (kind === 'prefs') w = openPrefs(ctx, arg);
    else if (kind === 'about') w = openAbout(ctx);
    else if (kind === 'profile') w = openProfile(ctx);
    else if (kind === 'url') { window.open(arg, '_blank', 'noopener'); return; }
    else if (kind === 'timemachine' || kind === 'frontrow' || kind === 'dashboard' || kind === 'spotlight') { closeMenus(); closeStack(); door(kind); return; }
    if (w && !known.has(w.id)) bounce(appOf(w.id));
  }

  // ---------- the address and the title follow the window in front ----------
  function sync() {
    const w = wm.active;
    appName.textContent = w ? w.opts.app : S.finder;
    const path = (w && !w.minimized && w.opts.path) || D.paths.home;
    if (path !== location.pathname) history.replaceState(null, '', path);
    document.title = w && w.opts.title ? `${w.opts.title} · Mac OS X` : `${D.person.name} · Mac OS X`;
  }

  // ---------- the Dock ----------
  // in Leopard's order: Finder, Dashboard, Mail, Front Row, Time Machine, System Preferences
  const DOCK = [
    { app: 'finder', icon: 'finder', label: S.finder, target: 'finder:projects' },
    { app: 'dashboard', icon: 'dashboard', label: S.dashboard, target: 'dashboard' },
    { app: 'mail', icon: 'mail', label: S.mail, target: 'mail' },
    { app: 'frontrow', icon: 'frontrow', label: S.frontRow, target: 'frontrow' },
    { app: 'timemachine', icon: 'timemachine', label: S.timeMachine, target: 'timemachine' },
    { app: 'prefs', icon: 'prefs', label: S.prefs, target: 'prefs' },
  ];
  /** The doors drawn in extras.ts, loaded the first time one opens. */
  async function door(kind: string) {
    const x = await import('./extras');
    if (kind === 'timemachine') x.timeMachine(ctx);
    else if (kind === 'frontrow') x.frontRow(ctx);
    else if (kind === 'dashboard') x.dashboard(ctx, MAC_YEAR);
    else x.spotlight(ctx, root.querySelector('.m-spot') as HTMLElement);
  }
  root.querySelector('.m-spot')!.addEventListener('click', () => { closeMenus(); closeStack(); door('spotlight'); });
  // Cmd+Space (Ctrl+Space too) for Spotlight, F12 for Dashboard
  addEventListener('keydown', (e) => {
    if (e.key === ' ' && (e.metaKey || e.ctrlKey) && !e.altKey) { e.preventDefault(); open('spotlight'); }
    else if (e.key === 'F12' && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); open('dashboard'); }
  });
  function renderDock() {
    const running = new Set(wm.list().map((w) => appOf(w.id)));
    const mins = wm.list().filter((w) => w.minimized);
    const tile = (attrs: string, icon: string, label: string, on = false) => `<button type="button" class="md-i${on ? ' run' : ''}" ${attrs} aria-label="${esc(label)}"><span class="md-l">${esc(label)}</span>${micon(icon, 128)}</button>`;
    const tiles = [
      ...DOCK.map((d) => tile(`data-app="${d.app}" data-t="${d.target}"`, d.icon, d.label, running.has(d.app))),
      '<i class="md-sep" aria-hidden="true"></i>',
      tile('data-app="stack" data-stack="1" aria-haspopup="menu"', 'projects', S.projects),
      tile(`data-app="cv" data-t="preview:cv"`, 'pdf', S.cv, running.has('cv')),
      ...mins.map((w) => tile(`data-min="${esc(w.id)}"`, w.opts.icon, w.opts.title)),
      tile('data-app="trash" data-t="finder:trash"', 'trash', S.trash),
    ];
    dock.innerHTML = tiles.join('');
    dock.style.setProperty('--n', String(tiles.length));
    measureRest();
    if (amp > 0) paint();
  }
  function bounce(app: string) {
    if (!app || calm()) return;
    dock.querySelector<HTMLElement>(`[data-app="${app}"] img`)?.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-22px)', offset: 0.3 }, { transform: 'translateY(0)', offset: 0.6 }, { transform: 'translateY(-8px)', offset: 0.8 }, { transform: 'translateY(0)' }], { duration: 700, easing: 'ease-out' });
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
  const dockEl = root.querySelector('.m-dock') as HTMLElement;
  dockEl.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && amp === 0) measureRest(); });
  dockEl.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; inside = true; px = e.clientX; wake(); });
  dockEl.addEventListener('pointerleave', () => { inside = false; wake(); });
  addEventListener('resize', () => { measureRest(); if (amp > 0) paint(); });
  dock.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.md-i');
    if (!b) return;
    if (b.dataset.stack) { stack(b); return; }
    const mid = b.dataset.min;
    if (mid) { const w = wm.get(mid); if (w) wm.restore(w); return; }
    const app = b.dataset.app!;
    const own = wm.list().filter((w) => appOf(w.id) === app);
    if (own.length) { own.forEach((w) => w.minimized && wm.restore(w)); own[own.length - 1].focus(); return; }
    open(b.dataset.t!);
  });

  // ---------- the stack of projects: a fan above the Dock (a grid on a phone) ----------
  function stack(from: HTMLElement) {
    if (root.querySelector('.m-stack')) { closeStack(); return; }
    const order = [...recent(), ...D.shelves.flatMap((s) => s.slugs)].filter((s, i, a) => a.indexOf(s) === i && bySlug(s));
    const grid = innerWidth < 700;
    const list = order.slice(0, grid ? 12 : 9).map((s) => bySlug(s)!);
    const el = document.createElement('div');
    el.className = `m-stack${grid ? ' grid' : ''}`;
    el.setAttribute('role', 'menu');
    el.innerHTML = `${list.map((p, k) => `<button type="button" role="menuitem" class="ms-i" data-t="project:${esc(p.slug)}" style="--k:${k}"><span class="ms-l">${esc(p.name)}</span>${micon(p.icon, 56)}</button>`).join('')}<button type="button" role="menuitem" class="ms-more" data-t="finder:projects" style="--k:${list.length}">${esc(S.stackMore(D.projects.length))} ›</button>`;
    root.appendChild(el);
    const r = from.getBoundingClientRect();
    el.style.left = `${grid ? 8 : Math.round(r.left + r.width / 2)}px`;
    el.style.bottom = `${Math.round(innerHeight - r.top + 14)}px`;
    // the icons spring out of the Dock one after the other
    if (!calm()) el.querySelectorAll<HTMLElement>('.ms-i, .ms-more').forEach((b, k) => b.animate([{ opacity: 0, translate: `0 ${(k + 1) * 26}px` }, { opacity: 1, translate: '0 0' }], { duration: 240 + k * 22, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }));
    el.addEventListener('click', (e) => { const t = (e.target as HTMLElement).closest<HTMLElement>('[data-t]')?.dataset.t; if (t) { closeStack(); open(t); } });
    setTimeout(() => (el.querySelector('.ms-i') as HTMLElement | null)?.focus({ preventScroll: true }), 30);
  }
  function closeStack() { root.querySelector('.m-stack')?.remove(); }

  // ---------- the menus ----------
  let openMenu: { el: HTMLElement; btn: HTMLElement } | null = null;
  const closeMenus = () => { root.querySelectorAll('.m-menu').forEach((m) => m.remove()); openMenu?.btn.classList.remove('open'); openMenu = null; };
  function buildMenu(items: MenuItem[], x: number, y: number, btn: HTMLElement | null, level = 0): HTMLElement {
    const m = document.createElement('div');
    m.className = 'm-menu';
    m.setAttribute('role', 'menu');
    m.dataset.level = String(level);
    m.innerHTML = items.map((it, i) => it.sep ? '<hr>' : `<button type="button" role="menuitem" class="m-it${it.sub ? ' has-sub' : ''}" data-i="${i}"${it.disabled ? ' disabled' : ''}><span>${it.check ? '✓ ' : ''}${esc(it.label)}</span>${it.key ? `<kbd>${esc(it.key)}</kbd>` : ''}${it.sub ? '<i>▸</i>' : ''}</button>`).join('');
    root.appendChild(m);
    const w = m.offsetWidth, h = m.offsetHeight;
    m.style.left = `${Math.max(0, Math.min(innerWidth - w - 4, x))}px`;
    m.style.top = `${Math.max(22, Math.min(innerHeight - h - 4, y))}px`;
    m.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('.m-it');
      if (!b || (b as HTMLButtonElement).disabled) return;
      const it = items[Number(b.dataset.i)];
      if (it.sub) { openSub(b, it.sub, level); return; }
      closeMenus();
      it.action?.();
    });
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
    return m;
  }
  function openSub(b: HTMLElement, sub: MenuItem[], level: number) {
    root.querySelectorAll<HTMLElement>('.m-menu').forEach((x) => { if (Number(x.dataset.level) > level) x.remove(); });
    const r = b.getBoundingClientRect();
    const m = buildMenu(sub, r.right - 2, r.top - 4, null, level + 1);
    if (r.right + m.offsetWidth > innerWidth) m.style.left = `${Math.max(0, r.left - m.offsetWidth + 2)}px`;
  }
  function showMenu(btn: HTMLElement) {
    closeMenus();
    closeStack();
    const r = btn.getBoundingClientRect();
    const m = buildMenu(menuFor(btn.dataset.m!), r.left, r.bottom, btn);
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
    if (openMenu && !t.closest('.m-menu, .m-bar')) closeMenus();
    if (root.querySelector('.m-stack') && !t.closest('.m-stack, [data-stack]')) closeStack();
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.querySelector('.m-stack')) { closeStack(); } });

  function menuFor(id: string): MenuItem[] {
    const act = wm.active;
    const finderFront = !act || act.id === 'finder';
    if (id === 'apple') {
      const rec = recent().slice(0, 8).map((s) => bySlug(s)!);
      return [
        { label: S.about, action: () => open('about') },
        { sep: true },
        { label: S.update, disabled: true },
        { label: S.prefsDots, action: () => open('prefs') },
        { sep: true },
        { label: S.recent, sub: rec.length ? [{ label: S.recentProjects, disabled: true }, ...rec.map((p) => ({ label: p.name, action: () => open(`project:${p.slug}`) }))] : [{ label: S.noRecent, disabled: true }] },
        { sep: true },
        { label: S.forceQuit, disabled: true },
        { sep: true },
        { label: S.sleep, disabled: true },
        { label: S.restart, action: () => restart() },
        { label: S.shutdown, action: () => restart() },
        { sep: true },
        { label: S.logout(D.person.name.split(' ')[0]), action: () => logout() },
      ];
    }
    if (id === 'mc') {
      const inv = wheelSign() < 0;
      return [
        { label: S.mcInvert, check: inv, action: () => { try { localStorage.setItem('mmc-mac-mc', inv ? 'normal' : 'invert'); } catch {} paintMc(); tone(inv ? 520 : 780, 0.07, { vol: 0.04 }); } },
        { label: S.mcSmooth, check: true, disabled: true },
        { sep: true },
        { label: S.mcAbout, action: () => open('project:mousecraft') },
      ];
    }
    if (id === 'app') {
      const app = act ? act.opts.app : S.finder;
      return finderFront
        ? [{ label: `${D.lang === 'fr' ? 'À propos du' : 'About'} Finder`, action: () => open('about') }, { sep: true }, { label: S.emptyTrashDo, disabled: true }]
        : [{ label: `${D.lang === 'fr' ? 'Quitter' : 'Quit'} ${app}`, action: () => wm.list().filter((w) => w.opts.app === app).forEach((w) => w.close()) }];
    }
    const k = Number(id);
    if (k === 0) return [
      { label: S.newWin, action: () => open('finder:projects') },
      { label: S.close, disabled: !act, action: () => act?.close() },
      { sep: true },
      { label: S.quickLook, key: D.lang === 'fr' ? 'Espace' : 'Space', disabled: !(act?.id === 'finder'), action: () => act?.el.dispatchEvent(new CustomEvent('mac-ql')) },
    ];
    if (k === 1) return [{ label: S.undo, disabled: true }, { sep: true }, { label: S.cut, disabled: true }, { label: S.copy, disabled: true }, { label: S.paste, disabled: true }, { label: S.all, disabled: true }];
    if (k === 2) {
      const view = (v: string) => () => { const f = wm.get('finder') ?? openFinder(ctx, 'projects'); f?.el.dispatchEvent(new CustomEvent('mac-view', { detail: v })); f?.focus(); };
      return [{ label: S.asIcons, action: view('icons') }, { label: S.asList, action: view('list') }, { label: S.asFlow, action: view('flow') }];
    }
    if (k === 3) return [
      { label: S.computer, action: () => open('finder:hd') },
      { label: S.projects, action: () => open('finder:projects') },
      { label: S.documents, action: () => open('finder:docs') },
      { label: S.applications, action: () => open('finder:apps') },
    ];
    if (k === 4) return [
      { label: S.minimize, disabled: !act || !!act.opts.panel, action: () => act && wm.minimize(act) },
      { label: S.zoom, disabled: !act || !!act.opts.panel, action: () => act && wm.zoom(act) },
      ...(wm.list().length ? [{ sep: true }] : []),
      ...wm.list().map((w) => ({ label: w.opts.title || w.opts.app, check: w === act, action: () => (w.minimized ? wm.restore(w) : w.focus()) })),
    ];
    return [
      { label: S.help, action: () => open('profile') },
      { label: S.replay, action: () => welcome(root, S) },
      { label: S.contact, action: () => open('mail') },
    ];
  }

  // ---------- the desktop icons ----------
  const desk = root.querySelector('.m-desk') as HTMLElement;
  desk.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.m-dicon');
    desk.querySelectorAll('.m-dicon').forEach((x) => x.classList.toggle('sel', x === b));
    if (b && coarse()) open(b.dataset.t!);
  });
  desk.addEventListener('dblclick', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('.m-dicon'); if (b && !coarse()) open(b.dataset.t!); });
  desk.addEventListener('keydown', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('.m-dicon'); if (b && e.key === 'Enter') open(b.dataset.t!); });
  // A click anywhere else (the wallpaper, a window, the Dock) lets go of the selected icon, as on a Mac.
  root.addEventListener('pointerdown', (e) => {
    if (!(e.target as HTMLElement).closest('.m-dicon')) desk.querySelectorAll('.m-dicon.sel').forEach((x) => x.classList.remove('sel'));
  });

  // ---------- restart, log out, travel ----------
  async function restart() {
    closeMenus();
    const { runBootManager } = await import('../bootmgr');
    runBootManager('mac');
  }
  function logout() {
    noise(0.3, { vol: 0.03, freq: 900 });
    try { sessionStorage.removeItem('mmc-mac-session'); } catch {}
    root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm() ? 1 : 500, fill: 'forwards' }).finished.then(() => location.reload());
  }
  async function travel(to: 'xp' | 'console', o: { path?: string; icon?: string; year?: number; launch?: boolean } = {}) {
    closeMenus();
    const { timeTunnel } = await import('../tunnel');
    const name = SYSTEMS.find((s) => s.id === to)!.name[D.lang];
    const year = o.year ?? yearOf(to);
    await timeTunnel({
      from: MAC_YEAR, to: year,
      behind: [root],
      icon: o.icon,
      label: S.tunnelTo(name, MAC_YEAR, year),
    });
    bootInto(to, { resume: true, path: o.path, launch: o.launch ?? !!o.path });
  }

  renderDock();
  sync();
  if (first && !calm()) root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'ease-out' });

  // ---------- where this address leads ----------
  const L = D.paths;
  const m = /^\/(?:projets|projects)\/([^/]+)\/$/.exec(startPath);
  if (m && bySlug(m[1])) open(`project:${m[1]}`);
  else if (startPath === L.library) open('finder:projects');
  else if (startPath === L.media) open('prefs:desktop');
  else if (startPath === L.profile) open('profile');
  else if (first) open('finder:projects');
}
