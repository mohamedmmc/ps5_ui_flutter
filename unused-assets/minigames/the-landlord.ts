// « Réservation express » — mini-game for The Landlord.
// A timed run through the real booking journey of The Landlord app (iOS / Android), on its real screens:
// welcome → home → listing → amenities → dates. Each step shows one screen and a mission; the player taps the
// real element it names (or arrows + Enter, gamepad D-pad + A). Every other hotspot is a real element too (a decoy).
// Wrong element: −3 s. 45 s in all. Score: 100 per step + the tenths of a second left. Won when booked in time.
import type { MiniGame, MiniGameHost } from './types';
import { sfx, unlock } from '../sound';
import '../../styles/games/the-landlord.css';

/** Screenshot size (phone screens, 828 × 1410): every hotspot is given in these pixels. */
const W = 828;
const H = 1410;
const TOTAL_MS = 45000;
const PENALTY_MS = 3000;
const HINT_MS = 5000;
const LOW_MS = 10000;
const PATH = '/media/demo/the-landlord/';

// French punctuation: narrow no-break space before ? ! ; no-break space before : and units.
const nn = ' ';
const nb = ' ';

type L = { fr: string; en: string };
type ScreenId = 'start' | 'home' | 'property' | 'amenities';
/** x0, y0, x1, y1 in screenshot pixels. */
type Rect = [number, number, number, number];
interface Spot { r: Rect; radius: number; label: L }
interface Step {
  screen: ScreenId;
  /** How the next step arrives: the tapped element opens the next screen, the page scrolls, or the screen stays. */
  next: 'open' | 'scroll' | 'stay' | 'end';
  task: L;
  short: L;
  ok: Spot;
  decoys: Spot[];
}

const SCREENS: Record<ScreenId, { file: string; name: L }> = {
  start: { file: 'app-start.webp', name: { fr: 'Bienvenue', en: 'Welcome' } },
  home: { file: 'app-home.webp', name: { fr: 'Accueil', en: 'Home' } },
  property: { file: 'app-property.webp', name: { fr: 'Fiche du logement', en: 'Listing' } },
  amenities: { file: 'app-amenities.webp', name: { fr: 'Équipements', en: 'Amenities' } },
};

const PILL = 999;

// The journey, element by element, as the real screens show it (rects measured on the 828 × 1410 captures).
const STEPS: Step[] = [
  {
    screen: 'start',
    next: 'open',
    task: { fr: 'Entre dans l’app sans créer de compte', en: 'Get into the app without an account' },
    short: { fr: 'Entrer sans compte', en: 'Get in, no account' },
    ok: { r: [190, 1262, 638, 1326], radius: 16, label: { fr: 'Lien Explorer sans compte', en: 'Explore without an account link' } },
    decoys: [
      { r: [68, 1003, 760, 1104], radius: PILL, label: { fr: 'Bouton Créer mon compte', en: 'Create my account button' } },
      { r: [70, 1133, 758, 1229], radius: PILL, label: { fr: 'Bouton J’ai déjà un compte', en: 'I already have an account button' } },
    ],
  },
  {
    screen: 'home',
    next: 'open',
    task: { fr: 'Ouvre le premier séjour d’exception', en: 'Open the first exceptional stay' },
    short: { fr: 'Choisir un séjour', en: 'Pick a stay' },
    ok: { r: [43, 1076, 572, 1226], radius: 40, label: { fr: 'Carte du premier séjour d’exception', en: 'First exceptional stay card' } },
    decoys: [
      { r: [425, 12, 515, 102], radius: PILL, label: { fr: 'Bouton Landy, l’assistant IA', en: 'Landy AI assistant button' } },
      { r: [85, 718, 478, 802], radius: PILL, label: { fr: 'Bouton Créer mon compte', en: 'Create my account button' } },
      { r: [686, 998, 784, 1044], radius: 12, label: { fr: 'Lien Tout voir', en: 'See all link' } },
    ],
  },
  {
    screen: 'property',
    next: 'scroll',
    task: { fr: 'Vérifie que la réservation est instantanée', en: 'Check that booking is instant' },
    short: { fr: 'Réservation instantanée', en: 'Instant booking' },
    ok: { r: [185, 938, 443, 988], radius: PILL, label: { fr: 'Badge Réservation instantanée', en: 'Instant booking badge' } },
    decoys: [
      { r: [613, 18, 703, 108], radius: PILL, label: { fr: 'Bouton Partager', en: 'Share button' } },
      { r: [646, 620, 792, 668], radius: PILL, label: { fr: 'Galerie photos, 1 sur 19', en: 'Photo gallery, 1 of 19' } },
      { r: [40, 943, 165, 985], radius: 10, label: { fr: 'Note 5,0, 9 avis', en: 'Rating 5.0, 9 reviews' } },
    ],
  },
  {
    screen: 'amenities',
    next: 'stay',
    task: { fr: `Le Wi-Fi est-il inclus${nn}? Trouve-le`, en: 'Is there Wi-Fi? Find it' },
    short: { fr: 'Wi-Fi inclus', en: 'Wi-Fi included' },
    ok: { r: [40, 1078, 400, 1128], radius: 14, label: { fr: 'Équipement connexion internet', en: 'Amenity: internet connection' } },
    decoys: [
      { r: [40, 996, 374, 1046], radius: 14, label: { fr: 'Équipement lave-linge', en: 'Amenity: washing machine' } },
      { r: [424, 996, 636, 1046], radius: 14, label: { fr: 'Équipement télévision par câble', en: 'Amenity: cable TV' } },
      { r: [424, 1078, 730, 1128], radius: 14, label: { fr: 'Équipement climatisation', en: 'Amenity: air conditioning' } },
    ],
  },
  {
    screen: 'amenities',
    next: 'end',
    task: { fr: `Réserve${nb}: choisis tes dates`, en: 'Book it: choose your dates' },
    short: { fr: 'Choisir les dates', en: 'Choose dates' },
    ok: { r: [491, 1253, 785, 1355], radius: PILL, label: { fr: 'Bouton Choisir les dates', en: 'Choose dates button' } },
    decoys: [
      { r: [22, 20, 112, 110], radius: PILL, label: { fr: 'Bouton Retour', en: 'Back button' } },
      { r: [48, 626, 192, 668], radius: 10, label: { fr: 'Lien Lire la suite', en: 'Read more link' } },
      { r: [43, 1160, 364, 1232], radius: PILL, label: { fr: 'Bouton Voir les 28 équipements', en: 'See all 28 amenities button' } },
    ],
  },
];
const N = STEPS.length;

