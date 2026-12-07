// Shared console behaviours: clock, sound buttons, quick menu, copy-to-clipboard, curtain launch, modal focus, gamepad,
// scroll reveals and the way back to the console.
import { svg } from '../lib/icons';
import { isMuted, setMuted, sfx, unlock, warmConsole } from './sound';
import { gpc, refuseStats, statsRefused } from './stats';

export const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T | null;
export const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as T[];
/** Reduced motion: the system setting, or « Animations réduites » in Settings (html.calm, set before first paint). */
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
/** Browser / OS shortcuts (Alt+←, Cmd+Enter…) are never console input. */
export const withModifier = (e: KeyboardEvent) => e.altKey || e.metaKey || e.ctrlKey;
const visible = (el: HTMLElement) => !el.hidden && el.getClientRects().length > 0;
export const focusables = (root: ParentNode) =>
  $$<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])', root).filter(visible);

/**
 * Make everything outside `el` inert while it is open (focus, clicks and screen readers stay inside),
 * and give focus back to whatever had it when released.
 */
export function modal(el: HTMLElement, keep: Element[] = []) {
  const prev = document.activeElement as HTMLElement | null;
  const off = [...document.body.children].filter(
    (c) => c !== el && !c.contains(el) && !keep.includes(c) && c.tagName !== 'SCRIPT' && !(c as HTMLElement).inert,
  ) as HTMLElement[];
  off.forEach((c) => (c.inert = true));
  return (restore = true) => {
    off.forEach((c) => (c.inert = false));
    if (restore && prev && prev.isConnected && prev !== document.body) prev.focus({ preventScroll: true });
  };
}

export function clock(lang: string) {
  const fmtT = new Intl.DateTimeFormat(lang, { hour: '2-digit', minute: '2-digit' });
  const fmtD = new Intl.DateTimeFormat(lang, { weekday: 'long', day: 'numeric', month: 'long' });
  const tick = () => {
    const now = new Date();
    $$('[data-clock]').forEach((e) => (e.textContent = fmtT.format(now)));
    $$('[data-date]').forEach((e) => (e.textContent = fmtD.format(now)));
  };
  tick();
  setInterval(tick, 15000);
}

/** Polite screen-reader announcement (the region exists before the text changes, so it is read). */
export function announce(text: string) {
  let r = $('#sr-live');
  if (!r) {
    r = document.createElement('div');
    r.id = 'sr-live'; r.className = 'sr-only';
    r.setAttribute('role', 'status'); r.setAttribute('aria-live', 'polite');
    document.body.appendChild(r);
  }
  r.textContent = '';
  setTimeout(() => (r!.textContent = text), 60);
}

/** Sound on/off: the icon and aria-pressed carry the state (no notification). */
export function soundButtons() {
  const sync = () => $$('[data-sound]').forEach((b) => b.setAttribute('aria-pressed', String(!isMuted())));
  sync();
  warmConsole();
  $$('[data-sound]').forEach((b) =>
    b.addEventListener('click', () => {
      unlock();
      setMuted(!isMuted());
      sync();
      if (!isMuted()) { warmConsole(); sfx.ok(); }
    }),
  );
}

/** Copy to clipboard: the card itself says "copied" for a moment (no notification). */
export function copyButtons(copied: string) {
  $$('[data-copy]').forEach((b) => {
    const label = b.querySelector('small');
    const base = label?.textContent ?? '';
    let timer = 0;
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy || ''); } catch { location.href = `mailto:${b.dataset.copy}`; return; }
      unlock(); sfx.ok();
      b.classList.add('done');
      if (label) label.textContent = copied;
      announce(copied);
      clearTimeout(timer);
      timer = window.setTimeout(() => { b.classList.toggle('done', false); if (label) label.textContent = base; }, 2200);
    });
  });
}

/** Back to the console: a real history step when we came from it (keeps its state), else a plain navigation. */
export function goHome(home: string) {
  let fromHome = false;
  try { fromHome = !!document.referrer && new URL(document.referrer).origin === location.origin && new URL(document.referrer).pathname === home; } catch {}
  if (fromHome && history.length > 1) history.back();
  else location.href = home;
}

/** Reveal .reveal blocks as they scroll into view. */
export function revealOnScroll() {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { threshold: 0, rootMargin: '0px 0px -4% 0px' });
  $$('.reveal').forEach((x) => io.observe(x));
}

