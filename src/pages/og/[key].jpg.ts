// Open Graph cards (1200×630 JPEG) rendered at build time: one per project plus the FR / EN home cards.
import type { APIRoute, GetStaticPaths } from 'astro';
import type { ImageMetadata } from 'astro';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { projects, type Lang, type Project } from '../../data/projects';
import { person, t } from '../../i18n';

const W = 1200, H = 630;
const ROOT = process.cwd();
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Source file on disk for an imported image. `fsPath` first: reading `img.src` at build time tells Astro
 * the original is used on the site, and it would then ship every full-size source next to the resized copies.
 */
function fileOf(img: ImageMetadata, slug?: string): string {
  const fsPath = (img as ImageMetadata & { fsPath?: string }).fsPath?.split('?')[0];
  if (fsPath && fs.existsSync(fsPath)) return fsPath;
  const dev = decodeURIComponent(img.src).match(/\/@fs(\/[^?]+)/);
  if (dev) return dev[1];
  const base = path.basename(img.src).split('.')[0];
  const projDir = path.join(ROOT, 'src/assets/projects');
  const dirs = slug
    ? [path.join(projDir, slug), ...fs.readdirSync(projDir).filter((d) => d !== slug).map((d) => path.join(projDir, d))]
    : [path.join(ROOT, 'src/assets/me')];
  for (const d of dirs) for (const ext of ['webp', 'jpg', 'jpeg', 'png']) { const f = path.join(d, `${base}.${ext}`); if (fs.existsSync(f)) return f; }
  throw new Error(`OG: source introuvable pour ${img.src}`);
}

function wrap(text: string, max: number, lines: number) {
  const words = text.split(/\s+/); const out: string[] = []; let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > max) { out.push(cur.trim()); cur = w; if (out.length === lines) break; } else cur += ' ' + w;
  }
  if (out.length < lines && cur.trim()) out.push(cur.trim());
  if (out.length === lines && words.join(' ').length > out.join(' ').length) out[lines - 1] = out[lines - 1].replace(/[\s,;:.]*\S*$/, '') + '…';
  return out;
}

const rounded = (w: number, h: number, r: number) => Buffer.from(`<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${r}" ry="${r}"/></svg>`);
async function roundedImage(file: string, w: number, h: number, r: number, fit: 'cover' | 'contain' = 'cover') {
  return sharp(file).resize(w, h, { fit, position: 'top' }).composite([{ input: rounded(w, h, r), blend: 'dest-in' }]).png().toBuffer();
}

const FONT = 'font-family="Helvetica Neue, Helvetica, Arial, sans-serif"';
/** Width in pixels of a line of text once drawn. */
async function inkWidth(text: string, size: number, weight: number, spacing = 0) {
  const svg = `<svg width="2400" height="140" xmlns="http://www.w3.org/2000/svg" ${FONT}><text x="20" y="100" fill="#fff" font-size="${size}" letter-spacing="${spacing}" font-weight="${weight}">${esc(text)}</text></svg>`;
  return (await sharp(Buffer.from(svg)).trim().toBuffer({ resolveWithObject: true })).info.width;
}

/** The line above the title: on one line if it stays readable left of the picture, else on two. */
async function kickerLines(text: string, room: number) {
  const fit = (w: number, size: number) => Math.min(size, Math.floor((size * room * 10) / w) / 10);
  const one = fit(await inkWidth(text, 20, 500, 3), 20);
  if (one >= 16.5) return { size: one, lines: [text] };
  const words = text.split(' ');
  const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')])
    .filter(([, b]) => !/^[·:]/.test(b)); // no line starts with a separator
  const lines = cuts.sort((x, y) => Math.max(x[0].length, x[1].length) - Math.max(y[0].length, y[1].length))[0];
  const widest = Math.max(...(await Promise.all(lines.map((l) => inkWidth(l, 17, 500, 2.55)))));
  return { size: fit(widest, 17), lines };
}

