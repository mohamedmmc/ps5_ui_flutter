// Aero, shared by Vista and 7: the glass orb of the Start button, the icons redrawn the Vista way (deeper, glossier,
// three-quarter views), and the version's logo. Drawn in SVG; the version's real files (real.ts) win where they exist.
import { flagSvg } from '../icons';
import { real } from '../real';

type Stop = [number, string];
const lg = (id: string, x1: number, y1: number, x2: number, y2: number, stops: Stop[]) =>
  `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" gradientUnits="userSpaceOnUse">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const rg = (id: string, cx: number, cy: number, r: number, stops: Stop[], fx = cx, fy = cy) =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}" fx="${fx}" fy="${fy}" gradientUnits="userSpaceOnUse">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</radialGradient>`;
const svg = (defs: string, body: string, vb = '0 0 48 48') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"><defs>${defs}</defs>${body}</svg>`;

/** The Start orb: a glass pearl, the flag inside. `tint`: Vista's is black glass, 7's a deep blue one. */
export function orbSvg(id: string, tint: 'black' | 'blue') {
  // the real orb, in its three states (normal, hover, pressed), cross-faded by the CSS
  const L = real()?.logos;
  if (L?.orb) return `<span class="w-orb w-orb-real" aria-hidden="true">${[L.orb, L.orbHover, L.orbPressed].map((u, i) => u ? `<img class="o${i}" src="${u}" alt="" draggable="false">` : '').join('')}</span>`;
  const p = (k: string) => `${id}${k}`;
  const [a, b, c] = tint === 'black' ? ['#5d7a96', '#14202c', '#020406'] : ['#7fc3f0', '#1b5d9c', '#062a52'];
  return `<svg class="w-orb" viewBox="0 0 64 64" aria-hidden="true"><defs>
    ${rg(p('o'), 32, 40, 34, [[0, a], [0.55, b], [1, c]], 32, 52)}
    ${lg(p('g'), 0, 6, 0, 32, [[0, 'rgba(255,255,255,.85)'], [1, 'rgba(255,255,255,0)']])}
    ${rg(p('h'), 32, 54, 20, [[0, 'rgba(120,220,255,.75)'], [1, 'rgba(120,220,255,0)']])}
  </defs>
  <circle cx="32" cy="32" r="29.5" fill="url(#${p('o')})" stroke="rgba(0,0,0,.65)" stroke-width="1.4"/>
  <circle cx="32" cy="32" r="28" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="1"/>
  <ellipse cx="32" cy="52" rx="18" ry="9" fill="url(#${p('h')})"/>
  <g transform="translate(15.5 16.5) scale(.33)">${flagSvg(p('f'), '').replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</g>
  <path d="M7 30C8 15 19 5.5 32 5.5S56 15 57 30C49 25 41 23.5 32 23.5S15 25 7 30z" fill="url(#${p('g')})" opacity=".7"/>
  </svg>`;
}

/** « Windows » and the version's word, as on the boxes of the time (Vista: a thin wordmark; 7: « 7 » in a heavier cut). */
export function aeroBrand(id: string, word: string, sub: string, cls = '') {
  // the real wordmark, its text turned white for the dark screens it sits on
  const logo = real()?.logos.wordmarkLight;
  if (logo) return `<div class="w-brand w-brand-real ${cls}"><img class="w-brand-img" src="${logo}" alt="Windows ${word}" draggable="false">${sub ? `<em>${sub}</em>` : ''}</div>`;
  return `<div class="w-brand ${cls}">${flagSvg(id, 'w-brand-flag')}<div class="w-brand-w"><b>Windows<span>${word}</span></b>${sub ? `<em>${sub}</em>` : ''}</div></div>`;
}

