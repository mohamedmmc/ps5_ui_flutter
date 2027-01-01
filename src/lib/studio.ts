// Everything the page of the studio shows, in one language, built from the projects (src/data/projects.ts), the choices
// made for the studio (src/data/studio.ts), the wallpapers (src/data/media.ts) and the systems (src/systems/registry.ts).
import { existsSync } from 'node:fs';
import { pic, playable, projectBySlug, projects, SHELVES, type Lang, type Project } from '../data/projects';
import { downloadUrl, mediaUi, wallpapers } from '../data/media';
import { FAMILY, FEATURED, NEXT, ON_MAC, STAY, STUDIO, type StudioEntry } from '../data/studio';
import { cvOf, paths, person, t } from '../i18n';
import { homeOf, shortName, SYSTEMS } from '../systems/registry';
import { MARK } from '../systems/marks';
import { fixed, responsive } from './media';
import photo from '../assets/me/melek.jpg';
import type { ImageMetadata } from 'astro';
import type { Clip, Item, Pose, Quad, Shot, StudioData } from '../studio/types';

import cams from '../assets/studio/cams.json';
import planes from '../assets/studio/planes.json';
import desk from '../assets/studio/desk.bin?url';
import font from '@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2?url';
import room0 from '../assets/studio/room0.webp?url';
import room1 from '../assets/studio/room1.webp?url';
import inlet from '../assets/studio/inlet.webp?url';
import room2 from '../assets/studio/room2.webp?url';
import room3 from '../assets/studio/room3.webp?url';
import wallKitty from '../assets/studio/wall-kitty.webp?url';
import wallNight from '../assets/studio/wall-night.webp?url';
import wallFilm from '../assets/studio/wallpapers.mp4?url';
import landlordLogo from '../assets/studio/landlord-logo.webp?url';
import landlordHero from '../assets/studio/landlord-hero.webp?url';
import landlordFilm from '../assets/studio/landlord.mp4?url';
import kittyFr from '../assets/studio/kitty-fr.webp?url';
import kittyEn from '../assets/studio/kitty-en.webp?url';
import kittyTitleFr from '../assets/studio/kitty-title-fr.webp?url';
import kittyTitleEn from '../assets/studio/kitty-title-en.webp?url';
import kittyLogo from '../assets/studio/kitty-logo.webp?url';
import kittyFilm from '../assets/studio/kitty.mp4?url';
import nightreign from '../assets/studio/nightreign.webp?url';
import nightreignBack from '../assets/studio/nightreign-back.webp?url';

/** The pictures and the films made for the studio (design/studio/), by the name a project uses. A picture with words
 *  on it comes in both languages. */
const made = (lang: Lang) => ({
  'landlord-logo': landlordLogo, 'landlord-hero': landlordHero, 'kitty-logo': kittyLogo,
  kitty: lang === 'fr' ? kittyFr : kittyEn, 'kitty-title': lang === 'fr' ? kittyTitleFr : kittyTitleEn,
  nightreign, 'nightreign-back': nightreignBack,
});
const FILMS = { landlord: landlordFilm, kitty: kittyFilm };

const fail = (slug: string, what: string): never => { throw new Error(`src/data/studio.ts, ${slug} : ${what}`); };
for (const slug of [...Object.keys(STUDIO), ...FEATURED, ...NEXT, ...FAMILY.flatMap(([, list]) => list)]) if (!projectBySlug(slug)) fail(slug, 'projet inconnu');

/** The order of the dock: the featured ones, the next ones, then the most recent first; The Landlord's add-ons after
 *  them, the archives last. */
function inOrder(): Project[] {
  const first = [...FEATURED, ...NEXT];
  const rank = (p: Project) => (first.includes(p.slug) ? first.indexOf(p.slug) : 100 + (p.parent ? 100 : 0) + (p.archived ? 200 : 0));
  const kin = FAMILY.flatMap(([, list]) => list);
  return [...projects].sort((a, b) => rank(a) - rank(b) || (a.parent ? kin.indexOf(a.slug) - kin.indexOf(b.slug) : b.started.localeCompare(a.started)));
}