const TEXT = {
  fr: {
    kicker: 'Mini-jeu · la vraie app',
    title: 'Réservation express',
    lead: 'Réserve un appartement à La Marsa dans l’app The Landlord, sur ses vrais écrans, avant la fin du chrono.',
    rule1: `${N}${nb}étapes, 45${nb}secondes`,
    rule2Kb: 'Clique le bon élément, ou flèches et <kbd>Entrée</kbd>',
    rule2Touch: 'Touche le bon élément de l’écran',
    rule3: `Mauvais élément${nb}: −3${nb}secondes`,
    bonus: `100${nb}points par étape, plus 1${nb}point par dixième de seconde restant. Bloqué${nn}? Le bon élément finit par s’allumer.`,
    start: 'Commencer',
    step: 'Étape',
    journey: 'Ton parcours',
    note: 'Vrais écrans de l’app iOS et Android',
    controls: 'Commandes',
    legend: [
      ['keys', `Flèches${nb}: passer d’un élément à l’autre`],
      ['check', `<kbd>Entrée</kbd> ou <kbd>A</kbd>${nb}: valider`],
      ['tap', `Clic ou toucher${nb}: choisir directement`],
      ['minus', `Mauvais élément${nb}: −3${nb}s`],
    ] as [keyof typeof ICON, string][],
    spots: (name: string) => `Éléments de l’écran ${name}`,
    alt: (name: string) => `Écran réel de l’app The Landlord${nb}: ${name}`,
    secs: (s: string) => `${s}${nb}s`,
    pen: `−3${nb}s`,
    stepSr: (i: number, task: string) => `Étape ${i} sur ${N}${nb}: ${task}.`,
    wrongSr: `Pas ici${nn}: moins 3${nb}secondes.`,
    warnSr: (s: number) => `Plus que ${s}${nb}secondes${nn}!`,
    wonSr: (s: string) => `Séjour réservé en ${s}${nb}secondes${nn}!`,
    lostSr: (n: number) => `Temps écoulé${nb}: ${n}${nb}étape${n > 1 ? 's' : ''} sur ${N}.`,
    booked: 'Séjour réservé',
    bookedIn: (s: string) => `en ${s}${nb}s`,
    timeUp: 'Temps écoulé',
    steps: (n: number) => `${n}${nb}/${nb}${N} étapes`,
    labelWon: (s: string) => `Séjour réservé en ${s}${nb}s`,
  },
  en: {
    kicker: 'Mini-game · the real app',
    title: 'Express booking',
    lead: 'Book an apartment in La Marsa in The Landlord app, on its real screens, before the clock runs out.',
    rule1: `${N} steps, 45 seconds`,
    rule2Kb: 'Click the right element, or arrows and <kbd>Enter</kbd>',
    rule2Touch: 'Tap the right element on the screen',
    rule3: 'Wrong element: −3 seconds',
    bonus: '100 points per step, plus 1 point per tenth of a second left. Stuck? The right element ends up lighting up.',
    start: 'Start',
    step: 'Step',
    journey: 'Your journey',
    note: 'Real screens from the iOS and Android app',
    controls: 'Controls',
    legend: [
      ['keys', 'Arrows: move between elements'],
      ['check', '<kbd>Enter</kbd> or <kbd>A</kbd>: select'],
      ['tap', 'Click or tap: pick directly'],
      ['minus', `Wrong element: −3${nb}s`],
    ] as [keyof typeof ICON, string][],
    spots: (name: string) => `Elements of the ${name} screen`,
    alt: (name: string) => `Real screen of The Landlord app: ${name}`,
    secs: (s: string) => `${s}${nb}s`,
    pen: `−3${nb}s`,
    stepSr: (i: number, task: string) => `Step ${i} of ${N}: ${task}.`,
    wrongSr: 'Not here: minus 3 seconds.',
    warnSr: (s: number) => `${s} seconds left!`,
    wonSr: (s: string) => `Stay booked in ${s} seconds!`,
    lostSr: (n: number) => `Time’s up: ${n} of ${N} steps.`,
    booked: 'Stay booked',
    bookedIn: (s: string) => `in ${s}${nb}s`,
    timeUp: 'Time’s up',
    steps: (n: number) => `${n}${nb}/${nb}${N} steps`,
    labelWon: (s: string) => `Stay booked in ${s}${nb}s`,
  },
};