/** After an in-page jump (#projets, #profil…), move focus to that section so Tab continues from there. */
export function focusSection(hash: string) {
  const target = hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
  if (!target) return;
  if (target.id === 'console') { ($('[data-row] [tabindex="0"]') as HTMLElement | null)?.focus({ preventScroll: true }); return; }
  const h = (target.querySelector('h2') as HTMLElement | null) ?? target;
  if (!h.hasAttribute('tabindex')) h.tabIndex = -1;
  h.focus({ preventScroll: true });
}

export function quickMenu() {
  const panel = $('[data-qm-panel]');
  const dim = $('[data-qm-dim]');
  const triggers = $$('[data-qm]');
  if (!panel || !dim) return { toggle: () => {}, isOpen: () => false, close: () => {} };
  let open = false;
  let release: ((restore?: boolean) => void) | null = null;
  const show = () => {
    if (open) return;
    open = true;
    release = modal(panel, [dim]);
    panel.hidden = false;
    triggers.forEach((b) => b.setAttribute('aria-expanded', 'true'));
    requestAnimationFrame(() => { panel.classList.add('on'); dim.classList.add('on'); });
    // the quick menu is the PS5's control center, and sounds like it
    unlock(); sfx.ccOpen();
    setTimeout(() => focusables(panel)[0]?.focus({ preventScroll: true }), 60);
  };
  const close = (restore = true, sound = true) => {
    if (!open) return;
    open = false;
    panel.classList.remove('on'); dim.classList.remove('on');
    triggers.forEach((b) => b.setAttribute('aria-expanded', 'false'));
    if (sound) sfx.ccClose();
    setTimeout(() => { if (!open) panel.hidden = true; }, 500);
    release?.(restore); release = null;
  };
  triggers.forEach((b) => { b.setAttribute('aria-expanded', 'false'); b.addEventListener('click', () => (open ? close() : show())); });
  // Search or Settings opened from the menu: the menu steps aside first (one dialog at a time), quietly, under their sound.
  addEventListener('mmc-overlay', () => close(false, false));
  // In-page items: close, jump, then focus the section instead of handing focus back to the menu button.
  $$<HTMLAnchorElement>('a[data-qm-close]', panel).forEach((a) =>
    a.addEventListener('click', () => { close(false); setTimeout(() => focusSection(a.hash), 0); }),
  );
  $$('button[data-qm-close]', panel).forEach((b) => b.addEventListener('click', () => close()));
  dim.addEventListener('click', () => close());
  // D-pad style moves inside the menu: ←/→ walk the items, ↑/↓ jump between the cards and the icon row.
  panel.addEventListener('keydown', (e) => {
    if (withModifier(e) || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const items = focusables(panel);
    const a = document.activeElement as HTMLElement;
    const i = items.indexOf(a);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const n = items[(i + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length];
      n?.focus({ preventScroll: true }); sfx.move();
    } else {
      const group = e.key === 'ArrowDown' ? '.qm-icons' : '.qm-cards';
      const first = focusables($(group, panel) ?? panel)[0];
      if (first && !first.parentElement?.contains(a)) { first.focus({ preventScroll: true }); sfx.move(); }
    }
  });
  return { toggle: () => (open ? close() : show()), isOpen: () => open, close: () => close() };
}

/**
 * The profile pill's menu (top bar, every page): profile, CV, email, LinkedIn, « Changer de visiteur ». It opens
 * under the pill and closes on Escape, a click outside, Tab, a choice, or another panel opening.
 */
export function profileMenu() {
  const btn = $<HTMLButtonElement>('[data-pp-btn]');
  const menu = $('[data-pp-menu]');
  if (!btn || !menu) return { close: () => {}, isOpen: () => false };
  const items = () => $$<HTMLElement>('a[role="menuitem"]', menu);
  // The visitor chosen at the intro or on XP's welcome screen, named under « Changer de visiteur ».
  const v = $('[data-visitor]', menu);
  const now = $('[data-visitor-now]', menu);
  try {
    const id = localStorage.getItem('mmc-visitor');
    const names = JSON.parse(v?.dataset.visitors || '{}') as Record<string, string>;
    if (id && names[id] && now) now.textContent = names[id];
  } catch {}
  let open = false;
  const outside = (e: Event) => { if (!menu.contains(e.target as Node) && !btn.contains(e.target as Node)) close(false); };
  const show = () => {
    if (open) return;
    dispatchEvent(new CustomEvent('mmc-overlay'));
    open = true;
    menu.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    unlock(); sfx.open();
    document.addEventListener('pointerdown', outside, true);
    setTimeout(() => items()[0]?.focus({ preventScroll: true }), 30);
  };
  const close = (restore = true) => {
    if (!open) return;
    open = false;
    menu.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    sfx.back();
    document.removeEventListener('pointerdown', outside, true);
    if (restore) btn.focus({ preventScroll: true });
  };
  btn.addEventListener('click', () => (open ? close() : show()));
  addEventListener('mmc-overlay', () => close(false));
  menu.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('a')) close(false); });
  menu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === 'Menu' || e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === 'Tab') { close(false); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault(); e.stopPropagation();
    const list = items();
    const i = list.indexOf(document.activeElement as HTMLElement);
    list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus({ preventScroll: true });
    sfx.move();
  });
  return { close, isOpen: () => open };
}

