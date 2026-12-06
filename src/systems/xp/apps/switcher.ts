// Switching windows. Alt+Tab everywhere (XP: icons in a grey panel; Vista and 7: live thumbnails on glass; 11:
// bigger thumbnails on acrylic). Windows+Tab: Flip 3D on Vista and 7 (the windows stacked in three dimensions, the
// wheel or Tab turns them), Task View on 11 (every window side by side, the desktop below). The thumbnails are copies
// of the windows as they are, scaled down.
import { iconImg } from '../icons';
import { xsnd } from '../sounds';
import type { Ctx } from '../types';
import { esc } from '../util';
import { V } from '../win';
import type { Win } from '../wm';

type Pick = Win | 'desktop';
let cur: { kind: string; step: (d: number) => void; close: () => void } | null = null;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');

/** A copy of the window, scaled to fit `bw` × `bh` (inert: nothing in it reacts). */
function thumb(w: Win, bw: number, bh: number) {
  const box = document.createElement('div');
  box.className = 'wsw-th';
  const ow = w.el.offsetWidth || parseFloat(w.el.style.width) || 640, oh = w.el.offsetHeight || parseFloat(w.el.style.height) || 460;
  const k = Math.min(bw / ow, bh / oh, 1);
  const c = w.el.cloneNode(true) as HTMLElement;
  c.hidden = false;
  c.inert = true;
  c.removeAttribute('role');
  c.classList.add('active', 'wsw-copy');
  Object.assign(c.style, { left: '0', top: '0', width: `${ow}px`, height: `${oh}px`, transform: `scale(${k})`, transformOrigin: 'top left', zIndex: '0', animation: 'none' });
  box.style.width = `${Math.round(ow * k)}px`;
  box.style.height = `${Math.round(oh * k)}px`;
  box.appendChild(c);
  return box;
}
/** The desktop (wallpaper and icons), scaled down, for Flip 3D and Task View. */
function deskThumb(ctx: Ctx, bw: number, bh: number) {
  const d = ctx.root.querySelector('.xp-desk') as HTMLElement;
  const box = document.createElement('div');
  box.className = 'wsw-th wsw-desk';
  const k = Math.min(bw / d.offsetWidth, bh / d.offsetHeight);
  const wall = d.querySelector('.xp-wall')?.cloneNode(true) as HTMLElement;
  const icons = d.querySelector('.xp-icons')?.cloneNode(true) as HTMLElement;
  const inner = document.createElement('div');
  inner.inert = true;
  Object.assign(inner.style, { position: 'absolute', left: '0', top: '0', width: `${d.offsetWidth}px`, height: `${d.offsetHeight}px`, transform: `scale(${k})`, transformOrigin: 'top left' });
  if (wall) inner.appendChild(wall);
  if (icons) inner.appendChild(icons);
  inner.querySelectorAll('video').forEach((v) => v.remove());
  box.style.width = `${Math.round(d.offsetWidth * k)}px`;
  box.style.height = `${Math.round(d.offsetHeight * k)}px`;
  box.appendChild(inner);
  return box;
}
const pickOf = (ctx: Ctx, p: Pick) => { if (p === 'desktop') ctx.open('desktop'); else ctx.wm().focus(p); };

