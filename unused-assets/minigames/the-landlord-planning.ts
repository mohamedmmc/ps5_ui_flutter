// « Rush des réservations » / « Booking rush » — mini-game for The Landlord.
// A planning grid of 3 homes × 10 nights. Booking requests arrive in a queue; the player drops each stay on the
// calendar without ever overlapping another one (the Channel Manager's job, made into a 45-second game).
import type { MiniGame, MiniGameHost } from './types';
import { sfx, unlock } from '../sound';
import '../../styles/games/the-landlord.css';

const DAYS = 10;
const HOMES = 3;
const GAME_MS = 45_000;
/** Every request expires this long after it arrives (the oldest one goes first). */
const TTL_MS = 9_000;
const QUEUE_MAX = 3;
/**
 * Nights to book for a win. Tuned with a simulation of these rules: a steady player (~3.5 s per request) books
 * ~26 nights and always wins, a slow one (~4.3 s, requests start expiring) books ~17 and wins half the time,
 * and only fast players fill the whole calendar (30).
 */
const GOAL = 18;
const PTS_NIGHT = 10;
const BONUS_HOME = 50;
const BONUS_ALL = 100;
const SPAWN_MIN = 3200;
const SPAWN_MAX = 3800;
/** When the queue runs dry, the next request shows up within this delay. */
const REFILL_MS = 1500;

const NB = ' '; // no-break space (before « : »)
const NN = ' '; // narrow no-break space (before « ! ? »)

type Src = 'airbnb' | 'booking' | 'direct' | '';
interface Req { id: number; guest: string; n: number; e: number; src: Src; ttl: number; el: HTMLElement; ttlBar: HTMLElement }

const GUESTS = ['Lina', 'Yassine', 'Amira', 'Karim', 'Sofia', 'Malek', 'Inès', 'Omar', 'Nour', 'Hugo', 'Emma', 'Sami', 'Leila', 'Adam', 'Rania', 'Lucas', 'Chloé', 'Mehdi', 'Sarra', 'Aya', 'Ziad', 'Nina', 'Walid', 'Jade'];
const HOME_NAMES = ['Villa Jasmin', 'Duplex Marsa', 'Studio Médina'];
const SRC_NAME: Record<Exclude<Src, ''>, string> = { airbnb: 'Airbnb', booking: 'Booking', direct: 'Direct' };
const WEEK = { fr: ['jeu', 'ven', 'sam', 'dim', 'lun', 'mar', 'mer'], en: ['Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed'] };
const FIRST_DATE = 12;

const svg = (body: string, cls = 'tl-i') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
const ICON = {
  villa: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5.5h4V20"/>',
  duplex: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M5 12h14M9 7.5h2M13 7.5h2M9 16.5h2M13 16.5h2"/>',
  studio: '<path d="M4 21V10l8-6 8 6v11"/><path d="M9 21v-5a3 3 0 0 1 6 0v5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  moon: '<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.3 6.3 0 0 0 10 10z"/>',
  star: '<path d="m12 3.8 2.5 5.1 5.6.8-4 3.9 1 5.6-5.1-2.7-5 2.7 1-5.6-4.1-3.9 5.6-.8z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  tap: '<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V12m0-1a1.5 1.5 0 0 1 3 0v4.5a5.5 5.5 0 0 1-5.5 5.5h-1a5 5 0 0 1-4-2l-2.8-3.8a1.5 1.5 0 0 1 2.3-1.9L9 15.5"/>',
  cross: '<path d="m7 7 10 10M17 7 7 17"/>',
  sync: '<path d="M19.5 12a7.5 7.5 0 0 1-13 5.1M4.5 12a7.5 7.5 0 0 1 13-5.1"/><path d="M17.8 3.5v3.6h-3.6M6.2 20.5v-3.6h3.6"/>',
};
const HOME_ICONS = [ICON.villa, ICON.duplex, ICON.studio];

/** French elision: « de Lina », « d’Inès ». */
const ofFr = (g: string) => (/^[AEIOUÉÈÊÎÏÔH]/.test(g) ? `d’${g}` : `de ${g}`);