const ICON = {
  timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.6 2.4M9.5 2.75h5"/>',
  keys: '<rect x="2.75" y="6" width="18.5" height="12" rx="3"/><path d="M6.75 10h.01M10.25 10h.01M13.75 10h.01M17.25 10h.01M7.5 14h9"/>',
  tap: '<path d="M9 11.5V5.75a1.75 1.75 0 0 1 3.5 0v4.75l4.1.9a2.2 2.2 0 0 1 1.7 2.5l-.7 4.3a3 3 0 0 1-3 2.55h-3.4a3 3 0 0 1-2.4-1.2L5.6 15.6a1.6 1.6 0 0 1 2.3-2.2L9 14.5"/>',
  minus: '<circle cx="12" cy="12" r="8.25"/><path d="M8.5 12h7"/>',
  steps: '<path d="M4.5 6.5h9M4.5 12h15M4.5 17.5h11"/><circle cx="18.5" cy="6.5" r="1.6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>',
};
const icon = (name: keyof typeof ICON, cls = '') =>
  `<svg class="tlx-i ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICON[name]}</svg>`;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(4)}%`;

type Phase = 'intro' | 'play' | 'moving' | 'over' | 'dead';

export default function mount(host: MiniGameHost): MiniGame {
  const lang = host.lang === 'en' ? 'en' : 'fr';
  const t = TEXT[lang];
  const locale = lang === 'fr' ? 'fr-FR' : 'en-US';
  const fmtSec = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  // ---------- DOM ----------
  const el = document.createElement('div');
  el.className = 'mg-the-landlord' + (host.reduced ? ' tlx-reduced' : '');
  el.tabIndex = -1;
  el.setAttribute('lang', lang);
  el.style.setProperty('--tlx-accent', host.accent || '#2bb38a');

  const pipsHtml = `<ol class="tlx-pips" aria-hidden="true">${'<li></li>'.repeat(N)}</ol>`;
  const railHtml = STEPS.map((s, i) => `<li><span class="tlx-rail-n">${i + 1}</span>${icon('check', 'tlx-rail-ok')}<span class="tlx-rail-t"><b>${esc(s.short[lang])}</b><small>${esc(SCREENS[s.screen].name[lang])}</small></span></li>`).join('');

  el.innerHTML = `
    <section class="tlx-intro">
      <div class="tlx-card">
        <div class="tlx-art" aria-hidden="true">
          <div class="tlx-mini"><img src="${PATH}${SCREENS.start.file}" alt="" width="${W}" height="${H}" decoding="async" draggable="false"></div>
        </div>
        <div class="tlx-copy">
          <p class="tlx-kicker">${esc(t.kicker)}</p>
          <h2 class="tlx-title">${esc(t.title)}</h2>
          <p class="tlx-lead">${esc(t.lead)}</p>
          <ul class="tlx-rules">
            <li>${icon('timer')}<span>${t.rule1}</span></li>
            <li class="tlx-kbonly">${icon('keys')}<span>${t.rule2Kb}</span></li>
            <li class="tlx-touchonly">${icon('tap')}<span>${t.rule2Touch}</span></li>
            <li>${icon('minus')}<span>${t.rule3}</span></li>
          </ul>
          <p class="tlx-bonus">${esc(t.bonus)}</p>
          <button type="button" class="tlx-start">${icon('play')}<span>${esc(t.start)}</span></button>
        </div>
      </div>
    </section>
    <section class="tlx-play" hidden>
      <div class="tlx-mission">
        <div class="tlx-mrow">
          <p class="tlx-step"><span class="tlx-step-word">${esc(t.step)}</span> <b class="tlx-step-n">1</b><span class="tlx-step-of">${nb}/${nb}${N}</span><span class="tlx-where"></span></p>
          ${pipsHtml}
          <p class="tlx-clock" aria-hidden="true">${icon('timer')}<b class="tlx-secs"></b><span class="tlx-pen"></span></p>
        </div>
        <p class="tlx-task"></p>
        <div class="tlx-track" aria-hidden="true"><div class="tlx-fill"></div></div>
      </div>
      <div class="tlx-stage">
        <aside class="tlx-rail" aria-hidden="true">
          <p class="tlx-rail-title">${esc(t.journey)}</p>
          <ol class="tlx-rail-list">${railHtml}</ol>
          <p class="tlx-rail-note">${icon('steps')}<span>${esc(t.note)}</span></p>
        </aside>
        <aside class="tlx-legend" aria-hidden="true">
          <p class="tlx-rail-title">${esc(t.controls)}</p>
          <ul>${t.legend.map(([ic, txt]) => `<li>${icon(ic)}<span>${txt}</span></li>`).join('')}</ul>
        </aside>
        <div class="tlx-phone">
          <div class="tlx-screen">
            <img class="tlx-shot" alt="" width="${W}" height="${H}" decoding="async" draggable="false">
            <img class="tlx-shot" alt="" width="${W}" height="${H}" decoding="async" draggable="false">
          </div>
          <div class="tlx-spots" role="group"></div>
          <div class="tlx-fx" aria-hidden="true"></div>
          <div class="tlx-stamp" aria-hidden="true" hidden><p class="tlx-stamp-in"><span class="tlx-stamp-ic"></span><b></b><small></small></p></div>
        </div>
      </div>
    </section>
    <p class="tlx-sr" role="status" aria-live="polite"></p>`;

  const $ = <T extends Element = HTMLElement>(s: string) => el.querySelector(s) as T;
  const intro = $('.tlx-intro');
  const play = $('.tlx-play');
  const startBtn = $<HTMLButtonElement>('.tlx-start');
  const stepN = $('.tlx-step-n');
  const where = $('.tlx-where');
  const pips = [...el.querySelectorAll<HTMLElement>('.tlx-pips li')];
  const railItems = [...el.querySelectorAll<HTMLElement>('.tlx-rail-list li')];
  const clock = $('.tlx-clock');
  const secs = $('.tlx-secs');
  const pen = $('.tlx-pen');
  const track = $('.tlx-track');
  const fill = $('.tlx-fill');
  const task = $('.tlx-task');
  const phone = $('.tlx-phone');
  const screenBox = $('.tlx-screen');
  const shots = [...el.querySelectorAll<HTMLImageElement>('.tlx-shot')];
  const spotsBox = $('.tlx-spots');
  const fx = $('.tlx-fx');
  const stamp = $('.tlx-stamp');
  const sr = $('.tlx-sr');

  host.root.appendChild(el);

  // ---------- state ----------
  let phase: Phase = 'intro';
  let stepI = 0; // also the number of steps done
  let left = TOTAL_MS;
  let raf = 0;
  let lastFrame = 0;
  let shownTenths = -1;
  let stepShownAt = 0;
  let lastAct = 0;
  let hinted = false;
  let warned = 0; // 10 then 5: the last warning announced
  let kb = false; // last input came from the keyboard or a controller: show the focus ring
  let front = 0; // index of the shot on screen
  let spots: HTMLButtonElement[] = [];
  let spotInfo: { r: Rect; ok: boolean }[] = [];
  const timers = new Set<number>();
  const preloaded = new Map<string, HTMLImageElement>();

  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      if (phase !== 'dead') fn();
    }, ms);
    timers.add(id);
  };
  const stopClock = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };
  /** Restart a one-shot CSS animation class. */
  const replay = (node: Element, cls: string) => {
    node.classList.remove(cls);
    if (host.reduced) return;
    void (node as HTMLElement).offsetWidth;
    node.classList.add(cls);
  };
  const focusInside = () => el.contains(document.activeElement);
  /** Focus may be moved into the game when it is already there or nowhere (Safari does not focus clicked buttons). */
  const mayTakeFocus = () => focusInside() || !document.activeElement || document.activeElement === document.body;
  const say = (msg: string) => { sr.textContent = msg; };
  const setKb = (on: boolean) => { kb = on; el.classList.toggle('tlx-kb', on); };
  const url = (id: ScreenId) => PATH + SCREENS[id].file;
  const preload = (id: ScreenId) => {
    const src = url(id);
    if (preloaded.has(src)) return;
    const im = new Image();
    im.decoding = 'async';
    im.src = src;
    preloaded.set(src, im);
  };
  /** Position an overlay on a screenshot rect, in % of the phone (it follows any size). */
  const place = (node: HTMLElement, r: Rect, radius: number) => {
    node.style.left = pct(r[0], W);
    node.style.top = pct(r[1], H);
    node.style.width = pct(r[2] - r[0], W);
    node.style.height = pct(r[3] - r[1], H);
    node.style.setProperty('--r', String(radius));
  };
  const flash = (cls: string, r: Rect, radius: number, ms: number, inner = '') => {
    const d = document.createElement('div');
    d.className = cls;
    place(d, r, radius);
    d.innerHTML = inner;
    fx.appendChild(d);
    later(() => d.remove(), ms);
    return d;
  };

  // ---------- clock ----------
  const drawClock = () => {
    fill.style.transform = `scaleX(${Math.max(0, left) / TOTAL_MS})`;
    const low = left < LOW_MS;
    clock.classList.toggle('tlx-low', low);
    track.classList.toggle('tlx-low', low);
    const tenths = Math.max(0, Math.ceil(left / 100));
    if (tenths !== shownTenths) {
      shownTenths = tenths;
      secs.textContent = t.secs(fmtSec.format(tenths / 10));
    }
    if (phase === 'play' || phase === 'moving') {
      if (left <= 5000 && warned > 5) { warned = 5; say(t.warnSr(5)); }
      else if (left <= LOW_MS && warned > 10) { warned = 10; say(t.warnSr(10)); }
    }
  };
  const frame = (now: number) => {
    raf = 0;
    if (phase !== 'play' && phase !== 'moving') return;
    // Only the play phase burns time (transitions are free); a hidden tab (no frames) pauses the clock.
    if (phase === 'play') {
      if (lastFrame) left -= Math.min(now - lastFrame, 250);
      if (!hinted && now - lastAct > HINT_MS) showHint();
    }
    lastFrame = now;
    drawClock();
    if (left <= 0) timeUp();
    else raf = requestAnimationFrame(frame);
  };

  // ---------- screens ----------
  function showScreen(id: ScreenId) {
    const img = shots[front];
    img.src = url(id);
    img.alt = t.alt(SCREENS[id].name[lang]);
    img.classList.add('tlx-on');
    shots[1 - front].classList.remove('tlx-on');
  }

  /** Brings the next screen in: it opens from the tapped element, or the page scrolls; none with reduced motion. */
  function changeScreen(id: ScreenId, how: 'open' | 'scroll', from: Rect, done: () => void) {
    const out = shots[front];
    const inc = shots[1 - front];
    inc.src = url(id);
    inc.alt = t.alt(SCREENS[id].name[lang]);
    let fired = false;
    const go = () => {
      if (fired || phase === 'dead') return;
      fired = true;
      const swap = () => {
        screenBox.removeAttribute('data-go');
        inc.classList.remove('tlx-enter');
        out.classList.remove('tlx-leave', 'tlx-on');
        out.alt = '';
        front = 1 - front;
        done();
      };
      inc.classList.add('tlx-on');
      if (host.reduced) { swap(); return; }
      screenBox.style.setProperty('--ct', pct(from[1], H));
      screenBox.style.setProperty('--cr', pct(W - from[2], W));
      screenBox.style.setProperty('--cb', pct(H - from[3], H));
      screenBox.style.setProperty('--cl', pct(from[0], W));
      screenBox.style.setProperty('--ox', pct((from[0] + from[2]) / 2, W));
      screenBox.style.setProperty('--oy', pct((from[1] + from[3]) / 2, H));
      screenBox.dataset.go = how;
      // The next screen takes over under the success ring: let the ring go first.
      fx.querySelectorAll('.tlx-okfx').forEach((n) => n.classList.add('tlx-gone'));
      inc.classList.add('tlx-enter');
      out.classList.add('tlx-leave');
      later(swap, how === 'scroll' ? 560 : 480);
    };
    // Wait for the picture (already preloaded in most cases), but never more than 0.7 s.
    if (inc.complete && inc.naturalWidth) go();
    else {
      inc.decode?.().then(go, go);
      later(go, 700);
    }
  }

  // ---------- steps ----------
  function drawProgress() {
    pips.forEach((p, i) => {
      p.classList.toggle('tlx-done', i < stepI);
      p.classList.toggle('tlx-cur', i === stepI && phase === 'play');
    });
    railItems.forEach((li, i) => {
      li.classList.toggle('tlx-done', i < stepI);
      li.classList.toggle('tlx-cur', i === stepI && phase === 'play');
    });
  }

  function buildSpots(s: Step) {
    if (spotsBox.contains(document.activeElement)) el.focus({ preventScroll: true });
    spotsBox.innerHTML = '';
    const all = [{ spot: s.ok, ok: true }, ...s.decoys.map((spot) => ({ spot, ok: false }))]
      // Reading order (top to bottom, then left to right): also the Tab order.
      .sort((a, b) => a.spot.r[1] - b.spot.r[1] || a.spot.r[0] - b.spot.r[0]);
    spotInfo = all.map((a) => ({ r: a.spot.r, ok: a.ok }));
    spots = all.map((a) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tlx-spot';
      b.setAttribute('aria-label', a.spot.label[lang]);
      place(b, a.spot.r, a.spot.radius);
      spotsBox.appendChild(b);
      return b;
    });
    spotsBox.setAttribute('aria-label', t.spots(SCREENS[s.screen].name[lang]));
  }

  function beginStep(takeFocus: boolean) {
    const s = STEPS[stepI];
    phase = 'play';
    hinted = false;
    stepShownAt = lastAct = performance.now();
    // Without motion the success ring does not fade out by itself: clear it with the old step.
    if (host.reduced) fx.querySelectorAll('.tlx-okfx').forEach((n) => n.remove());
    task.textContent = s.task[lang];
    replay(task, 'tlx-in');
    stepN.textContent = String(stepI + 1);
    where.textContent = SCREENS[s.screen].name[lang];
    drawProgress();
    buildSpots(s);
    say(t.stepSr(stepI + 1, s.task[lang]));
    const nextScreen = STEPS.slice(stepI + 1).find((n) => n.screen !== s.screen)?.screen;
    if (nextScreen) preload(nextScreen);
    if (takeFocus) {
      if (kb) spots[0].focus({ preventScroll: true });
      else el.focus({ preventScroll: true });
    }
  }

  function start() {
    if (phase !== 'intro') return;
    unlock();
    sfx.open();
    const hadFocus = mayTakeFocus();
    intro.hidden = true;
    play.hidden = false;
    stepI = 0;
    left = TOTAL_MS;
    warned = Infinity;
    shownTenths = -1;
    front = 0;
    showScreen(STEPS[0].screen);
    beginStep(hadFocus);
    drawClock();
    lastFrame = 0;
    stopClock();
    raf = requestAnimationFrame(frame);
  }

  function showHint() {
    hinted = true;
    const i = spotInfo.findIndex((s) => s.ok);
    if (i >= 0) spots[i].classList.add('tlx-hint');
  }

  function act(i: number) {
    if (phase !== 'play' || i < 0 || !spots[i]) return;
    lastAct = performance.now();
    if (spotInfo[i].ok) right(i);
    else wrong(i);
  }

  function wrong(i: number) {
    sfx.back();
    left = Math.max(0, left - PENALTY_MS);
    const r = spotInfo[i].r;
    const radius = Number(spots[i].style.getPropertyValue('--r')) || 12;
    const ko = flash('tlx-ko', r, radius, 900, `<span class="tlx-ko-t">${t.pen}</span>`);
    // Near the top of the phone, the « −3 s » tag goes under the element so it stays on the stage.
    if (r[1] < 150) ko.classList.add('tlx-below');
    pen.textContent = t.pen;
    if (host.reduced) {
      pen.classList.add('tlx-show');
      later(() => pen.classList.remove('tlx-show'), 900);
    } else replay(pen, 'tlx-show');
    say(t.wrongSr);
    drawClock();
    if (left <= 0) timeUp();
  }

  function right(i: number) {
    phase = 'moving';
    sfx.ok();
    const s = STEPS[stepI];
    const r = spotInfo[i].r;
    const radius = Number(spots[i].style.getPropertyValue('--r')) || 12;
    spots.forEach((b) => b.classList.remove('tlx-hint'));
    flash('tlx-okfx', r, radius, 900, icon('check', 'tlx-okfx-ic'));
    stepI++;
    if (stepI >= N) { win(); return; }
    drawProgress();
    const nextStep = STEPS[stepI];
    const takeFocus = () => mayTakeFocus();
    later(() => {
      if (s.next === 'stay' || nextStep.screen === s.screen) beginStep(takeFocus());
      else changeScreen(nextStep.screen, s.next === 'scroll' ? 'scroll' : 'open', r, () => beginStep(takeFocus()));
    }, host.reduced ? 140 : s.next === 'stay' ? 420 : 240);
  }

  /** Ends the run: the game idles behind the host's result card from here on. */
  function finish(won: boolean, score: number, label: string, line: string, sub: string, msg: string) {
    phase = 'over';
    stopClock();
    drawClock();
    drawProgress();
    if (focusInside()) el.focus({ preventScroll: true });
    spots.forEach((b) => { b.tabIndex = -1; b.setAttribute('aria-disabled', 'true'); b.classList.remove('tlx-hint'); });
    stamp.classList.toggle('tlx-won', won);
    ($('.tlx-stamp-ic')).innerHTML = icon(won ? 'check' : 'timer');
    ($('.tlx-stamp-in b')).textContent = line;
    ($('.tlx-stamp-in small')).textContent = sub;
    stamp.hidden = false;
    replay(stamp, 'tlx-in');
    say(msg);
    later(() => host.onEnd({ won, score, label }), host.reduced ? 350 : 950);
  }

  function win() {
    const usedTenths = Math.round((TOTAL_MS - left) / 100);
    const s = fmtSec.format(usedTenths / 10);
    const score = Math.floor(left / 100) + 100 * N;
    finish(true, score, t.labelWon(s), t.booked, t.bookedIn(s), t.wonSr(s));
  }

  function timeUp() {
    if (phase !== 'play' && phase !== 'moving') return;
    left = 0;
    sfx.back();
    finish(false, 100 * stepI, t.steps(stepI), t.timeUp, t.steps(stepI), t.lostSr(stepI));
  }

  // ---------- input ----------
  /** Spatial move between the hotspots of the screen. */
  function move(key: string) {
    if (!spots.length) return;
    const cur = spots.indexOf(document.activeElement as HTMLButtonElement);
    if (cur < 0) {
      spots[0].focus({ preventScroll: true });
      sfx.move();
      return;
    }
    const a = spots[cur].getBoundingClientRect();
    const ax = a.left + a.width / 2;
    const ay = a.top + a.height / 2;
    const horizontal = key === 'ArrowLeft' || key === 'ArrowRight';
    const sign = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1;
    let best = -1;
    let bestD = Infinity;
    spots.forEach((b, i) => {
      if (i === cur) return;
      const r = b.getBoundingClientRect();
      const dx = r.left + r.width / 2 - ax;
      const dy = r.top + r.height / 2 - ay;
      const along = (horizontal ? dx : dy) * sign;
      const across = Math.abs(horizontal ? dy : dx);
      if (along < 4) return;
      const d = along + across * 2;
      if (d < bestD) { bestD = d; best = i; }
    });
    // Nothing that way (e.g. left / right in a column): walk the reading order instead.
    if (best < 0) {
      const j = cur + sign;
      if (j >= 0 && j < spots.length) best = j;
    }
    if (best >= 0) {
      spots[best].focus({ preventScroll: true });
      sfx.move();
    }
  }

  const onKey = (e: KeyboardEvent) => {
    if (phase === 'dead' || phase === 'over') return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key;
    if (key === 'Escape') return; // the host quits
    const consume = () => { e.preventDefault(); e.stopPropagation(); };
    if (key === 'Tab') { setKb(true); return; }
    // A held Enter must not start the game and answer the first screen in the same press.
    if (e.repeat && (key === 'Enter' || key === ' ')) { consume(); return; }
    if (phase === 'intro') {
      if (key === 'Enter' || key === ' ') { consume(); setKb(true); start(); }
      else if (key.startsWith('Arrow')) { consume(); setKb(true); startBtn.focus({ preventScroll: true }); }
      return;
    }
    if (key.startsWith('Arrow')) {
      consume();
      setKb(true);
      lastAct = performance.now();
      if (phase === 'play') move(key);
      return;
    }
    if (key === 'Enter' || key === ' ') {
      consume(); // also stops the native click and the gamepad layer's click: one activation per press
      setKb(true);
      if (phase !== 'play') return;
      const i = spots.indexOf(document.activeElement as HTMLButtonElement);
      if (i >= 0) act(i);
      else if (spots.length) { spots[0].focus({ preventScroll: true }); sfx.move(); }
    }
  };

  /** Mouse / touch: the element under (or very near) the pointer, measured on the screenshot itself. */
  function hit(cx: number, cy: number, coarse: boolean) {
    const box = phone.getBoundingClientRect();
    if (!box.width) return;
    const k = box.width / W; // CSS px per screenshot px
    const x = (cx - box.left) / k;
    const y = (cy - box.top) / k;
    if (x < 0 || y < 0 || x > W || y > H) return;
    const tol = (coarse ? 22 : 12) / k;
    let okIn = -1;
    let decoyIn = -1;
    let best = -1;
    let bestD = Infinity;
    spotInfo.forEach((s, i) => {
      const [x0, y0, x1, y1] = s.r;
      const d = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1));
      if (d === 0) { if (s.ok) okIn = i; else decoyIn = i; }
      if (d < bestD) { bestD = d; best = i; }
    });
    if (okIn >= 0) act(okIn);
    else if (decoyIn >= 0) act(decoyIn);
    else if (best >= 0 && bestD <= tol) act(best);
    else {
      // Not a hotspot: a soft ripple, no penalty.
      lastAct = performance.now();
      const d = document.createElement('div');
      d.className = 'tlx-tap';
      d.style.left = pct(x, W);
      d.style.top = pct(y, H);
      fx.appendChild(d);
      later(() => d.remove(), 520);
    }
  }

  const onClick = (e: MouseEvent) => {
    const target = e.target as Element | null;
    if (!target || !el.contains(target)) return;
    if (target.closest('.tlx-start')) { start(); return; }
    if (phase !== 'play' || !phone.contains(target)) return;
    if (e.detail === 0) {
      // Keyboard, screen reader or controller activation of a hotspot.
      const b = target.closest('.tlx-spot') as HTMLButtonElement | null;
      if (b) act(spots.indexOf(b));
      return;
    }
    // The second tap of a double tap must not land on the screen that just appeared.
    if (performance.now() - stepShownAt < 250) return;
    const type = (e as PointerEvent).pointerType;
    hit(e.clientX, e.clientY, type === 'touch' || type === 'pen');
  };

  const onPointer = () => { if (kb) setKb(false); };

  el.addEventListener('keydown', onKey);
  el.addEventListener('click', onClick);
  el.addEventListener('pointerdown', onPointer);

  preload(STEPS[0].screen);

  // ---------- first focus ----------
  // « Commencer » takes focus now; if the overlay is still being shown (not focusable yet), retry for
  // about half a second, but only while nothing else has taken focus in the meantime.
  let focusRaf = 0;
  let focusTries = 30;
  const focusStart = () => {
    focusRaf = 0;
    if (phase !== 'intro' || focusInside()) return;
    const a = document.activeElement;
    if (a && a !== document.body && !a.closest('[inert]')) return;
    startBtn.focus({ preventScroll: true });
    if (!focusInside() && --focusTries > 0) focusRaf = requestAnimationFrame(focusStart);
  };
  startBtn.focus({ preventScroll: true });
  if (!focusInside()) focusRaf = requestAnimationFrame(focusStart);

  return {
    destroy() {
      if (phase === 'dead') return;
      phase = 'dead';
      stopClock();
      if (focusRaf) cancelAnimationFrame(focusRaf);
      focusRaf = 0;
      timers.forEach((id) => clearTimeout(id));
      timers.clear();
      el.removeEventListener('keydown', onKey);
      el.removeEventListener('click', onClick);
      el.removeEventListener('pointerdown', onPointer);
      preloaded.forEach((im) => im.removeAttribute('src'));
      preloaded.clear();
      el.classList.add('tlx-dead');
    },
  };
}
