// The design layer of each Windows version after XP: stylesheets, wallpapers, icons, logo, boot screen and sounds.
// XP's own design is the base (xp.css, wallpaper.ts, icons.ts, sounds.ts); Vista, 7 and 11 load themes/<version>.ts
// on top of it, and only when that version runs, so XP (and the console) never download them.
import type { Strings } from './strings';
import type { XData } from './types';
import { WIN } from './win';

export type Wall = { css: string; label: Record<'fr' | 'en', string>; thumb?: string };
export type Theme = {
  /** Stylesheet URLs, in order (aero.css then the version's). */
  css: string[];
  walls: Record<string, Wall>;
  /** The default wallpaper. */
  wall: string;
  /** Icons redrawn for the version (SVG markup), over XP's. */
  icons: Record<string, string>;
  /** The logo: flag or orb, and the version's name. */
  brand: (id: string, S: Strings) => string;
  /** The Start button's face (orb, four squares). */
  startFace: (id: string) => string;
  /** The boot screen's content (black, the version's progress animation). */
  boot: (S: Strings) => string;
  /** The version's sounds, over XP's (same names). */
  sounds: Record<string, (...a: never[]) => void>;
  /** Windows 11: a lock screen (clock over the picture) before the sign-in. */
  lock?: (root: HTMLElement, D: XData, S: Strings) => Promise<void>;
};

let cur: Theme | null = null;
/** The running version's design, or null on XP. */
export const theme = () => cur;

export async function loadTheme(): Promise<Theme | null> {
  if (WIN === 'vista') cur = (await import('./themes/vista')).theme;
  else if (WIN === 'seven') cur = (await import('./themes/seven')).theme;
  else if (WIN === 'eleven') cur = (await import('./themes/eleven')).theme;
  return cur;
}

export const svgUrl = (s: string) => `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}")`;
export const svgBg = (s: string, base: string) => `${svgUrl(s)} center / cover no-repeat, ${base}`;
