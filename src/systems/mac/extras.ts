// The great doors of macOS Big Sur, édition MMC (fan-made tribute), loaded the first time one opens: Time Machine (the
// windows of the past in a starry sky, « Restaurer » travels through the time tunnel), Spotlight (the projects, the
// technologies, the apps, the systems), Launchpad (every app, then every project as an app, The Landlord's in a
// folder), Mission Control (the
// windows spread out), the Notification Center (widgets only: it opens with a click on the date and nothing ever pops
// up by itself) and the Control Center. Everything is drawn here; nothing is recorded.
import { isMuted, noise, setMuted, tone } from '../../scripts/sound';
import { SYSTEMS } from '../registry';
import { appleSvg, calIcon, micon } from './icons';
import { BIGSUR } from './wall';
import { calm, coarse, esc, gly, phone, wheelSign, type MCtx } from './types';
import type { XProject } from '../xp/types';

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
/** Closes an overlay on a click outside it (the pointerdown that opened it is let through). */
function away(el: HTMLElement, close: () => void, keep: (t: HTMLElement) => boolean = () => false) {
  const h = (e: PointerEvent) => { const t = e.target as HTMLElement; if (!el.contains(t) && !keep(t)) close(); };
  setTimeout(() => document.addEventListener('pointerdown', h, true), 0);
  return () => document.removeEventListener('pointerdown', h, true);
}

/** A light starfield on a canvas, slowly flying towards the viewer (Time Machine's sky). */
function stars(cv: HTMLCanvasElement) {
  const g = cv.getContext('2d')!;
  const pts = Array.from({ length: 240 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() * 2 + 0.2 }));
  let raf = 0, last = performance.now();
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const w = (cv.width = cv.clientWidth), h = (cv.height = cv.clientHeight);
    g.clearRect(0, 0, w, h);
    for (const p of pts) {
      if (!calm()) p.z -= dt * 0.06;
      if (p.z < 0.2) { p.z = 2.2; p.x = Math.random() * 2 - 1; p.y = Math.random() * 2 - 1; }
      const x = w / 2 + (p.x / p.z) * w * 0.5, y = h * 0.42 + (p.y / p.z) * h * 0.5;
      g.fillStyle = `rgba(225,235,255,${Math.min(1, (2.2 - p.z) / 1.4)})`;
      g.fillRect(x, y, p.z < 0.6 ? 2 : 1, p.z < 0.6 ? 2 : 1);
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}

// ------------------------------------------------------------------ Time Machine
type Snap = { id: string; year: number; month: number; date: string; title: string; sub: string; html: string; restore: () => void; here?: boolean };

