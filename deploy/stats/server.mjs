// mmc-stats: the site's own audience measurement, described to visitors in the terms (/cgu/, /terms/).
// One small Node process on the VPS, no dependency, behind Caddy:
//   POST /api/p            the page's beacon (src/scripts/stats.ts): views, engaged time, a few named events
//   GET  /ops/api/summary  the private dashboard's numbers (/ops/, Caddy asks for the password before proxying here)
// Counting real visitors only, so the numbers are not inflated:
//   - robots never get in: no JavaScript, no beacon; those that run it are turned away by their user agent (counted
//     apart, as « robots écartés ») or by navigator.webdriver (the page does not send at all);
//   - a visit counts once the visitor has touched the page (click, tap, key, scroll) or stayed 10 s on it; the rest are
//     « passages éclair » (prerenders, a tab opened and closed), shown apart, never in the totals;
//   - a page seen again in the same visit (reload, a window brought back to the front) counts once;
//   - the studio keeps one address: a project, the library, the contact… opened in it counts as a page would (viewOf);
//   - the owner's devices send nothing (the dashboard marks them), nor do visitors who opted out or send GPC.
// Stored: one JSON line per event, by UTC day, in DATA_DIR. Never stored: the IP address (only held in memory, for rate
// limits and a per-day hash when the browser keeps no id), the raw user agent (only browser / system / device kind).
// Files older than 25 months are deleted.
import http from 'node:http';
import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.env.PORT) || 3410;
const HOST = process.env.HOST || '127.0.0.1';
const DATA = process.env.DATA_DIR || path.resolve('stats-data');
const ORIGINS = (process.env.ORIGINS || 'https://mohamedmelekchtourou.com').split(',').map((s) => s.trim()).filter(Boolean);
const OWN_HOSTS = ORIGINS.map((o) => { try { return new URL(o).hostname; } catch { return ''; } }).concat(['www.mohamedmelekchtourou.com', 'ps5.mohamedmelekchtourou.com']);
// local tests only: a user agent to let through anyway (the Claude app's own browser says « Claude/… » and is an AI)
const ALLOW_UA = process.env.ALLOW_UA ? new RegExp(process.env.ALLOW_UA) : null;
const KEEP_DAYS = 760; // 25 months
const HUMAN_MS = 10_000; // a visit without any touch counts from 10 s on the page
const LIVE_MS = 5 * 60_000;
const DAY = 86_400_000;

fs.mkdirSync(DATA, { recursive: true });

// ---------------------------------------------------------------- user agent → kinds (the raw string is never kept)
const BOT = /bot\b|bot\/|crawl|spider|slurp|scrape|preview|facebookexternalhit|facebookcatalog|embedly|quora link|outbrain|pinterest|vkshare|w3c_validator|whatsapp|telegram|discord|slack|skype|headless|phantom|puppeteer|playwright|selenium|webdriver|lighthouse|pagespeed|chrome-lighthouse|gtmetrix|pingdom|uptime|statuscake|monitor|curl|wget|python|httpclient|okhttp|axios|node-fetch|undici|go-http|java\/|libwww|scrapy|gptbot|chatgpt|oai-searchbot|claude|anthropic|perplexity|bytespider|ahrefs|semrush|mj12|dotbot|petalbot|yandex|baidu|duckduckbot|applebot|amazonbot|google-inspectiontool|googleother|bingpreview|mediapartners|adsbot|feedfetcher|validator|crawler|archive\.org|ia_archiver|censys|zgrab|masscan|nmap|nuclei/i;
const botKind = (ua) => {
  const m = BOT.exec(ua);
  if (!m) return !ua || ua.length < 20 ? 'autres robots' : null;
  const w = m[0].toLowerCase();
  if (/google|bing|yandex|baidu|duckduck|applebot|petal|slurp|mediapartners|adsbot|feedfetcher/.test(ua.toLowerCase())) return 'moteurs';
  if (/gpt|chatgpt|oai|claude|anthropic|perplexity|bytespider|amazonbot/.test(w)) return 'IA';
  if (/whatsapp|telegram|discord|slack|skype|facebook|pinterest|embedly|vkshare|quora|outbrain|preview/.test(w)) return 'aperçus de lien';
  if (/headless|phantom|puppeteer|playwright|selenium|webdriver|lighthouse|pagespeed|gtmetrix/.test(w)) return 'navigateurs automatisés';
  return 'autres robots';
};
function parseUa(ua, touch) {
  const os = /iPhone|iPod/.test(ua) ? 'iOS' : /iPad/.test(ua) ? 'iPadOS' : /Android/.test(ua) ? 'Android' : /Windows NT/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'ChromeOS' : /Mac OS X|Macintosh/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Autre';
  const br = /FBAN|FBAV|FB_IAB/.test(ua) ? 'Facebook (app)' : /Instagram/.test(ua) ? 'Instagram (app)' : /LinkedInApp/.test(ua) ? 'LinkedIn (app)' : /Snapchat/.test(ua) ? 'Snapchat (app)' : /TikTok|musical_ly|BytedanceWebview/.test(ua) ? 'TikTok (app)'
    : /Edg(A|iOS)?\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /YaBrowser/.test(ua) ? 'Yandex' : /Firefox|FxiOS/.test(ua) ? 'Firefox'
    : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Autre';
  // an iPad says it is a Mac: the touch points give it away
  const ipad = os === 'macOS' && touch > 1;
  const dev = ipad || os === 'iPadOS' || /Tablet|(Android(?!.*Mobile))/.test(ua) ? 'Tablette' : /Mobi|iPhone|iPod|Android/.test(ua) ? 'Téléphone' : 'Ordinateur';
  return { b: br, o: ipad ? 'iPadOS' : os, d: dev };
}