/** Black curtain + sound, then navigate (the destination page plays its own title animation). */
export function launch(href: string) {
  unlock(); sfx.ok();
  try { sessionStorage.setItem('mmc-launch', String(Date.now())); } catch {}
  const c = $('#curtain');
  if (!c || reduced()) { location.href = href; return; }
  c.classList.add('on');
  setTimeout(() => (location.href = href), 360);
}
window.addEventListener('pageshow', (e) => { if (e.persisted) $('#curtain')?.classList.remove('on'); });

/**
 * Game controllers on every page: D-pad / left stick → arrows, A → Enter, B → Escape, Start/Options → quick menu.
 * Presses are replayed as keyboard events on the focused element, so every screen handles them like keys;
 * A then activates the focused button or link and B closes an open dialog when no screen took the key.
 */
let padStarted = false;
export function gamepad() {
  if (padStarted || !('getGamepads' in navigator)) return;
  padStarted = true;
  let raf = 0;
  let held: Record<string, number> = {};
  const press = (key: string) => {
    const t = (document.activeElement as HTMLElement | null) ?? document.body;
    const ev = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    t.dispatchEvent(ev);
    if (ev.defaultPrevented) return;
    if (key === 'Enter' && t !== document.body && t.matches('a[href], button, [role="button"], summary')) t.click();
    else if (key === 'Escape') $<HTMLDialogElement>('dialog[open]')?.close();
  };
  const fire = (key: string, down: boolean, now: number) => {
    if (!down) { delete held[key]; return; }
    const t = held[key];
    const repeats = key.startsWith('Arrow');
    if (t === undefined) { held[key] = now + 380; press(key); }
    else if (repeats && now > t) { held[key] = now + 120; press(key); }
  };
  const loop = (now: number) => {
    const pad = [...navigator.getGamepads()].find(Boolean);
    if (!pad) { raf = 0; held = {}; return; }
    if (document.hidden) { held = {}; raf = requestAnimationFrame(loop); return; }
    const b = (i: number) => !!pad.buttons[i]?.pressed;
    const ax = pad.axes[0] ?? 0, ay = pad.axes[1] ?? 0;
    // The stick picks its dominant axis, so a diagonal never fires two directions.
    const horiz = Math.abs(ax) >= Math.abs(ay);
    fire('ArrowLeft', b(14) || (horiz && ax < -0.6), now);
    fire('ArrowRight', b(15) || (horiz && ax > 0.6), now);
    fire('ArrowUp', b(12) || (!horiz && ay < -0.6), now);
    fire('ArrowDown', b(13) || (!horiz && ay > 0.6), now);
    fire('Enter', b(0), now);
    fire('Escape', b(1), now);
    fire('Menu', b(9) || b(16), now);
    raf = requestAnimationFrame(loop);
  };
  const start = () => { if (!raf) raf = requestAnimationFrame(loop); };
  window.addEventListener('gamepadconnected', start);
  if ([...navigator.getGamepads()].some(Boolean)) start();
}

/* ---------- Search and Settings (top bar magnifier and gear, on every screen) ---------- */

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const escHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
type Panel = { open: () => void; close: (restore?: boolean) => void; isOpen: () => boolean };
const noPanel: Panel = { open: () => {}, close: () => {}, isOpen: () => false };

/** A Search or Settings dialog is up (page key handlers leave the keys to it). */
export const overlayOpen = () => !!document.querySelector('[data-search]:not([hidden]), [data-settings]:not([hidden]), [data-pp-menu]:not([hidden])');

