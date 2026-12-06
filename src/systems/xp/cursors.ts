// XP mouse pointers, redrawn: the arrow, the arrow with its hourglass (« working in background »), the hourglass,
// the hand. Plus the pointer trails and « show the pointer when I press CTRL », from Mouse settings.
import { getSet, onSet, zoom } from './settings';

const svgUrl = (s: string) => `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}")`;
const arrowPath = 'M1.5 1.5v17.2l4.3-4.2 3.3 7.4 3-1.4-3.2-7.1h6z';
const shadow = `<path d="${arrowPath}" transform="translate(1.4 1.4)" fill="rgba(0,0,0,.28)"/>`;
const arrow = (s: number) => `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 32 32">${shadow}<path d="${arrowPath}" fill="#fff" stroke="#000" stroke-width="1.1" stroke-linejoin="round"/></svg>`;
const glass = (x: number, y: number, k = 1) =>
  `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0h11v1.6h-1.2c0 3-3 3.6-3 5.4s3 2.4 3 5.4h1.2V14H0v-1.6h1.2c0-3 3-3.6 3-5.4s-3-2.4-3-5.4H0z" fill="#ffffff" stroke="#000" stroke-width=".8"/>
   <path d="M2.4 2.2h6.2c0 1.8-2.2 2.6-3.1 3.6-.9-1-3.1-1.8-3.1-3.6z" fill="#f2c94c"/><path d="M3 12.2c.4-2 2.5-2.6 2.5-3.6 0 1 2.1 1.6 2.5 3.6z" fill="#f2c94c"/>
   <path d="M0 0h11v1.6H0zM0 12.4h11V14H0z" fill="#2f5fbf"/></g>`;
const busy = (s: number) => `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 32 32">${shadow}<path d="${arrowPath}" fill="#fff" stroke="#000" stroke-width="1.1" stroke-linejoin="round"/>${glass(15, 14)}</svg>`;
const wait = (s: number) => `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 32 32">${glass(9, 6, 1.4)}</svg>`;
const hand = (s: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 32 32"><path d="M8 3.5c0-1.3 2.5-1.3 2.5 0V12l.4-2.4c.3-1.2 2.4-1.1 2.4.2l.1 2.6.5-1.8c.4-1.1 2.3-.9 2.3.4v2.4l.6-1.2c.6-1 2.2-.6 2.2.5v5.6c0 3-1.6 5.7-3.4 6.9H9.4C7.6 23.6 6 21 4.6 18.5l-1.9-3.4c-.6-1.1.9-2.2 1.9-1.2L8 17.2z" fill="#fff" stroke="#000" stroke-width="1.1" stroke-linejoin="round"/></svg>`;

function paintVars(root: HTMLElement) {
  const s = getSet().cursors === 'large' ? 48 : 32;
  root.style.setProperty('--cur-arrow', `${svgUrl(arrow(s))} 1 1, default`);
  root.style.setProperty('--cur-arrow-img', svgUrl(arrow(32)));
  root.style.setProperty('--cur-busy', `${svgUrl(busy(s))} 1 1, progress`);
  root.style.setProperty('--cur-wait', `${svgUrl(wait(s))} ${s / 2} ${s / 2}, wait`);
  root.style.setProperty('--cur-hand', `${svgUrl(hand(s))} ${Math.round(s * 0.28)} 2, pointer`);
}

/** The arrow with an hourglass while something opens (at least `ms`). */
let busyT = 0;
export function busyCursor(root: HTMLElement, ms = 600) {
  root.classList.add('xp-busy');
  clearTimeout(busyT);
  busyT = window.setTimeout(() => root.classList.remove('xp-busy'), ms);
}

export function initCursors(root: HTMLElement) {
  paintVars(root);
  onSet((_, ch) => { if ('cursors' in ch) paintVars(root); if ('trails' in ch) trails(); });

  // ---------- trails: copies of the arrow following the pointer ----------
  const layer = document.createElement('div');
  layer.className = 'xp-trails-cur';
  layer.setAttribute('aria-hidden', 'true');
  root.appendChild(layer);
  const hist: { x: number; y: number }[] = [];
  let raf = 0;
  let last = { x: -100, y: -100 };
  const imgs: HTMLElement[] = [];
  const trails = () => {
    const n = getSet().trails;
    layer.innerHTML = '';
    imgs.length = 0;
    cancelAnimationFrame(raf);
    if (!n || matchMedia('(hover: none)').matches) return;
    for (let i = 0; i < n; i++) {
      const e = document.createElement('i');
      e.style.opacity = String(0.75 - (i / n) * 0.6);
      layer.appendChild(e);
      imgs.push(e);
    }
    const tick = () => {
      hist.unshift({ ...last });
      hist.length = Math.min(hist.length, n * 4 + 1);
      imgs.forEach((e, i) => {
        const p = hist[(i + 1) * 4] ?? hist[hist.length - 1];
        const z = zoom();
        e.style.transform = `translate(${p.x / z}px, ${p.y / z}px)`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') last = { x: e.clientX, y: e.clientY }; }, { passive: true });
  trails();

  // ---------- Ctrl alone: circles closing in on the pointer ----------
  let ctrlAlone = false;
  addEventListener('keydown', (e) => { ctrlAlone = e.key === 'Control' && !e.repeat; });
  addEventListener('keyup', (e) => {
    if (e.key !== 'Control' || !ctrlAlone || !getSet().ctrlLocate) return;
    const z = zoom();
    const c = document.createElement('i');
    c.className = 'xp-locate';
    c.style.left = `${last.x / z}px`;
    c.style.top = `${last.y / z}px`;
    root.appendChild(c);
    setTimeout(() => c.remove(), 700);
  });
}