const TXT = {
  fr: {
    kicker: 'The Landlord · Channel Manager',
    title: 'Rush des réservations',
    lead: `Les demandes arrivent d’Airbnb, de Booking et en direct. Placez chaque séjour dans le planning sans jamais vendre deux fois la même nuit${NB}: c’est le métier du Channel Manager.`,
    keys: [[['↑', '↓'], 'Choisir le logement'], [['←', '→'], 'Choisir la nuit d’arrivée'], [['Entrée'], 'Réserver le séjour'], [['R'], 'Refuser la demande']] as Array<[string[], string]>,
    mouse: 'À la souris, survolez le planning puis cliquez.',
    touch: [[ICON.tap, 'Touchez la nuit d’arrivée dans un logement pour réserver.'], [ICON.cross, '« Refuser » passe une demande impossible à placer.']] as Array<[string, string]>,
    rule: `Chaque demande expire 9${NB}s après son arrivée. Deux séjours ne se chevauchent jamais.`,
    goal: `Objectif${NB}: ${GOAL} nuits en 45${NB}s`,
    bonus: `+${BONUS_HOME} par logement complet`,
    start: 'Commencer',
    requests: 'Demandes',
    now: 'À placer',
    waiting: 'En attente',
    empty: 'Nouvelles demandes en route…',
    nights: (n: number) => (n > 1 ? `${n}${NB}nuits` : `${n}${NB}nuit`),
    from: (d: string) => `dès ${d}`,
    hudNights: `/${NB}${GOAL} nuits`,
    pts: 'pts',
    refuse: 'Refuser',
    book: 'Réserver',
    enter: 'Entrée',
    hint: '↑↓ logement · ←→ arrivée',
    touchHint: 'Touchez la nuit d’arrivée pour réserver',
    full: 'Complet',
    plan: 'Planning',
    sync: 'Channel Manager · synchronisé',
    board: `Planning de ${HOMES} logements sur ${DAYS} nuits. Flèches haut et bas${NB}: logement. Gauche et droite${NB}: nuit d’arrivée. Entrée${NB}: réserver. R${NB}: refuser.`,
    go: `C’est parti${NN}!`,
    newReq: `Nouvelle demande${NB}:`,
    nextReq: `Suivante${NB}:`,
    booked: (home: string, a: string, b: string, pts: number) => `Réservé${NB}: ${home}, ${a} → ${b} (+${pts}).`,
    overlap: (home: string, d: string) => `Chevauchement${NB}: ${home} est déjà occupé le ${d}.`,
    noRoom: `Aucune disponibilité pour ce séjour${NB}: refusez-le (R).`,
    tooEarly: (d: string) => `Arrivée possible dès le ${d}.`,
    refused: (g: string) => `Demande ${ofFr(g)} refusée.`,
    expired: (g: string) => `La demande ${ofFr(g)} a expiré.`,
    homeFull: (home: string) => `${home} affiche complet${NN}! +${BONUS_HOME}`,
    goalMet: `Objectif atteint${NN}!`,
    last10: `Plus que 10${NB}secondes${NN}!`,
    waitNext: 'En attente de la prochaine demande…',
    timeUp: `Temps écoulé${NN}!`,
    calFull: `Calendrier complet${NN}!`,
    sel: (home: string, a: string, b: string, ok: boolean) => `${home}, ${a} → ${b}${ok ? '' : ', occupé'}`,
    label: (n: number) => (n > 1 ? `${n} nuits réservées` : `${n} nuit réservée`),
  },
  en: {
    kicker: 'The Landlord · Channel Manager',
    title: 'Booking rush',
    lead: 'Requests pour in from Airbnb, Booking and direct guests. Fit every stay into the planner without ever selling the same night twice: that’s the Channel Manager’s job.',
    keys: [[['↑', '↓'], 'Pick the home'], [['←', '→'], 'Pick the check-in night'], [['Enter'], 'Book the stay'], [['R'], 'Decline the request']] as Array<[string[], string]>,
    mouse: 'With a mouse, hover the planner and click.',
    touch: [[ICON.tap, 'Tap the check-in night on a home to book it.'], [ICON.cross, '“Decline” skips a request that won’t fit.']] as Array<[string, string]>,
    rule: 'Each request expires 9 s after it arrives. Two stays never overlap.',
    goal: `Goal: ${GOAL} nights in 45 s`,
    bonus: `+${BONUS_HOME} per fully booked home`,
    start: 'Start',
    requests: 'Requests',
    now: 'Place now',
    waiting: 'Waiting',
    empty: 'New requests on the way…',
    nights: (n: number) => (n > 1 ? `${n}${NB}nights` : `${n}${NB}night`),
    from: (d: string) => `from ${d}`,
    hudNights: `/${NB}${GOAL} nights`,
    pts: 'pts',
    refuse: 'Decline',
    book: 'Book',
    enter: 'Enter',
    hint: '↑↓ home · ←→ check-in',
    touchHint: 'Tap the check-in night to book',
    full: 'Full',
    plan: 'Planner',
    sync: 'Channel Manager · in sync',
    board: `Planner of ${HOMES} homes over ${DAYS} nights. Up and down arrows: home. Left and right: check-in night. Enter: book. R: decline.`,
    go: 'Go!',
    newReq: 'New request:',
    nextReq: 'Next:',
    booked: (home: string, a: string, b: string, pts: number) => `Booked: ${home}, ${a} → ${b} (+${pts}).`,
    overlap: (home: string, d: string) => `Overlap: ${home} is already booked on ${d}.`,
    noRoom: 'No availability for this stay: decline it (R).',
    tooEarly: (d: string) => `Earliest check-in: ${d}.`,
    refused: (g: string) => `${g}’s request declined.`,
    expired: (g: string) => `${g}’s request expired.`,
    homeFull: (home: string) => `${home} is fully booked! +${BONUS_HOME}`,
    goalMet: 'Goal reached!',
    last10: '10 seconds left!',
    waitNext: 'Waiting for the next request…',
    timeUp: 'Time’s up!',
    calFull: 'Calendar full!',
    sel: (home: string, a: string, b: string, ok: boolean) => `${home}, ${a} → ${b}${ok ? '' : ', taken'}`,
    label: (n: number) => (n === 1 ? '1 night booked' : `${n} nights booked`),
  },
};

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const randInt = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
const hue = (s: string) => { let x = 7; for (const c of s) x = (x * 31 + c.charCodeAt(0)) % 360; return x; };
const weekend = (d: number) => d % 7 === 2 || d % 7 === 3;

