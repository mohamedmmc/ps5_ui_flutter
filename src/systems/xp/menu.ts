// Popup menus with cascades: the desktop's right-click menu and Start › All Programs.
import { iconImg } from './icons';
import { zoom } from './settings';
import { xsnd } from './sounds';

export type MenuItem = {
  label?: string;
  icon?: string;
  bold?: boolean;
  disabled?: boolean;
  sep?: boolean;
  sub?: MenuItem[];
  action?: () => void;
};

let openRoot: { close: () => void } | null = null;
/** Phones: menus become full-width panels at the bottom, and a submenu replaces its parent with a « ‹ » row to go back. */
const narrow = () => innerWidth < 700;
export const closeMenus = () => openRoot?.close();

/**
 * Show a menu at (x, y) inside `host` (viewport coordinates). With `anchor` (an element), it opens beside it
 * like a cascade. Returns a handle to close it.
 */
export function popup(items: MenuItem[], x: number, y: number, host: HTMLElement, opts: { cls?: string; onClose?: () => void; keep?: HTMLElement[] } = {}) {
  closeMenus();
  const menus: HTMLElement[] = [];

  const sheet = narrow();
  const build = (list: MenuItem[], px: number, py: number, depth: number, leftOf?: number, title?: string): HTMLElement => {
    const m = document.createElement('div');
    m.className = `xm${opts.cls && depth === 0 ? ` ${opts.cls}` : ''}${sheet ? ' xm-sheet' : ''}`;
    m.setAttribute('role', 'menu');
    if (sheet && depth > 0) {
      const back = document.createElement('button');
      back.type = 'button';
      back.className = 'xm-i xm-back';
      back.setAttribute('role', 'menuitem');
      back.innerHTML = '<span class="xm-l"></span>';
      (back.querySelector('.xm-l') as HTMLElement).textContent = title ?? '';
      back.addEventListener('click', (e) => {
        e.stopPropagation();
        const parent = menus[depth - 1];
        menus.splice(depth).forEach((c) => c.remove());
        parent.hidden = false;
        parent.querySelectorAll('.xm-i.open').forEach((o) => o.classList.remove('open'));
      });
      m.appendChild(back);
    }
    let child: HTMLElement | null = null;
    let timer = 0;
    const closeChild = () => {
      if (!child) return;
      const i = menus.indexOf(child);
      menus.splice(i).forEach((c) => c.remove());
      m.querySelectorAll('.xm-i.open').forEach((b) => b.classList.remove('open'));
      child = null;
    };
    for (const it of list) {
      if (it.sep) { const s = document.createElement('div'); s.className = 'xm-sep'; m.appendChild(s); continue; }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `xm-i${it.bold ? ' bold' : ''}${it.sub ? ' has-sub' : ''}`;
      b.setAttribute('role', 'menuitem');
      if (it.disabled) b.disabled = true;
      b.innerHTML = `${it.icon ? iconImg(it.icon, 16, 'xm-ic') : '<span class="xm-ic"></span>'}<span class="xm-l"></span>${it.sub ? '<span class="xm-arr"></span>' : ''}`;
      (b.querySelector('.xm-l') as HTMLElement).textContent = it.label ?? '';
      const openSub = () => {
        if (!it.sub) return;
        if (b.classList.contains('open')) return;
        closeChild();
        b.classList.add('open');
        const r = b.getBoundingClientRect();
        child = build(it.sub, r.right - 3, r.top - 3, depth + 1, r.left + 3, it.label);
        if (sheet) m.hidden = true;
      };
      b.addEventListener('pointerenter', () => {
        if (sheet) return;
        clearTimeout(timer);
        b.focus({ preventScroll: true });
        if (it.sub) timer = window.setTimeout(openSub, 120);
        else timer = window.setTimeout(closeChild, 250);
      });
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        if (it.sub) { openSub(); (child?.querySelector('.xm-i:not(:disabled)') as HTMLElement | null)?.focus(); return; }
        if (it.disabled) return;
        xsnd.click();
        closeAll();
        it.action?.();
      });
      b.addEventListener('keydown', (e) => {
        const items = [...m.querySelectorAll<HTMLButtonElement>(':scope > .xm-i:not(:disabled)')];
        const k = items.indexOf(b);
        if (e.key === 'ArrowDown') { e.preventDefault(); items[(k + 1) % items.length]?.focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); items[(k - 1 + items.length) % items.length]?.focus(); }
        else if (e.key === 'ArrowRight' && it.sub) { e.preventDefault(); openSub(); (child?.querySelector('.xm-i:not(:disabled)') as HTMLElement | null)?.focus(); }
        else if (e.key === 'ArrowLeft' && depth > 0) { e.preventDefault(); const parent = menus[depth - 1]; menus.splice(depth).forEach((c) => c.remove()); (parent.querySelector('.xm-i.open') as HTMLElement | null)?.focus(); parent.querySelectorAll('.xm-i.open').forEach((o) => o.classList.remove('open')); }
        else if (e.key === 'Escape') { e.preventDefault(); closeAll(); }
      });
      m.appendChild(b);
    }
    host.appendChild(m);
    menus.push(m);
    if (sheet) { (m.querySelector('.xm-i') as HTMLElement | null)?.focus({ preventScroll: true }); return m; }
    // keep inside the screen: flip to the left of the parent item, slide up from the bottom
    const r = m.getBoundingClientRect();
    const hr = host.getBoundingClientRect();
    let left = px, top = py;
    // « xm-up »: a menu of the taskbar or of the Start menu's foot opens above the point it was asked from
    if (depth === 0 && opts.cls?.split(' ').includes('xm-up')) top = Math.max(hr.top + 2, py - r.height);
    if (left + r.width > hr.right - 2) left = leftOf !== undefined ? leftOf - r.width : hr.right - r.width - 2;
    if (top + r.height > hr.bottom - 2) top = Math.max(hr.top + 2, hr.bottom - r.height - 2);
    const z = zoom();
    m.style.left = `${(left - hr.left) / z}px`;
    m.style.top = `${(top - hr.top) / z}px`;
    return m;
  };

  const outside = (e: PointerEvent) => {
    const t = e.target as Node;
    if (menus.some((m) => m.contains(t)) || opts.keep?.some((k) => k.contains(t))) return;
    closeAll();
  };
  function closeAll() {
    menus.splice(0).forEach((m) => m.remove());
    document.removeEventListener('pointerdown', outside, true);
    if (openRoot === handle) openRoot = null;
    opts.onClose?.();
  }
  const handle = { close: closeAll, el: build(items, x, y, 0) };
  openRoot = handle;
  setTimeout(() => document.addEventListener('pointerdown', outside, true), 0);
  return handle;
}
