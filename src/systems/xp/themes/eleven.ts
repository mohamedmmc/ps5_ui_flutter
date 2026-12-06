// Windows 11, édition MMC (2021): Mica, rounded corners, the centred taskbar, the blue bloom, the lock screen.
// Wallpapers painted here in SVG, Fluent-style icons drawn here, sounds composed for this site (Web Audio).
import elevenCss from '../eleven.css?url';
import { tone } from '../../../scripts/sound';
import type { Theme } from '../theme';
import { svgBg } from '../theme';
import { winDate } from '../win';
import type { Strings } from '../strings';
import type { XData } from '../types';

type Stop = [number, string];
const lg = (id: string, x1: number, y1: number, x2: number, y2: number, stops: Stop[]) =>
  `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" gradientUnits="userSpaceOnUse">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const svg = (defs: string, body: string, vb = '0 0 48 48') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"><defs>${defs}</defs>${body}</svg>`;

/** The four panes, square and blue (the logo, the Start button). */
export function squares(id: string, cls = 'w11-logo') {
  return `<svg class="${cls}" viewBox="0 0 88 88" aria-hidden="true"><defs>${lg(`${id}a`, 0, 0, 88, 88, [[0, '#4cc2ff'], [0.55, '#0f78d4'], [1, '#0a5bb8']])}</defs>
    <rect x="0" y="0" width="42" height="42" rx="2.5" fill="url(#${id}a)"/><rect x="46" y="0" width="42" height="42" rx="2.5" fill="url(#${id}a)"/>
    <rect x="0" y="46" width="42" height="42" rx="2.5" fill="url(#${id}a)"/><rect x="46" y="46" width="42" height="42" rx="2.5" fill="url(#${id}a)"/></svg>`;
}

