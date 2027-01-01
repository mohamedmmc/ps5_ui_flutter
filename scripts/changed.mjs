// When each page really changed, for the `lastmod` of the sitemap. Google stops reading that date when every page
// carries the day of the last build. Here it comes from git: the last commit that touched the texts of the project
// (its own lines in src/data/*.ts) or its pictures and clips; for the other pages, the files they are made of.
// Without git (an archive of the code), no date is given at all.
import { execFileSync } from 'node:child_process';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
// Two projects of features.ts and formats.ts are named after their slug, their pictures after an older folder.
const FOLDER = { tesa: 'tesa-fighting-league' };

/** Every line of a file with the time of the commit that wrote it. A line not committed yet counts as now; a file git
 *  does not know yet has nothing to say. */
function blame(file) {
  const out = [];
  let time = 0, text = '';
  try { text = git('blame', '--line-porcelain', '--', file); } catch { return out; }
  for (const l of text.split('\n')) {
    if (l.startsWith('committer-time ')) time = Number(l.slice(15));
    else if (l[0] === '\t') out.push([time, l.slice(1)]);
  }
  return out;
}

export function changes() {
  const projects = new Map(), files = new Map();
  const seen = (name, time) => { const slug = FOLDER[name] ?? name; if (time > (projects.get(slug) ?? 0)) projects.set(slug, time); };
  try {
    // projects.ts: from one `slug:` line to the next. The other files: one entry per project, two spaces in.
    for (const [file, start] of [
      ['src/data/projects.ts', /^ {4}slug: '([\w-]+)',$/],
      ...['features', 'formats', 'captions'].map((f) => [`src/data/${f}.ts`, /^ {2}'?([\w-]+)'?: [[{]$/]),
    ]) {
      let slug = null;
      for (const [time, line] of blame(file)) {
        const m = line.match(start);
        if (m) slug = m[1];
        else if (/^[\]}];/.test(line)) slug = null;
        if (slug) seen(slug, time);
      }
    }
    // Pictures, clips, and the files of the other pages: the whole history once, the most recent commit first.
    let time = 0;
    for (const l of git('log', '--format=@%ct', '--name-only', '--', 'src', 'public/media/projects').split('\n')) {
      if (l[0] === '@') time = Number(l.slice(1));
      else if (l) {
        if (!files.has(l)) files.set(l, time);
        const m = l.match(/^(?:src\/assets\/projects|public\/media\/projects)\/([\w-]+)\//);
        if (m) seen(m[1], time);
      }
    }
  } catch { return () => undefined; }

  const newest = (...starts) => Math.max(0, ...[...files].filter(([f]) => starts.some((s) => f.startsWith(s))).map(([, t]) => t));
  const all = Math.max(0, ...projects.values());
  const pages = {
    home: Math.max(all, newest('src/studio/', 'src/data/studio.ts', 'src/lib/studio.ts', 'src/layouts/Studio.astro', 'src/assets/studio/')),
    library: Math.max(all, newest('src/components/LibraryPage.astro', 'src/components/Jaquette.astro')),
    profile: newest('src/components/ProfilePage.astro', 'src/assets/me/'),
    media: newest('src/components/MediaPage.astro', 'src/data/media.ts'),
    terms: newest('src/components/LegalPage.astro'),
  };
  const PAGE = { '/': 'home', '/fr/': 'home', '/library/': 'library', '/bibliotheque/': 'library', '/profile/': 'profile', '/profil/': 'profile', '/media/': 'media', '/medias/': 'media', '/terms/': 'terms', '/cgu/': 'terms' };
  /** The date of an address, or undefined when git does not know. */
  return (path) => {
    const slug = path.match(/^\/proje(?:cts|ts)\/([\w-]+)\/$/)?.[1];
    const t = slug ? projects.get(slug) : pages[PAGE[path]];
    return t ? new Date(t * 1000).toISOString() : undefined;
  };
}
