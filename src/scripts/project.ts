// A project is a game: studio splash when launched from the console, title screen (the trailer plays muted in the
// key art after a moment, the menu), chapter tracking with a HUD and a silent save for « Continuer », a pause menu
// (Escape or the HUD pill), the media chapter (one scene, a film strip, home-made video controls, never autoplay),
// the gameplay as a skills menu, numbers counting up once, the lightbox, keys and controller.
import { isMuted, sfx, unlock } from './sound';
import { $, $$, clock, gamepad, goHome, modal, overlayOpen, profileMenu, quickMenu, reduced, revealOnScroll, searchPanel, settingsPanel, soundButtons, trailersOn, withModifier } from './ui';
import { keepChapters, markSeen, readProgress } from './progress';
import { playCinematic } from './cinematic';
import { litTab, topbarKeys } from './topbar';
import { svg } from '../lib/icons';
import { initBlocks } from './blocks';

type Media = { kind: string; title: string; alt: string; thumb: string; scene: string; full?: string; video?: string; portrait: boolean };

// Old anchors (before the five chapters) still lead somewhere.
const ALIAS: Record<string, string> = { galerie: 'medias', videos: 'medias', chiffres: 'resultats', coulisses: 'resultats' };

export function initProject() {
  const D = JSON.parse($('#page-data')?.textContent || '{}');
  // One memory for every system: the projects opened here are XP's « Mes documents récents » too (start.ts).
  try {
    const recent = (JSON.parse(localStorage.getItem('mmc-recent') || '[]') as unknown[]).filter((x): x is string => typeof x === 'string');
    localStorage.setItem('mmc-recent', JSON.stringify([D.slug, ...recent.filter((s) => s !== D.slug)].slice(0, 8)));
  } catch {}
  clock(D.lang);
  soundButtons();
  const qm = quickMenu();
  profileMenu();
  searchPanel();
  settingsPanel();
  gamepad();
  const ui = D.ui || {};
  // the project's templates: steps, roles, compare, hotspots, signature… (src/scripts/blocks.ts)
  initBlocks(document);

  // The splash plays on the first launch of each project in the session (repeat visits go straight in).
  let launched = false;
  let splashed: string[] = [];
  try {
    // A launch from the console a moment ago (a stale flag from an interrupted launch is ignored).
    launched = Date.now() - Number(sessionStorage.getItem('mmc-launch') || 0) < 6000;
    sessionStorage.removeItem('mmc-launch');
    const v = JSON.parse(sessionStorage.getItem('mmc-splashed') || '[]');
    if (Array.isArray(v)) splashed = v;
  } catch {}
  const splash = launched && !reduced() && !splashed.includes(D.slug);
  if (splash) {
    const s = document.createElement('div');
    s.className = 'splash';
    s.innerHTML = '<div class="studio"><div class="s-mark"><i></i></div><div class="s-name"></div><div class="s-pres"></div></div>';
    ($('.s-name', s) as HTMLElement).textContent = String(D.org || '').split('·')[0].trim();
    ($('.s-pres', s) as HTMLElement).textContent = D.presents;
    document.body.appendChild(s);
    const release = modal(s);
    try { sessionStorage.setItem('mmc-splashed', JSON.stringify([...splashed, D.slug])); } catch {}
    setTimeout(() => { release(false); s.remove(); menuFirst()?.focus({ preventScroll: true }); }, 1400);
  }
  document.documentElement.classList.remove('launching');
  revealOnScroll();

  // ---------- title screen menu ----------
  const menu = $('[data-gmenu]');
  const menuItems = (root: Element | null = menu) => (root ? $$<HTMLElement>('.gm-item', root).filter((x) => !x.hidden) : []);
  const menuFirst = () => menuItems()[0];
  const go = (id: string) => {
    const t = document.getElementById(ALIAS[id] ?? id);
    if (!t) return;
    t.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
    const h = (t.querySelector('h2') as HTMLElement | null) ?? t;
    if (!h.hasAttribute('tabindex')) h.tabIndex = -1;
    h.focus({ preventScroll: true });
  };
  const media = mediaChapter(D.media || [], ui);
  // In-page menu entries and chapter cards: scroll there and move focus, with the console's « confirm » sound.
  $$<HTMLAnchorElement>('.gm-item[href^="#"], .chcard[href^="#"], .dlc-tag[href^="#"]').forEach((a) =>
    a.addEventListener('click', (e) => {
      e.preventDefault(); unlock(); sfx.ok();
      closePause(false);
      if (a.dataset.tab === 'photo') media?.photo();
      history.replaceState(null, '', a.hash);
      go(a.hash.slice(1));
    }),
  );
  $$('[data-quit]').forEach((q) => q.addEventListener('click', (e) => { e.preventDefault(); unlock(); sfx.back(); goHome(D.home); }));
  const hash = location.hash.slice(1);
  if (ALIAS[hash]) { history.replaceState(null, '', `#${ALIAS[hash]}`); setTimeout(() => go(hash), 60); }
  if (!splash && !location.hash) setTimeout(() => menuFirst()?.focus({ preventScroll: true }), 120);

  // ---------- chapters: silent save for « Continuer », HUD ----------
  const chapters: { id: string; n: number; title: string }[] = D.chapters || [];
  const total = chapters.length;
  // Saved progress from an older version of the page may name a chapter the game no longer has.
  keepChapters(D.slug, chapters.map((c) => c.id));
  // The save stays silent: no « done » tags, no bar, no percentage. It only feeds « Continuer ».
  const paint = () => {
    const e = readProgress()[D.slug];
    const seen = new Set(e?.seen ?? []);
    const cont = $<HTMLAnchorElement>('[data-continue]');
    const last = chapters.find((c) => c.id === e?.last);
    if (cont && last && seen.size < total) {
      cont.hidden = false;
      cont.href = `#${last.id}`;
      const l = $('[data-continue-label]', cont); if (l) l.textContent = `${ui.chapter} ${last.n} · ${last.title}`;
    }
  };
  paint();
  const hud = $<HTMLButtonElement>('[data-chhud]');
  const stage = $('#console');
  let current = '';
  const setHud = (id: string) => {
    if (!hud || id === current) return;
    current = id;
    const c = chapters.find((x) => x.id === id);
    if (!c) return;
    ($('[data-chhud-n]', hud) as HTMLElement).textContent = `${ui.chapter} ${c.n}`;
    ($('[data-chhud-t]', hud) as HTMLElement).textContent = c.title;
  };
  if ('IntersectionObserver' in window && total) {
    // A chapter counts as reached once it filled a good part of the screen for a moment (not while scrolling past it).
    // The share is of the screen, not of the chapter: a chapter taller than the screen is reached too.
    const dwell = new Map<Element, number>();
    const seenIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const enough = en.isIntersecting && (en.intersectionRatio >= 0.35 || en.intersectionRect.height >= innerHeight * 0.5);
        if (!enough) { clearTimeout(dwell.get(en.target)); dwell.delete(en.target); return; }
        if (dwell.has(en.target)) return;
        dwell.set(en.target, window.setTimeout(() => {
          markSeen(D.slug, (en.target as HTMLElement).id, total);
          seenIO.unobserve(en.target);
          dwell.delete(en.target);
          paint();
        }, 1100));
      });
    }, { threshold: [0, 0.2, 0.35, 0.5, 0.75] });
    // The HUD follows the chapter crossing the upper third of the screen.
    const hudIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) setHud((en.target as HTMLElement).id); });
    }, { rootMargin: '-30% 0px -60% 0px' });
    $$('.chap').forEach((s) => { seenIO.observe(s); hudIO.observe(s); });
    if (stage && hud) new IntersectionObserver(([en]) => {
      const on = !en.isIntersecting;
      hud.classList.toggle('on', on);
      hud.tabIndex = on ? 0 : -1;
      hud.toggleAttribute('aria-hidden', !on);
    }, { threshold: 0.05 }).observe(stage);
  }

  // ---------- pause menu: Escape or the HUD pill ----------
  const pause = $('[data-pause]');
  let releasePause: ((restore?: boolean) => void) | null = null;
  function openPause() {
    if (!pause || !pause.hidden) return;
    unlock(); sfx.open();
    const at = $('[data-pause-at]', pause);
    const c = chapters.find((x) => x.id === current);
    if (at) at.textContent = c && hud?.classList.contains('on') ? `${ui.chapter} ${c.n} · ${c.title}` : '';
    pause.hidden = false;
    releasePause = modal(pause);
    ($('[data-resume]', pause) as HTMLElement | null)?.focus({ preventScroll: true });
  }
  function closePause(restore = true) {
    if (!pause || pause.hidden) return;
    pause.hidden = true;
    releasePause?.(restore);
    releasePause = null;
  }
  hud?.addEventListener('click', openPause);
  $('[data-resume]', pause ?? document)?.addEventListener('click', () => { sfx.back(); closePause(); });
  pause?.addEventListener('click', (e) => { if (e.target === pause) { sfx.back(); closePause(); } });

  // ---------- sounds are allowed from the first interaction ----------
  ['pointerdown', 'keydown'].forEach((ev) => addEventListener(ev, () => unlock(), { once: true }));

  // ---------- title screen: the trailer plays muted in the key art, as on the console ----------
  const loop = titleLoop(D.loop, stage);

  // ---------- new game: the cinematic, then chapter 1 ----------
  $$('[data-cine]').forEach((b) =>
    b.addEventListener('click', () => {
      if (!D.cine) return;
      loop?.stop();
      media?.stop();
      dispatchEvent(new CustomEvent('mmc-stat', { detail: { n: 'play', a: D.slug } }));
      playCinematic({ ...D.cine, accent: D.accent }, ui, () => { go('brief'); });
    }),
  );

  skills();
  countUp();

  // ---------- lightbox (the screenshots of the media chapter) ----------
  const dlg = $('[data-lb]') as HTMLDialogElement | null;
  const shots: Media[] = (D.media || []).filter((x: Media) => x.full);
  const img = $('[data-lb-img]') as HTMLImageElement | null;
  let at = 0;
  const show = (i: number) => {
    if (!shots.length || !img) return;
    at = (i + shots.length) % shots.length;
    img.src = shots[at].full || '';
    img.alt = shots[at].alt;
    const c = $('[data-lb-count]'); if (c) c.textContent = `${at + 1} / ${shots.length}`;
  };
  media?.onZoom((it) => { unlock(); sfx.open(); show(Math.max(0, shots.indexOf(it))); dlg?.showModal(); });
  $('[data-lb-prev]')?.addEventListener('click', () => { sfx.move(); show(at - 1); });
  $('[data-lb-next]')?.addEventListener('click', () => { sfx.move(); show(at + 1); });
  $('[data-lb-close]')?.addEventListener('click', () => { sfx.back(); dlg?.close(); });
  dlg?.addEventListener('click', (e) => { if (e.target === dlg || (e.target as HTMLElement).classList.contains('lb-in')) dlg.close(); });
  let x0 = 0;
  dlg?.addEventListener('touchstart', (e) => (x0 = e.touches[0].clientX), { passive: true });
  dlg?.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1)); });

  document.addEventListener('keydown', (e) => {
    if (withModifier(e) || overlayOpen() || $('.cine')) return;
    if (dlg?.open) {
      if (e.key === 'ArrowRight') { e.preventDefault(); sfx.move(); show(at + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); sfx.move(); show(at - 1); }
      return;
    }
    if (e.repeat || document.fullscreenElement) return;
    // The pause menu: ↑ / ↓ along it, Escape (or Backspace) resumes.
    if (pause && !pause.hidden) {
      const items = menuItems(pause);
      const a = document.activeElement as HTMLElement;
      if (e.key === 'Escape' || e.key === 'Backspace') { e.preventDefault(); sfx.back(); closePause(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const i = items.indexOf(a);
        const n = items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length];
        n?.focus(); sfx.move();
      }
      return;
    }
    if (qm.isOpen()) { if (e.key === 'Escape' || e.key === 'Menu' || e.key === 'Backspace') { e.preventDefault(); qm.close(); } return; }
    if (e.key === 'Menu') { e.preventDefault(); qm.toggle(); return; }
    const a = document.activeElement as HTMLElement | null;
    const onBody = !a || a === document.body;
    if (a && /input|textarea|select/i.test(a.tagName)) return;
    // The top bar, as on the console: ← → along it, ↓ to the title menu.
    if (topbarKeys(e, menuFirst)) return;
    // D-pad on the title menu: ↑ / ↓ move between entries; ↑ from the first one goes up to the top bar.
    if (menu && a && menu.contains(a) && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      const items = menuItems();
      const n = items[items.indexOf(a) + (e.key === 'ArrowDown' ? 1 : -1)] ?? (e.key === 'ArrowUp' ? litTab() : null);
      e.preventDefault();
      if (n) { n.focus({ preventScroll: true }); sfx.move(); }
      return;
    }
    if (e.key === 'Escape') { e.preventDefault(); openPause(); return; }
    if (e.key === 'Backspace' && onBody) { e.preventDefault(); unlock(); sfx.back(); goHome(D.home); }
  });
}

