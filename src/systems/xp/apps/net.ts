// Internet Explorer (a 2003-style home page listing the live projects; a project's site is browsed through its
// screenshots under the yellow information bar, which opens the real site) and MSN Messenger (contact list,
// conversation with Mohamed that goes out by e-mail or WhatsApp, and the Wizz). From 7 on, Facebook takes MSN's
// place (his profile in the browser, its chat opens the same conversations) and YouTube plays the trailers.
import { tone } from '../../../scripts/sound';
import { xsnd } from '../sounds';
import { iconImg } from '../icons';
import type { Ctx, XProject } from '../types';
import { esc } from '../util';
import { popup } from '../menu';
import { nowPlaying } from '../bus';
import type { WM, Win } from '../wm';
import { FB_URL, MSG_ICON, V, YT_URL } from '../win';

const HOME = 'http://www.mohamedmelekchtourou.com/';
const SKY = 'http://mmc-le-bogoss-du-code.skyblog.com/';
/** The browser's name in its title bar: Microsoft Internet Explorer (XP), Windows Internet Explorer (Vista, 7), Edge (11). */
const IE_NAME = V.eleven ? 'Microsoft Edge' : V.modern ? 'Windows Internet Explorer' : 'Microsoft Internet Explorer';
const host = (u: string) => { try { return new URL(u).host.replace(/^www\./, ''); } catch { return u; } };

