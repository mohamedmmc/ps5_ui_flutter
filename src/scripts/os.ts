// Loaded on every page. Under Windows (XP, Vista, 7 or 11: html.os-xp, plus html.os-vista / os-seven / os-eleven) or
// the Mac (html.os-mac), set before the first paint by the head script of Base.astro, it mounts that system, fetched
// only then. On the console, the timeline pill (SysTools.astro: « Windows ▾ | Mac ») travels back through the time
// tunnel to that system on this same page; its Windows menu lists the versions and the boot menu. « Changer de
// système » (Power, Settings) and the F8 key open the boot manager.
import { bootInto, currentSystem, isWindows, yearOf, type SystemId } from '../systems/registry';

export function openBootManager(from: SystemId, opts: { onCancel?: () => void; skipShutdown?: boolean } = {}) {
  return import('../systems/bootmgr').then((m) => m.runBootManager(from, opts));
}

const sys = currentSystem();
if (sys !== 'console') {
  (isWindows(sys) ? import('../systems/xp/main').then((m) => m.mountXp()) : import('../systems/mac/main').then((m) => m.mountMac()))
    .catch((err) => {
      // The system could not load (offline, old browser): fall back to the console rather than a black screen.
      console.error(err);
      try { localStorage.setItem('mmc-os', 'console'); } catch {}
      location.reload();
    });
} else {
  const winMenu = windowsMenu();
  document.addEventListener('click', (e) => {
    const b = (e.target as Element | null)?.closest?.<HTMLElement>('[data-switch-os]');
    if (!b) return;
    e.preventDefault();
    const to = b.dataset.switchOs;
    // a version picked in the Windows menu: the tunnel opens from the pill, where the menu came from
    const origin = b.closest('[data-os-menu]') ? document.querySelector<HTMLElement>('[data-os-win]') ?? b : b;
    winMenu?.close(false);
    if (to === 'mac' || (to && isWindows(to))) travelTo(to as SystemId, origin, b.dataset.tunnelLabel);
    else openBootManager('console');
  });
  // Capture on window: the console intro listens on document in the capture phase and stops every key.
  addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'F8' || e.repeat || document.getElementById('bootmgr')) return;
      e.preventDefault();
      e.stopPropagation();
      winMenu?.close(false);
      openBootManager('console');
    },
    true,
  );
}

/**
 * The Windows segment of the timeline pill opens a menu under it: XP, Vista, 7, 11 (in the order of time), then the
 * boot menu. Arrows move, Escape or a click outside closes it, focus goes back to the pill; it gives way to any other
 * panel (the console's « mmc-overlay » event), and opens one too so the profile menu closes.
 */
function windowsMenu() {
  const btn = document.querySelector<HTMLElement>('[data-os-win]');
  const menu = document.querySelector<HTMLElement>('[data-os-menu]');
  if (!btn || !menu) return null;
  const items = () => [...menu.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  let open = false;
  const outside = (e: Event) => { if (!menu.contains(e.target as Node) && !btn.contains(e.target as Node)) close(false); };
  const place = () => {
    // keep the menu on screen (on phones the pill sits near the right edge)
    menu.style.left = '0px';
    const r = menu.getBoundingClientRect();
    const over = r.right - (innerWidth - 8);
    if (over > 0) menu.style.left = `${-Math.min(over, r.left - 8)}px`;
  };
  const sound = (k: 'open' | 'back' | 'move') => import('./sound').then((m) => { m.unlock(); m.sfx[k](); }).catch(() => {});
  function show() {
    if (open) return;
    dispatchEvent(new CustomEvent('mmc-overlay'));
    open = true;
    menu!.hidden = false;
    btn!.setAttribute('aria-expanded', 'true');
    place();
    sound('open');
    document.addEventListener('pointerdown', outside, true);
    setTimeout(() => items()[0]?.focus({ preventScroll: true }), 30);
  }
  function close(restore = true) {
    if (!open) return;
    open = false;
    menu!.hidden = true;
    btn!.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', outside, true);
    if (restore) { sound('back'); btn!.focus({ preventScroll: true }); }
  }
  btn.addEventListener('click', () => (open ? close() : show()));
  addEventListener('mmc-overlay', () => { if (open) close(false); });
  menu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === 'Menu' || e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === 'Tab') { close(false); return; }
    const list = items();
    const i = list.indexOf(document.activeElement as HTMLElement);
    const to = e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : null;
    if (to === null) { if (e.key.startsWith('Arrow')) { e.preventDefault(); e.stopPropagation(); } return; }
    e.preventDefault(); e.stopPropagation();
    list[(to + list.length) % list.length]?.focus({ preventScroll: true });
    sound('move');
  });
  // the arrow keys on the pill open the menu too, as on a desktop menu button
  btn.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' || open) return;
    e.preventDefault(); e.stopPropagation();
    show();
  });
  return { close };
}

let travelling = false;
/** The pill: the page falls away into the time tunnel, back to the system's year, with the project's icon at the end. */
async function travelTo(id: SystemId, from: HTMLElement, label?: string) {
  if (travelling || document.getElementById('bootmgr')) return;
  travelling = true;
  const [{ timeTunnel, TINTS }, { unlock }] = await Promise.all([import('../systems/tunnel'), import('./sound')]);
  unlock();
  let icon: string | undefined;
  try { icon = JSON.parse(document.getElementById('page-data')?.textContent || '{}').icon; } catch {}
  await timeTunnel({ from: yearOf(currentSystem()), to: yearOf(id), origin: from.getBoundingClientRect(), behind: [document.body], icon, label, tint: TINTS[id] });
  bootInto(id, { resume: true });
}
