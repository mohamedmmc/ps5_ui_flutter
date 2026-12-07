// Facebook of each era: Mohamed's profile as it looked in 2005 (thefacebook: 700 px, Tahoma 11 px, « [ thefacebook ] »,
// the binary face, the Information box and The Wall), 2007 (the blue logo block over the grey application sidebar,
// Mini-Feed, Pokes), 2009 (the narrow blue bar, the Wall / Info / Photos / Boxes tabs, Like) and 2021 (white bar,
// cover and round picture, rounded cards). Facebook spoke French from 2008, so 2005 and 2007 stay in English.
// Visitors poke him (2005-2009), like his posts (2009 on) and write on his wall: he answers. Logos: Wikimedia
// Commons (credits.txt); thefacebook's header is drawn, as no free copy of it exists.
import css from './facebook.css?url';
import { iconImg } from '../icons';
import type { XProject } from '../types';
import { esc } from '../util';
import { FB_URL } from '../win';
import { byYear, chime, dateIn, LOGO, mainProjects, type Site, type WebCtx } from './kit';

type Model = {
  name: string; first: string; photo: string; role: string; location: string; available: string; tagline: string;
  posts: XProject[];
  friends: { id: string; n: string; pic: string; slug: string }[];
  /** The visitor's picture (their account picture). */
  me: (size: number) => string;
  you: string;
};

function model(c: WebCtx): Model {
  const P = c.D.person;
  const friends = [['oiia', c.fr ? 'Le chat OIIA' : 'OIIA Cat', 'oiia-swing'], ['landy', 'Landy', 'the-landlord']]
    .map(([id, n, slug]) => ({ id, n, slug, p: c.ctx.bySlug(slug) }))
    .filter((f) => f.p)
    .map((f) => ({ id: f.id, n: f.n, slug: f.slug, pic: f.p!.iconLarge }));
  const prof = c.D.profiles.find((x) => x.id === c.ctx.profile) ?? c.D.profiles[0];
  return {
    name: P.name, first: P.name.split(' ')[0], photo: P.photo, role: P.role, location: P.location, available: P.available,
    tagline: c.D.profile.bio[0] ?? P.role,
    posts: mainProjects(c.D).slice(0, 6),
    friends,
    me: (size) => iconImg(prof.pic ?? prof.id, size),
    you: c.fr ? 'Vous' : 'You',
  };
}

const a = (label: string) => `<a>${label}</a>`;
const go = (label: string) => `<a href="#" data-go="${esc(FB_URL)}">${label}</a>`;
const chat = (label: string, who = 'me') => `<a href="#" data-open="chat:${who}">${label}</a>`;
const proj = (p: XProject, label: string) => `<a href="#" data-open="project:${esc(p.slug)}">${label}</a>`;
const likeLine = (n: number, mine: boolean, fr: boolean) => (mine
  ? fr ? `Vous et ${n} autres personnes aimez ça.` : `You and ${n} others like this.`
  : fr ? `${n} personnes aiment ça.` : `${n} people like this.`);

type Design = {
  page: (c: WebCtx, m: Model) => string;
  /** The visitor's words on the wall. */
  mine: (c: WebCtx, m: Model, text: string) => string;
  /** Mohamed's answer, added under (or after) them. */
  answer: (c: WebCtx, m: Model) => string;
  /** The line under a liked post. */
  likes: (n: number, mine: boolean, fr: boolean) => string;
};
const thanks = (c: WebCtx) => { const smile = c.year < 2009 ? ':)' : '😊'; return c.fr ? `Merci ! ${smile} Pour un projet, écris-moi en privé :` : `Thanks! ${smile} For a project, message me:`; };
const sendMsg = (c: WebCtx, m: Model) => chat(c.fr ? 'Envoyer un message' : `Send ${m.first} a Message`);