export default function mount(host: MiniGameHost): MiniGame {
  const L: 'fr' | 'en' = host.lang === 'en' ? 'en' : 'fr';
  const t = TXT[L];
  const reduced = !!host.reduced;
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const uid = `tl${Math.random().toString(36).slice(2, 8)}`;
  const day = (i: number) => `${WEEK[L][i % 7]}${NB}${FIRST_DATE + i}`;

  /* ---------- lifecycle bookkeeping: every timer, frame and listener goes through these ---------- */
  const timers = new Set<number>();
  const offs: Array<() => void> = [];
  let raf = 0;
  let destroyed = false;
  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => { timers.delete(id); if (!destroyed) fn(); }, ms);
    timers.add(id);
  };
  function on<K extends keyof HTMLElementEventMap>(el: HTMLElement, type: K, fn: (e: HTMLElementEventMap[K]) => void) {
    el.addEventListener(type, fn);
    offs.push(() => el.removeEventListener(type, fn));
  }

  /* ---------- DOM ---------- */
  const wrap = document.createElement('div');
  wrap.className = `mg-the-landlord${reduced ? ' tl-reduced' : ''}${coarse ? ' tl-touch' : ''}`;
  wrap.style.setProperty('--tl-acc', host.accent || '#2bb38a');
  wrap.dataset.state = 'intro';

  const howHtml = coarse
    ? t.touch.map(([ic, txt]) => `<li><span class="tl-how-ico">${svg(ic)}</span><span>${txt}</span></li>`).join('')
    : t.keys.map(([ks, txt]) => `<li><span class="tl-how-keys">${ks.map((k) => `<kbd>${k}</kbd>`).join('')}</span><span>${txt}</span></li>`).join('');
  const daysHtml = Array.from({ length: DAYS }, (_, i) => `<span class="tl-day${weekend(i) ? ' tl-we' : ''}"><small>${WEEK[L][i % 7]}</small><b>${FIRST_DATE + i}</b></span>`).join('');
  const rowsHtml = HOME_NAMES.map((name, h) => `
    <div class="tl-row" data-h="${h}">
      <div class="tl-home">
        <span class="tl-hico">${svg(HOME_ICONS[h])}</span>
        <span class="tl-hname"><b>${name}</b><small><span class="tl-hcount">0</span>/${DAYS}<em class="tl-hfull">${svg(ICON.check)}${t.full}</em></small></span>
      </div>
      <div class="tl-track">${Array.from({ length: DAYS }, (_, d) => `<i class="tl-cell${weekend(d) ? ' tl-we' : ''}"></i>`).join('')}</div>
    </div>`).join('');

  wrap.innerHTML = `
    <div class="tl-game" inert aria-hidden="true">
      <div class="tl-timebar" aria-hidden="true"><i></i></div>
      <header class="tl-hud">
        <div class="tl-stat tl-time">${svg(ICON.clock)}<b class="tl-sec">45</b><span>s</span></div>
        <div class="tl-stat tl-nights">${svg(ICON.moon)}<b class="tl-nv">0</b><span>${t.hudNights}</span><i class="tl-goalbar" aria-hidden="true"><i></i></i>${svg(ICON.check, 'tl-i tl-goalok')}</div>
        <div class="tl-stat tl-score">${svg(ICON.star)}<b class="tl-sv">0</b><span>${t.pts}</span></div>
      </header>
      <section class="tl-queue" aria-label="${t.requests}">
        <h3 class="tl-h">${t.requests}<span class="tl-qcount">0/${QUEUE_MAX}</span></h3>
        <div class="tl-qlist"><p class="tl-qempty">${t.empty}</p></div>
        <div class="tl-sync" aria-hidden="true">
          <span class="tl-sync-t">${svg(ICON.sync)}${t.sync}</span>
          <span class="tl-chs">${(['airbnb', 'booking', 'direct'] as const).map((c) => `<span class="tl-ch" data-src="${c}"><i></i>${SRC_NAME[c]}</span>`).join('')}</span>
        </div>
      </section>
      <section class="tl-cal" aria-label="${t.plan}">
        <div class="tl-days" aria-hidden="true"><span class="tl-corner"></span>${daysHtml}</div>
        <div class="tl-board" tabindex="0" role="application" aria-label="${t.board}" aria-describedby="${uid}-st">${rowsHtml}</div>
      </section>
      <footer class="tl-actions">
        <p class="tl-hint" aria-hidden="true">${coarse ? t.touchHint : t.hint}</p>
        <div class="tl-btns">
          <button type="button" class="tl-btn tl-refuse"><kbd aria-hidden="true">R</kbd>${t.refuse}</button>
          <button type="button" class="tl-btn tl-book">${t.book}<kbd aria-hidden="true">${t.enter}</kbd></button>
        </div>
      </footer>
      <p class="tl-status" id="${uid}-st" role="status" aria-live="polite"></p>
      <div class="tl-banner" hidden><b></b><span></span></div>
    </div>
    <section class="tl-intro" aria-labelledby="${uid}-t">
      <div class="tl-card">
        <div class="tl-art" aria-hidden="true">${artSvg()}</div>
        <p class="tl-kicker">${t.kicker}</p>
        <h2 class="tl-title" id="${uid}-t">${t.title}</h2>
        <p class="tl-lead">${t.lead}</p>
        <ul class="tl-how">${howHtml}</ul>
        ${coarse ? '' : `<p class="tl-rule">${t.mouse}</p>`}
        <p class="tl-rule">${t.rule}</p>
        <div class="tl-goals"><span class="tl-chip tl-chip-acc">${t.goal}</span><span class="tl-chip">${t.bonus}</span></div>
        <button type="button" class="tl-start">${t.start}</button>
      </div>
    </section>`;
  host.root.appendChild(wrap);

  const $ = <T extends HTMLElement = HTMLElement>(sel: string) => wrap.querySelector(sel) as T;
  const game = $('.tl-game');
  const intro = $('.tl-intro');
  const btnStart = $<HTMLButtonElement>('.tl-start');
  const board = $('.tl-board');
  const rows = [...wrap.querySelectorAll<HTMLElement>('.tl-row')];
  const tracks = rows.map((r) => r.querySelector('.tl-track') as HTMLElement);
  const cells = tracks.map((tr) => [...tr.querySelectorAll<HTMLElement>('.tl-cell')]);
  const counts = rows.map((r) => r.querySelector('.tl-hcount') as HTMLElement);
  const qlist = $('.tl-qlist');
  const qempty = $('.tl-qempty');
  const qcount = $('.tl-qcount');
  const timeBar = $('.tl-timebar > i');
  const secEl = $('.tl-sec');
  const timeStat = $('.tl-time');
  const nightsStat = $('.tl-nights');
  const nightsEl = $('.tl-nv');
  const goalBar = $('.tl-goalbar > i');
  const scoreEl = $('.tl-sv');
  const btnRefuse = $<HTMLButtonElement>('.tl-refuse');
  const btnBook = $<HTMLButtonElement>('.tl-book');
  const status = $('.tl-status');
  const sync = $('.tl-sync');
  const banner = $('.tl-banner');

  const ghost = document.createElement('div');
  ghost.className = 'tl-ghost';
  ghost.setAttribute('aria-hidden', 'true');
  ghost.hidden = true;

  /* ---------- state ---------- */
  const occ: number[][] = Array.from({ length: HOMES }, () => Array<number>(DAYS).fill(-1));
  let queue: Req[] = [];
  let seq = 0;
  let sel = { h: 0, d: 0 };
  let state: 'intro' | 'play' | 'over' = 'intro';
  let timeLeft = GAME_MS;
  let spawnIn = 0;
  let last = 0;
  let startedAt = 0;
  let shownSec = 45;
  let nights = 0;
  let score = 0;
  let goalMet = false;
  let ended = false;
  let lastEventAt = 0;
  const fullHomes = new Set<number>();
  const recent: string[] = [];

  const fits = (h: number, s: number, n: number) => {
    if (s < 0 || s + n > DAYS) return false;
    for (let i = s; i < s + n; i++) if (occ[h][i] !== -1) return false;
    return true;
  };
  const anyFit = (r: Req) => {
    for (let h = 0; h < HOMES; h++) for (let s = r.e; s + r.n <= DAYS; s++) if (fits(h, s, r.n)) return true;
    return false;
  };
  const front = () => queue[0] as Req | undefined;
  const clampDay = (d: number, r: Req) => Math.min(Math.max(d, r.e), DAYS - r.n);
  const reqText = (r: Req) => `${r.guest}, ${t.nights(r.n)} ${t.from(day(r.e))}${r.src ? ` (${SRC_NAME[r.src]})` : ''}.`;

  /* ---------- status line (aria-live) ---------- */
  let selTimer = 0;
  function say(msg: string) {
    status.textContent = msg;
    lastEventAt = performance.now();
  }
  function saySelection() {
    // Debounced, and never on top of a fresh event message.
    if (selTimer) { window.clearTimeout(selTimer); timers.delete(selTimer); }
    const id = window.setTimeout(() => {
      timers.delete(id);
      selTimer = 0;
      const r = front();
      if (destroyed || state !== 'play' || !r || performance.now() - lastEventAt < 1400) return;
      status.textContent = t.sel(HOME_NAMES[sel.h], day(sel.d), day(sel.d + r.n), fits(sel.h, sel.d, r.n));
    }, 350);
    selTimer = id;
    timers.add(id);
  }

  /* ---------- requests ---------- */
  function pickGuest() {
    const pool = GUESTS.filter((g) => !recent.includes(g));
    const g = pick(pool);
    recent.push(g);
    if (recent.length > 10) recent.shift();
    return g;
  }

  function makeReq(): Req {
    const n = pick([1, 2, 2, 3, 3, 3, 4, 4]);
    let e = -1;
    // Most requests can be placed when they arrive (somewhere at or after their earliest night); the others are
    // random and, once the calendar fills up, often have to be declined.
    if (Math.random() < 0.7) {
      const spots: number[] = [];
      for (let h = 0; h < HOMES; h++) for (let s = 0; s + n <= DAYS; s++) if (fits(h, s, n)) spots.push(s);
      if (spots.length) e = Math.max(0, pick(spots) - randInt(0, 2));
    }
    if (e < 0) e = randInt(0, DAYS - n);
    const r = Math.random();
    const src: Src = r < 0.3 ? 'airbnb' : r < 0.55 ? 'booking' : r < 0.77 ? 'direct' : '';
    const guest = pickGuest();
    const el = document.createElement('article');
    el.className = 'tl-req';
    el.dataset.n = String(n);
    el.dataset.e = String(e);
    el.style.setProperty('--hue', String(hue(guest)));
    el.innerHTML = `
      <div class="tl-req-top">
        <span class="tl-av" aria-hidden="true">${guest[0]}</span>
        <b class="tl-guest">${guest}</b>
        <span class="tl-tag"><span class="tl-tag-now">${t.now}</span><span class="tl-tag-wait">${t.waiting}</span></span>
      </div>
      <div class="tl-req-meta">
        <span class="tl-len" aria-hidden="true">${Array.from({ length: 4 }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</span>
        <b>${t.nights(n)}</b><span class="tl-from">${t.from(day(e))}</span>
        ${src ? `<span class="tl-src" data-src="${src}">${SRC_NAME[src]}</span>` : ''}
      </div>
      <i class="tl-ttl" aria-hidden="true"><i></i></i>`;
    return { id: ++seq, guest, n, e, src, ttl: TTL_MS, el, ttlBar: el.querySelector('.tl-ttl > i') as HTMLElement };
  }

  function spawn() {
    const r = makeReq();
    flip(() => {
      queue.push(r);
      qlist.appendChild(r.el);
      if (!reduced) r.el.classList.add('tl-enter');
      later(() => r.el.classList.remove('tl-enter'), 450);
      if (queue.length === 1) activate(r);
    });
    syncQueue();
    if (queue.length === 1) say(`${t.newReq} ${reqText(r)}`);
  }

  /** The front request becomes the one to place: ghost on its earliest night, in the home already selected. */
  function activate(r: Req) {
    r.el.classList.add('front');
    sel = { h: sel.h, d: clampDay(r.e, r) };
    cells.forEach((row) => row.forEach((c, d) => c.classList.toggle('tl-off', d < r.e)));
    renderGhost();
  }

  function syncQueue() {
    qcount.textContent = `${queue.length}/${QUEUE_MAX}`;
    qempty.hidden = queue.length > 0;
    wrap.dataset.queue = String(queue.length);
  }

  /** Smoothly re-flow the queue cards around a DOM change (FLIP). */
  function flip(mutate: () => void, after?: () => void) {
    if (reduced) { mutate(); after?.(); return; }
    const before = new Map<Element, DOMRect>();
    for (const el of qlist.children) before.set(el, el.getBoundingClientRect());
    mutate();
    after?.();
    for (const el of qlist.children) {
      const b = before.get(el);
      if (!b || el.classList.contains('tl-leave')) continue;
      const a = el.getBoundingClientRect();
      const dx = b.left - a.left;
      const dy = b.top - a.top;
      if (Math.abs(dx) + Math.abs(dy) < 1) continue;
      (el as HTMLElement).animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(0.2, 0.85, 0.25, 1)' });
    }
  }

  /** Remove the front request (booked, refused or expired) and bring the next one forward. */
  function dropFront(kind: 'booked' | 'refused' | 'expired') {
    const r = queue[0];
    if (!r) return;
    flip(() => {
      queue.shift();
      if (reduced) { r.el.remove(); return; }
      const pr = qlist.getBoundingClientRect();
      const rr = r.el.getBoundingClientRect();
      Object.assign(r.el.style, { position: 'absolute', left: `${rr.left - pr.left}px`, top: `${rr.top - pr.top}px`, width: `${rr.width}px`, height: `${rr.height}px`, margin: '0' });
      r.el.classList.add('tl-leave', `tl-leave-${kind}`);
      later(() => r.el.remove(), 420);
    }, () => {
      const next = front();
      if (next) {
        next.el.classList.remove('tl-enter');
        activate(next);
      } else {
        renderGhost();
        cells.forEach((row) => row.forEach((c) => c.classList.remove('tl-off')));
        spawnIn = Math.min(spawnIn, REFILL_MS);
      }
    });
    syncQueue();
  }

  const nextText = () => {
    const n = front();
    return n ? ` ${t.nextReq} ${reqText(n)}` : ` ${t.waitNext}`;
  };

  /* ---------- calendar ---------- */
  function renderGhost() {
    const r = front();
    rows.forEach((row, h) => row.classList.toggle('sel', h === sel.h && !!r));
    if (!r || state !== 'play') { ghost.hidden = true; return; }
    const ok = fits(sel.h, sel.d, r.n);
    if (ghost.parentElement !== tracks[sel.h]) tracks[sel.h].appendChild(ghost);
    ghost.hidden = false;
    ghost.style.setProperty('--s', String(sel.d));
    ghost.style.setProperty('--n', String(r.n));
    ghost.classList.toggle('bad', !ok);
    ghost.innerHTML = `<span>${ok ? r.guest : svg(ICON.cross)}</span>`;
  }

  function move(dh: number, dd: number) {
    const r = front();
    if (!r || state !== 'play') return;
    const h = Math.min(HOMES - 1, Math.max(0, sel.h + dh));
    const d = clampDay(sel.d + dd, r);
    if (h === sel.h && d === sel.d) return;
    sel = { h, d };
    sfx.move();
    renderGhost();
    saySelection();
  }

  function shakeGhost() {
    ghost.classList.remove('tl-shake', 'tl-flash');
    void ghost.offsetWidth; // restart the animation
    ghost.classList.add(reduced ? 'tl-flash' : 'tl-shake');
    later(() => ghost.classList.remove('tl-shake', 'tl-flash'), 450);
  }

  function confirm() {
    const r = front();
    if (!r || state !== 'play') return;
    const { h, d } = sel;
    if (!fits(h, d, r.n)) {
      sfx.back();
      renderGhost();
      shakeGhost();
      if (!anyFit(r)) say(t.noRoom);
      else {
        let clash = d;
        for (let i = d; i < d + r.n; i++) if (occ[h][i] !== -1) { clash = i; break; }
        say(t.overlap(HOME_NAMES[h], day(clash)));
      }
      return;
    }
    book(r, h, d);
  }

  function book(r: Req, h: number, s: number) {
    for (let i = s; i < s + r.n; i++) occ[h][i] = r.id;
    const pts = r.n * PTS_NIGHT;
    nights += r.n;
    score += pts;
    sfx.ok();

    const bar = document.createElement('div');
    bar.className = `tl-bar${reduced ? '' : ' tl-land'}`;
    bar.dataset.h = String(h);
    bar.dataset.s = String(s);
    bar.dataset.n = String(r.n);
    if (r.src) bar.dataset.src = r.src;
    bar.style.setProperty('--s', String(s));
    bar.style.setProperty('--n', String(r.n));
    bar.style.setProperty('--hue', String(hue(r.guest)));
    bar.innerHTML = `<span class="tl-bav">${r.guest[0]}</span><span class="tl-bname">${r.guest}</span>`;
    tracks[h].insertBefore(bar, ghost.parentElement === tracks[h] ? ghost : null);
    if (!reduced) later(() => bar.classList.remove('tl-land'), 700);
    floatText(tracks[h], s + r.n / 2, `+${pts}`);
    // The Channel Manager pushes the new dates to every channel.
    sync.classList.remove('tl-ping');
    void sync.offsetWidth;
    sync.classList.add('tl-ping');

    let msg = t.booked(HOME_NAMES[h], day(s), day(s + r.n), pts);
    const count = occ[h].filter((x) => x !== -1).length;
    counts[h].textContent = String(count);
    if (count === DAYS && !fullHomes.has(h)) {
      fullHomes.add(h);
      score += BONUS_HOME;
      rows[h].classList.add('tl-full');
      later(() => { floatText(tracks[h], DAYS / 2, `${t.full} +${BONUS_HOME}`, 'tl-float-big'); sfx.open(); }, 260);
      msg += ` ${t.homeFull(HOME_NAMES[h])}`;
    }
    if (!goalMet && nights >= GOAL) {
      goalMet = true;
      nightsStat.classList.add('tl-met');
      msg += ` ${t.goalMet}`;
    }
    updateHud();
    dropFront('booked');
    if (fullHomes.size === HOMES) {
      score += BONUS_ALL;
      updateHud();
      say(`${msg} ${t.calFull}`);
      end('full');
      return;
    }
    say(msg + nextText());
  }

  function refuse() {
    const r = front();
    if (!r || state !== 'play') return;
    sfx.back();
    dropFront('refused');
    say(t.refused(r.guest) + nextText());
  }

  function expire() {
    const r = front();
    if (!r) return;
    sfx.back();
    dropFront('expired');
    say(t.expired(r.guest) + nextText());
  }

  function floatText(track: HTMLElement, at: number, text: string, cls = '') {
    const f = document.createElement('span');
    f.className = `tl-float ${cls}`;
    f.setAttribute('aria-hidden', 'true');
    f.style.setProperty('--at', String(at));
    f.textContent = text;
    track.appendChild(f);
    later(() => f.remove(), 1100);
  }

  function updateHud() {
    nightsEl.textContent = String(nights);
    scoreEl.textContent = String(score);
    goalBar.style.transform = `scaleX(${Math.min(1, nights / GOAL)})`;
  }

  function updateTime() {
    timeBar.style.transform = `scaleX(${Math.max(0, timeLeft / GAME_MS)})`;
    const sec = Math.max(0, Math.ceil(timeLeft / 1000));
    if (sec === shownSec) return;
    shownSec = sec;
    secEl.textContent = String(sec);
    timeStat.classList.toggle('tl-low', sec <= 10);
    wrap.classList.toggle('tl-hurry', sec <= 10);
    if (sec === 10) say(t.last10);
    if (sec <= 5 && sec > 0) sfx.move();
  }

  /* ---------- loop ---------- */
  function tick(now: number) {
    raf = 0;
    if (destroyed || state !== 'play') return;
    // Clamped step: a hidden tab (no frames) pauses the game instead of fast-forwarding it.
    const dt = Math.min(now - last, 100);
    last = now;
    timeLeft -= dt;
    if (timeLeft <= 0) {
      timeLeft = 0;
      updateTime();
      end('time');
      return;
    }
    for (const r of queue) {
      r.ttl -= dt;
      r.ttlBar.style.transform = `scaleX(${Math.max(0, r.ttl / TTL_MS)})`;
      r.el.classList.toggle('tl-hot', r.ttl < 3000);
    }
    while (state === 'play' && queue[0] && queue[0].ttl <= 0) expire();
    spawnIn -= dt;
    if (spawnIn <= 0 && queue.length < QUEUE_MAX && state === 'play') {
      spawn();
      spawnIn = rnd(SPAWN_MIN, SPAWN_MAX);
    }
    updateTime();
    if (state === 'play') raf = requestAnimationFrame(tick);
  }

  function start() {
    if (state !== 'intro' || destroyed) return;
    try { unlock(); } catch { /* audio is optional */ }
    state = 'play';
    wrap.dataset.state = 'play';
    game.inert = false;
    game.removeAttribute('aria-hidden');
    if (reduced) intro.hidden = true;
    else {
      intro.classList.add('tl-out');
      later(() => { intro.hidden = true; }, 380);
    }
    sfx.open();
    startedAt = performance.now();
    focusBoard();
    spawn();
    say(`${t.go} ${t.newReq} ${reqText(queue[0])}`);
    spawnIn = 1800;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  function end(reason: 'time' | 'full') {
    if (state !== 'play') return;
    state = 'over';
    wrap.dataset.state = 'over';
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (selTimer) { window.clearTimeout(selTimer); timers.delete(selTimer); selTimer = 0; }
    ghost.hidden = true;
    rows.forEach((row) => row.classList.remove('sel'));
    const inActions = btnRefuse === document.activeElement || btnBook === document.activeElement;
    btnRefuse.disabled = true;
    btnBook.disabled = true;
    board.setAttribute('aria-disabled', 'true');
    if (inActions) focusBoard();
    const label = t.label(nights);
    const title = reason === 'full' ? t.calFull : t.timeUp;
    (banner.querySelector('b') as HTMLElement).textContent = title;
    (banner.querySelector('span') as HTMLElement).textContent = `${label} · ${score} ${t.pts}`;
    banner.hidden = false;
    if (reason === 'time') say(`${title} ${label}.`);
    const result = { won: nights >= GOAL, score, label };
    later(() => {
      if (ended) return;
      ended = true;
      host.onEnd(result);
    }, reduced ? 500 : 1100);
  }

  function focusBoard() {
    try { board.focus({ preventScroll: true }); } catch { board.focus(); }
  }

  /* ---------- input ---------- */
  const mods = (e: KeyboardEvent) => e.altKey || e.ctrlKey || e.metaKey;

  on(btnStart, 'click', start);

  on(board, 'keydown', (e) => {
    if (mods(e) || state !== 'play') return;
    let handled = true;
    switch (e.key) {
      case 'ArrowUp': move(-1, 0); break;
      case 'ArrowDown':
        if (sel.h === HOMES - 1) btnRefuse.focus(); // the action bar sits under the last home (gamepad path to « Refuser »)
        else move(1, 0);
        break;
      case 'ArrowLeft': move(0, -1); break;
      case 'ArrowRight': move(0, 1); break;
      case 'Home': move(0, -DAYS); break;
      case 'End': move(0, DAYS); break;
      case '1': case '2': case '3': move(Number(e.key) - 1 - sel.h, 0); break;
      case 'Enter': case ' ':
        if (!e.repeat && performance.now() - startedAt > 300) confirm();
        break;
      case 'r': case 'R':
        if (!e.repeat) refuse();
        break;
      default: handled = false;
    }
    if (handled) { e.preventDefault(); e.stopPropagation(); }
  });

  for (const b of [btnRefuse, btnBook]) {
    on(b, 'keydown', (e) => {
      if (mods(e) || state !== 'play') return;
      let handled = true;
      if (e.key === 'ArrowUp') focusBoard();
      else if (e.key === 'ArrowLeft') btnRefuse.focus();
      else if (e.key === 'ArrowRight') btnBook.focus();
      else if (e.key === 'ArrowDown') { /* bottom edge */ }
      else if ((e.key === 'r' || e.key === 'R') && !e.repeat) refuse();
      else handled = false; // Enter / Space: native button activation
      if (handled) { e.preventDefault(); e.stopPropagation(); }
    });
  }
  on(btnRefuse, 'click', () => { refuse(); focusBoard(); });
  on(btnBook, 'click', () => { confirm(); focusBoard(); });

  /** Which home / night is under the pointer (null outside the calendar rows). */
  function hit(e: MouseEvent): { h: number; d: number | null } | null {
    const row = (e.target as Element | null)?.closest?.('.tl-row') as HTMLElement | null;
    if (!row || !board.contains(row)) return null;
    const h = Number(row.dataset.h);
    const rect = tracks[h].getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) return { h, d: null };
    return { h, d: Math.min(DAYS - 1, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * DAYS))) };
  }

  on(board, 'pointermove', (e) => {
    if (e.pointerType !== 'mouse' || state !== 'play') return;
    const r = front();
    const p = hit(e);
    if (!r || !p) return;
    const d = p.d === null ? sel.d : clampDay(p.d, r);
    if (p.h === sel.h && d === sel.d) return;
    sel = { h: p.h, d };
    renderGhost();
  });

  on(board, 'click', (e) => {
    if (state !== 'play') return;
    focusBoard();
    const r = front();
    const p = hit(e);
    if (!r || !p) return;
    if (p.d === null) { // the home label: select the row only
      if (p.h !== sel.h) { sel = { h: p.h, d: sel.d }; sfx.move(); renderGhost(); saySelection(); }
      return;
    }
    sel = { h: p.h, d: clampDay(p.d, r) };
    if (p.d < r.e) { // before the guest's earliest night: show where it can start instead of booking
      sfx.move();
      renderGhost();
      say(t.tooEarly(day(r.e)));
      return;
    }
    confirm();
  });

  // Keyboard vs pointer: the board's focus ring is only drawn for keyboard / gamepad players.
  on(wrap, 'pointerdown', () => { wrap.dataset.input = 'pointer'; });
  on(wrap, 'keydown', () => { wrap.dataset.input = 'key'; });

  // Clicks on non-focusable parts of the game must not pull focus out of the root.
  on(wrap, 'mousedown', (e) => {
    const tgt = e.target as Element | null;
    if (tgt?.closest?.('button')) return;
    e.preventDefault();
    if (state === 'play' && !wrap.contains(document.activeElement)) focusBoard();
    else if (state === 'intro') btnStart.focus();
  });

  /* ---------- mount ---------- */
  updateHud();
  syncQueue();
  btnStart.focus({ preventScroll: true });
  // The host may reveal the overlay a frame after mounting: try again once it is visible.
  later(() => { if (state === 'intro' && document.activeElement !== btnStart) btnStart.focus({ preventScroll: true }); }, 80);

  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      state = 'over';
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      for (const id of timers) window.clearTimeout(id);
      timers.clear();
      for (const off of offs) off();
      offs.length = 0;
      try { wrap.getAnimations({ subtree: true }).forEach((a) => a.cancel()); } catch { /* older engines */ }
      queue = [];
      wrap.remove();
    },
  };
}

