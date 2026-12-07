// The settings of the Windows family, kept between visits (localStorage « mmc-xp-set »), and applied to the root:
// resolution, colour depth, font smoothing, taskbar and Start menu options, mouse, folders, screen saver. The look
// (style, colour, transparency) is per version: looks.ts.
import type { WinId } from '../registry';

/** XP's Luna colour schemes, or Classic (XP's look, kept under its old name: visitors have it saved). */
export type Theme = 'blue' | 'olive' | 'silver' | 'classic';
/** The look of one version after XP: its style (Aero or Basic; light or dark), colour, transparency, intensity. */
export type LookState = { style: string; color: string; glass: boolean; intensity: number };
export type Settings = {
  theme: Theme;
  res: '800' | '1024' | '1280';
  depth: '32' | '16';
  smooth: 'cleartype' | 'pixel';
  saver: 'xp' | 'pipes' | 'stars' | 'mystify' | 'text3d' | 'slides' | 'none';
  saverText: string;
  saverWait: number;
  trails: number;
  ctrlLocate: boolean;
  dblclick: number;
  cursors: 'xp' | 'large' | 'system';
  sounds: 'default' | 'none';
  volume: number;
  startStyle: 'xp' | 'classic';
  autohide: boolean;
  quickLaunch: boolean;
  clock: boolean;
  group: boolean;
  singleClick: boolean;
  hidden: boolean;
  hideExt: boolean;
  userName: string;
  userPic: string;
  wifiSeen: boolean;
  /** Vista: the Windows Sidebar on the right of the desktop. */
  sidebar: boolean;
  /** 11: the taskbar's icons on the left instead of the centre. */
  tbLeft: boolean;
  /** The look chosen on each version after XP (XP's is `theme`). */
  looks: Partial<Record<WinId, LookState>>;
};

const KEY = 'mmc-xp-set';
export const DEFAULTS: Settings = {
  theme: 'blue', res: '1024', depth: '32', smooth: 'cleartype',
  saver: 'xp', saverText: 'MMC XP', saverWait: 3,
  trails: 0, ctrlLocate: false, dblclick: 500, cursors: 'xp',
  sounds: 'default', volume: 80,
  startStyle: 'xp', autohide: false, quickLaunch: true, clock: true, group: true,
  singleClick: false, hidden: false, hideExt: false,
  userName: '', userPic: '', wifiSeen: false,
  sidebar: true, tbLeft: false,
  looks: {},
};

let cur: Settings = { ...DEFAULTS };
try { cur = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}

const listeners = new Set<(s: Settings, changed: Partial<Settings>) => void>();

export const getSet = () => cur;
export function setSet(patch: Partial<Settings>) {
  cur = { ...cur, ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(cur)); } catch {}
  listeners.forEach((f) => f(cur, patch));
}
export const onSet = (f: (s: Settings, changed: Partial<Settings>) => void) => { listeners.add(f); return () => listeners.delete(f); };

/** CSS zoom for the emulated resolution (1024×768 is the native size of the page). */
export const ZOOM: Record<Settings['res'], number> = { '800': 1.25, '1024': 1, '1280': 0.82 };
export const zoom = () => ZOOM[cur.res] ?? 1;

/** Paint the settings that live on the root element (the look: looks.ts). */
export function applyRoot(root: HTMLElement) {
  root.style.zoom = cur.res === '1024' ? '' : String(zoom());
  root.classList.toggle('xp-16bit', cur.depth === '16');
  root.classList.toggle('xp-pixel', cur.smooth === 'pixel');
  root.classList.toggle('xp-autohide', cur.autohide);
  root.classList.toggle('xp-noql', !cur.quickLaunch);
  root.classList.toggle('xp-noclock', !cur.clock);
  root.classList.toggle('xp-oneclick', cur.singleClick);
  root.classList.toggle('xp-hidden-on', cur.hidden);
  root.classList.toggle('xp-hideext', cur.hideExt);
  root.dataset.cursors = cur.cursors;
  root.classList.toggle('w-tbleft', cur.tbLeft);
}