export function openIe(wm: WM, ctx: Ctx, start = '') {
  const { D, S } = ctx;
  const fr = D.lang === 'fr';
  const T = fr
    ? { back: 'Précédente', stop: 'Arrêter', refresh: 'Actualiser', home: 'Démarrage', search: 'Rechercher', favs: 'Favoris', hist: 'Historique', links: 'Liens', address: 'Adresse', go: 'OK', done: 'Terminé', zone: 'Internet', info: 'Aperçu hors ligne de ce site, à travers ses captures. Cliquez ici pour ouvrir le vrai site dans un nouvel onglet…', welcome: 'Bienvenue sur MMC.net', sub: 'Le portail des projets en ligne de Mohamed Melek Chtourou', visit: 'Visiter le site', best: 'Meilleur affichage en 1024×768 avec Internet Explorer 6.', counter: 'Vous êtes le visiteur n°', online: 'Projets en ligne', errTitle: 'Impossible d’afficher la page', errText: 'La page que vous recherchez n’est pas disponible dans cet aperçu. Le site peut rencontrer des difficultés techniques, ou vous devez modifier les paramètres de votre navigateur.', errTry: 'Essayez la méthode suivante :', errOpen: 'Ouvrir cette adresse dans un vrai navigateur', errHome: 'Revenir à la page de démarrage', title: IE_NAME, news: 'Nouveautés', guestbook: `Signer le livre d’or (${V.fb ? 'Facebook' : 'MSN'})`, seeProject: 'Voir le projet dans le portfolio' }
    : { back: 'Back', stop: 'Stop', refresh: 'Refresh', home: 'Home', search: 'Search', favs: 'Favorites', hist: 'History', links: 'Links', address: 'Address', go: 'Go', done: 'Done', zone: 'Internet', info: 'Offline preview of this site, through its screenshots. Click here to open the real site in a new tab…', welcome: 'Welcome to MMC.net', sub: 'The portal of Mohamed Melek Chtourou’s live projects', visit: 'Visit the site', best: 'Best viewed at 1024×768 with Internet Explorer 6.', counter: 'You are visitor no.', online: 'Live projects', errTitle: 'The page cannot be displayed', errText: 'The page you are looking for is not available in this preview. The site might be experiencing technical difficulties, or you may need to adjust your browser settings.', errTry: 'Please try the following:', errOpen: 'Open this address in a real browser', errHome: 'Go back to the home page', title: IE_NAME, news: 'What’s new', guestbook: `Sign the guestbook (${V.fb ? 'Facebook' : 'MSN'})`, seeProject: 'See the project in the portfolio' };
  const live = D.projects.filter((p) => p.links.some((l) => l.kind === 'website'));
  const siteOf = (url: string) => live.find((p) => p.links.some((l) => l.kind === 'website' && host(l.url) === host(url)));
  const byStart = start ? (start.startsWith('http') ? start : ctx.bySlug(start)?.links.find((l) => l.kind === 'website')?.url ?? HOME) : HOME;

  const existing = wm.get('ie') as (Win & { go?: (u: string) => void }) | undefined;
  if (existing) { if (start) existing.go?.(byStart); wm.focus(existing); return existing; }

  let hist: string[] = [];
  let pos = -1;
  const win = wm.open({
    id: 'ie',
    title: T.title,
    icon: 'ie',
    width: 900,
    height: 620,
    minWidth: 360,
    cls: 'xw-ie',
    build: (body, w) => {
      body.innerHTML = `
        <div class="xw-menu xp-menubar xie-menu"><span>${esc(S.file)}</span><span>${esc(S.edit)}</span><span>${esc(S.view)}</span><button type="button" data-m="fav">${esc(S.favorites)}</button><button type="button" data-m="tools">${esc(S.tools)}</button><span>${esc(S.helpMenu)}</span><i class="xie-throb">${iconImg('ie', 16)}</i></div>
        <div class="xw-tools">
          <button type="button" class="xtb" data-nav="back">${iconImg('back', 24)}<span>${esc(T.back)}</span></button>
          <button type="button" class="xtb" data-nav="fwd" title="${fr ? 'Suivante' : 'Forward'}" aria-label="${fr ? 'Suivante' : 'Forward'}">${iconImg('fwd', 24)}</button>
          <button type="button" class="xtb" data-nav="stop">${iconImg('error', 18)}</button>
          <button type="button" class="xtb" data-nav="refresh">${iconImg('restart', 18)}</button>
          <button type="button" class="xtb" data-nav="home">${iconImg('desktopIcon', 20)}</button>
          <i class="xtb-sep"></i>
          <button type="button" class="xtb" data-nav="search">${iconImg('search', 20)}<span>${esc(T.search)}</span></button>
          <button type="button" class="xtb" data-nav="msn">${iconImg(MSG_ICON, 20)}</button>
        </div>
        <form class="xw-addr"><span>${esc(T.address)}</span><div class="xw-addr-f">${iconImg('ie', 16)}<input name="u" aria-label="${esc(T.address)}" spellcheck="false" autocomplete="off"></div><button type="submit" class="xw-go">${iconImg('fwd', 16)}<span>${esc(T.go)}</span></button><span class="xie-links">${esc(T.links)} »</span></form>
        <div class="xie-tbs"></div>
        <button type="button" class="xie-bar" hidden>${iconImg('ieError', 16)}<span>${esc(T.info)}</span></button>
        <div class="xw-doc xie-page"></div>
        <div class="xw-status"><span>${iconImg('ie', 16)} <b class="xie-st">${esc(T.done)}</b></span><span>${iconImg('globe', 16)} ${esc(T.zone)}</span></div>`;
      const page = body.querySelector('.xie-page') as HTMLElement;
      const bar = body.querySelector('.xie-bar') as HTMLButtonElement;
      const input = body.querySelector('input') as HTMLInputElement;
      const st = body.querySelector('.xie-st') as HTMLElement;
      let realUrl = '';

      const homePage = () => {
        const visitor = 146000 + Math.floor((Date.now() / 86400000) % 1000);
        return `<div class="ie-home">
          <header class="ie-h"><b>MMC<span>.net</span></b><p>${esc(T.sub)}</p></header>
          <div class="ie-cols">
            <nav class="ie-nav"><b>${esc(T.links)}</b>${live.map((p) => `<a href="#" data-go="${esc(p.links.find((l) => l.kind === 'website')!.url)}">${esc(p.name)}</a>`).join('')}<hr><a href="#" data-open="msn">${esc(T.guestbook)}</a></nav>
            <main class="ie-main"><h1>${esc(T.welcome)}</h1>
              <h2>${esc(T.online)} (${live.length})</h2>
              <div class="ie-grid">${live.map((p) => { const url = p.links.find((l) => l.kind === 'website')!.url; return `<article><img src="${p.card}" alt="" loading="lazy"><div><h3><img src="${p.icon}" width="16" height="16" alt=""> ${esc(p.name)}</h3><p>${esc(p.category)} · ${p.year}</p><a href="#" data-go="${esc(url)}">${esc(T.visit)} : ${esc(host(url))}</a></div></article>`; }).join('')}</div>
              <button type="button" class="ie-offer" data-offer>★ ${esc(fr ? 'NOUVEAU : installez GRATUITEMENT la Barre MMC ! Recherche, smileys, météo… Cliquez ici !' : 'NEW: get the MMC Toolbar for FREE! Search, smileys, weather… Click here!')} ★</button>
              <p class="ie-foot">${esc(T.best)}<br>${esc(T.counter)} <span class="ie-count">${String(visitor).padStart(7, '0')}</span></p>
            </main>
          </div></div>`;
      };
      const sitePage = (p: XProject, url: string) => {
        const shots = p.gallery.filter((g) => g.w > g.h);
        const list = (shots.length ? shots : p.gallery).slice(0, 8);
        const tall = !shots.length;
        const cap = `<p class="ie-cap"><img src="${p.icon}" width="16" height="16" alt=""><span><b>${esc(p.name)}</b> · ${esc(p.category)} · ${p.year}</span><a href="#" data-open="project:${p.slug}">${esc(T.seeProject)} ›</a></p>`;
        return `${cap}<div class="ie-site${tall ? ' tall' : ''}">${list.map((g) => `<img src="${g.src}" srcset="${g.srcset}" sizes="(max-width: 700px) 100vw, 860px" width="${g.w}" height="${g.h}" alt="${esc(p.name)}" loading="lazy" decoding="async">`).join('')}<p class="ie-src">${esc(p.name)} · ${esc(host(url))}</p></div>`;
      };
      // the 2005 skyblog: glitter title, « kiffs », « lâchez vos com's »
      const skyPage = () => {
        const posts = D.projects.filter((p) => !p.parent && !p.archived).slice(0, 5);
        const sms = fr
          ? ['jss tro fier de sa !!! ♥♥♥', 'regarder sa c tro bien', 'mon nouvo projet ki dechire', 'koi de 9 ? sa c mon dernier délir', 'trop de taf mé sa vo le cou']
          : ['so proud of dis !!! ♥♥♥', 'check dis out its sooo good', 'my new project is da bomb', 'wassup ? dis is my latest thing', 'tons of work but so worth it'];
        return `<div class="sky">
          <header class="sky-h"><b class="sky-glitter">${fr ? '~*~ MMC lE BoGoSs dU CoDe ~*~' : '~*~ MMC tHe KiNg Of CoDe ~*~'}</b><p>${fr ? 'bienvenu sur mon skyblog !!! lachez vos com’s ;)' : 'welcome 2 my skyblog !!! leave ur comments ;)'}</p></header>
          <div class="sky-cols"><aside class="sky-side"><p class="sky-box"><b>${fr ? 'Mon profil' : 'My profile'}</b><br>${esc(D.person.name.split(' ')[0])}<br>${esc(D.person.location)}<br>${fr ? 'Kiffe : Flutter, Node.js, le chat OIIA' : 'Luv: Flutter, Node.js, the OIIA cat'}</p><p class="sky-box"><b>${fr ? 'Ma zik' : 'My music'}</b><br>♫ The Meowing Drop<br><small>(${fr ? 'pas de lecture auto, promis' : 'no autoplay, promise'})</small></p><p class="sky-box"><b>${fr ? 'Visites' : 'Visits'}</b><br><span class="ie-count">0146000</span></p></aside>
          <main class="sky-main">${posts.map((p, i) => `<article class="sky-post"><h3>${fr ? 'Article' : 'Post'} ${26 - i} : ${esc(p.name)} ♥</h3><img src="${p.card}" alt="" loading="lazy"><p>${esc(sms[i % sms.length])}<br><i>${esc(p.tagline)}</i></p><p class="sky-meta">${fr ? 'Posté le' : 'Posted on'} 14/03/2005 ${fr ? 'à' : 'at'} 22:4${i} · <span class="sky-kiff">♥ ${146 - i * 17} kiffs</span> · <a href="#" data-open="msn">${fr ? 'Ajouter un commentaire' : 'Add a comment'}</a></p></article>`).join('')}
          <button type="button" class="sky-com" data-open="msn">${fr ? '>>> LÂCHEZ VOS COM’S !!! <<<' : '>>> LEAVE UR COMMENTS !!! <<<'}</button></main></div></div>`;
      };
      // ---------- Facebook (7: the 2010 profile, blue bar and photo strip; 11: the 2021 one, cover and cards) ----------
      const fbPage = () => {
        const P = D.person;
        const posts = D.projects.filter((p) => !p.parent && !p.archived).slice(0, 6);
        const friends = [['oiia', 'Le chat OIIA', 'oiia-swing'], ['landy', 'Landy', 'the-landlord']].map(([id, n, slug]) => ({ id, n, p: ctx.bySlug(slug) })).filter((f) => f.p);
        const when = fr
          ? ['Il y a 2 heures', 'Hier, à 21:14', 'Mardi, à 18:02', '12 novembre, à 10:47', '3 novembre, à 22:31', '28 octobre, à 16:05']
          : ['2 hours ago', 'Yesterday at 9:14pm', 'Tuesday at 6:02pm', 'November 12 at 10:47am', 'November 3 at 10:31pm', 'October 28 at 4:05pm'];
        const likes = (i: number) => (fr ? `${48 - i * 7} personnes aiment ça.` : `${48 - i * 7} people like this.`);
        return `<div class="fb ${V.eleven ? 'fb21' : 'fb10'}">
          <header class="fb-top"><span class="fb-in"><b class="fb-logo">${V.eleven ? iconImg('facebook', 40) : 'facebook'}</b><input class="fb-q" placeholder="${fr ? 'Rechercher' : 'Search'}" readonly aria-label="${fr ? 'Rechercher' : 'Search'}"><nav><a href="#" data-go="${FB_URL}">${fr ? 'Accueil' : 'Home'}</a><a href="#" data-go="${FB_URL}">${fr ? 'Profil' : 'Profile'}</a><a href="#" data-open="chat:me">${fr ? 'Messages' : 'Messages'}</a></nav></span></header>
          <div class="fb-cover"${posts[0] ? ` style="background-image:url(${posts[0].card})"` : ''}></div>
          <div class="fb-body">
            <aside class="fb-left">
              <img class="fb-pic" src="${P.photo}" alt="${esc(P.name)}" width="180" height="180">
              <h1 class="fb-name">${esc(P.name)}</h1>
              <ul class="fb-menu"><li class="on">${fr ? 'Mur' : 'Wall'}</li><li>${fr ? 'Infos' : 'Info'}</li><li>${fr ? 'Photos' : 'Photos'} (${posts.length})</li><li>${fr ? 'Amis' : 'Friends'} (${friends.length})</li></ul>
              <button type="button" class="fb-btn" data-open="chat:me">${fr ? 'Envoyer un message' : 'Send a message'}</button>
              <div class="fb-box fb-intro"><h4>${fr ? 'Infos' : 'Intro'}</h4><p>💼 ${esc(P.role)}</p><p>📍 ${fr ? 'Habite à' : 'Lives in'} ${esc(P.location)}</p><p>✅ ${esc(P.available)}</p></div>
              <div class="fb-box"><h4>${fr ? 'Amis' : 'Friends'} (${friends.length})</h4><div class="fb-friends">${friends.map((f) => `<button type="button" data-open="chat:${f.id}"><img src="${f.p!.iconLarge}" alt="" width="64" height="64"><span>${esc(f.n)}</span></button>`).join('')}</div></div>
            </aside>
            <main class="fb-main">
              <h1 class="fb-name">${esc(P.name)}</h1>
              <p class="fb-info">${esc(P.role)} · ${fr ? 'Habite à' : 'Lives in'} ${esc(P.location)}</p>
              <div class="fb-strip">${posts.slice(0, 5).map((p) => `<button type="button" data-open="project:${p.slug}" title="${esc(p.name)}"><img src="${p.card}" alt="${esc(p.name)}" loading="lazy"></button>`).join('')}</div>
              <div class="fb-compose"><textarea rows="2" placeholder="${fr ? `Écrivez quelque chose à ${esc(P.name.split(' ')[0])}…` : `Write something to ${esc(P.name.split(' ')[0])}…`}" aria-label="${fr ? 'Publier sur le mur' : 'Post on the wall'}"></textarea><button type="button" class="fb-btn" data-fbpost>${fr ? 'Partager' : 'Share'}</button></div>
              <div class="fb-wall">${posts.map((p, i) => `<article class="fb-post"><img class="fb-av" src="${P.photo}" alt="" width="50" height="50"><div class="fb-pb"><p><b>${esc(P.name)}</b> ${fr ? 'a publié un projet.' : 'shared a project.'}<small>${esc(when[i % when.length])}</small></p>
                <button type="button" class="fb-card" data-open="project:${p.slug}"><img src="${p.card}" alt="" loading="lazy"><span><b>${esc(p.name)}</b><small>${esc(p.category)} · ${p.year}</small><i>${esc(p.tagline)}</i></span></button>
                <p class="fb-acts"><button type="button" data-fblike>${fr ? 'J’aime' : 'Like'}</button> · <button type="button" data-open="chat:me">${fr ? 'Commenter' : 'Comment'}</button> · <button type="button" data-open="project:${p.slug}">${fr ? 'Voir le projet' : 'See the project'}</button></p>
                <p class="fb-likes" data-n="${48 - i * 7}">👍 ${likes(i)}</p></div></article>`).join('')}</div>
            </main>
          </div>
          <button type="button" class="fb-chatbar" data-open="chat:me"><i></i>${fr ? 'Discussion instantanée' : 'Chat'} (${friends.length + 1})</button>
        </div>`;
      };
      // ---------- YouTube: the trailers and the project videos, his channel (7: 2010, 11: 2021) ----------
      const ytItems = D.projects.flatMap((p) => p.videos.filter((v) => v.orientation === 'landscape').map((v) => ({ p, v, trailer: v.src.includes('/media/trailer/') })))
        .sort((a, b) => Number(b.trailer) - Number(a.trailer));
      const ytSrc = (i: number) => { const it = ytItems[i]; return it.trailer && innerWidth < 900 ? it.v.src.replace(/trailer\.mp4$/, 'trailer-sd.mp4') : it.v.src; };
      const ytTitle = (i: number) => { const it = ytItems[i]; return it.trailer ? `${it.p.name} - ${fr ? 'Bande-annonce officielle' : 'Official Trailer'} (HD)` : `${it.p.name} - ${it.v.title}`; };
      const ytViews = (i: number) => `${(146012 - i * 9731).toLocaleString(D.lang)} ${fr ? 'vues' : 'views'}`;
      const ytPage = () => {
        if (!ytItems.length) return errorPage(YT_URL);
        const user = 'mohamedmelekchtourou';
        return `<div class="yt ${V.eleven ? 'yt21' : 'yt10'}">
          <header class="yt-top"><b class="yt-logo">${V.eleven ? `${iconImg('youtube', 28)}<span>YouTube</span>` : 'You<span>Tube</span>'}</b><span class="yt-s"><input readonly value="${esc(D.person.name)}" aria-label="${fr ? 'Rechercher' : 'Search'}"><button type="button" tabindex="-1">${fr ? 'Rechercher' : 'Search'}</button></span><nav>${fr ? 'Créer un compte' : 'Create Account'} · ${fr ? 'Connexion' : 'Sign In'}</nav></header>
          <div class="yt-body">
            <main class="yt-main">
              <h1 data-yt-title>${esc(ytTitle(0))}</h1>
              <div class="yt-player"><video controls preload="none" playsinline poster="${ytItems[0].v.poster}" src="${ytSrc(0)}" data-yt-video></video></div>
              <div class="yt-meta"><img src="${D.person.photo}" alt="" width="40" height="40"><span><b>${user}</b><small>${ytItems.length} ${fr ? 'vidéos' : 'videos'}</small></span><button type="button" class="yt-sub" data-open="chat:me">${fr ? 'S’abonner' : 'Subscribe'}</button><span class="yt-views" data-yt-views>${ytViews(0)}</span></div>
              <p class="yt-desc"><span data-yt-desc>${esc(ytItems[0].p.tagline)}</span> <a href="#" data-open="project:${ytItems[0].p.slug}" data-yt-proj>${fr ? 'Voir le projet' : 'See the project'} ›</a></p>
              <p class="yt-rate"><span class="yt-stars">★★★★★</span> ${fr ? '1 204 notes' : '1,204 ratings'}</p>
            </main>
            <aside class="yt-side"><h3>${fr ? `Plus de vidéos de ${user}` : `More from ${user}`}</h3>${ytItems.map((it, i) => `<button type="button" class="yt-it${i ? '' : ' on'}" data-yt="${i}"><img src="${it.v.poster}" alt="" loading="lazy"><span><b>${esc(ytTitle(i))}</b><small>${user}<br>${ytViews(i)}</small></span></button>`).join('')}</aside>
          </div>
        </div>`;
      };
      const errorPage = (url: string) => `<div class="ie-err"><h1>${iconImg('info', 32)} ${esc(T.errTitle)}</h1><p>${esc(T.errText)}</p><hr><p>${esc(T.errTry)}</p><ul><li><a href="#" data-real="${esc(url)}">${esc(T.errOpen)}</a> : ${esc(url)}</li><li><a href="#" data-go="${HOME}">${esc(T.errHome)}</a></li></ul><p class="ie-small">${esc(fr ? 'Impossible de trouver le serveur ou erreur DNS' : 'Cannot find server or DNS Error')}<br>Internet Explorer</p></div>`;

      const show = (url: string) => {
        realUrl = '';
        st.textContent = fr ? 'Ouverture de la page…' : 'Opening page…';
        page.classList.add('loading');
        let html: string;
        let title: string;
        if (host(url) === host(HOME) || url === 'about:home') { html = homePage(); title = 'MMC.net'; }
        else if (host(url) === host(SKY)) { html = skyPage(); title = fr ? 'Skyblog de MMC' : 'MMC’s skyblog'; }
        else if (host(url) === host(FB_URL)) { html = fbPage(); title = `Facebook | ${D.person.name}`; }
        else if (host(url) === host(YT_URL)) { html = ytPage(); title = `YouTube - ${D.person.name}`; }
        else {
          const p = siteOf(url);
          if (p) { html = sitePage(p, url); title = p.name; realUrl = url; }
          else { html = errorPage(url); title = T.errTitle; }
        }
        input.value = url;
        activex = false;
        bar.hidden = !realUrl;
        (bar.querySelector('span') as HTMLElement).textContent = T.info;
        setTimeout(() => {
          page.innerHTML = html;
          page.scrollTop = 0;
          page.classList.remove('loading');
          st.textContent = T.done;
          w.setTitle(`${title} - ${T.title}`);
        }, 350);
        (body.querySelector('[data-nav="back"]') as HTMLButtonElement).disabled = pos <= 0;
        (body.querySelector('[data-nav="fwd"]') as HTMLButtonElement).disabled = pos >= hist.length - 1;
      };
      const go = (url: string) => {
        hist = hist.slice(0, pos + 1).concat(url);
        pos = hist.length - 1;
        show(url);
      };
      (w as Win & { go?: (u: string) => void }).go = go;
      body.querySelector('form')!.addEventListener('submit', (e) => {
        e.preventDefault();
        let u = input.value.trim();
        if (!u) return;
        if (!/^[a-z]+:/i.test(u)) u = `http://${u}`;
        go(u);
      });
      bar.addEventListener('click', () => { if (realUrl) window.open(realUrl, '_blank', 'noopener'); });
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        if (t.closest('[data-offer]')) { offerBar(); return; }
        // YouTube: another video in the player
        const yt = t.closest<HTMLElement>('[data-yt]');
        if (yt) {
          const i = Number(yt.dataset.yt);
          const v = page.querySelector<HTMLVideoElement>('[data-yt-video]');
          if (!v || !ytItems[i]) return;
          v.pause();
          v.poster = ytItems[i].v.poster;
          v.src = ytSrc(i);
          v.play().catch(() => {});
          (page.querySelector('[data-yt-title]') as HTMLElement).textContent = ytTitle(i);
          (page.querySelector('[data-yt-views]') as HTMLElement).textContent = ytViews(i);
          (page.querySelector('[data-yt-desc]') as HTMLElement).textContent = ytItems[i].p.tagline;
          (page.querySelector('[data-yt-proj]') as HTMLElement).dataset.open = `project:${ytItems[i].p.slug}`;
          page.querySelectorAll('[data-yt]').forEach((b) => b.classList.toggle('on', b === yt));
          page.querySelector('.yt-main')?.scrollIntoView({ block: 'start' });
          return;
        }
        // Facebook: « J'aime », and a word on his wall (he likes it and answers)
        const like = t.closest<HTMLElement>('[data-fblike]');
        if (like) {
          const n = like.closest('.fb-pb')?.querySelector<HTMLElement>('.fb-likes');
          const on = like.classList.toggle('on');
          like.textContent = on ? (fr ? 'Je n’aime plus' : 'Unlike') : (fr ? 'J’aime' : 'Like');
          if (n) n.textContent = `👍 ${on ? (fr ? `Vous et ${n.dataset.n} autres personnes aiment ça.` : `You and ${n.dataset.n} others like this.`) : fr ? `${n.dataset.n} personnes aiment ça.` : `${n.dataset.n} people like this.`}`;
          return;
        }
        if (t.closest('[data-fbpost]')) {
          const ta = page.querySelector<HTMLTextAreaElement>('.fb-compose textarea');
          const text = ta?.value.trim();
          if (!ta || !text) { ta?.focus(); return; }
          ta.value = '';
          const post = document.createElement('article');
          post.className = 'fb-post mine';
          post.innerHTML = `<img class="fb-av" src="" alt="" width="50" height="50"><div class="fb-pb"><p><b></b> ▸ <b>${esc(D.person.name)}</b><small>${fr ? 'À l’instant' : 'Just now'}</small></p><p class="fb-txt"></p><p class="fb-likes" hidden></p></div>`;
          const prof = D.profiles.find((x) => x.id === ctx.profile) ?? D.profiles[0];
          (post.querySelector('.fb-av') as HTMLElement).replaceWith(Object.assign(document.createElement('span'), { className: 'fb-av', innerHTML: iconImg(prof.pic ?? prof.id, 50) }));
          (post.querySelector('.fb-pb b') as HTMLElement).textContent = fr ? 'Vous' : 'You';
          (post.querySelector('.fb-txt') as HTMLElement).textContent = text;
          page.querySelector('.fb-wall')?.prepend(post);
          setTimeout(() => {
            if (!post.isConnected) return;
            const l = post.querySelector('.fb-likes') as HTMLElement;
            l.hidden = false;
            l.innerHTML = `👍 ${esc(fr ? `${D.person.name.split(' ')[0]} aime ça.` : `${D.person.name.split(' ')[0]} likes this.`)}<span class="fb-re"><img src="${D.person.photo}" alt="" width="32" height="32"><span><b>${esc(D.person.name)}</b> ${esc(fr ? 'Merci ! 😊 Pour un projet, écris-moi en privé :' : 'Thanks! 😊 For a project, message me:')} <a href="#" data-open="chat:me">${fr ? 'Envoyer un message' : 'Send a message'}</a></span></span>`;
            msgSound();
          }, 1600);
          return;
        }
        const a = t.closest<HTMLElement>('[data-go]');
        if (a) { e.preventDefault(); go(a.dataset.go!); return; }
        const real = t.closest<HTMLElement>('[data-real]');
        if (real) { e.preventDefault(); window.open(real.dataset.real!, '_blank', 'noopener'); return; }
        const op = t.closest<HTMLElement>('[data-open]');
        if (op) { e.preventDefault(); ctx.open(op.dataset.open!); return; }
        const nav = t.closest<HTMLButtonElement>('[data-nav]');
        if (!nav || nav.disabled) return;
        const n = nav.dataset.nav;
        if (n === 'back' && pos > 0) show(hist[--pos]);
        else if (n === 'fwd' && pos < hist.length - 1) show(hist[++pos]);
        else if (n === 'refresh' || n === 'stop') show(hist[pos]);
        else if (n === 'home') go(HOME);
        else if (n === 'search') ctx.open('search');
        else if (n === 'msn') ctx.open('msn');
      });
      // ---------- the toolbars that pile up, one « free » offer at a time ----------
      const BARS = fr ? ['Barre MMC', 'Barre Smileys Gratuits', 'Barre Météo Plus', 'Barre Recherche Super', 'Barre Coupons Malins'] : ['MMC Toolbar', 'Free Smileys Bar', 'Weather Plus Bar', 'Super Search Bar', 'Smart Coupons Bar'];
      const tbs = body.querySelector('.xie-tbs') as HTMLElement;
      let nBars = 0;
      try { nBars = Number(localStorage.getItem('mmc-xp-ie-bars')) || 0; } catch {}
      const paintBars = () => {
        tbs.innerHTML = BARS.slice(0, nBars).map((b, i) => `<div class="xie-tb t${i}"><b>${esc(b)}</b><input class="xinput" placeholder="${esc(fr ? 'Rechercher…' : 'Search…')}" readonly><span>${['🔍 Web', '😃 Smileys', '☀️ 23°C', '⭐ Top', '💸 -50 %'][i]}</span><span>${['📧', '🎵', '🌧️', '📰', '🛒'][i]}</span></div>`).join('');
        try { localStorage.setItem('mmc-xp-ie-bars', String(nBars)); } catch {}
      };
      paintBars();
      let activex = false;
      const offerBar = () => {
        activex = true;
        bar.hidden = false;
        (bar.querySelector('span') as HTMLElement).textContent = fr ? 'Pour protéger votre sécurité, Internet Explorer a empêché ce site d’installer un contrôle ActiveX sur cet ordinateur. Cliquez ici pour plus d’options…' : 'To help protect your security, Internet Explorer stopped this site from installing an ActiveX control on your computer. Click here for options…';
        xsnd.ding();
      };
      bar.addEventListener('click', async () => {
        if (!activex) return;
        activex = false;
        bar.hidden = true;
        if (nBars >= BARS.length) return;
        const { msgbox } = await import('../dialogs');
        const r = await msgbox(wm, S, { title: fr ? 'Internet Explorer - Avertissement de sécurité' : 'Internet Explorer - Security Warning', text: fr ? `Voulez-vous installer et exécuter « ${BARS[nBars]} » ?\nÉditeur : MMC Toolbars Inc.` : `Do you want to install and run “${BARS[nBars]}”?\nPublisher: MMC Toolbars Inc.`, icon: 'warn', buttons: [fr ? 'Installer' : 'Install', fr ? 'Ne pas installer' : 'Don’t Install'] });
        if (r === 0) { nBars++; paintBars(); xsnd.usbIn(); }
      });

      // ---------- « Vous êtes le 1 000 000e visiteur ! » ----------
      let popped = false;
      try { popped = sessionStorage.getItem('mmc-xp-ie-pop') === '1'; } catch {}
      const popupT = window.setTimeout(() => {
        if (popped || !w.el.isConnected || !input.value.includes('mohamedmelekchtourou')) return;
        try { sessionStorage.setItem('mmc-xp-ie-pop', '1'); } catch {}
        wm.open({
          id: 'ie-popup',
          title: fr ? `FÉLICITATIONS !!! - ${IE_NAME}` : `CONGRATULATIONS!!! - ${IE_NAME}`,
          icon: 'ie',
          width: 380,
          height: 270,
          resizable: false,
          cls: 'xw-iepop',
          build: (pb, pw) => {
            pb.innerHTML = `<div class="iepop"><p class="iepop-b">${fr ? 'FÉLICITATIONS !!!' : 'CONGRATULATIONS!!!'}</p><p>${fr ? 'Vous êtes le <b>1 000 000e</b> visiteur !' : 'You are the <b>1,000,000th</b> visitor!'}</p><button type="button" class="iepop-go">${fr ? '>>> CLIQUEZ ICI pour réclamer votre prix <<<' : '>>> CLICK HERE to claim your prize <<<'}</button><p class="iepop-s">${fr ? 'Offre valable aujourd’hui seulement' : 'Offer valid today only'}</p></div>`;
            pb.querySelector('.iepop-go')!.addEventListener('click', async () => {
              pw.close();
              const { msgbox } = await import('../dialogs');
              const r = await msgbox(wm, S, { title: fr ? 'Votre prix' : 'Your prize', text: fr ? 'Vous avez gagné… un développeur Flutter & Node.js disponible ! Voulez-vous voir son CV ?' : 'You won… an available Flutter & Node.js developer! Do you want to see his résumé?', icon: 'info', buttons: [S.yes, S.no] });
              if (r === 0) ctx.open('cv');
            });
          },
        });
        xsnd.ding();
      }, 12000);
      w.opts.onClose = () => clearTimeout(popupT);

      // ---------- Favorites and Tools menus ----------
      body.querySelector('.xie-menu')!.addEventListener('click', (e) => {
        const b = (e.target as HTMLElement).closest<HTMLElement>('[data-m]');
        if (!b) return;
        const r = b.getBoundingClientRect();
        if (b.dataset.m === 'fav') popup([
          { label: 'MMC.net', icon: 'ie', action: () => go(HOME) },
          ...live.map((p) => ({ label: p.name, icon: 'ie', action: () => go(p.links.find((l) => l.kind === 'website')!.url) })),
          { sep: true },
          { label: fr ? 'Le skyblog de MMC (2005)' : 'MMC’s skyblog (2005)', icon: 'ie', action: () => go(SKY) },
          ...(V.fb ? [{ label: 'Facebook', icon: 'facebook', action: () => go(FB_URL) }, { label: 'YouTube', icon: 'youtube', action: () => go(YT_URL) }] : []),
        ], r.left, r.bottom, ctx.root);
        else popup([
          { label: fr ? 'Gérer les modules complémentaires…' : 'Manage Add-ons…', disabled: !nBars, action: () => { nBars = 0; paintBars(); } },
          { label: fr ? 'Options Internet…' : 'Internet Options…', disabled: true },
        ], r.left, r.bottom, ctx.root);
      });

      go(byStart);
    },
  });
  return win;
}

