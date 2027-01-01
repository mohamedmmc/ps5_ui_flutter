// The line of a picture (src/data/captions.ts), found from the picture itself, whatever page shows it.
import type { ImageMetadata } from 'astro';
import { CAPTIONS } from '../data/captions';
import { pic, projects, type Lang } from '../data/projects';

const lines = new Map<ImageMetadata, [string, string]>();
// `pic` stops the build when a line describes a file that is gone…
for (const [folder, files] of Object.entries(CAPTIONS)) for (const [file, line] of Object.entries(files)) lines.set(pic(folder, `${file}.webp`), line);
// …and this does when a picture of a gallery has no line.
for (const p of projects) p.gallery.forEach((img, i) => { if (!lines.has(img)) throw new Error(`src/data/captions.ts, ${p.slug} : la capture ${i + 1} n’a pas de description`); });

/** What the picture shows, or null when nobody described it (an icon, a picture outside the galleries). */
export const captionOf = (img: ImageMetadata, lang: Lang): string | null => lines.get(img)?.[lang === 'fr' ? 0 : 1] ?? null;
/** The same line behind the name of the project, for `alt`. Empty when there is none: the picture is decoration. */
export const altOf = (name: string, img: ImageMetadata, lang: Lang): string => {
  const line = captionOf(img, lang);
  return !line ? '' : line.includes(name) ? line : `${name} · ${line}`;
};
