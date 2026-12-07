// Media tab: the world carousel at the top (one animated wallpaper per world, each arriving with its own transition,
// a portal when you click, moving on by itself), the lock screen that shows one world full screen until you change it,
// « Utiliser ce fond » (the Mac download dialog, or Windows XP with this world as its wallpaper), then the trailers
// (full screen with sound, ending on « Ouvrir le jeu »), the game videos in the player, and the soundtracks.
import { sfx, unlock } from './sound';
import { $, $$, overlayOpen, reduced, withModifier } from './ui';
import { playCinematic, type Cine } from './cinematic';
import { bootInto } from '../systems/registry';
import { initSystemPage } from './system';
import { Worlds, type Fx } from './media/worlds';
import type { WorldFx } from '../data/media';

interface WorldData {
  id: string; fx: WorldFx; video: string; videoSmall: string; poster: string; title: string; desc: string; note: string; date: string;
  credits: { note: string; items: { title: string; author: string; url: string }[] } | null;
  download: { url: string; file: string; mb: number; movMb: number } | null;
}
interface StageData {
  start: number; live: string; lock: string; watchFull: string; downloadFor: string; autoPause: string; autoPlay: string;
  mb: string; get: string; copied: string; worlds: WorldData[];
}
/** What the dialogs need from the carousel: hold it still while they are open, know which world is shown, take one back. */
interface Stage {
  hold: (reason: string, on: boolean) => void; current: () => number; vid: (k: number) => HTMLVideoElement | undefined;
  show: (k: number) => void; el: HTMLElement;
}

const phone = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
const tpl = (s: string, title: string) => s.replace('{t}', title);
/** A dialog's close, seen through its `open` attribute: Chromium can deliver the close event late after Escape. */
function onClosed(dlg: HTMLDialogElement, run: () => void) {
  let shown = false;
  new MutationObserver(() => {
    if (dlg.open) { shown = true; return; }
    if (shown) { shown = false; run(); }
  }).observe(dlg, { attributes: true, attributeFilter: ['open'] });
}

export function initMediaPage() {
  initSystemPage();
  const raw = $('#mw-data');
  const D = raw ? (JSON.parse(raw.textContent || '{}') as StageData) : null;
  const stage = D ? initWorlds(D) : null;
  if (D && stage) { initLock(D, stage); initUse(D, stage, initDownload(D, stage)); }
  initPlayer(stage);
  initTrailers(stage);
  initTracks();
  initPaint();
}

/* ---------- the visitor's drawing from XP's Paint: one more wallpaper, first in the list ---------- */
function initPaint() {
  let img = '';
  try { img = localStorage.getItem('mmc-xp-paint') || ''; } catch {}
  const tpl = $<HTMLTemplateElement>('[data-paint-tpl]');
  const list = $('.md-walls');
  if (!img || !tpl || !list) return;
  const card = (tpl.content.firstElementChild as HTMLElement).cloneNode(true) as HTMLElement;
  ($('img', card) as HTMLImageElement).src = img;
  ($('[data-paint-save]', card) as HTMLAnchorElement).href = img;
  $('[data-paint-xp]', card)?.addEventListener('click', () => {
    try { localStorage.setItem('mmc-xp-wall', 'paint'); } catch {}
    sfx.ok();
    bootInto('xp');
  });
  list.prepend(card);
}

/* ---------- the worlds ---------- */

// The glyphs a title flickers through while it changes: the code of the Matrix wallpaper.
const POOL = 'ｦｱｳｴｵｶｷｹｺｻｼｽｾﾀﾂﾃﾅﾆﾇﾈﾊﾋﾎﾏﾐﾑﾒﾓﾔﾕﾗﾘﾜ0123456789Z:.=*+-<>';
/** How long a world stays before the next one comes, when the slideshow runs. */
const AUTO_MS = 12000;

