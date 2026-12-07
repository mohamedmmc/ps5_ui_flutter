// The web of each era, as the browser of the running Windows shows it. A site is a module (google.ts, youtube.ts,
// facebook.ts) holding one design per year of the web: edition.ts › browser.web says which (2005 on XP, 2007 on
// Vista, 2009 on 7, 2021 on 11), and a year without a design of its own gets the latest earlier one. The browser
// (apps/net.ts) only asks this registry which site answers an address; a site and its stylesheet are fetched on its
// first visit. A new site is a module that exports `site`, plus its line below.
import { ED } from '../win';
import { host, useCss, type Site } from './kit';

const SITES: { hosts: string[]; load: () => Promise<{ site: Site }> }[] = [
  { hosts: ['google.com', 'google.fr'], load: () => import('./google') },
  { hosts: ['youtube.com'], load: () => import('./youtube') },
  { hosts: ['facebook.com', 'thefacebook.com'], load: () => import('./facebook') },
];

const find = (url: string) => {
  const h = host(url);
  return SITES.find((s) => s.hosts.some((k) => h === k || h.endsWith(`.${k}`)));
};

/** The site that answers this address, with its stylesheet applied (null: not a site of the era's web). */
export async function siteAt(url: string): Promise<Site | null> {
  const s = find(url);
  if (!s) return null;
  const { site } = await s.load();
  await useCss(site.css);
  return site;
}

const scheme = ED.browser.web >= 2021 ? 'https' : 'http';
/** Google's home in the visit's language (google.fr in French). */
export const googleUrl = (fr: boolean) => `${scheme}://www.google.${fr ? 'fr' : 'com'}/`;
/** A Google search, the way the address bar sends words that are not an address. */
export const googleSearch = (q: string, fr: boolean) => `${googleUrl(fr)}search?hl=${fr ? 'fr' : 'en'}&q=${encodeURIComponent(q).replace(/%20/g, '+')}`;
