// What every part of Mac OS X Leopard, édition MMC gets: the shared content (/os/<lang>.json, the same as XP's),
// the words, the window manager and the actions it can trigger.
import type { XData, XProject } from '../xp/types';
import type { MStrings } from './strings';
import type { MWM } from './wm';

export type MCtx = {
  D: XData;
  S: MStrings;
  root: HTMLElement;
  wm: MWM;
  open: (target: string) => void;
  bySlug: (slug: string) => XProject | undefined;
  setWall: (id: string) => void;
  wall: () => string;
  /** Through the time tunnel to another system (Startup Disk, a project's « Fiche complète »). */
  travel: (to: 'xp' | 'console', o?: { path?: string; icon?: string; year?: number; launch?: boolean }) => void;
  /** A project opened here is a recent item for every system (mmc-recent). */
  remember: (slug: string) => void;
};

/** MouseCraft (in the menu bar) can reverse the wheel: Cover Flow and Time Machine follow it. */
/** On a phone or a saved-data connection a trailer plays in its SD cut (every trailer has one beside it). */
export const sdSrc = (src: string) => {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return (innerWidth < 900 || c?.saveData) && /\/media\/trailer\/[^/]+\/trailer\.mp4$/.test(src) ? src.replace(/trailer\.mp4$/, 'trailer-sd.mp4') : src;
};
export const wheelSign = () => { try { return localStorage.getItem('mmc-mac-mc') === 'invert' ? -1 : 1; } catch { return 1; } };
