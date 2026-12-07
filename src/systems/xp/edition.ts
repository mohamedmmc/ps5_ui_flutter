// Each Windows of the family, as data. One engine (windows, programs, projects) runs them all; what differs from one
// version to the next is written here, and only there: the design family, the programs of the era, which window
// welcomes a new user, where the look is changed and the looks it offers, how Windows Update and the way to macOS
// look. Each version is the one before it plus what changed (`vista` = `xp` + its changes…), so adding a version is
// adding one entry that names its differences. Its design lives in themes/<id>.ts, its real files in real/<id>.ts.
import { WINDOWS, type WinId } from '../registry';

export type Lang = 'fr' | 'en';
export type L = Record<Lang, string>;
/** The design family: XP's Luna, Vista's and 7's Aero, 11's Fluent. */
export type Look = 'luna' | 'aero' | 'fluent';
export type Choice = { id: string; label: L };
/** What a look panel is asked to show: everything, the wallpaper, the screen saver, the window colour, the
 *  resolution. Each version's panel (XP's tabs, Vista's and 7's pages, 11's Settings) answers all five. */
export type LookPage = 'display' | 'wallpaper' | 'saver' | 'wincolor' | 'resolution';
export type Swatch = Choice & { color: string };

export type Edition = {
  id: WinId;
  name: string;
  short: string;
  /** What `ver` prints. */
  build: string;
  servicePack: string;
  look: Look;
  /** 7 and 11: pinned programs, windows grouped by program, thumbnails. */
  superbar: boolean;
  /** 7 and 11 snap windows to the edges of the screen. */
  snap: boolean;
  /** How to write to Mohamed: MSN Messenger, Windows Live Messenger, then Facebook (and its icon). */
  messenger: { kind: 'msn' | 'facebook'; icon: string };
  /** The file-sharing program of the era. */
  p2p: { name: string; icon: string };
  /** The browser: IE 6, IE 7, IE 8, Edge. `web` is the year of the sites it shows (each site has a design per year). */
  browser: { name: string; version: string; web: number };
  /** The program that welcomes a new user: XP's tour, Vista's Welcome Center, 7's Getting Started, 11's Tips. */
  welcome: { kind: 'tour' | 'center' | 'started' | 'tips'; name: L; icon: string };
  /** Where the look is changed (XP's Display Properties, Vista's and 7's Personalization, 11's Settings) and the
   *  looks offered: the styles (Luna or Classic; Aero or Basic; light or dark), the colours, the transparency. */
  appearance: {
    panel: 'display' | 'personalize' | 'settings';
    styles: Choice[];
    colors: Swatch[];
    /** The colour intensity (Aero's slider), 0–1. */
    intensity: number;
    glass: boolean;
    def: { style: string; color: string };
    /** 7's themes: a wallpaper (real/<id>.ts ids) and a window colour together, picked in one click. */
    themes?: { id: string; label: L; walls: string[]; color: string }[];
  };
  /** Windows Update: XP's web site, Vista's and 7's Control Panel page, 11's Settings page. */
  update: 'site' | 'panel' | 'settings';
  /** The way to macOS on a PC: a Hackintosh, with the boot loader of its time. */
  mac: { loader: 'darwin' | 'chameleon' | 'opencore'; name: string; version: string };
};

const l = (fr: string, en = fr): L => ({ fr, en });