// ------------------------------------------------------------------ Alt+Tab
export function altTab(ctx: Ctx, back = false) {
  if (cur?.kind === 'alt') { cur.step(back ? -1 : 1); return; }
  cur?.close();
  const list = ctx.wm().stack().filter((w) => !w.opts.dialog);
  if (!list.length) return;
  const fr = ctx.D.lang === 'fr';
  const el = document.createElement('div');
  el.className = `wsw wsw-alt wsw-${V.id}`;
  el.setAttribute('role', 'listbox');
  el.setAttribute('aria-label', fr ? 'Basculer entre les fenêtres' : 'Switch between windows');
  const big = V.modern;
  el.innerHTML = `<div class="wsw-panel"><div class="wsw-items"></div><p class="wsw-t"></p></div>`;
  const items = el.querySelector('.wsw-items') as HTMLElement, t = el.querySelector('.wsw-t') as HTMLElement;
  const picks: Pick[] = [...list];
  if (V.modern) picks.push('desktop');
  picks.forEach((p, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'wsw-i';
    b.setAttribute('role', 'option');
    if (big) b.appendChild(p === 'desktop' ? deskThumb(ctx, V.eleven ? 220 : 150, V.eleven ? 150 : 100) : thumb(p, V.eleven ? 220 : 150, V.eleven ? 150 : 100));
    b.insertAdjacentHTML(big ? 'beforeend' : 'afterbegin', p === 'desktop' ? `<span class="wsw-ic">${iconImg('desktopIcon', big ? 24 : 32)}</span>` : `<span class="wsw-ic">${iconImg(p.opts.icon, big ? 24 : 32)}</span>`);
    if (V.eleven) b.insertAdjacentHTML('afterbegin', `<span class="wsw-cap">${esc(p === 'desktop' ? ctx.S.desktop : p.opts.title)}</span>`);
    b.addEventListener('click', () => { set(i); commit(); });
    items.appendChild(b);
  });
  ctx.root.appendChild(el);
  let i = picks.length > 1 ? (back ? picks.length - 1 : 1) : 0;
  const set = (k: number) => {
    i = (k + picks.length) % picks.length;
    items.querySelectorAll('.wsw-i').forEach((b, n) => { b.classList.toggle('on', n === i); b.setAttribute('aria-selected', String(n === i)); });
    const p = picks[i];
    t.textContent = p === 'desktop' ? ctx.S.desktop : p.opts.title;
  };
  set(i);
  const keyup = (e: KeyboardEvent) => { if (e.key === 'Alt') commit(); };
  const keydown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); set(i + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); set(i - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); commit(); }
  };
  addEventListener('keyup', keyup, true);
  addEventListener('keydown', keydown, true);
  addEventListener('blur', close);
  function close() {
    removeEventListener('keyup', keyup, true);
    removeEventListener('keydown', keydown, true);
    removeEventListener('blur', close);
    el.remove();
    cur = null;
  }
  function commit() { const p = picks[i]; close(); pickOf(ctx, p); }
  cur = { kind: 'alt', step: (d) => set(i + d), close };
}

