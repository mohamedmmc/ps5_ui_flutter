// /ops/: draws the numbers of deploy/stats/server.mjs (GET /ops/api/summary), for a period and the one before it.
// Every label goes through textContent or esc(): what visitors' browsers sent never becomes markup.
import { SYSTEMS, homeOf } from '../systems/registry';

type Row = { k: string; n: number; visitors?: number; trailers?: number };
type Seen = { k: string; n: number; visitors: number; ms: number; back: number };
type Studio = {
  visits: number; visitors: number; ms: number;
  steps: { open: number; project: number; deeper: number; contact: number; fun: number };
  ready: { solid: number; flat: number; ms: number };
  objects: Seen[]; ways: Row[]; views: Seen[]; walls: Seen[]; gestures: Seen[]; fun: Seen[];
};
type Summary = {
  from: number; to: number; tz: string; hourly: boolean; now: number;
  kpi: { visitors: number; visits: number; views: number; newVisitors: number; engagedMedian: number; engagedTotal: number; bounce: number };
  filtered: { flash: number; bots: Row[]; botsTotal: number };
  series: { k: string; visits: number; visitors: number; views: number }[];
  pages: { p: string; views: number; visitors: number; ms: number }[];
  entries: Row[]; exits: Row[];
  systems: { k: string; visits: number; visitors: number; ms: number; inside: number }[];
  studio: Studio;
  landing: Row[]; switches: Row[];
  profiles: { k: string; visitors: number }[];
  apps: Row[]; outs: Row[]; plays: Row[];
  sources: Row[]; campaigns: Row[];
  devices: Row[]; browsers: Row[]; oses: Row[]; screens: Row[]; zones: Row[]; langs: Row[]; blangs: Row[];
  heat: number[][];
  journeys: { t: number; dur: number; ms: number; n: boolean; d: string; b: string; o: string; tz?: string; l: string; src: string; pr: string; sys: string[]; path: string[]; more: number; x: [string, string, string][] }[];
  live: { p: string; sys: string; t: number; i: boolean; ms: number }[];
};

