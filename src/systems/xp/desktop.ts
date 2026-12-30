// The desktop: wallpaper, the same icons for every visitor (free positions on a grid, kept between visits, the
// Recycle Bin in the corner), lasso selection, drag and drop (a shortcut dropped on the Recycle Bin goes in it),
// double-click at the speed set in Mouse settings (or one click, from Folder Options), right-click menus,
// Properties, Rename, Delete, shortcut arrows, the hidden folder. Phones keep a simple grid and tap to open.
import { iconImg } from './icons';
import { popup, type MenuItem } from './menu';
import { getSet, onSet, zoom } from './settings';
import { xsnd } from './sounds';
import { wallpaperCss } from './wallpaper';
import { ED, era, MSG_ICON, P2P, upgradeLabel, V, WALL_KEY, YT_URL } from './win';
import type { Ctx } from './types';

export type DeskIcon = { id: string; label: string; icon: string; target: string; shortcut?: boolean; system?: boolean; ghost?: boolean; title?: string };

/** The doors to the other systems, stacked in the middle of the desktop in this order. */
export const DOORS = ['update', 'emu', 'hackintosh'];

/** The projects each logon profile sees first in « Mes projets » (the desktop itself is the same for everyone). */
export const PICKS: Record<string, string[]> = {
  recruiter: ['the-landlord', 'nightfarer-ledger', 'hang-on-kitty'],
  client: ['dar3d-boutique', 'dr-chami-sofien', 'bausch-lomb-africa-summit', 'workiversary'],
  dev: ['mmcai', 'the-landlord', 'cyber-cv'],
  player: ['tesa-fighting-league', 'hang-on-kitty', 'crimson-keep', 'guess-the-flag'],
};

/** The shelf each logon profile sees first in « Mes projets » and the Start menu (the recruiter: The Landlord). */
export const PROFILE_SHELF: Record<string, string> = { recruiter: 'landlord', client: 'clients', player: 'player', dev: 'home' };

/** A plain desktop: « Mes projets », the CV, a few shortcuts of the era, and in the middle the three doors to the
 * other systems, one under the other: Windows Update (the next Windows), ePS5e (the console), the Hackintosh (the
 * Mac). The Recycle Bin is added in its corner. Every other program is in the Start menu. */
export function desktopIcons(ctx: Ctx): DeskIcon[] {
  const { S } = ctx;
  const fr = ctx.D.lang === 'fr';
  const list: DeskIcon[] = [
    { id: 'projects', label: S.myProjects, icon: 'projects', target: 'folder:projects', system: true },
    { id: 'cv', label: S.cv, icon: 'pdf', target: 'cv' },
    { id: 'ie', label: S.ie, icon: 'ie', target: 'ie', shortcut: true },
    { id: 'msn', label: S.msn, icon: MSG_ICON, target: 'msn', shortcut: true },
    { id: 'youtube', label: 'YouTube', icon: 'youtube', target: `ie:${YT_URL}`, shortcut: true },
    { id: 'wmp', label: S.wmp, icon: 'wmp', target: 'wmp', shortcut: true },
    { id: 'winamp', label: S.winamp, icon: 'winamp', target: 'winamp', shortcut: true },
    { id: 'limewire', label: 'LimeWire', icon: 'limewire', target: 'p2p', shortcut: true },
    { id: 'utorrent', label: 'µTorrent', icon: 'utorrent', target: 'p2p', shortcut: true },
    // the doors (DOORS), the same on every version
    { id: 'update', label: 'Windows Update', icon: 'update', target: 'update', title: upgradeLabel(fr) },
    { id: 'emu', label: 'ePS5e', icon: 'emu', target: 'emu:auto', shortcut: true, title: fr ? 'Émulateur PS5 : la console de Mohamed' : 'PS5 emulator: Mohamed’s console' },
    { id: 'hackintosh', label: 'Hackintosh', icon: 'hackintosh', target: 'hackintosh', title: fr ? `macOS sur ce PC (${ED.mac.version})` : `macOS on this PC (${ED.mac.version})` },
  ].filter((d) => !(ERA_ONLY[d.id] && !ERA_ONLY[d.id].includes(V.id)));
  if (getSet().hidden || ctx.profile === 'admin') list.push({ id: 'secret', label: fr ? 'Dossier secret' : 'Secret folder', icon: 'folder', target: 'folder:secret', ghost: true });
  return list;
}