function initWorlds(D: StageData): Stage | null {
  const stage = $('[data-mw]');
  const media = $('[data-mw-media]');
  if (!stage || !media) return null;
  const W = D.worlds;
  const n = W.length;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  const worlds = new Worlds(media, W, { start: D.start, still: !!conn?.saveData });
  const cards = $$<HTMLButtonElement>('[data-mw-go]', stage);
  const body = $('[data-mw-body]', stage);
  const titleEl = $('[data-mw-title]', stage);
  const live = $('[data-mw-live]', stage);

  /* --- text --- */
  let scrambleId = 0;
  const scramble = (el: HTMLElement, text: string, ms = 650) => {
    const id = ++scrambleId;
    if (reduced()) { el.textContent = text; return; }
    const t0 = performance.now();
    const tick = (t: number) => {
      if (id !== scrambleId) return;
      const k = Math.min(1, (t - t0) / ms);
      const settled = Math.floor(k * k * text.length);
      let s = '';
      for (let i = 0; i < text.length; i++) s += i < settled || text[i] === ' ' ? text[i] : POOL[(Math.random() * POOL.length) | 0];
      el.textContent = s;
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  let fillTimer = 0;
  const fill = (j: number, announce: boolean) => {
    const w = W[j];
    const write = () => {
      $('[data-mw-desc]', stage)!.textContent = w.desc;
      $('[data-mw-note]', stage)!.textContent = w.note;
      body?.classList.remove('out');
    };
    $('[data-mw-title-sr]', stage)!.textContent = w.title;
    const date = $('[data-mw-date]', stage);
    if (date) date.textContent = w.date;
    cards.forEach((c, k) => c.setAttribute('aria-current', String(k === j)));
    $('[data-mw-lock-open]', stage)?.setAttribute('aria-label', tpl(D.watchFull, w.title));
    // « Sur mon Mac » only for the worlds that are handed out (Nokron is made of other people's films).
    const mac = $<HTMLElement>('[data-mw-use-mac]', stage);
    const macSub = $<HTMLElement>('[data-mw-use-mac-sub]', stage);
    if (mac) { if (w.download) mac.removeAttribute('aria-disabled'); else mac.setAttribute('aria-disabled', 'true'); }
    if (macSub) macSub.textContent = (w.download ? macSub.dataset.yes : macSub.dataset.no) || '';
    // While the slideshow turns by itself, screen readers are not interrupted at every world.
    if (live && announce) live.textContent = D.live.replace('{i}', String(j + 1)).replace('{n}', String(n)).replace('{t}', w.title);
    clearTimeout(fillTimer);
    if (reduced()) { if (titleEl) titleEl.textContent = w.title; write(); return; }
    body?.classList.add('out');
    if (titleEl) scramble(titleEl, w.title);
    fillTimer = window.setTimeout(write, 380);
  };

  /* --- the slideshow: the next world every AUTO_MS, held while someone reads or points at the controls --- */
  const autoBtn = $<HTMLButtonElement>('[data-mw-auto]', stage);
  let autoOn = !reduced();
  let visible = true;
  const modal = new Set<string>();   // a dialog is open: videos stop too
  const soft = new Set<string>();    // hover or keyboard focus on the controls: only the slideshow waits
  let left = AUTO_MS, t0 = 0, timer = 0;
  const canRun = () => autoOn && visible && !document.hidden && !modal.size && !soft.size && !worlds.busy;
  const schedule = () => {
    const ok = canRun();
    if (ok && !timer) {
      t0 = performance.now();
      timer = window.setTimeout(() => { timer = 0; left = AUTO_MS; go(cur() + 1, 'auto'); }, left);
    } else if (!ok && timer) {
      clearTimeout(timer); timer = 0;
      left = Math.max(300, left - (performance.now() - t0));
    }
    stage.classList.toggle('held', !ok);
  };
  const restart = () => {
    clearTimeout(timer); timer = 0; left = AUTO_MS;
    stage.classList.remove('auto');
    void stage.offsetWidth;
    stage.classList.toggle('auto', autoOn);
    schedule();
  };
  const paintAuto = () => {
    autoBtn?.classList.toggle('off', !autoOn);
    autoBtn?.setAttribute('aria-label', autoOn ? D.autoPause : D.autoPlay);
  };
  autoBtn?.addEventListener('click', () => { unlock(); sfx.move(); autoOn = !autoOn; paintAuto(); restart(); });
  stage.style.setProperty('--mw-auto', `${AUTO_MS}ms`);
  paintAuto();

  $$('.mw-info, .mw-nav, .mw-arrow', stage).forEach((el) => {
    el.addEventListener('pointerenter', (e) => { if ((e as PointerEvent).pointerType === 'mouse') { soft.add('hover'); schedule(); } });
    el.addEventListener('pointerleave', () => { soft.delete('hover'); schedule(); });
  });
  const focusHold = () => {
    const a = document.activeElement as HTMLElement | null;
    if (a && stage.contains(a) && a.matches(':focus-visible')) soft.add('focus'); else soft.delete('focus');
    schedule();
  };
  stage.addEventListener('focusin', focusHold);
  stage.addEventListener('focusout', () => setTimeout(focusHold));

  /* --- switching --- */
  type How = 'step' | 'click' | 'auto';
  let pending: [number, How, [number, number]] | null = null;
  /** The world the stage is on or heading to, so quick presses add up instead of getting lost. */
  const cur = () => (pending ? pending[0] : worlds.busy && worlds.target !== null ? worlds.target : worlds.i);
  // Arrows, swipes, keys, the pad and the slideshow: each world arrives with its own effect. A click: the portal, from where you clicked.
  const go = async (to: number, how: How, origin: [number, number] = [0.5, 0.5]) => {
    const j = ((to % n) + n) % n;
    const fx: Fx = reduced() ? 'fade' : how === 'click' ? 'portal' : W[j].fx;
    if (worlds.busy) { if (j !== worlds.target) pending = [j, how, origin]; return; }
    if (j === worlds.i) return;
    if (how !== 'auto') { unlock(); sfx.move(); }
    window.setTimeout(() => fill(j, how !== 'auto'), fx === 'fade' ? 120 : 420);
    schedule();
    await worlds.go(j, fx, origin);
    worlds.prefetch((j + 1) % n);
    restart();
    if (pending) { const [k, h, o] = pending; pending = null; go(k, h, o); }
  };

  const at = (x: number, y: number): [number, number] => {
    const s = stage.getBoundingClientRect();
    return [(x - s.left) / s.width, (y - s.top) / s.height];
  };
  const centerOf = (el: Element) => { const r = el.getBoundingClientRect(); return at(r.left + r.width / 2, r.top + r.height / 2); };

  cards.forEach((c) => {
    const k = Number(c.dataset.mwGo);
    c.addEventListener('click', () => go(k, 'click', centerOf(c)));
    c.addEventListener('pointerenter', () => worlds.prefetch(k));
    c.addEventListener('focus', () => worlds.prefetch(k));
  });
  $('[data-mw-prev]', stage)?.addEventListener('click', () => go(cur() - 1, 'step'));
  $('[data-mw-next]', stage)?.addEventListener('click', () => go(cur() + 1, 'step'));

  // A horizontal swipe anywhere on the stage goes either way; a tap or click on the image itself opens a portal there.
  let down: { x: number; y: number; onImage: boolean } | null = null;
  stage.addEventListener('pointerdown', (e) => {
    const t = e.target as HTMLElement;
    down = !e.isPrimary || t.closest('a, button, input, summary, label') ? null : { x: e.clientX, y: e.clientY, onImage: media.contains(t) };
  });
  stage.addEventListener('pointerup', (e) => {
    if (!down || !e.isPrimary) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) go(cur() + (dx < 0 ? 1 : -1), 'step');
    else if (down.onImage && Math.abs(dx) < 10 && Math.abs(dy) < 10) go(cur() + 1, 'click', at(e.clientX, e.clientY));
    down = null;
  });
  stage.addEventListener('pointercancel', () => { down = null; });

  // ← → switch worlds when the stage has focus, or when nothing has focus and the stage is on screen (a controller's
  // first press lands on it). Enter on the stage shows the world full screen. Taken before the page's D-pad navigation.
  addEventListener('keydown', (e) => {
    if (withModifier(e) || overlayOpen() || $('dialog[open]')) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Enter') return;
    const a = document.activeElement;
    const onStage = a === stage, onBody = !a || a === document.body;
    if (!onStage && !(onBody && visible && e.key !== 'Enter')) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'Enter') { $<HTMLButtonElement>('[data-mw-lock-open]', stage)?.click(); return; }
    if (onBody) stage.focus({ preventScroll: true });
    go(cur() + (e.key === 'ArrowRight' ? 1 : -1), 'step');
  }, true);

  /* --- the loop bar on the current world's card, when the slideshow is off --- */
  worlds.vids.forEach((v, k) => v.addEventListener('timeupdate', () => {
    if (v.duration) cards[k]?.style.setProperty('--pos', (v.currentTime / v.duration).toFixed(3));
  }));

  /* --- play only when someone can see it --- */
  const sync = () => {
    if (visible && !document.hidden && !modal.size) worlds.resume(); else worlds.pause();
    schedule();
  };
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; sync(); }, { threshold: 0.15 }).observe(stage);
  document.addEventListener('visibilitychange', sync);

  /* --- get the effects ready once the page is idle --- */
  const idle = (f: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 3000 }) : setTimeout(f, 800));
  const warm = () => idle(() => {
    if (reduced()) return;
    const order: Fx[] = [W[(D.start + 1) % n].fx, 'portal', ...W.map((w) => w.fx)];
    worlds.warm([...new Set(order)]);
    if (!matchMedia('(pointer: coarse)').matches) worlds.prefetch((D.start + 1) % n);
  });
  if (document.readyState === 'complete') warm();
  else addEventListener('load', warm, { once: true });
  restart();

  return {
    hold: (reason, on) => { if (on) modal.add(reason); else modal.delete(reason); sync(); },
    current: () => cur(),
    vid: (k) => worlds.vids[k],
    show: (k) => { if (k === worlds.i || worlds.busy) return; worlds.jump(k); fill(k, false); restart(); },
    el: stage,
  };
}

