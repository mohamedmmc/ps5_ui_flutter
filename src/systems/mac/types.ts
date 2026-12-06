// What every part of macOS Big Sur, édition MMC gets: the shared content (/os/<lang>.json, the same as XP's), the words,
// the window manager, the year it lives in and the actions it can trigger.
import type { XData, XProject } from '../xp/types';
import type { SystemId } from '../registry';
import type { MStrings } from './strings';
import type { MWM } from './wm';

/**
 * Where Boot Camp restarts: Windows. 'xp' for now; the integrator switches it to 'eleven' once the Windows family
 * (XP, Vista, 7, 11) lands in the registry.
 */
export const BOOT_CAMP_TARGET: SystemId = 'xp';

export type MenuItem = { label?: string; key?: string; action?: () => void; disabled?: boolean; sep?: boolean; sub?: MenuItem[]; check?: boolean };

export type MCtx = {
  D: XData;
  S: MStrings;
  root: HTMLElement;
  wm: MWM;
  /** The year this Mac lives in (yearOf('mac')), and its clock: the real day and time, that year. */
  year: number;
  now: () => Date;
  open: (target: string) => void;
  bySlug: (slug: string) => XProject | undefined;
  setWall: (id: string) => void;
  wall: () => string;
  /** Through the time tunnel to another system (Boot Camp, PS Remote Play, Startup Disk, a project's « Fiche complète »). */
  travel: (to: SystemId, o?: { path?: string; icon?: string; year?: number; launch?: boolean }) => void;
  /** A project opened here is a recent item for every system (mmc-recent). */
  remember: (slug: string) => void;
  recent: () => string[];
  /** A menu at a point (right-click, the Dock, the app's own buttons). */
  menu: (items: MenuItem[], x: number, y: number) => void;
  /** The Mac's own settings (localStorage mmc-mac-<key>): appearance, accent, Dock; set() applies them at once. */
  pref: (key: string) => string | null;
  setPref: (key: string, value: string) => void;
};