/** The key art comes alive: after a few seconds on the title screen, the trailer plays muted in its screen (web, TV,
 *  mock-up) or as a blurred ambiance (phone key art). Never on a phone, with reduced motion, data saving or off. */
function titleLoop(src: { src: string; poster: string } | null, stage: HTMLElement | null) {
  if (!src || !stage) return null;
  const show = $('.show', stage);
  let v: HTMLVideoElement | null = null;
  let timer = 0;
  let inView = true;
  const can = () => {
    const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    return inView && trailersOn() && !reduced() && !matchMedia('(max-width: 960px)').matches && !c?.saveData && !document.hidden && !$('.cine');
  };
  const stop = () => {
    clearTimeout(timer);
    const x = v;
    v = null;
    if (!x) return;
    x.classList.remove('on');
    setTimeout(() => { x.pause(); x.removeAttribute('src'); x.load(); x.remove(); }, 700);
  };
  const start = (delay = 3200) => {
    clearTimeout(timer);
    if (v || !can()) return;
    timer = window.setTimeout(() => {
      if (v || !can()) return;
      const el = document.createElement('video');
      const screen = show && /show--(landscape|tv|mockup)/.test(show.className) ? $('img.a', show) : null;
      el.className = screen ? 'a trailer-in' : 'trailer';
      el.muted = true; el.loop = true; el.playsInline = true; el.preload = 'auto';
      el.setAttribute('aria-hidden', 'true');
      el.poster = src.poster;
      el.src = src.src;
      el.addEventListener('playing', () => { if (v === el) el.classList.add('on'); }, { once: true });
      if (screen) screen.after(el); else $('.bg', stage)?.after(el);
      v = el;
      el.play().catch(() => stop());
    }, delay);
  };
  new IntersectionObserver(([en]) => { inView = en.intersectionRatio > 0.3; if (inView) start(1200); else stop(); }, { threshold: [0, 0.3, 0.6] }).observe(stage);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start(1200)));
  addEventListener('mmc-trailer', () => (trailersOn() ? start(600) : stop()));
  start();
  return { stop };
}

