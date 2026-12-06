// The six templates of the project pages (audit, part 5), drawn once for both systems: blocksHtml() writes the HTML
// (at build time on the console, in the window under Windows XP), initBlocks() makes it work. The console styles
// them in system.css, XP in xp.css (the steps become a Back / Next wizard, the roles become tabs).
import type { RBlock, RImg } from '../lib/formats';

export type BlockUi = {
  prev: string; next: string; open: string; slide: string; remote: string; pick: string; explore: string;
  clear: string; sign: string; signed: string; signHere: string;
  /** attributes of a link to another project (console: href; XP: opens its window) */
  link: (slug: string) => string;
  /** attributes of a link to a website */
  ext: (url: string) => string;
  nameOf: (slug: string) => string;
  /** the project's icon, drawn in the middle of a diagram shown on the title screen */
  icon?: string;
};

const esc = (s: string) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const pic = (im: RImg, sizes: string, cls = '') =>
  `<img class="${cls}" src="${im.src}" srcset="${im.srcset}" sizes="${sizes}" width="${im.w}" height="${im.h}" alt="" loading="lazy" decoding="async">`;
const shot = (im: RImg, wide: string) =>
  `${im.tall ? `<img class="bk-blur" src="${im.thumb}" alt="" aria-hidden="true">` : ''}${pic(im, im.tall ? '(max-width: 960px) 60vw, 360px' : wide, 'bk-img')}`;
const host = (url: string) => { try { return new URL(url).host.replace(/^www\./, ''); } catch { return url; } };

type Of<K extends RBlock['kind']> = Extract<RBlock, { kind: K }>;

function steps(b: Of<'steps'>, ui: BlockUi) {
  const n = b.steps.length;
  const rail = b.steps.map((s, k) => `<li><button type="button" class="st-n" data-k="${k}" aria-pressed="${k === 0}"><i>${k + 1}</i><span>${esc(s.title)}</span></button></li>`).join('');
  const figs = b.steps.map((s, k) => {
    const media = s.video
      ? `<video class="bk-img" muted loop playsinline preload="none"${s.poster ? ` poster="${s.poster}"` : ''} src="${s.video}"></video>`
      : s.img ? shot(s.img, '(max-width: 960px) 92vw, 760px') : '';
    const go = s.slug ? `<a class="st-go" ${ui.link(s.slug)}>${esc(ui.open)} ${esc(ui.nameOf(s.slug))} <span aria-hidden="true">→</span></a>` : '';
    return `<figure class="st-shot${k === 0 ? ' on' : ''}${s.img?.tall ? ' tall' : ''}${media ? '' : ' bare'}" data-k="${k}"${k ? ' aria-hidden="true"' : ''}>
      ${media ? `<div class="st-pic">${media}</div>` : ''}
      <figcaption><b><i>${k + 1}</i>${esc(s.title)}</b><span>${esc(s.text)}</span>${go}</figcaption></figure>`;
  }).join('');
  return `<div class="st${b.frame ? ` st-${b.frame}` : ''}${b.loop ? ' st-loop' : ''}" data-st data-n="${n}">
    <ol class="st-rail">${rail}</ol>
    <div class="st-stage" tabindex="0" aria-roledescription="carousel" aria-label="${esc(b.title)}">${figs}</div>
    <div class="st-nav">
      <button type="button" class="st-btn" data-st-prev><span aria-hidden="true">‹</span> ${esc(ui.prev)}</button>
      <span class="st-count" data-st-count aria-live="polite">1 / ${n}</span>
      <button type="button" class="st-btn" data-st-next>${esc(ui.next)} <span aria-hidden="true">›</span></button>
    </div>
    ${b.frame === 'tv' ? `<p class="st-hint">${esc(ui.remote)}</p>` : ''}
  </div>`;
}