export function timeMachine(c: MCtx) {
  if (c.root.querySelector('.tm')) return;
  const { D, S } = c;
  const fmtM = new Intl.DateTimeFormat(D.lang, { month: 'long', year: 'numeric' });
  const lights = '<span class="tmc-l"><i></i><i></i><i></i></span>';
  const proj = (p: XProject): Snap => {
    const [y, m] = (p.started || `${p.year}-01`).split('-').map(Number);
    const img = p.cover || p.card || p.thumb;
    return {
      id: p.slug, year: y || p.year, month: m || 1, date: fmtM.format(new Date(y || p.year, (m || 1) - 1, 1)), title: p.name, sub: p.category,
      html: `<header>${lights}<b>${esc(p.name)}</b></header><div class="tmc-b"><img src="${esc(img)}" alt="" loading="lazy" decoding="async"><span class="tmc-i">${micon(p.icon, 48)}</span></div>`,
      restore: () => c.travel('console', { path: p.href, icon: p.icon }),
    };
  };
  const projects = [...D.projects].sort((a, b) => (b.started || String(b.year)).localeCompare(a.started || String(a.year))).map(proj);
  const xpIcons = D.projects.slice(0, 12).map((p) => `<span>${micon(p.icon, 22)}</span>`).join('');
  const specials: Snap[] = [
    { id: 'mac', year: c.year, month: 12, date: String(c.year), title: S.tmMac, sub: S.tmHere, here: true,
      html: `<header>${lights}<b>macOS Big Sur</b></header><div class="tmc-b tmc-mac" style="background-image:url('${BIGSUR.day}')"><span class="tmc-apple">${appleSvg('#fff')}</span></div>`, restore: () => close() },
    { id: 'xp', year: 2005, month: 12, date: '2005', title: S.tmXp, sub: 'Windows XP',
      html: `<header class="tmc-xph"><b>${esc(D.lang === 'fr' ? 'Mes projets' : 'My Projects')}</b><span class="tmc-xpb"><i></i><i></i><i class="x"></i></span></header><div class="tmc-b tmc-xp"><nav></nav><div class="tmc-xpg">${xpIcons}</div></div>`,
      restore: () => c.travel('xp', { path: D.paths.library, launch: false, year: 2005 }) },
    { id: 'emu', year: 1995, month: 1, date: '1995', title: S.tmEmu, sub: 'ePS5e',
      html: `<header class="tmc-95h"><b>ePS5e</b><span>_ □ ×</span></header><div class="tmc-b tmc-95"><p>MMC</p><small>PRESS START</small></div>`,
      restore: () => { try { sessionStorage.setItem('mmc-xp-open', 'emu:auto'); } catch {} c.travel('xp', { path: D.paths.home, year: 1995, launch: false }); } },
  ];
  // the newest in front, the oldest at the back
  const snaps = [...projects, ...specials].sort((a, b) => b.year - a.year || b.month - a.month);
  const marks: { label: string; i: number }[] = [];
  snaps.forEach((s, i) => {
    const label = s.year === 2026 ? new Intl.DateTimeFormat(D.lang, { month: 'short' }).format(new Date(2026, s.month - 1, 1)) : String(s.year);
    if (!marks.some((m) => m.label === label)) marks.push({ label, i });
  });

  const el = document.createElement('div');
  el.className = 'tm';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', S.timeMachine);
  el.innerHTML = `<canvas class="tm-sky" aria-hidden="true"></canvas><div class="tm-stage">${snaps.map((s, i) => `<button type="button" class="tmc" data-i="${i}" aria-label="${esc(`${s.title} · ${s.date}`)}">${s.html}</button>`).join('')}</div>
    <nav class="tm-line" aria-label="${esc(S.tmStack)}">${[...marks].reverse().map((m) => `<button type="button" data-i="${m.i}"><span>${esc(m.label)}</span></button>`).join('')}<button type="button" class="tm-now" data-i="0"><span>${esc(S.tmToday)}</span></button></nav>
    <p class="tm-hint">${esc(S.tmHint)}</p>
    <footer class="tm-bar"><button type="button" class="tm-btn" data-x="cancel">${esc(S.tmCancel)}</button><p class="tm-date" aria-live="polite"><b></b><small></small></p><button type="button" class="tm-btn tm-go" data-x="restore">${esc(S.tmRestore)}</button></footer>`;
  c.root.appendChild(el);
  const prev = document.activeElement as HTMLElement | null;
  const stop = stars(el.querySelector('.tm-sky') as HTMLCanvasElement);
  const cards = [...el.querySelectorAll<HTMLElement>('.tmc')];
  const dateB = el.querySelector('.tm-date b') as HTMLElement, dateS = el.querySelector('.tm-date small') as HTMLElement;
  const depth = phone() ? 6 : 8;
  let cur = 0;
  const paint = () => {
    cards.forEach((card, i) => {
      const k = i - cur;
      const hide = k < 0 || k >= depth;
      card.style.transform = k < 0 ? 'translate3d(-50%, 30%, 260px) scale(1.1)' : `translate3d(-50%, ${-k * (phone() ? 7 : 6)}%, ${-k * 150}px)`;
      card.style.opacity = hide ? '0' : String(1 - k * 0.09);
      card.style.zIndex = String(100 - Math.abs(k));
      card.style.pointerEvents = hide ? 'none' : '';
      card.tabIndex = k === 0 ? 0 : -1;
      card.classList.toggle('on', k === 0);
    });
    const s = snaps[cur];
    dateB.textContent = cur === 0 ? `${S.tmToday} · ${s.date}` : s.date;
    dateS.textContent = `${s.title} · ${s.sub}`;
    (el.querySelector('.tm-go') as HTMLButtonElement).disabled = !!s.here;
    el.querySelectorAll<HTMLElement>('.tm-line button').forEach((b) => {
      const i = Number(b.dataset.i);
      const next = marks.find((m) => m.i > i)?.i ?? snaps.length;
      b.classList.toggle('on', b.classList.contains('tm-now') ? cur === 0 : cur >= i && cur < next);
    });
  };
  const go = (i: number) => {
    const n = Math.max(0, Math.min(snaps.length - 1, i));
    if (n === cur) return;
    tone(n > cur ? 520 : 640, 0.05, { vol: 0.02, type: 'sine' });
    cur = n;
    paint();
  };
  paint();
  if (!calm()) {
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease-out' });
    cards.slice(0, depth).forEach((card, i) => card.animate([{ translate: '0 60vh' }, { translate: '0 0' }], { duration: 700 + i * 60, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }));
  }
  noise(1.2, { vol: 0.03, freq: 400, q: 0.5 });
  let acc = 0;
  el.addEventListener('wheel', (e) => { e.preventDefault(); acc += e.deltaY * wheelSign(); if (Math.abs(acc) > 60) { go(cur + Math.sign(acc)); acc = 0; } }, { passive: false });
  let y0: number | null = null, swiped = 0;
  el.querySelector('.tm-stage')!.addEventListener('pointerdown', (e) => { y0 = (e as PointerEvent).clientY; });
  el.addEventListener('pointerup', (e) => { if (y0 !== null && Math.abs(e.clientY - y0) > 40) { go(cur + (e.clientY < y0 ? 1 : -1)); swiped = performance.now(); } y0 = null; });
  el.addEventListener('click', (e) => {
    if (performance.now() - swiped < 300) return;
    const t = e.target as HTMLElement;
    const x = t.closest<HTMLElement>('[data-x]')?.dataset.x;
    if (x === 'cancel') return close();
    if (x === 'restore') return restore();
    const card = t.closest<HTMLElement>('.tmc, .tm-line button');
    if (card) { const i = Number(card.dataset.i); if (card.classList.contains('tmc') && i === cur) restore(); else go(i); }
  });
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); go(cur + 1); }
    else if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); go(cur - 1); }
    else if (e.key === 'Enter' && !(e.target as HTMLElement).closest?.('.tm-btn, .tm-line')) { e.preventDefault(); restore(); }
  };
  addEventListener('keydown', keys, true);
  setTimeout(() => (el.querySelector('.tm-go') as HTMLElement).focus({ preventScroll: true }), 50);
  function restore() {
    const s = snaps[cur];
    if (s.here) return close();
    removeEventListener('keydown', keys, true);
    stop();
    s.restore();
  }
  function close() {
    removeEventListener('keydown', keys, true);
    const out = () => { stop(); el.remove(); prev?.focus?.({ preventScroll: true }); };
    if (calm()) out(); else el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).finished.then(out, out);
  }
}

