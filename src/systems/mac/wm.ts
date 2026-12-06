// The windows of macOS Big Sur, édition MMC: rounded corners, the three lights (their signs appear under the pointer),
// a title bar or a unified toolbar drawn by the app, dragged by either, resized by the edges, the one in front lit and
// the others dimmed. « Placer dans le Dock » pours the window into its tile with the genie effect. On a phone each
// window fills the screen between the menu bar and the Dock.
import { noise } from '../../scripts/sound';

export type MWinOpts = {
  id: string;
  title: string;
  /** Icon (MICONS name or picture URL), shown in the Dock when minimized. */
  icon: string;
  /** The application this window belongs to: its name goes in the menu bar, its key and icon in the Dock and Cmd+Tab. */
  app: string;
  appId: string;
  appIcon?: string;
  width?: number;
  height?: number;
  minW?: number;
  minH?: number;
  cls?: string;
  /** Address shown in the browser while this window is in front. */
  path?: string;
  /** A panel (About This Mac, PS Remote Play): no minimize nor zoom, not resizable. */
  panel?: boolean;
  /** The app draws its own toolbar (Big Sur's unified title bar): the lights float over it, the title sits in .bw-title. */
  unified?: boolean;
  build: (body: HTMLElement, win: MWin) => void;
  onClose?: () => void;
};

export type MWin = {
  id: string;
  opts: MWinOpts;
  el: HTMLElement;
  body: HTMLElement;
  minimized: boolean;
  zoomed: boolean;
  close: () => void;
  focus: () => void;
  setTitle: (t: string) => void;
};

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
const phone = () => innerWidth < 700;
/** Room kept free for the Dock at the bottom of the screen. */
export const DOCK_ROOM = 86;

const GLYPH = {
  close: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 3.5l5 5M8.5 3.5l-5 5"/></svg>',
  min: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.8 6h6.4"/></svg>',
  zoom: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.2 8.8V4.6l4.2 4.2ZM8.8 3.2v4.2L4.6 3.2Z" class="f"/></svg>',
};

const ease = (t: number) => t * t * (3 - 2 * t);
const smooth = (a: number, b: number, v: number) => (v <= a ? 0 : v >= b ? 1 : ease((v - a) / (b - a)));

/**
 * The genie: the window's bottom is drawn in towards the tile first, the sides curving after it, then the whole
 * window slides down into the Dock. Keyframes of a clip-path funnel (the same 2 × 14 points throughout) and of a
 * transform that carries the box onto the tile.
 */
function genieFrames(r: DOMRect, to: DOMRect): Keyframe[] {
  const N = 14, frames: Keyframe[] = [];
  const xt = Math.max(0.06, Math.min(0.94, (to.left + to.width / 2 - r.left) / r.width));
  const sxEnd = to.width / r.width, syEnd = to.height / r.height;
  for (let k = 0; k <= 10; k++) {
    const t = k / 10;
    // the pinch climbs from the bottom to the top of the window over the first two thirds
    const a = 1 - 1.5 * t, b = a + 0.55;
    const left: string[] = [], right: string[] = [];
    for (let i = 0; i <= N; i++) {
      const v = i / N;
      const p = smooth(a, b, v);
      const half = 0.5 + (0.04 - 0.5) * p;
      const cx = 0.5 + (xt - 0.5) * p;
      left.push(`${((cx - half) * 100).toFixed(2)}% ${(v * 100).toFixed(2)}%`);
      right.unshift(`${((cx + half) * 100).toFixed(2)}% ${(v * 100).toFixed(2)}%`);
    }
    // the box falls with an accelerating pull, then shrinks onto the tile
    const ty = (to.top - r.top) * t ** 2.2, tx = (to.left + to.width / 2 - (r.left + r.width / 2)) * t ** 1.4;
    const sy = 1 + (syEnd - 1) * t ** 2.4, sx = 1 + (sxEnd - 1) * t ** 3;
    frames.push({ offset: t, clipPath: `polygon(${[...left, ...right].join(', ')})`, transform: `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`, opacity: t > 0.9 ? 1 - (t - 0.9) * 8 : 1 });
  }
  return frames;
}

export class MWM {
  private wins: MWin[] = [];
  private z = 10;
  private cascade = 0;
  active: MWin | null = null;

  constructor(
    private layer: HTMLElement,
    private onChange: () => void,
    private dockRect: (id: string) => DOMRect | null,
    /** Accessible names of the three lights. */
    private names: { close: string; min: string; zoom: string } = { close: 'Close', min: 'Minimize', zoom: 'Zoom' },
  ) {}

  list() { return [...this.wins]; }
  /** The windows from the front to the back. */
  byDepth() { return [...this.wins].sort((a, b) => Number(b.el.style.zIndex) - Number(a.el.style.zIndex)); }
  get(id: string) { return this.wins.find((w) => w.id === id); }

