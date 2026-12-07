// The real files of each Windows version: wallpapers, icons, account pictures, logos and sounds, downloaded from the
// fan archives thanked in credits.txt (public/win/<version>/). They replace the drawn icons, the painted wallpapers
// and the synthesized sounds of the running version; whatever has no real file keeps its drawing.
import { loadSample, sample } from '../../scripts/sound';
import { useFlag, useIconFiles } from './icons';
import { overrideSounds, soundOf } from './sounds';
import { useWallpapers, WALLPAPERS } from './wallpaper';
import type { WinId } from '../registry';

export type Real = {
  icons: Record<string, string>;
  walls: { id: string; label: Record<'fr' | 'en', string>; url: string; thumb: string; def: boolean; lock: boolean }[];
  /** Account pictures, by name (chess, guitar… on XP; default on 11). */
  pics: Record<string, string>;
  logos: Record<string, string>;
  sounds: Record<string, string>;
};

let cur: Real | null = null;
let thanks: Record<'fr' | 'en', string> = { fr: '', en: '' };
/** The running version's real files (null until loaded, or where there are none). */
export const real = () => cur;
/** Who to thank for them (credits.txt). */
export const realCredits = (lang: 'fr' | 'en') => thanks[lang];

// one chunk per version, fetched only for the version that runs
const MODS = import.meta.glob<{ real: Real; credits: Record<'fr' | 'en', string> }>('./real/*.ts');
export async function loadReal(win: WinId): Promise<Real | null> {
  try {
    const m = await MODS[`./real/${win}.ts`]?.();
    cur = m?.real ?? null;
    thanks = m?.credits ?? { fr: '', en: '' };
  } catch { cur = null; }
  return cur;
}

/** The profiles' pictures on the log-on screen: the version's real account pictures. */
const PROFILE_PICS: Record<string, string[]> = {
  recruiter: ['chess', 'lighthouse', 'default'],
  client: ['airplane', 'flower', 'beach', 'sailboat', 'orange-flower', 'default'],
  dev: ['astronaut', 'lift-off', 'rocket', 'robot', 'default'],
  player: ['soccer', 'ball', 'car', 'skater', 'dirt-bike', 'sports-balls', 'default'],
  avChess: ['chess', 'marbles'], avGuitar: ['guitar', 'bass-clef'], avCat: ['cat', 'kitten'], avRocket: ['lift-off', 'rocket', 'astronaut', 'paper-crane', 'sparkler'],
};

/** The site's sound names, and the real sounds that play them (the first one the version has). */
const SOUNDS: Record<string, string[]> = {
  startup: ['startup'], shutdown: ['shutdown'], logon: ['logon'], logoff: ['logoff', 'shutdown'],
  ding: ['ding'], error: ['error', 'criticalStop'], exclamation: ['exclamation', 'ding'],
  notify: ['balloon', 'notify'], minimize: ['minimize'], restore: ['restore', 'maximize'],
  crumple: ['recycle'], usbIn: ['hardwareInsert'], usbOut: ['hardwareRemove'], tada: ['tada'],
  // XP's and Vista's mail programs ring with the scheme's « Notify » (New Mail Notification); 11 has its own
  mail: ['notifyEmail', 'mail', 'notify'],
  // the click of Windows Explorer (« Start Navigation »), for a menu item and a folder that opens
  click: ['navigate'], open: ['navigate'],
};
/** Sounds a version's default scheme leaves silent: since Windows 8, Explorer no longer clicks. */
const SILENT: Partial<Record<WinId, string[]>> = { eleven: ['click', 'open'] };
/** Some originals are much quieter than others (11's start-up peaks at -21 dB). */
const GAIN: Record<string, number> = { startup: 0.55 };
const ELEVEN_GAIN: Record<string, number> = { startup: 2.4 };

export function applyReal(r: Real, win: WinId) {
  // icons, and the account pictures under the profiles' names
  const pics: Record<string, string> = {};
  for (const [id, names] of Object.entries(PROFILE_PICS)) {
    const hit = names.find((n) => r.pics[n]);
    if (hit) pics[id] = r.pics[hit];
  }
  for (const [k, u] of Object.entries(r.pics)) pics[`pic:${k}`] = u;
  useIconFiles({ ...r.icons, ...pics });
  if (r.logos.flag) useFlag(r.logos.flag);
  // wallpapers: the real ones, then the solid colours of the version
  if (r.walls.length) {
    const solid = Object.fromEntries(Object.entries(WALLPAPERS).filter(([, w]) => /^#[0-9a-f]{3,6}$/i.test(w.css.trim())));
    const walls = Object.fromEntries(r.walls.filter((w) => !w.lock).map((w) => [w.id, { css: `#1c3f7a url("${w.url}") center / cover no-repeat`, label: w.label, thumb: w.thumb }]));
    const def = r.walls.find((w) => w.def && !w.lock)?.id ?? Object.keys(walls)[0];
    useWallpapers({ ...walls, ...solid }, def);
  }
  // sounds: the recorded ones, the synthesized one stays as the fallback (a browser that cannot read the file)
  const over: Record<string, () => void> = {};
  for (const [name, cands] of Object.entries(SOUNDS)) {
    if (SILENT[win]?.includes(name)) { over[name] = () => {}; continue; }
    const k = cands.find((c) => r.sounds[c]);
    if (!k) continue;
    const url = r.sounds[k];
    const vol = 0.32 * ((win === 'eleven' ? ELEVEN_GAIN : GAIN)[name] ?? 1);
    const synth = soundOf(name);
    over[name] = () => sample(url, { vol, fallback: synth });
  }
  overrideSounds(over);
}

/** The lock screen's own picture (11), if the version has one. */
export const lockWall = () => cur?.walls.find((w) => w.lock)?.url ?? '';

/** Start-up and log-on play the moment the screen appears: fetch them beforehand. */
export function preloadSounds() {
  if (!cur) return;
  for (const k of ['startup', 'logon', 'shutdown', 'ding', 'error']) if (cur.sounds[k]) loadSample(cur.sounds[k]);
}
