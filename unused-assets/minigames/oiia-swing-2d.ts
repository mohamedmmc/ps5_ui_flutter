// « Swing 2D », the OIIA Swing mini-game.
// A side-scrolling canvas take on the 3D browser game: the OIIA cat swings through an endless neon city.
// Hold (Space / Enter / ↑, mouse button or finger) to hook the rope onto the nearest glowing hook ahead,
// release to fling. Every swing without touching the street raises the combo, and every 0.1 s in the air
// scores 1 point × combo. 45-second run, then exactly one call to host.onEnd; the game then stays idle.

import '../../styles/games/oiia-swing.css';
import { sfx, unlock } from '../sound';
import type { MiniGame, MiniGameHost } from './types';

/* ---------- tuning ---------- */
const RUN_SECONDS = 45;
/**
 * Win threshold, tuned with scripted players over 45-second runs on random seeds (all scores measured):
 * random mashing 455–690, holding for a random time 558–815, a fixed hold/release rhythm 946–1 910,
 * a human-like player (0.2–0.34 s reactions, imprecise release, 15 % mistimed swings) 1 157–2 871,
 * releasing on the upswing with 0.15–0.28 s reactions 1 122–2 568, near-perfect play 2 038–2 914.
 * 1 000 sits between random timing (never above 815) and any player who grabs a hook ahead and lets go on
 * the way up (never below 1 122), so a decent player wins and mashing does not.
 */
const TARGET = 1000;
const STEP = 1 / 120; // fixed physics step (s)
const MAX_DT = 1 / 20; // frame dt cap (s): a hitch never teleports the cat
const G = 27; // gravity, world units / s² (1 unit ≈ one storey)
const REACH = 9.5; // rope reach
const REEL = 4; // rope reel-in speed right after the grab (units / s)
const PUMP = 3; // tangential push while swinging forward
const BACK_DRAG = 0.8; // extra damping while swinging backward, so hanging is not free airtime
const AIR_DRAG = 0.04;
const MAX_SPEED = 30;
const CAT_R = 0.72; // cat centre height when standing on the street
const RUN_SPEED = 5;
const JUMP_VY = 12.5;
const JUMP_VX = 8;
const COMBO_MAX = 10;
const MIN_SWING = 0.3; // a swing counts for the combo after 0.3 s on the rope
const TIER_STEP = 0.75; // the music builds every 0.75 s in the air, remix at 3 s
const TAU = Math.PI * 2;

/* ---------- text ---------- */
const NB = ' '; // no-break space (French « : », units)
const NN = ' '; // narrow no-break space (French « ! »)

interface Strings {
  kicker: string; title: string; lead: string; steps: [string, string][]; keysLabel: string; keys: string[]; keysMore: string;
  goal: (n: string) => string; start: string; score: string; combo: string; air: string; time: string;
  hintKeys: string; hintTouch: string; jump: string; newBest: string; remix: string; timeUp: string;
  paused: string; resume: string; stage: string; intro: string; go: string;
  points: (n: number, s: string) => string; status: (pts: string, mult: number, sec: number) => string;
}

const TXT: Record<'fr' | 'en', Strings> = {
  fr: {
    kicker: 'Mini-jeu · OIIA Swing',
    title: 'Swing 2D',
    lead: 'Le chat OIIA se balance d’immeuble en immeuble dans la ville néon. Reste en l’air le plus longtemps possible.',
    steps: [
      ['Maintiens', 'pour lancer la corde sur le crochet lumineux le plus proche devant toi.'],
      ['Relâche', 'pour te propulser. Au sol, un appui te fait sauter.'],
      ['Enchaîne', `sans toucher le sol${NB}: chaque balancement fait monter le combo, et chaque dixième de seconde en l’air rapporte 1${NB}point × combo.`],
    ],
    keysLabel: 'Commandes',
    keys: ['Espace', 'Entrée', '↑'],
    keysMore: 'ou clic / doigt maintenu',
    goal: (n) => `Objectif${NB}: ${n}${NB}points en 45${NB}secondes`,
    start: 'Commencer',
    score: 'Score', combo: 'Combo', air: 'En l’air', time: 'Temps',
    hintKeys: 'Maintiens Espace pour lancer la corde · relâche pour t’envoler',
    hintTouch: 'Maintiens le doigt pour lancer la corde · relâche pour t’envoler',
    jump: 'Appuie pour sauter',
    newBest: `Nouveau record${NN}!`,
    remix: `Remix${NN}!`,
    timeUp: `Temps écoulé${NN}!`,
    paused: 'Pause',
    resume: 'Reprendre',
    stage: 'Zone de jeu. Maintiens Espace, Entrée ou Flèche haut pour lancer la corde, relâche pour te propulser.',
    intro: 'Comment jouer',
    go: `C’est parti${NN}! 45${NB}secondes.`,
    points: (n, s) => `${s}${NB}point${n > 1 ? 's' : ''}`,
    status: (pts, mult, sec) => `${pts}, combo ×${mult}, ${sec}${NB}s restantes`,
  },
  en: {
    kicker: 'Mini-game · OIIA Swing',
    title: 'Swing 2D',
    lead: 'The OIIA cat swings from building to building through the neon city. Stay in the air as long as you can.',
    steps: [
      ['Hold', 'to shoot the rope onto the nearest glowing hook ahead.'],
      ['Release', 'to fling yourself. On the ground, one press makes you jump.'],
      ['Chain', 'swings without touching the ground: each swing raises the combo, and every tenth of a second in the air scores 1 point × combo.'],
    ],
    keysLabel: 'Controls',
    keys: ['Space', 'Enter', '↑'],
    keysMore: 'or hold click / finger',
    goal: (n) => `Goal: ${n} points in 45 seconds`,
    start: 'Start',
    score: 'Score', combo: 'Combo', air: 'Air', time: 'Time',
    hintKeys: 'Hold Space to shoot the rope · release to fly',
    hintTouch: 'Hold your finger to shoot the rope · release to fly',
    jump: 'Press to jump',
    newBest: 'New best!',
    remix: 'Remix!',
    timeUp: 'Time’s up!',
    paused: 'Paused',
    resume: 'Resume',
    stage: 'Game area. Hold Space, Enter or Up arrow to shoot the rope, release to fling.',
    intro: 'How to play',
    go: 'Go! 45 seconds.',
    points: (n, s) => `${s} point${n === 1 ? '' : 's'}`,
    status: (pts, mult, sec) => `${pts}, combo ×${mult}, ${sec} s left`,
  },
};

const ICONS = [
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="17" cy="5.5" r="3"/><path d="M15.2 8 9 16.5"/><circle cx="7.5" cy="18.5" r="2.6" class="f"/></svg>',
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 19c2.5-7.5 8-11 16-11"/><path d="m15.5 4.5 4 3.5-3.6 4"/></svg>',
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.2 5.3 5.8.5-4.4 3.8 1.3 5.6L12 15.8l-4.9 2.9 1.3-5.6L4 9.3l5.8-.5z"/></svg>',
];