// ------------------------------------------------------------------ the apps everyone lists (Spotlight, Launchpad)
type AppDef = { id: string; icon: string; label: string; t: string; keys: string };
function appsOf(c: MCtx): AppDef[] {
  const { S } = c;
  const vms = SYSTEMS.filter((s) => s.id !== 'mac' && s.id !== 'console' && !s.soon);
  return [
    { id: 'mail', icon: 'mail', label: S.mail, t: 'mail', keys: 'mail email courriel contact' },
    { id: 'photos', icon: 'photos', label: S.photos, t: 'photos', keys: 'photos images captures wallpapers fonds media medias' },
    { id: 'tv', icon: 'tv', label: S.tv, t: 'tv', keys: 'tv trailers bandes-annonces films videos jeux games front row' },
    { id: 'contacts', icon: 'contacts', label: S.contacts, t: 'profile', keys: 'contacts profil profile cv mohamed' },
    { id: 'preview', icon: 'preview', label: S.preview, t: 'preview:cv', keys: 'apercu preview pdf cv' },
    { id: 'calendar', icon: calIcon(c.now(), c.D.lang), label: S.widCal, t: 'notif', keys: 'calendrier calendar date widgets dashboard' },
    { id: 'tm', icon: 'timemachine', label: S.timeMachine, t: 'timemachine', keys: 'time machine passe past histoire' },
    { id: 'mc', icon: 'missioncontrol', label: S.missionControl, t: 'missioncontrol', keys: 'mission control fenetres windows expose' },
    { id: 'prefs', icon: 'prefs', label: S.prefs, t: 'prefs', keys: 'preferences systeme settings reglages' },
    { id: 'parallels', icon: 'parallels', label: S.parallels, t: 'parallels', keys: `parallels desktop vm virtuelle virtual machine boot camp windows pc ${vms.map((s) => `${s.name.fr} ${s.year}`).join(' ')}` },
    { id: 'terminal', icon: 'terminal', label: S.terminal, t: 'terminal', keys: 'terminal shell zsh bash console commande command line cli' },
    { id: 'remoteplay', icon: 'remoteplay', label: S.remotePlay, t: 'remoteplay', keys: 'ps5 playstation console remote play 2026 mmc' },
  ];
}

// ------------------------------------------------------------------ Spotlight
type SlHit = { group: string; label: string; sub: string; icon: string; t: string; keys: string; p?: XProject };

