// « Drapeaux express » — mini-game for Atlas · Guess the Flag.
// 8 flags, 7 seconds each, 4 answers: click / tap, keys 1-4, or arrows + Enter (gamepad D-pad + A).
// Score: 100 per right answer + the tenths of a second left. Won at 6 / 8.
import type { MiniGame, MiniGameHost } from './types';
import { sfx, unlock } from '../sound';
import { AVOID, FLAGS, flagSvg, type Flag } from './flags';
import '../../styles/games/guess-the-flag.css';

const ROUNDS = 8;
const ROUND_MS = 7000;
const WIN_AT = 6;
const SHOW_RIGHT_MS = 700;
const SHOW_WRONG_MS = 950; // a little longer, so the right answer can be read
const LOW_MS = 2000;

// French punctuation: narrow no-break space before ? ! ; no-break space before :
const nn = ' ';
const nb = ' ';

const TEXT = {
  fr: {
    kicker: 'Mini-jeu',
    title: 'Drapeaux express',
    lead: `Un drapeau s’affiche${nb}: trouve le bon pays parmi quatre propositions avant la fin du chrono.`,
    rule1: '8 drapeaux, 7 secondes chacun',
    rule2Kb: 'Touches <kbd>1</kbd> à <kbd>4</kbd>, ou flèches et <kbd>Entrée</kbd>',
    rule2Touch: 'Touche la bonne réponse',
    rule3: `6 bonnes réponses sur 8 pour gagner`,
    bonus: `Bonus de vitesse${nb}: chaque dixième de seconde restant rapporte 1 point.`,
    start: 'Commencer',
    flagWord: 'Drapeau',
    flagLabel: 'Drapeau à deviner',
    choices: 'Réponses possibles',
    question: `Quel est ce pays${nn}?`,
    pts: 'pts',
    right: (g: string) => `Bonne réponse${nn}! +${g}${nb}points`,
    wrong: (name: string) => `Raté. Réponse${nb}: ${name}`,
    timeout: (name: string) => `Temps écoulé. Réponse${nb}: ${name}`,
    roundSr: (i: number) => `Drapeau ${i} sur ${ROUNDS}${nb}: quel est ce pays${nn}?`,
    label: (c: number) => `${c}${nb}/${nb}${ROUNDS} drapeaux`,
    over: 'Partie terminée',
    unit: 'drapeaux trouvés',
    points: 'points',
    summary: (c: number, s: string) => `Partie terminée${nb}: ${c} drapeaux sur ${ROUNDS}, ${s}${nb}points.`,
    secs: (s: string) => `${s}${nb}s`,
  },
  en: {
    kicker: 'Mini-game',
    title: 'Flag rush',
    lead: 'A flag shows up: find the right country among four choices before the clock runs out.',
    rule1: '8 flags, 7 seconds each',
    rule2Kb: 'Keys <kbd>1</kbd> to <kbd>4</kbd>, or arrows and <kbd>Enter</kbd>',
    rule2Touch: 'Tap the right answer',
    rule3: '6 right answers out of 8 to win',
    bonus: 'Speed bonus: every tenth of a second left is worth 1 point.',
    start: 'Start',
    flagWord: 'Flag',
    flagLabel: 'Flag to guess',
    choices: 'Possible answers',
    question: 'Which country is this?',
    pts: 'pts',
    right: (g: string) => `Correct! +${g} points`,
    wrong: (name: string) => `Wrong. Answer: ${name}`,
    timeout: (name: string) => `Time’s up. Answer: ${name}`,
    roundSr: (i: number) => `Flag ${i} of ${ROUNDS}: which country is this?`,
    label: (c: number) => `${c}${nb}/${nb}${ROUNDS} flags`,
    over: 'Game over',
    unit: 'flags found',
    points: 'points',
    summary: (c: number, s: string) => `Game over: ${c} flags out of ${ROUNDS}, ${s} points.`,
    secs: (s: string) => `${s}${nb}s`,
  },
};