const xp: Edition = {
  id: 'xp',
  name: 'Windows XP',
  short: 'XP',
  build: '5.1.2600',
  servicePack: 'Service Pack 3',
  look: 'luna',
  superbar: false,
  snap: false,
  messenger: { kind: 'msn', icon: 'msn' },
  p2p: { name: 'LimeWire', icon: 'limewire' },
  browser: { name: 'Microsoft Internet Explorer', version: '6', web: 2005 },
  welcome: { kind: 'tour', name: l('Visite guidée de Windows XP', 'Windows XP Tour'), icon: 'tour' },
  appearance: {
    panel: 'display',
    styles: [{ id: 'luna', label: l('Style Windows XP', 'Windows XP style') }, { id: 'classic', label: l('Style Windows classique', 'Windows Classic style') }],
    colors: [
      { id: 'blue', label: l('Par défaut (bleu)', 'Default (blue)'), color: '#245edb' },
      { id: 'olive', label: l('Vert olive', 'Olive Green'), color: '#8c9c5f' },
      { id: 'silver', label: l('Argent', 'Silver'), color: '#b8bac8' },
    ],
    intensity: 1,
    glass: false,
    def: { style: 'luna', color: 'blue' },
  },
  update: 'site',
  mac: { loader: 'darwin', name: 'Hackintosh', version: 'Darwin/x86 boot v5.0.132' },
};

const vista: Edition = {
  ...xp,
  id: 'vista',
  name: 'Windows Vista',
  short: 'Vista',
  build: '6.0.6002',
  servicePack: 'Service Pack 2',
  look: 'aero',
  browser: { name: 'Windows Internet Explorer', version: '7', web: 2007 },
  welcome: { kind: 'center', name: l('Centre de bienvenue', 'Welcome Center'), icon: 'tour' },
  appearance: {
    panel: 'personalize',
    styles: [{ id: 'aero', label: l('Windows Aero') }, { id: 'basic', label: l('Windows Vista Basique', 'Windows Vista Basic') }],
    colors: [
      { id: 'default', label: l('Par défaut', 'Default'), color: '#101c2a' },
      { id: 'graphite', label: l('Graphite'), color: '#151515' },
      { id: 'blue', label: l('Bleu', 'Blue'), color: '#1f4f9c' },
      { id: 'teal', label: l('Bleu-vert', 'Teal'), color: '#17767d' },
      { id: 'red', label: l('Rouge', 'Red'), color: '#9c1c22' },
      { id: 'orange', label: l('Orange'), color: '#c8661a' },
      { id: 'pink', label: l('Rose', 'Pink'), color: '#c0578f' },
      { id: 'frost', label: l('Givre', 'Frost'), color: '#dfe6ee' },
    ],
    intensity: 0.6,
    glass: true,
    def: { style: 'aero', color: 'default' },
  },
  update: 'panel',
  mac: { loader: 'chameleon', name: 'Hackintosh', version: 'Chameleon v1.0.12' },
};

