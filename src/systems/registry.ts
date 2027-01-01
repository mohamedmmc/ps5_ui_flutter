// The systems this site can boot. The content (projects, media, profile) is shared; each system is a shell
// with its own boot, home screen, windows or pages, sounds and icons. Each one belongs to a year: the boot manager
// lists them in the order of time, and the time tunnel (tunnel.ts) travels between those years.
// The Windows family (XP, Vista, 7, 11) is one shell, src/systems/xp/, with a design layer per version. Its id `xp`
// stays as it was (the audience measurement knows it); the later versions are `vista`, `seven` and `eleven`.
export type SystemId = 'console' | 'xp' | 'vista' | 'seven' | 'eleven' | 'mac';
export type WinId = 'xp' | 'vista' | 'seven' | 'eleven';
export type Lang = 'fr' | 'en';
/** `slug`: its address in the « fun » mode, /fun/<slug>/ (and /fr/fun/<slug>/). */
type Sys = { id: SystemId; slug: string; year: number; name: Record<Lang, string>; soon?: boolean };

const LIST: Sys[] = [
  { id: 'xp', slug: 'windows-xp', year: 2005, name: { fr: 'Microsoft Windows XP Édition MMC', en: 'Microsoft Windows XP MMC Edition' } },
  { id: 'mac', slug: 'macos', year: 2021, name: { fr: 'macOS Big Sur Édition MMC', en: 'macOS Big Sur MMC Edition' } },
  { id: 'console', slug: 'ps5', year: 2026, name: { fr: 'MMC Console', en: 'MMC Console' } },
  { id: 'vista', slug: 'windows-vista', year: 2007, name: { fr: 'Microsoft Windows Vista Édition MMC', en: 'Microsoft Windows Vista MMC Edition' } },
  { id: 'seven', slug: 'windows-7', year: 2009, name: { fr: 'Microsoft Windows 7 Édition MMC', en: 'Microsoft Windows 7 MMC Edition' } },
  { id: 'eleven', slug: 'windows-11', year: 2021, name: { fr: 'Microsoft Windows 11 Édition MMC', en: 'Microsoft Windows 11 MMC Edition' } },
];

/** The Windows versions, in the order of the story: XP, then every Windows up to 11. */
export const WINDOWS: WinId[] = ['xp', 'vista', 'seven', 'eleven'];
export const isWindows = (id: string): id is WinId => (WINDOWS as string[]).includes(id);
const RANK: Record<SystemId, number> = { xp: 0, vista: 1, seven: 2, eleven: 3, mac: 4, console: 5 };
/** Every system in the order of time; in the same year, Windows comes before the Mac (the story goes 11, then Big Sur). */
export const SYSTEMS: Sys[] = [...LIST].sort((a, b) => a.year - b.year || RANK[a.id] - RANK[b.id]);
/** The system that comes after this one in time (Windows Update, Anytime Upgrade); the last one has none. */
export const nextSystem = (id: SystemId): SystemId | null => SYSTEMS[SYSTEMS.findIndex((s) => s.id === id) + 1]?.id ?? null;
/** The system of a year (Date and Time): the latest one of the family that had come out by then, or the console. */
export function systemForYear(y: number, family: SystemId[] = WINDOWS): SystemId | null {
  if (y >= yearOf('console')) return 'console';
  const fit = SYSTEMS.filter((s) => family.includes(s.id) && s.year <= y);
  return fit.length ? fit[fit.length - 1].id : null;
}

/** The year a system belongs to (XP 2005, Vista 2007, 7 2009, 11 2021, the console 2026, the Mac: see its line). */
export const yearOf = (id: SystemId) => LIST.find((s) => s.id === id)!.year;

/** Its name without the maker nor the edition: « Windows XP », « macOS Big Sur ». */
export const shortName = (id: SystemId, lang: Lang) => LIST.find((s) => s.id === id)!.name[lang].replace(/^Microsoft /, '').replace(/ (Édition MMC|MMC Edition)$/, '');
/** The system's own home, where it runs alone: /fun/windows-xp/, /fr/fun/windows-xp/. */
export const homeOf = (id: SystemId, lang: Lang) => `${lang === 'fr' ? '/fr' : ''}/fun/${LIST.find((s) => s.id === id)!.slug}/`;
/** The page of the « fun » mode where a system runs alone, in either language. */
export const isFun = (path: string) => /^\/(fr\/)?fun\//.test(path);
/** The site's own home, above every system: the studio. */
export const studioHome = (lang: Lang) => (lang === 'fr' ? '/fr/' : '/');
export const systemAt = (slug: string): SystemId | null => LIST.find((s) => s.slug === slug)?.id ?? null;

export const pageLang = (): Lang => (document.documentElement.lang === 'en' ? 'en' : 'fr');
export const currentSystem = (): SystemId => {
  const c = document.documentElement.classList;
  // every Windows version also carries os-xp (the Windows shell): the version's own class comes first
  return c.contains('os-vista') ? 'vista' : c.contains('os-seven') ? 'seven' : c.contains('os-eleven') ? 'eleven' : c.contains('os-xp') ? 'xp' : c.contains('os-mac') ? 'mac' : 'console';
};
/** A moment for the audience measurement (src/scripts/stats.ts): a switch, a program opened, a profile picked… `c`: what it
 *  was opened by. « back », « desk » and « ready » come from the studio (src/studio/core/audience.ts). */
export type Moment = 'switch' | 'open' | 'profile' | 'play' | 'out' | 'back' | 'desk' | 'ready';
export const stat = (n: Moment, a: string, b?: string, c?: string) => dispatchEvent(new CustomEvent('mmc-stat', { detail: { n, a, b, c } }));

/** Where a Windows version remembers who logged on in this tab (XP keeps its old key). */
export const sessionKey = (id: SystemId) => (id === 'mac' ? 'mmc-mac-session' : id === 'xp' ? 'mmc-xp-session' : `mmc-${id}-session`);

/**
 * Remember the system and reload into it. By default, its full boot (XP: boot screen + log-on; the console: its intro).
 * `resume`: a trip through the time tunnel keeps the session: Windows opens straight on its desktop when this tab has
 * already logged on (the log-on comes on the first trip only), the Mac skips its grey boot, the console its intro.
 * `path`: land on another page (a game's ISO lands on its title screen). `launch`: play the game's studio splash.
 */
export function bootInto(id: SystemId, { path, resume = false, launch = false }: { path?: string; resume?: boolean; launch?: boolean } = {}) {
  stat('switch', id);
  try {
    sessionStorage.setItem('mmc-os', id);
    if (resume) {
      if (id === 'console') sessionStorage.setItem('mmc-boot', '1');
    } else {
      sessionStorage.setItem('mmc-os-boot', id);
      if (id === 'console') sessionStorage.removeItem('mmc-boot');
      else sessionStorage.removeItem(sessionKey(id));
    }
    if (launch) sessionStorage.setItem('mmc-launch', String(Date.now()));
  } catch {}
  // Stay on the same page: XP reopens the window of this address, the console opens this page.
  // ?os= is dropped, or it would force the system we are leaving; so is the console's one-shot ?intro=.
  // A page of the « fun » mode belongs to one system: the next one has its own.
  const u = new URL(isFun(path ?? location.pathname) ? homeOf(id, pageLang()) : path ?? location.href, location.href);
  u.searchParams.delete('os');
  u.searchParams.delete('intro');
  location.href = u.pathname + u.search;
}
