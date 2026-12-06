// Library and Profile screens: top bar, quick menu, search, settings, and a D-pad that moves by position on the page.
import { sfx, unlock } from './sound';
import { $, clock, copyButtons, focusables, gamepad, goHome, overlayOpen, profileMenu, quickMenu, reduced, revealOnScroll, searchPanel, settingsPanel, soundButtons, withModifier } from './ui';

/** The focusable element nearest to `from` in a direction (spatial navigation, like a console's D-pad). */
function nearest(from: HTMLElement, key: string, list: HTMLElement[]) {
  const r = from.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let best: HTMLElement | null = null;
  let bestD = Infinity;
  for (const x of list) {
    if (x === from) continue;
    const q = x.getBoundingClientRect();
    if (!q.width || !q.height) continue;
    const dx = q.left + q.width / 2 - cx, dy = q.top + q.height / 2 - cy;
    const sameRow = Math.abs(dy) < Math.max(r.height, q.height) * 0.6;
    const ok = key === 'ArrowRight' ? dx > 4 && sameRow : key === 'ArrowLeft' ? dx < -4 && sameRow : key === 'ArrowDown' ? dy > r.height * 0.4 : dy < -r.height * 0.4;
    if (!ok) continue;
    const d = key === 'ArrowRight' || key === 'ArrowLeft' ? Math.abs(dx) : Math.abs(dy) * 1 + Math.abs(dx) * 0.6;
    if (d < bestD) { bestD = d; best = x; }
  }
  return best;
}

export function initSystemPage() {
  const D = JSON.parse($('#page-data')?.textContent || '{}');
  clock(D.lang);
  soundButtons();
  copyButtons(D.copied || '');
  const qm = quickMenu();
  profileMenu();
  searchPanel();
  settingsPanel();
  revealOnScroll();
  gamepad();

  document.addEventListener('keydown', (e) => {
    if (withModifier(e) || overlayOpen() || $('dialog[open]') || $('.cine')) return;
    if (qm.isOpen()) { if (e.key === 'Escape' || e.key === 'Menu' || e.key === 'Backspace') { e.preventDefault(); qm.close(); } return; }
    if (e.key === 'Menu') { e.preventDefault(); qm.toggle(); return; }
    const a = document.activeElement as HTMLElement | null;
    if (a && /input|textarea|select/i.test(a.tagName)) return;
    const onBody = !a || a === document.body;
    if (e.key === 'Escape' || (e.key === 'Backspace' && onBody)) {
      e.preventDefault(); unlock(); sfx.back(); goHome(D.home);
      return;
    }
    if (!e.key.startsWith('Arrow')) return;
    const all = focusables(document.body).filter((x) => !x.closest('[data-qm-panel], [data-search], [data-settings]'));
    if (onBody) {
      // A real keyboard on an unfocused page keeps its scrolling; a controller lands on the first tile.
      if (e.isTrusted) return;
      e.preventDefault();
      (($('[data-grid] a') as HTMLElement | null) ?? all[0])?.focus();
      return;
    }
    const n = nearest(a!, e.key, all);
    if (!n) return;
    e.preventDefault();
    n.focus({ preventScroll: true });
    n.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
    sfx.move();
  });
}