/** Intro illustration: a tiny planner with booked stays and a dashed ghost sliding into a gap. */
function artSvg() {
  const rowY = [6, 36, 66];
  const x0 = 34;
  const cw = 28;
  const bars: Array<[number, number, number]> = [[0, 0, 3], [0, 4, 4], [1, 0, 2], [2, 0, 5], [2, 7, 3]];
  const grid = rowY.map((y) => `<rect class="tl-art-row" x="${x0}" y="${y}" width="${cw * 10}" height="24" rx="7"/>`).join('')
    + rowY.map((y) => Array.from({ length: 9 }, (_, i) => `<path class="tl-art-sep" d="M${x0 + cw * (i + 1)} ${y + 5}v14"/>`).join('')).join('');
  const homes = rowY.map((y) => `<rect class="tl-art-home" x="4" y="${y}" width="24" height="24" rx="7"/>`).join('');
  const b = bars.map(([r, s, n]) => `<rect class="tl-art-bar" x="${x0 + s * cw + 2}" y="${rowY[r] + 3}" width="${n * cw - 4}" height="18" rx="5"/>`).join('');
  const g = `<rect class="tl-art-ghost" x="${x0 + 3 * cw + 2}" y="${rowY[1] + 3}" width="${3 * cw - 4}" height="18" rx="5"/>`;
  return `<svg viewBox="0 0 318 96" focusable="false">${homes}${grid}${b}${g}</svg>`;
}