// ------------------------------------------------------------------ Flip 3D (Vista, 7)
/** The windows stacked in depth; Tab, the arrows or the wheel turn the stack; Enter or a click takes the one in front. */
export function flip3d(ctx: Ctx, back = false) {
  if (cur?.kind === 'flip') { cur.step(back ? -1 : 1); return; }
  cur?.close();
  const fr = ctx.D.lang === 'fr';
  const picks: Pick[] = [...ctx.wm().stack().filter((w) => !w.opts.dialog).slice(0, 9), 'desktop'];
  const el = document.createElement('div');
  el.className = 'wsw wsw-flip';
  el.setAttribute('role', 'listbox');
  el.setAttribute('aria-label', 'Windows Flip 3D');
  el.innerHTML = `<div class="wsw-stage"></div><p class="wsw-t"></p><p class="wsw-help">${fr ? 'Tab, flèches ou molette : tourner · Entrée ou clic : choisir · Échap : annuler' : 'Tab, arrows or wheel: turn · Enter or click: choose · Esc: cancel'}</p>`;
  const stage = el.querySelector('.wsw-stage') as HTMLElement, t = el.querySelector('.wsw-t') as HTMLElement;
  const W = Math.min(innerWidth * 0.5, 620), H = Math.min(innerHeight * 0.5, 420);
  const cards = picks.map((p, n) => {
    const c = document.createElement('button');
    c.type = 'button';
    c.className = 'wsw-card';
    c.setAttribute('role', 'option');
    c.setAttribute('aria-label', p === 'desktop' ? ctx.S.desktop : p.opts.title);
    c.appendChild(p === 'desktop' ? deskThumb(ctx, W, H) : thumb(p, W, H));
    c.addEventListener('click', () => { if (n === order[0]) commit(); else { while (order[0] !== n) order.push(order.shift()!); paint(); } });
    stage.appendChild(c);
    return c;
  });
  const order = picks.map((_, n) => n);
  ctx.root.classList.add('w-flip');
  ctx.root.appendChild(el);
  xsnd.click();
  const paint = () => {
    order.forEach((n, depth) => {
      const c = cards[n];
      const x = -depth * 64 + 40, y = -depth * 34 + 30, zz = -depth * 150;
      c.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, ${zz}px) rotateY(-32deg)`;
      c.style.zIndex = String(100 - depth);
      c.style.opacity = depth > 7 ? '0' : '1';
      c.classList.toggle('on', depth === 0);
      c.setAttribute('aria-selected', String(depth === 0));
    });
    const p = picks[order[0]];
    t.textContent = p === 'desktop' ? ctx.S.desktop : p.opts.title;
  };
  // the first press shows the second window in front, as the real one did
  if (!back && order.length > 1) order.push(order.shift()!);
  if (calm()) el.classList.add('still');
  paint();
  const step = (d: number) => { if (d > 0) order.push(order.shift()!); else order.unshift(order.pop()!); paint(); };
  const keydown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); commit(); }
    else if (e.key === 'Tab' && !e.metaKey) { e.preventDefault(); step(e.shiftKey ? -1 : 1); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  };
  // from the keyboard (Windows+Tab), releasing the Windows key takes the window in front
  const keyup = (e: KeyboardEvent) => { if (e.key === 'Meta' || e.key === 'OS') commit(); };
  let wheelT = 0;
  const wheel = (e: WheelEvent) => { e.preventDefault(); const now = performance.now(); if (now - wheelT < 120) return; wheelT = now; step(e.deltaY > 0 ? 1 : -1); };
  addEventListener('keydown', keydown, true);
  addEventListener('keyup', keyup, true);
  el.addEventListener('wheel', wheel, { passive: false });
  el.addEventListener('click', (e) => { if (e.target === el || e.target === stage) close(); });
  function close() {
    removeEventListener('keydown', keydown, true);
    removeEventListener('keyup', keyup, true);
    ctx.root.classList.remove('w-flip');
    el.classList.add('out');
    setTimeout(() => el.remove(), calm() ? 0 : 180);
    cur = null;
  }
  function commit() { const p = picks[order[0]]; close(); pickOf(ctx, p); }
  cur = { kind: 'flip', step, close };
}

// ------------------------------------------------------------------ Task View (11)
export function taskView(ctx: Ctx) {
  if (cur?.kind === 'tv') { cur.close(); return; }
  cur?.close();
  const fr = ctx.D.lang === 'fr';
  const list = ctx.wm().stack().filter((w) => !w.opts.dialog);
  const el = document.createElement('div');
  el.className = 'wsw wsw-tv';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', fr ? 'Vue des tâches' : 'Task View');
  el.innerHTML = `<div class="wsw-grid"></div><div class="wsw-desks"><div class="wsw-dk on"><span>${fr ? 'Bureau 1' : 'Desktop 1'}</span></div><button type="button" class="wsw-new" disabled><b>+</b><span>${fr ? 'Nouveau bureau' : 'New desktop'}</span></button></div>`;
  const grid = el.querySelector('.wsw-grid') as HTMLElement;
  if (!list.length) grid.innerHTML = `<p class="wsw-none">${fr ? 'Aucune application ouverte' : 'No open apps'}</p>`;
  list.forEach((w) => {
    const b = document.createElement('div');
    b.className = 'wsw-i';
    b.innerHTML = `<div class="wsw-cap">${iconImg(w.opts.icon, 16)}<span></span><button type="button" class="wsw-x" aria-label="${esc(ctx.S.close)}" title="${esc(ctx.S.close)}"></button></div>`;
    (b.querySelector('span') as HTMLElement).textContent = w.opts.title;
    const th = thumb(w, 300, 200);
    th.tabIndex = 0;
    th.setAttribute('role', 'button');
    th.setAttribute('aria-label', w.opts.title);
    b.appendChild(th);
    th.addEventListener('click', () => { close(); ctx.wm().focus(w); });
    th.addEventListener('keydown', (e) => { if (e.key === 'Enter') { close(); ctx.wm().focus(w); } });
    (b.querySelector('.wsw-x') as HTMLElement).addEventListener('click', (e) => { e.stopPropagation(); ctx.wm().close(w); b.remove(); });
    grid.appendChild(b);
  });
  (el.querySelector('.wsw-dk') as HTMLElement).appendChild(deskThumb(ctx, 150, 90));
  (el.querySelector('.wsw-dk') as HTMLElement).addEventListener('click', () => close());
  ctx.root.appendChild(el);
  requestAnimationFrame(() => { el.classList.add('in'); (grid.querySelector('.wsw-th') as HTMLElement | null)?.focus({ preventScroll: true }); });
  const keydown = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
  addEventListener('keydown', keydown, true);
  el.addEventListener('click', (e) => { if (e.target === el || e.target === grid) close(); });
  function close() {
    removeEventListener('keydown', keydown, true);
    el.remove();
    cur = null;
    ctx.root.querySelector('.wtb-tv')?.classList.remove('on');
  }
  ctx.root.querySelector('.wtb-tv')?.classList.add('on');
  cur = { kind: 'tv', step: () => {}, close };
}