/* ---------- the lock screen: a world full screen, as a Mac shows it when locked ---------- */

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
const CLOCK_FONT = 'system-ui, -apple-system, "SF Pro Display", "Helvetica Neue", "Outfit Variable", Outfit, sans-serif';

function initLock(D: StageData, stage: Stage) {
  const dlg = $<HTMLDialogElement>('[data-mw-lock]');
  const view = $('[data-mw-lock-view]');
  const canvas = $<HTMLCanvasElement>('[data-mw-clock-canvas]');
  const plain = $('[data-mw-clock-text]');
  const name = $('[data-mw-lock-name]');
  if (!dlg || !view || !canvas) return;
  const W = D.worlds;
  const n = W.length;
  let wentFull = false, closing = false, idleTimer = 0, clockTimer = 0, introTimer = 0;
  let from: HTMLElement | null = null;
  // The lock screen runs its own stage of worlds, with the same transitions as the carousel.
  let worlds: Worlds | null = null;
  /** A world asked for while a switch was running: it comes next. */
  let pending: number | null = null;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  type Glass = import('./media/glass').GlassClock;
  let glass: Glass | null = null;
  let glassMod: Promise<typeof import('./media/glass')> | null = null;
  const loadGlass = () => (glassMod ??= import('./media/glass'));
  const at = () => (pending !== null ? pending : worlds ? (worlds.busy && worlds.target !== null ? worlds.target : worlds.i) : 0);

  // The lock screen's time: hours and minutes, without AM/PM, like the Mac and the iPhone show it.
  const fmt = new Intl.DateTimeFormat(document.documentElement.lang || 'fr', { hour: 'numeric', minute: '2-digit' });
  const time = () => fmt.formatToParts(new Date()).filter((p) => p.type !== 'dayPeriod').map((p) => p.value).join('').trim();
  const tick = () => { const t = time(); if (plain) plain.textContent = t; glass?.set(t); };

  /* the morph: the view sits exactly on the world as the page showed it (the stage, or a card), then grows to the
     whole screen; the clips inside keep filling it (object-fit: cover), so nothing jumps */
  const rectOf = (el: HTMLElement | null) => {
    const r = el?.getBoundingClientRect();
    return r && r.width && r.bottom > 0 && r.top < innerHeight ? r : null;
  };
  const radiusOf = (el: HTMLElement | null) => (el && el !== stage.el ? parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0 : 0);
  const placeAt = (el: HTMLElement | null) => {
    const r = rectOf(el);
    const st = view.style;
    if (!r) { st.top = '50%'; st.left = '50%'; st.width = '0px'; st.height = '0px'; st.borderRadius = '24px'; return; }
    st.top = `${r.top}px`; st.left = `${r.left}px`; st.width = `${r.width}px`; st.height = `${r.height}px`; st.borderRadius = `${radiusOf(el)}px`;
  };
  const fillScreen = () => {
    const st = view.style;
    st.top = '0px'; st.left = '0px'; st.width = '100vw'; st.height = '100dvh'; st.borderRadius = '0px';
  };

  const label = (k: number) => {
    dlg.setAttribute('aria-label', tpl(D.lock, W[k].title));
    if (name) name.textContent = W[k].title;
  };
  /** Shows world k at once, at the time the page's clip was at, so the animation does not jump when it grows. */
  const enter = (k: number) => {
    if (!worlds) {
      worlds = new Worlds(view, W, { start: k, still: !!conn?.saveData });
      worlds.onFrame = (c) => glass?.through(c, worlds?.video);
      view.appendChild($('.mw-lock-shade', view)!);
      // Its own WebGL context: compile the effects while the first world plays.
      if (!reduced()) worlds.warm([...new Set(W.map((w) => w.fx))]);
    } else {
      worlds.jump(k);
      worlds.resume();
    }
    label(k);
    const v = worlds.video;
    const src = stage.vid(k);
    const t = src?.currentTime ?? 0;
    return new Promise<void>((done) => {
      const seek = () => { if (t && Math.abs(v.currentTime - t) > 0.1) { v.addEventListener('seeked', () => done(), { once: true }); v.currentTime = t; } else done(); };
      if (v.readyState >= 1) seek(); else v.addEventListener('loadedmetadata', seek, { once: true });
    });
  };

  /* the world stays until someone changes it (← →, a swipe), its clip looping; each one arrives with its own transition */
  const go = async (to: number) => {
    if (!worlds || closing) return;
    const j = ((to % n) + n) % n;
    // Pressed during a switch: kept for when it ends, so quick presses add up instead of getting lost.
    if (worlds.busy) { pending = j !== worlds.target ? j : null; return; }
    if (j === worlds.i) return;
    unlock(); sfx.move();
    label(j);
    await worlds.go(j, reduced() ? 'fade' : W[j].fx);
    if (pending !== null) { const k = pending; pending = null; go(k); }
  };

  const awake = () => {
    dlg.classList.remove('idle');
    clearTimeout(idleTimer);
    idleTimer = window.setTimeout(() => dlg.classList.add('idle'), 3000);
  };

  const open = async (j: number, el: HTMLElement | null) => {
    if (dlg.open) return;
    unlock(); sfx.open();
    const calm = reduced();
    from = el;
    closing = false;
    stage.hold('lock', true);
    // Ask for the whole screen now, while the click still counts as a user gesture.
    // (iPhone Safari has no full screen for a page: the lock screen then fills the window.)
    const root = document.documentElement;
    const full = typeof root.requestFullscreen === 'function' && !document.fullscreenElement
      ? root.requestFullscreen({ navigationUI: 'hide' }).then(() => { wentFull = true; }).catch(() => {})
      : Promise.resolve();
    tick();
    dlg.classList.remove('in', 'out', 'glass', 'leaving');
    dlg.classList.add('pre');
    dlg.classList.toggle('calm', calm);
    // From the stage, the world is already on screen: it fades over the page and settles, instead of growing.
    dlg.classList.toggle('from-stage', !el || el === stage.el);
    placeAt(from);
    dlg.showModal();
    const ready = enter(j);
    awake();
    // The screen settles (the window may be growing to full screen) and the clip gets its first frame.
    await Promise.race([Promise.all([full, ready]), wait(1200)]);
    await frame();
    if (!dlg.open || closing) return;
    placeAt(from);
    await frame();
    dlg.classList.remove('pre');
    dlg.classList.add('in');
    fillScreen();
    clockTimer = window.setInterval(tick, 1000);
    // The clock condenses into glass once the world has filled the screen.
    try {
      const m = await loadGlass();
      if (!dlg.open || closing || !worlds) return;
      glass ??= m.glassClock(canvas, CLOCK_FONT);
      if (glass.ok) {
        dlg.classList.add('glass');
        glass.start(worlds.video);
        glass.set(time());
        if (calm) glass.intro(0);
        else { glass.intro(-1); introTimer = window.setTimeout(() => glass?.intro(1300), 420); }
      }
    } catch (e) { console.warn(e); }
  };

  const close = async () => {
    if (!dlg.open || closing) return;
    closing = true;
    pending = null;
    sfx.back();
    clearTimeout(introTimer);
    dlg.classList.add('leaving');
    if (wentFull) { wentFull = false; if (document.fullscreenElement) await document.exitFullscreen().catch(() => {}); await wait(80); }
    // Hand the world back to the page, then shrink into where it came from.
    const k = at();
    const fromStage = !from || from.closest('[data-mw]');
    if (fromStage && k !== stage.current()) stage.show(k);
    const target = fromStage ? stage.el : ($(`.md-thumb[data-mw-lock-open="${k}"]`) ?? from);
    await frame();
    dlg.classList.remove('in');
    dlg.classList.add('out');
    placeAt(target);
    await wait(reduced() ? 260 : 760);
    dlg.close();
  };

  $$<HTMLElement>('[data-mw-lock-open]').forEach((b) => b.addEventListener('click', () => {
    const v = b.dataset.mwLockOpen;
    open(v ? Number(v) : stage.current(), v ? b : stage.el);
  }));
  // A tap closes; a horizontal swipe changes world, as on a phone's lock screen.
  let down: { x: number; y: number } | null = null, swiped = false;
  dlg.addEventListener('pointerdown', (e) => { swiped = false; down = e.isPrimary ? { x: e.clientX, y: e.clientY } : null; });
  dlg.addEventListener('pointerup', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    down = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) { swiped = true; awake(); go(at() + (dx < 0 ? 1 : -1)); }
  });
  dlg.addEventListener('click', () => { if (swiped) { swiped = false; return; } close(); });
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dlg.addEventListener('pointermove', awake);
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); awake(); go(at() + (e.key === 'ArrowRight' ? 1 : -1)); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); close(); }
  });
  addEventListener('resize', () => { if (dlg.open) glass?.resize(); });
  document.addEventListener('visibilitychange', () => {
    if (!dlg.open || !worlds) return;
    if (document.hidden) worlds.pause(); else worlds.resume();
  });
  // Esc in full screen leaves full screen first (the page never sees that key): that ends the lock screen too.
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && wentFull) { wentFull = false; close(); } });
  onClosed(dlg, () => {
    clearTimeout(idleTimer); clearTimeout(introTimer); clearInterval(clockTimer);
    pending = null;
    glass?.stop();
    worlds?.release();
    dlg.classList.remove('in', 'out', 'pre', 'glass', 'idle', 'leaving', 'from-stage');
    view.removeAttribute('style');
    closing = false;
    if (wentFull && document.fullscreenElement) { wentFull = false; document.exitFullscreen().catch(() => {}); }
    stage.hold('lock', false);
  });
  // The glass is ready before anyone asks for it.
  const idle = (f: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 1500));
  addEventListener('load', () => idle(() => { loadGlass().catch(() => {}); }), { once: true });
}