/** On a phone or a saved-data connection a trailer plays in its SD cut (every trailer has one beside it). */
export const sdSrc = (src: string) => {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return (innerWidth < 900 || c?.saveData) && /\/media\/trailer\/[^/]+\/trailer\.mp4$/.test(src) ? src.replace(/trailer\.mp4$/, 'trailer-sd.mp4') : src;
};
/** MouseCraft (in the menu bar) can reverse the wheel: the Finder's gallery and Time Machine follow it. */
export const wheelSign = () => { try { return localStorage.getItem('mmc-mac-mc') === 'invert' ? -1 : 1; } catch { return 1; } };
export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
export const coarse = () => matchMedia('(hover: none)').matches;
export const phone = () => innerWidth < 700;
export const trailerOf = (p: XProject) => p.videos.find((v) => v.src.includes('/media/trailer/')) ?? p.videos.find((v) => v.orientation === 'landscape') ?? p.videos[0];
/** Small monochrome symbols in the manner of Big Sur's sidebars and toolbars (stroke = currentColor). */
export const GLY: Record<string, string> = {
  recents: '<path d="M8 2.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11ZM8 5v3.2l2.2 1.4"/>',
  folder: '<path d="M2 4.5c0-.6.4-1 1-1h3l1.3 1.3H13c.6 0 1 .4 1 1V12c0 .6-.4 1-1 1H3c-.6 0-1-.4-1-1Z"/>',
  apps: '<path d="M8 2.5 13.5 13M8 2.5 2.5 13M4.6 9.2h6.8"/>',
  desktop: '<rect x="2" y="3" width="12" height="8" rx="1"/><path d="M6 13.5h4M8 11v2.5"/>',
  doc: '<path d="M4 2h5l3 3v9H4Z"/><path d="M9 2v3h3"/>',
  hd: '<rect x="1.8" y="4.5" width="12.4" height="7" rx="1.5"/><path d="M4.5 9h4"/><circle cx="11.5" cy="9" r=".5"/>',
  eject: '<path d="M8 4l4.5 5h-9ZM3.5 12h9"/>',
  projects: '<circle cx="8" cy="9.2" r="4"/><circle cx="8" cy="3" r="1"/>',
  trash: '<path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.3 4.5l.7 9h6l.7-9"/>',
  back: '<path d="M10 3 5 8l5 5"/>',
  fwd: '<path d="M6 3l5 5-5 5"/>',
  grid: '<rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="9" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="2.5" y="9" width="4.5" height="4.5" rx="1"/><rect x="9" y="9" width="4.5" height="4.5" rx="1"/>',
  list: '<path d="M5.5 4h8M5.5 8h8M5.5 12h8"/><circle cx="2.8" cy="4" r=".6"/><circle cx="2.8" cy="8" r=".6"/><circle cx="2.8" cy="12" r=".6"/>',
  gallery: '<rect x="2" y="2.5" width="12" height="7.5" rx="1"/><rect x="2" y="11.5" width="3" height="2" rx=".5"/><rect x="6.5" y="11.5" width="3" height="2" rx=".5"/><rect x="11" y="11.5" width="3" height="2" rx=".5"/>',
  search: '<circle cx="7" cy="7" r="4.3"/><path d="M10.2 10.2 14 14"/>',
  share: '<path d="M8 2v8M5 4.8 8 2l3 2.8M4.5 7H3.5v7h9V7h-1"/>',
  play: '<path d="M5 3v10l8-5Z" class="f"/>',
  globe: '<circle cx="8" cy="8" r="6"/><path d="M2 8h12M8 2c-2.5 2-2.5 10 0 12M8 2c2.5 2 2.5 10 0 12"/>',
  film: '<rect x="2" y="3" width="12" height="10" rx="1.5"/><path d="M6.5 6v4l3.5-2Z" class="f"/>',
  photo: '<rect x="2" y="3" width="12" height="10" rx="1.5"/><path d="M2.5 12l4-4 3 3 1.5-1.5 2.5 2.5"/><circle cx="10.5" cy="6" r="1"/>',
  ring: '<circle cx="8" cy="9" r="4.6"/><circle cx="8" cy="2.6" r="1.1" class="f"/>',
  inbox: '<path d="M2 9.5 4 3.5h8l2 6V13H2Z"/><path d="M2 9.5h3.5l1 1.5h3l1-1.5H14"/>',
  send: '<path d="M2 8l12-5.5L9.5 14 7.5 9Z"/><path d="M7.5 9 14 2.5"/>',
  draft: '<path d="M3 13l1-3.5L11 2.5l2.5 2.5L6.5 12Z"/>',
  compose: '<path d="M8 3H3v10h10V8"/><path d="M7 9l.4-1.8L12.6 2l1.4 1.4-5.2 5.2Z"/>',
  reply: '<path d="M6.5 4 2.5 8l4 4M2.5 8H10c2 0 3.5 1.5 3.5 4"/>',
  person: '<circle cx="8" cy="5.5" r="2.8"/><path d="M2.8 14c.6-3 2.7-4.6 5.2-4.6s4.6 1.6 5.2 4.6"/>',
  tv: '<rect x="2" y="3" width="12" height="8.5" rx="1.2"/><path d="M5.5 14h5"/>',
  gamepad: '<path d="M5 5h6c2 0 3 1.5 3.4 3.5l.4 2c.3 1.5-1.4 2.3-2.4 1.3L11 10.4H5l-1.4 1.4c-1 1-2.7.2-2.4-1.3l.4-2C2 6.5 3 5 5 5Z"/>',
  power: '<path d="M8 2v6M4.7 4.4a5 5 0 1 0 6.6 0"/>',
  moon: '<path d="M12.5 10.3A5.5 5.5 0 0 1 5.7 3.5a5.5 5.5 0 1 0 6.8 6.8Z"/>',
  restart: '<path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.5v3.3H9.7"/>',
  sidebar: '<rect x="2" y="3" width="12" height="10" rx="1.5"/><path d="M6 3v10"/>',
  zoomIn: '<circle cx="7" cy="7" r="4.3"/><path d="M10.2 10.2 14 14M5 7h4M7 5v4"/>',
  download: '<path d="M8 2v8M5 7.5 8 10.5l3-3M3 13.5h10"/>',
  chevron: '<path d="M6 3.5 10.5 8 6 12.5"/>',
  close: '<path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/>',
  expand: '<path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5 9 7M2.5 13.5 7 9"/>',
  sun: '<circle cx="8" cy="8" r="2.6"/><path d="M8 1.8v1.4M8 12.8v1.4M1.8 8h1.4M12.8 8h1.4M3.6 3.6l1 1M11.4 11.4l1 1M3.6 12.4l1-1M11.4 4.6l1-1"/>',
  speaker: '<path d="M2.5 6h2.2L8 3.2v9.6L4.7 10H2.5Z"/><path d="M10.5 5.6a3.4 3.4 0 0 1 0 4.8M12.3 3.8a6 6 0 0 1 0 8.4"/>',
  mute: '<path d="M2.5 6h2.2L8 3.2v9.6L4.7 10H2.5Z"/><path d="M10.5 6l3 4M13.5 6l-3 4"/>',
};
export const gly = (name: string, cls = '') => `<svg class="gly${cls ? ` ${cls}` : ''}" viewBox="0 0 16 16" aria-hidden="true">${GLY[name] ?? ''}</svg>`;
