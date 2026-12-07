// Window manager: frames that move, resize, minimize to their taskbar button, maximize and stack (XP's Luna, Vista's
// and 7's glass, 11's Mica: the stylesheets draw them). Windows 7 and 11 snap a window dragged to an edge (half the
// screen, the whole of it from the top, a quarter from a corner on 11); 7 shakes the others away (Aero Shake); 11
// shows its snap layouts over the Maximize button. On small screens every window opens maximized and stays put.
import { iconImg } from './icons';
import { closeMenus, popup } from './menu';
import { zoom } from './settings';
import { xsnd } from './sounds';
import type { Strings } from './strings';
import { V } from './win';

/** Toolbar buttons keep a name for screen readers even when a narrow window hides their caption. */
const NAV: Record<string, [string, string]> = { back: ['Précédente', 'Back'], fwd: ['Suivante', 'Forward'], up: ['Dossier parent', 'Up'], stop: ['Arrêter', 'Stop'], refresh: ['Actualiser', 'Refresh'], home: ['Démarrage', 'Home'], search: ['Rechercher', 'Search'], msn: ['Messenger', 'Messenger'] };
function nameTools(body: HTMLElement) {
  const fr = document.documentElement.lang.startsWith('fr');
  body.querySelectorAll<HTMLButtonElement>('button.xtb:not([aria-label])').forEach((b) => {
    const l = b.querySelector('span')?.textContent?.trim() || NAV[b.dataset.nav ?? '']?.[fr ? 0 : 1];
    if (!l) return;
    b.setAttribute('aria-label', l);
    if (!b.title) b.title = l;
  });
}

export type WinOpts = {
  id: string;
  title: string;
  /** Icon name (icons.ts) or picture URL. */
  icon: string;
  width?: number;
  height?: number;
  minWidth?: number;
  minHeight?: number;
  resizable?: boolean;
  /** Message box: centred, no minimize/maximize, no taskbar button. */
  dialog?: boolean;
  maximized?: boolean;
  /** Address shown in the browser while this window is in front (/projets/<slug>/…). */
  path?: string;
  cls?: string;
  /** Skinned program (Winamp…): no Luna frame; elements marked [data-drag] move the window. */
  bare?: boolean;
  /**
   * Where a program opens the first time: MSN on the right edge, Winamp in the bottom corner, the welcome Notepad
   * beside the middle of the desktop, where the doors to the other systems stand (else in cascade).
   */
  place?: 'right' | 'corner' | 'aside';
  build: (body: HTMLElement, win: Win) => void;
  onClose?: () => void;
};

export type Win = {
  id: string;
  opts: WinOpts;
  el: HTMLElement;
  body: HTMLElement;
  minimized: boolean;
  maximized: boolean;
  /** Snapped to a part of the screen (7, 11): which one. */
  snapped: string | null;
  setTitle: (t: string) => void;
  close: () => void;
  focus: () => void;
  minimize: () => void;
};

const small = () => innerWidth < 700;

// Programs (ids without « : ») reopen where the visitor left them.
const POS_KEY = 'mmc-xp-winpos';
type Pos = { x: number; y: number; w?: number; h?: number };
const readPos = (): Record<string, Pos> => { try { return JSON.parse(localStorage.getItem(POS_KEY) || '{}') || {}; } catch { return {}; } };
const remembers = (o: WinOpts) => !o.dialog && !o.id.includes(':') && !o.id.startsWith('msgbox');
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');

