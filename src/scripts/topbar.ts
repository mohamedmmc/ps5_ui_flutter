// The D-pad in the top bar, as on the console: ← → walk the tabs then the tools, ↓ leaves for the screen below.
// (The console and the screens with spatial navigation, src/scripts/system.ts, already move this way on their own.)
import { sfx } from './sound';
import { focusables } from './ui';

/** Handles an arrow key while the focus is in the top bar; true when it did. `below`: where ↓ goes. */
export function topbarKeys(e: KeyboardEvent, below: () => HTMLElement | null | undefined) {
  const a = document.activeElement as HTMLElement | null;
  const bar = a?.closest<HTMLElement>('.topbar');
  if (!a || !bar) return false;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    const list = focusables(bar);
    const n = list[Math.max(0, Math.min(list.length - 1, list.indexOf(a) + (e.key === 'ArrowRight' ? 1 : -1)))];
    if (n && n !== a) { n.focus({ preventScroll: true }); sfx.move(); }
    return true;
  }
  if (e.key === 'ArrowDown') {
    const n = below();
    if (!n) return false;
    e.preventDefault();
    n.focus({ preventScroll: true });
    sfx.move();
    return true;
  }
  return false;
}

/** The lit tab, where ↑ comes back to from the top of the screen. */
export function litTab() {
  const t = document.querySelector<HTMLElement>('.topbar .tab.active');
  return t && t.getClientRects().length ? t : null;
}