export function spotlight(c: MCtx, anchor: HTMLElement) {
  const old = c.root.querySelector<HTMLElement>('.sl');
  if (old) { old.dispatchEvent(new Event('sl-close')); return; }
  const { D, S } = c;
  const all: SlHit[] = [
    ...appsOf(c).map((a) => ({ group: S.slApps, label: a.label, sub: S.app, icon: a.icon, t: a.t, keys: a.keys })),
    { group: S.slApps, label: S.finder, sub: S.app, icon: 'finder', t: 'finder:projects', keys: 'finder fichiers files' },
    { group: S.slApps, label: S.launchpad, sub: S.app, icon: 'launchpad', t: 'launchpad', keys: 'launchpad apps applications' },
    { group: S.slDocs, label: S.cv, sub: 'PDF', icon: 'pdf', t: 'preview:cv', keys: 'cv curriculum resume pdf' },
    { group: S.slDocs, label: S.cvAts, sub: 'PDF · ATS', icon: 'pdf', t: 'preview:cvAts', keys: 'cv ats resume pdf' },
    { group: S.slContacts, label: D.person.name, sub: S.slMail, icon: 'contacts', t: 'compose', keys: `contact mail email e-mail courriel ecrire write ${D.person.email}` },
    { group: S.slContacts, label: 'LinkedIn', sub: D.person.name, icon: 'safari', t: `url:${D.person.linkedin}`, keys: 'contact linkedin reseau network' },
    { group: S.slContacts, label: 'GitHub', sub: D.person.name, icon: 'safari', t: `url:${D.person.github}`, keys: 'contact github code' },
    ...SYSTEMS.filter((s) => s.id !== 'mac').map((s) => ({ group: S.slSystems, label: s.name[D.lang], sub: String(s.year), icon: s.id === 'console' ? 'console' : 'parallels', t: s.id === 'console' ? 'remoteplay' : `parallels:${s.id}`, keys: `${s.name.fr} ${s.name.en} ${s.year} systeme system` })),
    ...D.projects.map((p) => ({ group: S.projects, label: p.name, sub: `${p.category} · ${p.year}`, icon: p.icon, t: `project:${p.slug}`, keys: `${p.name} ${p.category} ${p.genre} ${p.tagline}`, p })),
  ];
  const techs = [...new Set(D.projects.flatMap((p) => p.tech))];
  const el = document.createElement('div');
  el.className = 'sl';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', S.spotlight);
  el.innerHTML = `<div class="sl-box"><label class="sl-f">${gly('search')}<input type="search" autocomplete="off" spellcheck="false" placeholder="${esc(S.slPlaceholder)}" aria-controls="sl-r"></label><div class="sl-res" hidden><div class="sl-list" id="sl-r" role="listbox"></div><aside class="sl-prev"></aside></div></div>`;
  c.root.appendChild(el);
  anchor.classList.add('open');
  const input = el.querySelector('input') as HTMLInputElement;
  const res = el.querySelector('.sl-res') as HTMLElement;
  const out = el.querySelector('.sl-list') as HTMLElement;
  const prevBox = el.querySelector('.sl-prev') as HTMLElement;
  if (!calm()) el.querySelector('.sl-box')!.animate([{ opacity: 0, scale: '0.97' }, { opacity: 1, scale: '1' }], { duration: 160, easing: 'ease-out' });
  let shown: SlHit[] = [];
  let sel = 0;
  const run = () => {
    const q = norm(input.value.trim());
    if (!q) { res.hidden = true; shown = []; return; }
    res.hidden = false;
    const words = q.split(/\s+/);
    const match = (h: SlHit) => words.every((w) => norm(`${h.label} ${h.keys}`).includes(w));
    const tech = techs.filter((t) => norm(t).includes(q)).slice(0, 3);
    const byTech: SlHit[] = tech.flatMap((t) => D.projects.filter((p) => p.tech.includes(t)).map((p) => ({ group: `${S.slTech} · ${t}`, label: p.name, sub: p.category, icon: p.icon, t: `project:${p.slug}`, keys: '', p })));
    const seen = new Set<string>();
    const hits = [...all.filter(match), ...byTech].filter((h) => { const k = h.t; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 16);
    sel = 0;
    if (!hits.length) { shown = []; out.innerHTML = `<p class="sl-none">${esc(S.slNone)}</p>`; prevBox.innerHTML = ''; return; }
    const groups: [string, SlHit[]][] = [[S.slTop, [hits[0]]]];
    hits.slice(1).forEach((h) => { const g = groups.find(([n]) => n === h.group); if (g) g[1].push(h); else groups.push([h.group, [h]]); });
    shown = groups.flatMap(([, l]) => l);
    let k = 0;
    out.innerHTML = groups.map(([g, list]) => `<section><h4>${esc(g)}</h4>${list.map((h) => `<button type="button" role="option" data-k="${k++}">${micon(h.icon, 20)}<span>${esc(h.label)}</span></button>`).join('')}</section>`).join('');
    paint();
  };
  const order = () => [...out.querySelectorAll<HTMLElement>('[data-k]')];
  const paint = () => {
    order().forEach((b, i) => { b.classList.toggle('on', i === sel); b.setAttribute('aria-selected', String(i === sel)); });
    order()[sel]?.scrollIntoView({ block: 'nearest' });
    const h = shown[sel];
    if (!h) return;
    prevBox.innerHTML = h.p
      ? `<img class="sl-cover" src="${esc(h.p.cover || h.p.card)}" alt="" loading="lazy">${micon(h.icon, 48)}<b>${esc(h.label)}</b><small>${esc(h.sub)}</small><p>${esc(h.p.tagline)}</p>`
      : `${micon(h.icon, 96)}<b>${esc(h.label)}</b><small>${esc(h.sub)}</small>`;
  };
  const go = (i: number) => { const h = shown[i]; if (!h) return; close(); c.open(h.t); };
  input.addEventListener('input', run);
  input.addEventListener('keydown', (e) => {
    const n = order().length;
    if (e.key === 'ArrowDown' && n) { e.preventDefault(); sel = (sel + 1) % n; paint(); }
    else if (e.key === 'ArrowUp' && n) { e.preventDefault(); sel = (sel + n - 1) % n; paint(); }
    else if (e.key === 'Enter') { e.preventDefault(); go(sel); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
  });
  out.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-k]'); if (b) go(order().indexOf(b)); });
  out.addEventListener('pointermove', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-k]'); if (b && (e as PointerEvent).pointerType === 'mouse') { const i = order().indexOf(b); if (i !== sel) { sel = i; paint(); } } });
  const off = away(el.querySelector('.sl-box') as HTMLElement, () => close(), (t) => anchor.contains(t));
  el.addEventListener('sl-close', () => close());
  function close() { off(); el.remove(); anchor.classList.remove('open'); }
  setTimeout(() => input.focus(), 20);
}

// ------------------------------------------------------------------ Launchpad
export function launchpad(c: MCtx) {
  const old = c.root.querySelector<HTMLElement>('.lp');
  if (old) { old.dispatchEvent(new Event('lp-close')); return; }
  const { D, S } = c;
  type Tile = { icon: string; label: string; t: string; keys: string };
  type Folder = { id: string; label: string; items: Tile[] };
  const apps: Tile[] = appsOf(c).map((a) => ({ icon: a.icon, label: a.label, t: a.t, keys: a.keys }));
  const tileOf = (p: XProject): Tile => ({ icon: p.icon, label: p.name, t: `project:${p.slug}`, keys: `${p.category} ${p.genre} ${p.tech.join(' ')}` });
  // The Landlord's apps share a folder named after the suite, as an app suite does in Launchpad; a search still finds each.
  const suite = D.shelves.find((s) => s.id === 'landlord')?.slugs ?? [];
  const inSuite = D.projects.filter((p) => suite.includes(p.slug));
  const folders: Folder[] = inSuite.length ? [{ id: 'landlord', label: inSuite[0].name, items: inSuite.map(tileOf) }] : [];
  const home: (Tile | Folder)[] = [...apps, ...folders, ...D.projects.filter((p) => !suite.includes(p.slug)).map(tileOf)];
  const every: Tile[] = [...apps, ...D.projects.map(tileOf)];
  const app = (t: Tile) => `<button type="button" class="lp-i" data-t="${esc(t.t)}">${micon(t.icon, 96)}<span>${esc(t.label)}</span></button>`;
  const cell = (t: Tile | Folder) => ('items' in t
    ? `<button type="button" class="lp-i" data-f="${esc(t.id)}" aria-haspopup="dialog"><i class="lp-fi" aria-hidden="true">${t.items.slice(0, 9).map((i) => micon(i.icon, 24)).join('')}</i><span>${esc(t.label)}</span></button>`
    : app(t));
  const el = document.createElement('div');
  el.className = 'lp';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', S.launchpad);
  el.innerHTML = `<label class="lp-s">${gly('search')}<input type="search" autocomplete="off" placeholder="${esc(S.lpSearch)}" aria-label="${esc(S.lpSearch)}"></label><div class="lp-pages"><div class="lp-track"></div></div><nav class="lp-dots"></nav>`;
  c.root.appendChild(el);
  const track = el.querySelector('.lp-track') as HTMLElement;
  const dots = el.querySelector('.lp-dots') as HTMLElement;
  const input = el.querySelector('input') as HTMLInputElement;
  let page = 0, pages = 1;
  const per = () => (phone() ? 20 : innerWidth < 1100 ? 30 : 35);
  const render = () => {
    const q = norm(input.value.trim());
    const list: (Tile | Folder)[] = q ? every.filter((t) => norm(`${t.label} ${t.keys}`).includes(q)) : home;
    const n = per();
    pages = Math.max(1, Math.ceil(list.length / n));
    page = Math.min(page, pages - 1);
    track.innerHTML = [...Array(pages)].map((_, k) => `<div class="lp-page">${list.slice(k * n, k * n + n).map(cell).join('')}</div>`).join('');
    dots.innerHTML = pages > 1 ? [...Array(pages)].map((_, k) => `<button type="button" data-p="${k}" aria-label="${k + 1}"></button>`).join('') : '';
    turn(page, false);
  };
  const turn = (p: number, anim = true) => {
    page = Math.max(0, Math.min(pages - 1, p));
    track.style.transition = anim && !calm() ? '' : 'none';
    track.style.transform = `translateX(${-page * 100}%)`;
    dots.querySelectorAll<HTMLElement>('button').forEach((b, k) => b.classList.toggle('on', k === page));
  };
  // An open folder: a frosted panel over the blurred pages, its apps in a grid; a click beside it or Escape closes it.
  let fold: HTMLElement | null = null;
  const openFolder = (id: string) => {
    const f = folders.find((x) => x.id === id);
    if (!f) return;
    const cols = Math.min(phone() ? 3 : 4, Math.ceil(Math.sqrt(f.items.length)));
    fold = document.createElement('div');
    fold.className = 'lp-fo';
    fold.dataset.f = id;
    fold.setAttribute('role', 'dialog');
    fold.setAttribute('aria-label', f.label);
    fold.innerHTML = `<div class="lp-fp"><h3 class="lp-ft">${esc(f.label)}</h3><div class="lp-fg" style="--cols:${cols}">${f.items.map(app).join('')}</div></div>`;
    el.appendChild(fold);
    el.classList.add('lp-fon');
    if (!calm()) (fold.firstElementChild as HTMLElement).animate([{ opacity: 0, transform: 'scale(0.85)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
    fold.querySelector<HTMLElement>('.lp-i')?.focus({ preventScroll: true });
  };
  const closeFolder = (refocus = true) => {
    const f = fold;
    if (!f) return;
    fold = null;
    el.classList.remove('lp-fon');
    if (refocus) track.querySelector<HTMLElement>(`[data-f="${CSS.escape(f.dataset.f ?? '')}"]`)?.focus({ preventScroll: true });
    const gone = () => f.remove();
    if (calm()) gone(); else f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).finished.then(gone, gone);
  };
  render();
  input.addEventListener('input', () => { closeFolder(false); page = 0; render(); });
  if (!calm()) {
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
    track.animate([{ transform: `translateX(${-page * 100}%) scale(1.12)`, opacity: 0 }, { transform: `translateX(${-page * 100}%)`, opacity: 1 }], { duration: 320, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
  }
  c.root.classList.add('lp-on');
  const close = (then?: () => void) => {
    removeEventListener('keydown', keys, true);
    c.root.classList.remove('lp-on');
    const outF = () => { el.remove(); then?.(); };
    if (calm()) outF(); else el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.06)' }], { duration: 200, easing: 'ease-in', fill: 'forwards' }).finished.then(outF, outF);
  };
  el.addEventListener('lp-close', () => close());
  el.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const tile = t.closest<HTMLElement>('.lp-i');
    if (tile?.dataset.f) { openFolder(tile.dataset.f); return; }
    if (tile) { const to = tile.dataset.t!; close(() => c.open(to)); return; }
    if (fold) { if (!t.closest('.lp-fp')) closeFolder(); return; }
    const p = t.closest<HTMLElement>('[data-p]')?.dataset.p;
    if (p) { turn(Number(p)); return; }
    if (!t.closest('.lp-s')) close();
  });
  let acc = 0, lastTurn = 0;
  el.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (fold) return;
    acc += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(acc) > 60 && performance.now() - lastTurn > 350) { turn(page + Math.sign(acc)); acc = 0; lastTurn = performance.now(); }
  }, { passive: false });
  let x0: number | null = null;
  el.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
  el.addEventListener('pointerup', (e) => { if (x0 !== null && !fold && Math.abs(e.clientX - x0) > 50) { turn(page + (e.clientX < x0 ? 1 : -1)); el.addEventListener('click', (k) => k.stopPropagation(), { capture: true, once: true }); } x0 = null; });
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && fold) { e.preventDefault(); e.stopPropagation(); closeFolder(); }
    else if (e.key === 'Escape' || e.key === 'F4') { e.preventDefault(); e.stopPropagation(); close(); }
    else if (fold) return;
    else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !input.value) { e.preventDefault(); turn(page + (e.key === 'ArrowRight' ? 1 : -1)); }
    else if (e.key === 'Enter' && input.value) { e.preventDefault(); (track.querySelector('.lp-i') as HTMLElement | null)?.click(); }
  };
  addEventListener('keydown', keys, true);
  setTimeout(() => { if (!coarse()) input.focus({ preventScroll: true }); }, 30);
}

