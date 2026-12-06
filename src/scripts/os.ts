// Loaded on every page. Under Windows XP or macOS Big Sur (html.os-xp / html.os-mac, set before the first paint by the
// head script of Base.astro) it mounts that system, fetched only then. On the console, the « XP · 2005 | Mac · 2021 »
// pill travels back through the time tunnel to that system on this same page; « Changer de système » (Power, Settings)
// and the F8 key open the boot manager.
import { bootInto, currentSystem, yearOf, type SystemId } from '../systems/registry';

export function openBootManager(from: SystemId, opts: { onCancel?: () => void; skipShutdown?: boolean } = {}) {
  return import('../systems/bootmgr').then((m) => m.runBootManager(from, opts));
}

const sys = currentSystem();
if (sys !== 'console') {
  (sys === 'xp' ? import('../systems/xp/main').then((m) => m.mountXp()) : import('../systems/mac/main').then((m) => m.mountMac()))
    .catch((err) => {
      // The system could not load (offline, old browser): fall back to the console rather than a black screen.
      console.error(err);
      try { localStorage.setItem('mmc-os', 'console'); } catch {}
      location.reload();
    });
} else {
  document.addEventListener('click', (e) => {
    const b = (e.target as Element | null)?.closest?.<HTMLElement>('[data-switch-os]');
    if (!b) return;
    e.preventDefault();
    const to = b.dataset.switchOs;
    if (to === 'xp' || to === 'mac') travelTo(to, b);
    else openBootManager('console');
  });
  // Capture on window: the console intro listens on document in the capture phase and stops every key.
  addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'F8' || e.repeat || document.getElementById('bootmgr')) return;
      e.preventDefault();
      e.stopPropagation();
      openBootManager('console');
    },
    true,
  );
}

let travelling = false;
/** The pill: the page falls away into the time tunnel, back to the system's year, with the project's icon at the end. */
async function travelTo(id: SystemId, from: HTMLElement) {
  if (travelling || document.getElementById('bootmgr')) return;
  travelling = true;
  const [{ timeTunnel }, { unlock }] = await Promise.all([import('../systems/tunnel'), import('./sound')]);
  unlock();
  let icon: string | undefined;
  try { icon = JSON.parse(document.getElementById('page-data')?.textContent || '{}').icon; } catch {}
  await timeTunnel({ from: yearOf(currentSystem()), to: yearOf(id), origin: from.getBoundingClientRect(), behind: [document.body], icon, label: from.dataset.tunnelLabel });
  bootInto(id, { resume: true });
}