const folderBack = lg('vfb', 0, 8, 0, 42, [[0, '#e7c66d'], [1, '#c99a2c']]);
const folderFront = lg('vff', 0, 18, 0, 44, [[0, '#fff3c4'], [0.5, '#f7d77a'], [1, '#e2ad3a']]);
/** Vista's folder: open, deeper, a sheet of paper peeking out, a bright edge on the flap. */
const folder = (extra = '', defs = '') =>
  svg(folderBack + folderFront + lg('vfp', 0, 6, 0, 30, [[0, '#ffffff'], [1, '#dfe6ef']]) + defs,
    `<path d="M3 9.5h14l3.5 3.5H44a1.5 1.5 0 0 1 1.5 1.5V40H3z" fill="url(#vfb)" stroke="#a87a1e" stroke-width=".7"/>
     <path d="M9 12h30v20H9z" fill="url(#vfp)" stroke="#b9c3d0" stroke-width=".6"/>${extra}
     <path d="M1.5 20.5h45l-3.2 21a2 2 0 0 1-2 1.6H6.7a2 2 0 0 1-2-1.6z" fill="url(#vff)" stroke="#b5841f" stroke-width=".7"/>
     <path d="M3 22.2h42" stroke="#fffbe8" stroke-width="1.2" opacity=".9"/><path d="M5 40.5h38" stroke="#c4902b" stroke-width=".8" opacity=".6"/>`);