// ------------------------------------------------------------------ MSN Messenger
const wizzSound = () => [0, 0.09, 0.18, 0.27].forEach((d, i) => tone(i % 2 ? 330 : 262, 0.08, { vol: 0.09, type: 'square', delay: d }));
const msgSound = () => { tone(988, 0.12, { vol: 0.06, type: 'triangle' }); tone(1319, 0.2, { vol: 0.05, type: 'triangle', delay: 0.1 }); };

function shake(el: HTMLElement) {
  el.classList.remove('wizz');
  void el.offsetWidth;
  el.classList.add('wizz');
  setTimeout(() => el.classList.remove('wizz'), 700);
}



const WINKS = ['kiss', 'heart', 'cake', 'balloons', 'thunder'] as const;
type Wink = (typeof WINKS)[number];
function playWink(host: HTMLElement, w: Wink) {
  const el = document.createElement('div');
  el.className = `msn-wink w-${w}`;
  const glyph: Record<Wink, string> = { kiss: '💋', heart: '❤️', cake: '🎂', balloons: '🎈', thunder: '⚡' };
  const n = w === 'heart' || w === 'balloons' ? 14 : w === 'kiss' ? 9 : 1;
  el.innerHTML = Array.from({ length: n }, (_, i) => `<i style="--i:${i};--x:${Math.round(Math.random() * 90)}%;--d:${(Math.random() * 0.8).toFixed(2)}s">${glyph[w]}</i>`).join('');
  host.appendChild(el);
  if (w === 'thunder') host.classList.add('flash');
  setTimeout(() => { el.remove(); host.classList.remove('flash'); }, 3200);
}