/** The media chapter: a 16:9 scene and a film strip under it (trailer first). A video shows its poster with a round
 *  play button and only plays when asked, with home-made controls; a screenshot opens full size in the lightbox. */
function mediaChapter(items: Media[], ui: Record<string, string>) {
  const root = $('[data-mt]');
  if (!root || !items.length) return null;
  const scene = $('[data-mt-scene]', root) as HTMLElement;
  const img = $('[data-mt-img]', scene) as HTMLImageElement;
  const blur = $('[data-mt-blur]', scene) as HTMLImageElement;
  const play = $('[data-mt-play]', scene) as HTMLButtonElement;
  const zoom = $('[data-mt-zoom]', scene) as HTMLButtonElement;
  const cap = $('[data-mt-cap]', scene) as HTMLElement;
  const strip = $('[data-mt-strip]', root) as HTMLElement;
  const ths = $$<HTMLButtonElement>('.mt-th', strip);
  const tabs = $$<HTMLButtonElement>('[data-tab]', root);
  const tpl = $('template[data-mt-ctrl]', root) as HTMLTemplateElement | null;
  let cur = 0;
  let video: HTMLVideoElement | null = null;
  let zoomed: (it: Media) => void = () => {};

  const stopVideo = () => {
    if (!video) return;
    video.pause(); video.removeAttribute('src'); video.load(); video.remove(); video = null;
    $('.mt-ctrl', scene)?.remove();
    scene.classList.remove('playing');
    if (document.fullscreenElement === scene) document.exitFullscreen().catch(() => {});
  };
  const center = (b: HTMLElement) => {
    const left = b.offsetLeft - strip.clientWidth / 2 + b.offsetWidth / 2;
    strip.scrollTo({ left, behavior: reduced() ? 'auto' : 'smooth' });
  };
  const select = (k: number) => {
    stopVideo();
    cur = k;
    const it = items[k];
    img.src = it.scene; img.alt = it.alt;
    blur.src = it.thumb;
    scene.classList.toggle('portrait', it.portrait);
    play.hidden = it.kind !== 'cine';
    zoom.hidden = it.kind === 'cine';
    play.setAttribute('aria-label', `${ui.play} · ${it.title}`);
    cap.textContent = it.title;
    ths.forEach((b, i) => b.setAttribute('aria-pressed', String(i === k)));
    center(ths[k]);
  };
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const playVideo = () => {
    const it = items[cur];
    if (it.kind !== 'cine' || !it.video || video) return;
    unlock(); sfx.ok();
    const v = document.createElement('video');
    v.className = 'mt-video';
    v.src = it.video; v.poster = it.scene; v.playsInline = true; v.preload = 'auto';
    v.muted = isMuted();
    scene.append(v);
    video = v;
    scene.classList.add('playing');
    play.hidden = true;
    const ctrl = tpl ? ((tpl.content.cloneNode(true) as DocumentFragment).firstElementChild as HTMLElement) : null;
    if (ctrl) {
      scene.append(ctrl);
      const tog = $('[data-v="toggle"]', ctrl) as HTMLButtonElement;
      const seek = $('[data-v="seek"]', ctrl) as HTMLInputElement;
      const time = $('[data-v="time"]', ctrl) as HTMLElement;
      const mute = $('[data-v="mute"]', ctrl) as HTMLButtonElement;
      const full = $('[data-v="full"]', ctrl) as HTMLButtonElement;
      const paintTog = () => { tog.innerHTML = svg(v.paused ? 'play' : 'pause'); tog.setAttribute('aria-label', v.paused ? ui.play : ui.pause); };
      const paintMute = () => { mute.innerHTML = svg(v.muted ? 'mute' : 'sound'); mute.setAttribute('aria-label', v.muted ? ui.unmute : ui.mute); };
      tog.addEventListener('click', () => (v.paused ? v.play() : v.pause()));
      v.addEventListener('click', () => (v.paused ? v.play() : v.pause()));
      v.addEventListener('play', paintTog);
      v.addEventListener('pause', paintTog);
      v.addEventListener('timeupdate', () => {
        if (!v.duration) return;
        seek.value = String(Math.round((v.currentTime / v.duration) * 1000));
        time.textContent = `${fmt(v.currentTime)} / ${fmt(v.duration)}`;
      });
      seek.addEventListener('input', () => { if (v.duration) v.currentTime = (Number(seek.value) / 1000) * v.duration; });
      mute.addEventListener('click', () => { v.muted = !v.muted; paintMute(); });
      full.addEventListener('click', () => {
        const w = v as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else if (scene.requestFullscreen) scene.requestFullscreen().catch(() => {});
        else w.webkitEnterFullscreen?.();
      });
      paintMute();
      tog.focus({ preventScroll: true });
    }
    // At the end, the poster comes back with its play button (nothing chains on its own).
    v.addEventListener('ended', () => { select(cur); play.focus({ preventScroll: true }); });
    v.play().catch(() => {});
  };

  ths.forEach((b, k) => b.addEventListener('click', () => { unlock(); sfx.move(); select(k); }));
  play.addEventListener('click', playVideo);
  zoom.addEventListener('click', () => zoomed(items[cur]));
  img.addEventListener('click', () => (items[cur].kind === 'cine' ? playVideo() : zoomed(items[cur])));
  // ← → along the strip (only the thumbnails of the chosen tab).
  strip.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault(); e.stopPropagation();
    const vis = ths.filter((b) => !b.hidden);
    const i = vis.indexOf(document.activeElement as HTMLButtonElement);
    const n = vis[Math.min(vis.length - 1, Math.max(0, i + (e.key === 'ArrowRight' ? 1 : -1)))];
    if (n && n !== document.activeElement) { n.focus({ preventScroll: true }); sfx.move(); select(ths.indexOf(n)); }
  });
  const filter = (tab: string) => {
    tabs.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.tab === tab)));
    ths.forEach((b) => (b.hidden = tab !== 'all' && b.dataset.kind !== tab));
    strip.scrollLeft = 0;
    const firstVis = ths.findIndex((b) => !b.hidden);
    if (firstVis >= 0 && ths[cur].hidden) select(firstVis);
    else if (firstVis >= 0) center(ths[cur]);
  };
  tabs.forEach((t) => t.addEventListener('click', () => { unlock(); sfx.move(); filter(t.dataset.tab || 'all'); }));
  document.addEventListener('fullscreenchange', () => scene.classList.toggle('full', document.fullscreenElement === scene));
  return {
    stop: stopVideo,
    /** « Mode photo »: the first screenshot. */
    photo: () => { filter('all'); const k = items.findIndex((x) => x.kind !== 'cine'); if (k >= 0) select(k); },
    onZoom: (f: (it: Media) => void) => { zoomed = f; },
  };
}