/** Icons of Vista and 7 (the same family), over XP's. */
export const AERO_ICONS: Record<string, string> = {
  folder: folder(),
  docs: folder('<path d="M13 16h20M13 19h20M13 22h16M13 25h18" stroke="#6c8fc7" stroke-width="1.1"/>'),
  projects: folder(`<rect x="13" y="13.5" width="22" height="14" rx="2" fill="url(#vpj)" stroke="#123f86" stroke-width=".7"/><path d="M21.5 16.5v8l7-4z" fill="#fff"/>`, lg('vpj', 0, 13, 0, 28, [[0, '#5aa2ff'], [1, '#1648b0']])),
  pictures: folder(`<rect x="12" y="13" width="24" height="16" fill="#fff" stroke="#9aa6b5" stroke-width=".7"/><rect x="14" y="15" width="20" height="12" fill="url(#vpic)"/><path d="M14 25l6-5 4 3 4-4 6 6v2H14z" fill="#4b8a2a"/>`, lg('vpic', 0, 15, 0, 27, [[0, '#3f8be0'], [1, '#bfe2ff']])),
  music: folder(`<path d="M20 14l12-2.5v12.5a3 3 0 1 1-2-2.8V15l-8 1.6v9.6a3 3 0 1 1-2-2.8z" fill="#2a63c9"/>`),
  recent: folder(`<circle cx="24" cy="20" r="7.5" fill="#fff" stroke="#3271d6" stroke-width="1.6"/><path d="M24 15.5V20l3 2" fill="none" stroke="#173f88" stroke-width="1.6" stroke-linecap="round"/>`),
  explorer: folder(`<circle cx="22" cy="19" r="5.6" fill="rgba(200,230,255,.6)" stroke="#2c5aa0" stroke-width="2"/><path d="M26 23l5 5" stroke="#2c5aa0" stroke-width="2.6" stroke-linecap="round"/>`),
  // Computer: a black glossy screen, the Aurora on it, a silver foot
  computer: svg(
    lg('vcb', 0, 5, 0, 36, [[0, '#4a4f57'], [0.12, '#1b1e23'], [1, '#05070a']]) + lg('vcs', 0, 8, 0, 31, [[0, '#0d4f6b'], [0.5, '#1d8f86'], [1, '#063a4c']]) + lg('vcf', 0, 36, 0, 44, [[0, '#e5e9ee'], [1, '#9aa4b0']]),
    `<rect x="3" y="5" width="42" height="31" rx="2.5" fill="url(#vcb)" stroke="#000" stroke-width=".6"/><rect x="6" y="8" width="36" height="23" fill="url(#vcs)"/>
     <path d="M6 24c8-10 18-12 36-8v2c-16-3-26-1-36 9z" fill="#7cf0c2" opacity=".55"/><path d="M6 19c10-7 22-8 36-6v1c-14-1-25 0-36 7z" fill="#b8fff0" opacity=".35"/>
     <path d="M6 8h36v8C30 12 16 12 6 17z" fill="#fff" opacity=".12"/><path d="M19 36h10l2 4H17z" fill="url(#vcf)"/><ellipse cx="24" cy="42" rx="12" ry="2.6" fill="url(#vcf)" stroke="#7d8793" stroke-width=".5"/>`,
  ),
  // The Recycle Bin: a glass basket, the three arrows, with or without papers
  bin: svg(
    lg('vbn', 8, 0, 40, 0, [[0, 'rgba(160,190,215,.55)'], [0.5, 'rgba(235,245,255,.35)'], [1, 'rgba(120,150,180,.6)']]),
    `<path d="M9 9h30l-3.2 33a2 2 0 0 1-2 1.8H14.2a2 2 0 0 1-2-1.8z" fill="url(#vbn)" stroke="#5f7f9f" stroke-width=".9"/><ellipse cx="24" cy="9" rx="15" ry="3.2" fill="rgba(210,230,250,.7)" stroke="#5f7f9f" stroke-width=".9"/>
     <path d="M20 23l3-4.5 3 4.5M27.5 27l2 3.5h-6M18 30.5h-2.5l2.5-4" fill="none" stroke="#2f9a3a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
     <path d="M13 12l2.6 29" stroke="#fff" stroke-width="1.2" opacity=".6"/>`,
  ),
  binFull: svg(
    lg('vbn2', 8, 0, 40, 0, [[0, 'rgba(160,190,215,.55)'], [0.5, 'rgba(235,245,255,.35)'], [1, 'rgba(120,150,180,.6)']]),
    `<path d="M14 9l4-6 8 3 6-2 3 6z" fill="#fff" stroke="#9aa6b5" stroke-width=".6"/><path d="M11 9l9-4 5 4 8-3 4 5z" fill="#eef3f8" stroke="#9aa6b5" stroke-width=".6"/>
     <path d="M9 9h30l-3.2 33a2 2 0 0 1-2 1.8H14.2a2 2 0 0 1-2-1.8z" fill="url(#vbn2)" stroke="#5f7f9f" stroke-width=".9"/><ellipse cx="24" cy="9" rx="15" ry="3.2" fill="rgba(210,230,250,.55)" stroke="#5f7f9f" stroke-width=".9"/>
     <path d="M15 14h18l-1 9H16zM16 26h16l-1 9H17z" fill="#fff" opacity=".7"/>
     <path d="M20 23l3-4.5 3 4.5M27.5 27l2 3.5h-6M18 30.5h-2.5l2.5-4" fill="none" stroke="#2f9a3a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  // the round power button of the Start menu
  power: svg(
    rg('vpw', 24, 18, 24, [[0, '#ff9b85'], [0.5, '#d8361c'], [1, '#7c1206']], 24, 10),
    `<circle cx="24" cy="24" r="20" fill="url(#vpw)" stroke="#5c0c02" stroke-width="1"/><path d="M8 22c2-10 9-15 16-15s14 5 16 15c-5-3-10-4-16-4s-11 1-16 4z" fill="#fff" opacity=".35"/>
     <path d="M17.5 17.5a9.5 9.5 0 1 0 13 0" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><path d="M24 12v12" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>`,
  ),
  restart: svg(
    rg('vrs', 24, 18, 24, [[0, '#9fe08a'], [0.5, '#3a9a24'], [1, '#14540a']], 24, 10),
    `<circle cx="24" cy="24" r="20" fill="url(#vrs)" stroke="#0c3a06"/><path d="M8 22c2-10 9-15 16-15s14 5 16 15c-5-3-10-4-16-4s-11 1-16 4z" fill="#fff" opacity=".3"/>
     <path d="M32 18a10 10 0 1 0 1.5 9" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><path d="M34 11v8h-8" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  standby: svg(
    rg('vsb', 24, 18, 24, [[0, '#ffe08a'], [0.5, '#e39b12'], [1, '#7a4a02']], 24, 10),
    `<circle cx="24" cy="24" r="20" fill="url(#vsb)" stroke="#5a3602"/><path d="M8 22c2-10 9-15 16-15s14 5 16 15c-5-3-10-4-16-4s-11 1-16 4z" fill="#fff" opacity=".3"/><path d="M28 14a10 10 0 1 0 6 16 8 8 0 0 1-6-16z" fill="#fff"/>`,
  ),
  logoff: svg(
    lg('vlo', 0, 6, 0, 42, [[0, '#ffd77a'], [1, '#d9880e']]),
    `<rect x="11" y="18" width="26" height="22" rx="3" fill="url(#vlo)" stroke="#8a5a06"/><path d="M16 18v-5a8 8 0 0 1 16 0v5" fill="none" stroke="#9aa6b5" stroke-width="3.4"/><circle cx="24" cy="27" r="3" fill="#6b4504"/><path d="M24 29v5" stroke="#6b4504" stroke-width="2.4"/>`,
  ),
  search: svg(
    rg('vse', 20, 16, 14, [[0, '#ffffff'], [0.6, '#cfe8ff'], [1, '#7fb6ea']]),
    `<circle cx="20" cy="20" r="12" fill="url(#vse)" stroke="#3a5f8f" stroke-width="2.6"/><path d="M14 15a8 8 0 0 1 8-3" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M29 29l11 11" stroke="#3a3f47" stroke-width="5.4" stroke-linecap="round"/>`,
  ),
  help: svg(
    rg('vhl', 24, 18, 24, [[0, '#9fd2ff'], [0.55, '#2a72d8'], [1, '#0b3a8a']], 24, 10),
    `<circle cx="24" cy="24" r="20" fill="url(#vhl)" stroke="#08306e"/><path d="M8 22c2-10 9-15 16-15s14 5 16 15c-5-3-10-4-16-4s-11 1-16 4z" fill="#fff" opacity=".3"/><path d="M18.5 19a5.5 5.5 0 1 1 7.8 5c-1.6.8-2.3 1.8-2.3 3.5v1" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><circle cx="24" cy="34" r="2.2" fill="#fff"/>`,
  ),
  // Control Panel: a screen with a chart and sliders
  control: svg(
    lg('vcp', 0, 6, 0, 40, [[0, '#6fb8ff'], [1, '#1a56b8']]) + lg('vcq', 0, 10, 0, 30, [[0, '#ffffff'], [1, '#dbe8f7']]),
    `<rect x="4" y="7" width="40" height="32" rx="3" fill="url(#vcp)" stroke="#123f86"/><rect x="7" y="10" width="34" height="22" rx="1.5" fill="url(#vcq)"/><path d="M10 28l7-8 5 4 7-9 9 8" fill="none" stroke="#2f9a3a" stroke-width="2.2" stroke-linejoin="round"/><rect x="10" y="34" width="10" height="2.4" rx="1.2" fill="#e8f2ff"/><rect x="24" y="34" width="14" height="2.4" rx="1.2" fill="#e8f2ff"/>`,
  ),
  drive: svg(
    lg('vdr', 0, 14, 0, 36, [[0, '#f4f6f8'], [0.5, '#c7ced6'], [1, '#8b95a1']]),
    `<path d="M6 18l4-6h28l4 6v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" fill="url(#vdr)" stroke="#5d6772"/><path d="M6 18h36" stroke="#fff" stroke-width="1.2"/><rect x="31" y="25" width="7" height="3" rx="1.5" fill="#4ad36a"/><g transform="translate(10 22) scale(.11)">${flagSvg('vdrf', '').replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</g>`,
  ),
  users: svg(
    rg('vus', 24, 16, 22, [[0, '#ffffff'], [1, '#c9d7ea']]) + lg('vub', 0, 24, 0, 44, [[0, '#4f93e6'], [1, '#1a4b9c']]),
    `<rect x="5" y="5" width="38" height="38" rx="5" fill="url(#vus)" stroke="#8ea4c2"/><circle cx="24" cy="19" r="7" fill="#f2c9a0" stroke="#b88860"/><path d="M11 40c1-8 6-12 13-12s12 4 13 12z" fill="url(#vub)"/>`,
  ),
};
