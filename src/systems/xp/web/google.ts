// Google of each era: the home page and the results, searched through Mohamed's web (his projects, their sites, his
// pages). 2005: tabs above the box, the three small links beside it; 2007: the black bar at the top left (google.fr
// kept the tabs that year); 2009: the same bar everywhere, « Shopping »; 2021: the round box, flat grey buttons and
// the grey footer. Labels and layouts from the archived pages (web-eras spec); logos: Wikimedia Commons.
import css from './google.css?url';
import { esc } from '../util';
import { FB_URL, YT_URL } from '../win';
import { byYear, LOGO, liveSites, mainProjects, num, type Page, type Site, type WebCtx } from './kit';
import { googleSearch, googleUrl } from './index';

const HOME = 'http://www.mohamedmelekchtourou.com/';
const SKY = 'http://mmc-le-bogoss-du-code.skyblog.com/';

type Hit = { title: string; url: string; snippet: string; go?: string; open?: string; hay: string };

/** Everything Google knows about Mohamed that year (GitHub from 2008). */
function index(c: WebCtx): Hit[] {
  const { D, fr, year } = c;
  const P = D.person;
  const site = (u: string) => u.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const hits: Hit[] = [
    { title: `${P.name} - ${P.role}`, url: site(HOME), snippet: `${P.role}. ${P.location}. ${P.available}.`, go: HOME, hay: '' },
    ...liveSites(D).map(({ p, url }) => ({ title: `${p.name} - ${p.tagline}`, url: site(url), snippet: `${p.summary || p.tagline} ${p.category} · ${p.year}.`, go: url, hay: `${p.tech.join(' ')} ${p.category}` })),
    { title: year < 2006 ? `Thefacebook | ${P.name}` : `${P.name} | Facebook`, url: site(FB_URL), snippet: fr ? `${P.name} est sur Facebook. Inscrivez-vous sur Facebook pour communiquer avec ${P.name.split(' ')[0]}.` : `${P.name} is on Facebook. Join Facebook to connect with ${P.name.split(' ')[0]}.`, go: FB_URL, hay: 'facebook' },
    { title: year < 2021 ? `YouTube - ${fr ? 'Chaîne de' : ''} mohamedmelekchtourou${fr ? '' : '’s Channel'}` : `${P.name} - YouTube`, url: site(YT_URL), snippet: fr ? 'Les bandes-annonces et les vidéos de ses projets.' : 'The trailers and the videos of his projects.', go: YT_URL, hay: 'youtube video trailer' },
    ...mainProjects(D).filter((p) => !p.links.some((l) => l.kind === 'website')).map((p) => ({ title: `${p.name} · ${P.name}`, url: site(`${HOME.slice(0, -1)}${p.href}`), snippet: `${p.tagline} ${p.category} · ${p.year}.`, open: `project:${p.slug}`, hay: `${p.tech.join(' ')} ${p.category}` })),
    { title: fr ? 'MMC lE BoGoSs dU CoDe - Skyblog' : 'MMC tHe KiNg Of CoDe - Skyblog', url: site(SKY), snippet: fr ? 'bienvenu sur mon skyblog !!! lachez vos com’s ;)' : 'welcome 2 my skyblog !!! leave ur comments ;)', go: SKY, hay: 'skyblog blog' },
    ...(year >= 2009 ? [{ title: `${P.github.replace(/^https?:\/\/(www\.)?github\.com\//, '').replace(/\/$/, '')} - GitHub`, url: site(P.github), snippet: fr ? 'Ses dépôts de code.' : 'His code repositories.', go: P.github, hay: 'github code' }] : []),
    { title: `${P.name} | LinkedIn`, url: site(P.linkedin), snippet: fr ? `Consultez le profil de ${P.name} sur LinkedIn.` : `View ${P.name}’s profile on LinkedIn.`, go: P.linkedin, hay: 'linkedin cv resume' },
  ];
  for (const h of hits) {
    h.hay = norm(`${h.title} ${h.snippet} ${h.url} ${h.hay} ${P.name} mmc`);
    // Google cut long titles and snippets at a word, with « ... »
    h.title = cut(h.title, 64);
    h.snippet = cut(h.snippet, 160);
  }
  return hits;
}