// ---------------------------------------------------------------- validation (nothing free-form gets stored)
const SYS = new Set(['studio', 'console', 'xp', 'vista', 'seven', 'eleven', 'mac']);
const PROFILES = new Set(['recruiter', 'client', 'dev', 'player', 'admin']);
const NAMES = new Set(['switch', 'open', 'profile', 'out', 'play', 'back', 'desk', 'ready']);
// the studio: its views, the gestures on the desk, how the desk is drawn
const VIEWS = new Set(['desk', 'sheet', 'tour', 'media', 'library', 'wallpapers', 'about', 'contact', 'help', 'system']);
const GESTURES = new Set(['turn', 'zoom', 'sound', 'search', 'beat']);
const DRAWN = new Set(['3d', 'image']);
const ID = /^[a-z0-9]{8,24}$/;
const str = (v, re, max = 80) => (typeof v === 'string' && v.length <= max && re.test(v) ? v : undefined);
const int = (v, lo, hi) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : undefined);
const cleanPath = (p) => {
  if (typeof p !== 'string') return undefined;
  p = p.split(/[?#]/)[0].replace(/\/index\.html$/, '/').toLowerCase();
  return p.length <= 160 && /^\/[a-z0-9\-_./]*$/.test(p) ? p : undefined;
};
const cleanHost = (h) => { const s = str(h, /^[a-z0-9.-]+$/i, 100)?.toLowerCase().replace(/^www\.|^m\.|^l\./, ''); return s && !OWN_HOSTS.includes(s) && !OWN_HOSTS.includes(`www.${s}`) ? s : undefined; };
const tokenRe = /^[\w.+\- ]{1,40}$/;
const argRe = /^[a-z0-9\-_.:/@]{1,80}$/i;

function normalize(e) {
  if (!e || typeof e !== 'object') return null;
  const p = cleanPath(e.p);
  const sys = SYS.has(e.sys) ? e.sys : undefined;
  if (e.k === 'v') {
    if (!p) return null;
    const u = e.u && typeof e.u === 'object' ? { s: str(e.u.s, tokenRe), m: str(e.u.m, tokenRe), c: str(e.u.c, tokenRe) } : undefined;
    return {
      k: 'v', p, sys: sys ?? 'console',
      l: e.l === 'en' ? 'en' : 'fr',
      pr: PROFILES.has(e.pr) ? e.pr : undefined,
      r: cleanHost(e.r),
      u: u && (u.s || u.m || u.c) ? u : undefined,
      tz: str(e.tz, /^[A-Za-z_]+(?:\/[A-Za-z0-9_+\-]+){0,2}$/, 40),
      bl: str(e.bl, /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,4})?$/, 12),
      sw: int(e.sw, 0, 10000), sh: int(e.sh, 0, 10000),
      n: e.n === 1 ? 1 : undefined,
      f: e.f === 1 ? 1 : undefined, // a system running inside a screen of the studio
    };
  }
  if (e.k === 'e') {
    const ms = int(e.ms, 0, 15 * 60_000);
    const where = { f: e.f === 1 ? 1 : undefined, a: VIEWS.has(e.a) ? e.a : undefined, b: str(e.b, argRe) };
    if (!p || !ms) return e.i === 1 && p ? { k: 'e', p, sys: sys ?? 'console', ms: 0, i: 1, ...where } : null;
    return { k: 'e', p, sys: sys ?? 'console', ms, i: e.i === 1 ? 1 : undefined, ...where };
  }
  if (e.k === 'x') {
    if (!NAMES.has(e.n)) return null;
    const a = str(e.a, argRe), b = str(e.b, argRe), c = str(e.c, argRe);
    if ((e.n === 'switch' || e.n === 'back') && !SYS.has(a)) return null;
    if (e.n === 'desk' && !GESTURES.has(a)) return null;
    if (e.n === 'ready') return DRAWN.has(a) ? { k: 'x', n: 'ready', a, ms: int(Number(b) || NaN, 0, 120_000), p, sys } : null;
    if (e.n === 'profile' && !PROFILES.has(a)) return null;
    if (!a) return null;
    return { k: 'x', n: e.n, a, b, c, p, sys };
  }
  return null;
}

