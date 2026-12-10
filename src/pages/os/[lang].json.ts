// Everything Windows XP (src/systems/xp) shows, built from the same data as the console: /os/fr.json and /os/en.json.
// Fetched only when XP is the chosen system, so console visitors never download it.
import type { APIRoute } from 'astro';
import { getImage } from 'astro:assets';
import { projects, dlcOf, playable, liveText, SHELVES, type Lang } from '../../data/projects';
import { wallpapers } from '../../data/media';
import { t, paths, person, cvOf } from '../../i18n';
import { fixed, responsive } from '../../lib/media';
import { blocksOf } from '../../lib/formats';
import photo from '../../assets/me/melek.jpg';

export function getStaticPaths() {
  return [{ params: { lang: 'fr' } }, { params: { lang: 'en' } }];
}

export const GET: APIRoute = async ({ params }) => {
  const lang = params.lang as Lang;
  const u = t(lang);
  const linkLabel = u.linkLabel as Record<string, string>;
  const me = await getImage({ src: photo, width: 192, format: 'webp', quality: 80 });

  const list = await Promise.all(
    projects.map(async (p) => ({
      slug: p.slug,
      name: p.name,
      href: paths.project(lang, p.slug),
      parent: p.parent ?? null,
      archived: !!p.archived,
      dlc: dlcOf(p.slug).map((d) => d.slug),
      accent: p.accent,
      tileBg: p.tileBg,
      icon: await fixed(p.icon, 96, 82),
      iconLarge: await fixed(p.icon, 192, 82),
      card: await fixed(p.hero[0] ?? p.icon, 720, 72),
      // the cover picked by hand (Library, « Mes projets » in Thumbnails view): 240 px wide for a 120 × 90 thumbnail
      thumb: await fixed(p.cover, 240, 74),
      // the same cover, larger: the picture of « Que voulez-vous faire ? » in the project window
      cover: await fixed(p.cover, 560, 76),
      playable: playable(p),
      // what the live link opens, worded like the console's title screen: a game to play, a game's site, or the live app
      liveKind: playable(p) ? 'play' : p.appCategory === 'GameApplication' ? 'site' : 'live',
      features: p.features.map((f) => ({ title: f.title[lang], text: f.text[lang] })),
      // the same templates as the console page (steps, roles, compare, diagram, hotspots…), drawn in the window
      blocks: await blocksOf(p.slug, lang),
      coverLogo: p.cover.src === p.icon.src,
      coverTall: p.cover.height > p.cover.width * 1.1,
      shelf: p.shelf,
      stateId: p.state,
      state: u.states[p.state],
      started: p.started,
      genre: p.genre[lang],
      short: p.short ?? null,
      era: p.era ?? null,
      shape: p.shape,
      category: p.category[lang],
      status: p.status[lang],
      year: p.year,
      tagline: p.tagline[lang],
      summary: p.summary[lang],
      role: p.role[lang],
      org: p.org[lang],
      period: p.period[lang],
      metric: p.metric ? { value: p.metric.value[lang], label: p.metric.label[lang] } : null,
      highlights: p.highlights[lang],
      tech: p.tech,
      facts: p.facts.map((f) => [f.label[lang], f.value[lang]]),
      platforms: p.platforms,
      // a website is named by what it does there, never by its address (the label in projects.ts is only a note)
      links: p.links.map((l) => ({ kind: l.kind, url: l.url, label: l.kind === 'website' ? liveText(p, u) : l.label ?? linkLabel[l.kind] })),
      news: p.news ? { title: p.news.title[lang], text: p.news.text[lang] } : null,
      gallery: await Promise.all(
        p.gallery.map(async (img) => {
          const r = await responsive(img, img.width > img.height ? [480, 960, 1600] : [240, 480, 800], 76);
          return { src: r.src, srcset: r.srcset, w: r.width, h: r.height };
        }),
      ),
      videos: (p.videos ?? []).map((v) => ({ src: v.src, poster: v.poster, title: v.title[lang], orientation: v.orientation })),
      credits: p.credits ? { note: p.credits.note[lang], items: p.credits.items } : null,
    })),
  );

  const body = {
    lang,
    person: { ...person, ...cvOf(lang), photo: me.src, role: u.role, location: u.location, available: u.available },
    paths: { home: paths.home[lang], library: paths.library[lang], media: paths.media[lang], profile: paths.profile[lang], other: paths.home[lang === 'fr' ? 'en' : 'fr'] },
    profiles: (u.profiles as unknown as string[][]).map(([id, label, slug, msg]) => ({ id, label, slug, msg })),
    projects: list,
    shelves: SHELVES.map((sh) => ({ id: sh.id, group: u.shelves[sh.id].group, title: u.shelves[sh.id].title(sh.slugs.length), slugs: sh.slugs })),
    wallpapers: wallpapers.map((w) => ({ id: w.id, title: w.title[lang], video: w.video, videoSmall: w.videoSmall, poster: w.poster, thumb: w.thumb })),
    profile: { bio: u.bio, stats: u.stats, skills: u.skillGroups },
  };
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
