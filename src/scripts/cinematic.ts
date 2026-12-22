// « Nouvelle partie »: a short cinematic. A game with a trailer (scripts/trailer/build.py: real footage cut to its
// narration and score) plays it full screen, with subtitles in the page's language and animated cards over it.
// The others get a montage built from the project's own data — title card, key art with the tagline as subtitles,
// screenshots over the first highlights, the numbers counting up, then « Chapter 1 ».
// Subtitled, skippable by holding (as in games) or at once with Escape.
import { isMuted, sfx, unlock } from './sound';
import { modal, reduced } from './ui';

export type Cine = {
  org: string; name: string; kicker: string; tagline: string; images: string[]; portrait: boolean;
  lines: string[]; metric: { value: string; label: string } | null; facts: string[][]; role: string; period: string; first: string; accent?: string; icon?: string;
  slug?: string; lang?: string;
};
type Scene = { id: string; html: string; subs: string[]; dur: number; count?: boolean };
/** Narration made by scripts/voice/generate.mjs: one line per scene, with the start time of each character and its
 *  French subtitle (each game has its own vibe, so the spoken line can differ from the text on screen). */
type Voice = {
  credit?: string;
  segments: { scene: string; text: string; fr?: string; audio: string; duration: number; starts: number[] }[];
  trailer?: Trailer;
};
type Local = string | { en: string; fr: string };
/** A rendered trailer (one video with its mix) and what the page lays over it, on the video's own clock. */
type Trailer = {
  video: string; videoSd?: string; poster?: string; duration: number;
  /** `at`: when each word is said, for the subtitles that light word by word. */
  cues: { t0: number; t1: number; en: string; fr: string; at?: { en: number[]; fr: number[] } }[];
  /** `low`: under the closing logo of the film itself. */
  cards: { t0: number; t1: number; kind: 'lower' | 'num' | 'slam' | 'end' | 'sign'; big: Local; small?: Local; low?: boolean }[];
  credits?: { en: string; fr: string };
};

