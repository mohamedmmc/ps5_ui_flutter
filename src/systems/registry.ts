// The systems this site can boot. The content (projects, media, profile) is shared; each system is a shell
// with its own boot, home screen, windows or pages, sounds and icons. Each one belongs to a year: the boot manager
// lists them in the order of time, and the time tunnel (tunnel.ts) travels between those years.
export type SystemId = 'console' | 'xp' | 'mac';
export type Lang = 'fr' | 'en';

export const SYSTEMS: { id: SystemId; year: number; name: Record<Lang, string>; soon?: boolean }[] = [
  { id: 'xp', year: 2005, name: { fr: 'Microsoft Windows XP Édition MMC', en: 'Microsoft Windows XP MMC Edition' } },
  { id: 'mac', year: 2007, name: { fr: 'Mac OS X Leopard Édition MMC', en: 'Mac OS X Leopard MMC Edition' } },
  { id: 'console', year: 2026, name: { fr: 'MMC Console', en: 'MMC Console' } },
];

/** The year a system belongs to (XP 2005, the Mac 2007, the console 2026). */
export const yearOf = (id: SystemId) => SYSTEMS.find((s) => s.id === id)!.year;

export const pageLang = (): Lang => (document.documentElement.lang === 'en' ? 'en' : 'fr');
export const currentSystem = (): SystemId => {
  const c = document.documentElement.classList;
  return c.contains('os-xp') ? 'xp' : c.contains('os-mac') ? 'mac' : 'console';
};

/**
 * Remember the system and reload into it. By default, its full boot (XP: boot screen + log-on; the console: its intro).
 * `resume`: a trip through the time tunnel keeps the session: XP opens straight on its desktop when this tab has
 * already logged on (the log-on comes on the first trip only), the Mac skips its grey boot, the console its intro.
 * `path`: land on another page (a game's ISO lands on its title screen). `launch`: play the game's studio splash.
 */
export function bootInto(id: SystemId, { path, resume = false, launch = false }: { path?: string; resume?: boolean; launch?: boolean } = {}) {
  try {
    localStorage.setItem('mmc-os', id);
    if (resume) {
      if (id === 'console') sessionStorage.setItem('mmc-boot', '1');
    } else {
      sessionStorage.setItem('mmc-os-boot', id);
      if (id === 'console') sessionStorage.removeItem('mmc-boot');
      else sessionStorage.removeItem(id === 'xp' ? 'mmc-xp-session' : 'mmc-mac-session');
    }
    if (launch) sessionStorage.setItem('mmc-launch', String(Date.now()));
  } catch {}
  // Stay on the same page: XP reopens the window of this address, the console opens this page.
  // ?os= is dropped, or it would force the system we are leaving; so is the console's one-shot ?intro=.
  const u = new URL(path ?? location.href, location.href);
  u.searchParams.delete('os');
  u.searchParams.delete('intro');
  location.href = u.pathname + u.search;
}
