// The spectacular doors of Mac OS X Leopard, édition MMC (fan-made tribute): Time Machine (the windows of the past,
// stacked in a starry sky, a timeline of years then of the months of 2026, « Restaurer » travels through the time
// tunnel), Front Row (the console's games and trailers, a door to 2026), Spotlight, Dashboard and MouseCraft in the
// menu bar. Everything is drawn here; nothing is recorded.
import { noise, tone } from '../../scripts/sound';
import { appleSvg, micon, MICONS } from './icons';
import { sdSrc, wheelSign, type MCtx } from './types';
import type { XProject } from '../xp/types';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
const phone = () => innerWidth < 700;
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** A light starfield on a canvas, slowly flying towards the viewer (Time Machine's sky, Front Row's floor). */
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
      const a = Math.min(1, (2.2 - p.z) / 1.4);
      g.fillStyle = `rgba(225,235,255,${a})`;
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
    { id: 'mac', year: 2007, month: 10, date: '2007', title: S.tmMac, sub: S.tmHere, here: true,
      html: `<header>${lights}<b>Mac OS X</b></header><div class="tmc-b tmc-mac m-aurora"><span class="tmc-apple">${appleSvg('#fff')}</span></div>`, restore: () => close() },
    { id: 'xp', year: 2005, month: 12, date: '2005', title: S.tmXp, sub: 'Windows XP',
      html: `<header class="tmc-xph"><b>${esc(D.lang === 'fr' ? 'Mes projets' : 'My Projects')}</b><span class="tmc-xpb"><i></i><i></i><i class="x"></i></span></header><div class="tmc-b tmc-xp"><nav></nav><div class="tmc-xpg">${xpIcons}</div></div>`,
      restore: () => c.travel('xp', { path: D.paths.library, launch: false }) },
    { id: 'emu', year: 1995, month: 1, date: '1995', title: S.tmEmu, sub: 'ePS5e',
      html: `<header class="tmc-95h"><b>ePS5e</b><span>_ □ ×</span></header><div class="tmc-b tmc-95"><p>MMC</p><small>PRESS START</small></div>`,
      restore: () => { try { sessionStorage.setItem('mmc-xp-open', 'emu:auto'); } catch {} c.travel('xp', { path: D.paths.home, year: 1995, launch: false }); } },
  ];
  // the newest in front, the oldest at the back
  const snaps = [...projects, ...specials].sort((a, b) => b.year - a.year || b.month - a.month);
  // the timeline: the months of 2026, then one mark per year, then 2007, 2005, 1995 (oldest at the top, as on the Mac)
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
  // a swipe up goes back in time, down comes forward; the click that ends a swipe is not a choice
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

// ------------------------------------------------------------------ Front Row
type FrItem = { label: string; sub?: string; img: string; run: () => void; list?: () => FrItem[] };