const DAY = 86_400_000;
const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T | null;
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const nf = new Intl.NumberFormat('fr-FR');
const num = (n: number) => nf.format(Math.round(n));
const pct = (x: number) => `${Math.round(x * 100)} %`;
const dur = (ms: number) => {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ${String(s % 60).padStart(2, '0')}`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
};

// ---------------------------------------------------------------- labels
type Names = Record<string, string>;
const { projects: names, walls: wallNames, files: wallFiles }: { projects: Names; walls: Names; files: Names } = { projects: {}, walls: {}, files: {}, ...JSON.parse($('#ops-names')?.textContent || '{}') };
const SYS: Record<string, string> = { studio: 'Studio 3D', console: 'Console', xp: 'Windows XP', vista: 'Windows Vista', seven: 'Windows 7', eleven: 'Windows 11', mac: 'macOS Big Sur' };
const PROFILE: Record<string, string> = { recruiter: 'Recruteur', client: 'Client', dev: 'Développeur', player: 'Joueur', admin: 'Mohamed (mot de passe trouvé)', '': 'Aucun choisi' };
const PAGES: Record<string, string> = { '/': 'Accueil', '/fr/': 'Accueil', '/library/': 'Bibliothèque', '/bibliotheque/': 'Bibliothèque', '/profile/': 'Profil', '/profil/': 'Profil', '/media/': 'Médias', '/medias/': 'Médias', '/cgu/': 'Conditions d’utilisation', '/terms/': 'Conditions d’utilisation' };
for (const s of SYSTEMS) for (const lang of ['fr', 'en'] as const) PAGES[homeOf(s.id, lang)] = `Mode fun · ${SYS[s.id]}`;
const FR_PATHS = /^\/(fr|bibliotheque|profil|medias|cgu|projets)\//;
// what opens in the studio has no address of its own: the server writes it « studio:sheet:the-landlord »
const VIEWS: Record<string, string> = { desk: 'Le bureau', sheet: 'Fiche d’un projet', tour: 'Visite guidée', media: 'Médias d’un projet', library: 'Mes projets', wallpapers: 'Fonds d’écran', about: 'À propos', contact: 'Contact', help: 'Aide du bureau' };
const OBJECTS: Record<string, string> = {
  monitor: 'Écran de gauche', about: 'Écran de droite (À propos)', laptop: 'MacBook', console: 'PS5', mug: 'Tasse (Contact)', 'the-landlord': 'Maison The Landlord', botsitter: 'Robot Bip', 'nightfarer-ledger': 'Tableau Nightreign',
  'hang-on-kitty': 'Tableau Hang On, Kitty!', 'guess-the-flag': 'Globe', tempora: 'Distributeur TEMPORA!', mousecraft: 'Souris',
};
const WAYS: Record<string, string> = { object: 'Un objet du bureau', dock: 'La barre du bas', phone: 'La carte du téléphone', library: 'Mes projets', page: 'Un autre projet', menu: 'Le menu du haut', walls: 'Les fonds d’écran', tools: 'Les boutons du bureau', link: 'Un lien direct', keys: 'Le clavier' };
const GESTURES: Record<string, string> = { turn: 'Tourner le bureau', zoom: 'Zoomer', sound: 'Activer les sons', search: 'Chercher un projet', beat: 'Jouer au rythme de TEMPORA!' };
const slugOf = (p: string) => p.match(/^(?:\/(?:projets|projects)\/|studio:sheet:)([^/]+?)\/?$/)?.[1];
const page = (p: string): [string, string] => {
  const lang = FR_PATHS.test(p) ? 'FR' : 'EN';
  const s = slugOf(p);
  if (s) return [names[s] ?? s, p.startsWith('studio:') ? 'Studio' : lang];
  if (p.startsWith('studio:')) return [VIEWS[p.slice(7)] ?? p.slice(7), 'Studio'];
  if (PAGES[p]) return [PAGES[p], lang];
  return [p, ''];
};
const APPS: Record<string, string> = {
  project: 'Fenêtre d’un projet', folder: 'Dossier', computer: 'Poste de travail', drive: 'Disque', viewer: 'Visionneuse d’images', readme: 'Lisez-moi (Bloc-notes)', note: 'Note (Bloc-notes)', notepad: 'Bloc-notes',
  paint: 'Paint', minesweeper: 'Démineur', solitaire: 'Solitaire', pinball: 'Pinball', calc: 'Calculatrice', cmd: 'Invite de commandes', ie: 'Internet Explorer', outlook: 'Outlook Express', msn: 'MSN Messenger',
  chat: 'Messagerie', wmp: 'Lecteur Windows Media', winamp: 'Winamp', wordpad: 'WordPad', control: 'Panneau de configuration', display: 'Affichage', personalize: 'Personnaliser', wallpaper: 'Fond d’écran', saver: 'Écran de veille',
  cv: 'CV', mailto: 'Email', help: 'Aide', tour: 'Visite guidée', taskmgr: 'Gestionnaire des tâches', run: 'Exécuter', search: 'Rechercher', bin: 'Corbeille', emu: 'Émulateur', p2p: 'Partage P2P', nero: 'Nero', gadgets: 'Gadgets',
  bootcamp: 'Boot Camp', hackintosh: 'Hackintosh', upgrade: 'Mise à niveau', update: 'Windows Update', anytime: 'Anytime Upgrade', switchos: 'Changer de système', restartto: 'Redémarrer vers…', bsod: 'Écran bleu', defrag: 'Défragmenteur',
  finder: 'Finder', newfinder: 'Nouvelle fenêtre Finder', ql: 'Coup d’œil', preview: 'Aperçu', shots: 'Captures', mail: 'Mail', compose: 'Nouveau message', prefs: 'Préférences Système', about: 'À propos', profile: 'Profil',
  photos: 'Photos', tv: 'Apple TV', parallels: 'Parallels', terminal: 'Terminal', remoteplay: 'Remote Play', timemachine: 'Time Machine', spotlight: 'Spotlight', launchpad: 'Launchpad', missioncontrol: 'Mission Control', notif: 'Centre de notifications', cc: 'Centre de contrôle',
  settings: 'Paramètres', users: 'Comptes', datetime: 'Date et heure', sysprops: 'Propriétés système', sounds: 'Sons', lock: 'Verrouiller', logoff: 'Fermer la session', shutdown: 'Arrêter', flip: 'Flip 3D', taskview: 'Vue des tâches',
};
const OUTS: Record<string, string> = { email: 'Email', mailcopy: 'Email copié', phone: 'Téléphone', whatsapp: 'WhatsApp', linkedin: 'LinkedIn', github: 'GitHub', appstore: 'App Store', playstore: 'Google Play' };
const out = (k: string) => {
  if (OUTS[k]) return OUTS[k];
  const [kind, file] = k.split(':');
  if (kind === 'cv') return `CV · ${file?.replace(/\.pdf$/, '').replace(/_/g, ' ')}`;
  const wall = wallNames[wallFiles[file?.toLowerCase() ?? '']] ?? file;
  if (kind === 'download') return `Téléchargement · ${wall}`;
  if (kind === 'zipcopy') return `Lien du fond copié · ${wall}`;
  if (kind === 'share') return `Lien copié · ${names[file] ?? file}`;
  return k;
};
const ZONES: Record<string, string> = {
  'Europe/Paris': 'France', 'Africa/Tunis': 'Tunisie', 'Europe/London': 'Royaume-Uni', 'Europe/Brussels': 'Belgique', 'Europe/Zurich': 'Suisse', 'Europe/Luxembourg': 'Luxembourg', 'Europe/Berlin': 'Allemagne',
  'Europe/Madrid': 'Espagne', 'Europe/Rome': 'Italie', 'Europe/Amsterdam': 'Pays-Bas', 'Europe/Lisbon': 'Portugal', 'Europe/Dublin': 'Irlande', 'Europe/Monaco': 'Monaco', 'Africa/Casablanca': 'Maroc', 'Africa/Algiers': 'Algérie',
  'Africa/Cairo': 'Égypte', 'Africa/Tripoli': 'Libye', 'Asia/Dubai': 'Émirats', 'Asia/Riyadh': 'Arabie saoudite', 'Asia/Qatar': 'Qatar', 'America/Toronto': 'Canada (Est)', 'America/Montreal': 'Canada (Québec)',
  'America/New_York': 'États-Unis (Est)', 'America/Chicago': 'États-Unis (Centre)', 'America/Los_Angeles': 'États-Unis (Ouest)', 'Asia/Kolkata': 'Inde', 'Asia/Calcutta': 'Inde', 'Asia/Tokyo': 'Japon', 'Asia/Shanghai': 'Chine', 'Asia/Singapore': 'Singapour',
};
const zone = (z: string) => (z === '?' ? 'Inconnu' : ZONES[z] ? `${ZONES[z]}` : z.split('/').pop()!.replace(/_/g, ' '));
let langNames: Intl.DisplayNames | null = null;
try { langNames = new Intl.DisplayNames(['fr'], { type: 'language' }); } catch {}
const lang = (c: string) => { if (c === '?') return 'Inconnue'; try { const s = langNames?.of(c); return s ? s[0].toUpperCase() + s.slice(1) : c; } catch { return c; } };

// ---------------------------------------------------------------- bits of UI
function bars(el: HTMLElement | null, rows: { label: string; sub?: string; n: number; extra?: string }[], limit = 8) {
  if (!el) return;
  if (!rows.length) { el.innerHTML = '<p class="empty">Rien sur cette période.</p>'; return; }
  const max = Math.max(...rows.map((r) => r.n), 1);
  const draw = (all: boolean) => {
    const list = all ? rows : rows.slice(0, limit);
    el.innerHTML = `<div class="bars">${list.map((r) => `<div class="bar" style="--w:${(r.n / max) * 100}%"><span class="k">${esc(r.label)}${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</span><span class="v">${num(r.n)}${r.extra ? `<small>${esc(r.extra)}</small>` : ''}</span></div>`).join('')}</div>`
      + (rows.length > limit ? `<button class="more" type="button">${all ? 'Moins' : `Voir les ${rows.length}`}</button>` : '');
    el.querySelector('.more')?.addEventListener('click', () => draw(!all));
  };
  draw(false);
}

function kpis(cur: Summary, prev: Summary | null) {
  const el = $('[data-kpis]');
  if (!el) return;
  const k = cur.kpi, p = prev?.kpi;
  const delta = (a: number, b: number | undefined, invert = false) => {
    if (b === undefined || !prev) return '';
    if (!b) return a ? '<small>nouveau sur la période</small>' : '<small>&nbsp;</small>';
    const d = (a - b) / b;
    const good = invert ? d < 0 : d > 0;
    return `<small><span class="${Math.abs(d) < 0.005 ? '' : good ? 'up' : 'down'}">${d > 0 ? '+' : ''}${Math.round(d * 100)} %</span> vs période d’avant</small>`;
  };
  const tile = (label: string, value: string, sub: string, hero = false) => `<div class="kpi${hero ? ' hero' : ''}"><span>${label}</span><b>${value}</b>${sub}</div>`;
  el.innerHTML = [
    tile('Visiteurs réels', num(k.visitors), `<small>${num(k.newVisitors)} nouveaux · ${num(Math.max(0, k.visitors - k.newVisitors))} revenus</small>`, true),
    tile('Visites', num(k.visits), delta(k.visits, p?.visits)),
    tile('Pages vues', num(k.views), delta(k.views, p?.views)),
    tile('Pages par visite', k.visits ? (k.views / k.visits).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) : '0', delta(k.visits ? k.views / k.visits : 0, p && p.visits ? p.views / p.visits : undefined)),
    tile('Temps médian', dur(k.engagedMedian), `<small>par visite · ${dur(k.engagedTotal)} en tout</small>`),
    tile('Rebond', pct(k.bounce), delta(k.bounce, p?.bounce, true)),
  ].join('');
  const vis = el.querySelector('.kpi.hero small');
  if (vis && prev) vis.insertAdjacentHTML('afterend', delta(k.visitors, p?.visitors));
}

// ---------------------------------------------------------------- time series (one axis: visitors and visits share it)
function series(cur: Summary, range: string) {
  const el = $('[data-series]');
  const legend = $('[data-series-legend]');
  if (!el || !legend) return;
  legend.innerHTML = '<span><i style="background:var(--s1)"></i>Visiteurs</span><span><i style="background:var(--s2)"></i>Visites</span>';
  // every bucket of the period, empty ones included
  const keyOf = (t: number) => {
    const o: Record<string, string> = {};
    for (const x of new Intl.DateTimeFormat('en-GB', { timeZone: cur.tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(t)) o[x.type] = x.value;
    return cur.hourly ? `${o.year}-${o.month}-${o.day} ${o.hour}` : `${o.year}-${o.month}-${o.day}`;
  };
  const step = cur.hourly ? 3_600_000 : DAY;
  let start = cur.from;
  if (range === 'all' && cur.series.length) { const first = cur.series[0].k; while (keyOf(start) < first) start += step; }
  const keys: string[] = [];
  for (let t = start; t <= cur.to; t += step) { const k = keyOf(t); if (keys[keys.length - 1] !== k) keys.push(k); }
  const end = keyOf(cur.to); if (keys[keys.length - 1] !== end) keys.push(end);
  const by = new Map(cur.series.map((s) => [s.k, s]));
  const pts = keys.map((k) => ({ k, visitors: by.get(k)?.visitors ?? 0, visits: by.get(k)?.visits ?? 0, views: by.get(k)?.views ?? 0 }));
  const W = el.clientWidth || 800, H = el.clientHeight || 260, L = 34, R = 10, T = 10, B = 26;
  const max = Math.max(4, ...pts.map((p) => Math.max(p.visits, p.visitors)));
  const nice = Math.ceil(max / 4) * 4 || 4;
  const x = (i: number) => L + (pts.length === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (pts.length - 1));
  const y = (v: number) => T + (H - T - B) * (1 - v / nice);
  const line = (f: (p: (typeof pts)[0]) => number) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(f(p)).toFixed(1)}`).join('');
  const area = `${line((p) => p.visitors)}L${x(pts.length - 1)},${y(0)}L${x(0)},${y(0)}Z`;
  const ticks = [0, 1, 2, 3, 4].map((i) => (nice / 4) * i);
  const label = (k: string) => {
    if (cur.hourly) return `${k.slice(11)} h`;
    const [yy, mm, dd] = k.split('-');
    return range === 'all' || range === '365' ? `${dd}/${mm}/${yy.slice(2)}` : `${dd}/${mm}`;
  };
  const every = Math.max(1, Math.ceil(pts.length / Math.max(2, Math.floor((W - L - R) / 64))));
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Visiteurs et visites sur la période">
    <defs><linearGradient id="ga" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#338ced" stop-opacity="0.28"/><stop offset="1" stop-color="#338ced" stop-opacity="0"/></linearGradient></defs>
    <g class="grid">${ticks.map((t) => `<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/>`).join('')}</g>
    <g class="axis">${ticks.map((t) => `<text x="${L - 8}" y="${y(t) + 4}" text-anchor="end">${num(t)}</text>`).join('')}
      ${pts.map((p, i) => (i % every === 0 ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${esc(label(p.k))}</text>` : '')).join('')}</g>
    <path d="${area}" fill="url(#ga)"/>
    <path d="${line((p) => p.visits)}" fill="none" stroke="var(--s2)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="${line((p) => p.visitors)}" fill="none" stroke="var(--s1)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    ${pts.length <= 40 ? pts.map((p, i) => (p.visitors ? `<circle cx="${x(i)}" cy="${y(p.visitors)}" r="2.5" fill="var(--s1)"/>` : '')).join('') : ''}
    <g class="hover" visibility="hidden"><line class="cross" y1="${T}" y2="${H - B}"/><circle class="dot" r="5" fill="var(--s2)"/><circle class="dot" r="5" fill="var(--s1)"/></g>
    <rect x="${L}" y="0" width="${W - L - R}" height="${H}" fill="transparent" data-hit/>
  </svg>`;
  const svg = el.querySelector('svg')!, hover = svg.querySelector<SVGGElement>('.hover')!, hit = svg.querySelector('[data-hit]')!;
  const [cross, d2, d1] = [hover.querySelector('line')!, ...hover.querySelectorAll('circle')];
  const tip = $('[data-tip]')!;
  const fmtKey = (k: string) => {
    const d = new Date(`${k.slice(0, 10)}T12:00:00`);
    const day = d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', year: range === 'all' || range === '365' ? 'numeric' : undefined });
    return cur.hourly ? `${day}, ${k.slice(11)} h` : day;
  };
  const move = (e: PointerEvent) => {
    const r = svg.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.max(0, Math.min(pts.length - 1, Math.round(((px - L) / (W - L - R)) * (pts.length - 1))));
    const p = pts[i];
    hover.setAttribute('visibility', 'visible');
    cross.setAttribute('x1', String(x(i))); cross.setAttribute('x2', String(x(i)));
    d1.setAttribute('cx', String(x(i))); d1.setAttribute('cy', String(y(p.visitors)));
    d2.setAttribute('cx', String(x(i))); d2.setAttribute('cy', String(y(p.visits)));
    tip.innerHTML = `<b>${esc(fmtKey(p.k))}</b><br><i style="background:var(--s1)"></i>${num(p.visitors)} <span>visiteurs</span><br><i style="background:var(--s2)"></i>${num(p.visits)} <span>visites</span><br><span>${num(p.views)} pages vues</span>`;
    tip.hidden = false;
    const tw = tip.offsetWidth, sx = r.left + (x(i) / W) * r.width;
    tip.style.left = `${Math.max(8, Math.min(innerWidth - tw - 8, sx + 14 + tw > innerWidth - 8 ? sx - tw - 14 : sx + 14))}px`;
    tip.style.top = `${Math.max(8, e.clientY - 70)}px`;
  };
  hit.addEventListener('pointermove', move as EventListener);
  hit.addEventListener('pointerdown', move as EventListener);
  hit.addEventListener('pointerleave', () => { hover.setAttribute('visibility', 'hidden'); tip.hidden = true; });
}

function heat(cur: Summary) {
  const el = $('[data-heat]');
  if (!el) return;
  const max = Math.max(1, ...cur.heat.flat());
  const days = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'];
  let h = '<div class="heat"><span></span>' + Array.from({ length: 24 }, (_, i) => `<span class="h">${i % 3 === 0 ? i : ''}</span>`).join('');
  cur.heat.forEach((row, d) => {
    h += `<span class="d">${days[d]}</span>` + row.map((v, hr) => `<span class="c${v ? '' : ' z'}" style="--a:${v ? 0.18 + 0.82 * (v / max) : 0}" data-t="${days[d]} ${hr} h – ${hr + 1} h : ${v} visite${v > 1 ? 's' : ''}"></span>`).join('');
  });
  el.innerHTML = h + '</div>';
  const tip = $('[data-tip]')!;
  el.querySelectorAll<HTMLElement>('.c').forEach((c) => {
    c.addEventListener('pointerenter', () => { tip.textContent = c.dataset.t || ''; tip.hidden = false; const r = c.getBoundingClientRect(); tip.style.left = `${Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, r.left + r.width / 2 - tip.offsetWidth / 2))}px`; tip.style.top = `${r.top - tip.offsetHeight - 8}px`; });
    c.addEventListener('pointerleave', () => { tip.hidden = true; });
  });
}

function pagesTable(cur: Summary) {
  const el = $('[data-pages]');
  if (!el) return;
  if (!cur.pages.length) { el.innerHTML = '<p class="empty">Rien sur cette période.</p>'; return; }
  const max = Math.max(...cur.pages.map((p) => p.views), 1);
  const draw = (all: boolean) => {
    const list = all ? cur.pages : cur.pages.slice(0, 12);
    el.innerHTML = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Page</th><th>Vues</th><th>Visiteurs</th><th>Temps / vue</th></tr></thead><tbody>${list
      .map((p) => { const [name, l] = page(p.p); return `<tr><td style="--w:${(p.views / max) * 100}%" title="${esc(p.p)}"><span>${esc(name)}</span>${l ? `<small>${l}</small>` : ''}</td><td>${num(p.views)}</td><td>${num(p.visitors)}</td><td>${dur(p.views ? p.ms / p.views : 0)}</td></tr>`; })
      .join('')}</tbody></table></div>${cur.pages.length > 12 ? `<button class="more" type="button">${all ? 'Moins' : `Voir les ${cur.pages.length} pages`}</button>` : ''}`;
    el.querySelector('.more')?.addEventListener('click', () => draw(!all));
  };
  draw(false);
}

function projects(cur: Summary) {
  const by = new Map<string, { n: number; v: number; ms: number }>();
  for (const p of cur.pages) {
    const s = slugOf(p.p);
    if (!s) continue;
    const r = by.get(s) ?? { n: 0, v: 0, ms: 0 };
    r.n += p.views; r.v += p.visitors; r.ms += p.ms;
    by.set(s, r);
  }
  bars($('[data-projects]'), [...by].sort((a, b) => b[1].n - a[1].n).map(([s, r]) => ({ label: names[s] ?? s, n: r.n, extra: dur(r.n ? r.ms / r.n : 0) })), 10);
}

/** The studio: how far people go, what they use, what they look at. */
function studio(cur: Summary) {
  const s = cur.studio, share = (n: number) => pct(s.visits ? n / s.visits : 0), line = $('[data-studio-line]');
  const median = s.ready.ms ? `${(s.ready.ms / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} s` : '';
  if (line) line.textContent = s.visits ? `${num(s.visits)} visite${s.visits > 1 ? 's' : ''} · ${num(s.visitors)} visiteur${s.visitors > 1 ? 's' : ''} · ${dur(s.ms / s.visits)} par visite` : '';
  const left = Math.max(0, s.visits - s.ready.solid - s.ready.flat), some = (rows: { n: number }[]) => (s.visits ? rows : []);
  const part = (label: string, n: number, sub?: string) => ({ label, sub, n, extra: share(n) });
  bars($('[data-steps]'), some([
    part('Arrivés au studio', s.visits), part('Ont ouvert quelque chose', s.steps.open), part('Ont ouvert un projet', s.steps.project), part('Visite guidée, médias, vidéo', s.steps.deeper), part('Mode fun', s.steps.fun), part('Contact, CV, LinkedIn', s.steps.contact),
  ]) as ReturnType<typeof part>[]);
  bars($('[data-objects]'), s.objects.map((r) => part(OBJECTS[r.k] ?? r.k, r.n)), 7);
  bars($('[data-ways]'), s.ways.map((r) => ({ label: WAYS[r.k] ?? r.k, n: r.n })), 7);
  bars($('[data-views]'), s.views.map((r) => ({ label: VIEWS[r.k] ?? r.k, n: r.n, extra: dur(r.ms / r.n) })), 7);
  bars($('[data-fun]'), s.fun.map((r) => ({ label: SYS[r.k] ?? r.k, n: r.n, extra: `${dur(r.ms / r.n)} · ${pct(r.back / r.n)} reviennent` })), 7);
  const got = (id: string) => cur.outs.filter((o) => /^(download|zipcopy):/.test(o.k) && wallFiles[o.k.split(':')[1].toLowerCase()] === id).reduce((n, o) => n + o.n, 0);
  bars($('[data-walls]'), s.walls.map((r) => ({ label: wallNames[r.k] ?? r.k, n: r.n, extra: `${num(got(r.k))} téléch.` })), 7);
  bars($('[data-gestures]'), s.gestures.map((r) => part(GESTURES[r.k] ?? r.k, r.n)), 7);
  bars($('[data-ready]'), some([part('En 3D', s.ready.solid, median && `prêt en ${median}`), part('En image, sans 3D', s.ready.flat), part('Partis avant', left)]).filter((r) => r.n > 0) as ReturnType<typeof part>[]);
}

function live(cur: Summary) {
  const n = cur.live.length;
  const pill = $('[data-live-pill]');
  pill?.classList.toggle('on', n > 0);
  const nEl = $('[data-live-n]');
  if (nEl) nEl.textContent = String(n);
  const el = $('[data-live]');
  if (!el) return;
  if (!n) { el.innerHTML = '<p class="empty">Personne en ce moment.</p>'; return; }
  el.innerHTML = `<div class="live">${cur.live.map((l) => {
    const [name, lg] = page(l.p);
    const ago = Math.max(0, Math.round((cur.now - l.t) / 1000));
    return `<div class="live-i"><i class="${l.i ? '' : 'wait'}" title="${l.i ? 'a interagi' : 'pas encore compté (aucun geste)'}"></i><span>${esc(name)}${lg ? ` · ${lg}` : ''}</span><small>${esc(SYS[l.sys] ?? l.sys)} · il y a ${ago < 60 ? `${ago} s` : `${Math.round(ago / 60)} min`}</small></div>`;
  }).join('')}</div>`;
}

function journeys(cur: Summary) {
  const el = $('[data-journeys]');
  if (!el) return;
  if (!cur.journeys.length) { el.innerHTML = '<p class="empty">Aucune visite sur cette période.</p>'; return; }
  const today = new Date().toDateString();
  const when = (t: number) => {
    const d = new Date(t);
    const hm = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    return d.toDateString() === today ? `Aujourd’hui ${hm}` : `${d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })} ${hm}`;
  };
  const draw = (all: boolean) => {
    const list = all ? cur.journeys : cur.journeys.slice(0, 12);
    el.innerHTML = `<div class="jr">${list.map((j) => {
      const steps = j.path.map((p) => { const [n, l] = page(p); return `<span class="chip" title="${esc(p)}">${esc(n)}${l ? ` · ${l}` : ''}</span>`; }).join('<span class="arrow">→</span>');
      const acts = j.x.map(([n, a, b]) => { const t = n === 'open' ? (a === 'tour' || a === 'media' ? `${VIEWS[a]} · ${names[b] ?? b}` : APPS[a] ?? a) : n === 'out' ? out(a) : n === 'switch' ? `→ ${SYS[a] ?? a}` : n === 'profile' ? PROFILE[a] ?? a : n === 'play' ? `▶ ${names[a] ?? a}` : n === 'desk' ? GESTURES[a] ?? a : a; return `<span class="chip act">${esc(t)}</span>`; }).join('');
      return `<article class="j"><div class="j-h"><b>${esc(when(j.t))}</b><span>${j.n ? 'Nouveau' : 'Revenu'} · ${esc(j.d)} · ${esc(j.b)} · ${esc(j.o)}</span><span>${esc(zone(j.tz ?? '?'))} · ${esc(j.src)}</span><span>${esc(PROFILE[j.pr] ?? j.pr)} · ${dur(j.ms)}</span></div>
        <div class="j-p">${j.sys.map((s) => `<span class="chip sys">${esc(SYS[s] ?? s)}</span>`).join('')}${steps}${j.more ? `<span class="arrow">+${j.more}</span>` : ''}</div>${acts ? `<div class="j-p">${acts}</div>` : ''}</article>`;
    }).join('')}</div>${cur.journeys.length > 12 ? `<button class="more" type="button">${all ? 'Moins' : `Voir les ${cur.journeys.length} dernières`}</button>` : ''}`;
    el.querySelector('.more')?.addEventListener('click', () => draw(!all));
  };
  draw(false);
}

function render(cur: Summary, prev: Summary | null, range: string) {
  kpis(cur, prev);
  series(cur, range);
  studio(cur);
  bars($('[data-systems]'), cur.systems.map((s) => ({ label: SYS[s.k] ?? s.k, sub: s.inside ? `dont ${num(s.inside)} dans le studio` : '', n: s.visits, extra: dur(s.ms) })));
  bars($('[data-landing]'), cur.landing.map((r) => ({ label: SYS[r.k] ?? r.k, n: r.n })));
  bars($('[data-switches]'), cur.switches.map((r) => { const [a, b] = r.k.split('>'); return { label: `${SYS[a] ?? (a || '?')} → ${SYS[b] ?? b}`, n: r.n }; }), 6);
  bars($('[data-profiles]'), cur.profiles.map((r) => ({ label: PROFILE[r.k] ?? r.k, n: r.visitors })));
  bars($('[data-filtered]'), [
    { label: 'Passages éclair', sub: 'ni geste ni 10 s à l’écran', n: cur.filtered.flash },
    ...cur.filtered.bots.map((b) => ({ label: `Robots · ${b.k}`, n: b.n })),
  ].filter((r) => r.n > 0));
  pagesTable(cur);
  projects(cur);
  bars($('[data-sources]'), cur.sources.map((r) => ({ label: r.k, n: r.n })));
  bars($('[data-campaigns]'), cur.campaigns.map((r) => ({ label: r.k, n: r.n })), 5);
  bars($('[data-apps]'), cur.apps.map((r) => { const [sys, a] = r.k.split('|'); return { label: APPS[a] ?? a, sub: SYS[sys] ?? sys, n: r.n, extra: `${r.visitors} vis.` }; }), 10);
  bars($('[data-outs]'), cur.outs.map((r) => ({ label: out(r.k), n: r.n, extra: `${r.visitors} vis.` })));
  bars($('[data-plays]'), cur.plays.map((r) => ({ label: names[r.k] ?? r.k, n: r.n, extra: r.trailers ? `${r.trailers} bande${r.trailers > 1 ? 's' : ''}-annonce${r.trailers > 1 ? 's' : ''}` : `${r.visitors} vis.` })), 6);
  heat(cur);
  bars($('[data-devices]'), cur.devices.map((r) => ({ label: r.k, n: r.n })));
  bars($('[data-browsers]'), cur.browsers.map((r) => ({ label: r.k, n: r.n })), 6);
  bars($('[data-oses]'), cur.oses.map((r) => ({ label: r.k, n: r.n })), 6);
  bars($('[data-screens]'), cur.screens.map((r) => ({ label: r.k, n: r.n })));
  // time zones of the same country add up
  const zones = new Map<string, number>();
  for (const r of cur.zones) zones.set(zone(r.k), (zones.get(zone(r.k)) || 0) + r.n);
  bars($('[data-zones]'), [...zones].sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ label: k, n })));
  bars($('[data-langs]'), cur.langs.map((r) => ({ label: r.k === 'en' ? 'Anglais' : 'Français', n: r.n })));
  bars($('[data-blangs]'), cur.blangs.map((r) => ({ label: lang(r.k), n: r.n })), 6);
  bars($('[data-entries]'), cur.entries.map((r) => { const [n, l] = page(r.k); return { label: n, sub: l, n: r.n }; }), 6);
  bars($('[data-exits]'), cur.exits.map((r) => { const [n, l] = page(r.k); return { label: n, sub: l, n: r.n }; }), 6);
  live(cur);
  journeys(cur);
  const up = $('[data-updated]');
  if (up) up.textContent = `Mis à jour à ${new Date(cur.now).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })} · fuseau ${cur.tz}`;
}

// ---------------------------------------------------------------- periods, loading, refresh
function period(range: string, now = Date.now()) {
  const midnight = new Date(now); midnight.setHours(0, 0, 0, 0);
  if (range === 'today') return { from: midnight.getTime(), to: now };
  if (range === 'all') return { from: 0, to: now };
  const days = Number(range) || 30;
  const from = new Date(midnight); from.setDate(from.getDate() - (days - 1));
  return { from: from.getTime(), to: now };
}
const get = async (from: number, to: number): Promise<Summary> => {
  const r = await fetch(`/ops/api/summary?from=${from}&to=${to}&tz=${encodeURIComponent(TZ)}`, { cache: 'no-store', credentials: 'same-origin' });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
};

let range = (() => { try { return localStorage.getItem('mmc-ops-range') || '7'; } catch { return '7'; } })();
let busy = false;
let last: { cur: Summary; prev: Summary | null } | null = null;
async function load() {
  if (busy) return;
  busy = true;
  const main = $('[data-ops]')!, msg = $('[data-msg]')!;
  main.classList.add('loading');
  document.querySelectorAll<HTMLElement>('[data-range]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.range === range)));
  try {
    const { from, to } = period(range);
    const [cur, prev] = await Promise.all([get(from, to), range === 'all' ? Promise.resolve(null) : get(from - (to - from), from)]);
    last = { cur, prev };
    msg.hidden = true;
    render(cur, prev, range);
  } catch (err) {
    msg.hidden = false;
    msg.textContent = String((err as Error).message) === '401' ? 'Connexion requise.' : 'Le serveur de mesure ne répond pas pour l’instant (service mmc-stats).';
  } finally {
    main.classList.remove('loading');
    busy = false;
  }
}

document.querySelectorAll<HTMLButtonElement>('[data-range]').forEach((b) =>
  b.addEventListener('click', () => { range = b.dataset.range || '7'; try { localStorage.setItem('mmc-ops-range', range); } catch {} load(); }),
);
// this device is the owner's: its visits are never counted (unless unticked here)
const me = $<HTMLInputElement>('[data-me]');
try {
  if (localStorage.getItem('mmc-ops') !== '0') localStorage.setItem('mmc-ops', '1');
  if (me) me.checked = localStorage.getItem('mmc-ops') === '1';
} catch {}
me?.addEventListener('change', () => { try { localStorage.setItem('mmc-ops', me.checked ? '1' : '0'); } catch {} });

let resized = 0;
addEventListener('resize', () => { clearTimeout(resized); resized = window.setTimeout(() => last && series(last.cur, range), 150); });
setInterval(() => { if (document.visibilityState === 'visible') load(); }, 60_000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') load(); });
load();