// ------------------------------------------------------------------ Mission Control
export function missionControl(c: MCtx) {
  const old = c.root.querySelector<HTMLElement>('.mcx');
  if (old) { old.dispatchEvent(new Event('mcx-close')); return; }
  const { S } = c;
  const wins = c.wm.list().filter((w) => !w.minimized);
  const el = document.createElement('div');
  el.className = 'mcx';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', S.missionControl);
  el.innerHTML = `<div class="mcx-bg"></div><nav class="mcx-spaces"><button type="button" class="mcx-sp on" data-a="desk"><span style="background-image:var(--wall)"></span><small>${esc(S.mcDesktop)}</small></button></nav>${wins.length ? '' : `<p class="mcx-none">${esc(S.mcEmpty)}</p>`}<div class="mcx-labels"></div>`;
  c.root.appendChild(el);
  c.root.classList.add('mc-on');
  const labels = el.querySelector('.mcx-labels') as HTMLElement;
  // lay the windows out in a grid, each one scaled into its cell, never larger than itself
  const top = 120, bottom = innerHeight - (phone() ? 90 : 110), left = 30, right = innerWidth - 30;
  const n = wins.length, cols = Math.min(n, Math.ceil(Math.sqrt(n * ((right - left) / Math.max(1, bottom - top)) / 1.4))) || 1, rows = Math.ceil(n / cols) || 1;
  const cw = (right - left) / cols, ch = (bottom - top) / rows;
  wins.forEach((w, i) => {
    const r = w.el.getBoundingClientRect();
    const col = i % cols, row = Math.floor(i / cols);
    const s = Math.min(1, (cw * 0.86) / r.width, (ch * 0.78) / r.height);
    const tx = left + col * cw + cw / 2 - (r.width * s) / 2, ty = top + row * ch + (ch * 0.86 - r.height * s) / 2;
    w.el.classList.add('mc-win');
    w.el.style.transformOrigin = '0 0';
    w.el.style.transform = `translate(${tx - r.left}px, ${ty - r.top}px) scale(${s})`;
    labels.insertAdjacentHTML('beforeend', `<span class="mcx-lab" style="left:${tx + (r.width * s) / 2}px;top:${ty + r.height * s + 8}px">${micon(w.opts.appIcon ?? w.opts.icon, 18)}<b>${esc(w.opts.title || w.opts.app)}</b></span>`);
  });
  tone(330, 0.25, { vol: 0.02, glide: 1.5 });
  if (!calm()) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
  const pick = (e: PointerEvent) => {
    const t = e.target as HTMLElement;
    const wEl = t.closest<HTMLElement>('.bw.mc-win');
    if (wEl) { e.preventDefault(); e.stopPropagation(); const w = wins.find((x) => x.el === wEl); close(); w?.focus(); return; }
    if (el.contains(t) || t.closest('.m-desk')) { e.preventDefault(); close(); }
  };
  c.root.addEventListener('pointerdown', pick, true);
  const keys = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'F3' || (e.key === 'ArrowDown' && e.ctrlKey)) { e.preventDefault(); e.stopPropagation(); close(); } };
  addEventListener('keydown', keys, true);
  el.addEventListener('mcx-close', () => close());
  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    c.root.removeEventListener('pointerdown', pick, true);
    removeEventListener('keydown', keys, true);
    c.root.classList.remove('mc-on');
    wins.forEach((w) => { w.el.style.transform = ''; });
    const done = () => { el.remove(); wins.forEach((w) => { w.el.classList.remove('mc-win'); w.el.style.transformOrigin = ''; }); };
    if (calm()) done(); else el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).finished.then(() => setTimeout(done, 80), done);
  }
}