/* ---------- the Mac download: what you get and how to install it, step by step ---------- */

function initDownload(D: StageData, stage: Stage): (k: number) => void {
  const dlg = $<HTMLDialogElement>('[data-mw-dl]');
  if (!dlg) return () => {};
  const W = D.worlds;
  const vid = $<HTMLVideoElement>('[data-mw-dl-video]', dlg);
  const poster = $<HTMLImageElement>('[data-mw-dl-poster]', dlg);
  const get = $<HTMLAnchorElement>('[data-mw-dl-get]', dlg);
  const cmd = $('[data-mw-term-cmd]', dlg);
  const out = $('[data-mw-term-out]', dlg);
  const copyBtn = $<HTMLButtonElement>('[data-mw-dl-copy]', dlg);
  // A Mac: not an iPhone (« like Mac OS X »), nor an iPad asking for the desktop site.
  const isMac = /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints < 2;
  let typing = 0;
  let url = '';

  // The Terminal as the installer leaves it (its messages, word for word, are in French).
  const terminal = (w: WorldData) => {
    clearTimeout(typing);
    if (!cmd || !out) return;
    const line = `bash ~/Downloads/${w.title.replace(/ /g, '\\ ')}/install.sh`;
    const result = [
      `Copie de ${w.title} (${w.download?.movMb ?? 0} Mo)...`,
      '',
      'C’est installé. Quitte Réglages Système s’ils sont ouverts, puis ouvre Réglages Système > Fond d’écran :',
      'tes fonds sont à la fin de la rangée « Mac ». Clique sur celui que tu veux, puis verrouille l’écran',
      '(Ctrl-Cmd-Q) pour le voir s’animer.',
    ].join('\n').replace(/’/g, '\'');
    if (reduced()) { cmd.textContent = line; out.textContent = result; dlg.classList.add('typed'); return; }
    dlg.classList.remove('typed');
    cmd.textContent = ''; out.textContent = '';
    let i = 0;
    const type = () => {
      cmd.textContent = line.slice(0, ++i);
      if (i < line.length) { typing = window.setTimeout(type, 28 + Math.random() * 40); return; }
      typing = window.setTimeout(() => {
        out.textContent = result.split('\n')[0];
        typing = window.setTimeout(() => { out.textContent = result; dlg.classList.add('typed'); }, 1100);
      }, 450);
    };
    typing = window.setTimeout(type, 700);
  };

  const open = (k: number) => {
    const w = W[k];
    if (!w.download) return;
    unlock(); sfx.open();
    stage.hold('download', true);
    $$<HTMLElement>('[data-mw-tpl]', dlg).forEach((el) => (el.textContent = tpl(el.dataset.mwTpl || '', w.title)));
    const size = `${w.download.mb} ${D.mb}`;
    $('[data-mw-dl-size]', dlg)!.textContent = size;
    $('[data-mw-dl-get-label]', dlg)!.textContent = `${D.get} · ${size}`;
    url = w.download.url;
    if (get) { get.href = url; get.download = w.download.file; }
    // Who else's work is in it: the note, then the credits with their links.
    const credit = $('[data-mw-dl-credit]', dlg);
    if (credit) {
      credit.textContent = [w.note, w.credits?.note].filter(Boolean).join(' ');
      w.credits?.items.forEach((c, i) => {
        credit.append(i ? ', ' : ' ');
        const a = document.createElement('a');
        a.href = c.url; a.target = '_blank'; a.rel = 'noopener';
        a.textContent = `${c.title} · ${c.author}`;
        credit.append(a);
      });
      credit.hidden = !credit.textContent;
    }
    const notMac = $('[data-mw-dl-notmac]', dlg);
    if (notMac) notMac.hidden = isMac;
    if (poster) poster.src = w.poster;
    if (vid) {
      vid.classList.remove('on');
      const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
      if (!reduced() && !conn?.saveData) {
        vid.src = w.videoSmall;
        vid.addEventListener('playing', () => vid.classList.add('on'), { once: true });
        vid.play().catch(() => {});
      }
    }
    dlg.showModal();
    dlg.scrollTop = 0;
    $('.mw-dl-in', dlg)?.scrollTo(0, 0);
    terminal(w);
  };

  $$<HTMLElement>('[data-mw-dl-open]').forEach((b) => b.addEventListener('click', () => {
    const v = b.dataset.mwDlOpen;
    open(v ? Number(v) : stage.current());
  }));
  $('[data-mw-dl-close]', dlg)?.addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  get?.addEventListener('click', () => sfx.ok());
  copyBtn?.addEventListener('click', () => {
    navigator.clipboard?.writeText(new URL(url, location.href).href).then(() => {
      const was = copyBtn.textContent;
      copyBtn.textContent = D.copied;
      window.setTimeout(() => (copyBtn.textContent = was), 2000);
    }).catch(() => {});
  });
  onClosed(dlg, () => {
    sfx.back();
    clearTimeout(typing);
    if (vid) { vid.pause(); vid.removeAttribute('src'); vid.load(); vid.classList.remove('on'); }
    stage.hold('download', false);
  });
  return open;
}