// ---------------------------------------------------------------- storage: one JSON line per event, by UTC day
const dayOf = (t) => new Date(t).toISOString().slice(0, 10);
const fileOf = (d) => path.join(DATA, `${d}.jsonl`);
function append(lines) {
  if (!lines.length) return;
  const d = dayOf(lines[0].t);
  fs.appendFileSync(fileOf(d), lines.map((l) => JSON.stringify(l)).join('\n') + '\n');
}
const cache = new Map(); // past days never change: parsed once (today and the days to come are read each time)
function readDay(d) {
  const past = d < dayOf(Date.now());
  if (past && cache.has(d)) return cache.get(d);
  let rows = [];
  try {
    rows = fs.readFileSync(fileOf(d), 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  } catch {}
  if (past) { cache.set(d, rows); if (cache.size > 900) cache.delete(cache.keys().next().value); }
  return rows;
}
function purge() {
  const limit = dayOf(Date.now() - KEEP_DAYS * DAY);
  for (const f of fs.readdirSync(DATA)) {
    const m = /^(\d{4}-\d{2}-\d{2})\.jsonl$/.exec(f);
    if (m && m[1] < limit) { fs.rmSync(path.join(DATA, f)); cache.delete(m[1]); }
  }
}

// ---------------------------------------------------------------- memory only: rate limits, the day's salt
const hits = new Map(); // ip -> { n, since, sessions:Set }
const salts = new Map(); // day -> salt
const saltOf = (d) => { if (!salts.has(d)) { salts.clear(); salts.set(d, randomBytes(16).toString('hex')); } return salts.get(d); };
function allowed(ip, sid) {
  const now = Date.now();
  let h = hits.get(ip);
  if (!h || now - h.since > 10 * 60_000) { h = { n: 0, since: now, sessions: h && now - h.since < DAY ? h.sessions : new Set() }; hits.set(ip, h); }
  h.n++;
  if (h.n > 300) return false; // 300 beacons in 10 minutes from one address: not a person
  if (!h.sessions.has(sid)) { if (h.sessions.size >= 60) return false; h.sessions.add(sid); }
  return true;
}
setInterval(() => { const now = Date.now(); for (const [ip, h] of hits) if (now - h.since > DAY) hits.delete(ip); }, 60 * 60_000).unref();

// ---------------------------------------------------------------- the beacon
function collect(req, body) {
  const origin = req.headers.origin;
  if (!origin || !ORIGINS.includes(origin)) return 403;
  let data;
  try { data = JSON.parse(body); } catch { return 400; }
  const ua = String(req.headers['user-agent'] || '');
  const now = Date.now();
  const bot = ALLOW_UA?.test(ua) ? null : botKind(ua);
  if (bot) { append([{ t: now, k: 'b', c: bot }]); return 204; }
  const sid = str(data?.s, ID);
  if (!sid || !Array.isArray(data.e) || data.e.length > 60) return 400;
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (!allowed(ip, sid)) return 429;
  const vid = str(data.v, ID) ?? `h${createHash('sha256').update(saltOf(dayOf(now)) + ip + ua).digest('hex').slice(0, 15)}`;
  const kinds = parseUa(ua, int(data.tp, 0, 20) ?? 0);
  const out = [];
  for (const raw of data.e) {
    const e = normalize(raw);
    if (!e) continue;
    const line = { t: now, v: vid, s: sid, ...e };
    if (e.k === 'v') Object.assign(line, kinds);
    out.push(line);
  }
  append(out);
  return 204;
}

// ---------------------------------------------------------------- the dashboard's numbers
const SOURCES = [
  [/(^|\.)google\./, 'Google'], [/(^|\.)bing\.com$/, 'Bing'], [/duckduckgo/, 'DuckDuckGo'], [/(^|\.)yahoo\./, 'Yahoo'], [/ecosia/, 'Ecosia'], [/qwant/, 'Qwant'], [/yandex/, 'Yandex'],
  [/linkedin\.com$|lnkd\.in$/, 'LinkedIn'], [/github\.com$/, 'GitHub'], [/facebook\.com$|fb\.me$/, 'Facebook'], [/instagram\.com$/, 'Instagram'], [/^t\.co$|twitter\.com$|^x\.com$/, 'X / Twitter'],
  [/(^|\.)reddit\.com$|^redd\.it$/, 'Reddit'], [/^news\.ycombinator\.com$/, 'Hacker News'], [/producthunt\.com$/, 'Product Hunt'], [/(^|\.)dev\.to$/, 'DEV'],
  [/whatsapp|wa\.me/, 'WhatsApp'], [/chatgpt\.com$|openai\.com$/, 'ChatGPT'], [/perplexity/, 'Perplexity'], [/claude\.ai$/, 'Claude'], [/gemini\.google/, 'Gemini'],
  [/malt\.|welcometothejungle|indeed|hellowork|apec\.fr/, null],
];
const sourceOf = (h) => { if (!h) return 'Direct'; for (const [re, name] of SOURCES) if (re.test(h)) return name ?? h; return h; };

function fmtParts(tz) {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', weekday: 'short', hourCycle: 'h23' });
  const DOW = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
  return (t) => {
    const o = {};
    for (const x of f.formatToParts(t)) o[x.type] = x.value;
    return { day: `${o.year}-${o.month}-${o.day}`, hour: Number(o.hour) % 24, dow: DOW[o.weekday] ?? 0 };
  };
}
const inc = (m, k, by = 1) => m.set(k, (m.get(k) || 0) + by);
const median = (a) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); const i = s.length >> 1; return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2; };