export function frontRow(c: MCtx) {
  if (c.root.querySelector('.fr')) return;
  const { D, S } = c;
  const trailerOf = (p: XProject) => p.videos.find((v) => v.src.includes('/trailer/'));
  const games: () => FrItem[] = () => [...D.projects].sort((a, b) => Number(b.playable) - Number(a.playable)).map((p) => ({
    label: p.name, sub: p.playable ? S.frPlayable : p.category, img: p.icon,
    run: () => { stopAll(); c.travel('console', { path: p.href, icon: p.icon }); },
  }));
  const trailers: () => FrItem[] = () => D.projects.filter(trailerOf).map((p) => ({ label: p.name, sub: p.category, img: trailerOf(p)!.poster || p.icon, run: () => play(p) }));
  const top: FrItem[] = [
    { label: S.frGames, img: D.projects.find((p) => p.playable)?.icon || D.projects[0].icon, run: () => {}, list: games },
    { label: S.frTrailers, img: trailerOf(D.projects.find(trailerOf) ?? D.projects[0])?.poster || D.projects[0].icon, run: () => {}, list: trailers },
    { label: S.frConsole, sub: S.frConsoleSub, img: 'diskConsole', run: () => { stopAll(); c.travel('console', { path: D.paths.home, launch: false }); } },
  ];
  const el = document.createElement('div');
  el.className = 'fr';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', S.frontRow);
  el.innerHTML = `<div class="fr-floor" aria-hidden="true"></div><button type="button" class="fr-x">‹ ${esc(S.back)}</button><figure class="fr-art"><img alt=""></figure><div class="fr-menu"><h2 id="fr-h"></h2><ul role="listbox" tabindex="0" aria-labelledby="fr-h"></ul></div><p class="fr-hint">${esc(S.frHint)}</p><div class="fr-play" hidden><video controls playsinline></video></div>`;
  c.root.appendChild(el);
  const art = el.querySelector('.fr-art img') as HTMLImageElement;
  const h2 = el.querySelector('.fr-menu h2') as HTMLElement;
  const ul = el.querySelector('.fr-menu ul') as HTMLElement;
  const box = el.querySelector('.fr-play') as HTMLElement;
  const video = box.querySelector('video') as HTMLVideoElement;
  const stack: { title: string; items: FrItem[]; sel: number }[] = [];
  const src = (img: string) => MICONS[img] ?? img;
  const show = (title: string, items: FrItem[], sel = 0) => { stack.push({ title, items, sel }); render(); };
  function render() {
    const lv = stack[stack.length - 1];
    h2.textContent = lv.title;
    ul.innerHTML = lv.items.map((it, i) => `<li role="option" id="fr-o-${i}" data-i="${i}"${i === lv.sel ? ' class="on" aria-selected="true"' : ''}><span>${esc(it.label)}</span>${it.sub ? `<small>${esc(it.sub)}</small>` : ''}${it.list ? '<i aria-hidden="true">›</i>' : ''}</li>`).join('');
    select(lv.sel, false);
  }
  function select(i: number, sound = true) {
    const lv = stack[stack.length - 1];
    lv.sel = (i + lv.items.length) % lv.items.length;
    ul.querySelectorAll('li').forEach((li, k) => { li.classList.toggle('on', k === lv.sel); li.setAttribute('aria-selected', String(k === lv.sel)); });
    ul.setAttribute('aria-activedescendant', `fr-o-${lv.sel}`);
    ul.querySelector('li.on')?.scrollIntoView({ block: 'nearest' });
    art.src = src(lv.items[lv.sel].img);
    if (sound) tone(1500, 0.03, { vol: 0.02, type: 'sine' });
  }
  function enter() {
    const lv = stack[stack.length - 1];
    const it = lv.items[lv.sel];
    tone(880, 0.06, { vol: 0.03, type: 'sine' });
    if (it.list) show(it.label, it.list());
    else it.run();
  }
  function back() {
    if (!box.hidden) { video.pause(); box.hidden = true; ul.focus({ preventScroll: true }); return; }
    if (stack.length > 1) { stack.pop(); render(); tone(440, 0.06, { vol: 0.03, type: 'sine' }); return; }
    close();
  }
  function play(p: XProject) {
    const v = trailerOf(p);
    if (!v) return;
    video.poster = v.poster;
    video.src = sdSrc(v.src);
    box.hidden = false;
    video.focus();
    video.play().catch(() => {});
  }
  video.addEventListener('ended', () => { box.hidden = true; ul.focus({ preventScroll: true }); });
  const stopAll = () => { video.pause(); removeEventListener('keydown', keys, true); };
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Escape' || (e.key === 'ArrowLeft' && box.hidden)) { e.preventDefault(); e.stopPropagation(); back(); }
    else if (!box.hidden) return;
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); select(stack[stack.length - 1].sel + (e.key === 'ArrowDown' ? 1 : -1)); }
    else if (e.key === 'Enter' || e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); enter(); }
  };
  addEventListener('keydown', keys, true);
  ul.addEventListener('click', (e) => { const li = (e.target as HTMLElement).closest<HTMLElement>('li'); if (!li) return; const i = Number(li.dataset.i); if (i === stack[stack.length - 1].sel || matchMedia('(hover: none)').matches) { select(i, false); enter(); } else select(i); });
  ul.addEventListener('pointerover', (e) => { const li = (e.target as HTMLElement).closest<HTMLElement>('li'); if (li && (e as PointerEvent).pointerType === 'mouse') select(Number(li.dataset.i), false); });
  el.addEventListener('click', (e) => { const t = e.target as HTMLElement; if (t === el || t.classList.contains('fr-floor') || t.closest('.fr-x')) back(); });
  show(S.frontRow, top);
  const prev = document.activeElement as HTMLElement | null;
  ul.focus({ preventScroll: true });
  // the desktop sinks away, Front Row rises from the dark
  if (!calm()) {
    c.root.querySelectorAll<HTMLElement>('.m-layer, .m-desk, .m-dock, .m-bar').forEach((n) => n.animate([{ scale: '1', opacity: 1 }, { scale: '0.86', opacity: 0 }], { duration: 550, easing: 'cubic-bezier(0.5, 0, 0.6, 1)', fill: 'forwards' }));
    el.animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], { duration: 900, easing: 'ease-out' });
  }
  [392, 523.3, 784].forEach((f, i) => tone(f, 0.9, { type: 'sine', vol: 0.035, delay: i * 0.07 }));
  function close() {
    removeEventListener('keydown', keys, true);
    video.pause();
    c.root.querySelectorAll<HTMLElement>('.m-layer, .m-desk, .m-dock, .m-bar').forEach((n) => n.getAnimations().forEach((a) => a.cancel()));
    const out = () => { el.remove(); prev?.focus?.({ preventScroll: true }); };
    if (calm()) out(); else el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).finished.then(out, out);
  }
}

