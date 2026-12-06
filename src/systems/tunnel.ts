// The time tunnel, shared by every system. The screen opens into a tunnel and flies through the eras of the
// portfolio's systems (1995, 2005 XP, 2007 Vista, 2009 Windows 7, 2013, 2021 Windows 11 and the Mac, 2026 the console),
// forwards or backwards in time,
// with the project's icon waiting at the end. Polygons and big pixels in the past, glowing circles in the future.
// The first trip plays in full, the next ones are shorter; a click or a key skips to the arrival; in calm mode it is a
// plain fade. It resolves on a black screen, and the caller boots the system of the arrival year.
import './tunnel.css';
import { noise, tone } from '../scripts/sound';

/** `lv`: the look of the era (0 big pixels and polygons … 5 the console's glowing circles), `sides`: its rings (0: a circle). */
export const ERAS = [
  { year: 1995, res: '240p', h: 240, sides: 6, lv: 0 },
  { year: 2005, res: '480p', h: 480, sides: 10, lv: 1 },
  { year: 2007, res: '720p', h: 720, sides: 20, lv: 2 },
  { year: 2009, res: '720p', h: 720, sides: 28, lv: 2 },
  { year: 2013, res: '1080p', h: 1080, sides: 48, lv: 3 },
  { year: 2021, res: '4K', h: 2160, sides: 0, lv: 4 },
  { year: 2026, res: 'MMC', h: 2160, sides: 0, lv: 5 },
];
/** The era a year falls in (the last one that had begun). */
const eraOf = (y: number) => [...ERAS].reverse().find((e) => e.year <= y) ?? ERAS[0];

/** The colour of each system's arrival light: the Mac's violet, Vista's aurora, 7's sky, 11's bloom. */
export const TINTS: Record<string, string> = { mac: '178,120,255', vista: '120,220,200', seven: '120,190,255', eleven: '90,150,255' };

export type TunnelOpts = {
  from: number;
  to: number;
  /** The screen area the tunnel opens from (the emulator's screen, the system pill). */
  origin?: DOMRect | null;
  /** A picture waiting at the end of the tunnel (the project's icon). */
  icon?: string;
  /** What is left behind: it rushes past (forwards) or falls away (backwards). */
  behind?: Element[];
  sound?: boolean;
  /** Accessible name of the overlay. */
  label?: string;
  /** The colour of the arrival's light, as "r,g,b" (TINTS has one per system; by default white). */
  tint?: string;
};

const SEEN = 'mmc-tunnel';
const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');