/* ---------- « Utiliser ce fond »: on my Mac (the download dialog), on Windows XP or macOS Big Sur (its wallpaper, then a restart) ---------- */

function initUse(D: StageData, stage: Stage, openMac: (k: number) => void) {
  const btn = $<HTMLButtonElement>('[data-mw-use]', stage.el);
  const menu = $<HTMLElement>('[data-mw-use-menu]', stage.el);
  if (!btn || !menu) return;
  const items = () => $$<HTMLButtonElement>('[role=menuitem]', menu);
  const isOpen = () => !menu.hidden;
  const close = (refocus = false) => {
    if (!isOpen()) return;
    menu.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    stage.hold('use', false);
    if (refocus) btn.focus({ preventScroll: true });
  };
  const open = () => {
    unlock(); sfx.open();
    menu.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    stage.hold('use', true);
    (items().find((b) => !b.hasAttribute('aria-disabled')) ?? items()[0])?.focus({ preventScroll: true });
  };
  btn.addEventListener('click', () => (isOpen() ? close(true) : open()));
  menu.addEventListener('keydown', (e) => {
    const list = items();
    const i = list.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); e.stopPropagation();
      list[(i + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % list.length]?.focus();
    } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
    else if (e.key === 'Tab') close();
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') e.stopPropagation();
  });
  document.addEventListener('pointerdown', (e) => { if (isOpen() && !menu.contains(e.target as Node) && e.target !== btn && !btn.contains(e.target as Node)) close(); });
  $('[data-mw-use-mac]', menu)?.addEventListener('click', (e) => {
    if ((e.currentTarget as HTMLElement).hasAttribute('aria-disabled')) return;
    close(); openMac(stage.current());
  });
  $('[data-mw-use-xp]', menu)?.addEventListener('click', () => {
    // Windows XP reads it at log-on (src/systems/xp/main.ts) and paints this world on its desktop.
    try { localStorage.setItem('mmc-xp-wall', D.worlds[stage.current()].id); } catch {}
    sfx.ok(); close();
    bootInto('xp');
  });
  $('[data-mw-use-macos]', menu)?.addEventListener('click', () => {
    // The Mac reads it when its desktop is drawn (src/systems/mac/main.ts).
    try { localStorage.setItem('mmc-mac-wall', D.worlds[stage.current()].id); } catch {}
    sfx.ok(); close();
    bootInto('mac');
  });
}

