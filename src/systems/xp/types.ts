// Shape of /os/<lang>.json (src/pages/os/[lang].json.ts) and of the XP session.
import type { Strings } from './strings';
import type { RBlock } from '../../lib/formats';

export type XProject = {
  slug: string; name: string; href: string; parent: string | null; archived: boolean; dlc: string[];
  accent: string; tileBg: string; icon: string; iconLarge: string; card: string; shape: string;
  category: string; status: string; year: number; tagline: string; summary: string; role: string; org: string; period: string;
  metric: { value: string; label: string } | null; highlights: string[]; tech: string[]; facts: string[][]; platforms: string[];
  links: { kind: string; url: string; label: string }[]; news: { title: string; text: string } | null;
  gallery: { src: string; srcset: string; w: number; h: number }[];
  videos: { src: string; poster: string; title: string; orientation: 'landscape' | 'portrait' }[];
  credits: { note: string; items: { title: string; author: string; license: string; url: string }[] } | null;
  /** The cover (240 px), the shelf and what the project is today (src/data/projects.ts). */
  thumb: string; coverLogo: boolean; coverTall: boolean;
  cover: string; playable: boolean; liveKind: 'play' | 'site' | 'live'; blocks: RBlock[]; features: { title: string; text: string }[];
  shelf: string; stateId: string; state: string; started: string; genre: string; short: string | null; era: string | null;
};
export type XData = {
  lang: 'fr' | 'en';
  person: { name: string; short: string; email: string; phone: string; whatsapp: string; linkedin: string; github: string; cv: string; cvAts: string; gamerTag: string; photo: string; role: string; location: string; available: string };
  paths: { home: string; library: string; media: string; profile: string; other: string };
  /** The visitor accounts, plus « Mohamed » (the administrator, behind a password) added by main.ts. */
  profiles: { id: string; label: string; slug: string; msg: string; pic?: string }[];
  projects: XProject[];
  /** The five shelves, the same as the console's Library: XP shows them as the groups of « Mes projets ». */
  shelves: { id: string; group: string; title: string; slugs: string[] }[];
  wallpapers: { id: string; title: string; video: string; videoSmall: string; poster: string; thumb: string }[];
  profile: { bio: string[]; stats: string[][]; skills: string[][] };
};

/** What every part of the shell gets: the content, the text, the visitor's profile and the actions it can trigger. */
export type Ctx = {
  D: XData;
  S: Strings;
  profile: string;
  open: (target: string, opts?: { from?: HTMLElement }) => void;
  bySlug: (slug: string) => XProject | undefined;
  /** The window manager of the current session. */
  wm: () => import('./wm').WM;
  /** The XP root element (full-screen effects: BSOD, assistant). */
  root: HTMLElement;
  setWallpaper: (id: string) => void;
  /** The desktop of the session (deleted shortcuts live in the Recycle Bin). */
  desk: () => { restoreDeleted: (id?: string) => void; deletedIcons: () => { id: string; label: string; icon: string }[] };
};
