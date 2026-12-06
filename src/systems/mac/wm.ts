// The windows of Mac OS X Leopard, édition MMC: a brushed-grey unified title bar with the three lights (close,
// minimize into the Dock, zoom), dragged by the title bar, the one in front lit, the others dimmed. On a phone each
// window fills the screen between the menu bar and the Dock.
import { noise } from '../../scripts/sound';

export type MWinOpts = {
  id: string;
  title: string;
  /** Icon (MICONS name or picture URL), shown in the Dock when minimized. */
  icon: string;
  /** The application this window belongs to (its name goes in the menu bar). */
  app: string;
  width?: number;
  height?: number;
  cls?: string;
  /** Address shown in the browser while this window is in front. */
  path?: string;
  /** A panel (About This Mac): no minimize nor zoom, not resizable. */
  panel?: boolean;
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
  get(id: string) { return this.wins.find((w) => w.id === id); }

  open(opts: MWinOpts): MWin {
    const had = this.get(opts.id);
    if (had) { if (had.minimized) this.restore(had); else had.focus(); return had; }
    const el = document.createElement('section');
    el.className = `mw${opts.cls ? ` ${opts.cls}` : ''}${opts.panel ? ' mw-panel' : ''}`;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', opts.title);
    el.innerHTML = `<header class="mw-bar"><span class="mw-lights"><button type="button" class="mw-l mw-close" aria-label="${this.names.close}"></button><button type="button" class="mw-l mw-min" aria-label="${this.names.min}"${opts.panel ? ' disabled' : ''}></button><button type="button" class="mw-l mw-zoom" aria-label="${this.names.zoom}"${opts.panel ? ' disabled' : ''}></button></span><h2 class="mw-title"></h2></header><div class="mw-body"></div>`;
    const tt = el.querySelector('.mw-title') as HTMLElement;
    tt.textContent = opts.title;
    const body = el.querySelector('.mw-body') as HTMLElement;
    const area = this.layer.getBoundingClientRect();
    // windows stay clear of the Dock (about 84 px at the bottom)
    const room = area.height - 92;
    const W = Math.min(opts.width ?? 720, area.width - 20), H = Math.min(opts.height ?? 480, room);
    el.style.width = `${W}px`;
    el.style.height = `${H}px`;
    const step = (this.cascade++ % 6) * 26;
    el.style.left = `${Math.max(10, Math.round((area.width - W) / 2) - 80 + step)}px`;
    el.style.top = `${Math.max(8, Math.min(room - H, Math.round((area.height - H) / 2) - 50 + step))}px`;
    this.layer.appendChild(el);

    const win: MWin = {
      id: opts.id, opts, el, body, minimized: false, zoomed: false,
      close: () => this.close(win),
      focus: () => this.focus(win),
      setTitle: (t) => { opts.title = t; tt.textContent = t; el.setAttribute('aria-label', t); this.onChange(); },
    };
    this.wins.push(win);
    opts.build(body, win);
    this.focus(win);
    if (!calm()) el.animate([{ opacity: 0, transform: 'scale(0.94)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' });

    el.addEventListener('pointerdown', () => this.focus(win), true);
    el.querySelector('.mw-close')!.addEventListener('click', (e) => { e.stopPropagation(); this.close(win); });
    el.querySelector('.mw-min')!.addEventListener('click', (e) => { e.stopPropagation(); this.minimize(win); });
    el.querySelector('.mw-zoom')!.addEventListener('click', (e) => { e.stopPropagation(); this.zoom(win); });
    el.querySelector('.mw-bar')!.addEventListener('dblclick', (e) => { if (!(e.target as HTMLElement).closest('.mw-l') && !opts.panel) this.minimize(win); });
    this.drag(win, el.querySelector('.mw-bar') as HTMLElement);
    return win;
  }

  private drag(win: MWin, bar: HTMLElement) {
    bar.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('button, input, a') || phone() || win.zoomed || e.button !== 0) return;
      const r = win.el.getBoundingClientRect(), L = this.layer.getBoundingClientRect();
      const dx = e.clientX - r.left, dy = e.clientY - r.top;
      bar.setPointerCapture(e.pointerId);
      const move = (m: PointerEvent) => {
        win.el.style.left = `${Math.min(L.width - 60, Math.max(60 - r.width, m.clientX - L.left - dx))}px`;
        win.el.style.top = `${Math.min(L.height - 30, Math.max(0, m.clientY - L.top - dy))}px`;
      };
      const up = () => { bar.removeEventListener('pointermove', move); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up); };
      bar.addEventListener('pointermove', move);
      bar.addEventListener('pointerup', up);
      bar.addEventListener('pointercancel', up);
    });
  }

  focus(win: MWin) {
    if (win.minimized) return;
    win.el.style.zIndex = String(++this.z);
    this.wins.forEach((w) => w.el.classList.toggle('on', w === win));
    if (this.active !== win) { this.active = win; this.onChange(); }
  }

  close(win: MWin) {
    this.wins = this.wins.filter((w) => w !== win);
    win.opts.onClose?.();
    const done = () => win.el.remove();
    if (calm()) done();
    else win.el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.96)' }], { duration: 150, easing: 'ease-in' }).finished.then(done, done);
    if (this.active === win) {
      this.active = null;
      const next = [...this.wins].reverse().find((w) => !w.minimized);
      if (next) this.focus(next);
    }
    this.onChange();
  }

  /** Into the Dock: the window shrinks towards its tile (in the manner of the « genie »), then hides. */
  minimize(win: MWin) {
    if (win.opts.panel || win.minimized) return;
    win.minimized = true;
    if (this.active === win) this.active = null;
    this.onChange();
    const to = this.dockRect(win.id);
    const r = win.el.getBoundingClientRect();
    const hide = () => { win.el.hidden = true; };
    noise(0.25, { vol: 0.03, freq: 1800, q: 0.7 });
    if (calm() || !to) hide();
    else {
      const tx = to.left + to.width / 2 - (r.left + r.width / 2), ty = to.top + to.height / 2 - (r.top + r.height / 2);
      win.el.animate([
        { transform: 'none', opacity: 1, clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)' },
        { transform: `translate(${tx * 0.4}px, ${ty * 0.55}px) scale(0.55, 0.45)`, opacity: 0.9, clipPath: 'polygon(0 0, 100% 0, 70% 100%, 30% 100%)', offset: 0.5 },
        { transform: `translate(${tx}px, ${ty}px) scale(0.06)`, opacity: 0.2, clipPath: 'polygon(30% 0, 70% 0, 55% 100%, 45% 100%)' },
      ], { duration: 420, easing: 'cubic-bezier(0.5, 0, 0.6, 1)' }).finished.then(hide, hide);
    }
    const next = [...this.wins].reverse().find((w) => !w.minimized);
    if (next) this.focus(next);
  }

  restore(win: MWin) {
    if (!win.minimized) return win.focus();
    win.minimized = false;
    win.el.hidden = false;
    const to = this.dockRect(win.id);
    if (!calm() && to) {
      const r = win.el.getBoundingClientRect();
      const tx = to.left + to.width / 2 - (r.left + r.width / 2), ty = to.top + to.height / 2 - (r.top + r.height / 2);
      win.el.animate([{ transform: `translate(${tx}px, ${ty}px) scale(0.06)`, opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' });
    }
    this.focus(win);
    this.onChange();
  }

  zoom(win: MWin) {
    if (win.opts.panel) return;
    win.zoomed = !win.zoomed;
    win.el.classList.toggle('zoomed', win.zoomed);
    this.focus(win);
  }

  closeAll() { [...this.wins].forEach((w) => this.close(w)); }
}