/** Shared open / close for a full-screen system panel: one at a time, focus kept inside, given back on close. */
function panel(el: HTMLElement, first: () => HTMLElement | null | undefined): Panel {
  let release: ((restore?: boolean) => void) | null = null;
  let open = false;
  const api: Panel = {
    isOpen: () => open,
    open: () => {
      if (open) return;
      dispatchEvent(new CustomEvent('mmc-overlay'));
      open = true;
      el.hidden = false;
      release = modal(el);
      requestAnimationFrame(() => el.classList.add('on'));
      unlock(); sfx.open();
      setTimeout(() => first()?.focus({ preventScroll: true }), 40);
    },
    close: (restore = true) => {
      if (!open) return;
      open = false;
      el.classList.remove('on');
      sfx.back();
      setTimeout(() => { if (!open) el.hidden = true; }, reduced() ? 0 : 260);
      release?.(restore); release = null;
    },
  };
  addEventListener('mmc-overlay', () => { if (open) api.close(false); });
  // Click on the dimmed backdrop closes; Escape / B closes; the page underneath never sees these keys.
  el.addEventListener('click', (e) => { if (e.target === el) api.close(); });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === 'Menu') { e.preventDefault(); e.stopPropagation(); api.close(); }
  });
  return api;
}

/** Moves focus up / down through a list of rows (D-pad in a panel). */
function rowKeys(e: KeyboardEvent, rows: HTMLElement[], before?: HTMLElement) {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const a = document.activeElement as HTMLElement;
  const i = rows.indexOf(a);
  e.preventDefault();
  if (e.key === 'ArrowDown') { const n = rows[i + 1] ?? (i < 0 ? rows[0] : null); if (n) { n.focus(); n.scrollIntoView({ block: 'nearest' }); sfx.move(); } }
  else if (i > 0) { rows[i - 1].focus(); rows[i - 1].scrollIntoView({ block: 'nearest' }); sfx.move(); }
  else if (i === 0 && before) { before.focus(); sfx.move(); }
}

export function searchPanel(): Panel {
  const el = $('[data-search]');
  const raw = $('[data-search-data]');
  const input = $<HTMLInputElement>('[data-search-input]');
  const out = $('[data-search-results]');
  if (!el || !raw || !input || !out) return noPanel;
  type R = { n: string; h: string; i?: string; k: string; s: string };
  const D = JSON.parse(raw.textContent || '{}') as { items: R[]; pages: R[]; empty: string; games: string; screens: string };
  const index = (list: R[]) => list.map((r) => ({ r, t: norm(r.s) }));
  const games = index(D.items), pages = index(D.pages);
  const row = (r: R) =>
    `<a class="sr" href="${r.h}">${r.i ? `<img src="${r.i}" width="48" height="48" alt="" loading="lazy" decoding="async">` : `<span class="sr-ic">${svg('grid')}</span>`}<span class="sr-t"><b>${escHtml(r.n)}</b><small>${escHtml(r.k)}</small></span></a>`;
  const render = () => {
    const words = norm(input.value).split(/\s+/).filter(Boolean);
    const hit = (x: { t: string }) => words.every((w) => x.t.includes(w));
    const g = games.filter(hit).map((x) => x.r), p = pages.filter(hit).map((x) => x.r);
    out.innerHTML =
      (p.length ? `<h3>${escHtml(D.screens)}</h3>${p.map(row).join('')}` : '') +
      (g.length ? `<h3>${escHtml(D.games)} · ${g.length}</h3>${g.map(row).join('')}` : '') +
      (!p.length && !g.length ? `<p class="sr-empty">${escHtml(D.empty)}</p>` : '');
  };
  const api = panel(el, () => input);
  const open = api.open;
  /** `q`: a word to search right away (a skill pill on the profile: « Flutter » lists the projects built with it). */
  const openWith = (q = '') => { input.value = q; render(); open(); };
  api.open = () => openWith();
  input.addEventListener('input', render);
  el.addEventListener('keydown', (e) => {
    if (withModifier(e)) return;
    const rows = $$<HTMLElement>('.sr', out);
    if (e.key === 'Enter' && document.activeElement === input && rows[0]) { e.preventDefault(); rows[0].click(); return; }
    rowKeys(e, rows, input);
  });
  $$('[data-search-open]').forEach((b) => b.addEventListener('click', () => openWith(b.dataset.searchOpen)));
  // « / » opens the search from anywhere, as on desktop apps (never while typing).
  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || withModifier(e) || overlayOpen() || $('#intro')) return;
    const a = document.activeElement as HTMLElement | null;
    if (a && /input|textarea|select/i.test(a.tagName)) return;
    e.preventDefault(); api.open();
  });
  return api;
}

export const trailersOn = () => { try { return localStorage.getItem('mmc-trailer') !== '0'; } catch { return true; } };