/* ---------- the player (game videos) ---------- */

function initPlayer(stage: Stage | null) {
  const dlg = $<HTMLDialogElement>('[data-player]');
  const vid = $<HTMLVideoElement>('[data-player-video]');
  const title = $('[data-player-title]');
  const game = $<HTMLAnchorElement>('[data-player-game]');
  if (!dlg || !vid) return;
  $$<HTMLElement>('[data-play]').forEach((b) =>
    b.addEventListener('click', () => {
      unlock(); sfx.open();
      stage?.hold('player', true);
      vid.poster = b.dataset.poster || '';
      vid.src = b.dataset.play || '';
      if (title) title.textContent = b.dataset.title || '';
      if (game) { game.hidden = !b.dataset.game; if (b.dataset.game) { game.href = b.dataset.game; game.textContent = b.dataset.gameLabel || ''; } }
      dlg.showModal();
      vid.play().catch(() => {});
    }),
  );
  $('[data-player-close]')?.addEventListener('click', () => { sfx.back(); dlg.close(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg || (e.target as HTMLElement).classList.contains('lb-in')) dlg.close(); });
  onClosed(dlg, () => {
    vid.pause(); vid.removeAttribute('src'); vid.load();
    stage?.hold('player', false);
  });
}

/* ---------- the trailers: full screen with sound and subtitles (cinematic.ts), then the door of the game ---------- */