/** The parts of the screen a window snaps to (fractions of the desktop): halves, quarters, thirds (11's layouts). */
type Zone = { x: number; y: number; w: number; h: number };
const ZONES: Record<string, Zone> = {
  left: { x: 0, y: 0, w: 0.5, h: 1 }, right: { x: 0.5, y: 0, w: 0.5, h: 1 },
  tl: { x: 0, y: 0, w: 0.5, h: 0.5 }, tr: { x: 0.5, y: 0, w: 0.5, h: 0.5 }, bl: { x: 0, y: 0.5, w: 0.5, h: 0.5 }, br: { x: 0.5, y: 0.5, w: 0.5, h: 0.5 },
  big: { x: 0, y: 0, w: 2 / 3, h: 1 }, side: { x: 2 / 3, y: 0, w: 1 / 3, h: 1 },
  t1: { x: 0, y: 0, w: 1 / 3, h: 1 }, t2: { x: 1 / 3, y: 0, w: 1 / 3, h: 1 }, t3: { x: 2 / 3, y: 0, w: 1 / 3, h: 1 },
};
/** 11's snap layouts, as in its flyout: each a row of zones. */
const LAYOUTS: string[][] = [['left', 'right'], ['big', 'side'], ['t1', 't2', 't3'], ['tl', 'tr', 'bl', 'br']];
/** The window opening and closing, each version its own way (Vista and 7 tilt in, 11 grows a little). */
const OPEN_FX: Keyframe[] = V.aero
  ? [{ opacity: 0, transform: 'perspective(1000px) rotateX(9deg) scale(.86)' }, { opacity: 1, transform: 'none' }]
  : V.eleven ? [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }] : [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }];
const CLOSE_FX: Keyframe[] = V.aero
  ? [{ opacity: 1 }, { opacity: 0, transform: 'perspective(1000px) rotateX(-6deg) scale(.9)' }]
  : [{ opacity: 1 }, { opacity: 0, transform: V.eleven ? 'scale(.95)' : 'scale(.97)' }];

export class WM {
  private wins = new Map<string, Win>();
  private order: Win[] = [];
  private z = 10;
  private opened = 0;
  active: Win | null = null;

