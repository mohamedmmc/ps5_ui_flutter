// A capture over the whole window: double tap or wheel to zoom, drag to look around, then back to where it was opened.
import type { Shot } from '../types';
import { el, focusOn, icon, reduced, sharpen, t } from '../core/dom';
import { clamp } from '../core/math';
import { arrive, depart, still } from '../core/motion';
import { up } from '../core/route';

/** `close`: back into the picture it came out of, when there is one. */
export interface Lens { key(e: KeyboardEvent): void; close(into?: HTMLElement | null): void }
export function openLens(host: HTMLElement, shots: Shot[], first: number, from: HTMLElement | null): Lens {
  const box = el('section', { id: 'lens' }), many = shots.length > 1, s = t.lens;
  const tool = (id: string, say: string, glyph: string, cls = '') => `<button type="button" id="${id}" class="icon" aria-label="${say}" title="${say}">${icon(glyph, cls)}</button>`;
  box.setAttribute('aria-label', s.title);
  box.innerHTML = `<div class="glass"><img draggable="false" alt=""></div><p id="lensName" aria-live="polite"></p>
    <div class="lensTools">${tool('lensLess', s.less, 'less')}${tool('lensMore', s.more, 'more')}</div>
    ${many ? tool('lensPrev', s.prev, 'chevron', 'left') + tool('lensNext', s.next, 'chevron') : ''}
    <button type="button" id="lensClose" aria-label="${s.close}">${icon('x')}</button>`;
  host.append(box);
  const q = <E extends HTMLElement>(sel: string) => box.querySelector(sel) as E;
  const glass = q<HTMLElement>('.glass'), image = q<HTMLImageElement>('img'), less = q<HTMLButtonElement>('#lensLess'), more = q<HTMLButtonElement>('#lensMore');
  const fingers = new Map<number, { x: number; y: number }>();
  let at = first, k = 1, x = 0, y = 0, gap = 0, base = 1, last = 0, lastX = 0, lastY = 0, slid = false, startX = 0, startY = 0;
  const limit = () => Math.max(2.5, Math.min(6, (image.naturalWidth / (image.clientWidth || 1)) * 1.4));
  function place(glide = false) {
    const w = Math.max(0, (image.clientWidth * k - glass.clientWidth) / 2), h = Math.max(0, (image.clientHeight * k - glass.clientHeight) / 2);
    x = clamp(x, -w, w);
    y = clamp(y, -h, h);
    image.style.transition = glide && !reduced.matches ? 'transform .26s cubic-bezier(.2,.7,.3,1)' : 'none';
    image.style.transform = `translate(${x}px,${y}px) scale(${k})`;
    box.classList.toggle('near', k > 1.01);
    less.disabled = k <= 1.01;
    more.disabled = k >= limit() - 0.01;
  }
  /** Keeps the point under the finger or the pointer where it is. */
  function zoomTo(to: number, cx = glass.clientWidth / 2, cy = glass.clientHeight / 2, glide = true) {
    const next = clamp(to, 1, limit()), ox = cx - glass.clientWidth / 2, oy = cy - glass.clientHeight / 2;
    x = ox - ((ox - x) * next) / k;
    y = oy - ((oy - y) * next) / k;
    k = next;
    place(glide);
  }
  /** The large picture, laid on the small one of the page. */
  function on(small: HTMLElement | null | undefined) {
    const r = (small?.querySelector('img') ?? small)?.getBoundingClientRect(), ar = shots[at].ar;
    if (!r?.width) return { opacity: 0, scale: '.94' };
    const w = Math.min(innerWidth, innerHeight * ar), s = Math.max(r.width / w, (r.height * ar) / w);
    return { opacity: 0.2, translate: `${r.x + r.width / 2 - innerWidth / 2}px ${r.y + r.height / 2 - innerHeight / 2}px`, scale: String(s) };
  }
  function show(n: number, d = 0) {
    if (d) depart(image, { x: -d * 120 });
    at = (n + shots.length) % shots.length;
    k = 1;
    x = y = 0;
    const g = shots[at];
    sharpen(image, g, () => image.isConnected && shots[at] === g);
    q('#lensName').textContent = g.title + (many ? s.of(at + 1, shots.length) : '');
    place();
    if (d) arrive(image, { x: d * 160 });
  }
  const middle = () => { const [a, b] = [...fingers.values()]; return [(a.x + b.x) / 2, (a.y + b.y) / 2, Math.hypot(a.x - b.x, a.y - b.y)]; };
  glass.onpointerdown = (e) => {
    if (e.button) return;
    glass.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 1) { slid = false; startX = e.clientX; startY = e.clientY; }
    if (fingers.size === 2) { gap = middle()[2]; base = k; slid = true; }
  };
  glass.onpointermove = (e) => {
    const p = fingers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (fingers.size === 2) { const [cx, cy, d] = middle(); x += dx / 2; y += dy / 2; zoomTo((base * d) / gap, cx, cy, false); return; }
    if (Math.hypot(p.x - startX, p.y - startY) > 7) slid = true;
    if (k > 1.01) { x += dx; y += dy; place(); }
  };
  glass.onpointerup = glass.onpointercancel = (e) => {
    if (!fingers.delete(e.pointerId) || fingers.size || e.type !== 'pointerup') return;
    const dx = e.clientX - startX, dy = e.clientY - startY;
    if (slid) { if (k <= 1.01 && e.pointerType !== 'mouse' && Math.abs(dx) > 54 && Math.abs(dx) > 1.5 * Math.abs(dy) && many) show(at + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); return; }
    if (e.timeStamp - last < 330 && Math.hypot(e.clientX - lastX, e.clientY - lastY) < 34) { last = 0; zoomTo(k > 1.01 ? 1 : Math.min(limit(), 2.5), e.clientX, e.clientY); } else { last = e.timeStamp; lastX = e.clientX; lastY = e.clientY; }
  };
  glass.addEventListener('wheel', (e) => { e.preventDefault(); zoomTo(k * Math.exp(-e.deltaY * (e.ctrlKey ? 0.012 : 0.0022)), e.clientX, e.clientY, false); }, { passive: false });
  less.onclick = () => zoomTo(k / 1.6);
  more.onclick = () => zoomTo(k * 1.6);
  if (many) { q('#lensPrev').onclick = () => show(at - 1, -1); q('#lensNext').onclick = () => show(at + 1, 1); }
  q('#lensClose').onclick = () => up();
  const fitAgain = () => place();
  addEventListener('resize', fitAgain);
  show(first);
  focusOn(q('#lensClose'));
  if (!still()) {
    box.animate([{ offset: 0, backgroundColor: '#03040a00' }], { duration: 380 });
    image.animate([{ offset: 0, ...on(from) }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' });
    arrive(box.querySelectorAll(':scope>:not(.glass)'), { wait: 220, ms: 300, step: 0 });
  }
  return {
    key(e) {
      const d = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomTo(k * 1.6); } else if (e.key === '-') { e.preventDefault(); zoomTo(k / 1.6); } else if (d) {
        e.preventDefault();
        if (k > 1.01) { x += d[0] * 90; y += d[1] * 90; place(true); } else if (d[0] && many) show(at - d[0], -d[0]);
      }
    },
    close(into) {
      removeEventListener('resize', fitAgain);
      if (still() || into === undefined) { box.remove(); return; }
      box.inert = true;
      box.classList.add('gone');
      k = 1;
      x = y = 0;
      place(true);
      box.querySelectorAll(':scope>:not(.glass)').forEach((e) => e.animate([{ offset: 1, opacity: 0 }], { duration: 160, fill: 'forwards' }));
      box.animate([{ offset: 1, backgroundColor: '#03040a00' }], { duration: 340, fill: 'forwards' });
      image.animate([{ offset: 0.55, opacity: 1 }, { offset: 1, ...on(into), opacity: 0 }], { duration: 340, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' });
      setTimeout(() => box.remove(), 340);
    },
  };
}