type TrailerData = { trailers: { name: string; href: string; tile: string; poster: string; cine: Cine }[]; ui: { skipHold: string; cineSkip: string } };

function initTrailers(stage: Stage | null) {
  const raw = $('#tr-data');
  const end = $<HTMLDialogElement>('[data-tr-end]');
  if (!raw || !end) return;
  const T = JSON.parse(raw.textContent || '{}') as TrailerData;
  const list = T.trailers;
  let cur = 0;
  const closeEnd = () => { if (end.open) end.close(); };
  const showEnd = (i: number) => {
    const x = list[i], nx = list[(i + 1) % list.length];
    ($('[data-tr-end-tile]', end) as HTMLImageElement).src = x.tile;
    $('[data-tr-end-name]', end)!.textContent = x.name;
    ($('[data-tr-end-open]', end) as HTMLAnchorElement).href = x.href;
    $('[data-tr-end-next-name]', end)!.textContent = nx.name;
    ($('[data-tr-end-bg]', end) as HTMLElement).style.backgroundImage = `url(${x.poster})`;
    end.style.setProperty('--accent', x.cine.accent || '#fff');
    end.showModal();
    ($('[data-tr-end-open]', end) as HTMLElement).focus({ preventScroll: true });
  };
  // No chaining: each film ends on its own card, the next one starts only when asked.
  const play = (i: number) => {
    closeEnd();
    cur = (i + list.length) % list.length;
    unlock();
    stage?.hold('trailer', true);
    playCinematic(list[cur].cine, T.ui, () => showEnd(cur));
  };
  $$<HTMLElement>('[data-trailer]').forEach((b) => b.addEventListener('click', () => { sfx.ok(); play(Number(b.dataset.trailer)); }));
  $('[data-tr-end-next]', end)?.addEventListener('click', () => play(cur + 1));
  $('[data-tr-end-replay]', end)?.addEventListener('click', () => play(cur));
  $('[data-tr-end-close]', end)?.addEventListener('click', () => { sfx.back(); closeEnd(); });
  onClosed(end, () => {
    stage?.hold('trailer', false);
    $(`[data-trailer="${cur}"]`)?.focus({ preventScroll: true });
  });
}