/** `room`: the width left for the kicker and the title, before the picture on the right. */
async function card(opts: { bgFile: string; accent: string; title: string; kicker: string; lines: string[]; footer: string; room: number; art: { input: Buffer; left: number; top: number }[]; icon?: string }) {
  const kicker = await kickerLines(opts.kicker.toUpperCase(), opts.room);
  const base = opts.title.length > 18 ? 58 : 70;
  const titleSize = Math.min(base, Math.floor((base * opts.room) / (await inkWidth(opts.title, base, 300))));
  const bg = await sharp(opts.bgFile).resize(W, H, { fit: 'cover' }).blur(38).modulate({ brightness: 0.45, saturation: 1.3 }).toBuffer();
  const text = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="l" x1="0" x2="1"><stop offset="0" stop-color="#03050c" stop-opacity=".92"/><stop offset=".55" stop-color="#03050c" stop-opacity=".55"/><stop offset="1" stop-color="#03050c" stop-opacity="0"/></linearGradient>
      <radialGradient id="g" cx=".8" cy=".45" r=".6"><stop offset="0" stop-color="${opts.accent}" stop-opacity=".45"/><stop offset="1" stop-color="${opts.accent}" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#g)"/><rect width="${W}" height="${H}" fill="url(#l)"/>
  </svg>`);
  const words = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" ${FONT}>
    ${kicker.lines.map((l, i) => `<text x="64" y="${(opts.icon ? 214 : 150) + (kicker.lines.length > 1 ? i * 23 - 22 : 0)}" fill="#c9d4ee" font-size="${kicker.size}" letter-spacing="${kicker.size * 0.15}" font-weight="500">${esc(l)}</text>`).join('')}
    <text x="62" y="${opts.icon ? 292 : 228}" fill="#ffffff" font-size="${titleSize}" font-weight="300">${esc(opts.title)}</text>
    ${opts.lines.map((l, i) => `<text x="64" y="${(opts.icon ? 352 : 290) + i * 38}" fill="#dfe5f2" font-size="27" font-weight="300">${esc(l)}</text>`).join('')}
    <rect x="64" y="${H - 92}" width="48" height="4" rx="2" fill="${opts.accent}"/>
    <text x="64" y="${H - 54}" fill="#ffffff" font-size="22" font-weight="500">${esc(opts.footer)}</text>
  </svg>`);
  const layers: sharp.OverlayOptions[] = [{ input: text }, ...opts.art];
  if (opts.icon) layers.push({ input: await roundedImage(opts.icon, 104, 104, 24), left: 64, top: 64 });
  layers.push({ input: words });
  return sharp(bg).composite(layers).png({ compressionLevel: 9 }).toBuffer();
}

async function projectCard(p: Project, lang: Lang) {
  const u = t(lang);
  const shots = p.hero.map((h) => fileOf(h, p.slug));
  const art: { input: Buffer; left: number; top: number }[] = [];
  const mockup = p.shape === 'portrait' && p.hero[0] && p.hero[0].width > p.hero[0].height;
  if (p.shape === 'portrait' && !mockup) {
    const [a, b] = shots;
    if (b) art.push({ input: await roundedImage(b, 214, 464, 30), left: 760, top: 104 });
    if (a) art.push({ input: await roundedImage(a, 240, 520, 32), left: 900, top: 56 });
  } else if (shots[0]) {
    art.push({ input: await roundedImage(shots[0], 560, p.shape === 'tv' ? 315 : 350, 18), left: 600, top: p.shape === 'tv' ? 158 : 140 });
  }
  return card({
    bgFile: shots[0] ?? fileOf(p.icon, p.slug), accent: p.accent, title: p.name, kicker: `${p.category[lang]} · ${p.year}`,
    lines: wrap(p.tagline[lang], p.shape === 'portrait' && !mockup ? 40 : 30, 3), footer: `${person.name} · ${u.role}`, room: Math.min(...art.map((a) => a.left), W) - 64 - 24, art, icon: fileOf(p.icon, p.slug),
  });
}

