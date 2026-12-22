// Home console: tile row focus, backdrop / key-art swaps, keyboard + gamepad, launch, and the boot intro.
import { svg } from '../lib/icons';
import { sfx, unlock, type Stop } from './sound';
import { $, $$, clock, copyButtons, focusables, focusSection, gamepad, launch, modal, overlayOpen, profileMenu, quickMenu, reduced, restMode, revealOnScroll, searchPanel, settingsPanel, soundButtons, trailersOn, withModifier } from './ui';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

type Hub = { key: { value: string; label: string; href: string } | null; videos: { src: string; poster: string; title: string }[]; shots: { n: number; label: string } };
type More = {
  summary: string; facts: string[][]; tech: string[];
  shots: { src: string; srcset: string; wide: boolean }[];
  dlc: { name: string; href: string; icon: string; kicker: string; tagline: string }[];
};
type P = { slug: string; name: string; href: string; accent: string; kicker: string; state: string; tagline: string; link: { href: string; label: string } | null; dlc: number; hub: Hub; more: More; trailer: { src: string; poster: string } | null };
type LibItem = { name: string; href: string; icon: string; meta: string; dlc: number; tile: string };
type F = { name: string; kicker: string; tagline: string; href: string; play: string; items: LibItem[] };
type Data = { lang: string; projects: P[]; folders: F[]; profiles: { id: string; label: string; slug: string; msg: string }[]; ui: Record<string, string> };