  constructor(
    private layer: HTMLElement,
    private S: Strings,
    private onChange: () => void,
    private taskRect: (id: string) => DOMRect | null,
  ) {
    addEventListener('resize', () => {
      for (const w of this.wins.values()) {
        if (small() && !w.opts.dialog) this.setMax(w, true, false);
        else if (w.snapped) { const r = this.zoneRect(w.snapped); Object.assign(w.el.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` }); }
      }
    });
  }

  list() { return [...this.wins.values()]; }
  /** The windows from the front one back (Alt+Tab, Flip 3D, Task View). */
  stack() { return [...this.order].reverse(); }
  get(id: string) { return this.wins.get(id); }

  open(opts: WinOpts): Win {
    const had = this.wins.get(opts.id);
    if (had) {
      if (had.minimized) this.restore(had);
      this.focus(had);
      return had;
    }
    const el = document.createElement('section');
    el.className = `xw${opts.dialog ? ' xw-dialog' : ''}${opts.bare ? ' xw-bare' : ''}${opts.cls ? ` ${opts.cls}` : ''}`;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', opts.title);
    el.tabIndex = -1;
    const resizable = !opts.dialog && !opts.bare && opts.resizable !== false;
    el.innerHTML = `
      <div class="xw-tb">
        ${iconImg(opts.icon, 16, 'xw-ico')}
        <span class="xw-tt"></span>
        <div class="xw-btns">
          ${opts.dialog ? '' : `<button type="button" class="xw-b xw-min" aria-label="${this.S.minimize}" title="${this.S.minimize}"></button>`}
          ${opts.dialog || !resizable ? '' : `<button type="button" class="xw-b xw-max" aria-label="${this.S.maximize}" title="${this.S.maximize}"></button>`}
          <button type="button" class="xw-b xw-close" aria-label="${this.S.close}" title="${this.S.close}"></button>
        </div>
      </div>
      <div class="xw-body"></div>
      ${resizable ? ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map((d) => `<i class="xw-rs" data-rs="${d}"></i>`).join('') : ''}`;
    const tt = el.querySelector('.xw-tt') as HTMLElement;
    tt.textContent = opts.title;
    const body = el.querySelector('.xw-body') as HTMLElement;

    const W = this.layer.clientWidth, H = this.layer.clientHeight;
    const mem = remembers(opts) && !small() ? readPos()[opts.id] : undefined;
    const fits = !!mem && mem.x <= W - 60 && mem.y <= H - 26;
    let w = Math.min((fits && resizable && mem!.w) || opts.width || 640, W - 16);
    const h = Math.min((fits && resizable && mem!.h) || opts.height || 460, H - 16);
    let x: number, y: number;
    if (opts.dialog) { x = (W - w) / 2; y = Math.max(8, (H - h) / 2 - 30); }
    else if (fits) { x = mem!.x; y = mem!.y; }
    else if (opts.place === 'right') { x = Math.max(8, W - w - 12); y = 12; }
    else if (opts.place === 'aside') {
      // right of the middle column (the doors, desktop.ts), narrowed to the room there, never below 380 px
      const from = Math.round(W / 2 + 70);
      w = Math.max(Math.min(w, W - from - 12), Math.min(380, w));
      x = Math.max(8, Math.min(from, W - w - 12)); y = 12;
    }
    else {
      const k = this.opened++ % 8;
      x = Math.min(Math.max(8, 70 + k * 28 + (W > 1100 ? 90 : 0)), Math.max(8, W - w - 8));
      y = Math.min(Math.max(8, 28 + k * 26), Math.max(8, H - h - 8));
    }
    Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: opts.bare ? 'auto' : `${w}px`, height: opts.dialog || opts.bare ? 'auto' : `${h}px` });
    if (opts.minWidth) el.style.minWidth = `${opts.minWidth}px`;

    const win: Win = {
      id: opts.id, opts, el, body, minimized: false, maximized: false, snapped: null,
      setTitle: (t) => { opts.title = t; tt.textContent = t; el.setAttribute('aria-label', t); this.onChange(); },
      close: () => this.close(win),
      focus: () => this.focus(win),
      minimize: () => this.minimize(win),
    };
    this.wins.set(opts.id, win);
    this.order.push(win);
    this.layer.appendChild(el);
    opts.build(body, win);
    nameTools(body);
    if ((opts.maximized || small()) && !opts.dialog && !opts.bare) this.setMax(win, true, false);
    if (opts.bare) {
      el.querySelector('.xw-tb')?.remove();
      body.querySelectorAll<HTMLElement>('[data-drag]').forEach((h) => this.dragging(win, h));
      if (small()) Object.assign(el.style, { left: `${Math.max(0, (W - el.offsetWidth) / 2)}px`, top: '8px' });
      else if (opts.place === 'corner' && !fits) Object.assign(el.style, { left: `${Math.min(100, Math.max(8, W - el.offsetWidth - 8))}px`, top: `${Math.max(8, H - el.offsetHeight - 12)}px` });
    }

    // focus on any press inside the window
    el.addEventListener('pointerdown', () => this.focus(win), true);
    el.querySelector('.xw-close')?.addEventListener('click', () => this.close(win));
    el.querySelector('.xw-min')?.addEventListener('click', () => this.minimize(win));
    el.querySelector('.xw-max')?.addEventListener('click', () => this.setMax(win, !win.maximized));
    const bar = el.querySelector('.xw-tb') as HTMLElement | null;
    if (bar) {
      bar.addEventListener('dblclick', (e) => { if (!(e.target as HTMLElement).closest('.xw-b') && resizable) { if (win.snapped) this.unsnap(win); else this.setMax(win, !win.maximized); } });
      this.dragging(win, bar);
      // the window's menu (right-click on the title bar, or a click on its icon)
      const menu = (x: number, y: number) => this.sysMenu(win, x, y, resizable);
      bar.addEventListener('contextmenu', (e) => { if ((e.target as HTMLElement).closest('.xw-b')) return; e.preventDefault(); menu(e.clientX, e.clientY); });
      bar.querySelector('.xw-ico')?.addEventListener('click', (e) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); menu(r.left, r.bottom + 2); });
    }
    if (resizable) this.resizing(win);
    if (V.eleven && resizable) this.layouts(win);

    if (!calm()) el.animate(OPEN_FX, { duration: V.aero ? 230 : V.eleven ? 180 : 140, easing: V.modern ? 'cubic-bezier(.1,.9,.2,1)' : 'ease-out' });
    this.focus(win);
    (el.querySelector('[autofocus]') as HTMLElement | null)?.focus({ preventScroll: true });
    return win;
  }

  focus(win: Win) {
    if (win.minimized) this.restore(win);
    this.order = this.order.filter((w) => w !== win).concat(win);
    win.el.style.zIndex = String(++this.z);
    for (const w of this.wins.values()) w.el.classList.toggle('active', w === win);
    if (this.active !== win) {
      this.active = win;
      if (!win.el.contains(document.activeElement)) win.el.focus({ preventScroll: true });
      this.onChange();
    }
  }

  /** Clicking the desktop: every title bar turns inactive. */
  blurAll() {
    for (const w of this.wins.values()) w.el.classList.remove('active');
    if (this.active) { this.active = null; this.onChange(); }
  }

  close(win: Win) {
    if (!this.wins.has(win.id)) return;
    this.wins.delete(win.id);
    this.order = this.order.filter((w) => w !== win);
    const done = () => win.el.remove();
    if (calm()) done();
    else win.el.animate(CLOSE_FX, { duration: V.aero ? 170 : 110, easing: 'ease-in' }).finished.then(done, done);
    win.opts.onClose?.();
    if (this.active === win) {
      this.active = null;
      const next = [...this.order].reverse().find((w) => !w.minimized);
      if (next) this.focus(next);
      else this.onChange();
    } else this.onChange();
  }

  minimize(win: Win) {
    if (win.minimized) return;
    win.minimized = true;
    xsnd.minimize();
    const r = this.taskRect(win.id);
    const done = () => { win.el.hidden = true; };
    if (r && !calm()) {
      const b = win.el.getBoundingClientRect();
      const z = zoom();
      win.el.style.transformOrigin = 'top left';
      win.el.animate(
        [{ transform: 'none', opacity: 1 }, { transform: `translate(${(r.left - b.left) / z}px, ${(r.top - b.top) / z}px) scale(${r.width / b.width}, ${r.height / b.height})`, opacity: 0.3 }],
        { duration: 200, easing: 'cubic-bezier(.4,0,.8,.6)' },
      ).finished.then(done, done);
    } else done();
    win.el.classList.remove('active');
    if (this.active === win) {
      this.active = null;
      const next = [...this.order].reverse().find((w) => !w.minimized && w !== win);
      if (next) this.focus(next);
      else this.onChange();
    } else this.onChange();
  }

  restore(win: Win) {
    if (!win.minimized) return;
    win.minimized = false;
    win.el.hidden = false;
    xsnd.restore();
    const r = this.taskRect(win.id);
    if (r && !calm()) {
      const b = win.el.getBoundingClientRect();
      const z = zoom();
      win.el.style.transformOrigin = 'top left';
      win.el.animate(
        [{ transform: `translate(${(r.left - b.left) / z}px, ${(r.top - b.top) / z}px) scale(${r.width / b.width}, ${r.height / b.height})`, opacity: 0.3 }, { transform: 'none', opacity: 1 }],
        { duration: 200, easing: 'cubic-bezier(.2,.4,.6,1)' },
      );
    }
  }

  // ---------- « (Ne répond pas) »: the window greys out, and windows dragged meanwhile leave trails ----------
  private hungUntil = 0;
  private trailCanvas: HTMLCanvasElement | null = null;
  /** Freeze `win` (or the whole system) for `ms`: its title says « (Ne répond pas) », dragging paints trails. */
  hang(ms: number, win?: Win, label = '(Ne répond pas)') {
    this.hungUntil = performance.now() + ms;
    const title = win?.opts.title;
    if (win) { win.el.classList.add('frozen'); win.setTitle(`${title} ${label}`); }
    setTimeout(() => {
      if (win) { win.el.classList.remove('frozen'); if (title) win.setTitle(title); }
      // the screen « repaints »: trails vanish
      setTimeout(() => { this.trailCanvas?.remove(); this.trailCanvas = null; }, 400);
    }, ms);
  }
  private trail(win: Win) {
    if (!this.trailCanvas) {
      const c = document.createElement('canvas');
      c.className = 'xp-trails';
      c.width = this.layer.clientWidth;
      c.height = this.layer.clientHeight;
      this.layer.prepend(c);
      this.trailCanvas = c;
    }
    const g = this.trailCanvas.getContext('2d')!;
    const x = win.el.offsetLeft, y = win.el.offsetTop, w = win.el.offsetWidth, h = win.el.offsetHeight;
    const grad = g.createLinearGradient(0, y, 0, y + 28);
    grad.addColorStop(0, '#0997ff'); grad.addColorStop(0.1, '#0053ee'); grad.addColorStop(1, '#0050ee');
    g.fillStyle = '#0831d9';
    g.fillRect(x, y, w, h);
    g.fillStyle = grad;
    g.fillRect(x, y, w, 28);
    g.fillStyle = '#f4f4f4';
    g.fillRect(x + 3, y + 28, w - 6, h - 31);
    g.fillStyle = '#fff';
    g.font = '700 13px "Trebuchet MS", Tahoma, sans-serif';
    g.fillText(win.opts.title.slice(0, 60), x + 26, y + 19);
  }

  /** Taskbar button: minimize the window in front, bring back any other. */
  toggleFromTask(id: string) {
    const w = this.wins.get(id);
    if (!w) return;
    if (this.active === w && !w.minimized) this.minimize(w);
    else this.focus(w);
  }

  private saved = new WeakMap<Win, { left: string; top: string; width: string; height: string }>();
  setMax(win: Win, on: boolean, animate = true) {
    if (win.opts.dialog || on === win.maximized) return;
    if (!on && small()) return;
    const s = win.el.style;
    // a snapped window remembers the size it had before the snap, not the snapped one
    if (on && win.snapped) { this.saved.set(win, this.snapSaved.get(win) ?? { left: s.left, top: s.top, width: s.width, height: s.height }); win.snapped = null; win.el.classList.remove('snapped'); }
    else if (on) this.saved.set(win, { left: s.left, top: s.top, width: s.width, height: s.height });
    const from = win.el.getBoundingClientRect();
    win.maximized = on;
    win.el.classList.toggle('max', on);
    const btn = win.el.querySelector('.xw-max') as HTMLElement | null;
    if (btn) { const l = on ? this.S.restoreWin : this.S.maximize; btn.setAttribute('aria-label', l); btn.title = l; }
    if (on) Object.assign(s, { left: '0px', top: '0px', width: '100%', height: '100%' });
    else Object.assign(s, this.saved.get(win) ?? {});
    if (animate && !calm()) {
      const to = win.el.getBoundingClientRect();
      const z = zoom();
      win.el.style.transformOrigin = 'top left';
      win.el.animate(
        [{ transform: `translate(${(from.left - to.left) / z}px, ${(from.top - to.top) / z}px) scale(${from.width / to.width}, ${from.height / to.height})` }, { transform: 'none' }],
        { duration: 160, easing: 'ease-out' },
      );
    }
  }

  /** Keep where a program was left (and its size), so it reopens there. */
  private remember(win: Win) {
    if (!remembers(win.opts) || small() || win.maximized) return;
    const all = readPos();
    const el = win.el;
    all[win.id] = { x: el.offsetLeft, y: el.offsetTop, ...(win.opts.bare ? {} : { w: el.offsetWidth, h: el.offsetHeight }) };
    try { localStorage.setItem(POS_KEY, JSON.stringify(all)); } catch {}
  }

  private dragging(win: Win, bar: HTMLElement) {
    bar.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || (e.target as HTMLElement).closest('.xw-b, button, input, [data-nodrag]') || (small() && !win.opts.bare)) return;
      // XP and Vista: a maximized window stays put; 7 and 11 pull it back to its size when dragged away
      if ((win.maximized || win.snapped) && !V.snap) { if (win.maximized) return; }
      e.preventDefault();
      const z = zoom();
      const sx = e.clientX, sy = e.clientY;
      let ox = win.el.offsetLeft, oy = win.el.offsetTop;
      const W = this.layer.clientWidth, H = this.layer.clientHeight;
      let w = win.el.offsetWidth;
      let pending = win.maximized || !!win.snapped;
      let zone: string | null = null;
      // Aero Shake (7): the direction flips quickly, several times
      let lastX = sx, dir = 0, flips: number[] = [], shook = false;
      bar.setPointerCapture(e.pointerId);
      const lr = this.layer.getBoundingClientRect();
      const move = (ev: PointerEvent) => {
        if (pending) {
          if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
          // back to its size under the cursor, at the same place along the title bar
          const k = (sx - win.el.getBoundingClientRect().left) / win.el.getBoundingClientRect().width;
          if (win.maximized) this.setMax(win, false, false); else this.unsnap(win, false);
          w = win.el.offsetWidth;
          ox = (sx - lr.left) / z - k * w;
          oy = 0;
          pending = false;
        }
        const x = Math.min(Math.max(ox + (ev.clientX - sx) / z, 60 - w), W - 60);
        const y = Math.min(Math.max(oy + (ev.clientY - sy) / z, 0), H - 26);
        if (this.hungUntil > performance.now()) this.trail(win);
        win.el.style.left = `${x}px`;
        win.el.style.top = `${y}px`;
        if (V.snap) {
          const px = (ev.clientX - lr.left) / z, py = (ev.clientY - lr.top) / z;
          const edge = 6, corner = 40;
          const atL = px <= edge, atR = px >= W - edge, atT = py <= edge;
          zone = atT && !atL && !atR ? 'max'
            : atL ? (V.eleven && py < corner ? 'tl' : V.eleven && py > H - corner ? 'bl' : 'left')
            : atR ? (V.eleven && py < corner ? 'tr' : V.eleven && py > H - corner ? 'br' : 'right')
            : null;
          this.preview(zone);
        }
        if (V.seven && !shook) {
          const d = Math.sign(ev.clientX - lastX);
          if (d && Math.abs(ev.clientX - lastX) > 2) {
            if (dir && d !== dir) { const t = performance.now(); flips = flips.filter((f) => t - f < 700); flips.push(t); if (flips.length >= 4) { shook = true; this.shake(win); } }
            dir = d;
            lastX = ev.clientX;
          }
        }
      };
      const up = () => {
        bar.removeEventListener('pointermove', move); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up);
        this.preview(null);
        if (zone === 'max') this.setMax(win, true);
        else if (zone) this.snap(win, zone);
        else this.remember(win);
      };
      bar.addEventListener('pointermove', move);
      bar.addEventListener('pointerup', up);
      bar.addEventListener('pointercancel', up);
    });
  }

  // ---------- Snap (7, 11), Shake (7), snap layouts (11), the window's menu ----------
  private pv: HTMLElement | null = null;
  /** The outline where the window will land (7: a glass sheet, 11: a translucent rounded one). */
  private preview(zone: string | null) {
    if (!zone) { this.pv?.classList.remove('on'); return; }
    if (!this.pv) { this.pv = document.createElement('div'); this.pv.className = 'wsnap-pv'; this.layer.appendChild(this.pv); }
    const r = this.zoneRect(zone);
    Object.assign(this.pv.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px`, zIndex: String(this.z + 1) });
    requestAnimationFrame(() => this.pv?.classList.add('on'));
  }
  private zoneRect(zone: string) {
    const W = this.layer.clientWidth, H = this.layer.clientHeight;
    if (zone === 'max') return { x: 0, y: 0, w: W, h: H };
    const q = ZONES[zone];
    return { x: Math.round(q.x * W), y: Math.round(q.y * H), w: Math.round(q.w * W), h: Math.round(q.h * H) };
  }
  private snapSaved = new WeakMap<Win, { left: string; top: string; width: string; height: string }>();
  /** Snap a window to a part of the screen (it remembers its size, for when it is dragged away). */
  snap(win: Win, zone: string) {
    if (win.opts.dialog || win.opts.bare || small()) return;
    if (win.maximized) this.setMax(win, false, false);
    const s = win.el.style;
    if (!win.snapped) this.snapSaved.set(win, { left: s.left, top: s.top, width: s.width, height: s.height });
    const from = win.el.getBoundingClientRect();
    const r = this.zoneRect(zone);
    win.snapped = zone;
    win.el.classList.add('snapped');
    Object.assign(s, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
    if (!calm()) {
      const to = win.el.getBoundingClientRect();
      const z = zoom();
      win.el.style.transformOrigin = 'top left';
      win.el.animate([{ transform: `translate(${(from.left - to.left) / z}px, ${(from.top - to.top) / z}px) scale(${from.width / to.width}, ${from.height / to.height})` }, { transform: 'none' }], { duration: 170, easing: 'ease-out' });
    }
    this.focus(win);
  }
  unsnap(win: Win, animate = true) {
    if (!win.snapped) return;
    win.snapped = null;
    win.el.classList.remove('snapped');
    Object.assign(win.el.style, this.snapSaved.get(win) ?? {});
    if (animate && !calm()) win.el.animate([{ opacity: 0.6 }, { opacity: 1 }], { duration: 120 });
  }
  /** Windows key + arrows: up maximizes, down restores then minimizes, left and right snap (and come back). */
  snapKey(win: Win, key: string) {
    if (win.opts.dialog) return;
    if (key === 'ArrowUp') { if (win.snapped) this.unsnap(win); this.setMax(win, true); return; }
    if (key === 'ArrowDown') { if (win.maximized) this.setMax(win, false); else if (win.snapped) this.unsnap(win); else this.minimize(win); return; }
    const side = key === 'ArrowLeft' ? 'left' : 'right';
    if (win.snapped === side || (win.snapped && win.snapped !== side && ['left', 'right'].includes(win.snapped))) { this.unsnap(win); return; }
    this.snap(win, side);
  }
  /** Aero Shake: the other windows go down to the taskbar; shaking again brings them back. */
  private shaken: Win[] = [];
  private shake(win: Win) {
    const others = this.list().filter((w) => w !== win && !w.opts.dialog);
    const open = others.filter((w) => !w.minimized);
    if (open.length) { this.shaken = open; open.forEach((w) => this.minimize(w)); }
    else { this.shaken.filter((w) => this.wins.has(w.id)).forEach((w) => this.restore(w)); this.shaken = []; this.focus(win); }
  }
  /** 11's snap layouts: the Maximize button, hovered, shows the four arrangements; a zone snaps the window there. */
  private layouts(win: Win) {
    const btn = win.el.querySelector('.xw-max') as HTMLElement | null;
    if (!btn) return;
    let timer = 0, fly: HTMLElement | null = null;
    const hide = () => { clearTimeout(timer); fly?.remove(); fly = null; };
    const show = () => {
      if (fly || small() || !matchMedia('(hover: hover)').matches) return;
      fly = document.createElement('div');
      fly.className = 'w11-snapfly';
      fly.setAttribute('role', 'menu');
      fly.innerHTML = LAYOUTS.map((l, i) => `<div class="w11-lay w11-lay-${i}">${l.map((z) => `<button type="button" role="menuitem" data-z="${z}" aria-label="${z}"></button>`).join('')}</div>`).join('');
      const r = btn.getBoundingClientRect(), lr = this.layer.getBoundingClientRect(), z = zoom();
      Object.assign(fly.style, { left: `${Math.min((r.right - lr.left) / z - 230, this.layer.clientWidth - 248)}px`, top: `${(r.bottom - lr.top) / z + 4}px`, zIndex: String(this.z + 5) });
      this.layer.appendChild(fly);
      fly.addEventListener('pointerleave', () => { timer = window.setTimeout(hide, 300); });
      fly.addEventListener('pointerenter', () => clearTimeout(timer));
      fly.addEventListener('click', (e) => { const z2 = (e.target as HTMLElement).closest<HTMLElement>('[data-z]')?.dataset.z; if (z2) { hide(); this.snap(win, z2); } });
    };
    btn.addEventListener('pointerenter', () => { clearTimeout(timer); timer = window.setTimeout(show, 450); });
    btn.addEventListener('pointerleave', () => { clearTimeout(timer); timer = window.setTimeout(hide, 300); });
    btn.addEventListener('click', hide);
  }
  /** Restore, Move, Size, Minimize, Maximize, Close (Alt+F4). */
  private sysMenu(win: Win, x: number, y: number, resizable: boolean) {
    closeMenus();
    const fr = document.documentElement.lang.startsWith('fr');
    const host = this.layer.closest('#xp') as HTMLElement;
    popup([
      { label: fr ? 'Restaurer' : 'Restore', disabled: !(win.maximized || win.snapped), action: () => (win.snapped ? this.unsnap(win) : this.setMax(win, false)) },
      { label: fr ? 'Déplacer' : 'Move', disabled: true },
      { label: fr ? 'Taille' : 'Size', disabled: true },
      { label: fr ? 'Réduire' : 'Minimize', disabled: !!win.opts.dialog, action: () => this.minimize(win) },
      { label: fr ? 'Agrandir' : 'Maximize', disabled: !resizable || win.maximized, action: () => this.setMax(win, true) },
      { sep: true },
      { label: fr ? 'Fermer' : 'Close', bold: true, action: () => this.close(win) },
    ], x, y, host, { cls: 'xm-sys' });
  }

  private resizing(win: Win) {
    const minW = win.opts.minWidth ?? 260, minH = win.opts.minHeight ?? 160;
    win.el.querySelectorAll<HTMLElement>('[data-rs]').forEach((h) => {
      h.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || win.maximized || small()) return;
        e.preventDefault();
        e.stopPropagation();
        const d = h.dataset.rs!;
        const sx = e.clientX, sy = e.clientY;
        const r = { x: win.el.offsetLeft, y: win.el.offsetTop, w: win.el.offsetWidth, h: win.el.offsetHeight };
        h.setPointerCapture(e.pointerId);
        const z = zoom();
        const move = (ev: PointerEvent) => {
          const dx = (ev.clientX - sx) / z, dy = (ev.clientY - sy) / z;
          let { x, y, w, h: hh } = r;
          if (d.includes('e')) w = Math.max(minW, r.w + dx);
          if (d.includes('s')) hh = Math.max(minH, r.h + dy);
          if (d.includes('w')) { w = Math.max(minW, r.w - dx); x = r.x + r.w - w; }
          if (d.includes('n')) { hh = Math.max(minH, r.h - dy); y = Math.max(0, r.y + r.h - hh); }
          Object.assign(win.el.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${hh}px` });
        };
        const up = () => { h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); this.remember(win); };
        h.addEventListener('pointermove', move);
        h.addEventListener('pointerup', up);
        h.addEventListener('pointercancel', up);
      });
    });
  }
}