/** The three systems of the site, drawn small (no screenshot): the console (2026), Windows (XP 2005 to 11 2021), macOS Big Sur (2021). */
const SW = 196, SH = 122;
const frame = (body: string, defs = '') => Buffer.from(`<svg width="${SW}" height="${SH}" xmlns="http://www.w3.org/2000/svg"><defs>${defs}<clipPath id="c"><rect width="${SW}" height="${SH}" rx="10"/></clipPath></defs><g clip-path="url(#c)">${body}</g><rect x=".75" y=".75" width="${SW - 1.5}" height="${SH - 1.5}" rx="9.5" fill="none" stroke="#ffffff" stroke-opacity=".35" stroke-width="1.5"/></svg>`);
async function systemScreens(lang: Lang) {
  const icons = await Promise.all(projects.filter((p) => !p.archived).slice(0, 5).map((p) => roundedImage(fileOf(p.icon, p.slug), 26, 26, 7)));
  const consoleBase = await sharp(frame(
    `<rect width="${SW}" height="${SH}" fill="url(#cb)"/><rect x="0" y="0" width="${SW}" height="12" fill="#000" opacity=".35"/><circle cx="12" cy="6" r="2.5" fill="#fff" opacity=".8"/><rect x="22" y="4" width="20" height="4" rx="2" fill="#fff" opacity=".7"/><rect x="48" y="4" width="16" height="4" rx="2" fill="#fff" opacity=".35"/><rect x="12" y="78" width="70" height="6" rx="3" fill="#fff" opacity=".9"/><rect x="12" y="90" width="48" height="4" rx="2" fill="#fff" opacity=".45"/><rect x="12" y="100" width="34" height="11" rx="5.5" fill="#fff"/>`,
    '<linearGradient id="cb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#14306a"/><stop offset=".6" stop-color="#0a1330"/><stop offset="1" stop-color="#04060f"/></linearGradient>',
  )).composite(icons.map((input, i) => ({ input, left: 12 + i * 32, top: 26 + (i === 0 ? 0 : 3) }))).png().toBuffer();
  const xp = frame(
    `<rect width="${SW}" height="${SH}" fill="url(#sky)"/><ellipse cx="50" cy="26" rx="30" ry="8" fill="#fff" opacity=".75"/><ellipse cx="140" cy="18" rx="24" ry="6" fill="#fff" opacity=".6"/><path d="M0 78C50 58 120 56 196 74V122H0Z" fill="url(#hill)"/><rect x="60" y="22" width="92" height="58" rx="3" fill="#ece9d8"/><rect x="60" y="22" width="92" height="10" rx="3" fill="#0a58e0"/><rect x="60" y="32" width="24" height="48" fill="#6b8fe0"/><rect x="90" y="38" width="10" height="10" rx="2" fill="#f2c94c"/><rect x="106" y="38" width="10" height="10" rx="2" fill="#f2c94c"/><rect x="122" y="38" width="10" height="10" rx="2" fill="#f2c94c"/><rect x="0" y="111" width="${SW}" height="11" fill="#245edb"/><rect x="0" y="111" width="40" height="11" rx="0" fill="#3c9a2a"/><text x="8" y="119.5" font-family="Trebuchet MS, Arial" font-size="8" font-style="italic" font-weight="700" fill="#fff">start</text>`,
    '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f6fd8"/><stop offset="1" stop-color="#a9d2f6"/></linearGradient><linearGradient id="hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fb33a"/><stop offset="1" stop-color="#2f7d1a"/></linearGradient>',
  );
  const mac = frame(
    `<rect width="${SW}" height="${SH}" fill="url(#mb)"/><ellipse cx="70" cy="80" rx="80" ry="22" fill="#ff76d6" opacity=".45" filter="url(#bl)"/><ellipse cx="130" cy="58" rx="70" ry="18" fill="#9660ff" opacity=".6" filter="url(#bl)"/><rect x="0" y="0" width="${SW}" height="9" fill="#f0f0f0" opacity=".92"/><path d="M8 2.2c.9-.6 2-.1 2 .1-.8.6-.8 1.9.1 2.4-.4 1-.9 1.7-1.5 1.7-.4 0-.6-.2-1-.2s-.6.2-1 .2c-.7 0-1.6-1.4-1.6-2.7 0-1.6 1.6-2 2.4-1.5z" fill="#333"/><rect x="16" y="3" width="16" height="3" rx="1.5" fill="#333" opacity=".8"/><rect x="36" y="3" width="12" height="3" rx="1.5" fill="#333" opacity=".45"/><rect x="40" y="104" width="116" height="12" rx="2" fill="#fff" opacity=".35"/>${['#4aa3ff', '#2b2f36', '#e9eef5', '#111', '#3da543', '#9aa1a9'].map((c, i) => `<rect x="${46 + i * 18}" y="98" width="14" height="14" rx="3.5" fill="${c}"/>`).join('')}<rect x="54" y="26" width="88" height="56" rx="4" fill="#e8e8e8"/><rect x="54" y="26" width="88" height="9" rx="4" fill="#c6c6c6"/><circle cx="60" cy="30.5" r="2" fill="#e0443a"/><circle cx="66" cy="30.5" r="2" fill="#e5a417"/><circle cx="72" cy="30.5" r="2" fill="#4caa2b"/><rect x="62" y="44" width="72" height="30" rx="2" fill="#203a6a"/>`,
    '<linearGradient id="mb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#04051a"/><stop offset=".5" stop-color="#1c0f4a"/><stop offset="1" stop-color="#2b1058"/></linearGradient><filter id="bl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>',
  );
  const labels = lang === 'fr' ? ['MMC Console · 2026', 'Windows · 2005–2021', 'macOS Big Sur · 2021'] : ['MMC Console · 2026', 'Windows · 2005–2021', 'macOS Big Sur · 2021'];
  const top = 362;
  const caption = Buffer.from(`<svg width="${SW * 3 + 32}" height="30" xmlns="http://www.w3.org/2000/svg" font-family="Helvetica Neue, Helvetica, Arial, sans-serif">${labels.map((l, i) => `<text x="${i * (SW + 16) + SW / 2}" y="20" fill="#dfe5f2" font-size="16" text-anchor="middle">${esc(l)}</text>`).join('')}</svg>`);
  return [
    ...[consoleBase, xp, mac].map((input, i) => ({ input, left: 64 + i * (SW + 16), top })),
    { input: caption, left: 64, top: top + SH + 4 },
  ];
}