/** Gameplay as a skills screen: hovering or focusing a feature slides its screenshot in on the right. */
function skills() {
  const root = $('[data-skills]');
  if (!root) return;
  const btns = $$<HTMLButtonElement>('.sk-item', root);
  const shots = $$('.sk-shot', root);
  const hover = matchMedia('(hover: hover)');
  const pick = (k: number) => {
    btns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === k)));
    shots.forEach((s) => s.classList.toggle('on', Number(s.dataset.k) === k));
  };
  btns.forEach((b, k) => {
    b.addEventListener('click', () => { unlock(); sfx.move(); pick(k); });
    b.addEventListener('mouseenter', () => { if (hover.matches) pick(k); });
    b.addEventListener('focus', () => pick(k));
    b.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const n = btns[k + (e.key === 'ArrowDown' ? 1 : -1)];
      if (!n) return;
      e.preventDefault(); e.stopPropagation(); sfx.move(); n.focus({ preventScroll: true });
    });
  });
}

/** The numbers of « Résultats » count up once, in under a second, when they come into view. */
function countUp() {
  if (reduced() || !('IntersectionObserver' in window)) return;
  const run = (el: HTMLElement, lead: string, n: number, sep: string, rest: string) => {
    const t0 = performance.now();
    const fmt = (x: number) => (sep ? String(x).replace(/\B(?=(\d{3})+(?!\d))/g, sep) : String(x));
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / 850);
      el.textContent = `${lead}${fmt(Math.round(n * (1 - Math.pow(1 - k, 3))))}${rest}`;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      const el = en.target as HTMLElement;
      const m = /^(\D{0,2}?)(\d{1,3}(?:([\s  .,])\d{3})+|\d+)(.*)$/.exec((el.textContent || '').trim());
      if (!m || /^[.,]\d/.test(m[4])) return;
      run(el, m[1], Number(m[2].replace(/\D/g, '')), m[3] || '', m[4]);
    });
  }, { threshold: 0.6 });
  $$('.chaps [data-count]').forEach((el) => io.observe(el));
}
