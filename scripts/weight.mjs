// Weight cap per page, measured on the build (dist/): what a page loads before anyone touches it.
// Counted: the HTML, its stylesheets, its scripts and their static imports, preloads, images that are not lazy,
// video posters and autoplaying videos. Not counted: what loads on demand (trailers, galleries, the systems
// XP and Mac, dynamic imports), because a visitor asks for it.
//   node scripts/weight.mjs          → the 10 heaviest pages, exit 1 if one is over the cap
//   node scripts/weight.mjs --all    → every page
import fs from 'node:fs';
import path from 'node:path';

const DIST = path.resolve('dist');
const CAP = 1.5 * 1024 * 1024; // 1.5 MB before any interaction
const all = process.argv.includes('--all');

const size = (url) => {
  const f = path.join(DIST, decodeURIComponent(url.split(/[?#]/)[0]));
  try { return fs.statSync(f).size; } catch { return 0; }
};
const jsCache = new Map();
function jsTree(url, seen) {
  if (seen.has(url)) return 0;
  seen.add(url);
  const f = path.join(DIST, url);
  let src = '';
  try { src = fs.readFileSync(f, 'utf8'); } catch { return 0; }
  let total = src.length;
  // static imports only: `import "./x.js"`, `from "./x.js"` (dynamic `import("./x.js")` is on demand)
  for (const m of src.matchAll(/(?:^|[;\s}])(?:import|from)\s*["']([^"']+\.js)["']/g)) {
    const next = path.posix.join(path.posix.dirname(url), m[1]);
    total += jsTree(next, seen);
  }
  return total;
}

function pages(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    // media/ holds the files, plus the English Media page (media/index.html): only that page is a page.
    if (d.isDirectory()) return d.name === '_astro' ? [] : d.name === 'media' && dir === DIST ? (fs.existsSync(path.join(p, 'index.html')) ? [path.join(p, 'index.html')] : []) : pages(p);
    return d.name.endsWith('.html') ? [p] : [];
  });
}

const rows = pages(DIST).map((file) => {
  const html = fs.readFileSync(file, 'utf8');
  const parts = { html: html.length, css: 0, js: 0, img: 0, video: 0 };
  const seenJs = new Set();
  const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
  for (const [tag] of html.matchAll(/<link\b[^>]*>/g)) {
    const rel = attr(tag, 'rel'), href = attr(tag, 'href');
    if (!href || /^https?:/.test(href)) continue;
    if (rel === 'stylesheet') parts.css += size(href);
    else if (rel === 'modulepreload') parts.js += jsTree(href, seenJs);
    else if (rel === 'preload') parts.img += size(href);
  }
  for (const [tag] of html.matchAll(/<script\b[^>]*\ssrc="([^"]+)"[^>]*>/g)) {
    const src = attr(tag, 'src');
    if (src && !/^https?:/.test(src)) parts.js += jsTree(src, seenJs);
  }
  for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) {
    if (/\sloading="lazy"/.test(tag)) continue;
    const src = attr(tag, 'src');
    if (src && src.startsWith('/')) parts.img += size(src);
  }
  for (const [tag] of html.matchAll(/<video\b[^>]*>/g)) {
    const poster = attr(tag, 'poster');
    if (poster) parts.img += size(poster);
    const src = attr(tag, 'src');
    if (src && /\sautoplay/.test(tag) && !/preload="none"/.test(tag)) parts.video += size(src);
  }
  const total = Object.values(parts).reduce((a, b) => a + b, 0);
  return { page: '/' + path.relative(DIST, file).replace(/index\.html$/, ''), total, ...parts };
}).sort((a, b) => b.total - a.total);

const kb = (n) => `${(n / 1024).toFixed(0)} k`.padStart(7);
const shown = all ? rows : rows.slice(0, 10);
console.log(`page${' '.repeat(42)}total     html     css      js     img   video`);
for (const r of shown) console.log(`${r.page.padEnd(46)}${kb(r.total)}${kb(r.html)}${kb(r.css)}${kb(r.js)}${kb(r.img)}${kb(r.video)}`);
const over = rows.filter((r) => r.total > CAP);
console.log(`\n${rows.length} pages · cap ${(CAP / 1048576).toFixed(1)} MB before any interaction · ${over.length ? `${over.length} over: ${over.map((r) => r.page).join(', ')}` : 'all under'}`);
process.exit(over.length ? 1 : 0);