async function homeCard(lang: Lang) {
  const u = t(lang);
  const photo = path.join(ROOT, 'src/assets/me/melek.jpg');
  const art: { input: Buffer; left: number; top: number }[] = [{ input: await roundedImage(photo, 330, 412, 30), left: 806, top: 72 }, ...(await systemScreens(lang))];
  return card({
    bgFile: fileOf(projects[0].hero[0], projects[0].slug), accent: '#7aa7ff', title: person.name, kicker: u.role,
    lines: wrap(lang === 'fr' ? `The Landlord (146 000+ utilisateurs) et ${projects.length} projets, à parcourir sur trois systèmes` : `The Landlord (146,000+ users) and ${projects.length} projects, to browse on three systems`, 46, 2),
    footer: lang === 'fr' ? 'Portfolio · une console, Windows de XP à 11 et macOS Big Sur' : 'Portfolio · a console, Windows from XP to 11 and macOS Big Sur', room: 806 - 64 - 24, art,
  });
}

export const getStaticPaths: GetStaticPaths = () => [
  { params: { key: 'home-fr' } },
  { params: { key: 'home-en' } },
  ...projects.map((p) => ({ params: { key: p.slug } })),
  ...projects.map((p) => ({ params: { key: `en-${p.slug}` } })),
];

export const GET: APIRoute = async ({ params }) => {
  const key = String(params.key);
  const en = key.startsWith('en-') && !projects.some((p) => p.slug === key);
  const slug = en ? key.slice(3) : key;
  const png = key.startsWith('home-') ?await homeCard(key.slice(5) as Lang) : await projectCard(projects.find((p) => p.slug === slug)!, en ? 'en' : 'fr');
  // Share cards ship as JPEG: about a fifth of the PNG weight, so chat apps keep showing the preview.
  // No overshoot deringing: it drew small dashes on the bars of the white letters (T, E, F, R).
  const jpg = await sharp(png).flatten({ background: '#05070c' }).jpeg({ quality: 82, mozjpeg: true, overshootDeringing: false, chromaSubsampling: '4:4:4' }).toBuffer();
  return new Response(new Uint8Array(jpg), { headers: { 'Content-Type': 'image/jpeg' } });
};