const cut = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, s.lastIndexOf(' ', n - 4) > n / 2 ? s.lastIndexOf(' ', n - 4) : n - 4)} ...`);
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const words = (q: string) => norm(q).split(/[^a-z0-9.+#]+/).filter((w) => w.length > 1);
/** The text with the searched words in bold, as Google showed them. */
function mark(s: string, ws: string[]) {
  if (!ws.length) return esc(s);
  const plain = norm(s);
  const hit = new Array(s.length).fill(false);
  for (const w of ws) for (let i = plain.indexOf(w); i >= 0; i = plain.indexOf(w, i + 1)) for (let k = i; k < i + w.length; k++) hit[k] = true;
  let out = '';
  let on = false;
  for (let i = 0; i < s.length; i++) {
    if (hit[i] !== on) { out += hit[i] ? '<b>' : '</b>'; on = hit[i]; }
    out += esc(s[i]);
  }
  return on ? `${out}</b>` : out;
}

function search(c: WebCtx, q: string) {
  const ws = words(q);
  const all = index(c);
  // ten results a page, as Google showed them
  const hits = ws.length ? all.filter((h) => ws.every((w) => h.hay.includes(w))).slice(0, 10) : [];
  return { ws, hits };
}

// ------------------------------------------------------------------ the classic years: 2005, 2007, 2009
type Classic = { gbar: boolean; tabs: boolean };
const classicOf = (c: WebCtx): Classic => ({
  // google.com got the black bar in 2007; google.fr kept its tabs until 2008
  gbar: c.year >= 2009 || (c.year >= 2007 && !c.fr),
  tabs: c.year < 2007 || (c.year < 2009 && c.fr),
});
const a = (label: string, attrs = '') => `<a${attrs}>${label}</a>`;
const go = (u: string, label: string) => `<a href="#" data-go="${esc(u)}">${label}</a>`;

function gbar(c: WebCtx) {
  const { fr, year } = c;
  const items = year >= 2009
    ? fr ? ['Images', go(YT_URL, 'Vidéo'), 'Maps', 'Actualités', 'Groupes', 'Gmail'] : ['Images', go(YT_URL, 'Video'), 'Maps', 'News', 'Shopping', 'Gmail']
    : ['Images', go(YT_URL, 'Video'), 'News', 'Maps', 'Gmail'];
  return `<div class="gg-bar"><span class="gg-gb"><b>Web</b>${items.map((x) => (x.startsWith('<') ? x : a(x))).join('')}<a class="gg-more">${fr ? 'plus' : 'more'} <small>▼</small></a></span><span class="gg-user">${a('iGoogle')} | ${a(fr ? 'Connexion' : 'Sign in')}</span></div>`;
}
function tabsAbove(c: WebCtx) {
  const { fr, year } = c;
  const t = fr ? ['Images', 'Groupes', ...(year < 2007 ? ['Annuaire'] : []), 'Actualités'] : ['Images', 'Groups', 'News', 'Froogle', `Local<sup>New!</sup>`];
  return `<p class="gg-tabs"><b>Web</b>${t.map((x) => a(x)).join('')}${a(fr ? 'plus »' : 'more »')}</p>`;
}
const radios = (c: WebCtx) => (c.fr ? `<p class="gg-radio">Rechercher dans : <label><input type="radio" name="lr" checked> Web</label> <label><input type="radio" name="lr"> Pages francophones</label> <label><input type="radio" name="lr"> Pages : France</label></p>` : '');
function footer(c: WebCtx) {
  const { fr, year } = c;
  const links = fr
    ? [year >= 2009 ? 'Programmes de publicité' : 'Publicité', 'Solutions d’entreprise', 'À propos de Google', 'Google.com in English']
    : ['Advertising Programs', 'Business Solutions', 'About Google'];
  const copy = year >= 2009 ? `©${year} - ${a(fr ? 'Confidentialité' : 'Privacy')}` : year < 2007 ? `©${year} Google - ${fr ? 'Nombre de pages Web recensées par Google : 8 058 044 651.' : 'Searching 8,058,044,651 web pages'}` : `©${year} Google`;
  return `<p class="gg-links">${links.map((x) => a(x)).join(' - ')}</p><p class="gg-copy">${copy}</p>`;
}

function classicHome(c: WebCtx): Page {
  const { fr, year } = c;
  const k = classicOf(c);
  const top = k.gbar ? gbar(c) : `<p class="gg-top">${year < 2007 ? `${a(fr ? 'Accueil personnalisé' : 'Personalized Home')} | ${a(fr ? 'Connexion' : 'Sign in')}` : `${a('iGoogle')} | ${a(fr ? 'Connexion' : 'Sign in')}`}</p>`;
  const html = `<div class="web gg gg-classic y${year}">${top}
    <img class="gg-logo" src="${LOGO.google1999}" width="276" height="110" alt="Google">
    <form class="gg-f" data-gq>${k.tabs ? tabsAbove(c) : ''}
      <div class="gg-row"><span></span><span class="gg-box"><input class="xinput" name="q" maxlength="2048" autocomplete="off" aria-label="${fr ? 'Rechercher' : 'Search'}"><span class="gg-btns"><button type="submit" class="xbtn gg-b">${fr ? 'Recherche Google' : 'Google Search'}</button><button type="submit" class="xbtn gg-b" name="lucky" value="1">${fr ? 'J’ai de la chance' : 'I’m Feeling Lucky'}</button></span></span>
      <span class="gg-adv">${a(fr ? 'Recherche avancée' : 'Advanced Search')}${a(fr ? 'Préférences' : 'Preferences')}${a(fr ? 'Outils linguistiques' : 'Language Tools')}</span></div>${radios(c)}
    </form>
    ${footer(c)}</div>`;
  return { title: 'Google', html };
}

function classicResults(c: WebCtx, q: string): Page {
  const { fr, year } = c;
  const k = classicOf(c);
  const { ws, hits } = search(c, q);
  const about = hits.length * 20857 + 146;
  const secs = (0.08 + (q.length % 7) / 50).toFixed(2);
  const res = hits.map((h) => `<li><a class="gg-t" href="#" ${h.go ? `data-go="${esc(h.go)}"` : `data-open="${esc(h.open!)}"`}>${mark(h.title, ws)}</a><p class="gg-s">${mark(h.snippet, ws)}<br><cite>${esc(h.url)}/ - ${8 + (h.title.length % 40)}k - </cite>${a(fr ? 'En cache' : 'Cached')} - ${a(fr ? 'Pages similaires' : 'Similar pages')}</p></li>`).join('');
  const none = `<div class="gg-none"><p>${fr ? `Aucun document ne correspond aux termes de recherche spécifiés (<b>${esc(q)}</b>).` : `Your search - <b>${esc(q)}</b> - did not match any documents.`}</p><p>${fr ? 'Suggestions :' : 'Suggestions:'}</p><ul>${(fr ? ['Vérifiez l’orthographe des termes de recherche.', 'Essayez d’autres mots.', 'Utilisez des mots plus généraux.'] : ['Make sure all words are spelled correctly.', 'Try different keywords.', 'Try more general keywords.']).map((s) => `<li>${s}</li>`).join('')}</ul></div>`;
  const mean = hits.length ? '' : `<p class="gg-mean">${fr ? 'Essayez avec cette orthographe :' : 'Did you mean:'} ${go(googleSearch(c.D.person.name, fr), `<b><i>${esc(c.D.person.name)}</i></b>`)}</p>`;
  const box = (cls: string) => `<form class="${cls}" data-gq><input class="xinput" name="q" value="${esc(q)}" autocomplete="off" aria-label="${fr ? 'Rechercher' : 'Search'}"> <button type="submit" class="xbtn gg-b">${fr ? 'Rechercher' : 'Search'}</button></form>`;
  const html = `<div class="web gg gg-classic gg-res y${year}">${k.gbar ? gbar(c) : `<p class="gg-top">${a(fr ? 'Connexion' : 'Sign in')}</p>`}
    <div class="gg-rh"><a href="#" data-go="${googleUrl(fr)}" class="gg-sm"><img src="${LOGO.google1999}" width="150" height="60" alt="Google"></a><div>${k.tabs ? tabsAbove(c) : ''}${box('gg-rf')}</div><span class="gg-adv">${a(fr ? 'Recherche avancée' : 'Advanced Search')}${a(fr ? 'Préférences' : 'Preferences')}</span></div>
    <p class="gg-band"><b>Web</b><span>${hits.length ? (fr ? `Résultats <b>1</b> - <b>${hits.length}</b> sur un total d’environ <b>${num(about, true)}</b> pour <b>${esc(q)}</b>. (<b>${secs.replace('.', ',')}</b> secondes)` : `Results <b>1</b> - <b>${hits.length}</b> of about <b>${num(about, false)}</b> for <b>${esc(q)}</b>. (<b>${secs}</b> seconds)`) : ''}</span></p>
    ${mean}${hits.length ? `<ol class="gg-list">${res}</ol>` : none}
    ${hits.length ? `<p class="gg-pages"><span class="gg-o"><b>G</b><b class="r">o</b><b class="y">o</b><b class="b">o</b><b class="g">o</b><b class="r">o</b><b class="y">o</b><b class="b">g</b><b class="g">l</b><b class="r">e</b> ›</span><br>${fr ? 'Page de résultats :' : 'Result Page:'} <b class="gg-cur">1</b></p>` : ''}
    <div class="gg-bot">${box('gg-rf')}</div>
    <p class="gg-copy">©${year} Google - ${go(googleUrl(fr), fr ? 'Accueil Google' : 'Google Home')} - ${a(fr ? 'Publicité' : 'Advertising Programs')} - ${a(fr ? 'À propos de Google' : 'About Google')}</p></div>`;
  return { title: fr ? `${q} - Recherche Google` : `${q} - Google Search`, html };
}

// ------------------------------------------------------------------ 2021: Material
const mic = `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="#4285f4" d="m12 15c1.66 0 3-1.31 3-2.97v-7.02c0-1.66-1.34-3.01-3-3.01s-3 1.34-3 3.01v7.02c0 1.66 1.34 2.97 3 2.97z"/><path fill="#34a853" d="m11 18.08h2v3.92h-2z"/><path fill="#fbbc05" d="m7.05 16.87c-1.27-1.33-2.05-2.83-2.05-4.87h2c0 1.45 0.56 2.42 1.47 3.38v0.32l-1.15 1.18z"/><path fill="#ea4335" d="m12 16.93a4.97 5.25 0 0 1 -3.54 -1.55l-1.41 1.49c1.26 1.34 3.02 2.13 4.95 2.13 3.87 0 6.99-2.92 6.99-7h-1.99c0 2.92-2.24 4.93-5 4.93z"/></svg>`;
const lens = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#9aa0a6" d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>`;
const apps = `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="#5f6368" d="M6 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm6 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm-6 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0-6a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm6 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm4-8a2 2 0 1 0 4 0 2 2 0 0 0-4 0zm-4 2a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm6 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/></svg>`;
const foot21 = (fr: boolean) => `<footer class="g21-foot"><p>${fr ? 'France' : 'United States'}</p><p><span>${(fr ? ['Publicité', 'Entreprise', 'Comment fonctionne la recherche Google ?'] : ['Advertising', 'Business', 'How Search works']).map((x) => a(x)).join('')}</span><span class="g21-leaf">🌿 ${fr ? 'Neutre en carbone depuis 2007' : 'Carbon neutral since 2007'}</span><span>${(fr ? ['Confidentialité', 'Conditions', 'Paramètres'] : ['Privacy', 'Terms', 'Settings']).map((x) => a(x)).join('')}</span></p></footer>`;
const top21 = (fr: boolean) => `<span class="g21-r">${a('Gmail')}${a('Images')}<i class="g21-apps" title="${fr ? 'Applications Google' : 'Google apps'}">${apps}</i><a class="g21-in">${fr ? 'Connexion' : 'Sign in'}</a></span>`;