async function loadManifest(c: Cine): Promise<Voice | null> {
  if (!c.slug || !c.lang) return null;
  try {
    // The narration is in English on both sites (French pages keep French subtitles under it).
    // Asked again each time (a 304 when it has not changed): it names the video files, which change with the trailer.
    const r = await fetch(`/media/voice/en/${c.slug}.json`, { cache: 'no-cache' });
    if (!r.ok) return null;
    const v = (await r.json()) as Voice;
    // A film with no narration (Botsitter: its text is already in the picture) has a trailer and no voice line.
    return Array.isArray(v?.segments) && (v.segments.length || v.trailer) ? v : null;
  } catch {
    return null;
  }
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Splits a sentence into subtitle pieces of at most two lines (≈ 120 characters): on « : » / « ; » first,
 *  then any longer piece into balanced halves on a word boundary (never a dangling fragment). */
function subtitles(text: string, max = 120) {
  const out: string[] = [];
  const balance = (p: string): string[] => {
    if (p.length <= max) return [p];
    const n = Math.ceil(p.length / max);
    const target = p.length / n;
    const words = p.split(' ');
    const parts: string[] = [];
    let cur = '';
    for (const w of words) {
      if (cur && (cur + ' ' + w).length > target && parts.length < n - 1) { parts.push(cur); cur = w; } else cur = cur ? `${cur} ${w}` : w;
    }
    if (cur) parts.push(cur);
    return parts;
  };
  for (const piece of text.split(/\s+[:;]\s+|(?<=[.!?])\s+/)) if (piece.trim()) out.push(...balance(piece.trim()));
  return out;
}
const readTime = (s: string) => Math.min(6000, Math.max(1800, s.length * 50));

/** Counts the number at the start of a value up from zero (« 146 000+ », « 60 s », « 1 km² »); other values stay as they are. */
function countUp(el: HTMLElement, value: string, ms: number) {
  const m = value.match(/^([\d\s  .,]+)(.*)$/);
  if (!m || /\//.test(value)) return;
  const digits = m[1].replace(/[^\d]/g, '');
  const target = Number(digits);
  if (!target || target > 1e9) return;
  const sep = / | | /.test(m[1]) ? ' ' : m[1].includes(',') ? ',' : '';
  const fmt = (n: number) => (sep ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, sep) : String(n));
  const t0 = performance.now();
  const tick = (now: number) => {
    const k = Math.min(1, (now - t0) / ms);
    const e = 1 - Math.pow(1 - k, 3);
    el.textContent = fmt(Math.round(target * e)) + m[2];
    if (k < 1 && el.isConnected) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

type UI = { skipHold: string; cineSkip: string };

export async function playCinematic(c: Cine, ui: UI, onEnd: () => void) {
  if (document.querySelector('.cine')) return;
  const manifest = await loadManifest(c);
  if (document.querySelector('.cine')) return;
  const still = () => montage(c, isMuted() || !manifest?.segments.length ? null : manifest, ui, onEnd);
  if (manifest?.trailer) playTrailer(c, manifest.trailer, ui, onEnd, still);
  else still();
}

const skipButton = (ui: UI) =>
  `<button class="cine-skip" type="button" aria-label="${esc(ui.cineSkip)}"><span class="ring" aria-hidden="true"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15"/></svg></span><span>${esc(ui.skipHold)}</span></button>`;

/** Skip: hold the button / Enter / Space / A for 0.9 s (the ring fills), or Escape at once. */
function wireSkip(el: HTMLElement, skip: HTMLButtonElement, end: () => void) {
  let holdT = 0;
  const startHold = () => { if (holdT) return; skip.classList.add('hold'); holdT = window.setTimeout(end, 900); };
  const stopHold = () => { clearTimeout(holdT); holdT = 0; skip.classList.remove('hold'); };
  skip.addEventListener('pointerdown', startHold);
  skip.addEventListener('pointerup', stopHold);
  skip.addEventListener('pointerleave', stopHold);
  skip.addEventListener('click', (e) => e.preventDefault());
  el.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape' || e.key === 'Backspace') { e.preventDefault(); end(); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) startHold(); }
  });
  el.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') stopHold(); });
  // A controller's A arrives as single synthetic Enter presses: three in a row also skip.
  let presses = 0, pressT = 0;
  el.addEventListener('keydown', (e) => {
    if (e.isTrusted || e.key !== 'Enter') return;
    presses++; clearTimeout(pressT); pressT = window.setTimeout(() => (presses = 0), 900);
    if (presses >= 3) end();
  });
}

function montage(c: Cine, voice: Voice | null, ui: UI, onEnd: () => void) {
  const calm = reduced();
  const scale = calm ? 0.75 : 1;
  // A screenshot is never blown up: it floats as a sharp screen at most at its own size, over a blurred, dimmed copy of
  // itself (the blur hides any pixel and sets the colour of the scene). Screens alternate sides and tilt.
  const img = (src: string, k: number) =>
    `<div class="sc sc-shot ${k % 2 ? 'right' : 'left'}${c.portrait ? ' portrait' : ''}"><div class="sc-blur" style="background-image:url('${src}')"></div>` +
    `<figure class="sc-screen"><img src="${src}" alt="" decoding="async"><i class="sc-glare"></i></figure></div>`;
  const scenes: Scene[] = [
    { id: 'title', html: `<div class="sc sc-title"><i class="sc-rays"></i>${c.icon ? `<img class="sc-icon" src="${c.icon}" alt="">` : ''}<small>${esc(c.org)}</small><h2>${esc(c.name)}</h2><p>${esc(c.kicker)}</p></div>`, subs: [], dur: 3000 },
  ];
  const tag = subtitles(c.tagline);
  // No screenshot: the words themselves are the scene (large, on the game's light), never the icon posing as a screen.
  const say = (text: string) => `<div class="sc sc-say"><i class="sc-rays"></i><p>${esc(text)}</p></div>`;
  const shot = c.images.length > 0;
  scenes.push(shot
    ? { id: 'tagline', html: img(c.images[0], 0), subs: tag, dur: tag.reduce((s, x) => s + readTime(x), 0) }
    : { id: 'tagline', html: say(c.tagline), subs: [], dur: tag.reduce((s, x) => s + readTime(x), 0) });
  c.lines.forEach((line, i) => scenes.push(shot
    ? { id: `line${i}`, html: img(c.images[(i + 1) % c.images.length], i + 1), subs: [line], dur: readTime(line) + 400 }
    : { id: `line${i}`, html: say(line), subs: [], dur: readTime(line) + 400 }));
  if (c.metric || c.facts.length) {
    scenes.push({
      id: 'numbers',
      html: `<div class="sc sc-num">${c.metric ? `<b data-count>${esc(c.metric.value)}</b><span>${esc(c.metric.label)}</span>` : ''}<div class="sc-facts">${c.facts
        .map(([k, v]) => `<div><small>${esc(k)}</small><b>${esc(v)}</b></div>`)
        .join('')}</div></div>`,
      subs: [],
      dur: 3800,
      count: true,
    });
  }
  scenes.push({ id: 'end', html: `<div class="sc sc-end"><i class="sc-rays"></i><p>${esc(c.role)} · ${esc(c.period)}</p><h2>${esc(c.name)}</h2><small>${esc(c.first)}</small></div>`, subs: [], dur: 3000 });

  const el = document.createElement('div');
  el.className = 'cine';
  if (c.accent) el.style.setProperty('--accent', c.accent);
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', c.name);
  el.innerHTML = `<div class="cine-stage"></div><div class="cine-bars" aria-hidden="true"><i></i><i></i></div>
    <p class="cine-sub" aria-live="polite"></p>
    ${voice ? `<p class="cine-credit">${c.lang === 'en' ? 'Voice' : 'Voix'} · ${esc(voice.credit || 'elevenlabs.io')}</p>` : ''}
    ${skipButton(ui)}`;
  document.body.appendChild(el);
  document.documentElement.classList.add('cine-on');
  const release = modal(el);
  const stage = el.querySelector('.cine-stage') as HTMLElement;
  const sub = el.querySelector('.cine-sub') as HTMLElement;
  const skip = el.querySelector('.cine-skip') as HTMLButtonElement;
  unlock(); sfx.open();
  requestAnimationFrame(() => el.classList.add('on'));
  setTimeout(() => skip.focus({ preventScroll: true }), 50);

  // Preload every image so the montage never pops in.
  c.images.forEach((src) => { const i = new Image(); i.src = src; });
  const clips = new Map<string, { el: HTMLAudioElement; seg: Voice['segments'][number] }>();
  if (voice) {
    for (const seg of voice.segments) {
      const el = new Audio(`/media/voice/en/${c.slug}/${seg.audio}`);
      el.preload = 'auto';
      clips.set(seg.scene, { el, seg });
    }
  }

  let timers: number[] = [];
  let over = false;
  const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));
  const end = () => {
    if (over) return;
    over = true;
    timers.forEach(clearTimeout); timers = [];
    clips.forEach(({ el: a }) => { a.pause(); a.removeAttribute('src'); a.load(); });
    el.classList.remove('on'); el.classList.add('out');
    sfx.ok();
    setTimeout(() => { el.remove(); document.documentElement.classList.remove('cine-on'); release(false); onEnd(); }, calm ? 0 : 520);
  };

  const play = (k: number) => {
    if (over) return;
    const s = scenes[k];
    if (!s) { end(); return; }
    const node = document.createElement('div');
    node.className = 'cine-scene';
    node.innerHTML = s.html;
    stage.appendChild(node);
    requestAnimationFrame(() => node.classList.add('in'));
    const prevs = [...stage.children].filter((x) => x !== node);
    prevs.forEach((x) => { x.classList.remove('in'); x.classList.add('gone'); setTimeout(() => x.remove(), 900); });
    if (s.count) { const b = node.querySelector('[data-count]') as HTMLElement | null; if (b && c.metric) countUp(b, c.metric.value, 1400); }
    sub.textContent = '';
    sub.classList.remove('on');
    const clip = clips.get(s.id);
    if (clip) {
      // Narrated: the line plays now, each subtitle piece appears when the voice reaches its first character,
      // and the scene lasts as long as the line (plus a breath).
      const lead = 250;
      later(() => { clip.el.currentTime = 0; clip.el.play().catch(() => {}); }, lead);
      // Every spoken line is subtitled, except the bare title over the title card.
      // English page: the voice's own words, each piece shown when the voice reaches it.
      // French page: the line's French subtitle (else the scene's), spread over the English line by length.
      const native = c.lang === 'en';
      const bare = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
      const titleOnly = s.id === 'title' && bare(clip.seg.text) === bare(c.name);
      const pieces = titleOnly ? [] : native ? subtitles(clip.seg.text) : clip.seg.fr ? subtitles(clip.seg.fr) : s.subs;
      if (pieces.length) {
        const span = clip.seg.duration * 1000;
        const totalLen = pieces.reduce((n, x) => n + x.length, 0) || 1;
        let from = 0, acc = 0;
        pieces.forEach((piece, i) => {
          let start: number;
          if (native) {
            const at = clip.seg.text.indexOf(piece, from);
            from = at >= 0 ? at + piece.length : from;
            start = (clip.seg.starts[Math.max(0, at)] ?? 0) * 1000;
          } else {
            start = (acc / totalLen) * span;
            acc += piece.length;
          }
          later(() => { sub.innerHTML = `<span>${esc(piece)}</span>`; sub.classList.add('on'); }, lead + start);
          if (i === pieces.length - 1) later(() => sub.classList.remove('on'), lead + span + 200);
        });
      }
      later(() => play(k + 1), Math.max(lead + clip.seg.duration * 1000 + 650, s.count ? 2600 : 1600));
      return;
    }
    // Silent: each subtitle piece for its reading time.
    let t = 300;
    s.subs.forEach((line) => {
      later(() => { sub.innerHTML = `<span>${esc(line)}</span>`; sub.classList.add('on'); }, t * scale);
      t += readTime(line);
      later(() => sub.classList.remove('on'), (t - 250) * scale);
    });
    later(() => play(k + 1), Math.max(s.dur, t) * scale);
  };
  play(0);
  wireSkip(el, skip, end);
}

