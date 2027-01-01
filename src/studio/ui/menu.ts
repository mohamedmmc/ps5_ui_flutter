// A small menu above or below its button: the filters of the dock, and the systems of the « fun » mode. While one is
// open, the keys belong to it.
import { focusOn, panel } from '../core/dom';

export interface Menu { open(): void; close(back?: boolean): void }
type Opened = Menu & { box: HTMLElement; button: HTMLElement };
let opened: Opened | null = null;
export const menuOpen = () => !!opened;
export const closeMenus = () => opened?.close(false);

/** `start`: the line that has the focus when it opens. */
export function menu(button: HTMLElement, box: HTMLElement, start: () => number = () => 0): Menu {
  const me: Opened = {
    box, button,
    open() {
      closeMenus();
      opened = me;
      box.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      focusOn(box.querySelectorAll<HTMLElement>('button,a')[start()]);
    },
    close(back = true) {
      if (opened !== me) return;
      opened = null;
      box.hidden = true;
      button.setAttribute('aria-expanded', 'false');
      if (back) focusOn(button);
    },
  };
  button.onclick = () => (opened === me ? me.close() : me.open());
  return me;
}
/** True when a menu has taken the key. */
export function menuKeys(e: KeyboardEvent) {
  if (!opened || panel.open) return false;
  const all = [...opened.box.querySelectorAll<HTMLElement>('button,a')], k = all.indexOf(document.activeElement as HTMLElement);
  const to = { ArrowDown: (k + 1) % all.length, ArrowUp: (k < 0 ? 0 : k - 1 + all.length) % all.length, Home: 0, End: all.length - 1 }[e.key];
  if (to !== undefined) { e.preventDefault(); focusOn(all[to]); all[to].scrollIntoView({ block: 'nearest' }); }
  else if (e.key === 'Escape') { e.preventDefault(); opened.close(); }
  else if (e.key === 'Tab') opened.close();
  else if (e.key !== 'Enter' && e.key !== ' ') e.preventDefault();
  return true;
}
export function initMenus() {
  const outside = (e: Event) => { const at = e.target as Node; if (opened && !opened.box.contains(at) && !opened.button.contains(at)) closeMenus(); };
  addEventListener('pointerdown', outside);
  document.addEventListener('focusin', outside);
}
