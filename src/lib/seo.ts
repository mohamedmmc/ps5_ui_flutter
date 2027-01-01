import { SITE, person, paths, t } from '../i18n';
import { projectBySlug, projects, type Lang, type Project } from '../data/projects';

const abs = (p: string) => new URL(p, SITE).href;
export const ogPath = (key: string) => `/og/${key}.jpg`;

/** Search-result sized text: cut at a word boundary, never mid-phrase. */
export function clip(text: string, max: number) {
  const s = text.replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  return s.slice(0, max - 1).replace(/[\s,;:·–-]+\S*$/, '').replace(/[\s,;:·–-]+$/, '') + '…';
}

/** <title> and meta description of a project page: the name suffix only when it still fits a result line. */
export function projectMeta(lang: Lang, p: Project) {
  const base = p.seoTitle[lang];
  const title = base.length + person.name.length + 3 <= 70 ? `${base} · ${person.name}` : base;
  const tail = ` ${p.role[lang]} · ${p.period[lang]}.`;
  const tag = p.tagline[lang].trim();
  const description = tag.length + tail.length <= 160 ? `${tag}${tail}` : clip(tag, 158);
  return { title, description };
}

/** The projects his card names: the products people use, then the games. */
const KNOWN_FOR = ['the-landlord', 'nightfarer-ledger', 'botsitter', 'hang-on-kitty', 'tempora', 'grandpa-is-fine', 'guess-the-flag'];

export function personLd(lang: Lang, photo: string) {
  const u = t(lang);
  return {
    '@type': 'Person',
    '@id': `${SITE}/#person`,
    name: person.name,
    alternateName: person.short,
    jobTitle: u.role,
    description: u.makes(KNOWN_FOR.map((slug) => projectBySlug(slug)!.name).join(', ')),
    url: abs(paths.home[lang]),
    image: abs(photo),
    email: `mailto:${person.email}`,
    sameAs: [person.linkedin, person.github, person.x],
    knowsLanguage: ['fr', 'en', 'ar'],
    knowsAbout: [...u.knows, 'Flutter', 'Dart', 'Node.js', 'TypeScript', 'Express', 'Kotlin', 'Jetpack Compose', 'Swift', 'React', 'Laravel', 'MySQL', 'MongoDB', 'Docker', 'Three.js', 'WebGL', 'Web Audio'],
    address: { '@type': 'PostalAddress', addressCountry: 'TN' },
  };
}

export function homeLd(lang: Lang, photo: string) {
  const u = t(lang);
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': `${abs(paths.home[lang])}#website`,
      url: abs(paths.home[lang]),
      name: `${person.name} · ${u.role}`,
      inLanguage: lang,
      author: { '@id': `${SITE}/#person` },
    },
    { '@context': 'https://schema.org', ...personLd(lang, photo) },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: u.all,
      itemListElement: projects.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(paths.project(lang, p.slug)), name: p.name })),
    },
  ];
}

export function projectLd(lang: Lang, p: Project, image: string) {
  const u = t(lang);
  const url = abs(paths.project(lang, p.slug));
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'CreativeWork',
      '@id': `${url}#work`,
      name: p.name,
      url,
      description: p.summary[lang],
      abstract: p.tagline[lang],
      genre: p.category[lang],
      about: { '@type': 'SoftwareApplication', name: p.name, applicationCategory: p.appCategory, operatingSystem: p.platforms.join(', ') },
      image: abs(image),
      inLanguage: lang,
      dateCreated: String(p.year),
      keywords: p.tech.join(', '),
      creator: { '@type': 'Person', '@id': `${SITE}/#person`, name: person.name },
      ...(p.links.length ? { sameAs: p.links.map((l) => l.url) } : {}),
      ...(p.videos?.length
        ? { video: p.videos.map((v) => ({ '@type': 'VideoObject', name: `${p.name} · ${v.title[lang]}`, description: v.title[lang], thumbnailUrl: abs(v.poster), contentUrl: abs(v.src), uploadDate: '2026-12-04T12:00:00+01:00' })) }
        : {}),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: u.back, item: abs(paths.home[lang]) },
        { '@type': 'ListItem', position: 2, name: p.name, item: url },
      ],
    },
  ];
}

/** Library: a collection page listing every game, DLC and classic. */
export function libraryLd(lang: Lang) {
  const u = t(lang);
  return [{
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: u.libraryTitle,
    url: abs(paths.library[lang]),
    inLanguage: lang,
    isPartOf: { '@id': `${abs(paths.home[lang])}#website` },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: projects.length,
      itemListElement: projects.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(paths.project(lang, p.slug)), name: p.name })),
    },
  }];
}

/** Profile: the person behind the console. */
export function profileLd(lang: Lang, photo: string) {
  return [{ '@context': 'https://schema.org', '@type': 'ProfilePage', url: abs(paths.profile[lang]), inLanguage: lang, mainEntity: personLd(lang, photo) }];
}