const seven: Edition = {
  ...vista,
  id: 'seven',
  name: 'Windows 7',
  short: '7',
  build: '6.1.7601',
  servicePack: 'Service Pack 1',
  superbar: true,
  snap: true,
  messenger: { kind: 'facebook', icon: 'facebook' },
  p2p: { name: 'µTorrent', icon: 'utorrent' },
  browser: { name: 'Windows Internet Explorer', version: '8', web: 2009 },
  welcome: { kind: 'started', name: l('Prise en main', 'Getting Started'), icon: 'tour' },
  appearance: {
    ...vista.appearance,
    styles: [{ id: 'aero', label: l('Windows 7') }, { id: 'basic', label: l('Windows 7 Basique', 'Windows 7 Basic') }],
    colors: [
      { id: 'sky', label: l('Ciel', 'Sky'), color: '#6ca6e4' },
      { id: 'twilight', label: l('Crépuscule', 'Twilight'), color: '#2e5c9c' },
      { id: 'sea', label: l('Mer', 'Sea'), color: '#2a9c9e' },
      { id: 'leaf', label: l('Feuille', 'Leaf'), color: '#3f9a3c' },
      { id: 'lime', label: l('Citron vert', 'Lime'), color: '#8cc43e' },
      { id: 'sun', label: l('Soleil', 'Sun'), color: '#efbe2f' },
      { id: 'pumpkin', label: l('Citrouille', 'Pumpkin'), color: '#e5823a' },
      { id: 'ruby', label: l('Rubis', 'Ruby'), color: '#c2283a' },
      { id: 'fuchsia', label: l('Fuchsia'), color: '#d23a99' },
      { id: 'blush', label: l('Rose', 'Blush'), color: '#ee9cc2' },
      { id: 'violet', label: l('Violet'), color: '#7d4ebf' },
      { id: 'lavender', label: l('Lavande', 'Lavender'), color: '#b5a3df' },
      { id: 'taupe', label: l('Taupe'), color: '#988d77' },
      { id: 'chocolate', label: l('Chocolat', 'Chocolate'), color: '#6a4327' },
      { id: 'slate', label: l('Ardoise', 'Slate'), color: '#5e6973' },
      { id: 'frost', label: l('Givre', 'Frost'), color: '#edf1f5' },
    ],
    intensity: 0.46,
    def: { style: 'aero', color: 'sky' },
    themes: [
      { id: 'windows', label: l('Windows 7'), walls: ['harmony'], color: 'sky' },
      { id: 'architecture', label: l('Architecture'), walls: ['space-needle', 'selfridges'], color: 'slate' },
      { id: 'characters', label: l('Personnages', 'Characters'), walls: ['turtle-city', 'flying-village', 'dreamland'], color: 'lime' },
      { id: 'landscapes', label: l('Paysages', 'Landscapes'), walls: ['waterfall', 'canyon'], color: 'sea' },
      { id: 'nature', label: l('Nature'), walls: ['lavender', 'green-leaves', 'dahlia'], color: 'leaf' },
      { id: 'france', label: l('France'), walls: ['pont-du-gard', 'etretat', 'dinan', 'alps', 'corsica', 'annecy'], color: 'twilight' },
    ],
  },
  mac: { loader: 'chameleon', name: 'Hackintosh', version: 'Chameleon v2.0-RC4 r684' },
};

const eleven: Edition = {
  ...seven,
  id: 'eleven',
  name: 'Windows 11',
  short: '11',
  build: '10.0.22000',
  servicePack: 'Version 21H2',
  look: 'fluent',
  browser: { name: 'Microsoft Edge', version: '96', web: 2021 },
  welcome: { kind: 'tips', name: l('Astuces', 'Tips'), icon: 'tour' },
  appearance: {
    panel: 'settings',
    styles: [{ id: 'light', label: l('Clair', 'Light') }, { id: 'dark', label: l('Sombre', 'Dark') }],
    colors: [
      { id: 'blue', label: l('Bleu', 'Blue'), color: '#0078d4' },
      { id: 'teal', label: l('Bleu-vert', 'Teal'), color: '#0099bc' },
      { id: 'green', label: l('Vert', 'Green'), color: '#107c10' },
      { id: 'gold', label: l('Or', 'Gold'), color: '#c19c00' },
      { id: 'orange', label: l('Orange'), color: '#ca5010' },
      { id: 'red', label: l('Rouge', 'Red'), color: '#e81123' },
      { id: 'pink', label: l('Rose', 'Pink'), color: '#e3008c' },
      { id: 'purple', label: l('Violet', 'Purple'), color: '#8764b8' },
      { id: 'grey', label: l('Gris', 'Grey'), color: '#69797e' },
    ],
    intensity: 1,
    glass: true,
    def: { style: 'light', color: 'blue' },
  },
  update: 'settings',
  mac: { loader: 'opencore', name: 'Hackintosh', version: 'OpenCore 0.7.6' },
};

export const EDITIONS: Record<WinId, Edition> = { xp, vista, seven, eleven };

/**
 * A value that changed over the versions, given from the version it appeared in: the later ones inherit it until
 * one changes it again. `era(win, { xp: 'Affichage', vista: 'Personnalisation' })` is « Personnalisation » on Vista,
 * 7 and 11.
 */
export function eraOf<T>(win: WinId, m: Partial<Record<WinId, T>> & { xp: T }): T {
  for (let i = WINDOWS.indexOf(win); i >= 0; i--) {
    const v = m[WINDOWS[i]];
    if (v !== undefined) return v;
  }
  return m.xp;
}