/** What a moment or some time spent in the studio belongs to, written like a page: « studio:sheet:the-landlord ». The tabs
 *  of a project are part of it. Nothing for the desk itself, nor for the other systems. */
const viewOf = (e) => {
  if (e.sys !== 'studio' || !e.a || e.a === 'desk' || e.a === 'system' || !VIEWS.has(e.a) || (e.k === 'x' && e.n !== 'open')) return undefined;
  return ['sheet', 'tour', 'media'].includes(e.a) ? `studio:sheet:${e.b}` : e.a === 'wallpapers' ? 'studio:wallpapers' : `studio:${e.a}`;
};
const CONTACT = /^(email|mailcopy|phone|whatsapp|linkedin|cv:.*)$/;

/** The studio alone: how far its visitors go, what they use to open things, what they look at. Real visits only. */
function studioOf(human) {
  const vis = new Set(), steps = { open: 0, project: 0, deeper: 0, contact: 0, fun: 0 }, ready = { solid: 0, flat: 0 }, times = [];
  const objects = new Map(), ways = new Map(), views = new Map(), walls = new Map(), gestures = new Map(), fun = new Map();
  const add = (m, k, s, ms) => { let r = m.get(k); if (!r) m.set(k, (r = { visits: new Set(), vis: new Set(), ms: 0 })); r.visits.add(s.s); r.vis.add(s.v); if (ms) r.ms += ms; return r; };
  let visits = 0, total = 0;
  for (const s of human) {
    if (!s.views.some((v) => v.sys === 'studio')) continue;
    visits++; vis.add(s.v);
    const here = s.x.filter((x) => x.sys === 'studio');
    const opened = here.filter((x) => x.n === 'open'), entered = here.filter((x) => x.n === 'switch');
    if (opened.length || entered.length) steps.open++;
    if (opened.some((x) => x.a === 'sheet' || x.a === 'tour' || x.a === 'media')) steps.project++;
    if (here.some((x) => (x.n === 'open' && (x.a === 'tour' || x.a === 'media')) || x.n === 'play')) steps.deeper++;
    if (s.x.some((x) => x.n === 'out' && CONTACT.test(x.a))) steps.contact++;
    if (entered.length) steps.fun++;
    for (const x of opened) {
      add(views, x.a, s);
      if (x.a === 'wallpapers' && x.b) add(walls, x.b, s);
      if (x.a === 'sheet' && x.c) inc(ways, x.c.split(':')[0]);
    }
    for (const x of [...opened.map((x) => x.c), ...entered.map((x) => x.b)]) if (x?.startsWith('object:')) add(objects, x.slice(7), s);
    for (const x of here) if (x.n === 'desk') add(gestures, x.a, s);
    const drawn = here.find((x) => x.n === 'ready');
    if (drawn) { ready[drawn.a === '3d' ? 'solid' : 'flat']++; if (drawn.ms) times.push(drawn.ms); }
    for (const x of entered) add(fun, x.a, s);
    for (const id of new Set(here.filter((x) => x.n === 'back').map((x) => x.a))) { const r = fun.get(id); if (r) r.back = (r.back || 0) + 1; }
    for (const e of s.eng) {
      if (e.sys === 'studio') { total += e.ms || 0; const r = e.a === 'desk' || !e.a ? add(views, 'desk', s) : views.get(e.a); if (r) r.ms += e.ms || 0; }
      else if (e.f) { const r = fun.get(e.sys); if (r) r.ms += e.ms || 0; }
    }
  }
  const rows = (m) => [...m].map(([k, r]) => ({ k, n: r.visits.size, visitors: r.vis.size, ms: r.ms, back: r.back || 0 })).sort((a, b) => b.n - a.n);
  return {
    visits, visitors: vis.size, ms: total, steps, ready: { ...ready, ms: median(times) },
    objects: rows(objects), ways: [...ways].sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ k, n })), views: rows(views), walls: rows(walls), gestures: rows(gestures), fun: rows(fun),
  };
}