function roles(b: Of<'roles'>, ui: BlockUi) {
  const tabs = b.roles.map((r, k) => `<button type="button" role="tab" class="rl-card" data-k="${k}" aria-selected="${k === 0}" tabindex="${k === 0 ? 0 : -1}">${r.img ? `<img src="${r.img.thumb}" alt="" loading="lazy" decoding="async"${r.img.tall ? ' class="tall"' : ''}>` : ''}<b>${esc(r.name)}</b></button>`).join('');
  const panels = b.roles.map((r, k) => `<div class="rl-panel${k === 0 ? ' on' : ''}${r.img ? '' : ' bare'}" role="tabpanel" data-k="${k}"${k ? ' hidden' : ''}>
      ${r.img ? `<figure class="rl-pic${r.img.tall ? ' tall' : ''}">${shot(r.img, '(max-width: 960px) 92vw, 560px')}</figure>` : ''}
      <div class="rl-txt"><b class="rl-name">${esc(r.name)}</b><p>${esc(r.text)}</p>
        ${r.points.length ? `<ul class="rl-pts">${r.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        ${r.slug ? `<a class="st-go" ${ui.link(r.slug)}>${esc(ui.open)} ${esc(ui.nameOf(r.slug))} <span aria-hidden="true">→</span></a>` : ''}
      </div></div>`).join('');
  return `<div class="rl" data-rl><div class="rl-pick" role="tablist" aria-label="${esc(b.title)}">${tabs}</div>${panels}</div>`;
}

function compare(b: Of<'compare'>, ui: BlockUi) {
  const ratio = `aspect-ratio:${b.a.img.w} / ${b.a.img.h}`;
  if (b.mode === 'toggle') {
    return `<div class="cmp cmp-tog" data-cmp-tog>
      <div class="cmp-sw" role="group" aria-label="${esc(b.title)}"><button type="button" class="pill" data-v="a" aria-pressed="true">${esc(b.a.label)}</button><button type="button" class="pill" data-v="b" aria-pressed="false">${esc(b.b.label)}</button></div>
      <div class="cmp-pics" style="${ratio}">${pic(b.a.img, '(max-width: 960px) 92vw, 900px', 'on')}${pic(b.b.img, '(max-width: 960px) 92vw, 900px')}</div></div>`;
  }
  return `<div class="cmp" data-cmp style="--x:50%;${ratio}">
    ${pic(b.b.img, '(max-width: 960px) 92vw, 900px', 'cmp-b')}
    <div class="cmp-a">${pic(b.a.img, '(max-width: 960px) 92vw, 900px')}</div>
    <span class="cmp-l cmp-la">${esc(b.a.label)}</span><span class="cmp-l cmp-lb">${esc(b.b.label)}</span>
    <i class="cmp-bar" aria-hidden="true"></i>
    <input class="cmp-in" type="range" min="0" max="100" value="50" aria-label="${esc(ui.slide)}">
  </div>`;
}

function diagram(b: Of<'diagram'>, ui: BlockUi) {
  const col = (c: Of<'diagram'>['cols'][number]) => `<div class="dg-col"><p class="dg-t">${esc(c.title)}</p><ul>${c.nodes.map((n) => {
    const inner = `<b>${esc(n.label)}</b>${n.sub ? `<small>${esc(n.sub)}</small>` : ''}`;
    return `<li>${n.slug ? `<a class="dg-n" ${ui.link(n.slug)}>${inner}</a>` : `<span class="dg-n">${inner}</span>`}</li>`;
  }).join('')}</ul></div>`;
  if (!b.center) return `<div class="dg">${b.cols.map(col).join('')}</div>`;
  const half = Math.ceil(b.cols.length / 2);
  const mid = `<div class="dg-center">${b.at === 'title' && ui.icon ? `<img src="${ui.icon}" alt="" width="120" height="120">` : '<i class="dg-orb" aria-hidden="true"></i>'}<b>${esc(b.center.label)}</b>${b.center.sub ? `<small>${esc(b.center.sub)}</small>` : ''}</div>`;
  return `<div class="dg dg-c" style="--n:${b.cols.length}">${b.cols.slice(0, half).map(col).join('')}${mid}${b.cols.slice(half).map(col).join('')}</div>`;
}

/** Key hints on hotspots: arrows as glyphs, so the badge stays small (« ARROWLEFT » overflowed narrow buttons). */
const KEY_GLYPH: Record<string, string> = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' };

function hotspots(b: Of<'hotspots'>, ui: BlockUi) {
  const quiz = b.spots.some((s) => s.ok);
  const spots = b.spots.map((s, k) => `<button type="button" class="hs-spot" data-k="${k}"${s.ok ? ' data-ok' : ''}${s.key ? ` data-key="${esc(s.key)}"` : ''} data-t="${esc(s.label)}" data-x="${esc(s.text)}" style="left:${s.x}%;top:${s.y}%;width:${s.w}%;height:${s.h}%" aria-label="${esc(s.label)}">${s.key ? `<span>${esc(KEY_GLYPH[s.key] ?? s.key.toUpperCase())}</span>` : ''}</button>`).join('');
  return `<div class="hs${quiz ? ' hs-quiz' : ''}${b.img.tall ? ' hs-tall' : ''}" data-hs>
    <div class="hs-pic" style="aspect-ratio:${b.img.w} / ${b.img.h}">${pic(b.img, '(max-width: 960px) 92vw, 900px', 'hs-img')}${spots}</div>
    <div class="hs-out" data-hs-out aria-live="polite"><p class="hs-hint">${esc(quiz ? ui.pick : ui.explore)}</p></div>
    ${b.done ? `<p class="hs-done" data-hs-done hidden>${esc(b.done)}</p>` : ''}
  </div>`;
}

function bars(b: Of<'bars'>) {
  const max = Math.max(...b.bars.map((x) => x.value), 1);
  return `<div class="br" data-br>${b.bars.map((x) => `<div class="br-row"><span class="br-l">${esc(x.label)}</span><span class="br-track"><i style="--v:${(x.value / max).toFixed(3)}"></i></span><b class="br-v">${esc(x.shown)}</b></div>`).join('')}${b.note ? `<p class="br-note">${esc(b.note)}</p>` : ''}</div>`;
}

function sign(b: Of<'sign'>, ui: BlockUi) {
  return `<div class="sg" data-sg><p class="sg-t">${esc(b.text)}</p>
    <div class="sg-pad"><canvas aria-label="${esc(ui.signHere)}"></canvas><span class="sg-line" aria-hidden="true">${esc(ui.signHere)}</span></div>
    <div class="sg-bar"><button type="button" class="pill" data-sg-clear>${esc(ui.clear)}</button><button type="button" class="pill primary" data-sg-ok disabled>${esc(ui.sign)}</button></div>
    <p class="sg-done" data-sg-done hidden>${esc(ui.signed)}</p></div>`;
}

function qr(b: Of<'qr'>, ui: BlockUi) {
  return `<div class="qrb">${b.svg ?? ''}<div><p>${esc(b.text)}</p><a class="st-go" ${ui.ext(b.url)}>${esc(host(b.url))} <span aria-hidden="true">↗</span></a></div></div>`;
}

function langs(b: Of<'langs'>) {
  return `<div class="lg">${b.shots.map((s) => `<figure${s.rtl ? ' dir="rtl"' : ''}>${pic(s.img, '(max-width: 960px) 46vw, 300px')}<figcaption>${esc(s.lang)}</figcaption></figure>`).join('')}</div>`;
}

/** One block: its heading, its line of intro, then the template. */
export function blockHtml(b: RBlock, ui: BlockUi, head = true) {
  const body =
    b.kind === 'steps' ? steps(b, ui) : b.kind === 'roles' ? roles(b, ui) : b.kind === 'compare' ? compare(b, ui)
    : b.kind === 'diagram' ? diagram(b, ui) : b.kind === 'hotspots' ? hotspots(b, ui) : b.kind === 'bars' ? bars(b)
    : b.kind === 'sign' ? sign(b, ui) : b.kind === 'qr' ? qr(b, ui) : langs(b);
  return `<div class="bk bk-${b.kind}" data-bk="${b.kind}">${head ? `<h3 class="bk-h">${esc(b.title)}</h3>` : ''}${b.intro ? `<p class="bk-intro">${esc(b.intro)}</p>` : ''}${body}</div>`;
}

export const blocksHtml = (list: RBlock[], ui: BlockUi) => list.map((b) => blockHtml(b, ui)).join('');

// ---------------------------------------------------------------------------------------------------------------
// Behaviour, in the browser.

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
/** A block counts as « in front » when half of it is on screen (keys like A / Z / E go to it). */
const inFront = (el: Element) => { const r = el.getBoundingClientRect(); const h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0); return h > Math.min(r.height, innerHeight) * 0.5; };
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

function initSteps(st: HTMLElement) {
  const n = Number(st.dataset.n);
  const loop = st.classList.contains('st-loop') || st.classList.contains('st-tv');
  const figs = [...st.querySelectorAll<HTMLElement>('.st-shot')];
  const nums = [...st.querySelectorAll<HTMLButtonElement>('.st-n')];
  const count = st.querySelector('[data-st-count]')!;
  const prev = st.querySelector<HTMLButtonElement>('[data-st-prev]')!;
  const next = st.querySelector<HTMLButtonElement>('[data-st-next]')!;
  let at = 0;
  let seen = false;
  const playAt = () => figs.forEach((f, k) => {
    const v = f.querySelector('video');
    if (!v) return;
    if (k === at && seen && !reduced()) v.play().catch(() => {});
    else v.pause();
  });
  const go = (k: number) => {
    at = loop ? (k + n) % n : Math.max(0, Math.min(n - 1, k));
    figs.forEach((f, i) => { f.classList.toggle('on', i === at); f.toggleAttribute('aria-hidden', i !== at); });
    nums.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === at)); b.classList.toggle('done', i < at); });
    count.textContent = `${at + 1} / ${n}`;
    if (!loop) { prev.disabled = at === 0; next.disabled = at === n - 1; }
    playAt();
  };
  nums.forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.k))));
  prev.addEventListener('click', () => go(at - 1));
  next.addEventListener('click', () => go(at + 1));
  // the TV screen and every step strip answer the arrows (and OK = next), like a remote
  st.querySelector('.st-stage')!.addEventListener('keydown', (e) => {
    const k = (e as KeyboardEvent).key;
    if (k === 'ArrowRight' || k === 'Enter' || k === ' ') { e.preventDefault(); go(at + 1); }
    else if (k === 'ArrowLeft') { e.preventDefault(); go(at - 1); }
  });
  if (figs.some((f) => f.querySelector('video'))) {
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; playAt(); }, { threshold: 0.4 }).observe(st);
    if (reduced()) st.querySelectorAll('video').forEach((v) => (v.controls = true));
  }
  go(0);
}

function initRoles(rl: HTMLElement) {
  const tabs = [...rl.querySelectorAll<HTMLButtonElement>('.rl-card')];
  const panels = [...rl.querySelectorAll<HTMLElement>('.rl-panel')];
  const pick = (k: number, focus = false) => {
    tabs.forEach((t, i) => { t.setAttribute('aria-selected', String(i === k)); t.tabIndex = i === k ? 0 : -1; });
    panels.forEach((p, i) => { p.hidden = i !== k; p.classList.toggle('on', i === k); });
    if (focus) tabs[k].focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(i));
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (d) { e.preventDefault(); pick((i + d + tabs.length) % tabs.length, true); }
    });
  });
}

function initCompare(c: HTMLElement) {
  const input = c.querySelector<HTMLInputElement>('.cmp-in')!;
  input.addEventListener('input', () => c.style.setProperty('--x', `${input.value}%`));
}

function initToggle(c: HTMLElement) {
  const btns = [...c.querySelectorAll<HTMLButtonElement>('.cmp-sw button')];
  const imgs = [...c.querySelectorAll<HTMLImageElement>('.cmp-pics img')];
  btns.forEach((b, i) => b.addEventListener('click', () => {
    btns.forEach((x, j) => x.setAttribute('aria-pressed', String(i === j)));
    imgs.forEach((im, j) => im.classList.toggle('on', i === j));
  }));
}

function initHotspots(hs: HTMLElement) {
  const out = hs.querySelector<HTMLElement>('[data-hs-out]')!;
  const done = hs.querySelector<HTMLElement>('[data-hs-done]');
  const spots = [...hs.querySelectorAll<HTMLButtonElement>('.hs-spot')];
  const quiz = hs.classList.contains('hs-quiz');
  const say = (s: HTMLElement) => {
    out.replaceChildren();
    const b = document.createElement('b'); b.textContent = s.dataset.t ?? '';
    const p = document.createElement('p'); p.textContent = s.dataset.x ?? '';
    out.append(b, p);
  };
  spots.forEach((s) => s.addEventListener('click', () => {
    say(s);
    if (!quiz) { s.classList.add('seen'); spots.forEach((x) => x.classList.toggle('cur', x === s)); return; }
    if (s.hasAttribute('data-ok')) {
      s.classList.add('ok');
      hs.classList.add('solved');
      if (done) done.hidden = false;
    } else {
      s.classList.remove('no');
      void s.offsetWidth;
      s.classList.add('no');
    }
  }));
  const keyed = spots.filter((s) => s.dataset.key);
  if (keyed.length) {
    addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target) || !hs.isConnected || !inFront(hs)) return;
      const s = keyed.find((x) => x.dataset.key === e.key.toLowerCase());
      if (s) { e.preventDefault(); s.click(); s.focus({ preventScroll: true }); }
    });
  }
}

function initSign(sg: HTMLElement) {
  const canvas = sg.querySelector('canvas')!;
  const ok = sg.querySelector<HTMLButtonElement>('[data-sg-ok]')!;
  const done = sg.querySelector<HTMLElement>('[data-sg-done]')!;
  const ctx = canvas.getContext('2d')!;
  let ink = 0;
  let last: [number, number] | null = null;
  const fit = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = getComputedStyle(canvas).color;
    ink = 0; ok.disabled = true;
  };
  const at = (e: PointerEvent): [number, number] => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); last = at(e); sg.classList.add('inked'); done.hidden = true; });
  canvas.addEventListener('pointermove', (e) => {
    if (!last) return;
    const p = at(e);
    ctx.beginPath(); ctx.moveTo(...last); ctx.lineTo(...p); ctx.stroke();
    ink += Math.hypot(p[0] - last[0], p[1] - last[1]);
    last = p;
    ok.disabled = ink < 40;
  });
  const up = () => { last = null; };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  sg.querySelector('[data-sg-clear]')!.addEventListener('click', () => { ctx.clearRect(0, 0, canvas.width, canvas.height); ink = 0; ok.disabled = true; done.hidden = true; sg.classList.remove('inked', 'signed'); });
  ok.addEventListener('click', () => { done.hidden = false; sg.classList.add('signed'); });
  new ResizeObserver(() => { if (!ink) fit(); }).observe(canvas);
}

/** Makes every block under `root` work (safe to call once per root). */
export function initBlocks(root: ParentNode) {
  root.querySelectorAll<HTMLElement>('[data-st]').forEach(initSteps);
  root.querySelectorAll<HTMLElement>('[data-rl]').forEach(initRoles);
  root.querySelectorAll<HTMLElement>('[data-cmp]').forEach(initCompare);
  root.querySelectorAll<HTMLElement>('[data-cmp-tog]').forEach(initToggle);
  root.querySelectorAll<HTMLElement>('[data-hs]').forEach(initHotspots);
  root.querySelectorAll<HTMLElement>('[data-sg]').forEach(initSign);
  const brs = root.querySelectorAll<HTMLElement>('[data-br]');
  if (brs.length) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.3 });
    brs.forEach((b) => (reduced() ? b.classList.add('in') : io.observe(b)));
  }
}