export function settingsPanel(): Panel {
  const el = $('[data-settings]');
  if (!el) return noPanel;
  const html = document.documentElement;
  const store = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch {} };
  const rows = () => focusables(el).filter((x) => x.matches('.set-row, [data-settings-close]'));
  const api = panel(el, () => $('.set-row', el));
  const sync = () => {
    $$('[data-set="calm"]', el).forEach((b) => b.setAttribute('aria-pressed', String(html.classList.contains('calm'))));
    $$('[data-set="trailer"]', el).forEach((b) => b.setAttribute('aria-pressed', String(trailersOn())));
    // the audience measurement: on unless refused here or in the terms; Global Privacy Control turns it off for good
    $$<HTMLButtonElement>('[data-set="stats"]', el).forEach((b) => {
      b.setAttribute('aria-pressed', String(!statsRefused() && !gpc()));
      b.disabled = gpc();
      const sub = $('[data-stats-sub]', b);
      if (sub && gpc()) sub.textContent = b.dataset.gpc || '';
    });
  };
  sync();
  $$<HTMLButtonElement>('[data-set]', el).forEach((b) =>
    b.addEventListener('click', () => {
      unlock();
      if (b.dataset.set === 'calm') { const on = !html.classList.contains('calm'); html.classList.toggle('calm', on); store('mmc-calm', on ? '1' : null); }
      if (b.dataset.set === 'trailer') { const on = !trailersOn(); store('mmc-trailer', on ? null : '0'); dispatchEvent(new CustomEvent('mmc-trailer', { detail: on })); }
      if (b.dataset.set === 'stats') refuseStats(!statsRefused());
      sfx.move(); sync();
    }),
  );
  // Saved data: a first press arms the button, a second one clears the game progress, then the page reloads.
  const reset = $<HTMLButtonElement>('[data-reset]', el);
  const label = $('[data-reset-label]', el);
  let armed = 0;
  reset?.addEventListener('click', () => {
    unlock();
    if (armed === 0) { armed = 1; reset.classList.add('warn'); if (label) label.textContent = reset.dataset.l1 || ''; sfx.move(); return; }
    if (armed === 1) {
      armed = 2;
      try { ['mmc-progress', 'mmc-mg'].forEach((k) => localStorage.removeItem(k)); sessionStorage.removeItem('mmc-splashed'); } catch {}
      reset.classList.remove('warn');
      if (label) label.textContent = reset.dataset.l2 || '';
      announce(reset.dataset.l2 || '');
      sfx.ok();
      setTimeout(() => location.reload(), 900);
    }
  });
  reset?.addEventListener('blur', () => { if (armed === 1) { armed = 0; reset.classList.remove('warn'); if (label) label.textContent = reset.dataset.l0 || ''; } });
  el.addEventListener('keydown', (e) => { if (!withModifier(e)) rowKeys(e, rows()); });
  $$('[data-settings-open]').forEach((b) => b.addEventListener('click', () => api.open()));
  $$('[data-settings-close]', el).forEach((b) => b.addEventListener('click', () => api.close()));
  return api;
}

/** Rest mode (home): after a few idle minutes the screen dims to a large clock; any input wakes it up. */
export function restMode(text: string, after = 180000) {
  let t = 0;
  let el: HTMLElement | null = null;
  const wake = () => {
    if (el) { const e = el; el = null; e.classList.remove('on'); setTimeout(() => e.remove(), 500); }
    clearTimeout(t);
    t = window.setTimeout(sleep, after);
  };
  const sleep = () => {
    if (el || document.hidden || document.querySelector('.cine, #intro, dialog[open]') || overlayOpen()) { wake(); return; }
    el = document.createElement('div');
    el.className = 'rest';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="rest-in"><div class="t" data-clock></div><div class="d" data-date></div><p></p></div>';
    (el.querySelector('p') as HTMLElement).textContent = text;
    document.body.appendChild(el);
    const fmtT = new Intl.DateTimeFormat(document.documentElement.lang || 'fr', { hour: '2-digit', minute: '2-digit' });
    const fmtD = new Intl.DateTimeFormat(document.documentElement.lang || 'fr', { weekday: 'long', day: 'numeric', month: 'long' });
    (el.querySelector('.t') as HTMLElement).textContent = fmtT.format(new Date());
    (el.querySelector('.d') as HTMLElement).textContent = fmtD.format(new Date());
    requestAnimationFrame(() => el?.classList.add('on'));
  };
  ['keydown', 'pointerdown', 'pointermove', 'wheel', 'touchstart', 'scroll'].forEach((ev) => addEventListener(ev, wake, { passive: true, capture: true }));
  wake();
}