// ------------------------------------------------------------------ Spotlight
type SlHit = { group: string; label: string; sub: string; icon: string; run: () => void; keys: string };

export function spotlight(c: MCtx, anchor: HTMLElement) {
  const old = c.root.querySelector('.m-sl');
  if (old) { old.remove(); anchor.classList.remove('open'); return; }
  const { D, S } = c;
  const fr = D.lang === 'fr';
  const all: SlHit[] = [
    { group: S.slDocs, label: S.cv, sub: 'PDF', icon: 'pdf', run: () => c.open('preview:cv'), keys: 'cv curriculum resume pdf' },
    { group: S.slDocs, label: S.cvAts, sub: 'PDF · ATS', icon: 'pdf', run: () => c.open('preview:cvAts'), keys: 'cv ats resume pdf' },
    { group: S.slContacts, label: D.person.name, sub: S.slMail, icon: 'mail', run: () => c.open('mail'), keys: `contact mail email e-mail courriel ecrire write ${D.person.email}` },
    { group: S.slContacts, label: 'LinkedIn', sub: D.person.name, icon: 'globe', run: () => c.open(`url:${D.person.linkedin}`), keys: 'contact linkedin reseau network' },
    { group: S.slContacts, label: 'GitHub', sub: D.person.name, icon: 'globe', run: () => c.open(`url:${D.person.github}`), keys: 'contact github code' },
    ...[['finder', S.finder, 'finder:projects'], ['mail', S.mail, 'mail'], ['prefs', S.prefs, 'prefs'], ['timemachine', S.timeMachine, 'timemachine'], ['frontrow', S.frontRow, 'frontrow'], ['dashboard', S.dashboard, 'dashboard']].map(([icon, label, t]) => ({ group: S.slApps, label, sub: 'Application', icon, run: () => c.open(t), keys: `${label} app` })),
    ...D.projects.map((p) => ({ group: S.projects, label: p.name, sub: p.category, icon: p.icon, run: () => c.open(`project:${p.slug}`), keys: `${p.name} ${p.category} ${p.genre} ${p.tagline}` })),
  ];
  const techs = [...new Set(D.projects.flatMap((p) => p.tech))];
  const el = document.createElement('div');
  el.className = 'm-sl';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', S.spotlight);
  el.innerHTML = `<label class="m-sl-f"><b>${esc(S.spotlight)}</b><input type="search" autocomplete="off" spellcheck="false" aria-controls="m-sl-r"></label><div class="m-sl-r" id="m-sl-r" role="listbox"></div>`;
  c.root.appendChild(el);
  anchor.classList.add('open');
  const input = el.querySelector('input') as HTMLInputElement;
  input.focus();
  const out = el.querySelector('.m-sl-r') as HTMLElement;
  let shown: SlHit[] = []; // in the order of the screen, group after group
  let sel = 0;
  const run = () => {
    const q = norm(input.value.trim());
    if (!q) { out.innerHTML = ''; shown = []; return; }
    const words = q.split(/\s+/);
    const match = (h: SlHit) => words.every((w) => norm(`${h.label} ${h.keys}`).includes(w));
    // a technology: the projects built with it
    const tech = techs.filter((t) => norm(t).includes(q)).slice(0, 3);
    const byTech: SlHit[] = tech.flatMap((t) => D.projects.filter((p) => p.tech.includes(t)).map((p) => ({ group: `${S.slTech} · ${t}`, label: p.name, sub: p.category, icon: p.icon, run: () => c.open(`project:${p.slug}`), keys: '' })));
    const direct = all.filter(match);
    const seen = new Set<string>();
    const hits = [...direct, ...byTech].filter((h) => { const k = `${h.icon}${h.label}`; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 14);
    sel = 0;
    if (!hits.length) { shown = []; out.innerHTML = `<p class="m-sl-none">${esc(S.slNone)}</p>`; return; }
    const groups: [string, SlHit[]][] = [[S.slTop, [hits[0]]]];
    hits.slice(1).forEach((h) => { const g = groups.find(([n]) => n === h.group); if (g) g[1].push(h); else groups.push([h.group, [h]]); });
    shown = groups.flatMap(([, l]) => l);
    let k = 0;
    out.innerHTML = groups.map(([g, list]) => `<section><h4>${esc(g)}</h4><div>${list.map((h) => `<button type="button" role="option" data-k="${k++}">${micon(h.icon, 16)}<span>${esc(h.label)}</span><small>${esc(h.sub)}</small></button>`).join('')}</div></section>`).join('');
    paint();
  };
  const order = () => [...out.querySelectorAll<HTMLElement>('[data-k]')];
  const paint = () => order().forEach((b, i) => { b.classList.toggle('on', i === sel); b.setAttribute('aria-selected', String(i === sel)); });
  const go = (i: number) => { const h = shown[i]; if (!h) return; close(); h.run(); };
  input.addEventListener('input', run);
  input.addEventListener('keydown', (e) => {
    const n = order().length;
    if (e.key === 'ArrowDown' && n) { e.preventDefault(); sel = (sel + 1) % n; paint(); }
    else if (e.key === 'ArrowUp' && n) { e.preventDefault(); sel = (sel + n - 1) % n; paint(); }
    else if (e.key === 'Enter') { e.preventDefault(); go(sel); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
  });
  out.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-k]'); if (b) go(order().indexOf(b)); });
  const away = (e: PointerEvent) => { if (!el.contains(e.target as Node) && !anchor.contains(e.target as Node)) close(); };
  document.addEventListener('pointerdown', away, true);
  function close() { document.removeEventListener('pointerdown', away, true); el.remove(); anchor.classList.remove('open'); }
  setTimeout(() => input.focus(), 20);
}

// ------------------------------------------------------------------ Dashboard
export function dashboard(c: MCtx, year: number) {
  const old = c.root.querySelector<HTMLElement>('.db');
  if (old) { old.dispatchEvent(new Event('db-close')); return; }
  const { D, S } = c;
  const now = new Date();
  const d = new Date(now); d.setFullYear(year);
  const wd = [...Array(7)].map((_, i) => new Intl.DateTimeFormat(D.lang, { weekday: 'narrow' }).format(new Date(2024, 0, 1 + i)));
  const first = new Date(year, d.getMonth(), 1), days = new Date(year, d.getMonth() + 1, 0).getDate(), off = (first.getDay() + 6) % 7;
  const cal = `${wd.map((w) => `<b>${w}</b>`).join('')}${'<i></i>'.repeat(off)}${[...Array(days)].map((_, i) => `<span${i + 1 === d.getDate() ? ' class="on"' : ''}>${i + 1}</span>`).join('')}`;
  const stats = D.profile.stats.slice(0, 4).map(([v, l]) => `<div><b>${esc(v)}</b><small>${esc(l)}</small></div>`).join('');
  const el = document.createElement('div');
  el.className = 'db';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', S.dashboard);
  el.tabIndex = -1;
  el.innerHTML = `<div class="db-grid">
    <section class="dbw db-clock" aria-label="${esc(S.dbClock)}"><div class="db-face">${[...Array(12)].map((_, i) => `<i style="--a:${i * 30}deg"></i>`).join('')}<b class="h"></b><b class="m"></b><b class="s"></b></div><small>${esc(new Intl.DateTimeFormat(D.lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d))}</small></section>
    <section class="dbw db-cal" aria-label="${esc(S.dbCal)}"><header><b>${d.getDate()}</b><span>${esc(new Intl.DateTimeFormat(D.lang, { weekday: 'long' }).format(d))}</span></header><div><p>${esc(new Intl.DateTimeFormat(D.lang, { month: 'long', year: 'numeric' }).format(d))}</p><div class="db-g">${cal}</div></div></section>
    <section class="dbw db-card" aria-label="${esc(S.dbCard)}"><img src="${esc(D.person.photo)}" alt="" width="64" height="64"><div><b>${esc(D.person.name)}</b><small>${esc(D.person.role)}</small><small>${esc(D.person.location)}</small></div><p><button type="button" class="mbtn" data-t="mail">${esc(S.slMail)}</button><button type="button" class="mbtn" data-t="preview:cv">${esc(S.cv)}</button></p></section>
    <section class="dbw db-stats" aria-label="${esc(S.dbStats)}">${stats}</section>
    <section class="dbw db-note" aria-label="Note"><p>${esc(S.dbNote).replace(/\n/g, '<br>')}</p></section>
  </div><p class="db-hint">${esc(matchMedia('(hover: none)').matches ? S.dbHintTouch : S.dbHint)}</p>`;
  c.root.appendChild(el);
  const prev = document.activeElement as HTMLElement | null;
  el.focus({ preventScroll: true });
  const tick = () => {
    const t = new Date();
    const set = (k: string, a: number) => { (el.querySelector(`.db-face .${k}`) as HTMLElement).style.transform = `rotate(${a}deg)`; };
    set('h', (t.getHours() % 12) * 30 + t.getMinutes() / 2); set('m', t.getMinutes() * 6); set('s', t.getSeconds() * 6);
  };
  tick();
  const timer = setInterval(tick, 1000);
  noise(0.35, { vol: 0.03, freq: 2400, q: 0.8 });
  if (!calm()) {
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
    el.querySelectorAll<HTMLElement>('.dbw').forEach((w, i) => w.animate([{ transform: 'scale(1.18)', opacity: 0 }, { transform: 'scale(0.97)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 380 + i * 40, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }));
  }
  const close = () => {
    clearInterval(timer);
    removeEventListener('keydown', keys, true);
    const out = () => { el.remove(); prev?.focus?.({ preventScroll: true }); };
    if (calm()) out(); else el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).finished.then(out, out);
  };
  const keys = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
  addEventListener('keydown', keys, true);
  el.addEventListener('db-close', close);
  el.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const go = t.closest<HTMLElement>('[data-t]')?.dataset.t;
    if (go) { close(); c.open(go); return; }
    if (!t.closest('.dbw')) close();
  });
}