/* ---------- small helpers ---------- */
interface Hook { x: number; y: number; id: number }
interface Building { id: number; x: number; w: number; h: number; top: number; roof: number; sign: number; hook: Hook }
interface Rope { hook: Hook; len: number; target: number; t0: number }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; ring: boolean }
interface Popup { x: number; y: number; text: string; life: number; big: boolean }
interface Layer { p: number; pv: number; k: number; slot: number; minH: number; maxH: number; color: string; win: string; salt: number }
interface TrailPt { x: number; y: number; t: number }

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const roundRect = (p: Path2D, x: number, y: number, w: number, h: number, r: number) => {
  if (typeof p.roundRect === 'function') p.roundRect(x, y, w, h, r);
  else p.rect(x, y, w, h);
};
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function mulberry32(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(a: number, b: number, c: number): number {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul((b | 0) + 0x3c6ef372, 0x165667b1) ^ Math.imul((c | 0) + 0x7f4a7c15, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const WIN_COLORS = ['#ff6fb8', '#ff6fb8', '#b18cff', '#b18cff', '#7ef0ff', '#ffc685'];
const FUR = '#46424f';
const FUR_D = '#312e39';
const BELLY = '#6f6a7b';
const RIM = 'rgba(255, 178, 220, 0.95)';
const PINK = '#ff8cc6';

/* ---------- the game ---------- */
export default function mount(host: MiniGameHost): MiniGame {
  const lang: 'fr' | 'en' = host.lang === 'en' ? 'en' : 'fr';
  const L = TXT[lang];
  const reduced = !!host.reduced;
  const accent = host.accent || '#ff4fa3';
  const loc = lang === 'fr' ? 'fr-FR' : 'en-US';
  const nf = new Intl.NumberFormat(loc);
  const nf1 = new Intl.NumberFormat(loc, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const ac = new AbortController();
  const on = <K extends keyof HTMLElementEventMap>(t: HTMLElement, type: K, fn: (e: HTMLElementEventMap[K]) => void, passive = false) =>
    t.addEventListener(type, fn, { signal: ac.signal, passive });

  /* ----- DOM ----- */
  const wrap = document.createElement('div');
  wrap.className = 'mg-oiia-swing' + (reduced ? ' is-reduced' : '');
  wrap.style.setProperty('--mgo-accent', accent);
  const steps = L.steps.map(([b, t], i) => `<li><span class="mgo-ico">${ICONS[i]}</span><span><b>${b}</b> ${t}</span></li>`).join('');
  const keys = L.keys.map((k) => `<kbd>${k}</kbd>`).join('');
  wrap.innerHTML = `
<div class="mgo-frame">
  <div class="mgo-stage" role="application" aria-label="${L.stage}">
    <canvas class="mgo-canvas" aria-hidden="true"></canvas>
    <div class="mgo-hud" aria-hidden="true" hidden>
      <div class="mgo-panel mgo-score"><span class="mgo-k">${L.score}</span><b class="mgo-score-v">0</b></div>
      <div class="mgo-panel mgo-time"><span class="mgo-k">${L.time}</span><b><span class="mgo-time-v">${RUN_SECONDS}</span><small>${NB}s</small></b><i class="mgo-bar"><span></span></i></div>
      <div class="mgo-panel mgo-combo">
        <div class="mgo-mult"><span class="mgo-k">${L.combo}</span><b class="mgo-mult-v">×1</b></div>
        <div class="mgo-air"><span class="mgo-k">${L.air}</span><b class="mgo-air-v">${nf1.format(0)}${NB}s</b><span class="mgo-meter" data-tier="0"><i></i><i></i><i></i><i></i></span></div>
      </div>
    </div>
    <div class="mgo-banner" aria-hidden="true"></div>
    <div class="mgo-hint" aria-hidden="true" hidden></div>
  </div>
  <section class="mgo-card mgo-intro" aria-label="${L.intro}">
    <div class="mgo-cardin">
      <p class="mgo-kicker">${L.kicker}</p>
      <h2 class="mgo-title">${L.title}</h2>
      <p class="mgo-lead">${L.lead}</p>
      <ol class="mgo-steps">${steps}</ol>
      <p class="mgo-keys"><span class="mgo-k">${L.keysLabel}</span>${keys}<span class="mgo-more">${L.keysMore}</span></p>
      <div class="mgo-actions"><button type="button" class="mgo-btn mgo-start">${L.start}</button><p class="mgo-goal">${L.goal(nf.format(TARGET))}</p></div>
    </div>
  </section>
  <section class="mgo-card mgo-pause" aria-label="${L.paused}" hidden>
    <div class="mgo-cardin mgo-cardin--sm"><h2 class="mgo-title">${L.paused}</h2><button type="button" class="mgo-btn mgo-resume">${L.resume}</button></div>
  </section>
</div>
<p class="mgo-sr" aria-live="polite" aria-atomic="true"></p>`;
  host.root.appendChild(wrap);

  const $ = <T extends Element>(sel: string) => wrap.querySelector(sel) as T;
  const stage = $<HTMLDivElement>('.mgo-stage');
  const canvas = $<HTMLCanvasElement>('.mgo-canvas');
  const hudEl = $<HTMLDivElement>('.mgo-hud');
  const scoreEl = $<HTMLElement>('.mgo-score-v');
  const timeBox = $<HTMLElement>('.mgo-time');
  const timeEl = $<HTMLElement>('.mgo-time-v');
  const barEl = $<HTMLElement>('.mgo-bar span');
  const comboBox = $<HTMLElement>('.mgo-combo');
  const multEl = $<HTMLElement>('.mgo-mult-v');
  const airEl = $<HTMLElement>('.mgo-air-v');
  const meterEl = $<HTMLElement>('.mgo-meter');
  const bannerEl = $<HTMLElement>('.mgo-banner');
  const hintEl = $<HTMLElement>('.mgo-hint');
  const introCard = $<HTMLElement>('.mgo-intro');
  const pauseCard = $<HTMLElement>('.mgo-pause');
  const startBtn = $<HTMLButtonElement>('.mgo-start');
  const resumeBtn = $<HTMLButtonElement>('.mgo-resume');
  const srEl = $<HTMLElement>('.mgo-sr');
  const ctx = canvas.getContext('2d', { alpha: false }) as CanvasRenderingContext2D;
  const fontFam = getComputedStyle(wrap).fontFamily || 'system-ui, sans-serif';

  /* ----- state ----- */
  type State = 'intro' | 'play' | 'paused' | 'over' | 'done' | 'dead';
  let state: State = 'intro';
  let raf = 0, lastT = 0, acc = 0, animT = 0, simT = 0;
  let endTimer = 0;
  let focusRetry = true;
  // view
  let cssW = 0, cssH = 0, dpr = 1, rawDpr = 0, s = 30, VWU = 30, VHU = 20, tallK = 1;
  let dprCap = 3, perfN = 0, perfT = 0; // adaptive resolution: a slow machine trades a little sharpness for 60 fps
  let skySprite: HTMLCanvasElement | null = null, glowSprite: HTMLCanvasElement | null = null;
  let hookSprite: HTMLCanvasElement | null = null, moonSprite: HTMLCanvasElement | null = null;
  let hookR = 30, moonR = 60;
  let camX = 0, camB = -2;
  let shake = 0;
  // world
  let worldSeed = 1, rng = mulberry32(1);
  let buildings: Building[] = [];
  let genX = 0, nextId = 1;
  const layers: Layer[] = [
    { p: 0.12, pv: 0.3, k: 0.55, slot: 3.4, minH: 9, maxH: 24, color: '#2d1242', win: 'rgba(255, 120, 200, 0.42)', salt: 11 },
    { p: 0.32, pv: 0.5, k: 0.78, slot: 3.9, minH: 6, maxH: 19, color: '#1d0c2d', win: 'rgba(190, 150, 255, 0.5)', salt: 23 },
  ];
  const stars: { u: number; v: number; r: number; g: number }[] = [];
  { const r = mulberry32(7); for (let i = 0; i < 90; i++) stars.push({ u: r(), v: r(), r: 0.6 + r() * 1.1, g: i % 3 }); }
  // cat
  let x = 0, y = 0, vx = 0, vy = 0, px = 0, py = 0;
  let grounded = false, groundT = 0;
  let rope: Rope | null = null;
  let wantRope = false;
  let swings = 0, lastHookId = -1;
  let airStreak = 0, bestAir = 0, prevBest = 0, newBestShown = false, tier = 0;
  let score = 0, scoreAcc = 0, timeLeft = RUN_SECONDS;
  let rot = 0, face = 1, spinT = 0, landT = 0, blinkAt = 2;
  const trail: TrailPt[] = [];
  const particles: Particle[] = [];
  const popups: Popup[] = [];
  // input
  const keysDown = new Set<string>();
  const pointers = new Set<number>();
  let padHeld = '';
  let tapAssist = false, tapT0 = 0;
  let held = false, demoHeld = false;
  // HUD cache
  let hudScore = -1, hudSec = -1, hudMult = -1, hudAir = -1, hudTier = -1, hudHint = '';
  let bannerUntil = 0, hintUntil = 0, hintSeen = false;
  let srLast = 0, srMult = 1, srText = '';

  const mult = () => Math.min(COMBO_MAX, 1 + swings);
  const sx = (wx: number) => (wx - camX) * s;
  const sy = (wy: number) => cssH - (wy - camB) * s;

  /* ----- world generation ----- */
  function resetWorld(seed: number) {
    worldSeed = seed >>> 0;
    rng = mulberry32(worldSeed);
    layers[0].salt = (worldSeed % 9973) + 11;
    layers[1].salt = (worldSeed % 7919) + 23;
    buildings = [];
    genX = -2.5;
    nextId = 1;
    x = -4.5; y = 2.4; vx = 8.5; vy = 10; px = x; py = y;
    grounded = false; groundT = 0; rope = null; wantRope = false;
    swings = 0; lastHookId = -1; airStreak = 0; bestAir = 0; prevBest = 0; newBestShown = false; tier = 0;
    score = 0; scoreAcc = 0; timeLeft = RUN_SECONDS; simT = 0;
    rot = 0.3; face = 1; spinT = 0; landT = 0;
    trail.length = 0; particles.length = 0; popups.length = 0;
    camX = x - VWU * lead(); camB = -2;
    genUntil(x + VWU + 30);
  }

  function genUntil(limit: number) {
    while (genX < limit) {
      const id = nextId++;
      const easy = id <= 5;
      const w = 2.6 + rng() * 3.4;
      const tall = !easy && rng() < 0.14;
      const h = tall ? 12 + rng() * 1.2 : easy ? 7.5 + rng() * 2.5 : 6.5 + rng() * 5.5;
      const roof = Math.floor(rng() * 4);
      const sign = rng() < 0.4 ? 1 + Math.floor(rng() * 2) : 0;
      const hx = genX + w * (0.35 + rng() * 0.3);
      const top = h + (roof === 1 ? 0.8 : 0);
      buildings.push({ id, x: genX, w, h, top, roof, sign, hook: { x: hx, y: top + 1, id } });
      // Now and then a wide gap between rooftops: only a well-timed fling carries the cat across.
      const wide = !easy && rng() < 0.22;
      const gap = easy ? 1.4 + rng() * 1.4 : wide ? 6.5 + rng() * 2.5 : 1.2 + rng() * 3.2;
      genX += w + gap;
    }
    while (buildings.length > 0 && buildings[0].x + buildings[0].w < camX - 20) buildings.shift();
  }

  /* ----- physics ----- */
  function findTarget(): Hook | null {
    let best: Hook | null = null, bc = Infinity;
    for (const b of buildings) {
      const h = b.hook;
      const dx = h.x - x;
      if (dx < -0.6) continue;
      if (dx > REACH) break;
      const dy = h.y - y;
      if (dy < 1.2) continue;
      const d = Math.hypot(dx, dy);
      if (d > REACH) continue;
      const c = d - dx * 0.35;
      if (c < bc) { bc = c; best = h; }
    }
    return best;
  }

  function tryAttach() {
    const h = findTarget();
    if (!h) return;
    const d = Math.hypot(h.x - x, h.y - y);
    // A short reel-in only: grab from too low and the arc scrapes the street.
    rope = { hook: h, len: d, target: Math.max(2.2, d - 0.8), t0: simT };
    if (state === 'play') sfx.move();
    burst(h.x, h.y, 0, true);
  }

  function detach() {
    if (!rope) return;
    const r = rope;
    rope = null;
    if (vx > 0) { vx *= 1.03; vy = vy * 1.03 + 0.6; }
    if (simT - r.t0 >= MIN_SWING && r.hook.id !== lastHookId) {
      lastHookId = r.hook.id;
      swings++;
      const m = mult();
      if (state === 'play') {
        hintSeen = true;
        popups.push({ x, y: y + 1.2, text: `×${m}`, life: 0.9, big: m >= 5 });
        if (m === 3 || m === 5 || m === 8 || m === COMBO_MAX) sfx.ok();
      }
      if (!reduced && m >= 2) spinT = 0.5;
      burst(x, y, 6, false);
    }
  }

  function jump() {
    grounded = false;
    vy = JUMP_VY;
    vx = Math.max(vx, JUMP_VX);
    burst(x, 0.1, 5, false);
  }

  function land(impact: number) {
    grounded = true;
    groundT = 0;
    rope = null;
    if (tapAssist) { tapAssist = false; sync(); }
    if (state === 'play') {
      if (airStreak > 1) sfx.back();
      if (!reduced && impact < -15) shake = 0.22;
    }
    swings = 0; lastHookId = -1; airStreak = 0; tier = 0; newBestShown = false;
    prevBest = bestAir;
    landT = reduced ? 0 : 0.16;
    burst(x, 0.1, 7, false);
  }

  function press() {
    if (grounded) jump();
    wantRope = true;
  }

  function release() {
    wantRope = false;
    detach();
  }

  /** The release point a good player aims for: past the hook, on the way up. */
  function sweetSpot(): boolean {
    if (!rope) return false;
    const dur = simT - rope.t0;
    if (dur > 2.4) return true;
    if (dur < MIN_SWING) return false;
    return x > rope.hook.x + 0.4 && vy > 0 && vx > 0 && Math.atan2(vy, vx) > 0.5;
  }

  /** Attract-mode pilot behind the intro card. */
  function demoDrive() {
    let want: boolean;
    if (rope) want = !sweetSpot();
    else if (grounded) want = !demoHeld;
    else { const t = findTarget(); want = !!t && vy < 4 && t.x > x + 1; }
    if (want !== demoHeld) { demoHeld = want; if (want) press(); else release(); }
  }

  function step(dt: number) {
    simT += dt;
    const playing = state === 'play';
    if (!playing) demoDrive();
    else if (tapAssist) {
      if (rope ? sweetSpot() : simT - tapT0 > 1.1) { tapAssist = false; sync(); }
    }
    if (wantRope && !rope && !grounded) tryAttach();

    vy -= G * dt;
    if (rope) {
      const h = rope.hook;
      rope.len = Math.max(rope.target, rope.len - REEL * dt);
      const dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy) || 1e-6;
      const tx = -dy / d, ty = dx / d; // forward tangent (counter-clockwise around the hook)
      const vt = vx * tx + vy * ty;
      if (dy < 0 && vt > 0) { vx += tx * PUMP * dt; vy += ty * PUMP * dt; }
      else if (vt < 0) { const k = 1 - BACK_DRAG * dt; vx *= k; vy *= k; }
    }
    const drag = 1 - AIR_DRAG * dt;
    vx *= drag; vy *= drag;
    x += vx * dt; y += vy * dt;
    if (rope) {
      const h = rope.hook;
      const dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy) || 1e-6;
      if (d > rope.len) {
        const nx = dx / d, ny = dy / d;
        x = h.x + nx * rope.len; y = h.y + ny * rope.len;
        const vr = vx * nx + vy * ny;
        if (vr > 0) { vx -= nx * vr; vy -= ny * vr; }
      }
    }
    const sp = Math.hypot(vx, vy);
    if (sp > MAX_SPEED) { vx *= MAX_SPEED / sp; vy *= MAX_SPEED / sp; }
    if (y <= CAT_R) {
      y = CAT_R;
      if (!grounded) land(vy);
      vy = 0;
    }
    if (grounded) {
      groundT += dt;
      vx += (RUN_SPEED - vx) * Math.min(1, 2.5 * dt);
    } else {
      airStreak += dt;
      const nt = Math.min(4, Math.floor(airStreak / TIER_STEP));
      if (nt > tier) {
        tier = nt;
        if (tier === 4 && playing) { sfx.open(); if (!reduced) banner(L.remix, 'remix'); }
      }
      if (airStreak > bestAir) bestAir = airStreak;
      // « New best »: this streak beats every earlier one of the run (shown once, after any banner on screen).
      if (playing && !newBestShown && prevBest >= 1.5 && airStreak > prevBest && !bannerUntil) {
        newBestShown = true;
        if (!reduced) banner(L.newBest, 'best');
      }
      if (playing && (!rope || sp > 2.5)) {
        scoreAcc += dt;
        while (scoreAcc >= 0.1) { scoreAcc -= 0.1; score += mult(); }
      }
    }
    if (playing) {
      timeLeft -= dt;
      if (timeLeft <= 0) { timeLeft = 0; endRun(); }
    }
  }

  /* ----- effects ----- */
  function burst(bx: number, by: number, n: number, ring: boolean) {
    if (ring) particles.push({ x: bx, y: by, vx: 0, vy: 0, life: 0.45, max: 0.45, size: 0.3, color: '#ffd1ea', ring: true });
    const count = reduced ? Math.ceil(n / 2) : n;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU, v = 1.5 + Math.random() * 3.5;
      particles.push({ x: bx, y: by, vx: Math.cos(a) * v, vy: Math.abs(Math.sin(a)) * v, life: 0.5 + Math.random() * 0.3, max: 0.8, size: 0.06 + Math.random() * 0.07, color: i % 3 === 0 ? '#7ef0ff' : '#ff8cc6', ring: false });
    }
    if (particles.length > 90) particles.splice(0, particles.length - 90);
  }

  function banner(text: string, kind: string, hold = false) {
    bannerEl.textContent = text;
    bannerEl.className = `mgo-banner is-${kind}`;
    if (reduced) { bannerEl.classList.add('is-static'); }
    else { void bannerEl.offsetWidth; bannerEl.classList.add(hold ? 'is-hold' : 'is-on'); }
    bannerUntil = hold ? Infinity : animT + 1.5;
  }

  /* ----- view ----- */
  function lead() { return state === 'intro' && cssW > 900 ? 0.17 : cssW < cssH ? 0.22 : 0.3; }

  function resize() {
    const r = stage.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    rawDpr = window.devicePixelRatio || 1;
    let d = Math.min(dprCap, rawDpr);
    if (w * h * d * d > 9e6) d = Math.sqrt(9e6 / (w * h));
    if (w === cssW && h === cssH && d === dpr) return;
    const sized = w !== cssW || h !== cssH;
    cssW = w; cssH = h; dpr = d;
    canvas.width = Math.round(w * d);
    canvas.height = Math.round(h * d);
    // 20 world units tall in landscape; portrait zooms in (12.5 units across) so the city fills the height.
    s = Math.min(h / 20, w / (w < h ? 12.5 : 16));
    VWU = w / s; VHU = h / s;
    tallK = clamp(VHU / 22, 1, 1.5);
    buildSprites();
    if (sized) { camX = x - VWU * lead(); camB = Math.max(-2, y + 4.5 - VHU); }
    if (!raf) render(0, 1);
  }

  /** Offscreen canvas in CSS pixels at the current device scale. */
  function sprite(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.ceil(w * dpr));
    cv.height = Math.max(1, Math.ceil(h * dpr));
    const c = cv.getContext('2d') as CanvasRenderingContext2D;
    c.scale(dpr, dpr);
    return [cv, c];
  }

  function buildSprites() {
    // Sky gradient, drawn once per size (the whole background is then one drawImage per frame).
    const [sk, k] = sprite(cssW, cssH);
    const sg = k.createLinearGradient(0, 0, 0, cssH);
    sg.addColorStop(0, '#0b0513');
    sg.addColorStop(0.42, '#1a0b24');
    sg.addColorStop(0.78, '#3a1146');
    sg.addColorStop(1, '#611a55');
    k.fillStyle = sg;
    k.fillRect(0, 0, cssW, cssH);
    const gg = k.createRadialGradient(cssW * 0.5, cssH, 0, cssW * 0.5, cssH, Math.max(cssW, cssH) * 0.75);
    gg.addColorStop(0, 'rgba(255, 79, 163, 0.22)');
    gg.addColorStop(1, 'rgba(255, 79, 163, 0)');
    k.fillStyle = gg;
    k.fillRect(0, 0, cssW, cssH);
    skySprite = sk;
    // Extra city glow, pulsed on the remix beat only (quarter resolution: it is a soft gradient).
    const gw = Math.ceil(cssW / 4), gh = Math.ceil(cssH / 4);
    const glow = document.createElement('canvas');
    glow.width = gw; glow.height = gh;
    const gc = glow.getContext('2d') as CanvasRenderingContext2D;
    const g2 = gc.createRadialGradient(gw * 0.5, gh, 0, gw * 0.5, gh, Math.max(gw, gh) * 0.8);
    g2.addColorStop(0, 'rgba(255, 79, 163, 0.3)');
    g2.addColorStop(1, 'rgba(255, 79, 163, 0)');
    gc.fillStyle = g2;
    gc.fillRect(0, 0, gw, gh);
    glowSprite = glow;

    hookR = Math.max(14, 1.3 * s);
    const [hs, c] = sprite(hookR * 2, hookR * 2);
    const g = c.createRadialGradient(hookR, hookR, 0, hookR, hookR, hookR);
    g.addColorStop(0, 'rgba(255, 79, 163, 0.6)');
    g.addColorStop(0.3, 'rgba(255, 79, 163, 0.2)');
    g.addColorStop(1, 'rgba(255, 79, 163, 0)');
    c.fillStyle = g;
    c.fillRect(0, 0, hookR * 2, hookR * 2);
    const rr = Math.max(4.5, 0.3 * s);
    c.lineWidth = Math.max(2.2, 0.1 * s);
    c.strokeStyle = accent;
    c.beginPath(); c.arc(hookR, hookR, rr, 0, TAU); c.stroke();
    c.lineWidth = Math.max(1, 0.035 * s);
    c.strokeStyle = '#ffe1f1';
    c.beginPath(); c.arc(hookR, hookR, rr, 0, TAU); c.stroke();
    c.fillStyle = '#fff';
    c.beginPath(); c.arc(hookR, hookR, Math.max(1.5, 0.08 * s), 0, TAU); c.fill();
    hookSprite = hs;

    moonR = Math.min(cssW, cssH) * 0.1;
    const mr = moonR * 3;
    const [ms, m] = sprite(mr * 2, mr * 2);
    const mg = m.createRadialGradient(mr, mr, moonR * 0.6, mr, mr, mr);
    mg.addColorStop(0, 'rgba(255, 120, 190, 0.35)');
    mg.addColorStop(1, 'rgba(255, 120, 190, 0)');
    m.fillStyle = mg;
    m.fillRect(0, 0, mr * 2, mr * 2);
    const disc = m.createLinearGradient(0, mr - moonR, 0, mr + moonR);
    disc.addColorStop(0, '#ffe3f1');
    disc.addColorStop(0.55, '#ff9fcf');
    disc.addColorStop(1, '#ff4fa3');
    m.fillStyle = disc;
    m.beginPath(); m.arc(mr, mr, moonR, 0, TAU); m.fill();
    m.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 5; i++) {
      const yy = mr + moonR * (0.18 + i * 0.17);
      m.fillRect(mr - moonR, yy, moonR * 2, Math.max(1.5, moonR * (0.03 + i * 0.022)));
    }
    moonSprite = ms;
  }

  function updateCamera(cx: number, cy: number, dt: number) {
    const tx = cx - VWU * lead() + clamp(vx * 0.12, -1.5, 3);
    let ty = Math.max(-2, cy + 4.5 - VHU);
    if (rope) ty = Math.max(ty, Math.min(cy - 1.5, rope.hook.y + 3.4 - VHU));
    if (dt <= 0) return;
    camX += (tx - camX) * (1 - Math.exp(-dt * 5));
    camB += (ty - camB) * (1 - Math.exp(-dt * 4));
  }

  /* ----- drawing ----- */
  function render(dt: number, alpha: number) {
    if (!cssW) return;
    const cx = px + (x - px) * alpha, cy = py + (y - py) * alpha;
    updateCamera(cx, cy, dt);
    genUntil(camX + VWU + 25);
    const W = cssW, H = cssH;
    let ox = 0, oy = 0;
    if (shake > 0) { shake = Math.max(0, shake - dt); const a = shake * 22; ox = (Math.random() - 0.5) * a; oy = (Math.random() - 0.5) * a; }
    const beat = !reduced && tier >= 4 ? 0.5 + 0.5 * Math.sin(animT * TAU * 2.1) : 0;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    if (skySprite) ctx.drawImage(skySprite, 0, 0, W, H);
    else { ctx.fillStyle = '#1a0b24'; ctx.fillRect(0, 0, W, H); }
    if (glowSprite && tier >= 4) { ctx.globalAlpha = reduced ? 0.6 : 0.4 + beat * 0.6; ctx.drawImage(glowSprite, 0, 0, W, H); ctx.globalAlpha = 1; }
    drawStars(W, H);
    if (moonSprite) {
      const mr = moonR * 3;
      const mx = W * 0.76 - clamp(camX * s * 0.004, 0, W * 0.3);
      const my = Math.min(H * 0.26, sy(0) - moonR * 4) - camB * s * 0.02;
      ctx.drawImage(moonSprite, mx - mr, my - mr, mr * 2, mr * 2);
    }
    ctx.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr);
    for (const Ly of layers) drawLayer(Ly, W, H);
    drawNear(W, beat);
    drawGround(W, H, cx, cy);
    drawTrail(cx, cy);
    if (rope) drawRope(cx, cy);
    drawCatAt(cx, cy, dt);
    drawFx(dt);
    if (state === 'play' || state === 'intro') drawTarget();
  }

  function drawStars(W: number, H: number) {
    const span = W * 1.4;
    const off = camX * s * 0.02;
    for (let g = 0; g < 3; g++) {
      ctx.beginPath();
      for (const st of stars) {
        if (st.g !== g) continue;
        let sxp = (st.u * span - off) % span;
        if (sxp < 0) sxp += span;
        if (sxp > W) continue;
        ctx.rect(sxp, st.v * H * 0.62, st.r, st.r);
      }
      ctx.globalAlpha = reduced ? 0.55 : 0.35 + 0.3 * (0.5 + 0.5 * Math.sin(animT * (0.8 + g * 0.5) + g * 2));
      ctx.fillStyle = '#ffe9f6';
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawLayer(Ly: Layer, W: number, H: number) {
    const slot = Ly.slot * Ly.k * s;
    const scroll = camX * s * Ly.p;
    const base = H - 2 * s + (camB + 2) * s * Ly.pv;
    const bottom = Math.max(H, base) + 4;
    const i0 = Math.floor(scroll / slot) - 2, i1 = Math.ceil((scroll + W) / slot) + 2;
    const body = new Path2D(), wins = new Path2D(), lights = new Path2D();
    const cw = Math.max(4, 0.5 * Ly.k * s), ch = Math.max(5, 0.62 * Ly.k * s);
    const ww = Math.max(1.2, cw * 0.36), wh = Math.max(1.4, ch * 0.42);
    for (let i = i0; i <= i1; i++) {
      const r1 = hash(Ly.salt, i, 1), r2 = hash(Ly.salt, i, 2), r3 = hash(Ly.salt, i, 3);
      const bw = slot * (0.55 + r1 * 0.6);
      const bx = i * slot - scroll + (r2 - 0.5) * slot * 0.4;
      if (bx > W || bx + bw < 0) continue;
      const bh = (Ly.minH + r3 * r3 * (Ly.maxH - Ly.minH)) * Ly.k * s * tallK;
      const top = base - bh;
      body.rect(bx, top, bw, bottom - top);
      if (r1 > 0.78) {
        const aw = Math.max(1.5, bw * 0.05), ah = bh * 0.16;
        body.rect(bx + bw * 0.5 - aw / 2, top - ah, aw, ah + 1);
        lights.rect(bx + bw * 0.5 - 1.5, top - ah - 2, 3, 3);
      } else if (r2 > 0.72) body.rect(bx + bw * 0.18, top - slot * 0.22, bw * 0.64, slot * 0.22 + 1);
      const cols = Math.floor((bw - cw * 0.4) / cw), rows = Math.floor((bh - ch) / ch);
      const ox = bx + (bw - cols * cw) / 2 + (cw - ww) / 2;
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          if (hash(i * 31 + Ly.salt, c, r) < 0.2) wins.rect(ox + c * cw, top + ch * 0.7 + r * ch, ww, wh);
        }
      }
    }
    ctx.fillStyle = Ly.color;
    ctx.fill(body);
    ctx.fillStyle = Ly.win;
    ctx.fill(wins);
    ctx.globalAlpha = reduced ? 0.8 : 0.35 + 0.65 * (Math.sin(animT * 2.4 + Ly.salt) > 0 ? 1 : 0.2);
    ctx.fillStyle = '#ff5577';
    ctx.fill(lights);
    ctx.globalAlpha = 1;
    const hz = ctx.createLinearGradient(0, base - 5 * s * Ly.k, 0, base);
    hz.addColorStop(0, 'rgba(255, 79, 163, 0)');
    hz.addColorStop(1, 'rgba(255, 79, 163, 0.14)');
    ctx.fillStyle = hz;
    ctx.fillRect(0, base - 5 * s * Ly.k, W, Math.max(0, Math.min(bottom, H) - (base - 5 * s * Ly.k)));
  }

  function drawNear(W: number, beat: number) {
    const gY = sy(0);
    const grad = ctx.createLinearGradient(0, sy(17), 0, gY);
    grad.addColorStop(0, '#26112f');
    grad.addColorStop(1, '#0f0617');
    const body = new Path2D(), rim = new Path2D(), roofs = new Path2D(), masts = new Path2D(), dark = new Path2D();
    const winPaths = WIN_COLORS.map(() => new Path2D());
    const signs: { path: Path2D; color: string; bars: Path2D }[] = [];
    const cellW = 0.7, cellH = 0.95, winW = 0.36 * s, winH = 0.5 * s;
    const salt = worldSeed % 65521;
    for (const b of buildings) {
      const x0 = sx(b.x), x1 = sx(b.x + b.w);
      if (x1 < -60 || x0 > W + 60) continue;
      const top = sy(b.h);
      body.rect(x0, top, x1 - x0, gY - top + 1);
      roofs.moveTo(x0, top); roofs.lineTo(x1, top);
      rim.rect(x0, top, Math.max(1, 0.06 * s), gY - top);
      const hx = sx(b.hook.x);
      if (b.roof === 1) {
        const cw = Math.min(b.w * 0.5, 2.4);
        const c0 = sx(b.hook.x - cw / 2), ct = sy(b.top);
        body.rect(c0, ct, cw * s, top - ct + 1);
        roofs.moveTo(c0, ct); roofs.lineTo(c0 + cw * s, ct);
      } else if (b.roof === 2 && b.w > 3.2) {
        const tx = b.hook.x - b.x > b.w / 2 ? b.x + 0.5 : b.x + b.w - 1.5;
        dark.rect(sx(tx + 0.15), sy(b.h + 0.7), 0.08 * s, 0.7 * s);
        dark.rect(sx(tx + 0.85), sy(b.h + 0.7), 0.08 * s, 0.7 * s);
        dark.rect(sx(tx), sy(b.h + 1.6), 1.0 * s, 0.9 * s);
      } else if (b.roof === 3) {
        const ax = b.hook.x - b.x > b.w / 2 ? b.x + 0.6 : b.x + b.w - 0.6;
        dark.rect(sx(ax), sy(b.h + 2.2), Math.max(1.5, 0.07 * s), 2.2 * s);
      }
      masts.moveTo(hx, sy(b.top)); masts.lineTo(hx, sy(b.hook.y) + Math.max(4, 0.3 * s));
      // windows
      const cols = Math.max(1, Math.floor((b.w - 0.5) / cellW)), rows = Math.floor((b.h - 1.3) / cellH);
      const off = b.x + (b.w - cols * cellW) / 2 + (cellW - 0.36) / 2;
      const key = b.id * 131 + salt;
      for (let c = 0; c < cols; c++) {
        const wx = sx(off + c * cellW);
        for (let r = 0; r < rows; r++) {
          const v = hash(key, c, r);
          const wy = sy(b.h - 0.75 - r * cellH);
          if (wy > gY - winH * 0.6) break;
          let lit = v < 0.4;
          if (!reduced && v < 0.03 && Math.sin(animT * 1.3 + c * 3 + r) > 0.6) lit = !lit;
          if (lit) winPaths[Math.floor(hash(key + 7, c, r) * WIN_COLORS.length)].rect(wx, wy, winW, winH);
          else dark.rect(wx, wy, winW, winH);
        }
      }
      if (b.sign && b.h > 7) {
        const color = b.id % 2 ? '#7ef0ff' : accent;
        const path = new Path2D(), bars = new Path2D();
        if (b.sign === 1) {
          const sw = 0.62 * s, shh = Math.min(3.4, b.h - 3) * s, sx0 = x0 + 0.22 * s, sy0 = top + 0.9 * s;
          roundRect(path, sx0, sy0, sw, shh, sw * 0.3);
          const n = Math.max(2, Math.floor(shh / (0.7 * s)));
          for (let i = 0; i < n; i++) bars.rect(sx0 + sw * 0.25, sy0 + (i + 0.35) * (shh / n), sw * 0.5, Math.max(2, 0.12 * s));
        } else {
          const sw = Math.min(b.w - 0.8, 3) * s, shh = 0.7 * s, sx0 = (x0 + x1) / 2 - sw / 2, sy0 = top + 0.55 * s;
          roundRect(path, sx0, sy0, sw, shh, shh * 0.4);
          const n = Math.max(2, Math.floor(sw / (0.55 * s)));
          for (let i = 0; i < n; i++) bars.rect(sx0 + (i + 0.3) * (sw / n), sy0 + shh * 0.3, (sw / n) * 0.45, shh * 0.4);
        }
        signs.push({ path, color, bars });
      }
    }
    ctx.fillStyle = grad;
    ctx.fill(body);
    ctx.fillStyle = 'rgba(255, 79, 163, 0.2)';
    ctx.fill(rim);
    ctx.fillStyle = '#271532';
    ctx.fill(dark);
    ctx.globalAlpha = 0.82 + beat * 0.18;
    winPaths.forEach((p, i) => { ctx.fillStyle = WIN_COLORS[i]; ctx.fill(p); });
    ctx.globalAlpha = 1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const sg of signs) {
      ctx.fillStyle = '#140819';
      ctx.fill(sg.path);
      ctx.strokeStyle = sg.color;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = Math.max(5, 0.22 * s);
      ctx.stroke(sg.path);
      ctx.globalAlpha = 1;
      ctx.lineWidth = Math.max(1.5, 0.06 * s);
      ctx.stroke(sg.path);
      ctx.fillStyle = sg.color;
      ctx.globalAlpha = 0.85;
      ctx.fill(sg.bars);
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = 'rgba(255, 79, 163, 0.28)';
    ctx.lineWidth = Math.max(5, 0.2 * s) + beat * 3;
    ctx.stroke(roofs);
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(1.5, 0.06 * s);
    ctx.stroke(roofs);
    ctx.strokeStyle = '#3e2752';
    ctx.lineWidth = Math.max(1.5, 0.09 * s);
    ctx.stroke(masts);
    if (hookSprite) {
      for (const b of buildings) {
        const hx = sx(b.hook.x), hy = sy(b.hook.y);
        if (hx < -hookR || hx > W + hookR) continue;
        const grabbed = rope && rope.hook === b.hook;
        const k = grabbed ? 1.35 : 1;
        ctx.drawImage(hookSprite, hx - hookR * k, hy - hookR * k, hookR * 2 * k, hookR * 2 * k);
      }
    }
  }

  function drawGround(W: number, H: number, cx: number, cy: number) {
    const gY = sy(0);
    if (gY > H + 2) return;
    ctx.fillStyle = '#0a0510';
    ctx.fillRect(0, gY, W, H - gY + 2);
    ctx.fillStyle = '#1b0d27';
    ctx.fillRect(0, gY, W, 0.38 * s);
    const g = ctx.createLinearGradient(0, gY, 0, gY + 1.8 * s);
    g.addColorStop(0, 'rgba(255, 79, 163, 0.2)');
    g.addColorStop(1, 'rgba(255, 79, 163, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, gY, W, 1.8 * s);
    ctx.beginPath(); ctx.moveTo(0, gY); ctx.lineTo(W, gY);
    ctx.strokeStyle = 'rgba(255, 79, 163, 0.3)';
    ctx.lineWidth = Math.max(5, 0.2 * s);
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(1.5, 0.06 * s);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 214, 240, 0.2)';
    const ly = gY + 1.3 * s, dh = Math.max(2, 0.1 * s);
    for (let k = Math.floor(camX / 3.2) - 1; k * 3.2 < camX + VWU + 3.2; k++) ctx.fillRect(sx(k * 3.2), ly, 1.5 * s, dh);
    // cat shadow
    const hgt = Math.max(0, cy - CAT_R);
    const a = 0.5 * (1 - Math.min(1, hgt / 12));
    if (a > 0.02) {
      ctx.fillStyle = `rgba(0, 0, 0, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(sx(cx), gY + 0.14 * s, 0.75 * s * (1 - Math.min(0.6, hgt / 20)), 0.14 * s, 0, 0, TAU);
      ctx.fill();
    }
  }

  function drawTrail(cx: number, cy: number) {
    const now = animT;
    const life = reduced ? 0.18 : 0.3;
    if (state !== 'over' && state !== 'done') trail.push({ x: cx, y: cy, t: now });
    while (trail.length > 0 && now - trail[0].t > life) trail.shift();
    if (trail.length < 2 || grounded) return;
    ctx.lineCap = 'round';
    const n = trail.length;
    const rainbow = !reduced && tier >= 3;
    for (let i = 1; i < n; i++) {
      const f = i / n;
      ctx.beginPath();
      ctx.moveTo(sx(trail[i - 1].x), sy(trail[i - 1].y));
      ctx.lineTo(sx(trail[i].x), sy(trail[i].y));
      ctx.lineWidth = Math.max(1, 0.62 * s * f);
      ctx.strokeStyle = rainbow ? `hsla(${(330 + i * 9 + animT * 120) % 360}, 95%, 68%, ${(f * 0.55).toFixed(3)})` : `rgba(255, 79, 163, ${(f * (reduced ? 0.28 : 0.5)).toFixed(3)})`;
      ctx.stroke();
    }
  }

  function pawOf(cx: number, cy: number) {
    return { x: cx - Math.sin(rot) * 0.92, y: cy + Math.cos(rot) * 0.92 };
  }

  function drawRope(cx: number, cy: number) {
    if (!rope) return;
    const h = rope.hook;
    const paw = pawOf(cx, cy);
    const ax = sx(h.x), ay = sy(h.y), bx = sx(paw.x), by = sy(paw.y);
    const d = Math.hypot(cx - h.x, cy - h.y);
    const slack = Math.max(0, rope.len - d);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    if (slack > 0.05) ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + slack * s * 0.6, bx, by);
    else ctx.lineTo(bx, by);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255, 79, 163, 0.3)';
    ctx.lineWidth = Math.max(6, 0.24 * s);
    ctx.stroke();
    ctx.strokeStyle = '#ffe4f3';
    ctx.lineWidth = Math.max(1.6, 0.06 * s);
    ctx.stroke();
  }

  function drawCatAt(cx: number, cy: number, dt: number) {
    let target: number;
    if (rope) target = Math.atan2(-(rope.hook.x - cx), rope.hook.y - cy);
    else if (grounded) target = 0;
    else target = clamp(Math.atan2(vy, Math.abs(vx) + 4) * 0.55 * face, -0.75, 0.75);
    if (!rope) { if (vx > 2) face = 1; else if (vx < -2) face = -1; }
    if (dt > 0) rot += wrapAngle(target - rot) * (1 - Math.exp(-dt * (rope ? 18 : 8)));
    let extra = 0;
    if (spinT > 0) {
      spinT = Math.max(0, spinT - dt);
      const p = 1 - spinT / 0.5;
      extra = -TAU * (1 - Math.pow(1 - p, 3)) * face;
    }
    if (landT > 0) landT = Math.max(0, landT - dt);
    blinkAt -= dt;
    if (blinkAt < -0.12) blinkAt = 2 + Math.random() * 3;
    const pose = rope ? 2 : grounded ? 0 : 1;
    drawCat(sx(cx), sy(cy), s, rot + extra, face, pose);
  }

  function drawCat(X: number, Y: number, k: number, r: number, f: number, pose: number) {
    const c = ctx;
    const t = animT;
    c.save();
    c.translate(X, Y);
    c.rotate(-r);
    const squash = landT > 0 ? 1 - landT * 0.9 : 1;
    c.scale(k * f * (2 - squash), k * squash);
    c.translate(0, (1 - squash) * 0.6);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const sway = reduced ? 0 : Math.sin(t * 7) * 0.12;
    const run = pose === 0 ? Math.sin(t * 16) : 0;
    // tail
    const tail = () => { c.beginPath(); c.moveTo(-0.6, 0.12); c.bezierCurveTo(-1.18, 0.12, -1.26, -0.42 + sway, -0.94, -0.82 + sway); };
    c.strokeStyle = RIM; c.lineWidth = 0.36; tail(); c.stroke();
    c.strokeStyle = FUR_D; c.lineWidth = 0.23; tail(); c.stroke();
    // legs
    const leg = (lx: number, ly: number) => { c.beginPath(); c.ellipse(lx, ly, 0.17, 0.13, 0, 0, TAU); };
    const legs: [number, number][] = pose === 0
      ? [[-0.38 + run * 0.14, 0.62], [0.36 - run * 0.14, 0.62]]
      : pose === 1 ? [[-0.46, 0.5], [0.46, 0.46]] : [[-0.3, 0.6], [0.3, 0.62]];
    for (const [lx, ly] of legs) { leg(lx, ly); c.fillStyle = RIM; c.fill(); c.strokeStyle = RIM; c.lineWidth = 0.1; c.stroke(); leg(lx, ly); c.fillStyle = FUR_D; c.fill(); }
    // arm up to the rope
    if (pose === 2) {
      c.beginPath(); c.moveTo(0.05, -0.2); c.lineTo(0, -0.88);
      c.strokeStyle = RIM; c.lineWidth = 0.34; c.stroke();
      c.strokeStyle = FUR; c.lineWidth = 0.22; c.stroke();
      c.beginPath(); c.arc(0, -0.9, 0.12, 0, TAU); c.fillStyle = BELLY; c.fill();
    }
    // silhouette: body, head, ears
    const sil = () => {
      c.beginPath();
      c.ellipse(0, 0.1, 0.74, 0.56, 0, 0, TAU);
      c.moveTo(0.95, -0.3);
      c.arc(0.5, -0.3, 0.45, 0, TAU);
      c.moveTo(0.16, -0.5); c.lineTo(0.2, -0.98); c.lineTo(0.5, -0.72); c.closePath();
      c.moveTo(0.56, -0.73); c.lineTo(0.86, -0.97); c.lineTo(0.87, -0.5); c.closePath();
    };
    sil(); c.fillStyle = RIM; c.fill(); c.strokeStyle = RIM; c.lineWidth = 0.13; c.stroke();
    sil(); c.fillStyle = FUR; c.fill();
    // belly and stripes
    c.beginPath(); c.ellipse(0.1, 0.32, 0.42, 0.22, 0, 0, TAU); c.fillStyle = BELLY; c.fill();
    c.strokeStyle = FUR_D; c.lineWidth = 0.08;
    c.beginPath();
    for (const bx of [-0.42, -0.18, 0.06]) { c.moveTo(bx, -0.42); c.lineTo(bx + 0.06, -0.2); }
    c.moveTo(0.42, -0.66); c.lineTo(0.44, -0.54); c.moveTo(0.5, -0.68); c.lineTo(0.5, -0.55); c.moveTo(0.58, -0.66); c.lineTo(0.56, -0.54);
    c.stroke();
    // inner ears
    c.fillStyle = PINK;
    c.globalAlpha = 0.8;
    c.beginPath();
    c.moveTo(0.23, -0.57); c.lineTo(0.25, -0.86); c.lineTo(0.42, -0.71); c.closePath();
    c.moveTo(0.64, -0.72); c.lineTo(0.82, -0.87); c.lineTo(0.82, -0.58); c.closePath();
    c.fill();
    // cheeks
    c.globalAlpha = 0.38;
    c.beginPath(); c.ellipse(0.24, -0.15, 0.08, 0.05, 0, 0, TAU); c.moveTo(0.88, -0.15); c.ellipse(0.8, -0.15, 0.08, 0.05, 0, 0, TAU); c.fill();
    c.globalAlpha = 1;
    // eyes
    const happy = tier >= 4 && pose !== 0;
    const blink = blinkAt < 0;
    for (const ex of [0.35, 0.67]) {
      if (happy || blink) {
        c.beginPath();
        if (happy) c.arc(ex, -0.3, 0.09, Math.PI * 1.1, Math.PI * 1.9);
        else { c.moveTo(ex - 0.1, -0.32); c.lineTo(ex + 0.1, -0.32); }
        c.strokeStyle = '#140a18'; c.lineWidth = 0.05; c.stroke();
      } else {
        c.beginPath(); c.arc(ex, -0.32, 0.125, 0, TAU); c.fillStyle = '#ffe27a'; c.fill();
        c.beginPath(); c.arc(ex + 0.025, -0.31, 0.08, 0, TAU); c.fillStyle = '#140a18'; c.fill();
        c.beginPath(); c.arc(ex - 0.01, -0.36, 0.032, 0, TAU); c.fillStyle = '#fff'; c.fill();
      }
    }
    // nose, mouth, whiskers
    c.beginPath(); c.moveTo(0.48, -0.2); c.lineTo(0.56, -0.2); c.lineTo(0.52, -0.15); c.closePath(); c.fillStyle = PINK; c.fill();
    c.beginPath(); c.arc(0.48, -0.13, 0.04, 0, Math.PI); c.moveTo(0.6, -0.13); c.arc(0.56, -0.13, 0.04, 0, Math.PI);
    c.strokeStyle = '#140a18'; c.lineWidth = 0.025; c.stroke();
    c.beginPath();
    c.moveTo(0.74, -0.19); c.lineTo(1.08, -0.24); c.moveTo(0.74, -0.13); c.lineTo(1.08, -0.1);
    c.moveTo(0.28, -0.19); c.lineTo(-0.04, -0.24); c.moveTo(0.28, -0.13); c.lineTo(-0.04, -0.1);
    c.strokeStyle = 'rgba(255, 235, 245, 0.6)'; c.lineWidth = 0.022; c.stroke();
    // front paws when flying
    if (pose === 1) {
      c.beginPath(); c.ellipse(0.68, 0.36, 0.15, 0.11, -0.4, 0, TAU);
      c.fillStyle = RIM; c.fill(); c.strokeStyle = RIM; c.lineWidth = 0.08; c.stroke();
      c.beginPath(); c.ellipse(0.68, 0.36, 0.15, 0.11, -0.4, 0, TAU); c.fillStyle = BELLY; c.fill();
    }
    c.restore();
  }

  function drawFx(dt: number) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      if (!p.ring) { p.vy -= 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      const a = clamp(p.life / p.max, 0, 1);
      ctx.globalAlpha = a;
      if (p.ring) {
        ctx.beginPath();
        ctx.arc(sx(p.x), sy(p.y), (0.3 + (1 - a) * (reduced ? 0.5 : 1.1)) * s, 0, TAU);
        ctx.strokeStyle = p.color; ctx.lineWidth = Math.max(1.5, 0.07 * s); ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        const sz = Math.max(2, p.size * s);
        ctx.fillRect(sx(p.x) - sz / 2, sy(p.y) - sz / 2, sz, sz);
      }
    }
    ctx.globalAlpha = 1;
    if (popups.length) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      for (let i = popups.length - 1; i >= 0; i--) {
        const p = popups[i];
        p.life -= dt;
        if (p.life <= 0) { popups.splice(i, 1); continue; }
        const a = clamp(p.life / 0.9, 0, 1);
        const fs = clamp((p.big ? 0.95 : 0.7) * s, 15, 44);
        ctx.font = `800 ${fs.toFixed(1)}px ${fontFam}`;
        const X = sx(p.x), Y = sy(p.y + (1 - a) * (reduced ? 0.4 : 1.2));
        ctx.globalAlpha = Math.min(1, a * 1.6);
        ctx.lineWidth = Math.max(3, fs * 0.18);
        ctx.strokeStyle = 'rgba(16, 6, 24, 0.75)';
        ctx.strokeText(p.text, X, Y);
        ctx.fillStyle = p.big ? '#ffe27a' : '#ffd1ea';
        ctx.fillText(p.text, X, Y);
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawTarget() {
    if (rope) return;
    const h = findTarget();
    if (!h) return;
    const X = sx(h.x), Y = sy(h.y);
    ctx.beginPath();
    ctx.arc(X, Y, Math.max(9, 0.6 * s), 0, TAU);
    ctx.setLineDash([Math.max(3, 0.16 * s), Math.max(3, 0.12 * s)]);
    ctx.lineDashOffset = reduced ? 0 : -animT * 20;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = Math.max(1.5, 0.06 * s);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  /* ----- HUD and screen-reader status ----- */
  function hud(now: number) {
    if (bannerUntil && animT > bannerUntil) { bannerUntil = 0; bannerEl.className = 'mgo-banner'; }
    if (state === 'intro') return;
    if (score !== hudScore) { hudScore = score; scoreEl.textContent = nf.format(score); }
    const sec = Math.ceil(timeLeft);
    if (sec !== hudSec) { hudSec = sec; timeEl.textContent = String(sec); timeBox.classList.toggle('is-low', sec <= 10 && state === 'play'); }
    barEl.style.transform = `scaleX(${(timeLeft / RUN_SECONDS).toFixed(4)})`;
    const m = mult();
    if (m !== hudMult) {
      const up = m > hudMult && hudMult > 0;
      hudMult = m;
      multEl.textContent = `×${m}`;
      comboBox.classList.toggle('is-hot', m >= 5);
      if (up && !reduced) { comboBox.classList.remove('is-bump'); void comboBox.offsetWidth; comboBox.classList.add('is-bump'); }
    }
    const a = Math.floor(airStreak * 10);
    if (a !== hudAir) { hudAir = a; airEl.textContent = `${nf1.format(a / 10)}${NB}s`; }
    if (tier !== hudTier) { hudTier = tier; meterEl.dataset.tier = String(tier); comboBox.classList.toggle('is-remix', tier >= 4); }
    // hint chip
    let hint = '';
    if (state === 'play') {
      if (!hintSeen && animT < hintUntil) hint = coarse ? L.hintTouch : L.hintKeys;
      else if (grounded && groundT > 0.5) hint = L.jump;
    }
    if (hint !== hudHint) { hudHint = hint; hintEl.textContent = hint; hintEl.hidden = !hint; }
    // polite status, at most once a second: on combo changes, otherwise every 4 s
    if (state === 'play' && now - srLast >= 1000 && (m !== srMult || now - srLast >= 4000)) {
      srMult = m;
      srLast = now;
      const text = L.status(L.points(score, nf.format(score)), m, sec);
      if (text !== srText) { srText = text; srEl.textContent = text; }
    }
  }

  /* ----- run flow ----- */
  function start() {
    if (state !== 'intro') return;
    unlock();
    sfx.ok();
    resetWorld((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0);
    state = 'play';
    demoHeld = false;
    keysDown.clear(); pointers.clear(); padHeld = ''; tapAssist = false; held = false;
    introCard.hidden = true;
    hudEl.hidden = false;
    hintUntil = animT + 8;
    stage.tabIndex = 0;
    stage.focus({ preventScroll: true });
    srLast = performance.now();
    srText = L.go;
    srEl.textContent = L.go;
    lastT = 0; acc = 0;
    kick();
  }

  function endRun() {
    if (state !== 'play') return;
    state = 'over';
    releaseAll(false);
    rope = null;
    wantRope = false;
    timeBox.classList.remove('is-low');
    hintEl.hidden = true; hudHint = '';
    banner(L.timeUp, 'time', true);
    endTimer = window.setTimeout(finish, 1000);
  }

  function finish() {
    endTimer = 0;
    if (state !== 'over') return;
    state = 'done';
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    srEl.textContent = `${L.timeUp} ${L.points(score, nf.format(score))}`;
    host.onEnd({ won: score >= TARGET, score, label: L.points(score, nf.format(score)) });
  }

  function pause(stealFocus: boolean) {
    if (state !== 'play') return;
    releaseAll(true); // leaving the game lets go of the rope, like releasing the input
    state = 'paused';
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    pauseCard.hidden = false;
    hintEl.hidden = true; hudHint = '';
    if (stealFocus) resumeBtn.focus({ preventScroll: true });
  }

  function resume() {
    if (state !== 'paused') return;
    pauseCard.hidden = true;
    state = 'play';
    stage.focus({ preventScroll: true });
    lastT = 0;
    kick();
  }

  /* ----- loop ----- */
  function kick() {
    if (!raf && state !== 'dead' && state !== 'done' && !document.hidden) { lastT = 0; raf = requestAnimationFrame(frame); }
  }

  function frame(now: number) {
    raf = 0;
    if (state === 'dead' || state === 'done') return;
    if ((window.devicePixelRatio || 1) !== rawDpr) resize();
    if (focusRetry) {
      focusRetry = false;
      if (state === 'intro' && !wrap.contains(document.activeElement)) startBtn.focus({ preventScroll: true });
    }
    const raw = lastT ? (now - lastT) / 1000 : 0;
    const dt = lastT ? clamp(raw, 0, MAX_DT) : 1 / 60;
    lastT = now;
    if (state === 'play' && raw > 0 && raw < 0.25) {
      perfN++; perfT += raw;
      if (perfN >= 120) {
        const floor = Math.min(rawDpr, 1.5);
        if (perfT / perfN > 0.026 && dpr > floor + 0.05) { dprCap = Math.max(floor, dpr * 0.82); resize(); }
        perfN = 0; perfT = 0;
      }
    }
    pollPad();
    const running = state === 'play' || (state === 'intro' && !reduced);
    if (running) {
      acc += dt;
      let n = 0;
      while (acc >= STEP && n < 10) {
        px = x; py = y;
        step(STEP);
        acc -= STEP;
        n++;
        if (state !== 'play' && state !== 'intro') { acc = 0; break; }
      }
    }
    animT += dt;
    render(dt, running ? acc / STEP : 1);
    hud(now);
    if (running || state === 'over') raf = requestAnimationFrame(frame);
  }

  /* ----- input ----- */
  function sync() {
    const h = keysDown.size > 0 || pointers.size > 0 || padHeld !== '' || tapAssist;
    if (h === held) return;
    held = h;
    stage.classList.toggle('is-holding', h);
    if (state !== 'play') return;
    if (h) press(); else release();
  }

  function releaseAll(notify = true) {
    keysDown.clear();
    for (const id of pointers) { try { stage.releasePointerCapture(id); } catch { /* already released */ } }
    pointers.clear();
    padHeld = '';
    tapAssist = false;
    if (notify) sync();
    else { held = false; stage.classList.remove('is-holding'); wantRope = false; }
  }

  function readPad(): Gamepad | null {
    try {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const p of pads) if (p) return p;
    } catch { /* gamepads blocked by permissions policy */ }
    return null;
  }

  const padDown = (p: Gamepad, key: string) =>
    key === 'Enter' ? !!p.buttons[0]?.pressed : !!p.buttons[12]?.pressed || (p.axes[1] ?? 0) < -0.6;

  function pollPad() {
    if (!padHeld) return;
    const p = readPad();
    if (!p || !padDown(p, padHeld)) { padHeld = ''; sync(); }
  }

  /** Key presses replayed by the console's gamepad layer carry no keyup: read the pad itself, or fall back to a tap-swing. */
  function syntheticPress(key: string) {
    const p = readPad();
    if (p && padDown(p, key)) { if (!padHeld) { padHeld = key; sync(); } return; }
    if (padHeld) return;
    if (tapAssist && rope) { tapAssist = false; sync(); return; }
    if (!tapAssist) { tapAssist = true; tapT0 = simT; sync(); }
  }

  const isSwingKey = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Spacebar' || e.code === 'Space' || e.key === 'Enter' || e.key === 'ArrowUp';
  const keyId = (e: KeyboardEvent) => (e.key === 'Spacebar' || e.code === 'Space' ? ' ' : e.key);

  on(stage, 'keydown', (e) => {
    if (!isSwingKey(e) || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    if (state === 'paused') { if (!e.repeat) resume(); return; }
    if (state !== 'play') return;
    if (!e.isTrusted) { syntheticPress(keyId(e)); return; }
    const k = keyId(e);
    if (e.repeat || keysDown.has(k)) return;
    keysDown.add(k);
    sync();
  });
  on(stage, 'keyup', (e) => {
    if (!isSwingKey(e)) return;
    e.preventDefault();
    if (keysDown.delete(keyId(e))) sync();
  });
  on(stage, 'pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (state === 'paused') { e.preventDefault(); resume(); return; }
    if (state !== 'play') return;
    e.preventDefault();
    stage.focus({ preventScroll: true });
    try { stage.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    pointers.add(e.pointerId);
    sync();
  });
  const pointerEnd = (e: PointerEvent) => { if (pointers.delete(e.pointerId)) sync(); };
  on(stage, 'pointerup', pointerEnd);
  on(stage, 'pointercancel', pointerEnd);
  on(stage, 'lostpointercapture', pointerEnd);
  on(stage, 'contextmenu', (e) => e.preventDefault());
  on(stage, 'blur', (e) => {
    if (state !== 'play') return;
    const to = e.relatedTarget as Node | null;
    if (to && wrap.contains(to)) return;
    pause(!to);
  });
  // Keep focus inside the game: clicks on non-focusable parts never send it to <body>.
  on(wrap, 'mousedown', (e) => {
    const t = e.target as HTMLElement;
    if (t.closest('button') || stage.contains(t)) return;
    e.preventDefault();
  });
  on(stage, 'mousedown', (e) => { if (state !== 'play' && state !== 'paused') e.preventDefault(); });
  on(startBtn, 'click', start);
  on(resumeBtn, 'click', resume);

  const onVis = () => {
    if (document.hidden) {
      if (state === 'play') pause(wrap.contains(document.activeElement));
      else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    } else if (state === 'intro' || state === 'over') kick();
  };
  document.addEventListener('visibilitychange', onVis);

  const ro = new ResizeObserver(() => resize());
  ro.observe(stage);

  /* ----- boot: attract mode behind the how-to-play card ----- */
  resetWorld(20260424);
  resize();
  if (reduced) {
    // Static scene: settle the demo into a swing, then draw a single frame.
    for (let i = 0; i < 132; i++) { px = x; py = y; step(STEP); }
    camX = x - VWU * lead();
    camB = Math.max(-2, y + 4.5 - VHU);
    const r0 = rope as Rope | null; // set by step(), which TypeScript does not track
    rot = r0 ? Math.atan2(-(r0.hook.x - x), r0.hook.y - y) : 0;
    render(0, 1);
  }
  startBtn.focus({ preventScroll: true });
  kick();

  return {
    destroy() {
      if (state === 'dead') return;
      state = 'dead';
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (endTimer) clearTimeout(endTimer);
      endTimer = 0;
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      for (const id of pointers) { try { stage.releasePointerCapture(id); } catch { /* gone */ } }
      pointers.clear();
      keysDown.clear();
      ac.abort();
      buildings = [];
      particles.length = 0;
      popups.length = 0;
      wrap.remove();
    },
  };
}