function summary(from, to, tz) {
  const now = Date.now();
  const parts = fmtParts(tz);
  // the sessions that started in the range, with all their events (a visit can run past midnight)
  const events = [];
  for (let t = from - DAY; t <= to + DAY; t += DAY) for (const e of readDay(dayOf(t))) events.push(e);
  const todayRows = readDay(dayOf(now));
  events.sort((a, b) => a.t - b.t);
  const bots = new Map();
  const sessions = new Map();
  for (const e of events) {
    if (e.k === 'b') { if (e.t >= from && e.t <= to) inc(bots, e.c); continue; }
    let s = sessions.get(e.s);
    if (!s) sessions.set(e.s, (s = { s: e.s, v: e.v, t0: e.t, t1: e.t, views: [], eng: [], x: [], all: [], i: false, ms: 0, meta: null }));
    s.t1 = e.t;
    s.all.push(e);
    if (e.k === 'v') { s.views.push(e); s.meta ??= e; }
    else if (e.k === 'e') { s.eng.push(e); s.ms += e.ms || 0; if (e.i) s.i = true; }
    else if (e.k === 'x') s.x.push(e);
  }
  const all = [...sessions.values()].filter((s) => s.meta && s.t0 >= from && s.t0 <= to);
  const human = all.filter((s) => s.i || s.ms >= HUMAN_MS);
  const flash = all.length - human.length;

  const visitors = new Set(), fresh = new Set();
  const byDay = new Map(), hourly = to - from <= 2 * DAY;
  const pages = new Map(), systems = new Map(), profiles = new Map(), apps = new Map(), outs = new Map(), plays = new Map(), switches = new Map();
  const entries = new Map(), exits = new Map(), sources = new Map(), campaigns = new Map();
  const devices = new Map(), browsers = new Map(), oses = new Map(), screens = new Map(), zones = new Map(), langs = new Map(), blangs = new Map(), landing = new Map();
  const heat = Array.from({ length: 7 }, () => Array(24).fill(0));
  const engs = [];
  let views = 0, bounces = 0;
  const row = (m, k, init) => { let r = m.get(k); if (!r) m.set(k, (r = init())); return r; };

  for (const s of human) {
    const m = s.meta;
    visitors.add(s.v);
    if (s.views.some((v) => v.n === 1)) fresh.add(s.v);
    const when = parts(s.t0);
    const key = hourly ? `${when.day} ${String(when.hour).padStart(2, '0')}` : when.day;
    const d = row(byDay, key, () => ({ visits: 0, views: 0, vis: new Set() }));
    d.visits++; d.vis.add(s.v);
    heat[when.dow][when.hour]++;
    engs.push(s.ms);
    // pages: once per visit each, in the order first seen
    const seen = [];
    for (const v of s.views) if (!seen.includes(v.p)) seen.push(v.p);
    // and what was opened in the studio, which keeps its address
    const shown = new Set(seen);
    for (const x of s.x) { const p = viewOf(x); if (p) shown.add(p); }
    views += shown.size; d.views += shown.size;
    for (const p of shown) { const r = row(pages, p, () => ({ views: 0, vis: new Set(), ms: 0 })); r.views++; r.vis.add(s.v); }
    for (const e of s.eng) { const r = pages.get(viewOf(e) ?? e.p) ?? pages.get(e.p); if (r) r.ms += e.ms || 0; }
    inc(entries, seen[0]); inc(exits, seen[seen.length - 1]);
    // systems: each one this visit ran, its engaged time, the one it landed on
    const sysSeen = [...new Set(s.views.map((v) => v.sys))];
    for (const id of sysSeen) { const r = row(systems, id, () => ({ visits: 0, vis: new Set(), ms: 0, inside: 0 })); r.visits++; r.vis.add(s.v); if (s.views.some((v) => v.sys === id && v.f)) r.inside++; }
    for (const e of s.eng) { const r = systems.get(e.sys); if (r) r.ms += e.ms || 0; }
    inc(landing, m.sys);
    // the profile the visitor picked (or had picked before)
    const pick = [...s.x].reverse().find((x) => x.n === 'profile')?.a ?? [...s.views].reverse().find((v) => v.pr)?.pr ?? '';
    row(profiles, pick, () => new Set()).add(s.v);
    for (const x of s.x) {
      if (x.n === 'open' && x.sys !== 'studio') { const r = row(apps, `${x.sys ?? ''}|${x.a}`, () => ({ n: 0, vis: new Set() })); r.n++; r.vis.add(s.v); }
      if (x.n === 'out') { const r = row(outs, x.a, () => ({ n: 0, vis: new Set() })); r.n++; r.vis.add(s.v); }
      if (x.n === 'play') { const r = row(plays, x.a, () => ({ n: 0, vis: new Set(), trailers: 0 })); r.n++; r.vis.add(s.v); if (x.b !== 'clip') r.trailers++; }
      if (x.n === 'switch') inc(switches, `${x.sys ?? ''}>${x.a}`);
    }
    if (seen.length === 1 && s.ms < 30_000 && !s.x.some((x) => x.n === 'open' || x.n === 'switch')) bounces++;
    inc(sources, sourceOf(m.r));
    if (m.u?.s || m.u?.c) inc(campaigns, [m.u.s, m.u.m, m.u.c].filter(Boolean).join(' · '));
    inc(devices, m.d ?? 'Autre'); inc(browsers, m.b ?? 'Autre'); inc(oses, m.o ?? 'Autre');
    inc(screens, !m.sw ? '?' : m.sw < 480 ? '< 480 px' : m.sw < 1024 ? '480–1023 px' : m.sw < 1440 ? '1024–1439 px' : '≥ 1440 px');
    inc(zones, m.tz ?? '?'); inc(langs, m.l); inc(blangs, (m.bl ?? '?').slice(0, 2));
  }

  const list = (m, n = 50) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => ({ k, n: v }));
  const vlist = (m, n = 50) => [...m].map(([k, r]) => ({ k, n: r.n, visitors: r.vis.size, trailers: r.trailers })).sort((a, b) => b.n - a.n).slice(0, n);
  // live: anyone with an event in the last five minutes (today's file), human yet or not
  const live = new Map();
  for (const e of todayRows) {
    if (e.k === 'b' || now - e.t > LIVE_MS) continue;
    const r = row(live, e.s, () => ({ p: '', sys: 'console', t: 0, i: false, ms: 0 }));
    if (e.p) r.p = viewOf(e) ?? (e.k === 'x' && e.sys === 'studio' ? r.p || e.p : e.p);
    if (e.sys) r.sys = e.sys;
    r.t = e.t;
    if (e.i) r.i = true;
    r.ms += e.ms || 0;
  }
  const journeys = human.sort((a, b) => b.t0 - a.t0).slice(0, 60).map((s) => {
    // the pages and the views of the studio in the order they came, then what was done on them
    const seen = [];
    for (const e of s.all) { const p = e.k === 'v' ? e.p : e.k === 'x' ? viewOf(e) : undefined; if (p && seen[seen.length - 1] !== p) seen.push(p); }
    const acts = s.x.filter((x) => x.n !== 'ready' && x.n !== 'back' && !(viewOf(x) && x.a !== 'tour' && x.a !== 'media'));
    return {
      t: s.t0, dur: s.t1 - s.t0, ms: s.ms, n: s.views.some((v) => v.n === 1), d: s.meta.d, b: s.meta.b, o: s.meta.o, tz: s.meta.tz, l: s.meta.l,
      src: sourceOf(s.meta.r), pr: [...s.x].reverse().find((x) => x.n === 'profile')?.a ?? s.meta.pr ?? '',
      sys: [...new Set(s.views.map((v) => v.sys))], path: seen.slice(0, 14), more: Math.max(0, seen.length - 14),
      x: acts.slice(0, 12).map((x) => [x.n, x.a, x.b ?? '']),
    };
  });

  return {
    from, to, tz, hourly, now,
    kpi: {
      visitors: visitors.size, visits: human.length, views, newVisitors: fresh.size,
      engagedMedian: median(engs), engagedTotal: engs.reduce((a, b) => a + b, 0),
      bounce: human.length ? bounces / human.length : 0,
    },
    filtered: { flash, bots: list(bots), botsTotal: [...bots.values()].reduce((a, b) => a + b, 0) },
    series: [...byDay].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, d]) => ({ k, visits: d.visits, visitors: d.vis.size, views: d.views })),
    pages: [...pages].map(([p, r]) => ({ p, views: r.views, visitors: r.vis.size, ms: r.ms })).sort((a, b) => b.views - a.views),
    entries: list(entries, 20), exits: list(exits, 20),
    systems: [...systems].map(([k, r]) => ({ k, visits: r.visits, visitors: r.vis.size, ms: r.ms, inside: r.inside })).sort((a, b) => b.visits - a.visits),
    studio: studioOf(human),
    landing: list(landing), switches: list(switches, 30),
    profiles: [...profiles].map(([k, v]) => ({ k, visitors: v.size })).sort((a, b) => b.visitors - a.visitors),
    apps: vlist(apps, 60), outs: vlist(outs, 40), plays: vlist(plays, 40),
    sources: list(sources, 30), campaigns: list(campaigns, 20),
    devices: list(devices), browsers: list(browsers, 12), oses: list(oses, 12), screens: list(screens), zones: list(zones, 30), langs: list(langs), blangs: list(blangs, 12),
    heat, journeys,
    live: [...live.values()].sort((a, b) => b.t - a.t).slice(0, 30),
  };
}