  open(opts: MWinOpts): MWin {
    const had = this.get(opts.id);
    if (had) { if (had.minimized) this.restore(had); else had.focus(); return had; }
    const el = document.createElement('section');
    el.className = `bw${opts.cls ? ` ${opts.cls}` : ''}${opts.panel ? ' bw-panel' : ''}${opts.unified ? ' bw-unified' : ''}`;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', opts.title);
    el.innerHTML = `<span class="bw-lights"><button type="button" class="bw-l bw-close" aria-label="${this.names.close}">${GLYPH.close}</button><button type="button" class="bw-l bw-min" aria-label="${this.names.min}"${opts.panel ? ' disabled' : ''}>${GLYPH.min}</button><button type="button" class="bw-l bw-zoom" aria-label="${this.names.zoom}"${opts.panel ? ' disabled' : ''}>${GLYPH.zoom}</button></span>${opts.unified ? '' : '<header class="bw-bar" data-drag><h2 class="bw-title"></h2></header>'}<div class="bw-body"></div>${opts.panel ? '' : '<i class="bw-rz" data-rz="r"></i><i class="bw-rz" data-rz="b"></i><i class="bw-rz" data-rz="rb"></i><i class="bw-rz" data-rz="l"></i>'}`;
    const body = el.querySelector('.bw-body') as HTMLElement;
    const area = this.layer.getBoundingClientRect();
    const room = area.height - DOCK_ROOM;
    const W = Math.min(opts.width ?? 720, area.width - 20), H = Math.min(opts.height ?? 480, room - 8);
    el.style.width = `${W}px`;
    el.style.height = `${H}px`;
    const step = (this.cascade++ % 6) * 24;
    el.style.left = `${Math.max(10, Math.round((area.width - W) / 2) - 70 + step)}px`;
    el.style.top = `${Math.max(6, Math.min(room - H, Math.round((room - H) / 2) - 30 + step))}px`;
    this.layer.appendChild(el);

    const win: MWin = {
      id: opts.id, opts, el, body, minimized: false, zoomed: false,
      close: () => this.close(win),
      focus: () => this.focus(win),
      setTitle: (t) => { opts.title = t; el.querySelectorAll('.bw-title').forEach((x) => (x.textContent = t)); el.setAttribute('aria-label', t); this.onChange(); },
    };
    this.wins.push(win);
    opts.build(body, win);
    win.setTitle(opts.title);
    this.focus(win);
    if (!calm()) el.animate([{ opacity: 0, transform: 'scale(0.96)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });

    el.addEventListener('pointerdown', () => this.focus(win), true);
    el.querySelector('.bw-close')!.addEventListener('click', (e) => { e.stopPropagation(); this.close(win); });
    el.querySelector('.bw-min')!.addEventListener('click', (e) => { e.stopPropagation(); this.minimize(win); });
    el.querySelector('.bw-zoom')!.addEventListener('click', (e) => { e.stopPropagation(); this.zoom(win); });
    el.addEventListener('dblclick', (e) => {
      const t = e.target as HTMLElement;
      if (t.closest('[data-drag]') && !t.closest('button, input, a, select, textarea, [data-nodrag]') && !opts.panel) this.zoom(win);
    });
    this.drag(win);
    this.resize(win);
    return win;
  }

  /** Dragged by its title bar, or by any part of the app's toolbar marked data-drag. */
  private drag(win: MWin) {
    win.el.addEventListener('pointerdown', (e) => {
      const t = e.target as HTMLElement;
      if (!t.closest('[data-drag]') || t.closest('button, input, a, select, textarea, label, [data-nodrag]') || phone() || e.button !== 0) return;
      const L = this.layer.getBoundingClientRect();
      if (win.zoomed) this.unzoomTo(win, e.clientX);
      const r = win.el.getBoundingClientRect();
      const dx = e.clientX - r.left, dy = e.clientY - r.top;
      const host = t.closest('[data-drag]') as HTMLElement;
      host.setPointerCapture(e.pointerId);
      const move = (m: PointerEvent) => {
        win.el.style.left = `${Math.min(L.width - 60, Math.max(60 - r.width, m.clientX - L.left - dx))}px`;
        win.el.style.top = `${Math.min(L.height - 40, Math.max(0, m.clientY - L.top - dy))}px`;
      };
      const up = () => { host.removeEventListener('pointermove', move); host.removeEventListener('pointerup', up); host.removeEventListener('pointercancel', up); };
      host.addEventListener('pointermove', move);
      host.addEventListener('pointerup', up);
      host.addEventListener('pointercancel', up);
    });
  }

  private resize(win: MWin) {
    win.el.addEventListener('pointerdown', (e) => {
      const h = (e.target as HTMLElement).closest<HTMLElement>('.bw-rz');
      if (!h || phone() || e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      if (win.zoomed) { win.zoomed = false; win.el.classList.remove('zoomed'); }
      const mode = h.dataset.rz!;
      const r = win.el.getBoundingClientRect(), L = this.layer.getBoundingClientRect();
      const minW = win.opts.minW ?? 320, minH = win.opts.minH ?? 200;
      h.setPointerCapture(e.pointerId);
      const move = (m: PointerEvent) => {
        if (mode.includes('r')) win.el.style.width = `${Math.max(minW, Math.min(L.right - r.left, m.clientX - r.left))}px`;
        if (mode.includes('b')) win.el.style.height = `${Math.max(minH, Math.min(L.bottom - r.top, m.clientY - r.top))}px`;
        if (mode === 'l') {
          const left = Math.min(r.right - minW, Math.max(L.left, m.clientX));
          win.el.style.left = `${left - L.left}px`;
          win.el.style.width = `${r.right - left}px`;
        }
      };
      const up = () => { h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); };
      h.addEventListener('pointermove', move);
      h.addEventListener('pointerup', up);
      h.addEventListener('pointercancel', up);
    });
  }

  focus(win: MWin) {
    if (win.minimized) return;
    win.el.style.zIndex = String(++this.z);
    this.wins.forEach((w) => w.el.classList.toggle('on', w === win));
    if (this.active !== win) { this.active = win; this.onChange(); }
  }

  close(win: MWin) {
    if (!this.wins.includes(win)) return;
    this.wins = this.wins.filter((w) => w !== win);
    win.opts.onClose?.();
    win.el.querySelectorAll('video').forEach((v) => v.pause());
    const done = () => win.el.remove();
    if (calm() || win.minimized) done();
    else win.el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.97)' }], { duration: 160, easing: 'ease-in' }).finished.then(done, done);
    if (this.active === win) {
      this.active = null;
      const next = this.byDepth().find((w) => !w.minimized);
      if (next) this.focus(next);
    }
    this.onChange();
  }

  /** Into the Dock, with the genie effect. */
  minimize(win: MWin) {
    if (win.opts.panel || win.minimized) return;
    win.minimized = true;
    if (this.active === win) this.active = null;
    this.onChange();
    const to = this.dockRect(win.id);
    const r = win.el.getBoundingClientRect();
    const hide = () => { if (win.minimized) win.el.hidden = true; };
    noise(0.3, { vol: 0.025, freq: 1600, q: 0.6 });
    win.el.querySelectorAll('video').forEach((v) => v.pause());
    if (calm() || !to) hide();
    else {
      win.el.style.transformOrigin = '0 0';
      win.el.style.pointerEvents = 'none';
      win.el.animate(genieFrames(r, to), { duration: 520, easing: 'cubic-bezier(0.45, 0, 0.7, 1)' }).finished.then(hide, hide).finally(() => { win.el.style.transformOrigin = ''; win.el.style.pointerEvents = ''; });
    }
    const next = this.byDepth().find((w) => !w.minimized);
    if (next) this.focus(next);
  }

  restore(win: MWin) {
    if (!win.minimized) return win.focus();
    win.minimized = false;
    win.el.hidden = false;
    const to = this.dockRect(win.id);
    this.focus(win);
    this.onChange();
    if (!calm() && to) {
      const r = win.el.getBoundingClientRect();
      win.el.style.transformOrigin = '0 0';
      win.el.animate(genieFrames(r, to), { duration: 460, easing: 'cubic-bezier(0.3, 0, 0.55, 1)', direction: 'reverse' }).finished.catch(() => {}).finally(() => { win.el.style.transformOrigin = ''; });
    }
  }

  /** The green light: the window fills the desktop between the menu bar and the Dock, and back. */
  zoom(win: MWin) {
    if (win.opts.panel) return;
    const before = win.el.getBoundingClientRect();
    win.zoomed = !win.zoomed;
    win.el.classList.toggle('zoomed', win.zoomed);
    this.focus(win);
    if (calm()) return;
    const after = win.el.getBoundingClientRect();
    win.el.animate([
      { transformOrigin: '0 0', transform: `translate(${before.left - after.left}px, ${before.top - after.top}px) scale(${before.width / after.width}, ${before.height / after.height})` },
      { transformOrigin: '0 0', transform: 'none' },
    ], { duration: 260, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
  }

  /** Dragging a zoomed window by its title bar brings it back to its size, under the pointer. */
  private unzoomTo(win: MWin, x: number) {
    win.zoomed = false;
    win.el.classList.remove('zoomed');
    const w = win.el.offsetWidth, L = this.layer.getBoundingClientRect();
    win.el.style.left = `${Math.max(0, x - L.left - w / 2)}px`;
    win.el.style.top = '0px';
  }

  closeAll() { [...this.wins].forEach((w) => this.close(w)); }
}