/** Shortcuts of an era: LimeWire left the desktops after Vista (µTorrent took its place, Facebook MSN's, and YouTube
 * came), Winamp after 7. */
const ERA_ONLY: Record<string, string[]> = { limewire: ['xp', 'vista'], utorrent: ['seven', 'eleven'], youtube: ['seven', 'eleven'], winamp: ['xp', 'vista', 'seven'] };

const touch = () => matchMedia('(hover: none)').matches;
const STEP_X = 84, STEP_Y = 84, X0 = 4, Y0 = 6;
const store = <T,>(k: string, fallback: T): T => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? fallback; } catch { return fallback; } };
const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export function createDesktop(root: HTMLElement, ctx: Ctx, hooks: { onBackground: () => void; onProperties: () => void }) {
  const { S, D } = ctx;
  const fr = D.lang === 'fr';
  const desk = document.createElement('div');
  desk.className = 'xp-desk';
  let wallId: string | null = null;
  try { wallId = localStorage.getItem(WALL_KEY); } catch {}
  desk.innerHTML = `<div class="xp-wall"></div><div class="xp-icons" role="listbox" aria-multiselectable="true" aria-label="${S.desktop}"></div><div class="xp-windows"></div>`;
  (desk.querySelector('.xp-wall') as HTMLElement).style.background = wallpaperCss(wallId);
  const grid = desk.querySelector('.xp-icons') as HTMLElement;
  const layer = desk.querySelector('.xp-windows') as HTMLElement;
  root.appendChild(desk);

  const posKey = V.xp ? `mmc-xp-pos5-${ctx.profile}` : `mmc-${V.id}-pos-${ctx.profile}`;
  const delKey = V.xp ? `mmc-xp-del4-${ctx.profile}` : `mmc-${V.id}-del-${ctx.profile}`;
  let positions: Record<string, [number, number]> = store(posKey, {});
  let deleted: string[] = store(delKey, []);
  const names: Record<string, string> = store('mmc-xp-names', {});
  const bin: DeskIcon = { id: 'bin', label: S.recycleBin, icon: 'binFull', target: 'bin', system: true };
  let icons: DeskIcon[] = [];
  const sel = new Set<HTMLElement>();
  const free = () => !touch() && innerWidth >= 700;

  const label = (d: DeskIcon) => {
    const l = names[d.id] ?? d.label;
    return getSet().hideExt ? l.replace(/\.(txt|pdf|doc|exe)$/i, '') : l;
  };

  const make = (d: DeskIcon) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `xp-ic${d.ghost ? ' ghost' : ''}`;
    b.setAttribute('role', 'option');
    b.dataset.target = d.target;
    b.dataset.id = d.id;
    b.innerHTML = `<span class="xp-ic-img">${iconImg(d.icon, 32)}${d.shortcut ? '<i class="xp-sc" aria-hidden="true"></i>' : ''}</span><span class="xp-ic-l"></span>`;
    (b.querySelector('.xp-ic-l') as HTMLElement).textContent = label(d);
    b.title = d.title ?? '';
    return b;
  };

  // ---------- layout: free grid positions (desktop) or a plain grid (phones) ----------
  // the grid's own box (Vista's Sidebar narrows it)
  const cols = () => Math.max(1, Math.floor(((grid.clientWidth || desk.clientWidth) - X0 * 2) / STEP_X));
  const rows = () => Math.max(1, Math.floor(((grid.clientHeight || desk.clientHeight) - Y0 * 2) / STEP_Y));
  const place = (b: HTMLElement, c: number, r: number) => { b.style.left = `${X0 + c * STEP_X}px`; b.style.top = `${Y0 + r * STEP_Y}px`; b.dataset.c = String(c); b.dataset.r = String(r); };
  function layout() {
    const isFree = free();
    grid.classList.toggle('free', isFree);
    const btns = [...grid.querySelectorAll<HTMLElement>('.xp-ic')];
    if (!isFree) { btns.forEach((b) => { b.style.left = b.style.top = ''; }); return; }
    const C = cols(), R = rows();
    const taken = new Set<string>();
    const k = (c: number, r: number) => `${c},${r}`;
    // the Recycle Bin keeps its corner unless moved
    const order = [...btns].sort((a, b) => Number(a.dataset.id === 'bin') - Number(b.dataset.id === 'bin'));
    // the doors share one step, the tallest of them (a label can take two lines)
    const doorStep = Math.max(STEP_Y, ...btns.filter((b) => DOORS.includes(b.dataset.id!)).map((b) => b.offsetHeight + 12));
    for (const b of order) {
      const id = b.dataset.id!;
      let p = positions[id];
      // the doors start in the middle of the screen, one under the other (each snaps to the grid once moved)
      const d = DOORS.indexOf(id);
      if (!p && d >= 0) {
        const W = grid.clientWidth || desk.clientWidth, Hh = grid.clientHeight || desk.clientHeight;
        const x = Math.round((W - b.offsetWidth) / 2), y = Math.round((Hh - doorStep * DOORS.length) / 2 + d * doorStep);
        const c = Math.round((x - X0) / STEP_X), r = Math.round((y - Y0) / STEP_Y);
        taken.add(k(c, r));
        b.style.left = `${x}px`; b.style.top = `${y}px`; b.dataset.c = String(c); b.dataset.r = String(r);
        continue;
      }
      if (!p && id === 'bin') p = [C - 1, R - 1];
      if (p && p[0] < C && p[1] < R && !taken.has(k(p[0], p[1]))) { taken.add(k(p[0], p[1])); place(b, p[0], p[1]); continue; }
      b.dataset.auto = '1';
    }
    let c = 0, r = 0;
    for (const b of order) {
      if (!b.dataset.auto) continue;
      delete b.dataset.auto;
      while (taken.has(k(c, r)) || (c === C - 1 && r === R - 1)) { r++; if (r >= R) { r = 0; c++; } }
      taken.add(k(c, r));
      place(b, c, r);
    }
  }
  function render() {
    icons = desktopIcons(ctx).filter((d) => !deleted.includes(d.id));
    grid.innerHTML = '';
    sel.clear();
    [...icons, bin].forEach((d) => grid.appendChild(make(d)));
    layout();
  }
  render();
  addEventListener('resize', () => layout());
  onSet((_, ch) => { if ('hidden' in ch || 'hideExt' in ch) render(); else if ('res' in ch || 'theme' in ch || 'autohide' in ch) requestAnimationFrame(layout); });

  const all = () => [...grid.querySelectorAll<HTMLElement>('.xp-ic')];
  const iconOf = (b: HTMLElement) => (b.dataset.id === 'bin' ? bin : icons.find((x) => x.id === b.dataset.id)!);
  function select(b: HTMLElement | null, add = false) {
    if (!add) { sel.forEach((x) => x.classList.remove('sel')); sel.clear(); }
    if (b) {
      if (add && sel.has(b)) { sel.delete(b); b.classList.remove('sel'); }
      else { sel.add(b); b.classList.add('sel'); }
      b.focus({ preventScroll: true });
      hooks.onBackground();
    }
    all().forEach((x) => x.setAttribute('aria-selected', String(sel.has(x))));
  }
  const open = (b: HTMLElement) => { const d = iconOf(b); if (d) ctx.open(d.target, { from: b }); };

  // ---------- clicks: custom double-click speed, one-click mode, touch ----------
  let lastClick = { el: null as HTMLElement | null, t: 0 };
  let drag: { icon: HTMLElement; start: { x: number; y: number }; els: HTMLElement[]; moved: boolean; origin: Map<HTMLElement, [number, number]> } | null = null;
  grid.addEventListener('pointerdown', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.xp-ic');
    if (!b || e.button !== 0) return;
    e.stopPropagation();
    if (!sel.has(b) || e.ctrlKey || e.metaKey) select(b, e.ctrlKey || e.metaKey);
    const els = [...sel];
    drag = { icon: b, start: { x: e.clientX, y: e.clientY }, els, moved: false, origin: new Map(els.map((x) => [x, [x.offsetLeft, x.offsetTop]])) };
    if (free()) grid.setPointerCapture(e.pointerId);
  });
  grid.addEventListener('pointermove', (e) => {
    if (!drag || !free()) return;
    const z = zoom();
    const dx = (e.clientX - drag.start.x) / z, dy = (e.clientY - drag.start.y) / z;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    drag.els.forEach((x) => { x.classList.add('dragging'); x.style.transform = `translate(${dx}px, ${dy}px)`; });
    const over = document.elementsFromPoint(e.clientX, e.clientY).find((x) => (x as HTMLElement).dataset?.id === 'bin' && !drag!.els.includes(x as HTMLElement)) as HTMLElement | undefined;
    grid.querySelector('[data-id="bin"]')?.classList.toggle('drop', !!over);
  });
  grid.addEventListener('pointerup', (e) => {
    const d = drag;
    drag = null;
    if (!d) return;
    const binEl = grid.querySelector<HTMLElement>('[data-id="bin"]');
    binEl?.classList.remove('drop');
    if (!d.moved) {
      // with the pointer captured, the release lands on the grid: the icon is the one pressed
      const b = d.icon;
      const now = performance.now();
      if (getSet().singleClick || touch()) open(b);
      else if (lastClick.el === b && now - lastClick.t < getSet().dblclick) { lastClick = { el: null, t: 0 }; open(b); }
      else lastClick = { el: b, t: now };
      return;
    }
    const overBin = binEl && document.elementsFromPoint(e.clientX, e.clientY).includes(binEl) && !d.els.includes(binEl);
    d.els.forEach((x) => { x.classList.remove('dragging'); x.style.transform = ''; });
    if (overBin) { trash(d.els); return; }
    // snap each moved icon to the nearest free cell
    const z = zoom();
    const dx = (e.clientX - d.start.x) / z, dy = (e.clientY - d.start.y) / z;
    const C = cols(), R = rows();
    const taken = new Set(all().filter((x) => !d.els.includes(x)).map((x) => `${x.dataset.c},${x.dataset.r}`));
    for (const x of d.els) {
      const [ox, oy] = d.origin.get(x)!;
      let c = Math.round((ox + dx - X0) / STEP_X), r = Math.round((oy + dy - Y0) / STEP_Y);
      c = Math.min(Math.max(c, 0), C - 1); r = Math.min(Math.max(r, 0), R - 1);
      while (taken.has(`${c},${r}`)) { r++; if (r >= R) { r = 0; c = (c + 1) % C; } }
      taken.add(`${c},${r}`);
      place(x, c, r);
      positions[x.dataset.id!] = [c, r];
    }
    save(posKey, positions);
  });
  grid.addEventListener('dblclick', (e) => e.preventDefault());

  // ---------- lasso ----------
  let lasso: { el: HTMLElement; x: number; y: number } | null = null;
  desk.addEventListener('pointerdown', (e) => {
    const t = e.target as HTMLElement;
    if (!(t === desk || t.classList.contains('xp-wall') || t === grid || t === layer)) return;
    select(null);
    hooks.onBackground();
    if (e.button !== 0 || !free()) return;
    const r = desk.getBoundingClientRect(), z = zoom();
    const el = document.createElement('div');
    el.className = 'xp-lasso';
    desk.appendChild(el);
    lasso = { el, x: (e.clientX - r.left) / z, y: (e.clientY - r.top) / z };
    desk.setPointerCapture(e.pointerId);
  });
  desk.addEventListener('pointermove', (e) => {
    if (!lasso) return;
    const r = desk.getBoundingClientRect(), z = zoom();
    const x = (e.clientX - r.left) / z, y = (e.clientY - r.top) / z;
    const L = Math.min(x, lasso.x), T = Math.min(y, lasso.y), W = Math.abs(x - lasso.x), H = Math.abs(y - lasso.y);
    Object.assign(lasso.el.style, { left: `${L}px`, top: `${T}px`, width: `${W}px`, height: `${H}px` });
    for (const b of all()) {
      const hit = b.offsetLeft < L + W && b.offsetLeft + b.offsetWidth > L && b.offsetTop < T + H && b.offsetTop + b.offsetHeight > T;
      b.classList.toggle('sel', hit);
      if (hit) sel.add(b); else sel.delete(b);
    }
  });
  const endLasso = () => { lasso?.el.remove(); lasso = null; };
  desk.addEventListener('pointerup', endLasso);
  desk.addEventListener('pointercancel', endLasso);

  // ---------- keyboard ----------
  grid.addEventListener('keydown', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.xp-ic');
    if (!b) return;
    if (e.key === 'Enter') { e.preventDefault(); open(b); }
    else if (e.key === 'Delete') { e.preventDefault(); trash([...sel]); }
    else if (e.key === 'F2') { e.preventDefault(); rename(b); }
    else if (e.key.startsWith('Arrow')) { e.preventDefault(); moveSel(b, e.key); }
  });
  function moveSel(from: HTMLElement, key: string) {
    const cx = from.offsetLeft, cy = from.offsetTop;
    let best: HTMLElement | null = null, bd = Infinity;
    for (const x of all()) {
      if (x === from) continue;
      const dx = x.offsetLeft - cx, dy = x.offsetTop - cy;
      const ok = key === 'ArrowDown' ? dy > 10 && Math.abs(dx) < 40 : key === 'ArrowUp' ? dy < -10 && Math.abs(dx) < 40 : key === 'ArrowRight' ? dx > 10 : dx < -10;
      if (!ok) continue;
      const dd = Math.abs(dx) + Math.abs(dy) * (key === 'ArrowLeft' || key === 'ArrowRight' ? 2 : 1);
      if (dd < bd) { bd = dd; best = x; }
    }
    if (best) select(best);
  }

  // ---------- delete, rename ----------
  async function trash(els: HTMLElement[]) {
    const victims = els.map(iconOf).filter((d) => d && !d.system && !d.ghost);
    if (!victims.length) { xsnd.exclamation(); return; }
    const { msgbox } = await import('./dialogs');
    const text = victims.length === 1
      ? (fr ? `Voulez-vous vraiment envoyer « ${label(victims[0])} » dans la Corbeille ?` : `Are you sure you want to send “${label(victims[0])}” to the Recycle Bin?`)
      : (fr ? `Voulez-vous vraiment envoyer ces ${victims.length} éléments dans la Corbeille ?` : `Are you sure you want to send these ${victims.length} items to the Recycle Bin?`);
    const r = await msgbox(ctx.wm(), S, { title: fr ? 'Confirmer la suppression du fichier' : 'Confirm File Delete', text, icon: 'question', buttons: [S.yes, S.no] });
    if (r !== 0) return;
    xsnd.crumple();
    deleted = [...new Set([...deleted, ...victims.map((v) => v.id)])];
    save(delKey, deleted);
    render();
  }
  function rename(b: HTMLElement) {
    const d = iconOf(b);
    if (!d || d.id === 'bin') return;
    const span = b.querySelector('.xp-ic-l') as HTMLElement;
    const input = document.createElement('input');
    input.className = 'xp-ren';
    input.value = names[d.id] ?? d.label;
    span.replaceWith(input);
    input.focus();
    input.select();
    const done = (ok: boolean) => {
      if (ok && input.value.trim()) { names[d.id] = input.value.trim(); save('mmc-xp-names', names); }
      input.replaceWith(span);
      span.textContent = label(d);
      b.focus();
    };
    input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') done(true); else if (e.key === 'Escape') done(false); });
    input.addEventListener('blur', () => done(true), { once: true });
    input.addEventListener('pointerdown', (e) => e.stopPropagation());
  }

  // ---------- right-click ----------
  desk.addEventListener('contextmenu', (e) => {
    const t = e.target as HTMLElement;
    if (t.closest('.xw')) return;
    e.preventDefault();
    const b = t.closest<HTMLElement>('.xp-ic');
    if (b) {
      if (!sel.has(b)) select(b);
      const d = iconOf(b);
      const p = d.target.startsWith('project:') ? ctx.bySlug(d.target.slice(8)) : undefined;
      const site = p?.links.find((l) => l.kind === 'website')?.url;
      const items: MenuItem[] = [
        { label: fr ? 'Ouvrir' : 'Open', bold: true, action: () => open(b) },
        ...(site ? [{ label: fr ? 'Ouvrir le site' : 'Open the site', icon: 'globe', action: () => ctx.open(`ie:${site}`) }] : []),
        ...(p ? [{ label: S.openWith, sub: [{ label: 'ePS5e', icon: 'emu', action: () => ctx.open(`emu:${p.slug}`) }] }] : []),
        ...(d.id === 'bin' ? [{ label: fr ? 'Vider la Corbeille' : 'Empty Recycle Bin', action: () => ctx.open('bin') }] : []),
        { sep: true },
        { label: fr ? 'Envoyer vers' : 'Send To', sub: [
          { label: V.fb ? (fr ? 'Destinataire (Facebook)' : 'Mail Recipient (Facebook)') : fr ? 'Destinataire (MSN Messenger)' : 'Mail Recipient (MSN Messenger)', icon: MSG_ICON, action: () => ctx.open('chat') },
          { label: fr ? 'Dossier compressé' : 'Compressed (zipped) Folder', icon: 'folder', action: async () => { const { msgbox } = await import('./dialogs'); msgbox(ctx.wm(), S, { title: fr ? 'Dossiers compressés' : 'Compressed Folders', text: fr ? 'Compression terminée : 0 Ko gagné. Ce projet était déjà optimisé.' : 'Compression done: 0 KB saved. This project was already optimized.', icon: 'info' }); } },
        ] },
        { sep: true },
        { label: fr ? 'Couper' : 'Cut', disabled: true },
        { label: fr ? 'Copier' : 'Copy', disabled: true },
        { sep: true },
        { label: fr ? 'Supprimer' : 'Delete', disabled: !!d.system || !!d.ghost, action: () => trash([...sel]) },
        { label: fr ? 'Renommer' : 'Rename', disabled: d.id === 'bin', action: () => rename(b) },
        { sep: true },
        { label: S.properties, action: () => properties(d) },
      ];
      popup(items, e.clientX, e.clientY, root);
      return;
    }
    popup(
      [
        { label: S.arrange, sub: [
          { label: S.name, action: () => { positions = {}; save(posKey, positions); icons.sort((a, x) => label(a).localeCompare(label(x))); grid.innerHTML = ''; [...icons, bin].forEach((x) => grid.appendChild(make(x))); layout(); } },
          { label: S.type, action: () => { positions = {}; save(posKey, positions); render(); } },
        ] },
        { label: S.refresh, action: () => { grid.classList.remove('blink'); void grid.offsetWidth; grid.classList.add('blink'); } },
        { sep: true },
        ...(deleted.length ? [{ label: fr ? 'Annuler la suppression' : 'Undo Delete', action: () => { deleted = []; save(delKey, deleted); render(); } }] : []),
        { label: fr ? 'Nouveau' : 'New', sub: [
          { label: fr ? 'Dossier' : 'Folder', icon: 'folder', disabled: true },
          { label: fr ? 'Document texte' : 'Text Document', icon: 'txt', action: () => ctx.open('notepad') },
        ] },
        { sep: true },
        // XP's « Propriétés »; Vista's « Personnaliser »; 7 and 11 add the resolution above it
        ...era<MenuItem[]>({
          xp: [{ label: S.properties, action: hooks.onProperties }],
          vista: [{ label: fr ? 'Personnaliser' : 'Personalize', icon: 'appearance', action: () => ctx.open('display') }],
          seven: [{ label: fr ? 'Résolution d’écran' : 'Screen resolution', icon: 'computer', action: () => ctx.open('resolution') }, { label: fr ? 'Personnaliser' : 'Personalize', icon: 'appearance', action: () => ctx.open('display') }],
          eleven: [{ label: fr ? 'Paramètres d’affichage' : 'Display settings', icon: 'computer', action: () => ctx.open('resolution') }, { label: fr ? 'Personnaliser' : 'Personalize', icon: 'appearance', action: () => ctx.open('display') }],
        }),
      ],
      e.clientX, e.clientY, root,
    );
  });

  // ---------- Properties ----------
  async function properties(d: DeskIcon) {
    if (d.id === 'computer') { ctx.open('sysprops'); return; }
    const { tabs, wireTabs, esc } = await import('./util');
    const p = d.target.startsWith('project:') ? ctx.bySlug(d.target.slice(8)) : undefined;
    const site = p?.links.find((l) => l.kind === 'website')?.url ?? p?.links[0]?.url;
    const size = p ? `${(p.gallery.length * 1.37 + p.tech.length * 0.41 + 2).toFixed(1)} Mo` : d.id === 'bin' ? '146 Ko' : '1,02 Ko';
    const target = p ? `C:\\Projets\\${p.slug}\\${p.slug}.exe` : `C:\\Program Files\\${label(d)}\\${d.id}.exe`;
    const general = `
      <div class="xpr-head">${iconImg(d.icon, 32)}<input class="xinput" value="${esc(label(d))}" readonly></div><hr>
      <dl class="xsp-row">
        <dt>${fr ? 'Type de fichier' : 'Type of file'} :</dt><dd>${d.shortcut ? (fr ? 'Raccourci' : 'Shortcut') : d.system ? (fr ? 'Dossier système' : 'System Folder') : (fr ? 'Document' : 'Document')}</dd>
        ${p ? `<dt>${S.category} :</dt><dd>${esc(p.category)}</dd>` : ''}
        <dt>${fr ? 'Emplacement' : 'Location'} :</dt><dd>C:\\Documents and Settings\\Mohamed\\${fr ? 'Bureau' : 'Desktop'}</dd>
        <dt>${fr ? 'Taille' : 'Size'} :</dt><dd>${size}</dd>
        ${p ? `<dt>${fr ? 'Créé le' : 'Created'} :</dt><dd>${esc(p.period)}</dd>` : ''}
      </dl><hr>
      <p class="xsp-p">${fr ? 'Attributs' : 'Attributes'} : <label><input type="checkbox" checked disabled> ${fr ? 'Lecture seule' : 'Read-only'}</label> <label><input type="checkbox" ${d.ghost ? 'checked' : ''} disabled> ${fr ? 'Caché' : 'Hidden'}</label></p>`;
    const shortcut = `
      <dl class="xsp-row"><dt>${fr ? 'Type de cible' : 'Target type'} :</dt><dd>${fr ? 'Application' : 'Application'}</dd>
      <dt>${fr ? 'Cible' : 'Target'} :</dt><dd><input class="xinput" value="${esc(site ?? target)}" readonly style="width:100%"></dd>
      <dt>${fr ? 'Démarrer dans' : 'Start in'} :</dt><dd>${esc(target.replace(/\\[^\\]+$/, ''))}</dd>
      <dt>${fr ? 'Touche de raccourci' : 'Shortcut key'} :</dt><dd>${fr ? 'Aucun' : 'None'}</dd>
      <dt>${fr ? 'Commentaire' : 'Comment'} :</dt><dd>${esc(p?.tagline ?? '')}</dd></dl>
      <div class="xsp-btns">${site ? `<button type="button" class="xbtn" data-site="${esc(site)}">${fr ? 'Rechercher la cible…' : 'Find Target…'}</button>` : ''}</div>`;
    const labels = d.shortcut ? [fr ? 'Général' : 'General', fr ? 'Raccourci' : 'Shortcut'] : [fr ? 'Général' : 'General'];
    ctx.wm().open({
      id: `props-${d.id}`,
      title: `${fr ? 'Propriétés de' : 'Properties of'} ${label(d)}`,
      icon: d.icon,
      width: 370,
      height: 440,
      resizable: false,
      cls: 'xw-sheet',
      build: (body, win) => {
        body.innerHTML = `<div class="xsheet">${tabs(labels, d.shortcut ? [general, shortcut] : [general])}</div><div class="xsheet-btns"><button type="button" class="xbtn" data-ok>${S.ok}</button><button type="button" class="xbtn" data-ok>${S.cancel}</button></div>`;
        wireTabs(body);
        body.addEventListener('click', (e) => {
          const t = e.target as HTMLElement;
          if (t.closest('[data-ok]')) win.close();
          const s = t.closest<HTMLElement>('[data-site]')?.dataset.site;
          if (s) ctx.open(`ie:${s}`);
        });
      },
    });
  }

  return {
    el: desk,
    layer,
    setWallpaper(css: string) { (desk.querySelector('.xp-wall') as HTMLElement).style.background = css; },
    focusFirst() { (grid.querySelector('.xp-ic') as HTMLElement | null)?.focus({ preventScroll: true }); },
    restoreDeleted(id?: string) { deleted = id ? deleted.filter((x) => x !== id) : []; save(delKey, deleted); render(); },
    deletedIcons: () => desktopIcons(ctx).filter((d) => deleted.includes(d.id)),
  };
}
