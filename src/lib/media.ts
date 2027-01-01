import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';
import type { Project } from '../data/projects';

/** Responsive WebP for one image: src (largest asked width that the file can give) + srcset. */
export async function responsive(img: ImageMetadata, widths: number[], quality = 78) {
  const usable = widths.filter((w) => w <= img.width);
  const ws = usable.length ? usable : [img.width];
  const out = await getImage({ src: img, widths: ws, format: 'webp', quality });
  return { src: out.src, srcset: out.srcSet.attribute, width: img.width, height: img.height };
}

export async function fixed(img: ImageMetadata, width: number, quality = 78) {
  const out = await getImage({ src: img, width: Math.min(width, img.width), format: 'webp', quality });
  return out.src;
}

/** How the key art is composed: phone projects whose hero is already a landscape mockup get one large image. */
export const showShape = (p: Project) =>
  p.shape === 'portrait' && p.hero[0] && p.hero[0].width > p.hero[0].height ? 'mockup' : p.shape;

/** `from`: the picture itself, to find its description (src/lib/captions.ts). */
export type Shot = { src: string; srcset: string; width: number; height: number; from: ImageMetadata };

/** Everything the console needs for one project: tile, blurred backdrop, key-art screens, card. */
export async function stageMedia(p: Project) {
  const bgSource = p.hero[0] ?? p.icon;
  const shape = showShape(p);
  const showSource = shape === 'portrait' ? p.hero.slice(0, 3) : shape === 'logo' ? [p.icon] : p.hero.slice(0, shape === 'landscape' ? 2 : 1);
  const showWidths = shape === 'portrait' ? [360, 560] : [800, 1400, 1900];
  const shows: Shot[] = [];
  for (const [i, img] of showSource.entries()) {
    shows.push({ ...(await responsive(img, shape === 'landscape' && i === 1 ? [480, 860] : showWidths)), from: img });
  }
  return {
    tile: await fixed(p.icon, 300),
    tileSmall: await fixed(p.icon, 160),
    bg: await fixed(bgSource, 96, 50),
    card: await fixed(p.hero[0] ?? p.icon, 720, 72),
    shows,
  };
}