// « Floraison »: a flower of blue ribbons, folded in light, on a pale sky (and its night version).
const bloom = (dark: boolean) => {
  const petals = [...Array(9)].map((_, i) => {
    const a = i * 40 - 90;
    const back = i % 2 === 0;
    return `<g transform="rotate(${a} 800 520)"><path d="M800 520C850 440 990 380 1120 404C1040 432 960 470 880 540C850 560 822 548 800 520Z" fill="url(#${back ? 'pa' : 'pb'})" opacity="${back ? 0.95 : 0.9}"/><path d="M800 520C850 440 990 380 1120 404C1010 414 900 460 820 528Z" fill="url(#ph)" opacity=".55"/></g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">${dark ? '<stop offset="0" stop-color="#0d1f45"/><stop offset=".55" stop-color="#081633"/><stop offset="1" stop-color="#03081a"/>' : '<stop offset="0" stop-color="#dcecfb"/><stop offset=".55" stop-color="#b6d3f3"/><stop offset="1" stop-color="#8db6ea"/>'}</linearGradient>
  <linearGradient id="pa" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0638a6"/><stop offset=".6" stop-color="#1667e6"/><stop offset="1" stop-color="#58a8ff"/></linearGradient>
  <linearGradient id="pb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0a4fd0"/><stop offset=".55" stop-color="#3d8eff"/><stop offset="1" stop-color="#a8d6ff"/></linearGradient>
  <linearGradient id="ph" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".8"/></linearGradient>
  <radialGradient id="core" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#cfe8ff" stop-opacity=".9"/><stop offset="1" stop-color="#cfe8ff" stop-opacity="0"/></radialGradient>
  <filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="28"/></filter>
</defs>
<rect width="1600" height="1000" fill="url(#bg)"/>
<ellipse cx="820" cy="560" rx="330" ry="300" fill="${dark ? '#000' : '#2f5ca8'}" opacity="${dark ? 0.5 : 0.25}" filter="url(#sh)"/>
${petals}
<circle cx="800" cy="520" r="70" fill="url(#core)"/>
</svg>`;
};

const folderBack = lg('ffb', 0, 8, 0, 40, [[0, '#f5b301'], [1, '#e29a00']]);
const folderFront = lg('fff', 0, 16, 0, 42, [[0, '#ffd75e'], [1, '#fbc02d']]);
const folder = (extra = '', defs = '') =>
  svg(folderBack + folderFront + defs, `<path d="M4 10a2 2 0 0 1 2-2h11l4 4h21a2 2 0 0 1 2 2v24H4z" fill="url(#ffb)"/>${extra}<path d="M4 17a2 2 0 0 1 2-2h36a2 2 0 0 1 2 2v21a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="url(#fff)"/>`);
const badge = (inner: string) => `<g transform="translate(26 24)"><rect width="18" height="18" rx="4" fill="#fff" opacity=".96"/>${inner}</g>`;

/** Fluent icons: flat colour, soft gradients, rounded corners. */
const ICONS: Record<string, string> = {
  folder: folder(),
  docs: folder(badge('<path d="M5 4h6l3 3v8H5z" fill="#1a73e8"/><path d="M7 10h5M7 12.5h5" stroke="#fff" stroke-width="1.2"/>')),
  projects: folder(badge('<rect x="2.5" y="4" width="13" height="10" rx="2" fill="#0f6cbd"/><path d="M7.5 6.5v5l4-2.5z" fill="#fff"/>')),
  pictures: folder(badge('<rect x="2.5" y="3.5" width="13" height="11" rx="2" fill="#2aa0f0"/><path d="M2.5 12l4-4 3 3 2-2 4 4v.5a2 2 0 0 1-2 1h-9a2 2 0 0 1-2-1z" fill="#1d7a3a"/>')),
  music: folder(badge('<path d="M7 4l7-1.5v8.5a2.2 2.2 0 1 1-1.5-2V5l-4 .9v7.1a2.2 2.2 0 1 1-1.5-2z" fill="#e8590c"/>')),
  recent: folder(badge('<circle cx="9" cy="9" r="6" fill="#0f6cbd"/><path d="M9 5.5V9l2.5 1.5" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/>')),
  // File Explorer: the yellow folder with its blue band
  explorer: svg(folderBack + folderFront + lg('feb', 0, 22, 0, 30, [[0, '#2b88d8'], [1, '#0f5fb0']]),
    `<path d="M4 10a2 2 0 0 1 2-2h11l4 4h21a2 2 0 0 1 2 2v24H4z" fill="url(#ffb)"/><path d="M4 17a2 2 0 0 1 2-2h36a2 2 0 0 1 2 2v21a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="url(#fff)"/><rect x="4" y="22" width="40" height="7" fill="url(#feb)"/>`),
  computer: svg(lg('pcs', 0, 8, 0, 34, [[0, '#4cc2ff'], [1, '#0f6cbd']]),
    `<rect x="3" y="7" width="42" height="28" rx="3" fill="#2b2b2b"/><rect x="5" y="9" width="38" height="24" rx="1.5" fill="url(#pcs)"/><path d="M14 27c4-8 10-11 20-10-6 2-10 6-12 10z" fill="#fff" opacity=".45"/><rect x="19" y="35" width="10" height="4" fill="#9a9a9a"/><rect x="13" y="39" width="22" height="3" rx="1.5" fill="#c4c4c4"/>`),
  bin: svg(lg('rb', 0, 10, 0, 44, [[0, '#f4f7fb'], [1, '#c6d2e2']]),
    `<path d="M10 13h28l-2.6 28a3 3 0 0 1-3 2.7H15.6a3 3 0 0 1-3-2.7z" fill="url(#rb)" stroke="#8a9bb2" stroke-width=".8"/><rect x="7" y="9" width="34" height="5" rx="2.5" fill="#dfe6ef" stroke="#8a9bb2" stroke-width=".8"/><path d="M19 19v19M24 19v19M29 19v19" stroke="#9fb0c6" stroke-width="1.6" stroke-linecap="round"/>`),
  binFull: svg(lg('rb2', 0, 10, 0, 44, [[0, '#f4f7fb'], [1, '#c6d2e2']]),
    `<path d="M13 10l5-6 9 3 7-2 3 6z" fill="#fff" stroke="#9aa6b5" stroke-width=".6"/><path d="M10 13h28l-2.6 28a3 3 0 0 1-3 2.7H15.6a3 3 0 0 1-3-2.7z" fill="url(#rb2)" stroke="#8a9bb2" stroke-width=".8"/><rect x="7" y="9" width="34" height="5" rx="2.5" fill="#dfe6ef" stroke="#8a9bb2" stroke-width=".8"/><path d="M19 19v19M24 19v19M29 19v19" stroke="#9fb0c6" stroke-width="1.6" stroke-linecap="round"/>`),
  control: svg(lg('cpb', 0, 6, 0, 42, [[0, '#4cc2ff'], [1, '#0f6cbd']]),
    `<rect x="4" y="7" width="40" height="32" rx="4" fill="url(#cpb)"/><rect x="8" y="11" width="32" height="20" rx="2" fill="#fff"/><path d="M11 27l6-7 5 4 6-8 9 8" fill="none" stroke="#0f9d58" stroke-width="2" stroke-linejoin="round"/><rect x="10" y="34" width="12" height="2" rx="1" fill="#e6f3ff"/>`),
  settings: svg(lg('stg', 0, 4, 0, 44, [[0, '#8e9aaf'], [1, '#4a5568']]),
    `<path d="M24 4l4 1 1 5 4 2 4-3 3 3-3 4 2 4 5 1 1 4-1 4-5 1-2 4 3 4-3 3-4-3-4 2-1 5-4 1-4-1-1-5-4-2-4 3-3-3 3-4-2-4-5-1-1-4 1-4 5-1 2-4-3-4 3-3 4 3 4-2 1-5z" fill="url(#stg)"/><circle cx="24" cy="24" r="7" fill="#e8ecf2"/>`),
  drive: svg(lg('dv', 0, 14, 0, 36, [[0, '#e9edf2'], [1, '#a9b4c2']]),
    `<rect x="5" y="15" width="38" height="20" rx="4" fill="url(#dv)" stroke="#7c8899"/><rect x="31" y="28" width="7" height="2.4" rx="1.2" fill="#22c55e"/><g transform="translate(10 19) scale(.14)"><rect width="42" height="42" fill="#0f78d4"/><rect x="46" width="42" height="42" fill="#0f78d4"/><rect y="46" width="42" height="42" fill="#0f78d4"/><rect x="46" y="46" width="42" height="42" fill="#0f78d4"/></g>`),
  search: svg('', `<circle cx="20" cy="20" r="11" fill="none" stroke="#1f1f1f" stroke-width="3.4"/><path d="M28.5 28.5L40 40" stroke="#1f1f1f" stroke-width="3.8" stroke-linecap="round"/>`),
  power: svg('', `<path d="M16.5 14.5a12.5 12.5 0 1 0 15 0" fill="none" stroke="#1f1f1f" stroke-width="3.2" stroke-linecap="round"/><path d="M24 8v15" stroke="#1f1f1f" stroke-width="3.2" stroke-linecap="round"/>`),
  restart: svg('', `<path d="M34 16a12 12 0 1 0 2 11" fill="none" stroke="#1f1f1f" stroke-width="3.2" stroke-linecap="round"/><path d="M36 8v9h-9" fill="none" stroke="#1f1f1f" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`),
  standby: svg('', `<path d="M30 10a14 14 0 1 0 8 20 11 11 0 0 1-8-20z" fill="none" stroke="#1f1f1f" stroke-width="3" stroke-linejoin="round"/>`),
  logoff: svg('', `<path d="M20 10H12a2 2 0 0 0-2 2v24a2 2 0 0 0 2 2h8" fill="none" stroke="#1f1f1f" stroke-width="3" stroke-linecap="round"/><path d="M22 24h18M33 17l7 7-7 7" fill="none" stroke="#1f1f1f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`),
  help: svg(lg('hp', 0, 4, 0, 44, [[0, '#4cc2ff'], [1, '#0f6cbd']]), `<circle cx="24" cy="24" r="20" fill="url(#hp)"/><path d="M18.5 19a5.5 5.5 0 1 1 7.8 5c-1.6.8-2.3 1.8-2.3 3.5v1" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><circle cx="24" cy="34" r="2.2" fill="#fff"/>`),
  users: svg(lg('us', 0, 4, 0, 44, [[0, '#4cc2ff'], [1, '#0f6cbd']]), `<circle cx="24" cy="24" r="20" fill="url(#us)"/><circle cx="24" cy="19" r="6.5" fill="#fff"/><path d="M12 36c2-6 6.5-9 12-9s10 3 12 9" fill="#fff"/>`),
  // Microsoft Edge, redrawn: a wave curling into a ring, blue to green
  ie: svg(lg('ed1', 6, 40, 42, 8, [[0, '#0c59a4'], [1, '#114a8b']]) + lg('ed2', 8, 10, 40, 40, [[0, '#35c1f1'], [0.5, '#1fa2e8'], [1, '#2ecc71']]),
    `<path d="M41 32c-3 6-9.5 10-17 10C13 42 6 34 6 25c4 7 11 9 17 9 8 0 13-3 18-2z" fill="url(#ed1)"/><path d="M6 25C6 14 14 6 25 6c10 0 17 7 17 15 0 6-5 9-11 9-4 0-7-1-7-4 0-1 1-2 1-4 0-4-4-7-9-7-6 0-10 5-10 10z" fill="url(#ed2)"/>`),
  update: svg(lg('wu', 0, 4, 0, 44, [[0, '#4cc2ff'], [1, '#0f6cbd']]), `<circle cx="24" cy="24" r="20" fill="url(#wu)"/><path d="M32 18a9.5 9.5 0 0 0-16.5 1M16 30a9.5 9.5 0 0 0 16.5-1" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/><path d="M33 12v7h-7M15 36v-7h7" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`),
};

/** The lock screen: the picture, the time and the date in big white letters. A click, a key or a swipe up lifts it. */
function lock(root: HTMLElement, D: XData, _S: Strings) {
  return new Promise<void>((resolve) => {
    const el = document.createElement('div');
    el.className = 'w11-lock';
    el.setAttribute('role', 'button');
    el.tabIndex = 0;
    el.setAttribute('aria-label', D.lang === 'fr' ? 'Écran de verrouillage : cliquez pour vous connecter' : 'Lock screen: click to sign in');
    el.innerHTML = '<div class="w11-lock-bg"></div><div class="w11-lock-t"><b></b><span></span></div><p class="w11-lock-h"></p>';
    (el.querySelector('.w11-lock-h') as HTMLElement).textContent = D.lang === 'fr' ? 'Cliquez ou appuyez sur une touche pour vous connecter' : 'Click or press a key to sign in';
    const t = el.querySelector('.w11-lock-t b') as HTMLElement, d = el.querySelector('.w11-lock-t span') as HTMLElement;
    const fT = new Intl.DateTimeFormat(D.lang, { hour: '2-digit', minute: '2-digit' });
    const fD = new Intl.DateTimeFormat(D.lang, { weekday: 'long', day: 'numeric', month: 'long' });
    const tick = () => { const n = winDate(); t.textContent = fT.format(n); d.textContent = fD.format(n); };
    tick();
    const timer = setInterval(tick, 5000);
    root.appendChild(el);
    requestAnimationFrame(() => el.classList.add('in'));
    setTimeout(() => el.focus({ preventScroll: true }), 50);
    let y0 = 0, done = false;
    const lift = () => {
      if (done) return;
      done = true;
      clearInterval(timer);
      removeEventListener('keydown', key, true);
      el.classList.add('up');
      setTimeout(() => { el.remove(); resolve(); }, matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm') ? 10 : 420);
    };
    const key = (e: KeyboardEvent) => { if (e.key === 'Tab' || e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); lift(); };
    addEventListener('keydown', key, true);
    el.addEventListener('pointerdown', (e) => { y0 = e.clientY; });
    el.addEventListener('pointerup', (e) => { if (y0 - e.clientY > 40 || Math.abs(y0 - e.clientY) < 10) lift(); });
  });
}

export const theme: Theme = {
  css: [elevenCss],
  walls: {
    floraison: { css: svgBg(bloom(false), '#b6d3f3'), label: { fr: 'Floraison (Windows 11)', en: 'Bloom (Windows 11)' } },
    floraisonSombre: { css: svgBg(bloom(true), '#081633'), label: { fr: 'Floraison (sombre)', en: 'Bloom (dark)' } },
    brume: { css: 'linear-gradient(135deg, #dcecfb, #9fc3ef 55%, #6f9be0)', label: { fr: 'Brume (dégradé)', en: 'Mist (gradient)' } },
    nuit: { css: '#1b1b2f', label: { fr: 'Nuit unie', en: 'Solid night' } },
  },
  wall: 'floraison',
  icons: ICONS,
  brand: (id, S) => `<div class="w-brand w-brand-eleven">${squares(id, 'w-brand-sq')}<div class="w-brand-w"><b>Windows 11</b><em>${S.edition}</em></div></div>`,
  startFace: (id) => squares(id, 'w11-start'),
  // the logo, and under it the ring of dots that chase each other
  boot: () => `${squares('wb11', 'wb11-logo')}<div class="wb11-dots" aria-hidden="true">${'<i></i>'.repeat(5)}</div>`,
  sounds: {
    /** Start-up: an airy chord that breathes in, two light notes floating above it. */
    startup: () => {
      [174.6, 220, 261.6, 329.6].forEach((f, i) => tone(f, 3.2, { vol: 0.04, attack: 0.9, delay: i * 0.04, type: 'sine' }));
      [1046.5, 1568, 1318.5].forEach((f, i) => tone(f, 1.6, { vol: 0.026, attack: 0.04, delay: 0.6 + i * 0.2, type: 'sine' }));
    },
    shutdown: () => { [1318.5, 1046.5, 784].forEach((f, i) => tone(f, 1.1, { vol: 0.025, delay: i * 0.16, type: 'sine' })); [261.6, 174.6].forEach((f, i) => tone(f, 2, { vol: 0.035, attack: 0.3, delay: 0.2 + i * 0.05, type: 'sine' })); },
    logon: () => { [659.3, 987.8].forEach((f, i) => tone(f, 0.7, { vol: 0.03, delay: i * 0.08, type: 'sine', attack: 0.03 })); },
    ding: () => { tone(1174.7, 0.45, { vol: 0.04, type: 'sine' }); tone(1760, 0.5, { vol: 0.025, type: 'sine', delay: 0.09 }); },
    error: () => { tone(392, 0.32, { vol: 0.05, type: 'sine' }); tone(293.7, 0.4, { vol: 0.05, type: 'sine', delay: 0.11 }); },
    exclamation: () => { tone(987.8, 0.35, { vol: 0.04, type: 'sine' }); tone(740, 0.45, { vol: 0.035, type: 'sine', delay: 0.1 }); },
    click: () => tone(3000, 0.012, { vol: 0.018, type: 'sine' }),
    minimize: () => {}, restore: () => {},
  },
  lock,
};