// ------------------------------------------------------------------ 2005: thefacebook
const binary = '01101101 01101101 01100011 00100000 01100110 01101100 01110101 01110100 01110100 01100101 01110010 00100000 01101110 01101111 01100100 01100101';
const f2005: Design = {
  page: (c, m) => {
    const courses = [...new Set(m.posts.flatMap((p) => p.tech))].slice(0, 5);
    const dl = (rows: [string, string][]) => `<dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
    const wall = [
      `<div class="f5-post"><p>${chat(`<b>${esc(m.friends[0]?.n ?? 'OIIA Cat')}</b>`, m.friends[0]?.id ?? 'oiia')} wrote:<small>at 10:47pm ${dateIn(c.year, 11, 12, false)}</small></p><p>OIIA OIIA !!! when do we play ?</p></div>`,
      ...m.posts.slice(0, 4).map((p, i) => `<div class="f5-post"><p>${go(`<b>${esc(m.name)}</b>`)} wrote:<small>at ${9 - i}:2${i}pm ${dateIn(c.year, 10, 28 - i * 5, false)}</small></p><p>new project: ${proj(p, esc(p.name))} - ${esc(p.tagline)}</p></div>`),
    ].join('');
    return `<div class="web fb fb05"><div class="f5-page">
      <header class="f5-h"><div class="f5-face" aria-hidden="true"><img src="${esc(m.photo)}" alt=""><span>${binary}</span></div>
        <div class="f5-hr"><a class="f5-logo" href="#" data-go="${esc(FB_URL)}">[ thefacebook ]</a><nav class="f5-menu">${go('home')}${a('search')}${a('global')}${a('social net')}${a('invite')}${a('faq')}${a('logout')}</nav></div></header>
      <div class="f5-cols">
        <aside class="f5-side"><div class="f5-q"><input class="f5-in" aria-label="quick search"><button type="button" class="f5-btn">go</button></div>
          <p>${go('My Profile')} [ <a>edit</a> ]</p>${['My Friends', 'My Photos', 'My Groups', 'My Parties', 'My Messages', 'My Account', 'My Privacy'].map((x) => `<p>${x === 'My Messages' ? chat(x) : a(x)}</p>`).join('')}</aside>
        <main class="f5-main"><p class="f5-title">${esc(m.name)}’s Profile</p>
          <div class="f5-prof">
            <div class="f5-l">
              <section class="f5-box"><h2>Picture</h2><img class="f5-pic" src="${esc(m.photo)}" alt="${esc(m.name)}" width="200" height="200"><p class="f5-acts">${chat(`Send ${esc(m.first)} a Message`)}<br><a href="#" data-fbpoke>Poke ${esc(m.first)}!</a></p></section>
              <section class="f5-box"><h2>Connection</h2><p>${esc(m.first)} is in your network.</p></section>
              <section class="f5-box"><h2>Friends</h2><p>${esc(m.first)} has ${m.friends.length} friends.</p>${m.friends.map((f) => `<p>${chat(esc(f.n), f.id)}</p>`).join('')}</section>
            </div>
            <div class="f5-r">
              <section class="f5-box"><h2>Information</h2>
                <h4>Account Info:</h4>${dl([['Name:', esc(m.name)], ['Member Since:', dateIn(c.year, 1, 4, false)], ['Last Update:', dateIn(c.year, 11, 14, false)]])}
                <h4>Basic Info:</h4>${dl([['Status:', a(esc(m.role))], ['Residence:', a(esc(m.location))], ['Looking For:', a(esc(m.available))]])}
                <h4>Contact Info:</h4>${dl([['Screenname:', esc(c.D.person.gamerTag)], ['Messages:', chat(`Send ${esc(m.first)} a Message`)]])}
                <h4>Personal Info:</h4>${dl([['Interests:', courses.map((x) => a(esc(x))).join(', ')], ['Favorite Music:', a('The Meowing Drop')], ['About Me:', esc(m.tagline)]])}
                <h4>Courses:</h4>${dl([['Fall 2005:', m.posts.slice(0, 3).map((p) => proj(p, esc(p.name))).join(', ')]])}
              </section>
              <section class="f5-box"><h2>The Wall</h2><p class="f5-wc">${m.posts.length} friends have written on the wall. ${a('See All')} | <a href="#" data-fbwrite>Write on the Wall</a></p>
                <div class="fb-compose f5-compose" hidden><textarea rows="3" aria-label="Write on the Wall"></textarea><button type="button" class="f5-btn" data-fbpost>Post</button></div>
                <div class="fb-wall">${wall}</div></section>
            </div>
          </div></main>
      </div>
      <footer class="f5-foot"><p>${['about', 'contact', 'jobs', 'announce', 'advertise', 'terms', 'privacy'].map(a).join(' ')}</p><p>a Mark Zuckerberg production</p><p>Thefacebook © ${c.year}</p></footer>
    </div></div>`;
  },
  mine: (_c, m, text) => `<div class="f5-post mine"><p><b>${m.you}</b> wrote:<small>just now</small></p><p>${esc(text)}</p></div>`,
  answer: (c, m) => `<div class="f5-post"><p>${go(`<b>${esc(m.name)}</b>`)} wrote:<small>just now</small></p><p>${esc(thanks(c))} ${sendMsg(c, m)}</p></div>`,
  likes: () => '',
};

// ------------------------------------------------------------------ 2007: the application sidebar, Mini-Feed
const f2007: Design = {
  page: (c, m) => {
    const apps: [string, string][] = [['photos', 'Photos'], ['users', 'Groups'], ['clock', 'Events'], ['video', 'Video'], ['notepad', 'Notes'], ['globe', 'Posted Items'], ['cards', 'Marketplace']];
    const times = ['3:52pm', '1:14pm', '11:02am', '9:47pm', '6:31pm', '2:05pm'];
    const wall = [
      ...m.friends.map((f, i) => `<div class="f7-post"><img src="${esc(f.pic)}" alt="" width="50" height="50"><div><p>${chat(`<b>${esc(f.n)}</b>`, f.id)} wrote<br><small>at ${times[i + 2]}</small></p><p>${i ? 'Your back end saved my app. Again.' : 'OIIA OIIA !!!'}</p><p class="f7-wtw">${a('Wall-to-Wall')} - ${chat(`Write on ${esc(f.n)}’s Wall`, f.id)}</p></div></div>`),
    ].join('');
    return `<div class="web fb fb07"><div class="f7-book">
      <aside class="f7-side"><a class="f7-logo" href="#" data-go="${esc(FB_URL)}"><img src="${LOGO.facebook2005}" width="100" height="20" alt="facebook"></a>
        <div class="f7-sc"><div class="f7-q"><input aria-label="Search"><button type="button" aria-label="Search">⌕</button></div>
          <p class="f7-apps"><b>Applications</b><a>edit</a></p>
          <ul>${apps.map(([i, n]) => `<li>${iconImg(i, 16)}${a(n)}</li>`).join('')}</ul><p class="f7-more">▾ more</p></div></aside>
      <div class="f7-right">
        <nav class="f7-nav"><span class="f7-main">${go('Profile')}<small>edit</small>${a('Friends <i>▾</i>')}${a('Networks <i>▾</i>')}${chat('Inbox <i>▾</i>')}</span><span class="f7-sec">${go('home')}${a('account')}${a('privacy')}${a('logout')}</span></nav>
        <div class="f7-content">
          <div class="f7-info"><h2>${esc(m.name)}</h2><p>${esc(m.first)} is building things with Flutter and Node.js. <small>updated 2 hours ago</small></p>
            <dl><dt>Networks:</dt><dd>${esc(m.location)}</dd><dt>Looking For:</dt><dd>${esc(m.available)}</dd></dl></div>
          <div class="f7-cols">
            <div class="f7-narrow"><img class="f7-pic" src="${esc(m.photo)}" alt="${esc(m.name)}" width="200" height="200">
              <ul class="f7-acts"><li>${chat(`Send ${esc(m.first)} a Message`)}</li><li><a href="#" data-fbpoke>Poke ${esc(m.first)}</a></li><li>${a(`Add ${esc(m.first)} as a Friend`)}</li></ul>
              <section class="f7-box"><h3>Friends</h3><p class="f7-sub">${m.friends.length} friends. ${a('See All')}</p><div class="f7-friends">${m.friends.map((f) => `<a href="#" data-open="chat:${f.id}"><img src="${esc(f.pic)}" alt="" width="50" height="50"><span>${esc(f.n)}</span></a>`).join('')}</div></section>
              <section class="f7-box"><h3>Photos</h3><div class="f7-photos">${m.posts.slice(0, 4).map((p) => `<a href="#" data-open="project:${esc(p.slug)}" title="${esc(p.name)}"><img src="${esc(p.card)}" alt="${esc(p.name)}" loading="lazy"></a>`).join('')}</div></section>
            </div>
            <div class="f7-wide">
              <section class="f7-box"><h3>Mini-Feed</h3><p class="f7-sub">Displaying ${m.posts.length} stories. ${a('See All')}</p><p class="f7-day">Today</p>
                ${m.posts.map((p, i) => `${i === 2 ? '<p class="f7-day">Yesterday</p>' : ''}<p class="f7-story">${iconImg(i % 2 ? 'photos' : 'notepad', 16)}<span>${esc(m.first)} added the project ${proj(p, esc(p.name))}. <small>${times[i]}</small></span></p>`).join('')}</section>
              <section class="f7-box"><h3>Information</h3><h4>Personal Info</h4><dl><dt>Activities:</dt><dd>${esc(m.role)}</dd><dt>Interests:</dt><dd>${[...new Set(m.posts.flatMap((p) => p.tech))].slice(0, 6).map((x) => a(esc(x))).join(', ')}</dd><dt>About Me:</dt><dd>${esc(m.tagline)}</dd></dl></section>
              <section class="f7-box"><h3>The Wall</h3><p class="f7-sub">Displaying ${m.friends.length} wall posts. ${a('See All')}</p>
                <div class="fb-compose f7-compose"><textarea rows="2" placeholder="Write something…" aria-label="Write something"></textarea><button type="button" class="f7-btn" data-fbpost>Post</button></div>
                <div class="fb-wall">${wall}</div></section>
            </div>
          </div>
        </div>
        <footer class="f7-foot"><span>Facebook © ${c.year}</span><span>${['About', 'Find Friends', 'Advertisers', 'Businesses', 'Developers', 'Terms', 'Privacy', 'Help'].map(a).join('')}</span></footer>
      </div>
    </div></div>`;
  },
  mine: (_c, m, text) => `<div class="f7-post mine"><span class="f7-me">${m.me(50)}</span><div><p><b>${m.you}</b> wrote<br><small>just now</small></p><p>${esc(text)}</p></div></div>`,
  answer: (c, m) => `<div class="f7-post"><img src="${esc(m.photo)}" alt="" width="50" height="50"><div><p>${go(`<b>${esc(m.name)}</b>`)} wrote<br><small>just now</small></p><p>${esc(thanks(c))} ${sendMsg(c, m)}</p></div></div>`,
  likes: () => '',
};

// ------------------------------------------------------------------ 2009: the tabbed profile, Like
const f2009: Design = {
  page: (c, m) => {
    const { fr } = c;
    const when = fr
      ? ['Il y a 2 heures', 'Hier, à 21:14', 'mar, à 18:02', '12 novembre, à 10:47', '3 novembre, à 22:31', '28 octobre, à 16:05']
      : ['2 hours ago', 'Yesterday at 9:14pm', 'Tue at 6:02pm', 'November 12 at 10:47am', 'November 3 at 10:31pm', 'October 28 at 4:05pm'];
    const L = fr
      ? { nav: ['Accueil', 'Profil', 'Amis', 'Boîte de réception'], aux: ['Paramètres', 'Déconnexion'], search: 'Rechercher', msg: `Envoyer un message à ${m.first}`, poke: `Faire un poke à ${m.first}`, info: 'Informations', loc: 'Ville actuelle :', look: 'Recherche :', friends: 'Amis', all: 'Afficher tout', tabs: ['Mur', 'Infos', 'Photos', 'Encarts'], write: 'Écrivez quelque chose…', attach: 'Joindre :', share: 'Partager', filter: [`${m.first} + amis`, `Juste ${m.first}`, 'Juste les amis'], shared: 'a partagé un projet.', comment: 'Commenter', like: 'J’aime', older: 'Afficher des publications plus anciennes…', ads: 'Publicité', create: 'Créer une publicité', adT: 'Besoin d’un développeur Flutter ?', adP: `${m.first} crée des applications et des back-ends en Flutter et Node.js.`, chat: 'Discussion instantanée', foot: 'Facebook © 2009 · Français (France)', links: ['À propos de', 'Publicité', 'Développeurs', 'Emplois', 'Conditions', 'Rechercher des amis', 'Confidentialité', 'Mobile', 'Aide'] }
      : { nav: ['Home', 'Profile', 'Friends', 'Inbox'], aux: ['Settings', 'Logout'], search: 'Search', msg: `Send ${m.first} a Message`, poke: `Poke ${m.first}`, info: 'Information', loc: 'Current City:', look: 'Looking For:', friends: 'Friends', all: 'See All', tabs: ['Wall', 'Info', 'Photos', 'Boxes'], write: 'Write something…', attach: 'Attach:', share: 'Share', filter: [`${m.first} + Friends`, `Just ${m.first}`, 'Just Friends'], shared: 'shared a project.', comment: 'Comment', like: 'Like', older: 'Show Older Posts…', ads: 'Sponsored', create: 'Create an Ad', adT: 'Need a Flutter developer?', adP: `${m.first} builds apps and back ends with Flutter and Node.js.`, chat: 'Chat', foot: 'Facebook © 2009 · English (US)', links: ['About', 'Advertising', 'Developers', 'Careers', 'Terms', 'Find Friends', 'Privacy', 'Mobile', 'Help'] };
    return `<div class="web fb fb09">
      <header class="f9-bar"><div class="f9-in"><a class="f9-logo" href="#" data-go="${esc(FB_URL)}"><img src="${LOGO.facebook2005}" width="90" height="18" alt="facebook"></a>
        <nav class="f9-core">${go(L.nav[0])}${go(L.nav[1])}${a(`${L.nav[2]} <i>▾</i>`)}${chat(`${L.nav[3]} <i>▾</i>`)}</nav>
        <span class="f9-aux">${a(`${L.aux[0]} <i>▾</i>`)}${a(L.aux[1])}<input class="f9-q" placeholder="${L.search}" aria-label="${L.search}"></span></div></header>
      <div class="f9-page">
        <aside class="f9-left"><img class="f9-pic" src="${esc(m.photo)}" alt="${esc(m.name)}" width="200" height="200">
          <ul class="f9-acts"><li>${chat(L.msg)}</li><li><a href="#" data-fbpoke>${L.poke}</a></li></ul>
          <dl class="f9-basic"><dt>${L.loc}</dt><dd>${esc(m.location)}</dd><dt>${L.look}</dt><dd>${esc(m.available)}</dd></dl>
          <section class="f9-box"><h3>${L.friends}</h3><p class="f9-sub">${m.friends.length} ${L.friends.toLowerCase()} · ${a(L.all)}</p><div class="f9-friends">${m.friends.map((f) => `<a href="#" data-open="chat:${f.id}"><img src="${esc(f.pic)}" alt="" width="50" height="50"><span>${esc(f.n)}</span></a>`).join('')}</div></section></aside>
        <main class="f9-center">
          <div class="f9-top"><h1>${esc(m.name)}</h1> <span class="f9-status">${esc(m.role)}. <small>${when[1]}</small></span></div>
          <ul class="f9-tabs">${L.tabs.map((t, i) => `<li${i ? '' : ' class="on"'}>${t}</li>`).join('')}<li class="f9-plus">+</li></ul>
          <div class="fb-compose f9-compose"><textarea rows="1" placeholder="${L.write}" aria-label="${L.write}"></textarea><div class="f9-cb"><span class="f9-att"><b>${L.attach}</b> ${iconImg('photos', 16)} ${iconImg('video', 16)} ${iconImg('globe', 16)}</span><button type="button" class="f9-share" data-fbpost>${L.share}</button></div></div>
          <p class="f9-filter"><b>${L.filter[0]}</b> · ${a(L.filter[1])} · ${a(L.filter[2])}</p>
          <div class="fb-wall">${m.posts.map((p, i) => `<article class="f9-story"><img class="f9-av" src="${esc(m.photo)}" alt="" width="50" height="50"><div class="f9-sb"><p>${go(`<b>${esc(m.name)}</b>`)} ${L.shared}</p>
            <button type="button" class="f9-card" data-open="project:${esc(p.slug)}"><img src="${esc(p.card)}" alt="" loading="lazy"><span><b>${esc(p.name)}</b><small>${esc(p.category)} · ${p.year}</small><i>${esc(p.tagline)}</i></span></button>
            <p class="f9-meta"><small>${when[i % when.length]}</small> · ${chat(L.comment)} · <button type="button" data-fblike>${L.like}</button></p>
            <div class="f9-ufi" data-likes data-n="${48 - i * 7}">👍 ${likeLine(48 - i * 7, false, fr)}</div></div></article>`).join('')}</div>
          <p class="f9-older">${a(L.older)}</p>
        </main>
        <aside class="f9-ads"><h4>${L.ads} ${a(L.create)}</h4>${m.posts[0] ? `<div class="f9-ad"><b>${L.adT}</b><img src="${esc(m.posts[0].card)}" alt="" loading="lazy"><p>${esc(L.adP)}</p>${chat(L.msg)}</div>` : ''}</aside>
      </div>
      <footer class="f9-foot"><span>${L.foot}</span><span>${L.links.map(a).join(' · ')}</span></footer>
      <button type="button" class="f9-chat" data-open="chat:me"><i></i>${L.chat} (${m.friends.length + 1})</button>
    </div>`;
  },
  mine: (c, m, text) => `<article class="f9-story mine"><span class="f9-av">${m.me(50)}</span><div class="f9-sb"><p><b>${m.you}</b> ▸ ${go(`<b>${esc(m.name)}</b>`)}</p><p class="f9-txt">${esc(text)}</p><p class="f9-meta"><small>${c.fr ? 'Il y a quelques secondes' : 'A few seconds ago'}</small></p><div class="f9-ufi f9-re" hidden></div></div></article>`,
  answer: (c, m) => `<p>👍 ${esc(c.fr ? `${m.first} aime ça.` : `${m.first} likes this.`)}</p><p class="f9-cm"><img src="${esc(m.photo)}" alt="" width="32" height="32"><span>${go(`<b>${esc(m.name)}</b>`)} ${esc(thanks(c))} ${sendMsg(c, m)}</span></p>`,
  likes: (n, mine, fr) => `👍 ${likeLine(n, mine, fr)}`,
};

// ------------------------------------------------------------------ 2021: cover, round picture, cards
const svg = (d: string, s = 24) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`;
const ICON = {
  home: 'M12 3 2 12h3v9h6v-6h2v6h6v-9h3z',
  watch: 'M21 4H3a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1zM10 15.5v-7l6 3.5z',
  market: 'M4 4h16l1 5a3 3 0 0 1-5 2 3 3 0 0 1-4 0 3 3 0 0 1-4 0 3 3 0 0 1-5-2zm1 9h2v6h10v-6h2v8H5z',
  groups: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm6 0a3 3 0 1 0 0-6v6zM3 19c0-3 3-5 6-5s6 2 6 5zm13 0c0-1.7-.7-3.2-1.8-4.3C17.6 14.9 21 16.4 21 19z',
  gaming: 'M7 7h10a5 5 0 0 1 0 10c-1.5 0-2.4-1-3.2-2h-3.6c-.8 1-1.7 2-3.2 2A5 5 0 0 1 7 7zm0 3v1.5H5.5V13H7v1.5h1.5V13H10v-1.5H8.5V10zm8.5 1a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm2.5-2a1 1 0 1 0 0 2 1 1 0 0 0 0-2z',
  menu: 'M4 4h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4zM4 10h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4zM4 16h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4z',
  msgr: 'M12 2C6.4 2 2 6.1 2 11.6c0 2.9 1.2 5.4 3.1 7.1v3.3l3-1.7c1.2.3 2.5.5 3.9.5 5.6 0 10-4.1 10-9.6S17.6 2 12 2zm1 12.9-2.5-2.7-5 2.7 5.5-5.8 2.6 2.7 4.9-2.7z',
  bell: 'M12 22a2.5 2.5 0 0 0 2.5-2.5h-5A2.5 2.5 0 0 0 12 22zm7-6V11c0-3.3-2-6-5-6.7V3.5a2 2 0 0 0-4 0v.8C7 5 5 7.7 5 11v5l-2 2v1h18v-1z',
  down: 'M7 10l5 5 5-5z',
  search: 'M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
  like: 'M2 21h3V10H2zm20-10a2 2 0 0 0-2-2h-6.3l1-4.6v-.3c0-.4-.2-.8-.5-1.1L13.2 2 7.6 7.6c-.4.4-.6.9-.6 1.4v10a2 2 0 0 0 2 2h8.4c.8 0 1.5-.5 1.8-1.2l2.7-6.4c.1-.2.1-.5.1-.7z',
  comment: 'M12 3C6.5 3 2 6.6 2 11c0 2.3 1.2 4.4 3.2 5.9L4.5 21l4.4-2.4c1 .3 2 .4 3.1.4 5.5 0 10-3.6 10-8s-4.5-8-10-8z',
  share: 'M14 9V5l7 7-7 7v-4.1c-5 0-8.5 1.6-11 5.1 1-5 4-10 11-11z',
};
const f2021: Design = {
  page: (c, m) => {
    const { fr } = c;
    const when = fr ? ['2 h', 'Hier, à 21:14', '12 novembre, à 10:47', '3 novembre, à 22:31', '28 octobre, à 16:05', '14 octobre, à 09:12'] : ['2h', 'Yesterday at 9:14 PM', 'November 12 at 10:47 AM', 'November 3 at 10:31 PM', 'October 28 at 4:05 PM', 'October 14 at 9:12 AM'];
    const L = fr
      ? { search: 'Rechercher sur Facebook', tabs: ['Publications', 'À propos', 'Amis', 'Photos', 'Vidéos', 'Plus'], add: 'Ajouter', msg: 'Message', intro: 'Intro', works: 'Travaille comme', lives: 'Habite à', photos: 'Photos', allPhotos: 'Toutes les photos', friends: 'Amis', allFriends: 'Tous les amis', nFriends: `${m.friends.length} amis`, write: `Écrivez quelque chose à ${m.first}…`, post: 'Publier', posts: 'Publications', like: 'J’aime', comment: 'Commenter', share: 'Partager', comments: (n: number) => `${n} commentaires` }
      : { search: 'Search Facebook', tabs: ['Posts', 'About', 'Friends', 'Photos', 'Videos', 'More'], add: 'Add Friend', msg: 'Message', intro: 'Intro', works: 'Works as', lives: 'Lives in', photos: 'Photos', allPhotos: 'See All Photos', friends: 'Friends', allFriends: 'See All Friends', nFriends: `${m.friends.length} friends`, write: `Write something to ${m.first}…`, post: 'Post', posts: 'Posts', like: 'Like', comment: 'Comment', share: 'Share', comments: (n: number) => `${n} Comments` };
    return `<div class="web fb fb21">
      <header class="f21-bar"><span class="f21-l"><a href="#" data-go="${esc(FB_URL)}"><img src="${LOGO.facebook2019}" width="40" height="40" alt="Facebook"></a><label class="f21-q">${svg(ICON.search, 16)}<input placeholder="${L.search}" aria-label="${L.search}"></label></span>
        <nav class="f21-tabs">${[ICON.home, ICON.watch, ICON.market, ICON.groups, ICON.gaming].map((d) => `<i>${svg(d, 28)}</i>`).join('')}</nav>
        <span class="f21-r"><span class="f21-me">${m.me(28)}${m.you}</span><i>${svg(ICON.menu, 20)}</i><a href="#" data-open="chat:me" class="f21-rb" aria-label="Messenger">${svg(ICON.msgr, 20)}</a><i>${svg(ICON.bell, 20)}</i><i>${svg(ICON.down, 20)}</i></span></header>
      <div class="f21-head"><div class="f21-cover"${m.posts[0] ? ` style="background-image:url('${esc(m.posts[0].card)}')"` : ''}></div>
        <img class="f21-pic" src="${esc(m.photo)}" alt="${esc(m.name)}" width="168" height="168"><h1>${esc(m.name)}</h1><p class="f21-bio">${esc(m.role)}</p>
        <nav class="f21-ptabs"><span><b>${L.tabs[0]}</b>${L.tabs.slice(1).map((t, i) => a(i === 1 ? `${t} <small>${m.friends.length}</small>` : t)).join('')}</span><span class="f21-pb"><button type="button" class="f21-blue">${L.add}</button><button type="button" class="f21-grey" data-open="chat:me">${svg(ICON.msgr, 16)} ${L.msg}</button></span></nav></div>
      <div class="f21-body">
        <aside class="f21-left">
          <section class="f21-card"><h3>${L.intro}</h3><p class="f21-c">${esc(m.tagline)}</p><p>💼 ${L.works} <b>${esc(m.role)}</b></p><p>🏠 ${L.lives} <b>${esc(m.location)}</b></p><p>✅ ${esc(m.available)}</p></section>
          <section class="f21-card"><h3>${L.photos} ${a(L.allPhotos)}</h3><div class="f21-grid">${m.posts.map((p) => `<a href="#" data-open="project:${esc(p.slug)}" title="${esc(p.name)}"><img src="${esc(p.card)}" alt="${esc(p.name)}" loading="lazy"></a>`).join('')}</div></section>
          <section class="f21-card"><h3>${L.friends} ${a(L.allFriends)}</h3><p class="f21-sub">${L.nFriends}</p><div class="f21-grid f21-fr">${m.friends.map((f) => `<a href="#" data-open="chat:${f.id}"><img src="${esc(f.pic)}" alt="" loading="lazy"><span>${esc(f.n)}</span></a>`).join('')}</div></section>
        </aside>
        <main class="f21-main">
          <div class="f21-card fb-compose f21-compose"><div class="f21-cr">${m.me(40)}<textarea rows="1" placeholder="${L.write}" aria-label="${L.write}"></textarea></div><div class="f21-cb"><span>🖼️ ${fr ? 'Photo/vidéo' : 'Photo/video'}</span><span>🙂 ${fr ? 'Humeur/activité' : 'Feeling/activity'}</span><button type="button" class="f21-blue" data-fbpost>${L.post}</button></div></div>
          <div class="f21-card f21-ph"><h3>${L.posts}</h3></div>
          <div class="fb-wall">${m.posts.map((p, i) => `<article class="f21-card f21-post"><header><img src="${esc(m.photo)}" alt="" width="40" height="40"><p>${go(`<b>${esc(m.name)}</b>`)}<small>${when[i % when.length]} · 🌐</small></p><i>···</i></header>
            <p class="f21-t">${esc(p.tagline)}</p>
            <button type="button" class="f21-link" data-open="project:${esc(p.slug)}"><img src="${esc(p.card)}" alt="" loading="lazy"><span><small>MOHAMEDMELEKCHTOUROU.COM</small><b>${esc(p.name)}</b><i>${esc(p.category)} · ${p.year}</i></span></button>
            <p class="f21-react"><span data-likes data-n="${48 - i * 7}"><i class="f21-em">👍</i><i class="f21-em">❤️</i> ${48 - i * 7}</span><span>${L.comments(7 - i)}</span></p>
            <nav class="f21-acts"><button type="button" data-fblike>${svg(ICON.like, 18)} ${L.like}</button><button type="button" data-open="chat:me">${svg(ICON.comment, 18)} ${L.comment}</button><button type="button" data-open="project:${esc(p.slug)}">${svg(ICON.share, 18)} ${L.share}</button></nav>
            <div class="f21-re" hidden></div></article>`).join('')}</div>
        </main>
      </div>
    </div>`;
  },
  mine: (c, m, text) => `<article class="f21-card f21-post mine"><header><span class="f21-av">${m.me(40)}</span><p><b>${m.you}</b> ▸ ${go(`<b>${esc(m.name)}</b>`)}<small>${c.fr ? 'À l’instant' : 'Just now'} · 🌐</small></p></header><p class="f21-t">${esc(text)}</p><div class="f21-re" hidden></div></article>`,
  answer: (c, m) => `<p class="f21-cm"><img src="${esc(m.photo)}" alt="" width="32" height="32"><span>${go(`<b>${esc(m.name)}</b>`)}${esc(thanks(c))} ${sendMsg(c, m)}</span></p>`,
  likes: (n, mine, fr) => `<i class="f21-em">👍</i><i class="f21-em">❤️</i> ${mine ? (fr ? `Vous et ${n} autres personnes` : `You and ${n} others`) : n}`,
};

// ------------------------------------------------------------------ the site
const DESIGNS: Record<number, Design> = { 2005: f2005, 2007: f2007, 2009: f2009, 2021: f2021 };

export const site: Site = {
  css,
  frenchFrom: 2008,
  render: (c) => {
    const m = model(c);
    return { title: c.year < 2006 ? `Thefacebook | ${m.name}` : `Facebook | ${m.name}`, html: byYear(DESIGNS, c.year).page(c, m) };
  },
  click: (t, c) => {
    const d = byYear(DESIGNS, c.year);
    const m = model(c);
    // « Poke »: he pokes back
    const poke = t.closest<HTMLElement>('[data-fbpoke]');
    if (poke) {
      if (poke.dataset.done) return true;
      poke.dataset.done = '1';
      poke.textContent = c.fr ? `Vous avez fait un poke à ${m.first}.` : `You have poked ${m.first}.`;
      setTimeout(() => {
        if (!poke.isConnected) return;
        const n = document.createElement('p');
        n.className = 'fb-poked';
        n.innerHTML = `${esc(c.fr ? `${m.first} vous a fait un poke !` : `${m.first} has poked you!`)} ${chat(c.fr ? 'Lui écrire' : `Send ${esc(m.first)} a Message`)}`;
        poke.parentElement?.after(n);
        chime();
      }, 1600);
      return true;
    }
    // thefacebook: « Write on the Wall » opens the box
    if (t.closest('[data-fbwrite]')) {
      const box = c.page.querySelector<HTMLElement>('.fb-compose');
      if (box) { box.hidden = false; box.querySelector('textarea')?.focus(); }
      return true;
    }
    // « Like » / « J'aime » (2009 on)
    const like = t.closest<HTMLElement>('[data-fblike]');
    if (like) {
      const post = like.closest('article');
      const n = post?.querySelector<HTMLElement>('[data-likes]');
      const on = like.classList.toggle('on');
      if (c.year < 2021) like.textContent = on ? (c.fr ? 'Je n’aime plus' : 'Unlike') : c.fr ? 'J’aime' : 'Like';
      if (n) n.innerHTML = d.likes(Number(n.dataset.n), on, c.fr);
      return true;
    }
    // a word on his wall: it shows at the top, and he answers
    if (t.closest('[data-fbpost]')) {
      const ta = c.page.querySelector<HTMLTextAreaElement>('.fb-compose textarea');
      const text = ta?.value.trim();
      if (!ta || !text) { ta?.focus(); return true; }
      ta.value = '';
      const wall = c.page.querySelector('.fb-wall');
      if (!wall) return true;
      const tmp = document.createElement('div');
      tmp.innerHTML = d.mine(c, m, text);
      const post = tmp.firstElementChild as HTMLElement;
      wall.prepend(post);
      setTimeout(() => {
        if (!post.isConnected) return;
        const slot = post.querySelector<HTMLElement>('[hidden]');
        if (slot) { slot.innerHTML = d.answer(c, m); slot.hidden = false; }
        else post.insertAdjacentHTML('beforebegin', d.answer(c, m));
        chime();
      }, 1600);
      return true;
    }
    return false;
  },
};
