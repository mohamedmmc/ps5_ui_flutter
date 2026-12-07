// What every site of the browser shares: the page context, the choice of a design by year, the stylesheets loaded
// on first visit and the era's logos (public/win/web/, from Wikimedia Commons, thanked in credits.txt).
import { tone } from '../../../scripts/sound';
import type { Ctx, XData, XProject } from '../types';
import { ED } from '../win';

/** One page of a site: what the browser puts in its document and in its title bar. */
export type Page = { title: string; html: string };

/** What a site gets to draw a page and answer its clicks. */
export type WebCtx = {
  ctx: Ctx;
  D: XData;
  /** The visit is in French and the site spoke French that year (YouTube from 2007, Facebook from 2008). */
  fr: boolean;
  /** The year of the web the browser shows (edition.ts › browser.web). */
  year: number;
  url: URL;
  /** Opens an address in the same browser window (history, address bar). */
  go: (url: string) => void;
  /** The browser's document, where the page is drawn. */
  page: HTMLElement;
};

export type Site = {
  /** The page at this address. */
  render: (c: WebCtx) => Page;
  /** A click in the page; true when the site handled it. */
  click?: (t: HTMLElement, c: WebCtx) => boolean;
  /** A form of the page was sent (by that button); true when the site handled it. */
  submit?: (f: HTMLFormElement, by: HTMLElement | null, c: WebCtx) => boolean;
  /** The year the site spoke French (none: always). */
  frenchFrom?: number;
  /** Its stylesheet (`?url`), loaded with its first page. */
  css: string;
};

/** The design of a year: the latest one that is not after it (a new Windows gets the designs of the year before). */
export function byYear<T>(designs: Record<number, T>, year: number = ED.browser.web): T {
  const years = Object.keys(designs).map(Number).sort((a, b) => a - b);
  let pick = years[0];
  for (const y of years) if (y <= year) pick = y;
  return designs[pick];
}

const loaded = new Map<string, Promise<void>>();
/** Adds a stylesheet once; resolves when it applies (or fails: the page shows anyway). */
export function useCss(href: string) {
  let p = loaded.get(href);
  if (!p) {
    p = new Promise<void>((resolve) => {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = href;
      l.onload = l.onerror = () => resolve();
      document.head.appendChild(l);
    });
    loaded.set(href, p);
  }
  return p;
}

/** The logos of the era (Wikimedia Commons; see credits.txt). */
export const LOGO = {
  google1999: '/win/web/google-1999.webp',
  google2015: '/win/web/google-2015.webp',
  youtube2005: '/win/web/youtube-2005.webp',
  youtube2006: '/win/web/youtube-2006.webp',
  youtube2017: '/win/web/youtube-2017.webp',
  facebook2005: '/win/web/facebook-2005-white.webp',
  facebook2019: '/win/web/facebook-2019.webp',
};

/** A number written as the site wrote it that year (2007 French YouTube had no thousands separator). */
export const num = (n: number, fr: boolean, plain = false) => (plain ? String(n) : n.toLocaleString(fr ? 'fr-FR' : 'en-US'));

/** The month and day in the system's year, as sites wrote dates. */
export function dateIn(year: number, monthIndex: number, day: number, fr: boolean, short = false) {
  return new Date(year, monthIndex, day).toLocaleDateString(fr ? 'fr-FR' : 'en-US', short ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'long', year: 'numeric' });
}

/** The projects that are online, with their site's address. */
export const liveSites = (D: XData) => D.projects
  .map((p) => ({ p, url: p.links.find((l) => l.kind === 'website')?.url }))
  .filter((x): x is { p: XProject; url: string } => !!x.url);

/** The projects worth a post or a result: the main ones, not the archived ones. */
export const mainProjects = (D: XData) => D.projects.filter((p) => !p.parent && !p.archived);

/** The little chime of a message or a reply. */
export const chime = () => { tone(988, 0.12, { vol: 0.06, type: 'triangle' }); tone(1319, 0.2, { vol: 0.05, type: 'triangle', delay: 0.1 }); };

export const host = (u: string) => { try { return new URL(u).host.replace(/^www\./, ''); } catch { return u; } };
