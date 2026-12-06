// Screen savers, as in Display Properties: 3D Pipes, Starfield, Mystify, 3D Text, a slide show of « Mes images »
// (the projects' screenshots) and the Windows XP logo. They start after the idle delay, any move or key stops them.
import { flagSvg } from '../icons';
import { getSet, onSet } from '../settings';
import type { Ctx } from '../types';

type Saver = (cv: HTMLCanvasElement, el: HTMLElement, ctx: Ctx) => () => void;

const pipes: Saver = (cv) => {
  const g = cv.getContext('2d')!;
  const W = cv.width, H = cv.height;
  const N = 14; // lattice
  const cell = Math.min(W, H) / N;
  const colors = ['#d94a3a', '#3a8fd9', '#e0b43a', '#3ab36a', '#b25ad9', '#d9d9d9', '#d9823a'];
  const proj = (x: number, y: number, z: number) => { const f = 900 / (900 + z * cell); return [W / 2 + (x - N / 2) * cell * f, H / 2 + (y - N / 2) * cell * f, f] as const; };
  let pipe = { x: 7, y: 7, z: 4, c: colors[0], d: 0 };
  let steps = 0, total = 0;
  const used = new Set<string>();
  const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const joint = (x: number, y: number, z: number, c: string) => {
    const [px, py, f] = proj(x, y, z);
    const r = cell * 0.32 * f;
    const gr = g.createRadialGradient(px - r / 3, py - r / 3, r / 6, px, py, r);
    gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, c); gr.addColorStop(1, '#111');
    g.fillStyle = gr; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill();
  };
  const seg = (a: number[], b: number[], c: string) => {
    const [x1, y1, f1] = proj(a[0], a[1], a[2]);
    const [x2, y2, f2] = proj(b[0], b[1], b[2]);
    const w = cell * 0.42 * (f1 + f2) / 2;
    g.lineCap = 'butt';
    g.strokeStyle = '#111'; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    g.strokeStyle = c; g.lineWidth = w * 0.8; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = w * 0.22; g.beginPath(); g.moveTo(x1 - w * 0.15, y1 - w * 0.15); g.lineTo(x2 - w * 0.15, y2 - w * 0.15); g.stroke();
  };
  const reset = (clear: boolean) => {
    if (clear) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); used.clear(); total = 0; }
    pipe = { x: 2 + Math.floor(Math.random() * (N - 4)), y: 2 + Math.floor(Math.random() * (N - 4)), z: Math.floor(Math.random() * 8), c: colors[Math.floor(Math.random() * colors.length)], d: Math.floor(Math.random() * 6) };
    steps = 0;
    joint(pipe.x, pipe.y, pipe.z, pipe.c);
  };
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  reset(false);
  const t = setInterval(() => {
    if (Math.random() < 0.25) pipe.d = Math.floor(Math.random() * 6);
    let [dx, dy, dz] = dirs[pipe.d];
    let nx = pipe.x + dx, ny = pipe.y + dy, nz = pipe.z + dz;
    let tries = 0;
    while ((nx < 0 || ny < 0 || nz < 0 || nx > N || ny > N || nz > 10 || used.has(`${nx},${ny},${nz}`)) && tries++ < 8) {
      pipe.d = Math.floor(Math.random() * 6);
      [dx, dy, dz] = dirs[pipe.d];
      nx = pipe.x + dx; ny = pipe.y + dy; nz = pipe.z + dz;
    }
    if (tries >= 8 || steps > 60) { reset(total > 420); return; }
    seg([pipe.x, pipe.y, pipe.z], [nx, ny, nz], pipe.c);
    if (Math.random() < 0.3) joint(nx, ny, nz, pipe.c);
    used.add(`${nx},${ny},${nz}`);
    pipe.x = nx; pipe.y = ny; pipe.z = nz;
    steps++; total++;
  }, 45);
  return () => clearInterval(t);
};

const stars: Saver = (cv) => {
  const g = cv.getContext('2d')!;
  const W = cv.width, H = cv.height;
  const S = Array.from({ length: 420 }, () => ({ x: (Math.random() - 0.5) * W, y: (Math.random() - 0.5) * H, z: Math.random() * W }));
  let raf = 0;
  const f = () => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    for (const s of S) {
      s.z -= 6;
      if (s.z <= 1) { s.x = (Math.random() - 0.5) * W; s.y = (Math.random() - 0.5) * H; s.z = W; }
      const k = 260 / s.z;
      const x = W / 2 + s.x * k, y = H / 2 + s.y * k;
      const r = Math.max(0.4, 2.2 - s.z / (W / 2));
      g.fillStyle = `rgba(255,255,255,${Math.min(1, 1.4 - s.z / W)})`;
      g.fillRect(x, y, r, r);
    }
    raf = requestAnimationFrame(f);
  };
  raf = requestAnimationFrame(f);
  return () => cancelAnimationFrame(raf);
};

