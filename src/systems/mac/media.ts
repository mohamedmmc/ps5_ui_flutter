// Photos and TV, the places Big Sur gave to what Front Row and the desktop pictures used to hold. Photos: Mohamed's
// animated wallpapers (« Utiliser comme fond d’écran ») and the screenshots of every project, album by album. TV: the
// trailers, the games (each one a trip to the console, in 2026) and the console itself.
import { micon } from './icons';
import { tbBtn } from './apps';
import { calm, coarse, esc, gly, sdSrc, type MCtx } from './types';
import type { XProject } from '../xp/types';

const trailerOf = (p: XProject) => p.videos.find((v) => v.src.includes('/media/trailer/'));

// ------------------------------------------------------------------ Photos
type Pic = { thumb: string; src: string; srcset?: string; video?: string; wall?: string; label: string; slug?: string };

export function openPhotos(c: MCtx, start = 'walls') {
  const { S, D } = c;
  const had = c.wm.get('photos');
  if (had) { had.body.dispatchEvent(new CustomEvent('ph-go', { detail: start })); c.wm.restore(had); return had; }
  const withShots = D.projects.filter((p) => p.gallery.length);
  const walls: Pic[] = D.wallpapers.map((w) => ({ thumb: w.thumb || w.poster, src: w.poster, video: innerWidth < 900 ? w.videoSmall : w.video, wall: w.id, label: w.title }));
  const shotsOf = (p: XProject): Pic[] => p.gallery.map((g, i) => ({ thumb: g.src, src: g.src, srcset: g.srcset, label: `${p.name} · ${i + 1}`, slug: p.slug }));
  const album = (id: string): { title: string; pics: Pic[] } => {
    if (id === 'walls') return { title: S.wallsAlbum, pics: walls };
    if (id === 'shots') return { title: S.shotsAlbum, pics: withShots.flatMap(shotsOf) };
    if (id.startsWith('p:')) { const p = c.bySlug(id.slice(2)); if (p) return { title: p.name, pics: shotsOf(p) }; }
    return { title: S.library, pics: [...walls, ...withShots.flatMap(shotsOf)] };
  };
  return c.wm.open({
    id: 'photos', title: S.photos, icon: 'photos', app: S.photos, appId: 'photos', width: 1000, height: 640, minW: 520, cls: 'bw-photos', path: D.paths.media, unified: true,
    build: (body, win) => {
      const side = (id: string, g: string, label: string) => `<button type="button" data-album="${esc(id)}">${g.startsWith('<') ? g : gly(g)}<span>${esc(label)}</span></button>`;
      body.innerHTML = `
        <nav class="ph-side side" data-drag>
          <p>${esc(S.photos)}</p>${side('all', 'photo', S.library)}
          <p>${esc(S.albums)}</p>${side('walls', 'film', S.wallsAlbum)}${side('shots', 'grid', S.shotsAlbum)}
          <p>${esc(S.projects)}</p>${withShots.map((p) => side(`p:${p.slug}`, micon(p.icon, 16), p.name)).join('')}
        </nav>
        <section class="ph-main">
          <header class="tb" data-drag><span class="tb-g ph-backg" hidden>${tbBtn('back', S.back, 'data-a="back"')}</span><span class="tb-titles"><h2 class="bw-title tb-title"></h2><small class="ph-n"></small></span><span class="tb-g tb-right ph-acts"></span></header>
          <div class="ph-view"></div>
        </section>`;
      const view = body.querySelector('.ph-view') as HTMLElement;
      const count = body.querySelector('.ph-n') as HTMLElement;
      const acts = body.querySelector('.ph-acts') as HTMLElement;
      const backG = body.querySelector('.ph-backg') as HTMLElement;
      let cur = 'walls', pics: Pic[] = [], at = -1;
      const grid = (id: string) => {
        cur = id; at = -1;
        const a = album(id);
        pics = a.pics;
        win.setTitle(a.title);
        count.textContent = S.photosCount(pics.length);
        acts.innerHTML = '';
        backG.hidden = true;
        body.querySelectorAll<HTMLElement>('[data-album]').forEach((b) => b.classList.toggle('on', b.dataset.album === id));
        view.innerHTML = `<div class="ph-grid${id === 'walls' ? ' wide' : ''}">${pics.map((p, i) => `<button type="button" class="ph-th" data-i="${i}" aria-label="${esc(p.label)}"><img src="${esc(p.thumb)}" alt="" loading="lazy" draggable="false">${p.video ? `<span class="ph-vid">${gly('play')}</span>` : ''}</button>`).join('')}</div>`;
      };
      const show = (i: number) => {
        at = (i + pics.length) % pics.length;
        const p = pics[at];
        backG.hidden = false;
        count.textContent = `${at + 1} / ${pics.length}`;
        win.setTitle(p.label);
        view.innerHTML = `<figure class="ph-one">${p.video ? `<video src="${esc(p.video)}" poster="${esc(p.src)}" ${calm() ? 'controls' : 'autoplay muted loop'} playsinline></video>` : `<img src="${esc(p.src)}"${p.srcset ? ` srcset="${esc(p.srcset)}" sizes="(max-width: 700px) 100vw, 800px"` : ''} alt="">`}<button type="button" class="ph-arrow" data-d="-1" aria-label="${esc(S.back)}">${gly('back')}</button><button type="button" class="ph-arrow" data-d="1" aria-label="${esc(S.forward)}">${gly('fwd')}</button></figure>`;
        acts.innerHTML = p.wall ? `<button type="button" class="mbtn${c.wall() === p.wall ? '' : ' mbtn-blue'}" data-a="wall"${c.wall() === p.wall ? ' disabled' : ''}>${esc(c.wall() === p.wall ? S.inUse : S.useAsWall)}</button>` : p.slug ? `<button type="button" class="mbtn" data-a="proj">${esc(c.bySlug(p.slug)!.name)}</button>` : '';
      };
      body.addEventListener('ph-go', (e) => grid(((e as CustomEvent).detail as string) || 'walls'));
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const al = t.closest<HTMLElement>('[data-album]')?.dataset.album;
        if (al) { grid(al); return; }
        const th = t.closest<HTMLElement>('.ph-th');
        if (th) { show(Number(th.dataset.i)); return; }
        const d = t.closest<HTMLElement>('[data-d]')?.dataset.d;
        if (d) { show(at + Number(d)); return; }
        const a = t.closest<HTMLElement>('[data-a]')?.dataset.a;
        if (a === 'back') grid(cur);
        else if (a === 'wall' && pics[at]?.wall) { c.setWall(pics[at].wall!); show(at); }
        else if (a === 'proj' && pics[at]?.slug) c.open(`project:${pics[at].slug}`);
      });
      win.el.addEventListener('keydown', (e) => {
        if (at < 0) return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); show(at + (e.key === 'ArrowRight' ? 1 : -1)); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); grid(cur); }
      });
      grid(start === 'shots' || start === 'all' || start.startsWith('p:') ? start : 'walls');
    },
  });
}

