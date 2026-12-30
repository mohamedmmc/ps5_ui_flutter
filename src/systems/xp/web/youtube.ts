// YouTube of each era: Mohamed's trailers and project videos on the watch page as it looked in 2005 (800 px, grey
// and pale-blue boxes, « Video Details // », the 425×350 player, « NOW PLAYING! »), 2007 (875 px, blue tabs, the
// orange Upload and Subscribe, the big « Views: »), 2009 (960 px, the 640×385 player, the yellow Subscribe, stars
// on the left and views on the right) and 2021 (Material: red SUBSCRIBE, likes and dislikes, 168×94 thumbnails).
// YouTube spoke French from June 2007, so the 2005 page stays in English. Logos: Wikimedia Commons (credits.txt).
import css from './youtube.css?url';
import { esc } from '../util';
import type { XProject } from '../types';
import { YT_URL } from '../win';
import { byYear, dateIn, LOGO, num, type Site, type WebCtx } from './kit';

type Item = { p: XProject; v: XProject['videos'][number]; trailer: boolean };
const USER = 'mohamedmelekchtourou';

const items = (c: WebCtx): Item[] => c.D.projects
  .flatMap((p) => p.videos.filter((v) => v.orientation === 'landscape').map((v) => ({ p, v, trailer: v.src.includes('/media/trailer/') })))
  .sort((a, b) => Number(b.trailer) - Number(a.trailer));
const src = (it: Item) => (it.trailer && innerWidth < 900 ? it.v.src.replace(/trailer\.mp4$/, 'trailer-sd.mp4') : it.v.src);
/** « (HD) » arrived in 2008 and was gone by 2021. */
function title(it: Item, c: WebCtx) {
  if (!it.trailer) return `${it.p.name} - ${it.v.title}`;
  const t = c.fr ? 'Bande-annonce officielle' : 'Official Trailer';
  return c.year >= 2009 && c.year < 2021 ? `${it.p.name} - ${t} (HD)` : `${it.p.name} - ${t}`;
}
const views = (i: number, year: number) => Math.round((146012 - i * 9731) * byYear({ 2005: 0.06, 2007: 1, 2009: 7.7, 2021: 118 }, year));
const tags = (it: Item) => it.p.tech.slice(0, 5).map((t) => t.toLowerCase().replace(/\s+/g, ''));
const player = (it: Item) => `<video controls preload="none" playsinline poster="${esc(it.v.poster)}" src="${esc(src(it))}" data-yt-video></video>`;
const a = (label: string) => `<a>${label}</a>`;
const chat = (label: string, cls = '') => `<a href="#" data-open="chat:me"${cls ? ` class="${cls}"` : ''}>${label}</a>`;
const project = (it: Item, label: string, cls = '') => `<a href="#" data-open="project:${esc(it.p.slug)}"${cls ? ` class="${cls}"` : ''}>${label}</a>`;
const home = `<a href="#" data-go="${esc(YT_URL)}" class="yt-logo">`;
const COMMENTS = (fr: boolean) => [
  { who: 'kitty_hangs_on', ago: fr ? 'il y a 7 heures' : '7 hours ago', text: 'O-I-I-A-I !!! ★★★★★' },
  { who: 'landy_ai', ago: fr ? 'il y a 2 jours' : '2 days ago', text: fr ? 'Il me faut ce développeur dans mon équipe.' : 'I need this developer on my team.' },
];

