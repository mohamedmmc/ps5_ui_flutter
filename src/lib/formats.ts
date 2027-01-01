// The blocks of src/data/formats.ts, ready to draw in one language: texts picked, pictures turned into responsive
// webp (with a small thumbnail), video posters found next to their clip, QR codes drawn. Used by the console page
// (ProjectPage.astro) and sent to Windows XP through /os/<lang>.json, so both draw the same blocks.
import { existsSync } from 'node:fs';
import { FORMATS, type Block } from '../data/formats';
import { pic, projectBySlug, type Lang, type T } from '../data/projects';
import { altOf } from './captions';
import { responsive, fixed } from './media';
import { qrSvg } from './qr';

export type RImg = { src: string; srcset: string; w: number; h: number; tall: boolean; thumb: string; alt: string };
type R<X> = X extends T ? string : X extends string | number | boolean ? X : X extends (infer U)[] ? R<U>[] : X extends object ? { [K in keyof X]: K extends 'img' ? RImg : R<X[K]> } : X;
export type RBlock = R<Block> & { svg?: string; poster?: string };

// Picture folders that are not named after their slug.
const FOLDER: Record<string, string> = { 'tesa-fighting-league': 'tesa' };

async function image(slug: string, name: string, lang: Lang): Promise<RImg> {
  const [folder, file] = name.includes('/') ? name.split('/') : [FOLDER[slug] ?? slug, name];
  const im = pic(folder, `${file}.webp`);
  const tall = im.height > im.width;
  const r = await responsive(im, tall ? [360, 720] : [640, 1280], 78);
  return { src: r.src, srcset: r.srcset, w: im.width, h: im.height, tall, thumb: await fixed(im, tall ? 160 : 320, 70), alt: altOf(projectBySlug(slug)!.name, im, lang) };
}

async function walk(v: unknown, slug: string, lang: Lang, key = ''): Promise<unknown> {
  if (Array.isArray(v)) return Promise.all(v.map((x) => walk(x, slug, lang)));
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    const keys = Object.keys(o);
    if (keys.length === 2 && 'fr' in o && 'en' in o) return o[lang];
    const out: Record<string, unknown> = {};
    for (const k of keys) out[k] = await walk(o[k], slug, lang, k);
    // a clip shows its poster (the .webp of the same name) until it plays
    if (typeof o.video === 'string') {
      const poster = o.video.replace(/\.mp4$/, '.webp');
      if (existsSync(`public${poster}`)) out.poster = poster;
    }
    return out;
  }
  if (key === 'img' && typeof v === 'string') return image(slug, v, lang);
  return v;
}

/** The blocks of a project in one language (the empty multilingual boards are left out). */
export async function blocksOf(slug: string, lang: Lang): Promise<RBlock[]> {
  const list = (FORMATS[slug] ?? []).filter((b) => b.kind !== 'langs' || b.shots.length > 0);
  const out = (await walk(list, slug, lang)) as RBlock[];
  for (const b of out) if (b.kind === 'qr') b.svg = qrSvg(b.url, b.text);
  return out;
}