const ICON = {
  timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.6 2.4M9.5 2.75h5"/>',
  keys: '<rect x="2.75" y="6" width="18.5" height="12" rx="3"/><path d="M6.75 10h.01M10.25 10h.01M13.75 10h.01M17.25 10h.01M7.5 14h9"/>',
  tap: '<path d="M9 11.5V5.75a1.75 1.75 0 0 1 3.5 0v4.75l4.1.9a2.2 2.2 0 0 1 1.7 2.5l-.7 4.3a3 3 0 0 1-3 2.55h-3.4a3 3 0 0 1-2.4-1.2L5.6 15.6a1.6 1.6 0 0 1 2.3-2.2L9 14.5"/>',
  trophy: '<path d="M8 20.5h8M12 16.5v4M7 3.75h10V9a5 5 0 0 1-10 0V3.75zM17 5.25h2.75v1.5A3.25 3.25 0 0 1 16.6 10M7 5.25H4.25v1.5A3.25 3.25 0 0 0 7.4 10"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  cross: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>',
};
const icon = (name: keyof typeof ICON, cls = '') =>
  `<svg class="gtf-i ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICON[name]}</svg>`;

function shuffle<T>(list: T[]): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const avoided = (a: Flag, b: Flag) => AVOID.some(([x, y]) => (x === a.id && y === b.id) || (x === b.id && y === a.id));

/** 8 different flags, getting harder: 3 well-known, 3 medium, 2 medium-or-hard. */
function drawDeck(skip: Set<string>): Flag[] {
  const pool = FLAGS.filter((fl) => !skip.has(fl.id));
  const take = (tiers: number[], count: number, used: Set<string>) => {
    const out = shuffle(pool.filter((fl) => tiers.includes(fl.tier) && !used.has(fl.id))).slice(0, count);
    out.forEach((fl) => used.add(fl.id));
    return out;
  };
  const used = new Set<string>();
  const deck = [...take([1], 3, used), ...take([2], 3, used), ...take([2, 3], 2, used)];
  // Safety net (the pool is far larger than 8): top up from anything left.
  if (deck.length < ROUNDS) deck.push(...take([1, 2, 3], ROUNDS - deck.length, used));
  return deck;
}

/** The answer plus 3 wrong ones: one or two from the same visual family (plausible), the rest from anywhere. */
function pickChoices(answer: Flag, round: number): Flag[] {
  const others = FLAGS.filter((fl) => fl !== answer && !avoided(fl, answer));
  const same = shuffle(others.filter((fl) => fl.group === answer.group));
  const wrong = same.slice(0, round < 3 ? 1 : 2);
  const rest = shuffle(others.filter((fl) => !wrong.includes(fl)));
  while (wrong.length < 3 && rest.length) {
    const c = rest.shift()!;
    if (!wrong.some((w) => avoided(w, c))) wrong.push(c);
  }
  return shuffle([answer, ...wrong]);
}

type Phase = 'intro' | 'question' | 'feedback' | 'over' | 'dead';