/* ---------- the soundtracks: one player for the three scores, started and paused by hand ---------- */

function initTracks() {
  const audio = $<HTMLAudioElement>('[data-track-audio]');
  const rows = $$<HTMLElement>('[data-track]');
  if (!audio || !rows.length) return;
  let on: HTMLElement | null = null;
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const paint = () => rows.forEach((r) => {
    const b = $<HTMLButtonElement>('[data-track-play]', r)!;
    const playing = r === on && !audio.paused;
    r.classList.toggle('on', r === on);
    r.classList.toggle('playing', playing);
    b.setAttribute('aria-label', (playing ? b.dataset.labelPause : b.dataset.labelPlay) || '');
    b.setAttribute('aria-pressed', String(playing));
    if (r !== on) { ($('[data-track-bar]', r) as HTMLElement).style.width = '0'; const t = $('[data-track-time]', r)!; t.textContent = t.dataset.total || ''; }
  });
  rows.forEach((r) => {
    const b = $<HTMLButtonElement>('[data-track-play]', r)!;
    b.addEventListener('click', () => {
      unlock();
      if (on === r) { if (audio.paused) audio.play().catch(() => {}); else audio.pause(); return; }
      on = r;
      audio.src = b.dataset.trackPlay || '';
      audio.play().catch(() => {});
      paint();
    });
  });
  audio.addEventListener('play', paint);
  audio.addEventListener('pause', paint);
  audio.addEventListener('ended', () => { audio.currentTime = 0; paint(); });
  audio.addEventListener('timeupdate', () => {
    if (!on || !audio.duration) return;
    ($('[data-track-bar]', on) as HTMLElement).style.width = `${(audio.currentTime / audio.duration) * 100}%`;
    $('[data-track-time]', on)!.textContent = fmt(audio.currentTime);
  });
  // A trailer or a video takes the sound: the score steps aside.
  new MutationObserver(() => { if (document.documentElement.classList.contains('cine-on') && !audio.paused) audio.pause(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('play', (e) => { if (e.target !== audio && e.target instanceof HTMLVideoElement && !e.target.muted && !audio.paused) audio.pause(); }, true);
}