function home21(c: WebCtx): Page {
  const { fr } = c;
  const html = `<div class="web gg g21">
    <header class="g21-top"><span>${a(fr ? 'À propos' : 'About')}${a('Store')}</span>${top21(fr)}</header>
    <main class="g21-main"><img class="g21-logo" src="${LOGO.google2015}" width="272" height="92" alt="Google">
      <form class="g21-f" data-gq><label class="g21-box">${lens}<input name="q" autocomplete="off" aria-label="${fr ? 'Rechercher' : 'Search'}"><i>${mic}</i></label>
        <span class="g21-btns"><button type="submit" class="g21-b">${fr ? 'Recherche Google' : 'Google Search'}</button><button type="submit" class="g21-b" name="lucky" value="1">${fr ? 'J’ai de la chance' : 'I’m Feeling Lucky'}</button></span></form>
      <p class="g21-lang">${fr ? 'Google disponible en : <a>English</a>' : 'Google offered in: <a>Français</a>'}</p></main>
    ${foot21(fr)}</div>`;
  return { title: 'Google', html };
}

function results21(c: WebCtx, q: string): Page {
  const { fr } = c;
  const { ws, hits } = search(c, q);
  const about = hits.length * 20857 + 146;
  const crumbs = (u: string) => { const [h, ...rest] = u.split('/').filter(Boolean); return `${esc(h)}${rest.length ? ` <span>› ${rest.map(esc).join(' › ')}</span>` : ''}`; };
  const res = hits.map((h) => `<div class="g21-hit"><a href="#" ${h.go ? `data-go="${esc(h.go)}"` : `data-open="${esc(h.open!)}"`}><cite>${crumbs(h.url)}</cite><h3>${esc(h.title)}</h3></a><p>${mark(h.snippet, ws)}</p></div>`).join('');
  const html = `<div class="web gg g21 g21-res">
    <header class="g21-rh"><a href="#" data-go="${googleUrl(fr)}"><img src="${LOGO.google2015}" width="92" height="31" alt="Google"></a>
      <form class="g21-f" data-gq><label class="g21-box"><input name="q" value="${esc(q)}" autocomplete="off" aria-label="${fr ? 'Rechercher' : 'Search'}"><i>${mic}</i><button type="submit" class="g21-go" aria-label="${fr ? 'Rechercher' : 'Search'}">${lens}</button></label></form>${top21(fr)}</header>
    <nav class="g21-tabs"><b>${fr ? 'Tous' : 'All'}</b>${a('Images')}${go(YT_URL, fr ? 'Vidéos' : 'Videos')}${a(fr ? 'Actualités' : 'News')}${a('Maps')}${a(fr ? 'Plus' : 'More')}<span>${a(fr ? 'Outils' : 'Tools')}</span></nav>
    <div class="g21-body">${hits.length
      ? `<p class="g21-stats">${fr ? `Environ ${num(about, true)} résultats (${(0.31 + (q.length % 9) / 40).toFixed(2).replace('.', ',')} secondes)` : `About ${num(about, false)} results (${(0.31 + (q.length % 9) / 40).toFixed(2)} seconds)`}</p>${res}`
      : `<p class="g21-none">${fr ? `Aucun document ne correspond aux termes de recherche spécifiés (<b>${esc(q)}</b>).` : `Your search - <b>${esc(q)}</b> - did not match any documents.`}</p><p class="g21-mean">${fr ? 'Essayez avec cette orthographe :' : 'Did you mean:'} ${go(googleSearch(c.D.person.name, fr), `<b><i>${esc(c.D.person.name)}</i></b>`)}</p>`}
    </div>${foot21(fr)}</div>`;
  return { title: `${q} - ${fr ? 'Recherche Google' : 'Google Search'}`, html };
}

// ------------------------------------------------------------------ the site
const DESIGNS: Record<number, { home: (c: WebCtx) => Page; results: (c: WebCtx, q: string) => Page }> = {
  2005: { home: classicHome, results: classicResults },
  2021: { home: home21, results: results21 },
};

const query = (c: WebCtx) => (c.url.pathname.startsWith('/search') ? (c.url.searchParams.get('q') ?? '').trim() : '');

export const site: Site = {
  css,
  render: (c) => {
    const d = byYear(DESIGNS, c.year);
    const q = query(c);
    return q ? d.results(c, q) : d.home(c);
  },
  submit: (f, by, c) => {
    if (!f.matches('[data-gq]')) return false;
    const q = (f.querySelector<HTMLInputElement>('input[name="q"]')?.value ?? '').trim();
    if (!q) return true;
    // « I'm Feeling Lucky »: straight to the first result
    if (by?.getAttribute('name') === 'lucky') {
      const first = search(c, q).hits[0];
      if (first?.go) { c.go(first.go); return true; }
      if (first?.open) { c.ctx.open(first.open); return true; }
    }
    c.go(googleSearch(q, c.fr));
    return true;
  },
};