export function timeTunnel(o: TunnelOpts): Promise<void> {
  return new Promise((resolve) => {
    const W = innerWidth, H = innerHeight;
    const el = document.createElement('div');
    el.className = 'tunnel';
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', o.label ?? `${o.from} → ${o.to}`);
    el.innerHTML = '<canvas></canvas><div class="tn-scan"></div><div class="tn-era"><b></b><span></span></div>';
    document.documentElement.appendChild(el);
    const done = () => { document.documentElement.style.background = '#000'; resolve(); };

    if (isCalm()) {
      el.classList.add('tn-calm');
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, fill: 'forwards' }).finished.then(done, done);
      return;
    }

    const back = o.to < o.from;
    const lo = Math.min(o.from, o.to), hi = Math.max(o.from, o.to);
    const stops = ERAS.filter((e) => e.year >= lo && e.year <= hi);
    // the trip always starts and ends on its own years (a clock set to 2015 lands on 2015, in the look of its era)
    if (!stops.some((e) => e.year === lo)) stops.unshift({ ...eraOf(lo), year: lo });
    if (!stops.some((e) => e.year === hi)) stops.push({ ...eraOf(hi), year: hi });
    if (back) stops.reverse();
    let full = true;
    try { full = localStorage.getItem(SEEN) !== '1'; localStorage.setItem(SEEN, '1'); } catch {}
    const ERA_S = full ? 0.6 : 0.3;
    const LIGHT = full ? 0.5 : 0.3, DARK = full ? 0.45 : 0.3;
    const END = stops.length * ERA_S;
    const sound = o.sound !== false;
    const tint = o.tint ?? '255,255,255';

    const cv = el.querySelector('canvas') as HTMLCanvasElement;
    const g = cv.getContext('2d')!;
    const scan = el.querySelector('.tn-scan') as HTMLElement;
    const label = el.querySelector('.tn-era') as HTMLElement;
    const eraB = label.querySelector('b') as HTMLElement;
    const eraS = label.querySelector('span') as HTMLElement;

    // the tunnel opens from its origin (or fades in), while what is left behind rushes past or falls away
    const r = o.origin ?? new DOMRect(W / 2, H / 2, 0, 0);
    const OPEN = full ? 1300 : 700;
    if (o.origin) {
      const clipFrom = `inset(${r.top}px ${W - r.right}px ${H - r.bottom}px ${r.left}px round ${Math.min(r.height / 2, 24)}px)`;
      el.animate([{ clipPath: clipFrom }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }], { duration: OPEN, easing: 'cubic-bezier(0.55, 0, 0.2, 1)', fill: 'forwards' });
    } else el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'forwards' });
    const ox = ((r.left + r.width / 2) / W) * 100, oy = ((r.top + r.height / 2) / H) * 100;
    for (const n of o.behind ?? []) {
      const h = n as HTMLElement;
      h.style.transformOrigin = `${ox}% ${oy}%`;
      h.animate([{ transform: 'none', filter: 'none' }, { transform: back ? 'scale(0.3)' : 'scale(4)', filter: 'blur(6px) brightness(0.6)' }], { duration: OPEN, easing: 'cubic-bezier(0.55, 0, 0.2, 1)', fill: 'forwards' });
    }

    // a rush of air, one note per era (rising forwards, falling backwards)
    if (sound) {
      const n = Math.round(END / 0.4) + 1;
      for (let i = 0; i < n; i++) noise(0.5, { vol: 0.025 + i * 0.006, freq: back ? 3700 - i * 380 : 300 + i * 420, q: 0.6, delay: i * (END / n) });
      const notes = [261.6, 329.6, 392, 523.3, 659.3, 784];
      stops.forEach((_, i) => tone((back ? [...notes].reverse() : notes)[i % notes.length], 0.5, { type: 'triangle', vol: 0.05, delay: i * ERA_S + 0.05 }));
    }

    // the icon at the end of the tunnel, drawn on the canvas so it gets the big pixels of the past
    let icon: HTMLImageElement | null = null;
    if (o.icon) { const im = new Image(); im.decoding = 'async'; im.onload = () => (icon = im); im.src = o.icon; }

    const dir = back ? -1 : 1;
    const stars = Array.from({ length: 260 }, () => ({ x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2, z: Math.random() * 3 + 0.2 }));
    const rings = Array.from({ length: 7 }, (_, i) => ({ z: 0.4 + i * 0.5 }));
    let t0 = performance.now();
    let era = -1;
    let level = 0;
    let sides = 6;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const setEra = (k: number) => {
      era = k;
      const e = stops[k];
      level = e.lv;
      sides = e.sides;
      const h = Math.min(e.h, Math.round(H * dpr));
      cv.height = h;
      cv.width = Math.round((h * W) / H);
      cv.style.imageRendering = level < 3 ? 'pixelated' : 'auto';
      eraB.textContent = String(e.year);
      eraS.textContent = e.res;
      label.animate([{ opacity: 0.2, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' });
      scan.style.opacity = String(Math.max(0, 0.5 - level * 0.14));
      el.dataset.era = String(level);
    };

    // a click or a key goes straight to the arrival
    const skip = (e: Event) => {
      if (e instanceof KeyboardEvent && (e.key === 'Tab' || e.metaKey || e.ctrlKey || e.altKey)) return;
      e.preventDefault();
      e.stopPropagation();
      const t = (performance.now() - t0) / 1000;
      if (t < END - LIGHT) t0 = performance.now() - (END - LIGHT) * 1000;
    };
    el.addEventListener('pointerdown', skip);
    addEventListener('keydown', skip, true);

    let last = t0;
    let boomed = false;
    const frame = (now: number) => {
      const t = (now - t0) / 1000;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const k = Math.min(stops.length - 1, Math.max(0, Math.floor(t / ERA_S)));
      if (k !== era) setEra(k);
      const w = cv.width, h = cv.height, u = h / 480; // u: one « 480p pixel »
      const pin = Math.min(1, t / (OPEN / 1000));
      const pe = 1 - Math.pow(1 - pin, 3);
      // the vanishing point travels from the origin to the centre of the display
      const cx = ((r.left + r.width / 2) * (1 - pe) + (W / 2) * pe) * (w / W);
      const cy = ((r.top + r.height / 2) * (1 - pe) + (H / 2) * pe) * (h / H);
      const speed = 0.6 + t * (full ? 1.4 : 2.6);
      // background: flat in the 90s and 2000s, a deep gradient later
      if (level < 2) { g.fillStyle = level === 0 ? '#000018' : '#00002a'; g.fillRect(0, 0, w, h); }
      else {
        const bg = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.7);
        bg.addColorStop(0, level >= 4 ? '#1a3cff' : '#10227a'); bg.addColorStop(0.35, '#071040'); bg.addColorStop(1, '#000');
        g.fillStyle = bg; g.fillRect(0, 0, w, h);
      }
      g.globalCompositeOperation = level >= 4 ? 'lighter' : 'source-over';
      // stars: dots, then streaks, then glowing streaks (flying in forwards, pulled back backwards)
      const f = h * 0.9;
      for (const s of stars) {
        const zPrev = s.z;
        s.z -= dt * speed * dir;
        if (s.z <= 0.05 || s.z > 3.4) { s.x = (Math.random() - 0.5) * 2; s.y = (Math.random() - 0.5) * 2; s.z = back ? 0.06 + Math.random() * 0.4 : 3.2; continue; }
        const px = cx + (s.x / s.z) * f, py = cy + (s.y / s.z) * f;
        if (px < 0 || px > w || py < 0 || py > h) continue;
        const b = Math.min(1, (3.4 - s.z) / 2.4);
        if (level < 1) { g.fillStyle = b > 0.5 ? '#fff' : '#7f7fff'; g.fillRect(Math.round(px), Math.round(py), Math.max(1, Math.round(u)), Math.max(1, Math.round(u))); }
        else {
          const qx = cx + (s.x / zPrev) * f, qy = cy + (s.y / zPrev) * f;
          g.strokeStyle = level >= 4 ? `rgba(150,190,255,${b})` : `rgba(255,255,255,${b})`;
          g.lineWidth = Math.max(1, u * (level >= 3 ? 1.6 : 1) * b * 1.5);
          g.beginPath(); g.moveTo(qx, qy); g.lineTo(px, py); g.stroke();
        }
      }
      // the rings of the tunnel: polygons in the past, perfect circles in the future
      for (const ring of rings) {
        ring.z -= dt * speed * 0.55 * dir;
        if (ring.z <= 0.12) ring.z += 3.5;
        if (ring.z > 3.62) ring.z -= 3.5;
        const rad = (0.55 / ring.z) * h * 0.5;
        if (rad > Math.max(w, h)) continue;
        const a = Math.min(1, (3.6 - ring.z) / 2) * 0.8;
        g.strokeStyle = level >= 4 ? `rgba(120,170,255,${a})` : level >= 2 ? `rgba(110,140,255,${a})` : `rgba(140,140,255,${a})`;
        g.lineWidth = Math.max(1, u * (level >= 3 ? 2 : 1.5));
        if (level >= 4) { g.shadowColor = '#4f7dff'; g.shadowBlur = 18 * u; }
        g.beginPath();
        if (sides) { for (let i = 0; i <= sides; i++) { const an = (i / sides) * Math.PI * 2 + ring.z; const x = cx + Math.cos(an) * rad, y = cy + Math.sin(an) * rad; if (i) g.lineTo(x, y); else g.moveTo(x, y); } }
        else g.arc(cx, cy, rad, 0, Math.PI * 2);
        g.stroke();
        g.shadowBlur = 0;
      }
      g.globalCompositeOperation = 'source-over';
      // the arrival waits at the end of the tunnel and gets sharper (or rougher) era after era
      const rr = (34 + Math.min(t, END) * 6) * u;
      if (icon) {
        const s = rr * 1.25;
        g.save();
        g.globalAlpha = 0.35 + 0.65 * Math.min(1, t / END);
        g.beginPath(); g.arc(cx, cy, rr * 0.86, 0, Math.PI * 2); g.clip();
        g.imageSmoothingEnabled = level >= 3;
        g.drawImage(icon, cx - s / 2, cy - s / 2, s, s);
        g.restore();
      }
      g.lineWidth = Math.max(1, 2.2 * u);
      g.strokeStyle = '#fff';
      if (level >= 3) { g.shadowColor = '#8fb0ff'; g.shadowBlur = 20 * u; }
      g.beginPath();
      if (sides) { for (let i = 0; i <= sides; i++) { const an = (i / sides) * Math.PI * 2; if (i) g.lineTo(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr); else g.moveTo(cx + rr, cy); } }
      else g.arc(cx, cy, rr, 0, Math.PI * 2);
      g.stroke();
      g.shadowBlur = 0;
      // the arrival: a light from the ring, then the dark in which the next system wakes up
      if (t > END - LIGHT) {
        if (!boomed && sound) { boomed = true; tone(65.4, 1.6, { type: 'sine', vol: 0.16, glide: 0.5 }); [523.3, 659.3, 784, 1046.5].forEach((f2, i) => tone(f2, 1.4, { type: 'triangle', vol: 0.03, delay: i * 0.05 })); }
        const k2 = Math.min(1, (t - (END - LIGHT)) / LIGHT);
        const light = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * (0.2 + k2));
        light.addColorStop(0, `rgba(255,255,255,${k2})`); light.addColorStop(0.3, `rgba(${tint},${k2 * 0.9})`); light.addColorStop(1, `rgba(${tint},0)`);
        g.fillStyle = light; g.fillRect(0, 0, w, h);
      }
      if (t > END) {
        const k3 = Math.min(1, (t - END) / DARK);
        g.fillStyle = `rgba(0,0,0,${k3})`; g.fillRect(0, 0, w, h);
        label.style.opacity = String(1 - k3);
        if (k3 >= 1) {
          el.removeEventListener('pointerdown', skip);
          removeEventListener('keydown', skip, true);
          done();
          return;
        }
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}