// ------------------------------------------------------------------ the Notification Center: widgets, by a click only
let ncTimer = 0;
export function notificationCenter(c: MCtx, anchor: HTMLElement) {
  const old = c.root.querySelector<HTMLElement>('.nc');
  if (old) { old.dispatchEvent(new Event('nc-close')); return; }
  c.root.querySelector<HTMLElement>('.ccx')?.dispatchEvent(new Event('cc-close'));
  const { D, S } = c;
  const d = c.now();
  const wd = [...Array(7)].map((_, i) => new Intl.DateTimeFormat(D.lang, { weekday: 'narrow' }).format(new Date(2024, 0, 1 + i)));
  const firstDay = new Date(d.getFullYear(), d.getMonth(), 1), days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), lead = (firstDay.getDay() + 6) % 7;
  const cal = `${wd.map((w) => `<b>${w}</b>`).join('')}${'<i></i>'.repeat(lead)}${[...Array(days)].map((_, i) => `<span${i + 1 === d.getDate() ? ' class="on"' : ''}>${i + 1}</span>`).join('')}`;
  const recent = c.recent().slice(0, 3).map((s) => c.bySlug(s)!).filter(Boolean);
  const el = document.createElement('div');
  el.className = 'nc';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', S.notifCenter);
  el.innerHTML = `<p class="nc-none">${esc(S.noNotif)}</p>
    <section class="wd wd-m wd-cal" aria-label="${esc(S.widCal)}"><header><small>${esc(new Intl.DateTimeFormat(D.lang, { weekday: 'long' }).format(d))}</small><b>${d.getDate()}</b><span>${esc(new Intl.DateTimeFormat(D.lang, { month: 'long', year: 'numeric' }).format(d))}</span></header><div class="wd-g">${cal}</div></section>
    <div class="wd-pair">
      <section class="wd wd-s wd-clock" aria-label="${esc(S.widClock)}"><div class="wd-face">${[...Array(12)].map((_, i) => `<i style="--a:${i * 30}deg"></i>`).join('')}<b class="h"></b><b class="m"></b><b class="s"></b></div><small>Tunis</small></section>
      <section class="wd wd-s wd-note" aria-label="${esc(S.widNote)}"><h4>${esc(S.widNote)}</h4><p>${esc(S.noteText).replace(/\n/g, '<br>')}</p></section>
    </div>
    <section class="wd wd-m wd-card" aria-label="${esc(S.widCard)}"><img src="${esc(D.person.photo)}" alt="" width="56" height="56"><div><b>${esc(D.person.name)}</b><small>${esc(D.person.role)}</small><small>${esc(D.person.location)}</small></div><p><button type="button" class="mbtn mbtn-blue" data-t="compose">${esc(S.writeMail)}</button><button type="button" class="mbtn" data-t="preview:cv">CV</button></p></section>
    <section class="wd wd-m wd-stats" aria-label="${esc(S.widStats)}">${D.profile.stats.slice(0, 4).map(([v, l]) => `<div><b>${esc(v)}</b><small>${esc(l)}</small></div>`).join('')}</section>
    ${recent.length ? `<section class="wd wd-m wd-rec" aria-label="${esc(S.widRecent)}"><h4>${esc(S.widRecent)}</h4>${recent.map((p) => `<button type="button" data-t="project:${esc(p.slug)}">${micon(p.icon, 28)}<span><b>${esc(p.name)}</b><small>${esc(p.category)}</small></span></button>`).join('')}</section>` : ''}
    <button type="button" class="nc-edit" disabled>${esc(S.editWidgets)}</button>`;
  c.root.appendChild(el);
  anchor.classList.add('open');
  const tickC = () => {
    const t = new Date();
    const set = (k: string, a: number) => { (el.querySelector(`.wd-face .${k}`) as HTMLElement).style.transform = `rotate(${a}deg)`; };
    // Tunis: UTC+1 all year
    const h = (t.getUTCHours() + 1) % 24;
    set('h', (h % 12) * 30 + t.getUTCMinutes() / 2); set('m', t.getUTCMinutes() * 6); set('s', t.getUTCSeconds() * 6);
  };
  tickC();
  clearInterval(ncTimer);
  ncTimer = window.setInterval(tickC, 1000);
  if (!calm()) el.animate([{ transform: 'translateX(110%)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)' });
  const keys = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
  addEventListener('keydown', keys, true);
  const off = away(el, () => close(), (t) => anchor.contains(t));
  el.addEventListener('nc-close', () => close());
  el.addEventListener('click', (e) => { const t = (e.target as HTMLElement).closest<HTMLElement>('[data-t]')?.dataset.t; if (t) { close(); c.open(t); } });
  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    off();
    clearInterval(ncTimer);
    removeEventListener('keydown', keys, true);
    anchor.classList.remove('open');
    if (calm()) el.remove(); else el.animate([{ transform: 'none' }, { transform: 'translateX(110%)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' }).finished.then(() => el.remove(), () => el.remove());
  }
}