export function openMsn(wm: WM, ctx: Ctx, direct?: 'me' | 'oiia' | 'landy') {
  const { D } = ctx;
  const fr = D.lang === 'fr';
  const prof = D.profiles.find((p) => p.id === ctx.profile) ?? D.profiles[0];
  const T = fr
    ? { online: 'En ligne', away: 'Absent', busy: 'Occupé', offline: 'Hors ligne', mood: '<Tapez un message perso>', me: 'Disponible pour des missions Flutter & Node.js', cat: 'Occupé à se balancer d’immeuble en immeuble', landy: 'L’assistant IA de The Landlord', add: 'Ajouter un contact', chat: 'Conversation', to: 'Pour :', send: 'Envoyer', wa: 'WhatsApp', says: (n: string) => `${n} dit :`, you: 'Vous', typing: (n: string) => `${n} est en train d’écrire un message…`, hello: `Salut ! 👋 Merci de passer sur mon portfolio. Tu cherches un développeur Flutter / Node.js ? Écris-moi ici : ton message part par e-mail (ou WhatsApp).`, sent: 'Ton message est prêt dans ta messagerie : il ne reste qu’à cliquer sur Envoyer. À très vite !', wizzOut: 'Vous avez envoyé un Wizz !', wizzIn: (n: string) => `${n} vous a envoyé un Wizz !`, last: 'Dernier message reçu', subject: `Message depuis ${V.fb ? 'Facebook' : 'MSN'} (portfolio)`, wizz: 'Wizz', emo: 'Émoticônes', winks: 'Clins d’œil', wink: (w: string) => `Vous avez envoyé un clin d’œil : ${w}`, winkNames: { kiss: 'Bisou', heart: 'Cœur qui bat', cake: 'Gâteau', balloons: 'Ballons', thunder: 'Éclair' } as Record<Wink, string>, listen: 'Écoute :', nickHint: 'Cliquez pour changer votre pseudo', connected: (n: string) => `${n} vient de se connecter.`, want: 'Je souhaite…', wantChat: 'Envoyer un message instantané', wantMail: 'Envoyer un e-mail', wantLinkedin: 'Ajouter Mohamed sur LinkedIn', invite: (n: string, g: string) => `${n} vous invite à démarrer « ${g} ».`, accept: 'Accepter', decline: 'Refuser', accepted: (g: string) => `Vous avez accepté l’invitation. Démarrage de « ${g} »…`, declined: 'Vous avez refusé l’invitation.' }
    : { online: 'Online', away: 'Away', busy: 'Busy', offline: 'Offline', mood: '<Type a personal message>', me: 'Available for Flutter & Node.js missions', cat: 'Busy swinging from building to building', landy: 'The Landlord’s AI assistant', add: 'Add a Contact', chat: 'Conversation', to: 'To:', send: 'Send', wa: 'WhatsApp', says: (n: string) => `${n} says:`, you: 'You', typing: (n: string) => `${n} is typing a message…`, hello: `Hi! 👋 Thanks for dropping by my portfolio. Looking for a Flutter / Node.js developer? Write to me here: your message goes out by e-mail (or WhatsApp).`, sent: 'Your message is ready in your mail app: just hit Send. Talk soon!', wizzOut: 'You have just sent a nudge!', wizzIn: (n: string) => `${n} has just sent you a nudge!`, last: 'Last message received', subject: `Message from ${V.fb ? 'Facebook' : 'MSN'} (portfolio)`, wizz: 'Nudge', emo: 'Emoticons', winks: 'Winks', wink: (w: string) => `You sent a wink: ${w}`, winkNames: { kiss: 'Kiss', heart: 'Beating Heart', cake: 'Cake', balloons: 'Balloons', thunder: 'Thunder' } as Record<Wink, string>, listen: 'Listening to:', nickHint: 'Click to change your display name', connected: (n: string) => `${n} has just signed in.`, want: 'I want to…', wantChat: 'Send an instant message', wantMail: 'Send an e-mail', wantLinkedin: 'Add Mohamed on LinkedIn', invite: (n: string, g: string) => `${n} is inviting you to start “${g}”.`, accept: 'Accept', decline: 'Decline', accepted: (g: string) => `You have accepted the invitation. Starting “${g}”…`, declined: 'You have declined the invitation.' };
  const name = D.person.name;
  const avatar = (id: string) => iconImg(id, 48);
  let nick = '';
  try { nick = localStorage.getItem('mmc-xp-msn-nick') || ''; } catch {}
  if (!nick) nick = `~*~ ${prof.label} ~*~`;

  const openChat = () => {
    let wizzedBack = false;
    return wm.open({
      id: 'msn-chat',
      title: V.fb ? `Facebook - ${name}` : `${name} - ${T.chat}`,
      icon: MSG_ICON,
      width: 560,
      height: 500,
      minWidth: 340,
      cls: V.fb ? 'xw-msnc fbc' : 'xw-msnc',
      build: (body, w) => {
        body.innerHTML = `
          <div class="msnc">
            <div class="msnc-to">${esc(T.to)} <b>${esc(name)}</b> &lt;${esc(D.person.email)}&gt;</div>
            <div class="msnc-main">
              <div class="msnc-log" aria-live="polite"></div>
              <div class="msnc-side"><img src="${D.person.photo}" width="96" height="96" alt="${esc(name)}"><span class="msnc-me">${avatar(prof.pic ?? prof.id)}</span></div>
            </div>
            <div class="msnc-tools"><button type="button" data-a="emo" title="${esc(T.emo)}">😊</button><button type="button" data-a="emo2">😎</button><button type="button" data-a="emo3">👍</button><button type="button" data-a="winks" class="msnc-winks">${esc(T.winks)} ▾</button><button type="button" class="msnc-wizz" data-a="wizz">${iconImg('msn', 16)} ${esc(T.wizz)}</button></div>
            <div class="msnc-input"><textarea rows="3" aria-label="${esc(T.chat)}"></textarea><div class="msnc-send"><button type="button" class="xbtn" data-a="send">${esc(T.send)}</button><button type="button" class="xbtn" data-a="wa">${esc(T.wa)}</button></div></div>
            <div class="msnc-status"></div>
          </div>`;
        const log = body.querySelector('.msnc-log') as HTMLElement;
        const ta = body.querySelector('textarea') as HTMLTextAreaElement;
        const status = body.querySelector('.msnc-status') as HTMLElement;
        const line = (who: string, text: string, cls = '') => {
          const p = document.createElement('div');
          p.className = `msnc-m ${cls}`;
          p.innerHTML = `${who ? `<b></b>` : ''}<p></p>`;
          if (who) (p.querySelector('b') as HTMLElement).textContent = who;
          (p.querySelector('p') as HTMLElement).textContent = text;
          log.appendChild(p);
          log.scrollTop = log.scrollHeight;
        };
        const fromHim = (text: string, delay = 900) => {
          status.textContent = T.typing(name.split(' ')[0]);
          setTimeout(() => {
            line(T.says(name), text, 'him');
            msgSound();
            status.textContent = `${T.last} : ${new Date().toLocaleTimeString(D.lang, { hour: '2-digit', minute: '2-digit' })}`;
          }, delay);
        };
        const wizz = (out: boolean) => {
          wizzSound();
          shake(w.el);
          line('', out ? T.wizzOut : T.wizzIn(name.split(' ')[0]), 'sys');
        };
        fromHim(T.hello, 1100);
        body.addEventListener('click', (e) => {
          const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-a]');
          const a = btn?.dataset.a;
          if (!a) return;
          if (a.startsWith('emo')) { ta.value += btn!.textContent!.trim().slice(0, 2); ta.focus(); return; }
          if (a === 'winks') {
            const r = btn!.getBoundingClientRect();
            popup(WINKS.map((k) => ({ label: T.winkNames[k], action: () => { playWink(body.querySelector('.msnc-main') as HTMLElement, k); line('', T.wink(T.winkNames[k]), 'sys'); msgSound(); } })), r.left, r.bottom, ctx.root);
            return;
          }
          if (a === 'wizz') {
            wizz(true);
            if (!wizzedBack) { wizzedBack = true; setTimeout(() => wizz(false), 1800); }
            return;
          }
          const text = ta.value.trim();
          if (!text) { ta.focus(); return; }
          line(T.says(nick), text, 'me');
          ta.value = '';
          if (a === 'send') location.href = `mailto:${D.person.email}?subject=${encodeURIComponent(T.subject)}&body=${encodeURIComponent(text)}`;
          else window.open(`${D.person.whatsapp}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
          fromHim(T.sent, 1200);
        });
        ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); (body.querySelector('[data-a="send"]') as HTMLElement).click(); } });
        setTimeout(() => ta.focus(), 80);
      },
    });
  };


  // ---------- the OIIA cat and Landy: a short chat that ends on an invitation to start their game ----------
  const users = ctx.bySlug('the-landlord')?.metric?.value ?? '146 000+';
  const BOTS: Record<string, { name: string; slug: string; hello: string[]; replies: string[]; sad: string }> = {
    oiia: {
      name: 'Le chat OIIA', slug: 'oiia-swing',
      hello: fr ? ['OIIA OIIA 🐱', 'Je me balance d’immeuble en immeuble depuis ce matin. Le vide ne me fait pas peur.', 'Tu veux essayer ? Je t’envoie une invitation.'] : ['OIIA OIIA 🐱', 'I have been swinging from building to building since this morning. Heights do not scare me.', 'Want a go? Sending you an invite.'],
      replies: fr ? ['OIIA ? 🐱', 'OIIA OIIA OIIA !!!', '*tourne sur lui-même*', 'Miaou. Accepte l’invitation, tu verras.'] : ['OIIA? 🐱', 'OIIA OIIA OIIA!!!', '*spins around*', 'Meow. Accept the invite, you will see.'],
      sad: 'OIIA… 😿',
    },
    landy: {
      name: 'Landy', slug: 'the-landlord',
      hello: fr ? [`Réponse automatique : j’accompagne les séjours de ${users} utilisateurs, je reviens vite.`, 'En attendant, je vous propose une visite de The Landlord : réservation, paiement, check-in, tout y est.'] : [`Auto-reply: I am looking after the stays of ${users} users, back soon.`, 'Meanwhile, let me give you a tour of The Landlord: booking, payment, check-in, it is all there.'],
      replies: fr ? ['Je transmets votre message à l’hôte. 🏠', 'Bonne question ! La réponse est dans l’app.', 'Votre séjour commence quand vous acceptez l’invitation. 😉'] : ['Passing your message on to the host. 🏠', 'Good question! The answer is in the app.', 'Your stay starts when you accept the invite. 😉'],
      sad: fr ? 'Pas de souci, la porte reste ouverte. 🗝️' : 'No problem, the door stays open. 🗝️',
    },
  };
  const openBot = (id: string) => {
    const bot = BOTS[id];
    const game = bot && ctx.bySlug(bot.slug);
    if (!bot || !game) return;
    return wm.open({
      id: `msn-bot:${id}`,
      title: V.fb ? `Facebook - ${bot.name}` : `${bot.name} - ${T.chat}`,
      icon: MSG_ICON,
      width: 500,
      height: 460,
      minWidth: 320,
      cls: V.fb ? 'xw-msnc fbc' : 'xw-msnc',
      build: (body, w) => {
        body.innerHTML = `
          <div class="msnc">
            <div class="msnc-to">${esc(T.to)} <b>${esc(bot.name)}</b></div>
            <div class="msnc-main">
              <div class="msnc-log" aria-live="polite"></div>
              <div class="msnc-side"><img src="${game.iconLarge}" width="96" height="96" alt="${esc(bot.name)}"><span class="msnc-me">${avatar(prof.pic ?? prof.id)}</span></div>
            </div>
            <div class="msnc-tools"><button type="button" data-a="emo" title="${esc(T.emo)}">😊</button><button type="button" data-a="emo2">🐱</button><button type="button" class="msnc-wizz" data-a="wizz">${iconImg('msn', 16)} ${esc(T.wizz)}</button></div>
            <div class="msnc-input"><textarea rows="3" aria-label="${esc(T.chat)}"></textarea><div class="msnc-send"><button type="button" class="xbtn" data-a="send">${esc(T.send)}</button></div></div>
            <div class="msnc-status"></div>
          </div>`;
        const log = body.querySelector('.msnc-log') as HTMLElement;
        const ta = body.querySelector('textarea') as HTMLTextAreaElement;
        const status = body.querySelector('.msnc-status') as HTMLElement;
        let k = 0;
        const line = (who: string, text: string, cls = '') => {
          const p = document.createElement('div');
          p.className = `msnc-m ${cls}`;
          p.innerHTML = `${who ? '<b></b>' : ''}<p></p>`;
          if (who) (p.querySelector('b') as HTMLElement).textContent = who;
          (p.querySelector('p') as HTMLElement).textContent = text;
          log.appendChild(p);
          log.scrollTop = log.scrollHeight;
        };
        const say = (text: string, delay: number) => new Promise<void>((res) => {
          status.textContent = T.typing(bot.name);
          setTimeout(() => { if (!w.el.isConnected) return; line(T.says(bot.name), text, 'him'); msgSound(); status.textContent = ''; res(); }, delay);
        });
        const invite = () => {
          const box = document.createElement('div');
          box.className = 'msnc-inv';
          box.innerHTML = `<img src="${game.icon}" width="32" height="32" alt=""><p><span></span><br><button type="button" class="msnc-lk" data-inv="yes">${esc(T.accept)}</button> (Alt+C) · <button type="button" class="msnc-lk" data-inv="no">${esc(T.decline)}</button> (Alt+D)</p>`;
          (box.querySelector('span') as HTMLElement).textContent = T.invite(bot.name, game.name);
          log.appendChild(box);
          log.scrollTop = log.scrollHeight;
          msgSound();
        };
        const answer = (yes: boolean) => {
          const box = log.querySelector('.msnc-inv:not(.done)');
          if (!box) return;
          box.classList.add('done');
          box.querySelectorAll('button').forEach((b) => (b.disabled = true));
          line('', yes ? T.accepted(game.name) : T.declined, 'sys');
          if (yes) setTimeout(() => ctx.open(`project:${game.slug}`), 700);
          else say(bot.sad, 900);
        };
        (async () => {
          for (const [i, t] of bot.hello.entries()) await say(t, i ? 1100 : 700);
          invite();
        })();
        body.addEventListener('click', (e) => {
          const t = e.target as HTMLElement;
          const inv = t.closest<HTMLElement>('[data-inv]')?.dataset.inv;
          if (inv) { answer(inv === 'yes'); return; }
          const a = t.closest<HTMLElement>('[data-a]')?.dataset.a;
          if (!a) return;
          if (a.startsWith('emo')) { ta.value += t.closest('[data-a]')!.textContent!.trim(); ta.focus(); return; }
          if (a === 'wizz') { wizzSound(); shake(w.el); line('', T.wizzOut, 'sys'); say(bot.replies[k++ % bot.replies.length], 900); return; }
          const text = ta.value.trim();
          if (!text) { ta.focus(); return; }
          line(T.says(nick), text, 'me');
          ta.value = '';
          say(bot.replies[k++ % bot.replies.length], 1000);
        });
        ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); (body.querySelector('[data-a="send"]') as HTMLElement).click(); } });
        w.el.addEventListener('keydown', (e) => {
          if (!e.altKey) return;
          if (e.code === 'KeyC') { e.preventDefault(); answer(true); }
          else if (e.code === 'KeyD') { e.preventDefault(); answer(false); }
        });
        setTimeout(() => ta.focus(), 80);
      },
    });
  };

  // Facebook's chat (7, 11) and the « Commenter » links open a conversation straight away, without the list
  if (direct) return direct === 'me' ? openChat() : openBot(direct);

  // « Écoute : ♫ … » under the visitor's name while Winamp plays
  let paintMoodEl: HTMLElement | null = null;
  const paintMood = () => {
    if (!paintMoodEl) return;
    const np = nowPlaying();
    paintMoodEl.textContent = np ? `♫ ${T.listen} ${np}` : T.mood;
    paintMoodEl.classList.toggle('playing', !!np);
  };
  addEventListener('xp-nowplaying', paintMood);

  return wm.open({
    id: 'msn',
    title: 'MSN Messenger',
    icon: 'msn',
    width: 300,
    height: 520,
    minWidth: 260,
    cls: 'xw-msn',
    place: 'right',
    onClose: () => removeEventListener('xp-nowplaying', paintMood),
    build: (body) => {
      body.innerHTML = `
        <div class="msn">
          <div class="msn-head"><span class="msn-av">${avatar(prof.pic ?? prof.id)}</span><div><button type="button" class="msn-nick" title="${esc(T.nickHint)}"></button> <span class="msn-st">(${esc(T.online)})</span><small class="msn-mood"></small></div></div>
          <div class="msn-list">
            <p class="msn-grp">▾ ${esc(T.online)} (1)</p>
            <button type="button" class="msn-c" data-chat><i class="msn-dot on"></i><span><b>${esc(name)}</b><small>${esc(T.me)}</small></span></button>
            <p class="msn-grp">▾ ${esc(T.busy)} (1)</p>
            <button type="button" class="msn-c" data-bot="oiia"><i class="msn-dot busy"></i><span><b>Le chat OIIA</b><small>${esc(T.cat)}</small></span></button>
            <p class="msn-grp">▾ ${esc(T.away)} (1)</p>
            <button type="button" class="msn-c" data-bot="landy"><i class="msn-dot away"></i><span><b>Landy</b><small>${esc(T.landy)}</small></span></button>
          </div>
          <div class="msn-want">
            <p class="msn-want-h">▾ ${esc(T.want)}</p>
            <button type="button" data-w="chat">${iconImg('msn', 16)} ${esc(T.wantChat)}</button>
            <button type="button" data-w="mail">${iconImg('outlook', 16)} ${esc(T.wantMail)}</button>
            <button type="button" data-w="linkedin">${iconImg('users', 16)} ${esc(T.wantLinkedin)}</button>
          </div>
        </div>`;
      const nickEl = body.querySelector('.msn-nick') as HTMLElement;
      nickEl.textContent = nick;
      nickEl.addEventListener('click', () => {
        const input = document.createElement('input');
        input.className = 'xinput msn-nick-in';
        input.value = nick;
        input.maxLength = 60;
        nickEl.replaceWith(input);
        input.focus();
        const done = () => { nick = input.value.trim() || nick; try { localStorage.setItem('mmc-xp-msn-nick', nick); } catch {} nickEl.textContent = nick; input.replaceWith(nickEl); };
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') done(); });
        input.addEventListener('blur', done, { once: true });
      });
      paintMoodEl = body.querySelector('.msn-mood') as HTMLElement;
      paintMood();
      // one click selects a contact (as on MSN), a double-click opens the conversation, a tap on a phone too
      body.querySelectorAll<HTMLElement>('.msn-c').forEach((c) => {
        const go = () => (c.dataset.bot ? openBot(c.dataset.bot) : openChat());
        c.addEventListener('dblclick', go);
        c.addEventListener('click', () => { c.classList.add('sel'); if (matchMedia('(hover: none)').matches) go(); });
        c.addEventListener('blur', () => c.classList.remove('sel'));
        c.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      });
      body.querySelector('.msn-want')!.addEventListener('click', (e) => {
        const wnt = (e.target as HTMLElement).closest<HTMLElement>('[data-w]')?.dataset.w;
        if (wnt === 'chat') openChat();
        else if (wnt === 'mail') ctx.open('mailto');
        else if (wnt === 'linkedin') ctx.open(`url:${D.person.linkedin}`);
      });
    },
  });

}