const mystify: Saver = (cv) => {
  const g = cv.getContext('2d')!;
  const W = cv.width, H = cv.height;
  const shape = (c: string) => ({ c, p: Array.from({ length: 4 }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() * 2 + 1) * (Math.random() < 0.5 ? -1 : 1) * 2.2, vy: (Math.random() * 2 + 1) * (Math.random() < 0.5 ? -1 : 1) * 2.2 })), trail: [] as { x: number; y: number }[][] });
  const shapes = [shape('#3fa7ff'), shape('#ff4fd2')];
  let raf = 0, hue = 0;
  const f = () => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    hue = (hue + 0.3) % 360;
    shapes.forEach((s, k) => {
      for (const p of s.p) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx = -p.vx;
        if (p.y < 0 || p.y > H) p.vy = -p.vy;
      }
      s.trail.unshift(s.p.map((p) => ({ x: p.x, y: p.y })));
      s.trail.length = Math.min(s.trail.length, 8);
      s.trail.forEach((t, i) => {
        g.strokeStyle = `hsla(${(hue + k * 160) % 360}, 90%, 60%, ${1 - i / 8})`;
        g.lineWidth = 1.4;
        g.beginPath();
        t.forEach((p, j) => (j ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
        g.closePath();
        g.stroke();
      });
    });
    raf = requestAnimationFrame(f);
  };
  raf = requestAnimationFrame(f);
  return () => cancelAnimationFrame(raf);
};

const text3d: Saver = (_cv, el) => {
  const t = document.createElement('div');
  t.className = 'xsv-3d';
  t.textContent = getSet().saverText || 'MMC XP';
  el.appendChild(t);
  return () => t.remove();
};

const slides: Saver = (_cv, el, ctx) => {
  const imgs = ctx.D.projects.flatMap((p) => p.gallery.filter((g) => g.w > g.h).slice(0, 3).map((g) => g.src));
  const img = document.createElement('img');
  img.className = 'xsv-slide';
  img.alt = '';
  el.appendChild(img);
  let i = Math.floor(Math.random() * imgs.length);
  const next = () => { img.classList.remove('on'); setTimeout(() => { img.src = imgs[i++ % imgs.length]; img.onload = () => img.classList.add('on'); }, 600); };
  next();
  const t = setInterval(next, 6000);
  return () => clearInterval(t);
};

const xpLogo: Saver = (_cv, el) => {
  const logo = document.createElement('div');
  logo.className = 'xsaver-logo';
  logo.innerHTML = `${flagSvg('sv2', 'xsaver-flag')}<b>Windows<i>xp</i></b>`;
  el.appendChild(logo);
  const t = setInterval(() => {
    logo.classList.remove('on');
    setTimeout(() => { logo.style.left = `${15 + Math.random() * 70}%`; logo.style.top = `${15 + Math.random() * 70}%`; logo.classList.add('on'); }, 900);
  }, 7000);
  logo.style.left = '50%'; logo.style.top = '50%';
  requestAnimationFrame(() => logo.classList.add('on'));
  return () => clearInterval(t);
};

export const SAVERS: Record<string, Saver> = { pipes, stars, mystify, text3d, slides, xp: xpLogo };

let on = false;
export function screensaver(ctx: Ctx, which = getSet().saver) {
  if (on || which === 'none') return;
  const run = SAVERS[which] ?? xpLogo;
  on = true;
  const el = document.createElement('div');
  el.className = 'xsaver';
  el.tabIndex = -1;
  const cv = document.createElement('canvas');
  el.appendChild(cv);
  ctx.root.appendChild(el);
  cv.width = el.clientWidth;
  cv.height = el.clientHeight;
  el.focus();
  const stopRun = run(cv, el, ctx);
  const stop = () => {
    stopRun();
    el.remove();
    on = false;
    removeEventListener('pointermove', move);
    removeEventListener('keydown', stop);
  };
  let moves = 0;
  const move = () => { if (++moves > 3) stop(); };
  setTimeout(() => {
    addEventListener('pointermove', move);
    addEventListener('keydown', stop);
    el.addEventListener('pointerdown', stop);
  }, 400);
}

let idle = 0;
let started = false;
/** Start the screen saver after the delay set in Display Properties. */
export function startIdle(ctx: Ctx) {
  if (started) return;
  started = true;
  const reset = () => {
    clearTimeout(idle);
    const s = getSet();
    if (s.saver === 'none' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // a video or the music playing keeps the screen awake, as on a real PC
    if ([...ctx.root.querySelectorAll('video')].some((v) => !v.paused && !v.muted)) { idle = window.setTimeout(reset, 30000); return; }
    idle = window.setTimeout(() => screensaver(ctx), Math.max(1, s.saverWait) * 60000);
  };
  ['pointermove', 'pointerdown', 'keydown', 'wheel'].forEach((ev) => addEventListener(ev, reset, { passive: true }));
  onSet((_, ch) => { if ('saver' in ch || 'saverWait' in ch) reset(); });
  reset();
}