/** One capture in three sizes: the same files as the pages of the systems. */
async function shot(img: ImageMetadata, title: string): Promise<Shot> {
  const tall = img.height > img.width;
  const r = await responsive(img, tall ? [240, 480, 800] : [480, 960, 1600], 76);
  const sizes = (r.srcset || '').split(',').map((x) => x.trim().split(' ')).filter((x) => x.length === 2).map(([url, w]) => ({ url, w: parseInt(w, 10) })).sort((a, b) => a.w - b.w);
  const least = (w: number) => (sizes.find((s) => s.w >= w) ?? sizes.at(-1))?.url ?? r.src;
  return { title, ar: Math.round((img.width / img.height) * 1e4) / 1e4, full: r.src, mid: least(tall ? 480 : 960), small: least(tall ? 240 : 480) };
}

function clipsOf(p: Project, lang: Lang): Clip[] {
  const film = (src: string) => src.includes('/trailer/');
  return [...(p.videos ?? [])].sort((a, b) => Number(film(b.src)) - Number(film(a.src))).map((v) => {
    const card = v.poster.replace('.webp', '-card.webp');
    return { url: v.src, title: v.title[lang], poster: v.poster, card: existsSync(`public${card}`) ? card : v.poster, film: film(v.src) };
  });
}

async function item(p: Project, lang: Lang): Promise<Item> {
  const e: StudioEntry = STUDIO[p.slug] ?? {};
  const u = t(lang), MADE = made(lang);
  const game = p.appCategory === 'GameApplication' && !e.website;
  const mobile = p.platforms.some((x) => ['Android', 'iOS', 'Android TV', 'macOS'].includes(x));
  const look = e.look ?? (p.shape === 'portrait' ? 'mobiles' : game ? 'film' : 'desktop');

  // ---------- the captures
  const images = e.shots?.map(([file, fr, en]) => ({ img: galleryFile(p, file), title: lang === 'fr' ? fr : en })) ?? p.gallery.slice(0, 7).map((img, k) => ({ img, title: p.features[k]?.title[lang] ?? `${p.name} ${k + 1}` }));
  if (!images.length) fail(p.slug, 'aucune capture');
  const shots = await Promise.all(images.map(({ img, title }) => shot(img, title)));

  // ---------- what the left monitor shows, sharp and very small
  const two = ['mobiles', 'tools', 'combo'].includes(look) && shots.length > 1;
  let art = [look === 'film' ? shots[0].full : shots[0].mid, ...(two ? [shots[1].mid] : [])];
  let tiny = await Promise.all(images.slice(0, two ? 2 : 1).map(({ img }) => fixed(img, look === 'mobiles' ? 200 : 320, 55)));
  if (e.art) {
    art = [e.art === 'cover' ? await fixed(p.cover, 1440, 90) : MADE[e.art]];
    tiny = e.art === 'cover' ? [await fixed(p.cover, 320, 55)] : [];
  }

  const clips = clipsOf(p, lang);
  if (e.clip && !clips.some((c) => c.url === e.clip)) fail(p.slug, `vidéo inconnue, ${e.clip}`);
  if (e.steps && e.steps.length !== p.features.length) fail(p.slug, `${e.steps.length} étapes pour ${p.features.length} points de gameplay`);
  const steps = p.features.map((f, k) => {
    const n = e.steps?.[k] ?? Math.min(k, shots.length - 1);
    if (!shots[n]) fail(p.slug, `l’étape ${k + 1} montre une capture qui n’existe pas`);
    return { title: f.title[lang], text: f.text[lang], shot: n };
  });
  const mother = p.parent ? projectBySlug(p.parent) : undefined;
  const metric = e.proof ?? p.metric;
  return {
    slug: p.slug, name: p.name, title: e.nick ?? p.name, year: p.year,
    genre: p.genre[lang], role: p.role[lang], state: u.states[p.state], shelf: u.shelves[p.shelf].title(SHELVES.find((s) => s.id === p.shelf)!.slugs.length),
    tech: e.tech ?? p.tech.slice(0, 3).join(' · '), text: e.text?.[lang] ?? p.tagline[lang],
    accent: e.accent ?? p.accent, look, icon: await fixed(p.icon, 160), href: paths.project(lang, p.slug),
    mobile, web: p.platforms.includes('Web'), game, family: p.shelf === 'landlord', archived: !!p.archived, playable: playable(p), platforms: p.platforms,
    site: p.links.find((l) => l.kind === 'website')?.url ?? null, source: p.links.find((l) => l.kind === 'github')?.url ?? null, closed: e.closed?.[lang] ?? null,
    metric: metric ? { value: metric.value[lang], label: metric.label[lang] } : null,
    steps, shots, clips, art, tiny,
    screen: e.art ? (e.caption ? 'caption' : 'picture') : null,
    clip: e.clip ?? clips[0]?.url ?? null, loop: e.loop ? FILMS[e.loop.film] : null, whole: !!e.loop?.whole, over: e.over ? MADE[e.over] : null,
    logo: e.logo ? MADE[e.logo] : null, back: e.back ? MADE[e.back] : null,
    heading: e.heading ?? (mother && p.name.startsWith(`${mother.name} `) ? `${mother.name}|${p.name.slice(mother.name.length + 1)}` : p.name),
    breaks: e.title ?? (mother ? 'br' : null),
    kind: e.kind?.[lang] ?? null, card: e.card ? [e.card[0][lang], e.card[1][lang]] : null, maker: e.role?.[lang] ?? null, visit: e.visit?.[lang] ?? null, credit: e.credit?.[lang] ?? null,
    picks: e.picks ?? [],
    proofs: (e.proofs ?? []).map(([label, show]) => {
      const clip = typeof show === 'string' ? clips.findIndex((c) => c.url === show) : -1;
      if (typeof show === 'string' ? clip < 0 : !shots[show]) fail(p.slug, `preuve introuvable, ${show}`);
      return { label: label[lang], clip: clip < 0 ? null : clip, shot: typeof show === 'number' ? show : null };
    }),
    play: e.play ?? null,
  };
}