export default function mount(host: MiniGameHost): MiniGame {
  const lang = host.lang === 'en' ? 'en' : 'fr';
  const t = TEXT[lang];
  const locale = lang === 'fr' ? 'fr-FR' : 'en-US';
  const fmtInt = new Intl.NumberFormat(locale);
  const fmtSec = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  // ---------- DOM ----------
  const el = document.createElement('div');
  el.className = 'mg-guess-the-flag' + (host.reduced ? ' gtf-reduced' : '');
  el.tabIndex = -1;
  el.setAttribute('lang', lang);
  el.style.setProperty('--gtf-accent', host.accent || '#7aa7ff');

  const choiceButtons = [0, 1, 2, 3]
    .map(
      (i) => `<button type="button" class="gtf-choice" data-i="${i}" style="--i:${i}" aria-keyshortcuts="${i + 1}">
        <span class="gtf-key" aria-hidden="true">${i + 1}</span><span class="gtf-name"></span>
        ${icon('check', 'gtf-mark gtf-mark-ok')}${icon('cross', 'gtf-mark gtf-mark-ko')}</button>`,
    )
    .join('');

  el.innerHTML = `
    <div class="gtf-glow" aria-hidden="true"></div>
    <section class="gtf-intro">
      <div class="gtf-card">
        <div class="gtf-card-head">
          <div class="gtf-fan" aria-hidden="true"></div>
          <p class="gtf-kicker">${t.kicker}</p>
          <h2 class="gtf-title">${t.title}</h2>
          <p class="gtf-lead">${t.lead}</p>
        </div>
        <div class="gtf-card-body">
          <ul class="gtf-rules">
            <li>${icon('timer')}<span>${t.rule1}</span></li>
            <li class="gtf-kb">${icon('keys')}<span>${t.rule2Kb}</span></li>
            <li class="gtf-touch">${icon('tap')}<span>${t.rule2Touch}</span></li>
            <li>${icon('trophy')}<span>${t.rule3}</span></li>
          </ul>
          <p class="gtf-bonus">${t.bonus}</p>
          <button type="button" class="gtf-start">${icon('play')}<span>${t.start}</span></button>
        </div>
      </div>
    </section>
    <section class="gtf-play" hidden>
      <header class="gtf-hud">
        <p class="gtf-round"><span class="gtf-round-word">${t.flagWord}</span> <b class="gtf-round-n">1</b><span class="gtf-round-of">${nb}/${nb}${ROUNDS}</span></p>
        <ol class="gtf-pips" aria-hidden="true">${'<li></li>'.repeat(ROUNDS)}</ol>
        <p class="gtf-score"><b class="gtf-score-n">0</b> ${t.pts}<span class="gtf-gain" aria-hidden="true"></span></p>
      </header>
      <div class="gtf-timer" aria-hidden="true">
        <div class="gtf-track"><div class="gtf-fill"></div></div>
        <span class="gtf-secs"></span>
      </div>
      <div class="gtf-main">
        <div class="gtf-stage">
          <div class="gtf-frame"><div class="gtf-flag"></div></div>
          <p class="gtf-caption" aria-hidden="true"></p>
        </div>
        <div class="gtf-side">
          <p class="gtf-ask" aria-hidden="true">${t.question}</p>
          <div class="gtf-choices" role="group" aria-label="${t.choices}">${choiceButtons}</div>
        </div>
      </div>
    </section>
    <section class="gtf-end" hidden>
      <div class="gtf-card gtf-end-card">
        <p class="gtf-kicker">${t.over}</p>
        <p class="gtf-end-big"><b class="gtf-end-n">0</b><span>${nb}/${nb}${ROUNDS}</span></p>
        <p class="gtf-end-unit">${t.unit}</p>
        <ol class="gtf-pips gtf-end-pips" aria-hidden="true">${'<li></li>'.repeat(ROUNDS)}</ol>
        <p class="gtf-end-score"><b class="gtf-end-s">0</b> ${t.points}</p>
      </div>
    </section>
    <p class="gtf-sr" role="status" aria-live="polite"></p>`;

  const $ = <T extends Element = HTMLElement>(s: string) => el.querySelector(s) as T;
  const intro = $('.gtf-intro');
  const play = $('.gtf-play');
  const end = $('.gtf-end');
  const startBtn = $<HTMLButtonElement>('.gtf-start');
  const fan = $('.gtf-fan');
  const roundN = $('.gtf-round-n');
  const pips = [...play.querySelectorAll<HTMLElement>('.gtf-pips li')];
  const scoreN = $('.gtf-score-n');
  const gain = $('.gtf-gain');
  const timerBox = $('.gtf-timer');
  const fill = $('.gtf-fill');
  const secs = $('.gtf-secs');
  const stage = $('.gtf-stage');
  const flagBox = $('.gtf-flag');
  const caption = $('.gtf-caption');
  const choicesBox = $('.gtf-choices');
  const buttons = [...el.querySelectorAll<HTMLButtonElement>('.gtf-choice')];
  const names = buttons.map((b) => b.querySelector('.gtf-name') as HTMLElement);
  const sr = $('.gtf-sr');

  host.root.appendChild(el);

  // ---------- state ----------
  let phase: Phase = 'intro';
  let round = 0;
  let right = 0;
  let score = 0;
  let deck: Flag[] = [];
  let choices: Flag[] = [];
  let answer: Flag | null = null;
  let raf = 0;
  let lastFrame = 0;
  let elapsed = 0;
  let shownTenths = -1;
  let roundShownAt = 0;
  const timers = new Set<number>();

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

  // Decorative fan of three well-known flags on the intro card; they are kept out of this run's deck.
  const fanFlags = shuffle(FLAGS.filter((fl) => fl.tier === 1)).slice(0, 3);
  fan.innerHTML = fanFlags
    .map((fl, i) => `<div class="gtf-mini" style="--r:${fl.ratio};--k:${i - 1}">${flagSvg(fl, null)}</div>`)
    .join('');

  // ---------- clock ----------
  const drawClock = (left: number) => {
    fill.style.width = `${(left / ROUND_MS) * 100}%`;
    timerBox.classList.toggle('gtf-low', left < LOW_MS);
    const tenths = Math.ceil(left / 100);
    if (tenths !== shownTenths) {
      shownTenths = tenths;
      secs.textContent = t.secs(fmtSec.format(tenths / 10));
    }
  };
  const frame = (now: number) => {
    raf = 0;
    if (phase !== 'question') return;
    // Clamp each step: a hidden tab (no frames) pauses the clock instead of burning the round.
    if (lastFrame) elapsed += Math.min(now - lastFrame, 250);
    lastFrame = now;
    const left = Math.max(0, ROUND_MS - elapsed);
    drawClock(left);
    if (left <= 0) timeUp();
    else raf = requestAnimationFrame(frame);
  };

  // ---------- flow ----------
  function start() {
    if (phase !== 'intro') return;
    unlock();
    sfx.open();
    deck = drawDeck(new Set(fanFlags.map((fl) => fl.id)));
    round = 0;
    right = 0;
    score = 0;
    const hadFocus = mayTakeFocus();
    intro.hidden = true;
    play.hidden = false;
    nextRound(hadFocus);
  }

  function nextRound(takeFocus = mayTakeFocus()) {
    phase = 'question';
    answer = deck[round];
    choices = pickChoices(answer, round);

    flagBox.style.setProperty('--r', String(answer.ratio));
    flagBox.innerHTML = flagSvg(answer, t.flagLabel);
    replay(flagBox, 'gtf-in');
    buttons.forEach((b, i) => {
      names[i].textContent = choices[i].name[lang];
      b.classList.remove('gtf-right', 'gtf-wrong', 'gtf-dim', 'gtf-picked');
      b.removeAttribute('aria-disabled');
    });
    replay(choicesBox, 'gtf-in');
    stage.removeAttribute('data-state');
    // The question sits under the flag on portrait screens (beside the answers in landscape).
    caption.innerHTML = `<span class="gtf-q">${t.question}</span>`;
    roundN.textContent = String(round + 1);
    pips.forEach((p, i) => p.classList.toggle('gtf-cur', i === round));
    gain.classList.remove('gtf-show');
    say(t.roundSr(round + 1));

    if (takeFocus) buttons[0].focus({ preventScroll: true });

    elapsed = 0;
    lastFrame = 0;
    shownTenths = -1;
    roundShownAt = performance.now();
    drawClock(ROUND_MS);
    stopClock();
    raf = requestAnimationFrame(frame);
  }

  function choose(i: number) {
    if (phase !== 'question' || !answer) return;
    stopClock();
    const ok = choices[i] === answer;
    const left = Math.max(0, ROUND_MS - elapsed);
    let won = 0;
    if (ok) {
      won = 100 + Math.floor(left / 100);
      score += won;
      right++;
      sfx.ok();
    } else sfx.back();
    reveal(ok ? 'right' : 'wrong', i, won);
  }

  function timeUp() {
    if (phase !== 'question') return;
    stopClock();
    drawClock(0);
    sfx.back();
    reveal('timeout', -1, 0);
  }

  function reveal(kind: 'right' | 'wrong' | 'timeout', picked: number, won: number) {
    if (!answer) return;
    phase = 'feedback';
    buttons.forEach((b, i) => {
      const isAnswer = choices[i] === answer;
      b.setAttribute('aria-disabled', 'true');
      b.classList.toggle('gtf-right', isAnswer);
      b.classList.toggle('gtf-wrong', i === picked && !isAnswer);
      b.classList.toggle('gtf-picked', i === picked);
      b.classList.toggle('gtf-dim', !isAnswer && i !== picked);
    });
    const ok = kind === 'right';
    pips[round].classList.remove('gtf-cur');
    pips[round].classList.add(ok ? 'gtf-ok' : 'gtf-ko');
    stage.dataset.state = ok ? 'right' : 'wrong';
    const name = answer.name[lang];
    const msg = ok ? t.right(fmtInt.format(won)) : kind === 'wrong' ? t.wrong(name) : t.timeout(name);
    caption.innerHTML = icon(ok ? 'check' : 'cross');
    caption.append(msg);
    say(msg);
    if (ok) {
      scoreN.textContent = fmtInt.format(score);
      gain.textContent = `+${fmtInt.format(won)}`;
      gain.classList.remove('gtf-show');
      void gain.offsetWidth;
      gain.classList.add('gtf-show');
    }
    later(() => {
      round++;
      if (round >= ROUNDS) finish();
      else nextRound();
    }, ok ? SHOW_RIGHT_MS : SHOW_WRONG_MS);
  }

  function finish() {
    if (phase === 'over' || phase === 'dead') return;
    phase = 'over';
    stopClock();
    const scoreText = fmtInt.format(score);
    $('.gtf-end-n').textContent = String(right);
    $('.gtf-end-s').textContent = scoreText;
    const endPips = [...end.querySelectorAll<HTMLElement>('.gtf-pips li')];
    pips.forEach((p, i) => (endPips[i].className = p.className));
    // Keep focus inside the overlay before the play view (and its focused button) disappears,
    // and before the host takes over in onEnd.
    if (focusInside()) el.focus({ preventScroll: true });
    play.hidden = true;
    end.hidden = false;
    say(t.summary(right, scoreText));
    host.onEnd({ won: right >= WIN_AT, score, label: t.label(right) });
  }

  // ---------- input ----------
  /** Spatial move between the answer buttons (works for the column and the 2 × 2 grid). */
  function move(key: string) {
    const cur = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (cur < 0) {
      buttons[0].focus({ preventScroll: true });
      sfx.move();
      return;
    }
    const a = buttons[cur].getBoundingClientRect();
    const ax = a.left + a.width / 2;
    const ay = a.top + a.height / 2;
    const horizontal = key === 'ArrowLeft' || key === 'ArrowRight';
    const sign = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1;
    let best = -1;
    let bestD = Infinity;
    buttons.forEach((b, i) => {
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
    // In a single column, left / right still walk the list.
    if (best < 0 && horizontal) {
      const j = cur + sign;
      if (j >= 0 && j < buttons.length) best = j;
    }
    if (best >= 0) {
      buttons[best].focus({ preventScroll: true });
      sfx.move();
    }
  }

  const digit = (e: KeyboardEvent) => {
    // e.code too, so the top row works on AZERTY keyboards (where « 1 » needs Shift).
    const m = /^(?:Digit|Numpad)([1-4])$/.exec(e.code) || /^([1-4])$/.exec(e.key);
    return m ? Number(m[1]) - 1 : -1;
  };

  const onKey = (e: KeyboardEvent) => {
    if (phase === 'dead' || phase === 'over') return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key;
    const consume = () => { e.preventDefault(); e.stopPropagation(); };
    // A held Enter / digit must not start the game and answer the first flag in the same press.
    if (e.repeat && (key === 'Enter' || key === ' ' || digit(e) >= 0)) { consume(); return; }
    if (phase === 'intro') {
      if (key === 'Enter' || key === ' ') { consume(); start(); }
      else if (key.startsWith('Arrow')) { consume(); startBtn.focus({ preventScroll: true }); }
      return;
    }
    const d = digit(e);
    if (d >= 0) {
      consume();
      if (phase === 'question') {
        buttons[d].focus({ preventScroll: true });
        choose(d);
      }
      return;
    }
    if (key.startsWith('Arrow')) { consume(); move(key); return; }
    if (key === 'Enter' || key === ' ') {
      consume(); // also stops the native click and the gamepad layer's click: one answer per press
      const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
      if (i >= 0) choose(i);
    }
  };

  const onClick = (e: MouseEvent) => {
    const b = (e.target as Element | null)?.closest('button');
    if (!b || !el.contains(b)) return;
    if (b === startBtn) start();
    else if (b.classList.contains('gtf-choice')) {
      // The second tap of a double tap on « Commencer » (or on an answer) must not answer the new flag.
      if (e.detail > 0 && performance.now() - roundShownAt < 250) return;
      choose(Number(b.dataset.i));
    }
  };

  el.addEventListener('keydown', onKey);
  el.addEventListener('click', onClick);

  // ---------- first focus ----------
  // « Commencer » takes focus now; if the overlay is still being shown (not focusable yet), retry for
  // about half a second, but only while nothing else has taken focus in the meantime.
  let focusRaf = 0;
  let focusTries = 30;
  const focusStart = () => {
    focusRaf = 0;
    if (phase !== 'intro' || focusInside()) return;
    // Something live (not the page behind the inert overlay) took focus meanwhile: leave it there.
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
      el.classList.add('gtf-dead');
    },
  };
}