// ------------------------------------------------------------------ TV
export function openTv(c: MCtx, start = 'now') {
  const { S, D } = c;
  const had = c.wm.get('tv');
  if (had) { had.body.dispatchEvent(new CustomEvent('tv-go', { detail: start })); c.wm.restore(had); return had; }
  const withTrailer = D.projects.filter(trailerOf);
  const games = [...D.projects].filter((p) => p.liveKind !== 'live' || p.playable).sort((a, b) => Number(b.playable) - Number(a.playable));
  return c.wm.open({
    id: 'tv', title: S.tv, icon: 'tv', app: S.tv, appId: 'tv', width: 1040, height: 660, minW: 520, cls: 'bw-tv', unified: true,
    build: (body, win) => {
      const side = (id: string, g: string, label: string) => `<button type="button" data-sec="${id}">${gly(g)}<span>${esc(label)}</span></button>`;
      body.innerHTML = `
        <nav class="tv-side side" data-drag><p>${esc(S.tv)}</p>${side('now', 'play', S.watchNow)}${side('trailers', 'film', S.trailers)}${side('games', 'gamepad', S.games)}<p>${esc(S.locations)}</p>${side('console', 'ring', S.console)}</nav>
        <section class="tv-main"><header class="tb" data-drag><span class="tb-g tv-backg" hidden>${tbBtn('back', S.back, 'data-a="back"')}</span><h2 class="bw-title tb-title"></h2></header><div class="tv-view"></div></section>`;
      const view = body.querySelector('.tv-view') as HTMLElement;
      const backG = body.querySelector('.tv-backg') as HTMLElement;
      let sec = 'now';
      const poster = (p: XProject) => `<button type="button" class="tv-card" data-play="${esc(p.slug)}"><img src="${esc(trailerOf(p)!.poster)}" alt="" loading="lazy" draggable="false"><span><b>${esc(p.name)}</b><small>${esc(p.category)}</small></span></button>`;
      const game = (p: XProject) => `<button type="button" class="tv-game" data-game="${esc(p.slug)}"><img src="${esc(p.cover || p.card)}" alt="" loading="lazy" draggable="false"><span><b>${esc(p.name)}</b><small>${esc(p.playable ? S.playable : p.category)}</small></span></button>`;
      const render = (id: string) => {
        sec = id;
        backG.hidden = true;
        body.querySelectorAll<HTMLElement>('[data-sec]').forEach((b) => b.classList.toggle('on', b.dataset.sec === id));
        if (id === 'trailers') { win.setTitle(S.trailers); view.innerHTML = `<div class="tv-grid">${withTrailer.map(poster).join('')}</div>`; return; }
        if (id === 'games') { win.setTitle(S.games); view.innerHTML = `<div class="tv-grid games">${games.map(game).join('')}</div>`; return; }
        if (id === 'console') {
          win.setTitle(S.console);
          view.innerHTML = `<div class="tv-console">${micon('console', 112)}<h3>${esc(S.console)}</h3><p>${esc(S.consoleSub)}</p><button type="button" class="mbtn mbtn-blue tv-go" data-a="console">${esc(S.playOnConsole)} · 2026</button></div>`;
          return;
        }
        win.setTitle(S.watchNow);
        const hero = withTrailer[0];
        view.innerHTML = `${hero ? `<div class="tv-hero" style="background-image:url('${esc(trailerOf(hero)!.poster)}')"><div><p class="tv-kick">${esc(hero.category)}</p><h3>${esc(hero.name)}</h3><p>${esc(hero.tagline)}</p><button type="button" class="tv-btn" data-play="${esc(hero.slug)}">${gly('play')}<span>${esc(S.watch)}</span></button></div></div>` : ''}
          <h4 class="tv-h">${esc(S.upNext)}</h4><div class="tv-row">${withTrailer.slice(1).map(poster).join('')}</div>
          <h4 class="tv-h">${esc(S.games)}</h4><div class="tv-row games">${games.slice(0, 14).map(game).join('')}</div>`;
      };
      const play = (p: XProject) => {
        const v = trailerOf(p);
        if (!v) return;
        c.remember(p.slug);
        backG.hidden = false;
        win.setTitle(p.name);
        view.innerHTML = `<div class="tv-player"><video src="${esc(sdSrc(v.src))}" poster="${esc(v.poster)}" controls playsinline autoplay></video><div class="tv-under"><div><h3>${esc(p.name)}</h3><p>${esc(p.tagline)}</p></div><button type="button" class="mbtn" data-open="project:${esc(p.slug)}">${esc(S.getInfo)}</button></div></div>`;
        view.querySelector('video')?.play().catch(() => {});
      };
      body.addEventListener('tv-go', (e) => render(((e as CustomEvent).detail as string) || 'now'));
      body.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const s = t.closest<HTMLElement>('[data-sec]')?.dataset.sec;
        if (s) { render(s); return; }
        const pl = t.closest<HTMLElement>('[data-play]')?.dataset.play;
        if (pl) { const p = c.bySlug(pl); if (p) play(p); return; }
        const g = t.closest<HTMLElement>('[data-game]')?.dataset.game;
        if (g) { const p = c.bySlug(g); if (p) c.travel('console', { path: p.href, icon: p.icon }); return; }
        const op = t.closest<HTMLElement>('[data-open]')?.dataset.open;
        if (op) { c.open(op); return; }
        const a = t.closest<HTMLElement>('[data-a]')?.dataset.a;
        if (a === 'back') render(sec);
        else if (a === 'console') c.travel('console', { path: D.paths.home, launch: false });
      });
      // rows scroll sideways with the wheel, as in TV
      view.addEventListener('wheel', (e) => {
        const row = (e.target as HTMLElement).closest<HTMLElement>('.tv-row');
        if (row && Math.abs(e.deltaY) > Math.abs(e.deltaX) && row.scrollWidth > row.clientWidth && !coarse()) {
          const max = row.scrollWidth - row.clientWidth;
          if ((e.deltaY > 0 && row.scrollLeft < max) || (e.deltaY < 0 && row.scrollLeft > 0)) { e.preventDefault(); row.scrollLeft += e.deltaY; }
        }
      }, { passive: false });
      render(start);
    },
  });
}