// ------------------------------------------------------------------ 2005
function y2005(c: WebCtx, cur: number) {
  const list = items(c);
  const it = list[cur];
  const D = c.D;
  return `<div class="web yt yt05">
    <header class="y5-h">${home}<img src="${LOGO.youtube2005}" width="120" height="48" alt="YouTube"></a>
      <div class="y5-hr"><p class="y5-util"><i>Broadcast yourself. Watch and share your videos worldwide!</i><span><b>${a('Sign Up')}</b> | ${a('Log In')} | ${a('Help')}</span></p>
        <nav class="y5-tabs">${a('Home')}<b>Videos</b>${a('Channels')}${a('Friends')}${a('Upload')}</nav></div></header>
    <p class="y5-sub">${['Most Recent', 'Most Viewed', 'Most Discussed', 'Top Favorites', 'Top Rated', 'Recently Featured', 'Random'].map(a).join(' | ')}</p>
    <form class="y5-search"><input class="xinput" value="${esc(D.person.name)}" aria-label="Search"> <button type="button" class="xbtn">Search Videos</button> <button type="button" class="xbtn">Search Users</button></form>
    <div class="y5-body yt-main">
      <main class="y5-main"><h1>${esc(title(it, c))}</h1>
        <div class="y5-player">${player(it)}</div>
        <p class="y5-acts">${chat('Post Comments')} // ${a('Add to Favorites')} // ${a('Flag This Video')}</p>
        <div class="y5-rate"><span>Average (${197 - cur * 13} votes)<br><i class="y5-stars">★★★★★</i></span><span>Rate this video!<br><i class="y5-stars off">★★★★★</i></span></div>
        <div class="y5-desc"><p>${esc(it.p.tagline)} ${project(it, 'See the project »')}</p><p class="y5-small">Added on ${dateIn(c.year, 11, 14, false)}, 10:34 PM by ${a(USER)}</p></div>
        <div class="y5-cols"><section><h3>Video Details //</h3><p class="y5-small">Views: ${views(cur, c.year)} | Comments: ${24 - cur}</p><p><mark>Tags:</mark> ${tags(it).map(a).join(' ')}</p><p><mark>Channels:</mark> ${a('Entertainment')} ${a('Sci &amp; Tech')}</p></section>
          <section><h3>User Details //</h3><p class="y5-small">Videos: ${list.length} | Favorites: 9 | Friends: 2</p><p><mark>User Name:</mark> ${a(USER)}</p><p>${chat(`subscribe to ${USER}’s videos`)}</p><p class="y5-small">I was on the site 4 hours ago.</p><p>${chat('<b>Send Me a Private Message!</b>')}</p></section></div>
        <div class="y5-com"><h3>Comments (${COMMENTS(false).length}):</h3>${COMMENTS(false).map((m) => `<p class="y5-ce">${esc(m.text)}<br><small>${a(m.who)} // Videos (0) | Favorites (1) | Friends (1) - (${m.ago})</small></p>`).join('')}<p>${chat('Comment on this video')}</p></div>
      </main>
      <aside class="y5-side"><div class="y5-box"><p class="y5-bt"><b>Related Videos (${list.length} of ${list.length})</b>${a('See All Results')}</p>
        ${list.map((x, i) => `<button type="button" class="y5-it${i === cur ? ' on' : ''}" data-yt="${i}"><img src="${esc(x.v.poster)}" alt="" width="80" height="60" loading="lazy"><span><b>${esc(title(x, c))}</b><small>by ${USER}<br>Views: ${views(i, c.year)}<br>Comments: ${24 - i}</small></span></button>`).join('')}</div></aside>
    </div>
    <footer class="y5-foot"><p>${['Help', 'About Us', 'Terms of Use', 'Privacy Policy', 'Copyright Notice', 'Developers', 'Contact'].map(a).join(' | ')}</p><p>Copyright © ${c.year} YouTube, Inc.</p></footer>
  </div>`;
}

// ------------------------------------------------------------------ 2007
function y2007(c: WebCtx, cur: number) {
  const list = items(c);
  const it = list[cur];
  const { fr, D } = c;
  const L = fr
    ? { util: [`<b>${a('Inscription')}</b>`, a('Mon compte'), a('Historique'), a('Aide'), a('Connexion'), 'Site : France'], tabs: ['Vidéos', 'Catégories', 'Chaînes', 'Communauté'], up: 'Envoyer une vidéo', search: 'Rechercher', acts: ['Partager', 'Favoris', 'Playlists', 'Signaler'], rate: 'Note :', ratings: 'avis', views: 'Vues :', stats: `Commentaires : ${665 - cur * 40} Ajoutée aux favoris : ${375 - cur * 20} fois Distinctions : 0 Liens : 5`, from: 'De :', sub: 'S’abonner', joined: 'Inscription : il y a 2 ans', videos: 'Vidéos :', about: 'À propos de cette vidéo', more: '(suite)', added: 'Ajoutée :', cat: 'Catégorie :', tags: 'Tags :', code: 'Code', moreFrom: 'Autres vidéos de :', ql: 'Pense-bête', related: 'Vidéos similaires', comments: 'Commentaires et réponses', post: 'Publier un commentaire', foot: ['Aide', 'À propos de YouTube', 'Conditions d’utilisation', 'Confidentialité', 'Copyright'] }
    : { util: [`<b>${a('Sign Up')}</b>`, a('My Account'), a('History'), a('Help'), a('Log In'), 'Site: United States'], tabs: ['Videos', 'Categories', 'Channels', 'Community'], up: 'Upload', search: 'Search', acts: ['Share', 'Favorite', 'Add to Playlists', 'Flag'], rate: 'Rate:', ratings: 'ratings', views: 'Views:', stats: `Comments: ${665 - cur * 40} Favorited: ${375 - cur * 20} times Honors: 0 Links: 5`, from: 'From:', sub: 'Subscribe', joined: 'Joined: 2 years ago', videos: 'Videos:', about: 'About This Video', more: '(more)', added: 'Added:', cat: 'Category:', tags: 'Tags:', code: 'Embed', moreFrom: 'More From:', ql: 'QuickList', related: 'Related Videos', comments: 'Comments & Responses', post: 'Post a text comment', foot: ['Help', 'About YouTube', 'Terms of Use', 'Privacy Policy', 'Copyright'] };
  return `<div class="web yt yt07">
    <header class="y7-h">${home}<img src="${LOGO.youtube2006}" width="123" height="63" alt="YouTube"></a>
      <div class="y7-hr"><p class="y7-util">${L.util.join(' | ')}</p>
        <nav class="y7-nav"><span class="y7-tabs"><b>${L.tabs[0]}</b>${L.tabs.slice(1).map(a).join('')}</span><a class="y7-up"><i>▲</i>${L.up}</a></nav></div></header>
    <form class="y7-bar"><input class="xinput" value="${esc(D.person.name)}" aria-label="${L.search}"> <button type="button" class="xbtn">${L.search}</button></form>
    <h1 class="y7-title">${esc(title(it, c))}</h1>
    <div class="y7-body yt-main">
      <main class="y7-main"><div class="y7-player">${player(it)}</div>
        <p class="y7-acts">${L.acts.map((x, i) => (i === 0 ? chat(x) : a(x))).join('')}</p>
        <div class="y7-rv"><span><b>${L.rate}</b> <i class="y7-stars">★★★★<s>★</s></i><small>${num(919 - cur * 61, fr, fr)} ${L.ratings}</small></span><span><b>${L.views}</b> <strong>${num(views(cur, c.year), fr, fr)}</strong></span></div>
        <p class="y7-stats">${L.stats}</p>
        <section class="y7-com"><h3>${L.comments}</h3>${COMMENTS(fr).map((m) => `<div class="y7-ce"><p>${a(m.who)} <small>(${m.ago})</small> <span class="y7-th">👍 👎 <b>+${12 - m.who.length}</b></span></p><p>${esc(m.text)}</p></div>`).join('')}<p>${chat(L.post)}</p></section>
      </main>
      <aside class="y7-side">
        <div class="y7-from"><img src="${esc(D.person.photo)}" alt="" width="50" height="50"><span><b>${L.from}</b> ${a(USER)}<small>${L.joined}<br>${L.videos} ${list.length}</small></span><button type="button" class="y7-sub" data-open="chat:me">${L.sub}</button></div>
        <div class="y7-about"><h3>▼ ${L.about}</h3><p>${esc(it.p.tagline)} ${project(it, L.more)}</p>
          <p class="y7-meta"><b>${L.added}</b> ${dateIn(c.year, 3, 23, fr)}<br><b>${L.cat}</b> ${esc(it.p.category)}<br><b>${L.tags}</b> ${tags(it).map(a).join(' ')}</p>
          <p class="y7-url"><b>URL</b> <input class="xinput" readonly value="${esc(YT_URL)}" aria-label="URL"></p><p class="y7-url"><b>${L.code}</b> <input class="xinput" readonly value="&lt;object width=&quot;425&quot; height=&quot;355&quot;&gt;…" aria-label="${L.code}"></p></div>
        <h3 class="y7-fold">▶ ${L.moreFrom} ${USER}</h3><h3 class="y7-fold">▶ ${L.ql} <small>(0)</small></h3>
        <div class="y7-rel"><h3>${L.related}</h3>${list.map((x, i) => `<button type="button" class="y7-it${i === cur ? ' on' : ''}" data-yt="${i}"><img src="${esc(x.v.poster)}" alt="" width="90" height="70" loading="lazy"><span><b>${esc(title(x, c))}</b><small>${L.from} ${USER}<br>${L.views} ${num(views(i, c.year), fr, fr)}</small></span></button>`).join('')}</div>
      </aside>
    </div>
    <footer class="y7-foot"><p>${L.foot.map(a).join(' ')}</p><p>© ${c.year} YouTube, LLC</p></footer>
  </div>`;
}

// ------------------------------------------------------------------ 2009
function y2009(c: WebCtx, cur: number) {
  const list = items(c);
  const it = list[cur];
  const { fr, D } = c;
  const L = fr
    ? { search: 'Rechercher', acct: `${a('<b>Inscription</b>')} ou ${a('<b>Connexion</b>')}`, nav: ['Accueil', 'Vidéos', 'Chaînes', 'Communauté'], user: ['Abonnements', 'Historique', 'Ajouter une vidéo'], ql: 'Pense-bête', ratings: 'évaluations', views: 'vues', tabs: ['Favoris', 'Partager', 'Playlists', 'Signaler'], share: '(plus d’options de partage)', sub: 'S’abonner', more: '(plus d’infos)', cat: 'Catégorie :', tags: 'Tags :', code: 'Intégrer', moreFrom: 'Autres vidéos de :', related: 'Vidéos similaires', all: `Afficher les ${list.length} vidéos`, comments: 'Commentaires', join: 'Envie de commenter ? Écrivez-moi directement.' }
    : { search: 'Search', acct: `${a('<b>Create Account</b>')} or ${a('<b>Sign In</b>')}`, nav: ['Home', 'Videos', 'Channels', 'Shows'], user: ['Subscriptions', 'History', 'Upload'], ql: 'QuickList', ratings: 'ratings', views: 'views', tabs: ['Favorite', 'Share', 'Playlists', 'Flag'], share: '(more share options)', sub: 'Subscribe', more: '(more info)', cat: 'Category:', tags: 'Tags:', code: 'Embed', moreFrom: 'More From:', related: 'Related Videos', all: `See all ${list.length} videos`, comments: 'Text Comments', join: 'Would you like to comment? Write to me directly.' };
  return `<div class="web yt yt09">
    <header class="y9-h"><div class="y9-top">${home}<img src="${LOGO.youtube2006}" width="110" height="56" alt="YouTube"></a>
      <form class="y9-s"><input value="${esc(D.person.name)}" aria-label="${L.search}"><button type="button" class="y9-btn">${L.search}</button></form><p class="y9-acct">${L.acct}</p></div>
      <div class="y9-nav"><nav>${L.nav.map(a).join('')}</nav><nav class="y9-user"><a class="y9-ql">${L.ql} (0)</a>${L.user.map(a).join('')}</nav></div></header>
    <div class="y9-body yt-main"><h1 class="y9-title">${esc(title(it, c))}</h1>
      <div class="y9-cols">
        <main class="y9-main"><div class="y9-player">${player(it)}</div>
          <div class="y9-rv"><span><i class="y9-stars">★★★★★</i> <small>${num(7382 - cur * 411, fr)} ${L.ratings}</small></span><span><b>${num(views(cur, c.year), fr)}</b> ${L.views}</span></div>
          <div class="y9-tabs"><nav>${L.tabs.map((x, i) => (i === 1 ? `<b>${x}</b>` : a(x))).join('')}</nav><p>MySpace · ${a('Facebook')} · Twitter ${a(L.share)}</p></div>
          <section class="y9-com"><h3>${L.comments} (${COMMENTS(fr).length})</h3>${COMMENTS(fr).map((m) => `<div class="y9-ce"><p>${a(m.who)} <small>(${m.ago})</small></p><p>${esc(m.text)}</p></div>`).join('')}<p class="y9-join">${chat(L.join)}</p></section>
        </main>
        <aside class="y9-side">
          <div class="y9-ch"><img src="${esc(D.person.photo)}" alt="" width="55" height="55"><button type="button" class="y9-sub" data-open="chat:me">${L.sub}</button><p>${a(`<b>${USER}</b>`)}<br>${dateIn(c.year, 3, 23, fr)}<br>${project(it, L.more)}</p>
            <p class="y9-d">${esc(it.p.tagline)}</p><p class="y9-d">${L.cat} ${esc(it.p.category)}<br>${L.tags} ${tags(it).map(a).join(' ')}</p>
            <p class="y9-url"><b>URL</b> <input readonly value="${esc(YT_URL)}" aria-label="URL"></p></div>
          <h3 class="y9-fold">▶ ${L.moreFrom} ${USER}</h3>
          <div class="y9-rel"><h3>▼ ${L.related}</h3>${list.map((x, i) => `<button type="button" class="y9-it${i === cur ? ' on' : ''}" data-yt="${i}"><img src="${esc(x.v.poster)}" alt="" width="96" height="54" loading="lazy"><span><b>${esc(title(x, c))}</b><small>${num(views(i, c.year), fr)} ${L.views}<br>${USER}</small></span></button>`).join('')}<p class="y9-all">${a(L.all)}</p></div>
        </aside>
      </div></div>
    <footer class="y9-foot"><p>© ${c.year} YouTube, LLC</p></footer>
  </div>`;
}

// ------------------------------------------------------------------ 2021
const ic = (d: string, s = 24) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`;
const I = {
  menu: 'M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z',
  search: 'M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
  mic: 'M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z',
  apps: 'M4 8h4V4H4v4zm6 12h4v-4h-4v4zm-6 0h4v-4H4v4zm0-6h4v-4H4v4zm6 0h4v-4h-4v4zm6-10v4h4V4h-4zm-6 4h4V4h-4v4zm6 6h4v-4h-4v4zm0 6h4v-4h-4v4z',
  dots: 'M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z',
  user: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2a7.2 7.2 0 0 1-6-3.22c.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08a7.2 7.2 0 0 1-6 3.22z',
  up: 'M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z',
  down: 'M15 3H6c-.83 0-1.54.5-1.84 1.22l-3.02 7.05c-.09.23-.14.47-.14.73v2c0 1.1.9 2 2 2h6.31l-.95 4.57-.03.32c0 .41.17.79.44 1.06L9.83 23l6.59-6.59c.36-.36.58-.86.58-1.41V5c0-1.1-.9-2-2-2zm4 0v12h4V3h-4z',
  share: 'M14 9V5l7 7-7 7v-4.1c-5 0-8.5 1.6-11 5.1 1-5 4-10 11-11z',
  save: 'M14 10H2v2h12v-2zm0-4H2v2h12V6zm4 8v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zM2 16h8v-2H2v2z',
};
const compact = (n: number, fr: boolean) => new Intl.NumberFormat(fr ? 'fr-FR' : 'en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n);

function y2021(c: WebCtx, cur: number) {
  const list = items(c);
  const it = list[cur];
  const { fr, D } = c;
  const name = D.person.name;
  const L = fr
    ? { search: 'Rechercher', in: 'Se connecter', views: 'vues', share: 'Partager', save: 'Enregistrer', subs: 'k abonnés', sub: 'S’abonner', more: 'Afficher plus', all: 'Tout', from: `De ${name}`, related: 'Similaires', ago: 'il y a 2 mois', comments: 'Commentaires', add: 'Ajouter un commentaire public…' }
    : { search: 'Search', in: 'Sign in', views: 'views', share: 'Share', save: 'Save', subs: 'K subscribers', sub: 'Subscribe', more: 'Show more', all: 'All', from: `From ${name}`, related: 'Related', ago: '2 months ago', comments: 'Comments', add: 'Add a public comment…' };
  const likes = 7900 - cur * 530;
  return `<div class="web yt yt21">
    <header class="y21-h"><span class="y21-l"><i class="y21-i">${ic(I.menu)}</i>${home}<img src="${LOGO.youtube2017}" width="90" height="20" alt="YouTube"></a>${fr ? '<sup>FR</sup>' : ''}</span>
      <form class="y21-s"><input placeholder="${L.search}" aria-label="${L.search}"><button type="button" aria-label="${L.search}">${ic(I.search)}</button></form><i class="y21-i y21-mic">${ic(I.mic)}</i>
      <span class="y21-r"><i class="y21-i">${ic(I.apps)}</i><i class="y21-i">${ic(I.dots)}</i><a class="y21-in">${ic(I.user)}${L.in}</a></span></header>
    <div class="y21-body yt-main">
      <main class="y21-main"><div class="y21-player">${player(it)}</div>
        <h1>${esc(title(it, c))}</h1>
        <div class="y21-info"><span>${num(views(cur, c.year), fr)} ${L.views} • ${dateIn(c.year, 3, 24, fr, true)}</span>
          <span class="y21-acts"><button type="button" data-ytlike data-n="${likes}">${ic(I.up, 20)}<b>${compact(likes, fr)}</b></button><button type="button">${ic(I.down, 20)}<b>${compact(188 - cur * 9, fr)}</b></button><button type="button" data-open="chat:me">${ic(I.share, 20)}<b>${L.share}</b></button><button type="button">${ic(I.save, 20)}<b>${L.save}</b></button><button type="button" aria-label="…">${ic(I.dots, 20)}</button></span></div>
        <div class="y21-owner"><img src="${esc(D.person.photo)}" alt="" width="48" height="48"><span><b>${esc(name)}</b><small>${fr ? '1,92' : '1.92'}${L.subs}</small></span><button type="button" class="y21-sub" data-open="chat:me">${L.sub}</button></div>
        <div class="y21-desc"><p>${esc(it.p.tagline)}</p>${project(it, L.more)}</div>
        <section class="y21-com"><h3>${COMMENTS(fr).length} ${L.comments}</h3><p class="y21-add"><img src="${esc(D.person.photo)}" alt="" width="40" height="40">${chat(L.add)}</p>${COMMENTS(fr).map((m) => `<div class="y21-ce"><i>${m.who[0].toUpperCase()}</i><p><b>@${m.who}</b> <small>${m.ago}</small><br>${esc(m.text)}</p></div>`).join('')}</section>
      </main>
      <aside class="y21-side"><nav class="y21-chips"><b>${L.all}</b>${a(L.from)}${a(L.related)}</nav>
        ${list.map((x, i) => `<button type="button" class="y21-it${i === cur ? ' on' : ''}" data-yt="${i}"><img src="${esc(x.v.poster)}" alt="" width="168" height="94" loading="lazy"><span><b>${esc(title(x, c))}</b><small>${esc(name)}<br>${compact(views(i, c.year), fr)} ${L.views} • ${L.ago}</small></span></button>`).join('')}</aside>
    </div>
  </div>`;
}

// ------------------------------------------------------------------ the site
const DESIGNS: Record<number, (c: WebCtx, cur: number) => string> = { 2005: y2005, 2007: y2007, 2009: y2009, 2021: y2021 };

export const site: Site = {
  css,
  frenchFrom: 2007,
  render: (c) => {
    if (!items(c).length) return { title: 'YouTube', html: `<div class="web yt"><p class="y-none">${c.fr ? 'Aucune vidéo.' : 'No videos.'}</p></div>` };
    return { title: `YouTube - ${c.D.person.name}`, html: byYear(DESIGNS, c.year)(c, 0) };
  },
  click: (t, c) => {
    // another video: the page is drawn again around it, and it plays
    const b = t.closest<HTMLElement>('[data-yt]');
    if (b) {
      const i = Number(b.dataset.yt);
      if (!items(c)[i]) return true;
      c.page.querySelector<HTMLVideoElement>('[data-yt-video]')?.pause();
      c.page.innerHTML = byYear(DESIGNS, c.year)(c, i);
      c.page.querySelector('.yt-main')?.scrollIntoView({ block: 'start' });
      c.page.querySelector<HTMLVideoElement>('[data-yt-video]')?.play().catch(() => {});
      return true;
    }
    // 2021: the thumb up
    const like = t.closest<HTMLElement>('[data-ytlike]');
    if (like) {
      const on = like.classList.toggle('on');
      (like.querySelector('b') as HTMLElement).textContent = compact(Number(like.dataset.n) + (on ? 1 : 0), c.fr);
      return true;
    }
    return false;
  },
};