/** The trailer: one video (its own picture and mix), with the subtitles of the page's language and the cards laid over
 *  it on the video's clock. With the site's sound off it plays muted, subtitles on. If it cannot play, the montage. */
function playTrailer(c: Cine, tr: Trailer, ui: UI, onEnd: () => void, fallback: () => void) {
  const lang = c.lang === 'fr' ? 'fr' : 'en';
  const L = (v?: Local) => (!v ? '' : typeof v === 'string' ? v : v[lang] ?? v.en);
  const net = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  // The lighter file on phones and slow or data-saving connections.
  const light = matchMedia('(max-width: 900px)').matches || !!net?.saveData || /(^|-)[23]g$/.test(net?.effectiveType ?? '');
  const el = document.createElement('div');
  el.className = 'cine cine-film';
  if (c.accent) el.style.setProperty('--accent', c.accent);
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', c.name);
  el.innerHTML = `<video class="cine-video" playsinline preload="auto"${tr.poster ? ` poster="${tr.poster}"` : ''}></video>
    <div class="cine-cards" aria-hidden="true"></div>
    <p class="cine-sub" aria-live="polite"></p>
    ${tr.credits ? `<p class="cine-credit">${esc(L(tr.credits))}</p>` : ''}
    ${skipButton(ui)}`;
  const video = el.querySelector('video') as HTMLVideoElement;
  const cardsEl = el.querySelector('.cine-cards') as HTMLElement;
  const sub = el.querySelector('.cine-sub') as HTMLElement;
  const skip = el.querySelector('.cine-skip') as HTMLButtonElement;
  video.src = light && tr.videoSd ? tr.videoSd : tr.video;
  video.muted = isMuted();
  document.body.appendChild(el);
  document.documentElement.classList.add('cine-on');
  const release = modal(el);
  unlock();
  requestAnimationFrame(() => el.classList.add('on'));
  setTimeout(() => skip.focus({ preventScroll: true }), 50);

  let over = false, started = false, raf = 0, cue = -1, word = -1;
  let at: number[] | undefined;
  const shown = new Map<number, HTMLElement>();
  const finish = (then: () => void) => {
    if (over) return;
    over = true;
    cancelAnimationFrame(raf);
    video.pause();
    el.classList.remove('on'); el.classList.add('out');
    setTimeout(() => {
      video.removeAttribute('src'); video.load();
      el.remove(); document.documentElement.classList.remove('cine-on'); release(false);
      then();
    }, reduced() ? 0 : 520);
  };
  const end = () => { if (!over) sfx.ok(); finish(onEnd); };

  const card = (k: Trailer['cards'][number]) => {
    const n = document.createElement('div');
    n.className = `cc cc-${k.kind}${k.low ? ' cc-low' : ''}`;
    const big = `<b><span>${esc(L(k.big))}</span></b>`;
    const small = k.small ? `<small>${esc(L(k.small))}</small>` : '';
    n.innerHTML = k.kind === 'lower' ? `<i class="cc-bar"></i>${big}${small}` : `${big}${small}`;
    return n;
  };
  const tick = () => {
    const t = video.currentTime;
    // A slam card says the line itself: no subtitle under it.
    const slam = tr.cards.some((k) => k.kind === 'slam' && t >= k.t0 && t < k.t1);
    // A cue without text in this language is already written in the picture.
    const i = slam ? -1 : tr.cues.findIndex((q) => t >= q.t0 && t < q.t1 && q[lang]);
    if (i !== cue) {
      cue = i;
      at = i >= 0 ? tr.cues[i].at?.[lang] : undefined;
      word = -1;
      if (i >= 0) {
        const text = tr.cues[i][lang];
        sub.innerHTML = `<span>${at ? text.split(' ').map((w) => `<i>${esc(w)}</i>`).join(' ') : esc(text)}</span>`;
        sub.classList.add('on');
      } else sub.classList.remove('on');
    }
    // Word by word with the voice: the words said are bright, the one being said is underlined.
    if (at) {
      let k = -1;
      while (k + 1 < at.length && t >= at[k + 1] - 0.04) k++;
      if (k !== word) {
        word = k;
        sub.querySelectorAll('i').forEach((w, j) => { w.classList.toggle('said', j <= k); w.classList.toggle('now', j === k); });
      }
    }
    tr.cards.forEach((k, j) => {
      const on = t >= k.t0 && t < k.t1;
      const n = shown.get(j);
      if (on && !n) {
        // A new card of the same kind cuts the previous one (two numbers never cross-fade).
        shown.forEach((o, x) => { if (x !== j && tr.cards[x].kind === k.kind) { o.remove(); shown.delete(x); } });
        const m = card(k);
        cardsEl.appendChild(m);
        shown.set(j, m);
        requestAnimationFrame(() => m.classList.add('in'));
      } else if (!on && n && !n.classList.contains('out')) {
        n.classList.add('out');
        setTimeout(() => { n.remove(); if (shown.get(j) === n) shown.delete(j); }, 450);
      }
    });
    if (!over) raf = requestAnimationFrame(tick);
  };
  video.addEventListener('playing', () => { started = true; }, { once: true });
  video.addEventListener('ended', end);
  video.addEventListener('error', () => (started ? end() : finish(fallback)));
  // Started by a click, so it may play with sound; if the browser still refuses, muted rather than nothing.
  video.play().then(() => { raf = requestAnimationFrame(tick); }).catch(() => {
    video.muted = true;
    video.play().then(() => { raf = requestAnimationFrame(tick); }).catch(() => finish(fallback));
  });
  wireSkip(el, skip, end);
}