export function initConsole() {
  const stage = $('#console');
  const raw = $('#console-data');
  if (!stage || !raw) return;
  const D: Data = JSON.parse(raw.textContent || '{}');
  const ui = D.ui;
  const row = $('[data-row]')!;
  const tiles = $$<HTMLAnchorElement>('[data-tile]');
  const folders = $$<HTMLAnchorElement>('[data-folder]');
  // One row of focus stops: the games, then the library folders (like a console's "Game library" tiles).
  const items = [...tiles, ...folders];
  const lis = items.map((a) => a.parentElement as HTMLElement);
  const N = D.projects.length;
  const bgs = $$('[data-bg]');
  const shows = $$('[data-show]');
  const hero = $('[data-hero]')!;
  const h = (k: string) => $(`[data-h="${k}"]`, hero) as HTMLElement;
  const play = h('play') as HTMLAnchorElement;
  const mobile = () => matchMedia('(max-width: 960px)').matches;
  let idx = 0;
  let swapTimer = 0;
  let launching = false;
  let scrubT = 0;
  const hubEl = $('[data-hub]');
  const playIcon = `<svg class="i fill" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.4v13.2l10.6-6.6z"/></svg>`;
  const renderHub = (p: P) => {
    if (!hubEl) return;
    const h = p.hub;
    // The key figure first (never hidden), then the cinematics, the photo mode (a fan of three shots) and the DLC.
    const band = (small: string, b: string) => `<span class="hc-band"><small>${esc(small)}</small><b>${esc(b)}</b></span>`;
    const cards = [
      ...(h.key ? [`<a class="hcard key" href="${h.key.href}"><small>${esc(ui.hubKey)}</small><b class="kv${h.key.value.length > 8 ? ' long' : ''}">${esc(h.key.value)}</b><span class="kl">${esc(h.key.label)}</span></a>`] : []),
      ...h.videos.map((v) => `<button class="hcard media" type="button" data-video="${v.src}" data-title="${esc(v.title)}"><span class="hc-img" style="--bgimg:url(${v.poster})"><span class="pdot">${playIcon}</span></span>${band(ui.hubVideo, v.title)}</button>`),
      ...(h.shots.n ? [`<a class="hcard media" href="${p.href}#medias"><span class="hc-img fan">${p.more.shots.slice(0, 3).map((x) => `<img src="${x.src}" srcset="${x.srcset}" sizes="120px" alt="" loading="lazy" decoding="async"${x.wide ? ' class="wide"' : ''}>`).join('')}</span>${band(ui.hubGallery, h.shots.label)}</a>`] : []),
      ...(p.dlc ? [`<a class="hcard dlc" href="#gh-dlc" data-to-dlc><span class="hc-img"><span class="dlc-stack">${p.more.dlc.slice(0, 3).map((d) => `<img src="${d.icon}" width="40" height="40" alt="" loading="lazy">`).join('')}</span></span>${band(ui.dlcTitle, `${p.dlc} ${ui.dlc}`)}</a>`] : []),
    ].map((c, k) => c.replace(/^<(a|button) class="/, `<$1 style="--d:${k * 60}ms" class="`));
    hubEl.innerHTML = cards.join('');
    hubEl.setAttribute('aria-label', p.name);
    // A game with no video, screenshot or DLC has no hub row at all.
    hubEl.hidden = !cards.length;
  };

  // ---------- the game hub under the row (like scrolling down on a game on a console) ----------
  const ghub = $('[data-ghub]');
  const ghTitle = $('[data-gh-title]');
  const lib = (items: LibItem[]) =>
    `<ul class="lib-grid">${items.map((x) => `<li><a class="lt" href="${x.href}" style="--tile:${x.tile}"><span class="lt-face"><img src="${x.icon}" width="150" height="150" alt="" loading="lazy" decoding="async">${x.dlc ? `<span class="dlc-chip">+${x.dlc} ${esc(ui.dlc)}</span>` : ''}</span><span class="lt-name">${esc(x.name)}</span><span class="lt-meta">${esc(x.meta)}</span></a></li>`).join('')}</ul>`;
  const renderGhub = (d: P | F, isFolder: boolean) => {
    if (!ghub) return;
    if (ghTitle) ghTitle.textContent = d.name;
    if (isFolder) {
      const f = d as F;
      ghub.innerHTML = `<div class="gh-sec gh-lib"><h3>${esc(f.name)} · ${f.items.length}</h3>${lib(f.items)}<a class="btn-more" href="${f.href}">${esc(ui.libraryOpen)}</a></div>`;
      return;
    }
    const p = d as P, m = p.more;
    ghub.innerHTML = [
      `<div class="gh-sec gh-about"><h3>${esc(ui.hubAbout)}</h3><div class="gh-cols"><div><p class="gh-sum">${esc(m.summary)}</p><a class="btn-more" href="${p.href}">${playIcon}<span>${esc(ui.hubMore)}</span></a></div>` +
        `<div class="gh-side">${m.facts.length ? `<div class="facts">${m.facts.map(([k, v]) => `<div class="fact"><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join('')}</div>` : ''}` +
        `<div class="chips">${m.tech.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div></div></div></div>`,
      m.dlc.length
        ? `<div class="gh-sec gh-dlc" id="gh-dlc"><h3>${esc(ui.dlcTitle)} · ${m.dlc.length}</h3><p class="gh-lead">${esc(ui.dlcSub.replace('{n}', p.name))}</p><div class="gh-dlcs">${m.dlc
            .map((x) => `<a class="dcard" href="${x.href}"><img src="${x.icon}" width="64" height="64" alt="" loading="lazy" decoding="async"><span><small>${esc(x.kicker)}</small><b>${esc(x.name)}</b><span>${esc(x.tagline)}</span></span></a>`)
            .join('')}</div></div>`
        : '',
      m.shots.length
        ? `<div class="gh-sec gh-shots"><h3>${esc(ui.hubShots)}</h3><div class="gh-strip">${m.shots
            .map((x, k) => `<a class="gshot${x.wide ? ' wide' : ''}" href="${p.href}#medias" aria-label="${esc(ui.hubShots)} ${k + 1}"><img src="${x.src}" srcset="${x.srcset}" sizes="${x.wide ? '360px' : '180px'}" alt="" loading="lazy" decoding="async"></a>`)
            .join('')}</div></div>`
        : '',
    ].join('');
  };

  clock(D.lang);
  soundButtons();
  copyButtons(ui.copied);
  const qm = quickMenu();
  profileMenu();
  searchPanel();
  settingsPanel();
  restMode(ui.restWake);

  const loadShow = (i: number) => {
    const s = shows[i];
    if (!s || s.dataset.loaded) return;
    s.dataset.loaded = '1';
    $$<HTMLImageElement>('img[data-src]', s).forEach((img) => { img.srcset = img.dataset.srcset || ''; img.src = img.dataset.src || ''; });
  };

  /** Mobile: scroll only the row itself (scrollIntoView also scrolled the page and the clipped stage). */
  const centerTile = (i: number, behavior: ScrollBehavior) => {
    const li = lis[i];
    if (li) row.scrollTo({ left: li.offsetLeft - (row.clientWidth - li.offsetWidth) / 2, behavior });
  };

  /** Desktop: slide the row so the selected tile sits at the left edge. The offset comes from the index and the resting
   *  tile size, never from a layout that is still animating (the previous tile is shrinking while this runs). */
  const layoutRow = () => {
    const li = lis[idx];
    if (!li) return;
    if (mobile()) { row.style.transform = ''; lis.forEach((x) => x.classList.remove('before')); return; }
    // Resting size: the smallest tile other than the selected one. Tiles that are still shrinking (one selected a
    // moment ago, as with a quick double press) are larger, so they never count.
    const rest = Math.min(...lis.filter((x, k) => k !== idx).map((x) => x.offsetWidth), 96);
    const gap = parseFloat(getComputedStyle(row).columnGap) || 16;
    row.style.transform = `translateX(${-idx * (rest + gap)}px)`;
    lis.forEach((x, k) => { x.classList.toggle('before', k < idx); x.classList.toggle('prev', k === idx - 1); });
  };

  // Short screens: tighten the hero (one line of pitch, then smaller cards) until it fits above the hub.
  const dock = $('.dock', stage);
  const fit = () => {
    if (!dock) return;
    dock.classList.remove('tight', 'tighter');
    if (mobile()) return;
    // Layout heights only: the swap animation's translateY must not count as overflow.
    const heroBox = $('.hero', stage) as HTMLElement;
    const over = () => heroBox.offsetHeight + (hubEl && !hubEl.hidden ? hubEl.offsetHeight + (parseFloat(getComputedStyle(dock).rowGap) || 0) : 0) > dock.clientHeight + 1;
    if (over()) dock.classList.add('tight');
    if (over()) dock.classList.add('tighter');
  };

  const render = (d: P | F, isFolder: boolean) => {
    h('kicker').textContent = d.kicker;
    if (isFolder) delete h('kicker').dataset.state; else h('kicker').dataset.state = (d as P).state;
    h('name').textContent = d.name;
    h('tagline').textContent = d.tagline;
    play.href = d.href;
    h('playlabel').textContent = isFolder ? (d as F).play : ui.play;
    const p = isFolder ? null : (d as P);
    const link = h('link') as HTMLAnchorElement;
    link.hidden = !p?.link;
    if (p?.link) { link.href = p.link.href; h('linklabel').textContent = p.link.label; }
    if (hubEl) { hubEl.hidden = isFolder; if (p) renderHub(p); }
    renderGhub(d, isFolder);
    fit();
  };

  /** Select a row item. Keeps keyboard focus where it was: a re-rendered hub card or a hidden link hands it to its neighbour. */
  function focus(i: number, opts: { sound?: boolean; scroll?: boolean; fast?: boolean } = {}) {
    i = Math.max(0, Math.min(items.length - 1, i));
    if (i === idx && lis[i].classList.contains('focus')) return;
    idx = i;
    const isFolder = i >= N;
    lis.forEach((x, k) => x.classList.toggle('focus', k === i));
    items.forEach((a, k) => { a.tabIndex = k === i ? 0 : -1; if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    layoutRow();
    if (!isFolder) {
      const p = D.projects[i];
      stage!.style.setProperty('--accent', p.accent);
      bgs.forEach((b, k) => b.classList.toggle('on', k === i));
      loadShow(i); loadShow(i + 1); loadShow(i - 1);
    }
    shows.forEach((s, k) => s.classList.toggle('on', k === i));
    try { sessionStorage.setItem('mmc-sel', String(i)); } catch {}
    queueTrailer();
    const paint = () => {
      swapTimer = 0;
      const a = document.activeElement as HTMLElement | null;
      const cards = hubEl ? [...hubEl.children] : [];
      const hubPos = a && hubEl?.contains(a) ? cards.indexOf(a.closest('.hcard') as Element) : -1;
      const onLink = a === h('link');
      render(idx >= N ? D.folders[idx - N] : D.projects[idx], idx >= N);
      if (hubPos >= 0 && hubEl && !hubEl.hidden) (hubEl.children[Math.min(hubPos, hubEl.children.length - 1)] as HTMLElement)?.focus({ preventScroll: true });
      else if (hubPos >= 0 || (onLink && h('link').hidden)) play.focus({ preventScroll: true });
    };
    clearTimeout(swapTimer);
    if (opts.fast) {
      // Held arrow key: scrub instantly (no exit / entrance per step, which left the hero blank).
      hero.classList.remove('swap'); hubEl?.classList.remove('swap');
      stage!.classList.add('scrub');
      clearTimeout(scrubT); scrubT = window.setTimeout(() => stage!.classList.remove('scrub'), 260);
      paint();
    } else {
      hero.classList.add('swap');
      hubEl?.classList.add('swap');
      swapTimer = window.setTimeout(() => {
        paint();
        requestAnimationFrame(() => { hero.classList.remove('swap'); hubEl?.classList.remove('swap'); });
      }, reduced() ? 0 : 140);
    }
    const li = lis[i];
    li.classList.toggle('pop', false); void li.offsetWidth; li.classList.add('pop');
    setTimeout(() => li.classList.toggle('pop', false), 450);
    if (opts.sound !== false) sfx.move();
    if (opts.scroll && mobile()) centerTile(i, reduced() ? 'auto' : 'smooth');
  }

  // Pointer (mouse, touch, pen): like moving the cursor then pressing A, the first click / tap selects the game
  // (the row slides, the hero shows it) and a click on the selected tile launches it. Hover never moves the
  // selection: the row slides under a still cursor, so hover-to-select ran away to the last tile.
  // The decision is taken at pointerdown, before the link's own focus event selects it.
  let tapSelected = true;
  let tapPointer = '';
  items.forEach((a, i) => {
    a.addEventListener('pointerdown', (e) => { tapPointer = e.pointerType; tapSelected = i === idx; });
    a.addEventListener('focus', () => focus(i, { sound: false }));
    a.addEventListener('click', (e) => {
      const selectOnly = tapPointer !== '' && !tapSelected;
      tapPointer = ''; tapSelected = true;
      unlock();
      if (selectOnly) { e.preventDefault(); focus(i, { scroll: true }); return; }
      if (i >= N) { e.preventDefault(); openFolder(i); return; }
      e.preventDefault();
      flyFrom(i);
    });
  });
  play.addEventListener('click', (e) => { e.preventDefault(); if (idx >= N) openFolder(idx); else flyFrom(idx); });

  /** A folder tile opens the library screen (classics: straight to their shelf). */
  function openFolder(i: number) {
    if (launching) return;
    launching = true;
    launch(D.folders[i - N].href);
  }

  // ---------- trailer: like a console, a game's video plays behind it after a few seconds on its tile ----------
  let trailerT = 0;
  let trailer: HTMLVideoElement | null = null;
  const stopTrailer = () => {
    clearTimeout(trailerT);
    const v = trailer;
    trailer = null;
    if (!v) return;
    v.classList.remove('on');
    setTimeout(() => { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); }, 700);
  };
  const canTrail = () => {
    const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    return trailersOn() && !reduced() && !mobile() && !c?.saveData && !document.hidden;
  };
  function queueTrailer() {
    stopTrailer();
    const p = idx < N ? D.projects[idx] : null;
    if (!p?.trailer || !canTrail()) return;
    const at = idx;
    trailerT = window.setTimeout(() => {
      if (at !== idx || launching || !canTrail()) return;
      const v = document.createElement('video');
      // Web / TV / mockup key art: the video plays inside the main screen, like the app running on the console.
      // Phone key art (no wide screen to play in): it becomes a blurred, dimmed ambiance behind everything.
      const show = shows[at];
      const screen = show && /show--(landscape|tv|mockup)/.test(show.className) ? $('img.a', show) : null;
      v.className = screen ? 'a trailer-in' : 'trailer';
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
      v.setAttribute('aria-hidden', 'true');
      v.poster = p.trailer!.poster;
      v.src = p.trailer!.src;
      v.addEventListener('playing', () => { if (trailer === v) v.classList.add('on'); }, { once: true });
      if (screen) screen.after(v); else bgs[bgs.length - 1]?.after(v);
      trailer = v;
      v.play().catch(() => stopTrailer());
    }, 4200);
  }
  addEventListener('mmc-trailer', () => queueTrailer());
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopTrailer(); else queueTrailer(); });

  /** Launch: anticipation press, the tile flies to the centre and grows past the screen, curtain, then the page. */
  function flyFrom(i: number) {
    if (launching || i >= N) return;
    launching = true;
    stopTrailer();
    const href = D.projects[i].href;
    const li = lis[i];
    const face = $('.face', li) as HTMLElement | null;
    if (!face || reduced()) { launch(href); return; }
    unlock(); sfx.ok();
    try { sessionStorage.setItem('mmc-launch', String(Date.now())); } catch {}
    li.classList.add('press');
    setTimeout(() => {
      li.classList.toggle('press', false);
      const r = face.getBoundingClientRect();
      const fly = document.createElement('div');
      fly.className = 'fly';
      fly.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;--tile:${getComputedStyle(li).getPropertyValue('--tile')}`;
      fly.innerHTML = face.innerHTML;
      document.body.appendChild(fly);
      const dx = innerWidth / 2 - (r.left + r.width / 2), dy = innerHeight / 2 - (r.top + r.height / 2);
      const cover = Math.max(innerWidth / r.width, innerHeight / r.height) * 1.08;
      fly.animate([
        { transform: 'translate(0,0) scale(1)', borderRadius: '22px', opacity: 1 },
        { offset: 0.45, transform: `translate(${dx}px,${dy}px) scale(${Math.min(cover, 2.4)})`, borderRadius: '26px', opacity: 1 },
        { transform: `translate(${dx}px,${dy}px) scale(${cover})`, borderRadius: '0px', opacity: 0.0 },
      ], { duration: 780, easing: 'cubic-bezier(.05,.7,.1,1)', fill: 'forwards' });
      stage!.classList.add('launching');
      setTimeout(() => $('#curtain')?.classList.add('on'), 420);
      setTimeout(() => (location.href = href), 760);
    }, 90);
  }
  // Back from a game (bfcache): undo the launch so the console is usable again, on the tile that was launched.
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    launching = false;
    stage.classList.toggle('launching', false);
    qm.close();
    document.querySelectorAll('.fly').forEach((f) => f.parentNode?.removeChild(f));
    try { sessionStorage.removeItem('mmc-launch'); } catch {}
    if (!location.hash) items[idx]?.focus({ preventScroll: true });
  });

  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest('[data-to-dlc]');
    const shelf = $('#gh-dlc');
    if (!a || !shelf) return;
    e.preventDefault(); unlock(); sfx.move();
    shelf.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' });
    ($('.dcard', shelf) as HTMLElement | null)?.focus({ preventScroll: true });
  });

  // Video player for the hub's video cards
  const vbox = $('[data-vbox]') as HTMLDialogElement | null;
  const vid = $('[data-vbox-video]') as HTMLVideoElement | null;
  document.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('[data-video]') as HTMLElement | null;
    if (!b || !vbox || !vid || launching) return;
    unlock(); sfx.open();
    vid.src = b.dataset.video || ''; vid.currentTime = 0;
    const tt = $('[data-vbox-title]'); if (tt) tt.textContent = b.dataset.title || '';
    vbox.showModal(); vid.play().catch(() => {});
  });
  $('[data-vbox-close]')?.addEventListener('click', () => { sfx.back(); vbox?.close(); });
  vbox?.addEventListener('click', (e) => { if (e.target === vbox || (e.target as HTMLElement).classList.contains('lb-in')) vbox.close(); });
  vbox?.addEventListener('close', () => { if (!vid) return; vid.pause(); vid.removeAttribute('src'); vid.load(); });

  // Depth: the key art drifts against the pointer, the text a little with it.
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reduced()) {
    let raf = 0, px = 0, py = 0;
    stage.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      px = (e.clientX / innerWidth - 0.5) * 2; py = (e.clientY / innerHeight - 0.5) * 2;
      if (!raf) raf = requestAnimationFrame(() => { stage.style.setProperty('--px', px.toFixed(3)); stage.style.setProperty('--py', py.toFixed(3)); raf = 0; });
    });
    const rest = () => { stage.style.setProperty('--px', '0'); stage.style.setProperty('--py', '0'); };
    stage.addEventListener('pointerleave', rest);
    document.addEventListener('mouseleave', rest);
    addEventListener('blur', rest);
  }
  // Mouse wheel / trackpad over the row steps through it (the only way back for a mouse once the row has slid).
  let wheelAt = 0, wheelSum = 0;
  $('.row-wrap', stage)?.addEventListener('wheel', (e) => {
    if (mobile() || launching) return;
    const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    // A vertical wheel only steps the row while the cursor is on a tile; elsewhere it still scrolls the page.
    if (!sideways && !(e.target as HTMLElement).closest('.tile')) return;
    const d = sideways ? e.deltaX : e.deltaY;
    e.preventDefault();
    wheelSum += d;
    const now = performance.now();
    if (Math.abs(wheelSum) < 40 || now - wheelAt < 160) return;
    wheelAt = now;
    focus(idx + Math.sign(wheelSum));
    wheelSum = 0;
  }, { passive: false });
  revealOnScroll();
  // A focused element can never scroll the clipped stage sideways (older engines without overflow: clip).
  stage.addEventListener('scroll', () => { if (stage.scrollLeft || stage.scrollTop) { stage.scrollLeft = 0; stage.scrollTop = 0; } });

  // Spatial groups for the D-pad: top bar, the row, the hero buttons, the hub cards.
  const topItems = () => focusables($('.topbar', stage)!);
  const heroItems = () => focusables($('.actions', hero)!);
  const hubItems = () => (hubEl && !hubEl.hidden ? focusables(hubEl) : []);
  const step = (list: HTMLElement[], from: HTMLElement, d: number) => {
    const k = list.indexOf(from);
    const n = list[Math.max(0, Math.min(list.length - 1, k + d))];
    if (n && n !== from) { n.focus({ preventScroll: true }); sfx.move(); }
  };

  const onKey = (e: KeyboardEvent) => {
    const key = e.key;
    if (launching) { if (['Enter', ' ', 'Escape', 'Menu', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Backspace'].includes(key)) e.preventDefault(); return; }
    if (vbox?.open || $('#intro') || withModifier(e) || overlayOpen()) return;
    if (qm.isOpen()) { if ((key === 'Escape' || key === 'Menu') && !e.repeat) { qm.close(); e.preventDefault(); } return; }
    if (key === 'Escape' || key === 'Menu') { if (!e.repeat) qm.toggle(); e.preventDefault(); return; }
    const a = document.activeElement as HTMLElement | null;
    if (ghub && a && ghub.contains(a) && ghubKeys(e, a)) return;
    const inStage = stage.getBoundingClientRect().bottom > innerHeight * 0.5;
    if (!inStage) return;
    if (a && /input|textarea|select/i.test(a.tagName)) return;
    const onBody = !a || a === document.body;
    const inRow = onBody || !!a?.closest('[data-row]');
    const inTop = !!a?.closest('.topbar');
    const inHero = !!a?.closest('[data-hero]');
    const inHub = !!(hubEl && a && hubEl.contains(a));
    if (key === 'ArrowRight' || key === 'ArrowLeft') {
      const d = key === 'ArrowRight' ? 1 : -1;
      e.preventDefault(); unlock();
      if (inRow) { focus(idx + d, { scroll: true, fast: e.repeat }); items[idx].focus({ preventScroll: true }); }
      else if (inTop) step(topItems(), a!, d);
      else if (inHero) step(heroItems(), a!, d);
      else if (inHub) step(hubItems(), a!, d);
    } else if ((key === 'Enter' || (key === ' ' && !onBody)) && inRow) {
      e.preventDefault();
      if (e.repeat) return;
      if (idx >= N) openFolder(idx); else flyFrom(idx);
    } else if (key === 'ArrowDown') {
      if (inTop) { e.preventDefault(); sfx.move(); items[idx].focus({ preventScroll: true }); }
      else if (inRow) { e.preventDefault(); sfx.move(); play.focus({ preventScroll: true }); }
      else if (inHero && hubItems()[0]) { e.preventDefault(); sfx.move(); hubItems()[0].focus({ preventScroll: true }); }
      else if ((inHub || (inHero && !hubItems()[0])) && ghubGroups()[0]) { e.preventDefault(); enterGroup(0); }
    } else if (key === 'ArrowUp') {
      if (inHub) { e.preventDefault(); sfx.move(); play.focus({ preventScroll: true }); }
      else if (inHero) { e.preventDefault(); sfx.move(); items[idx].focus({ preventScroll: true }); }
      else if (inRow && !onBody) { e.preventDefault(); sfx.move(); ($('.tab.active', stage) as HTMLElement | null)?.focus({ preventScroll: true }); }
    }
  };
  // Game hub groups: each section is a row of focus stops; ↑ / ↓ move between sections, ← / → inside one.
  const ghubGroups = () => (ghub ? $$<HTMLElement>('.gh-sec', ghub).map((sec) => focusables(sec)).filter((g) => g.length) : []);
  const enterGroup = (k: number) => {
    const g = ghubGroups()[k];
    if (!g) return;
    sfx.move();
    g[0].focus({ preventScroll: true });
    g[0].scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' });
  };
  function ghubKeys(e: KeyboardEvent, a: HTMLElement) {
    const groups = ghubGroups();
    const k = groups.findIndex((g) => g.includes(a));
    if (k < 0) return false;
    const g = groups[k];
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      // Grids (library) move by position, the others in reading order.
      step(g, a, e.key === 'ArrowRight' ? 1 : -1);
      a = document.activeElement as HTMLElement;
      a.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      return true;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const below = g.find((x) => x.getBoundingClientRect().top > a.getBoundingClientRect().bottom - 4);
      if (below) { below.focus({ preventScroll: true }); below.scrollIntoView({ block: 'nearest' }); sfx.move(); }
      else enterGroup(k + 1);
      return true;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const above = [...g].reverse().find((x) => x.getBoundingClientRect().bottom < a.getBoundingClientRect().top + 4);
      if (above) { above.focus({ preventScroll: true }); above.scrollIntoView({ block: 'nearest' }); sfx.move(); }
      else if (k > 0) { const prev = groups[k - 1]; prev[0].focus({ preventScroll: true }); prev[0].scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' }); sfx.move(); }
      else {
        sfx.move();
        window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
        (hubItems()[0] ?? play).focus({ preventScroll: true });
      }
      return true;
    }
    if (e.key === 'Backspace') { e.preventDefault(); window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' }); items[idx].focus({ preventScroll: true }); sfx.back(); return true; }
    return false;
  }
  document.addEventListener('keydown', onKey);
  gamepad();
  addEventListener('resize', () => { layoutRow(); fit(); });
  document.fonts?.ready.then(() => { layoutRow(); fit(); });

  // The console always opens on the first tile, The Landlord. Coming back to it from one of the site's pages (or with
  // the browser's Back button), it picks up on the tile you left; a new visit or a reload starts over.
  let saved = 0;
  try {
    const how = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
    const inside = !!document.referrer && new URL(document.referrer).origin === location.origin;
    if (how === 'back_forward' || (inside && how !== 'reload')) saved = Number(sessionStorage.getItem('mmc-sel')) || 0;
  } catch {}
  if (saved > 0 && saved < items.length) {
    lis[0].classList.remove('focus');
    focus(saved, { sound: false });
    if (mobile()) centerTile(saved, 'auto');
  }
  layoutRow();
  if (ghub && !ghub.children.length) renderGhub(idx >= N ? D.folders[idx - N] : D.projects[idx], idx >= N);
  // The server-rendered hub cards have no DLC card: render them once from the data.
  if (idx < N) renderHub(D.projects[idx]);
  queueTrailer();
  setTimeout(() => { loadShow(idx + 1); stage.classList.remove('enter'); }, 2200);
  if (location.hash) setTimeout(() => focusSection(location.hash), 0);

  // ---------- boot intro (first visit of the session) ----------
  const introParam = new URLSearchParams(location.search).get('intro');
  const force = introParam === '1';
  // « Changer de visiteur » (the profile menu, from any page): the intro opens straight on « Qui visite aujourd’hui ? ».
  const toVisitors = introParam === 'users';
  if (toVisitors) history.replaceState(null, '', location.pathname + location.hash);
  let seen = false;
  try { seen = sessionStorage.getItem('mmc-boot') === '1'; } catch {}
  const replay = () => { qm.close(); boot(true); };
  $$('[data-intro]').forEach((b) => b.addEventListener('click', replay));
  $$('[data-visitor]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); qm.close(); boot(true, true); }));
  if (toVisitors) boot(true, true);
  else if (force || (!seen && !reduced() && !location.hash && !(navigator as Navigator & { webdriver?: boolean }).webdriver)) boot(force);
  else document.documentElement.classList.remove('booting');

  /** `visitors`: skip the logo and open on the visitor choice. */
  function boot(userAsked: boolean, visitors = false) {
    try { sessionStorage.setItem('mmc-boot', '1'); } catch {}
    const el = document.createElement('div');
    el.id = 'intro';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', ui.welcome);
    const letters = ['M', 'M', 'C'].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('');
    el.innerHTML = `
      <div class="glow"></div><canvas></canvas>
      <button class="pill i-skip" type="button" data-skip>${ui.skip}</button>
      <div class="i-logo">
        <svg class="i-mark" viewBox="0 0 200 200" aria-hidden="true"><circle class="ring" cx="100" cy="100" r="70"/><path class="arc" d="M100 54a46 46 0 1 1-46 46"/><g class="orbit"><circle class="dot" cx="100" cy="30" r="7"/></g></svg>
        <div class="i-word" aria-label="MMC">${letters}</div>
        <div class="i-sub">${ui.name}</div>
        <div class="i-role">${esc(ui.role)}</div>
      </div>
      <div class="i-press">${ui.press}</div>
      <button class="i-power" type="button" data-switch-os>${svg('power')}<span>${esc(ui.power)}</span><kbd>F8</kbd></button>
      <div class="i-users"><h2>${ui.who}</h2><div class="u-row"></div></div>`;
    document.body.appendChild(el);
    document.body.style.overflow = 'hidden';
    document.documentElement.classList.remove('booting');
    const release = modal(el);
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
    const calm = reduced();
    const urow = $('.u-row', el)!;
    const colors = [['#3d7bff', '#7340ff'], ['#ff8a3d', '#e2245b'], ['#18b58a', '#0f6e8c'], ['#c03bff', '#4a2bff']];
    const icons = ['briefcase', 'store', 'code', 'pad'];
    D.profiles.forEach((p, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'user'; b.style.setProperty('--i', String(i));
      b.innerHTML = `<span class="av" style="background:linear-gradient(140deg,${colors[i % 4][0]},${colors[i % 4][1]})">${svg(icons[i % 4])}</span><span class="nm"></span>`;
      ($('.nm', b) as HTMLElement).textContent = p.label;
      b.addEventListener('click', () => choose(i));
      b.addEventListener('pointerenter', () => { sel = i; paintSel(); });
      b.addEventListener('focus', () => { sel = i; paintSel(); });
      urow.appendChild(b);
    });
    const users = $$('.user', el);
    // The last visitor chosen here or on XP's welcome screen is preselected.
    let sel = 0;
    try { sel = Math.max(0, D.profiles.findIndex((p) => p.id === localStorage.getItem('mmc-visitor'))); } catch {}
    let phase: 'boot' | 'ready' | 'users' | 'done' = 'boot';
    const paintSel = () => users.forEach((u, k) => u.classList.toggle('focus', k === sel));

    // Particles: scattered dust converges into an orbit around the logo, spins, then bursts outward and drifts up.
    const cv = $('canvas', el) as HTMLCanvasElement;
    const g = cv.getContext('2d')!;
    const mark = $('.i-mark', el) as HTMLElement;
    const N = innerWidth < 700 ? 70 : 120;
    const dots = Array.from({ length: N }, () => ({
      sx: Math.random(), sy: Math.random(), ang: Math.random() * Math.PI * 2, rr: 0.9 + Math.random() * 0.55,
      r: Math.random() * 1.7 + 0.5, a: Math.random() * 0.55 + 0.35, x: 0, y: 0, vx: 0, vy: 0, free: false,
    }));
    const t0 = performance.now();
    let raf = 0;
    const ease = (k: number) => 1 - Math.pow(1 - k, 3);
    const paint = (now: number) => {
      const dpr = devicePixelRatio;
      if (cv.width !== cv.clientWidth * dpr) { cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr; }
      const w = cv.width, hgt = cv.height;
      const m = mark.getBoundingClientRect();
      const cx = (m.left + m.width / 2) * dpr, cy = (m.top + m.height / 2) * dpr, R = (m.width / 2) * dpr;
      const t = (now - t0) / 1000;
      g.clearRect(0, 0, w, hgt);
      dots.forEach((d) => {
        if (!d.free && t < 2.5) {
          const k = ease(Math.min(1, t / 1.7));
          const a = d.ang + t * 0.9;
          const tx = cx + Math.cos(a) * R * d.rr, ty = cy + Math.sin(a) * R * d.rr;
          d.x = d.sx * w + (tx - d.sx * w) * k; d.y = d.sy * hgt + (ty - d.sy * hgt) * k;
        } else if (!d.free) {
          d.free = true;
          const a = Math.atan2(d.y - cy, d.x - cx), sp = (Math.random() * 2.2 + 0.8) * dpr;
          d.vx = Math.cos(a) * sp; d.vy = Math.sin(a) * sp;
        } else {
          d.x += d.vx; d.y += d.vy; d.vx *= 0.975; d.vy = d.vy * 0.975 - 0.012 * dpr;
          if (d.y < -10 || d.x < -10 || d.x > w + 10) { d.x = Math.random() * w; d.y = hgt + 10; d.vx = 0; d.vy = -(Math.random() * 0.5 + 0.2) * dpr; }
        }
        g.beginPath(); g.fillStyle = `rgba(175,205,255,${d.a})`; g.arc(d.x, d.y, d.r * dpr, 0, 7); g.fill();
      });
      raf = requestAnimationFrame(paint);
    };
    if (!calm) raf = requestAnimationFrame(paint);

    requestAnimationFrame(() => el.classList.add('play'));
    const readyT = setTimeout(() => { el.classList.add('ready'); phase = 'ready'; }, calm ? 300 : userAsked ? 2600 : 2900);

    // the PS5's startup chimes, from the first press until a visitor is picked (or the intro is skipped)
    let chimes: Stop = () => {};
    const toUsers = (quiet = false) => {
      if (phase === 'users' || phase === 'done') return;
      clearTimeout(readyT);
      unlock();
      if (!quiet && (phase === 'boot' || phase === 'ready')) chimes = sfx.boot();
      phase = 'users';
      el.classList.add('users');
      paintSel();
      setTimeout(() => users[sel]?.focus({ preventScroll: true }), 300);
    };
    const finish = (pick?: number) => {
      if (phase === 'done') return;
      phase = 'done';
      chimes(1.6);
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', keys, true);
      el.classList.add('out');
      release(false);
      document.body.style.overflow = '';
      stage!.classList.add('enter');
      setTimeout(() => stage!.classList.remove('enter'), 2200);
      if (pick !== undefined) {
        const prof = D.profiles[pick];
        // The opening stays on The Landlord whoever visits; « Changer de visiteur » shows that visitor's project.
        const k = visitors ? D.projects.findIndex((p) => p.slug === prof.slug) : 0;
        if (k >= 0) focus(k, { sound: false, scroll: true });
        sfx.logon();
        // One visitor for both systems: XP's welcome screen preselects it, the profile menu names it.
        try { localStorage.setItem('mmc-visitor', prof.id); } catch {}
        dispatchEvent(new CustomEvent('mmc-stat', { detail: { n: 'profile', a: prof.id } }));
        $$('[data-visitor-now]').forEach((s) => (s.textContent = prof.label));
      }
      items[idx]?.focus({ preventScroll: true });
      setTimeout(() => el.remove(), 750);
    };
    const choose = (i: number) => { if (phase !== 'users') { toUsers(); return; } finish(i); };
    const keys = (e: KeyboardEvent) => {
      if (phase === 'done' || e.key === 'Tab') return;
      e.stopPropagation();
      if (withModifier(e) || e.repeat) return;
      const a = document.activeElement as HTMLElement | null;
      if (e.key === 'Escape') { e.preventDefault(); finish(); return; }
      // Enter / Space act on the focused button: the skip pill skips, a profile picks that profile.
      if ((e.key === 'Enter' || e.key === ' ') && a?.matches('[data-skip]')) { e.preventDefault(); finish(); return; }
      // The Power button: its own click opens the boot manager (src/scripts/os.ts).
      if ((e.key === 'Enter' || e.key === ' ') && a?.matches('[data-switch-os]')) return;
      if (phase !== 'users') { if (['Enter', ' ', 'ArrowDown', 'ArrowRight'].includes(e.key)) { e.preventDefault(); toUsers(); } return; }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); sel = (sel + (e.key === 'ArrowRight' ? 1 : -1) + users.length) % users.length; paintSel(); users[sel].focus({ preventScroll: true }); sfx.move(); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const k = users.indexOf(a as HTMLElement); finish(k >= 0 ? k : sel); }
    };
    document.addEventListener('keydown', keys, true);
    el.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      if (t.closest('[data-skip]')) { finish(); return; }
      if (t.closest('[data-switch-os]')) return;
      if (!t.closest('.user')) toUsers();
    });
    if (visitors) { el.classList.add('ready'); toUsers(true); }
  }
}
