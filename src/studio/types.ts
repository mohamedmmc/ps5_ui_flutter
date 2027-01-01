// What the page of the studio receives (src/lib/studio.ts builds it from the site's data, in one language).
import type { Look } from '../data/studio';
import type { WorldFx } from '../data/media';
import type { SystemId } from '../systems/registry';

export type Vec = [number, number, number];
/** The four corners of a screen of the desk, from the bottom left, turning left. */
export type Quad = [Vec, Vec, Vec, Vec];
/** Where the camera is, what it looks at, its lens. */
export type Pose = [Vec, Vec, number];

export interface Shot { title: string; ar: number; full: string; mid: string; small: string }
export interface Clip { url: string; title: string; poster: string; card: string; film: boolean }

export interface Item {
  slug: string; name: string; title: string; year: number;
  genre: string; role: string; state: string; shelf: string; tech: string; text: string;
  accent: string; look: Look; icon: string; href: string;
  /** Kinds, for the filters. */
  mobile: boolean; web: boolean; game: boolean; family: boolean; archived: boolean; playable: boolean;
  platforms: string[];
  site: string | null; source: string | null; closed: string | null;
  metric: { value: string; label: string } | null;
  steps: { title: string; text: string; shot: number }[];
  shots: Shot[];
  clips: Clip[];
  /** The left monitor: its pictures, the same ones very small for the time they load, and its film. */
  art: string[]; tiny: string[];
  screen: 'picture' | 'caption' | null;
  clip: string | null; loop: string | null; whole: boolean; over: string | null;
  logo: string | null; back: string | null;
  heading: string; breaks: 'br' | 'em' | null;
  kind: string | null; card: [string, string] | null; maker: string | null; visit: string | null; credit: string | null;
  picks: number[]; proofs: { label: string; clip: number | null; shot: number | null }[]; play: 'beat' | null;
}

export interface World {
  id: string; name: string; text: string; note: string; credit: string; links: { label: string; url: string }[];
  video: string; videoSmall: string; poster: string; tiny: string; fx: WorldFx; zip: string; mb: number;
}

/** A system of the « fun » mode: where it lives on the site, and its mark. */
export interface SystemCard { id: SystemId; slug: string; name: string; year: number; home: string; mark: string }

export interface StudioData {
  lang: 'fr' | 'en';
  items: Item[];
  featured: number[];
  family: { who: string; items: number[] }[];
  me: { name: string; role: string; email: string; github: string; linkedin: string; cv: string; photo: string; profile: string; terms: string };
  /** The studio in the other language. */
  other: string;
  worlds: World[];
  /** Seconds of each wallpaper in the film of the MacBook. */
  stay: number;
  how: {
    kicker: string; title: string; lead: string; needs: string; time: string; get: string; mb: string; started: string;
    steps: { t: string; d: string; keys?: string[] }[]; good: string; goodItems: string[]; notMac: string; copy: string; copied: string; close: string;
  };
  systems: SystemCard[];
  files: { font: string; desk: string; rooms: string[]; inlet: string; portrait: string; wallpapers: string; walls: { left: string; right: string } };
  cams: Pose[];
  planes: Quad[];
}