/** A picture of the project's folder, which has to be one of its gallery. */
function galleryFile(p: Project, file: string): ImageMetadata {
  for (const folder of [p.slug, FOLDER[p.slug]].filter(Boolean) as string[]) {
    try { const img = pic(folder, `${file}.webp`); if (p.gallery.some((g) => g.src === img.src)) return img; } catch {}
  }
  return fail(p.slug, `capture inconnue, ${file}`);
}
// Picture folders that are not named after their slug.
const FOLDER: Record<string, string> = { 'tesa-fighting-league': 'tesa' };

const cache = new Map<Lang, Promise<StudioData>>();
export const studioData = (lang: Lang) => cache.get(lang) ?? cache.set(lang, build(lang)).get(lang)!;

async function build(lang: Lang): Promise<StudioData> {
  const list = inOrder();
  const at = (slug: string) => list.findIndex((p) => p.slug === slug);
  const how = mediaUi[lang].dl;
  return {
    lang,
    items: await Promise.all(list.map((p) => item(p, lang))),
    featured: FEATURED.map(at),
    family: FAMILY.map(([who, slugs]) => ({ who: who[lang], items: slugs.map(at) })),
    me: {
      name: person.name, role: t(lang).role, email: person.email, github: person.github, linkedin: person.linkedin, cv: cvOf(lang).cv,
      photo: await fixed(photo, 500, 85), profile: paths.profile[lang], terms: paths.legal[lang],
    },
    other: paths.home[lang === 'fr' ? 'en' : 'fr'],
    worlds: await Promise.all(ON_MAC.map(async (id) => {
      const w = wallpapers.find((x) => x.id === id) ?? fail(id, 'fond animé inconnu'), file = w.download ?? fail(id, 'fond animé sans téléchargement');
      return {
        id, name: w.title[lang], text: w.description[lang], note: w.note?.[lang] ?? '', credit: w.credits?.note[lang] ?? '',
        links: (w.credits?.items ?? []).map((x) => ({ label: `${x.title} · ${x.author}`, url: x.url })),
        video: w.video, videoSmall: w.videoSmall, poster: w.poster, tiny: w.thumb, fx: w.fx, zip: downloadUrl(file.file), mb: file.mb,
      };
    })),
    stay: STAY,
    how: {
      kicker: how.kicker, title: how.title, lead: how.lead, needs: how.needs, time: how.time, get: how.get, mb: how.mb, started: how.started, steps: how.steps,
      good: how.good, goodItems: [...how.goodItems, ...(how.installerFr ? [how.installerFr] : [])], notMac: how.notMac, copy: how.copy, copied: how.copied, close: how.close,
    },
    systems: [...SYSTEMS].reverse().filter((s) => !s.soon).map((s) => ({ id: s.id, slug: s.slug, name: s.id === 'console' ? 'PS5' : shortName(s.id, lang), year: s.year, home: homeOf(s.id, lang), mark: MARK[s.id] })),
    files: { font, desk, rooms: [room0, room1, room2, room3], inlet, portrait: await fixed(photo, 900, 86), wallpapers: wallFilm, walls: { left: wallNight, right: wallKitty } },
    cams: cams as unknown as Pose[],
    planes: planes as unknown as Quad[],
  };
}