// ---------------------------------------------------------------- server
const send = (res, code, body, type = 'application/json; charset=utf-8') => {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(body);
};
const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://x');
  if (req.method === 'POST' && url.pathname === '/api/p') {
    let body = '', size = 0;
    req.setEncoding('utf8');
    req.on('data', (c) => { size += c.length; if (size > 16_384) { send(res, 413, ''); req.destroy(); } else body += c; });
    req.on('end', () => { if (res.writableEnded) return; let code = 400; try { code = collect(req, body); } catch (err) { console.error(err); code = 500; } send(res, code, ''); });
    return;
  }
  if (req.method === 'GET' && url.pathname === '/ops/api/summary') {
    const now = Date.now();
    const to = Math.min(Number(url.searchParams.get('to')) || now, now);
    const from = Math.max(Number(url.searchParams.get('from')) || to - 30 * DAY, to - KEEP_DAYS * DAY);
    let tz = url.searchParams.get('tz') || 'Europe/Paris';
    try { new Intl.DateTimeFormat('en', { timeZone: tz }); } catch { tz = 'Europe/Paris'; }
    try { send(res, 200, JSON.stringify(summary(from, to, tz))); } catch (err) { console.error(err); send(res, 500, '{}'); }
    return;
  }
  if (req.method === 'GET' && url.pathname === '/ops/api/health') return send(res, 200, '{"ok":true}');
  send(res, 404, '');
});
purge();
setInterval(purge, DAY).unref();
server.listen(PORT, HOST, () => console.log(`mmc-stats on ${HOST}:${PORT}, data in ${DATA}`));