// ------------------------------------------------------------------ the Control Center
export function controlCenter(c: MCtx, anchor: HTMLElement) {
  const old = c.root.querySelector<HTMLElement>('.ccx');
  if (old) { old.dispatchEvent(new Event('cc-close')); return; }
  c.root.querySelector<HTMLElement>('.nc')?.dispatchEvent(new Event('nc-close'));
  const { S } = c;
  const on = (k: string, def = true) => (def ? c.pref(k) !== '0' : c.pref(k) === '1');
  const dark = () => c.root.classList.contains('dark');
  const full = () => !!document.fullscreenElement;
  const canFull = !coarse() && innerWidth >= 900 && !!document.documentElement.requestFullscreen;
  const tog = (k: string, g: string, label: string, sub: string, state: boolean) => `<button type="button" class="cc-t${state ? ' on' : ''}" data-k="${k}" aria-pressed="${state}"><i>${g}</i><span><b>${esc(label)}</b><small>${esc(sub)}</small></span></button>`;
  const WIFI = '<svg viewBox="0 0 18 14"><path d="M9 12.6 6.6 10a3.4 3.4 0 0 1 4.8 0ZM3.9 7.4a7.4 7.4 0 0 1 10.2 0l-1.3 1.3a5.6 5.6 0 0 0-7.6 0ZM1.2 4.6a11.2 11.2 0 0 1 15.6 0l-1.3 1.3a9.4 9.4 0 0 0-13 0Z" fill="currentColor"/></svg>';
  const BT = '<svg viewBox="0 0 16 16"><path d="M4.5 4.8 11 10.6 8 13.4V2.6l3 2.8-6.5 5.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  const AIR = '<svg viewBox="0 0 16 16"><circle cx="8" cy="9" r="1.6" fill="currentColor"/><path d="M5 11.6a4 4 0 1 1 6 0M2.8 13.4a7 7 0 1 1 10.4 0" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
  const el = document.createElement('div');
  el.className = 'ccx';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', S.controlCenter);
  const render = () => {
    el.innerHTML = `<div class="cc-grid">
      <section class="cc-m cc-net">${tog('wifi', WIFI, S.wifi, on('wifi') ? 'MMC' : S.off, on('wifi'))}${tog('bt', BT, S.bluetooth, on('bt') ? S.on : S.off, on('bt'))}${tog('air', AIR, S.airdrop, on('air') ? S.airdropSub : S.off, on('air'))}</section>
      <section class="cc-m cc-side">${tog('dnd', gly('moon'), S.dnd, on('dnd', false) ? S.on : S.off, on('dnd', false))}
        <div class="cc-two"><button type="button" class="cc-sq${dark() ? ' on' : ''}" data-k="dark" aria-pressed="${dark()}"><i>${gly('moon')}</i><small>${esc(S.darkMode)}</small></button>${canFull ? `<button type="button" class="cc-sq${full() ? ' on' : ''}" data-k="full" aria-pressed="${full()}"><i>${gly('expand')}</i><small>${esc(S.fullScreen)}</small></button>` : `<button type="button" class="cc-sq" data-k="calm" aria-pressed="${calm()}"><i>${gly('ring')}</i><small>${esc(S.reduceMotion)}</small></button>`}</div></section>
      <section class="cc-m cc-wide"><b>${esc(S.display)}</b><label class="cc-sl"><i>${gly('sun')}</i><input type="range" min="30" max="100" value="${Number(c.pref('bright') ?? 100)}" data-k="bright" aria-label="${esc(S.display)}"></label></section>
      <section class="cc-m cc-wide"><b>${esc(S.sound)}</b><label class="cc-sl"><i>${gly(isMuted() ? 'mute' : 'speaker')}</i><input type="range" min="0" max="100" value="${isMuted() ? 0 : Number(c.pref('vol') ?? 100)}" data-k="vol" aria-label="${esc(S.sound)}"></label></section>
      <section class="cc-m cc-wide cc-play">${micon('tv', 36)}<span><b>${esc(S.nowPlaying)}</b><small>${esc(S.tv)}</small></span><button type="button" class="cc-pb" data-k="tv" aria-label="${esc(S.openTv)}">${gly('play')}</button></section>
    </div>`;
  };
  render();
  c.root.appendChild(el);
  anchor.classList.add('open');
  const r = anchor.getBoundingClientRect();
  el.style.right = `${Math.max(6, innerWidth - r.right - 60)}px`;
  if (!calm()) el.animate([{ opacity: 0, transform: 'translateY(-6px) scale(0.98)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'ease-out' });
  el.addEventListener('click', (e) => {
    const k = (e.target as HTMLElement).closest<HTMLElement>('[data-k]')?.dataset.k;
    if (!k || (e.target as HTMLElement).closest('input')) return;
    if (k === 'wifi' || k === 'bt' || k === 'air') c.setPref(k, on(k) ? '0' : '1');
    else if (k === 'dnd') c.setPref('dnd', on('dnd', false) ? '0' : '1');
    else if (k === 'dark') c.setPref('appearance', dark() ? 'light' : 'dark');
    else if (k === 'full') { if (full()) document.exitFullscreen?.().catch(() => {}); else document.documentElement.requestFullscreen?.().catch(() => {}); setTimeout(render, 200); return; }
    else if (k === 'calm') { const v = !calm(); document.documentElement.classList.toggle('calm', v); try { localStorage.setItem('mmc-calm', v ? '1' : '0'); } catch {} }
    else if (k === 'tv') { close(); c.open('tv'); return; }
    tone(1200, 0.03, { vol: 0.02 });
    render();
  });
  el.addEventListener('input', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.dataset.k === 'bright') c.setPref('bright', t.value);
    else if (t.dataset.k === 'vol') { const v = Number(t.value); if (isMuted() && v > 0) setMuted(false); if (v === 0 && !isMuted()) setMuted(true); c.setPref('vol', String(v)); (t.previousElementSibling as HTMLElement).innerHTML = gly(v === 0 ? 'mute' : 'speaker'); }
  });
  el.addEventListener('change', (e) => { if ((e.target as HTMLInputElement).dataset.k === 'vol' && !isMuted()) tone(880, 0.08, { vol: 0.05 }); });
  const keys = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
  addEventListener('keydown', keys, true);
  const off = away(el, () => close(), (t) => !!t.closest('[data-cc]'));
  el.addEventListener('cc-close', () => close());
  function close() { off(); removeEventListener('keydown', keys, true); anchor.classList.remove('open'); el.remove(); }
}

