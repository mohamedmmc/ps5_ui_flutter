// Windows XP icons, redrawn for this site in the Luna style (glossy, 3/4 view). No Microsoft file is used.
// Each icon is a standalone SVG served as a data: URI, so gradient ids never clash between copies.

/** The apple of the Hackintosh icon and boot loaders (the same outline the Mac's icons draw, kept here so the
 *  Windows chunk does not load the Mac's). */
export const APPLE = 'M50 27C44 23 36 20 28 21C12 23 4 36 4 52C4 72 16 94 28 96C35 97 40 93 50 93C60 93 65 97 72 96C82 94 90 80 94 70C84 65 78 56 79 46C80 38 85 32 90 29C84 22 76 20 70 21C62 21 56 24 50 27ZM50 22C49 12 56 4 66 2C67 12 60 20 50 22Z';

type Stop = [number, string];
const lg = (id: string, x1: number, y1: number, x2: number, y2: number, stops: Stop[]) =>
  `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" gradientUnits="userSpaceOnUse">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const rg = (id: string, cx: number, cy: number, r: number, stops: Stop[], fx = cx, fy = cy) =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}" fx="${fx}" fy="${fy}" gradientUnits="userSpaceOnUse">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</radialGradient>`;
const svg = (defs: string, body: string, vb = '0 0 48 48') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"><defs>${defs}</defs>${body}</svg>`;

const folderBack = lg('fb', 0, 10, 0, 40, [[0, '#f5d27a'], [1, '#dba43a']]);
const folderFront = lg('ff', 0, 17, 0, 41, [[0, '#ffeeb0'], [0.45, '#f9d778'], [1, '#e9b443']]);
const folder = (extra = '', extraDefs = '') =>
  svg(
    folderBack + folderFront + extraDefs,
    `<path d="M4 11.5h13.5l3 3H43a1.5 1.5 0 0 1 1.5 1.5V39H4z" fill="url(#fb)" stroke="#b8862a" stroke-width="0.8"/>${extra}<path d="M2.5 19.5h43l-2.6 20.2a1.5 1.5 0 0 1-1.5 1.3H6.4a1.5 1.5 0 0 1-1.5-1.3z" fill="url(#ff)" stroke="#c0902f" stroke-width="0.8"/><path d="M4 21h40" stroke="#fff6d4" stroke-width="1" opacity="0.8"/>`,
  );

const glossyTile = (id: string, a: string, b: string, glyph: string) =>
  svg(
    lg(`${id}g`, 0, 2, 0, 46, [[0, a], [1, b]]) + lg(`${id}s`, 0, 3, 0, 24, [[0, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']]),
    `<rect x="2" y="2" width="44" height="44" rx="7" fill="url(#${id}g)"/><path d="M3 9a6 6 0 0 1 6-6h30a6 6 0 0 1 6 6v9c-8 4-34 4-42 0z" fill="url(#${id}s)"/>${glyph}<rect x="2.5" y="2.5" width="43" height="43" rx="6.5" fill="none" stroke="rgba(255,255,255,.55)"/>`,
  );

/** An XP user-account picture: an illustrated scene on its own background (the white frame is drawn by the page). */
const scene = (id: string, bg: Stop[], body: string, defs = '') => svg(lg(`${id}bg`, 0, 0, 0, 48, bg) + defs, `<rect width="48" height="48" fill="url(#${id}bg)"/>${body}`);

const page = (body: string, defs = '') =>
  svg(
    lg('pg', 0, 4, 0, 44, [[0, '#ffffff'], [1, '#e4e8ee']]) + defs,
    `<path d="M10 3h20l9 9v32H10z" fill="url(#pg)" stroke="#8c99aa"/><path d="M30 3v9h9" fill="#dfe5ee" stroke="#8c99aa"/>${body}`,
  );

const R: Record<string, string> = {
  // Store badges, redrawn: a blue tile with an « A » of three strokes, and a four-colour play triangle.
  appstore: glossyTile('as', '#43c8ff', '#1569ee', '<path d="M24 11.5 15.5 32.5M24 11.5l8.5 21M13 26.5h22" stroke="#fff" stroke-width="3.6" stroke-linecap="round" fill="none"/>'),
  playstore: svg(
    lg('psb', 0, 2, 0, 46, [[0, '#ffffff'], [1, '#e8ecf2']]),
    '<rect x="2.5" y="2.5" width="43" height="43" rx="7" fill="url(#psb)" stroke="#aab3c2"/><path d="M14 10v28l14-14z" fill="#00b8f0"/><path d="M14 10l19 10.8L28 24z" fill="#00d26a"/><path d="M14 38l14-14 5 3.2z" fill="#ff3a4c"/><path d="M33 20.8 38 24l-5 3.2L28 24z" fill="#ffbf00"/>',
  ),
  computer: svg(
    lg('tw', 0, 6, 0, 42, [[0, '#f3f1e6'], [1, '#c9c3a8']]) + lg('bz', 0, 8, 0, 34, [[0, '#f6f4ea'], [1, '#cdc7ae']]) +
      lg('sk', 0, 12, 0, 29, [[0, '#1f5fd6'], [1, '#9cc8f5']]) + lg('hl', 0, 22, 0, 29, [[0, '#6cc23f'], [1, '#2f8a1f']]),
    `<rect x="25" y="7" width="18" height="34" rx="2" fill="url(#tw)" stroke="#8d876f"/><rect x="28" y="11" width="12" height="2" rx="1" fill="#a8a28a"/><rect x="28" y="15" width="12" height="2" rx="1" fill="#a8a28a"/><circle cx="34" cy="35" r="1.6" fill="#6dbb3f"/>
     <rect x="3" y="9" width="31" height="24" rx="2.5" fill="url(#bz)" stroke="#86806a"/><rect x="6" y="12" width="25" height="17.5" fill="url(#sk)"/><path d="M6 25c7-4.5 15-5.2 25-1.6v6.1H6z" fill="url(#hl)"/><path d="M6 12h25v3.5C22 13 14 13 6 16z" fill="#fff" opacity=".18"/>
     <path d="M14 33h9l2 5H12z" fill="#bdb79c" stroke="#86806a"/><rect x="9" y="38" width="19" height="3.2" rx="1.6" fill="#dcd7c1" stroke="#86806a"/>`,
  ),
  folder: folder(),
  docs: folder(
    `<g transform="rotate(-8 24 20)"><rect x="15" y="7" width="20" height="22" fill="#fff" stroke="#8c99aa"/><path d="M18 12h14M18 15h14M18 18h14M18 21h10" stroke="#5b86d6" stroke-width="1.2"/></g>`,
  ),
  // My Recent Documents: a page and a small clock on the folder
  recent: folder(
    `<g transform="rotate(-6 22 18)"><rect x="12" y="6" width="19" height="21" fill="#fff" stroke="#8c99aa"/><path d="M15 11h13M15 14h13M15 17h9" stroke="#5b86d6" stroke-width="1.2"/></g><circle cx="33" cy="22" r="8" fill="#fff" stroke="#2a64c9" stroke-width="2"/><path d="M33 17.5V22l3 2" fill="none" stroke="#1b448e" stroke-width="1.8" stroke-linecap="round"/>`,
  ),
  projects: folder(
    `<rect x="12" y="8" width="23" height="15" rx="2" fill="#2a64c9" stroke="#1b448e"/><path d="M21 11.5v8l7-4z" fill="#fff"/>`,
  ),
  pictures: folder(
    `<g transform="rotate(6 26 18)"><rect x="14" y="7" width="22" height="17" fill="#fff" stroke="#8c99aa"/><rect x="16" y="9" width="18" height="12" fill="#6aa9ec"/><path d="M16 21l6-6 4 4 3-3 5 5z" fill="#3f9a2c"/><circle cx="30" cy="12" r="1.8" fill="#ffe27a"/></g>`,
  ),
  music: folder(
    `<path d="M20 8l13-3v14a3.2 2.6 0 1 1-2-2.4V9.5L22 11.6V21a3.2 2.6 0 1 1-2-2.4z" fill="#2b5fd0" stroke="#173d8c" stroke-width=".6"/>`,
  ),
  bin: svg(
    lg('bn', 0, 10, 0, 44, [[0, '#eef4fb'], [1, '#a9bdd6']]) + lg('br', 0, 8, 0, 14, [[0, '#ffffff'], [1, '#b7c7dc']]),
    `<path d="M10 12h28l-3.3 30.5a2 2 0 0 1-2 1.5H15.3a2 2 0 0 1-2-1.5z" fill="url(#bn)" stroke="#61789a"/>
     <path d="M16 15l1.6 26M24 15v26M32 15l-1.6 26M12 21h24M12.7 28h22.6M13.4 35h21.2" stroke="#7d92b1" stroke-width=".9" fill="none"/>
     <ellipse cx="24" cy="12" rx="14.5" ry="3.6" fill="url(#br)" stroke="#61789a"/><ellipse cx="24" cy="12" rx="11.5" ry="2.2" fill="#8ea4c2"/>`,
  ),
  binFull: svg(
    lg('bn', 0, 10, 0, 44, [[0, '#eef4fb'], [1, '#a9bdd6']]) + lg('br', 0, 8, 0, 14, [[0, '#ffffff'], [1, '#b7c7dc']]),
    `<path d="M15 12l6-7 5 6 5-5 4 7z" fill="#fff" stroke="#8c99aa"/><path d="M17 11l3-4 3 4" fill="#f2d16b" stroke="#b8862a" stroke-width=".7"/>
     <path d="M10 12h28l-3.3 30.5a2 2 0 0 1-2 1.5H15.3a2 2 0 0 1-2-1.5z" fill="url(#bn)" stroke="#61789a"/>
     <path d="M16 15l1.6 26M24 15v26M32 15l-1.6 26M12 21h24M12.7 28h22.6M13.4 35h21.2" stroke="#7d92b1" stroke-width=".9" fill="none"/>
     <ellipse cx="24" cy="12" rx="14.5" ry="3.6" fill="none" stroke="#61789a"/>`,
  ),
  ie: svg(
    lg('ie', 0, 8, 0, 40, [[0, '#7fc4ff'], [0.5, '#1a7be6'], [1, '#0b4ab4']]) + lg('ir', 4, 0, 44, 0, [[0, '#f9d34a'], [0.6, '#f0a71a'], [1, '#d97c0a']]),
    `<path d="M24.5 8.5a15.5 15.5 0 1 0 14 21.8h-8.7a7.4 7.4 0 0 1-12.6-4.7h22.3A15.5 15.5 0 0 0 24.5 8.5zm-7.2 12.7a7.3 7.3 0 0 1 14.4 0z" fill="url(#ie)" stroke="#0a3f99" stroke-width=".6"/>
     <path d="M9.5 33.5C3 41 8.5 44.5 20 39c11-5.3 22.7-15.5 24.6-23.6C46 9 40.5 7.7 33.5 10.8" fill="none" stroke="url(#ir)" stroke-width="3.4" stroke-linecap="round"/>`,
  ),
  msn: svg(
    rg('mg', 30, 12, 8, [[0, '#b9f28a'], [1, '#3e9d21']]) + lg('mgb', 0, 20, 0, 40, [[0, '#7bd44b'], [1, '#2f7f17']]) +
      rg('mb', 18, 16, 8, [[0, '#9fd2ff'], [1, '#1d6ad6']]) + lg('mbb', 0, 24, 0, 44, [[0, '#5aa7f5'], [1, '#164fb0']]),
    `<circle cx="30" cy="12" r="6.5" fill="url(#mg)" stroke="#2c7716" stroke-width=".7"/><path d="M19 37c0-9 5-15 11-15s11 6 11 15z" fill="url(#mgb)" stroke="#2c7716" stroke-width=".7"/>
     <circle cx="18" cy="17" r="7" fill="url(#mb)" stroke="#164fb0" stroke-width=".7"/><path d="M6 43c0-10 5.5-16.5 12-16.5S30 33 30 43z" fill="url(#mbb)" stroke="#164fb0" stroke-width=".7"/>`,
  ),
  wmp: svg(
    rg('wo', 24, 24, 21, [[0.6, '#ffb13b'], [1, '#e2650b']]) + rg('wb', 20, 18, 16, [[0, '#8fd0ff'], [0.7, '#1b6bd8'], [1, '#0d3f9a']]),
    `<circle cx="24" cy="24" r="21" fill="url(#wo)" stroke="#b64e05" stroke-width=".8"/><circle cx="24" cy="24" r="14.5" fill="url(#wb)" stroke="#0d3f9a" stroke-width=".6"/><path d="M20 16.5v15l12-7.5z" fill="#fff"/><ellipse cx="22" cy="14" rx="9" ry="4" fill="#fff" opacity=".35"/>`,
  ),
  winamp: svg(
    lg('wa', 0, 3, 0, 45, [[0, '#4b4b55'], [1, '#121216']]) + lg('wl', 0, 6, 0, 42, [[0, '#fff36b'], [0.5, '#ffb21c'], [1, '#e86a00']]),
    `<rect x="3" y="3" width="42" height="42" rx="8" fill="url(#wa)" stroke="#000"/><path d="M27 6L12 27h9l-4 15 17-22h-9.5z" fill="url(#wl)" stroke="#7a3a00" stroke-width=".8" stroke-linejoin="round"/><path d="M5 10a6 6 0 0 1 6-5h26a6 6 0 0 1 6 5v4C33 18 15 18 5 14z" fill="#fff" opacity=".12"/>`,
  ),
  notepad: svg(
    lg('np', 0, 4, 0, 46, [[0, '#ffffff'], [1, '#dfe6ee']]) + lg('nt', 0, 4, 0, 12, [[0, '#6fa4f2'], [1, '#2357c2']]),
    `<rect x="9" y="6" width="30" height="38" rx="1.5" fill="url(#np)" stroke="#7c8ca3"/><rect x="9" y="6" width="30" height="7" fill="url(#nt)" stroke="#1d4aa8"/>
     <path d="M13 19h22M13 23h22M13 27h22M13 31h22M13 35h16" stroke="#9db5d9" stroke-width="1.1"/>${[14, 19, 24, 29, 34].map((x) => `<circle cx="${x}" cy="6" r="1.6" fill="none" stroke="#555" stroke-width="1"/>`).join('')}`,
  ),
  txt: page(`<path d="M14 17h20M14 21h20M14 25h20M14 29h20M14 33h14" stroke="#8fa3c0" stroke-width="1.2"/>`),
  pdf: page(
    `<rect x="7" y="27" width="26" height="11" rx="1.5" fill="#d42020"/><text x="20" y="35.6" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="8" fill="#fff">PDF</text><path d="M14 13h12M14 17h18M14 21h18" stroke="#9aa7b8" stroke-width="1.2"/>`,
  ),
  image: page(`<rect x="13" y="16" width="22" height="18" fill="#6aa9ec"/><path d="M13 34l7-8 5 5 4-4 6 7z" fill="#3f9a2c"/><circle cx="29" cy="21" r="2.4" fill="#ffe27a"/>`),
  video: page(`<rect x="13" y="17" width="22" height="16" rx="1.5" fill="#1b2433"/><path d="M21 20.5v9l7.5-4.5z" fill="#fff"/><path d="M13 19h22M13 31h22" stroke="#4b5a73" stroke-dasharray="2 2"/>`),
  cmd: svg(
    lg('ct', 0, 6, 0, 13, [[0, '#4a8af4'], [1, '#1446b8']]),
    `<rect x="3" y="7" width="42" height="34" rx="2" fill="#000" stroke="#5f6f87"/><rect x="3" y="7" width="42" height="6" fill="url(#ct)"/><text x="7" y="25" font-family="Consolas, Lucida Console, monospace" font-size="9" fill="#cfcfcf">C:\\&gt;_</text>`,
  ),
  control: svg(
    lg('cp', 0, 6, 0, 42, [[0, '#f8f8f4'], [1, '#c8cbd6']]),
    `<rect x="5" y="6" width="38" height="36" rx="3" fill="url(#cp)" stroke="#7a8296"/><circle cx="16" cy="18" r="6" fill="#3d7be0"/><circle cx="32" cy="18" r="6" fill="#4cae3a"/><circle cx="16" cy="32" r="6" fill="#f0a019"/><circle cx="32" cy="32" r="6" fill="#d9372c"/><path d="M5 12h38" stroke="#fff" opacity=".7"/>`,
  ),
  help: svg(
    lg('hb', 0, 4, 0, 44, [[0, '#5d9cf2'], [1, '#1a4fb4']]),
    `<path d="M8 6h28a3 3 0 0 1 3 3v33H11a3 3 0 0 1-3-3z" fill="url(#hb)" stroke="#123a8a"/><path d="M11 37h28v5H11a2.5 2.5 0 0 1 0-5z" fill="#f2f2f2" stroke="#123a8a"/><text x="23.5" y="29" text-anchor="middle" font-family="Trebuchet MS, Arial" font-weight="700" font-size="20" fill="#fff">?</text>`,
  ),
  search: svg(
    lg('sg', 0, 6, 0, 30, [[0, '#e8f4ff'], [1, '#9cc6ef']]),
    `<circle cx="20" cy="20" r="12.5" fill="url(#sg)" stroke="#3b5f8f" stroke-width="3"/><path d="M29 29l12 12" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/><ellipse cx="16" cy="15" rx="5" ry="3" fill="#fff" opacity=".8"/>`,
  ),
  run: svg(
    lg('rt', 0, 8, 0, 14, [[0, '#5b95f5'], [1, '#1f53c3']]),
    `<rect x="4" y="9" width="34" height="30" rx="2" fill="#fff" stroke="#4d6a96"/><rect x="4" y="9" width="34" height="6" fill="url(#rt)"/><path d="M26 25h14l-5-5m5 5l-5 5" stroke="#2f9a1d" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  logoff: svg(
    lg('lo', 0, 4, 0, 44, [[0, '#ffd45e'], [1, '#e48c0c']]),
    `<rect x="4" y="4" width="40" height="40" rx="6" fill="url(#lo)" stroke="#a85f04"/><circle cx="18" cy="24" r="6.5" fill="none" stroke="#fff" stroke-width="3.4"/><path d="M24 24h15M34 24v5M38 24v4" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>`,
  ),
  power: svg(
    lg('po', 0, 4, 0, 44, [[0, '#ff7b5c'], [1, '#c41f0c']]),
    `<rect x="4" y="4" width="40" height="40" rx="6" fill="url(#po)" stroke="#8e1405"/><path d="M17.5 16.5a11 11 0 1 0 13 0" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/><path d="M24 11v13" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/>`,
  ),
  restart: svg(
    lg('re', 0, 4, 0, 44, [[0, '#7ad35a'], [1, '#2e8a17']]),
    `<rect x="4" y="4" width="40" height="40" rx="6" fill="url(#re)" stroke="#1f6410"/><path d="M33 18a11 11 0 1 0 1.5 9" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/><path d="M35 10v9h-9" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  standby: svg(
    lg('sb', 0, 4, 0, 44, [[0, '#ffd45e'], [1, '#e48c0c']]),
    `<rect x="4" y="4" width="40" height="40" rx="6" fill="url(#sb)" stroke="#a85f04"/><path d="M28 13a12 12 0 1 0 8 18 10 10 0 0 1-8-18z" fill="#fff"/>`,
  ),
  mine: svg(
    '',
    `<path d="M24 4v40M4 24h40M10 10l28 28M38 10L10 38" stroke="#000" stroke-width="3"/><circle cx="24" cy="24" r="12" fill="#000"/><rect x="18" y="18" width="5" height="5" fill="#fff"/>`,
  ),
  cards: svg(
    '',
    `<g transform="rotate(-12 18 26)"><rect x="6" y="8" width="22" height="31" rx="2.5" fill="#fff" stroke="#444"/><text x="10" y="18" font-family="Arial" font-weight="700" font-size="9" fill="#000">A</text><path d="M17 22c-3 4-6 5-6 8a3 3 0 0 0 5.5 1.5L15.5 35h3l-1-3.5A3 3 0 0 0 23 30c0-3-3-4-6-8z" fill="#000"/></g>
     <g transform="rotate(10 30 26)"><rect x="18" y="9" width="22" height="31" rx="2.5" fill="#fff" stroke="#444"/><text x="22" y="19" font-family="Arial" font-weight="700" font-size="9" fill="#d40000">K</text><path d="M29 35c-4-4-7-6.5-7-9.5a3.5 3.5 0 0 1 7-1 3.5 3.5 0 0 1 7 1c0 3-3 5.5-7 9.5z" fill="#d40000"/></g>`,
  ),
  globe: svg(
    rg('gl', 18, 16, 22, [[0, '#9fd8ff'], [0.6, '#2a79d8'], [1, '#0e3f99']]),
    `<circle cx="24" cy="24" r="19" fill="url(#gl)" stroke="#0e3f99"/><path d="M12 16c4 1 6 4 10 3s4 4 2 6-6 1-7 5 2 7 0 9M30 9c-2 3 1 5 4 6s5 5 3 8-5 2-6 6 2 7 0 8" fill="none" stroke="#5ec04a" stroke-width="4" stroke-linecap="round" opacity=".9"/>`,
  ),
  info: svg(
    rg('ib', 20, 16, 22, [[0, '#a9d4ff'], [0.7, '#2a6fd6'], [1, '#123f99']]),
    `<circle cx="24" cy="24" r="20" fill="url(#ib)" stroke="#123f99"/><circle cx="24" cy="14" r="3" fill="#fff"/><rect x="21" y="20" width="6" height="16" rx="2" fill="#fff"/>`,
  ),
  warn: svg(
    lg('wn', 0, 4, 0, 44, [[0, '#fff27a'], [1, '#f0b400']]),
    `<path d="M24 4l21 38H3z" fill="url(#wn)" stroke="#9a6d00" stroke-linejoin="round"/><rect x="21.5" y="16" width="5" height="15" rx="2" fill="#000"/><circle cx="24" cy="36" r="2.6" fill="#000"/>`,
  ),
  error: svg(
    rg('er', 20, 16, 22, [[0, '#ff9a8a'], [0.7, '#e2261b'], [1, '#9a0f08']]),
    `<circle cx="24" cy="24" r="20" fill="url(#er)" stroke="#7d0b05"/><path d="M16 16l16 16M32 16L16 32" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
  ),
  question: svg(
    rg('qb', 20, 16, 22, [[0, '#a9d4ff'], [0.7, '#2a6fd6'], [1, '#123f99']]),
    `<circle cx="24" cy="24" r="20" fill="url(#qb)" stroke="#123f99"/><text x="24" y="33" text-anchor="middle" font-family="Trebuchet MS, Arial" font-weight="700" font-size="26" fill="#fff">?</text>`,
  ),
  back: svg(
    rg('bk', 20, 16, 22, [[0, '#a8f08a'], [0.7, '#2f9a1d'], [1, '#17630c']]),
    `<circle cx="24" cy="24" r="20" fill="url(#bk)" stroke="#17630c"/><path d="M28 13L17 24l11 11" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  fwd: svg(
    rg('fw', 20, 16, 22, [[0, '#a8f08a'], [0.7, '#2f9a1d'], [1, '#17630c']]),
    `<circle cx="24" cy="24" r="20" fill="url(#fw)" stroke="#17630c"/><path d="M20 13l11 11-11 11" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  up: folder(`<path d="M24 26V9m-7 7l7-7 7 7" stroke="#2f9a1d" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),
  volume: svg(
    '',
    `<path d="M8 18h8l11-9v30l-11-9H8z" fill="#f0f0f0" stroke="#3a4a66" stroke-width="2" stroke-linejoin="round"/><path d="M32 17c3 3 3 11 0 14M36 13c6 6 6 16 0 22" fill="none" stroke="#f0f0f0" stroke-width="3" stroke-linecap="round"/>`,
  ),
  mute: svg(
    '',
    `<path d="M8 18h8l11-9v30l-11-9H8z" fill="#f0f0f0" stroke="#3a4a66" stroke-width="2" stroke-linejoin="round"/><circle cx="36" cy="30" r="9" fill="#e2261b" stroke="#fff" stroke-width="2"/><path d="M32 26l8 8M40 26l-8 8" stroke="#fff" stroke-width="2.6"/>`,
  ),
  app: svg(
    lg('ap', 0, 7, 0, 14, [[0, '#5b95f5'], [1, '#1f53c3']]),
    `<rect x="4" y="8" width="40" height="32" rx="2" fill="#ece9d8" stroke="#4d6a96"/><rect x="4" y="8" width="40" height="7" fill="url(#ap)"/><rect x="8" y="19" width="14" height="17" fill="#fff" stroke="#9aa"/><path d="M26 20h14M26 24h14M26 28h10" stroke="#7f95b8" stroke-width="1.6"/>`,
  ),
  desktopIcon: svg(
    lg('dk', 0, 8, 0, 34, [[0, '#2f6fde'], [1, '#9cc8f5']]),
    `<rect x="5" y="8" width="38" height="28" rx="2" fill="url(#dk)" stroke="#3a4f73"/><path d="M5 30c10-6 22-7 38-2v8H5z" fill="#46a22c"/><rect x="5" y="33" width="38" height="4" fill="#245dda"/><rect x="5" y="33" width="9" height="4" fill="#3c9d29"/>`,
  ),
  user: svg(
    rg('ug', 24, 16, 9, [[0, '#ffe3c4'], [1, '#d99a6a']]) + lg('ub', 0, 26, 0, 44, [[0, '#5a9af0'], [1, '#1d4fb0']]),
    `<circle cx="24" cy="16" r="9" fill="url(#ug)" stroke="#8a5a34"/><path d="M8 44c0-10 7-16 16-16s16 6 16 16z" fill="url(#ub)" stroke="#16408f"/>`,
  ),
  drive: svg(
    lg('dv', 0, 14, 0, 36, [[0, '#f4f4f0'], [1, '#b9b9ae']]) + lg('dt', 0, 10, 0, 18, [[0, '#ffffff'], [1, '#d9d9d0']]),
    `<path d="M6 18l8-7h28l-4 7z" fill="url(#dt)" stroke="#7d7d72"/><path d="M6 18h32v16H6z" fill="url(#dv)" stroke="#7d7d72"/><path d="M38 18l4-7v15l-4 8z" fill="#a3a397" stroke="#7d7d72"/><rect x="9" y="27" width="20" height="3" rx="1" fill="#8b8b80"/><circle cx="33" cy="28.5" r="1.8" fill="#4ad13a" stroke="#1f6f14" stroke-width=".6"/>`,
  ),
  // P: the console's disk (dark, a blue light), M: the Mac's (brushed aluminium, a grey label)
  driveConsole: svg(
    lg('dpc', 0, 14, 0, 36, [[0, '#4a4f5c'], [1, '#16181f']]) + lg('dpt', 0, 10, 0, 18, [[0, '#6d7383'], [1, '#30343f']]),
    `<path d="M6 18l8-7h28l-4 7z" fill="url(#dpt)" stroke="#0c0d12"/><path d="M6 18h32v16H6z" fill="url(#dpc)" stroke="#0c0d12"/><path d="M38 18l4-7v15l-4 8z" fill="#22252e" stroke="#0c0d12"/><path d="M9 26.5h18" stroke="#3c8dff" stroke-width="2" stroke-linecap="round"/><circle cx="33" cy="28.5" r="1.8" fill="#5fb0ff" stroke="#1d4f9c" stroke-width=".6"/><path d="M12 13.5l3 2.4 3-2.4M22 13.5h4l-2 2.6zM30 15.8a1.4 1.4 0 1 0 0-.1zM34.5 13.6l2.4 2.4" fill="none" stroke="#c9d6ff" stroke-width=".8"/>`,
  ),
  driveMac: svg(
    lg('dmc', 0, 14, 0, 36, [[0, '#f2f3f5'], [0.5, '#c9ccd2'], [1, '#9da1a9']]) + lg('dmt', 0, 10, 0, 18, [[0, '#ffffff'], [1, '#dcdee3']]),
    `<path d="M6 18l8-7h28l-4 7z" fill="url(#dmt)" stroke="#7f838c"/><path d="M6 18h32v16H6z" fill="url(#dmc)" stroke="#7f838c"/><path d="M38 18l4-7v15l-4 8z" fill="#a7abb3" stroke="#7f838c"/><rect x="10" y="22" width="16" height="8" rx="1.5" fill="#fff" stroke="#9da1a9" stroke-width=".7"/><path d="M13 26h10M13 28h6" stroke="#9aa0ab" stroke-width=".9"/><circle cx="33" cy="28.5" r="1.6" fill="#d0d3d9" stroke="#8a8e96" stroke-width=".6"/>`,
  ),
  cd: svg(
    lg('cdb', 0, 14, 0, 36, [[0, '#f4f4f0'], [1, '#b9b9ae']]) + rg('cdd', 22, 20, 14, [[0, '#ffffff'], [0.35, '#d8e6ff'], [0.6, '#f7d8ff'], [0.8, '#cfeee0'], [1, '#bcc6d6']]),
    `<path d="M6 22h32v13H6z" fill="url(#cdb)" stroke="#7d7d72"/><path d="M38 22l4-6v14l-4 5z" fill="#a3a397" stroke="#7d7d72"/><rect x="9" y="28" width="18" height="2.5" rx="1" fill="#8b8b80"/><ellipse cx="24" cy="15" rx="15" ry="8" fill="url(#cdd)" stroke="#8892a6"/><ellipse cx="24" cy="15" rx="3.4" ry="1.8" fill="#fff" stroke="#8892a6"/>`,
  ),
  explorer: folder(`<circle cx="25" cy="15" r="6.5" fill="#dff0ff" stroke="#2d5aa8" stroke-width="2.2"/><path d="M30 20l6 6" stroke="#2d5aa8" stroke-width="3.4" stroke-linecap="round"/>`),
  sysinfo: svg(
    lg('si', 0, 6, 0, 42, [[0, '#f3f1e6'], [1, '#c9c3a8']]) + rg('sib', 30, 30, 12, [[0, '#a9d4ff'], [0.7, '#2a6fd6'], [1, '#123f99']]),
    `<rect x="4" y="6" width="30" height="22" rx="2" fill="url(#si)" stroke="#86806a"/><rect x="7" y="9" width="24" height="15" fill="#2a6fd6"/><path d="M15 28h8l2 4H13z" fill="#bdb79c" stroke="#86806a"/><circle cx="33" cy="33" r="11" fill="url(#sib)" stroke="#123f99"/><circle cx="33" cy="27.5" r="1.9" fill="#fff"/><rect x="31.2" y="31" width="3.6" height="9" rx="1.2" fill="#fff"/>`,
  ),
  appearance: svg(
    lg('apw', 0, 6, 0, 34, [[0, '#2f6fde'], [1, '#9cc8f5']]),
    `<rect x="4" y="6" width="34" height="26" rx="2" fill="url(#apw)" stroke="#3a4f73"/><path d="M4 26c10-6 20-7 34-2v8H4z" fill="#46a22c"/><path d="M30 44l10-22 4 2-10 22z" fill="#f0c419" stroke="#8a6d00"/><path d="M30 44l2.5-5.5 3.5 1.7z" fill="#e5a46a"/>`,
  ),
  sound: svg(
    lg('sd', 0, 8, 0, 40, [[0, '#f4f4f0'], [1, '#b9b9ae']]),
    `<rect x="8" y="6" width="20" height="36" rx="3" fill="url(#sd)" stroke="#7d7d72"/><circle cx="18" cy="16" r="5" fill="#555" stroke="#333"/><circle cx="18" cy="31" r="8" fill="#555" stroke="#333"/><circle cx="18" cy="31" r="3" fill="#888"/><path d="M33 18c3 4 3 10 0 14M37 14c5 6 5 16 0 22" stroke="#2a6fd6" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
  ),
  region: svg(
    rg('rgl', 18, 16, 20, [[0, '#9fd8ff'], [0.6, '#2a79d8'], [1, '#0e3f99']]),
    `<circle cx="21" cy="23" r="17" fill="url(#rgl)" stroke="#0e3f99"/><path d="M10 16c4 1 6 4 10 3s4 4 2 6-6 1-7 5" fill="none" stroke="#5ec04a" stroke-width="3.6" stroke-linecap="round"/><circle cx="35" cy="35" r="10" fill="#fff" stroke="#555"/><path d="M35 29v6l4 3" stroke="#333" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  ),
  users: svg(
    rg('ug1', 30, 13, 7, [[0, '#ffe3c4'], [1, '#d99a6a']]) + rg('ug2', 17, 17, 7, [[0, '#ffe3c4'], [1, '#d99a6a']]),
    `<circle cx="30" cy="13" r="6.5" fill="url(#ug1)" stroke="#8a5a34"/><path d="M19 38c0-9 5-14 11-14s11 5 11 14z" fill="#3e9d21" stroke="#2c7716"/><circle cx="17" cy="17" r="7" fill="url(#ug2)" stroke="#8a5a34"/><path d="M5 44c0-10 5.5-16 12-16s12 6 12 16z" fill="#2a6fd6" stroke="#164fb0"/>`,
  ),
  perf: svg(
    rg('pf', 24, 26, 20, [[0, '#ffffff'], [1, '#cdd6e4']]),
    `<path d="M4 34a20 20 0 0 1 40 0z" fill="url(#pf)" stroke="#5a6b86" stroke-width="1.5"/><path d="M8 34a16 16 0 0 1 6-12" stroke="#3fae2a" stroke-width="4" fill="none"/><path d="M14 22a16 16 0 0 1 20 0" stroke="#f0c419" stroke-width="4" fill="none"/><path d="M34 22a16 16 0 0 1 6 12" stroke="#e2261b" stroke-width="4" fill="none"/><path d="M24 34l9-11" stroke="#222" stroke-width="2.6" stroke-linecap="round"/><circle cx="24" cy="34" r="3" fill="#222"/>`,
  ),
  addremove: svg(
    lg('ar', 0, 12, 0, 42, [[0, '#d9b277'], [1, '#a8763a']]) + rg('ard', 30, 14, 11, [[0, '#ffffff'], [0.4, '#d8e6ff'], [0.7, '#f7d8ff'], [1, '#bcc6d6']]),
    `<path d="M6 22l14-8 22 8-14 8z" fill="#e8c993" stroke="#7a5424"/><path d="M6 22v16l22 8V30z" fill="url(#ar)" stroke="#7a5424"/><path d="M28 30v16l14-8V22z" fill="#b98a4a" stroke="#7a5424"/><circle cx="30" cy="12" r="9" fill="url(#ard)" stroke="#8892a6"/><circle cx="30" cy="12" r="2.2" fill="#fff" stroke="#8892a6"/>`,
  ),
  switchOs: svg(
    lg('so', 0, 4, 0, 44, [[0, '#7ad35a'], [1, '#2e8a17']]),
    `<rect x="4" y="4" width="40" height="40" rx="6" fill="url(#so)" stroke="#1f6410"/><path d="M14 18h17l-5-5m5 5l-5 5M34 30H17l5-5m-5 5l5 5" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  ieError: svg('', `<path d="M24 4l21 38H3z" fill="#ffe14d" stroke="#9a6d00" stroke-linejoin="round"/><rect x="21.5" y="16" width="5" height="15" rx="2" fill="#000"/><circle cx="24" cy="36" r="2.6" fill="#000"/>`),
  wifi: svg(
    lg('wf', 0, 8, 0, 30, [[0, '#f3f1e6'], [1, '#c9c3a8']]) + lg('ws', 0, 12, 0, 26, [[0, '#2f6fde'], [1, '#9cc8f5']]),
    `<rect x="3" y="12" width="24" height="18" rx="2" fill="url(#wf)" stroke="#86806a"/><rect x="5.5" y="14.5" width="19" height="13" fill="url(#ws)"/><path d="M11 30h8l1.5 4h-11z" fill="#bdb79c" stroke="#86806a"/>
     <path d="M31 22a8 8 0 0 1 0-11M35 25a13 13 0 0 1 0-17M39 28a18 18 0 0 1 0-23" fill="none" stroke="#2f9a1d" stroke-width="2.6" stroke-linecap="round" transform="translate(-2 4)"/>`,
  ),
  wifiOff: svg(
    lg('wf', 0, 8, 0, 30, [[0, '#f3f1e6'], [1, '#c9c3a8']]),
    `<rect x="3" y="12" width="24" height="18" rx="2" fill="url(#wf)" stroke="#86806a"/><rect x="5.5" y="14.5" width="19" height="13" fill="#555"/><path d="M11 30h8l1.5 4h-11z" fill="#bdb79c" stroke="#86806a"/><circle cx="35" cy="32" r="9" fill="#e2261b" stroke="#fff" stroke-width="2"/><path d="M31 28l8 8M39 28l-8 8" stroke="#fff" stroke-width="2.6"/>`,
  ),
  shield: svg(
    '',
    `<path d="M24 3l17 6v13c0 11-7.5 18-17 23C14.5 40 7 33 7 22V9z" fill="#fff" stroke="#555" stroke-width="1.5"/><path d="M24 6L9.5 11v11c0 .3 0 .6.03 1H24z" fill="#e2261b"/><path d="M24 6l14.5 5v11c0 .3 0 .6-.03 1H24z" fill="#2f9a1d"/><path d="M9.53 23c.5 8.6 6.3 14.4 14.47 18.7V23z" fill="#1e6fd8"/><path d="M38.47 23c-.5 8.6-6.3 14.4-14.47 18.7V23z" fill="#f2c94c"/>`,
  ),
  mail: svg(
    lg('ml', 0, 12, 0, 38, [[0, '#fffbe8'], [1, '#e8ddb2']]),
    `<rect x="4" y="12" width="40" height="26" rx="2" fill="url(#ml)" stroke="#8a7a45"/><path d="M4.5 13l19.5 14 19.5-14" fill="none" stroke="#8a7a45" stroke-width="1.6"/><path d="M4.5 37.5l15-12M43.5 37.5l-15-12" stroke="#b9a970" stroke-width="1.2"/>`,
  ),
  outlook: svg(
    lg('ol', 0, 14, 0, 40, [[0, '#fffbe8'], [1, '#e8ddb2']]) + lg('oa', 0, 4, 0, 26, [[0, '#7fc4ff'], [1, '#1a5fd0']]),
    `<rect x="4" y="16" width="34" height="24" rx="2" fill="url(#ol)" stroke="#8a7a45"/><path d="M4.5 17l16.5 12 16.5-12" fill="none" stroke="#8a7a45" stroke-width="1.6"/><path d="M28 6a14 14 0 0 1 16 14l3-1-5 8-5-7 3 .3A10 10 0 0 0 28 10z" fill="url(#oa)" stroke="#0e3f99" stroke-width=".8"/>`,
  ),
  paint: svg(
    lg('pp', 0, 8, 0, 42, [[0, '#fbeed0'], [1, '#d9bf86']]),
    `<path d="M6 26c0-12 10-20 21-19 10 1 16 9 14 16-1 5-6 5-9 4s-5 2-4 5c1 4-2 9-9 9C11 41 6 34 6 26z" fill="url(#pp)" stroke="#8a6a30"/>
     <circle cx="15" cy="20" r="3.2" fill="#e2261b"/><circle cx="23" cy="14" r="3.2" fill="#f2c94c"/><circle cx="32" cy="15" r="3.2" fill="#2f9a1d"/><circle cx="14" cy="30" r="3.2" fill="#1e6fd8"/>
     <path d="M28 44l14-26 3 1.6-12 27z" fill="#8a5a2b" stroke="#4d2e10" stroke-width=".6"/><path d="M41 19l4 2 2-5-3-1.5z" fill="#c0c0c0" stroke="#555" stroke-width=".6"/>`,
  ),
  calc: svg(
    lg('ca', 0, 4, 0, 44, [[0, '#f0f0ec'], [1, '#bdbdb4']]),
    `<rect x="9" y="4" width="30" height="40" rx="3" fill="url(#ca)" stroke="#6d6d64"/><rect x="13" y="8" width="22" height="9" fill="#cfe3c4" stroke="#6d6d64"/><text x="33" y="15.5" text-anchor="end" font-family="Arial" font-size="7" fill="#223">146000</text>
     ${[0, 1, 2, 3].map((r) => [0, 1, 2].map((c) => `<rect x="${13 + c * 7.6}" y="${20 + r * 5.8}" width="6" height="4.4" rx=".8" fill="${c === 2 && r === 3 ? '#e2261b' : '#fff'}" stroke="#7b7b72" stroke-width=".5"/>`).join('')).join('')}`,
  ),
  wordpad: svg(
    lg('wp', 0, 4, 0, 44, [[0, '#ffffff'], [1, '#e4e8ee']]),
    `<path d="M8 3h22l9 9v32H8z" fill="url(#wp)" stroke="#8c99aa"/><path d="M30 3v9h9" fill="#dfe5ee" stroke="#8c99aa"/><text x="13" y="24" font-family="Times New Roman, serif" font-weight="700" font-size="13" fill="#1e3f9a">A</text><path d="M23 17h10M23 21h10M12 28h21M12 32h21M12 36h14" stroke="#8fa3c0" stroke-width="1.4"/><path d="M33 44l10-20 3 1.5-9 20z" fill="#1e6fd8" stroke="#0e3f99" stroke-width=".6"/>`,
  ),
  nero: svg(
    rg('nd', 20, 24, 16, [[0, '#ffffff'], [0.35, '#d8e6ff'], [0.6, '#f7d8ff'], [0.8, '#cfeee0'], [1, '#aab4c6']]) + lg('nf', 0, 2, 0, 26, [[0, '#fff36b'], [0.5, '#ff9b1c'], [1, '#e2261b']]),
    `<path d="M30 26c-6-4-2-11 1-14 0 4 3 5 4 2 1-4-1-8-1-12 6 4 10 12 7 19-1 3-4 5-7 6 2-3 0-6-4-1z" fill="url(#nf)"/><circle cx="20" cy="28" r="16" fill="url(#nd)" stroke="#7d879c"/><circle cx="20" cy="28" r="4.5" fill="#fff" stroke="#7d879c"/><circle cx="20" cy="28" r="1.8" fill="#c8ced8"/>`,
  ),
  defrag: svg(
    lg('dg', 0, 18, 0, 40, [[0, '#f4f4f0'], [1, '#b9b9ae']]),
    `<path d="M5 22l7-6h28l-3 6z" fill="#e9e9e0" stroke="#7d7d72"/><path d="M5 22h32v16H5z" fill="url(#dg)" stroke="#7d7d72"/><path d="M37 22l3-6v15l-3 7z" fill="#a3a397" stroke="#7d7d72"/>
     ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${8 + i * 4}" y="${i % 2 ? 2 : 6}" width="3.4" height="${i % 2 ? 9 : 5}" fill="${['#e2261b', '#1e6fd8', '#1e6fd8', '#2f9a1d', '#e2261b', '#1e6fd8', '#f2c94c'][i]}"/>`).join('')}<circle cx="33" cy="33" r="1.8" fill="#4ad13a"/>`,
  ),
  update: svg(
    rg('ug', 20, 18, 20, [[0, '#9fd8ff'], [0.6, '#2a79d8'], [1, '#0e3f99']]),
    `<circle cx="22" cy="22" r="18" fill="url(#ug)" stroke="#0e3f99"/><path d="M12 15c4 1 6 4 10 3s4 4 2 6-6 1-7 5" fill="none" stroke="#5ec04a" stroke-width="3.6" stroke-linecap="round" opacity=".9"/><circle cx="35" cy="35" r="11" fill="#2f9a1d" stroke="#fff" stroke-width="2"/><path d="M35 28v12m-5-5l5 5 5-5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  limewire: svg(
    rg('lw', 24, 24, 20, [[0, '#eaffc0'], [0.7, '#9be04a'], [1, '#4f9a16']]),
    `<circle cx="24" cy="24" r="20" fill="#3f8a12"/><circle cx="24" cy="24" r="17" fill="url(#lw)"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M24 24L${24 + 16 * Math.cos((a * Math.PI) / 180)} ${24 + 16 * Math.sin((a * Math.PI) / 180)}" stroke="#f4ffe0" stroke-width="1.6"/>`).join('')}<circle cx="24" cy="24" r="3" fill="#f4ffe0"/>`,
  ),
  tour: glossyTile('tr', '#4f8fff', '#173fb0', `<path d="M17 14v20l17-10z" fill="#fff"/><path d="M36 8l1.4 3 3 1.4-3 1.4L36 17l-1.4-3-3-1.4 3-1.4zM12 33l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="#ffe27a"/>`),
  // ePS5e: a white-and-black next-gen controller in front of a rainbow CD (the ISO), drawn for the site
  emu: svg(
    rg('ecd', 33, 13, 11, [[0, '#ffffff'], [0.6, '#e4e9f2'], [1, '#b8c0ce']]) +
      `<linearGradient id="erb" x1="22" y1="2" x2="44" y2="24" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#78e0ff" stop-opacity=".8"/><stop offset=".35" stop-color="#d99cff" stop-opacity=".6"/><stop offset=".65" stop-color="#fff29a" stop-opacity=".65"/><stop offset="1" stop-color="#8ef0c2" stop-opacity=".65"/></linearGradient>` +
      lg('ewh', 0, 14, 0, 44, [[0, '#ffffff'], [0.7, '#eef1f6'], [1, '#c6ccd8']]) + lg('ebk', 0, 18, 0, 34, [[0, '#3a404e'], [1, '#0b0d13']]),
    `<circle cx="33" cy="13" r="11" fill="url(#ecd)" stroke="#7f8799" stroke-width=".8"/><circle cx="33" cy="13" r="10.5" fill="url(#erb)"/><circle cx="33" cy="13" r="4.4" fill="none" stroke="#a9b1c1" stroke-width=".8"/><circle cx="33" cy="13" r="2.3" fill="#fff" stroke="#8a92a3" stroke-width=".7"/>` +
      `<ellipse cx="24" cy="45.6" rx="18" ry="1.8" fill="#000" opacity=".22"/>` +
      `<g transform="translate(-2.9 -3.6) scale(1.12)">` +
      `<path d="M10 19.5c3-3 8-3.6 14-2.8 6-.8 11-.2 14 2.8 3 4 5.6 12 6 17.6.4 4-2.6 6.2-5.6 4.8-2.6-1.2-5-5.6-7.6-7.4H17.2c-2.6 1.8-5 6.2-7.6 7.4-3 1.4-6-.8-5.6-4.8.4-5.6 3-13.6 6-17.6z" fill="url(#ewh)" stroke="#7c8496" stroke-width=".85" stroke-linejoin="round"/>` +
      `<path d="M15.2 20.6c4.4-1.6 13.2-1.6 17.6 0l.8 12.2c-4.6 1.4-14.6 1.4-19.2 0z" fill="url(#ebk)"/>` +
      `<rect x="18.6" y="19.6" width="10.8" height="6.2" rx="1.6" fill="#1b1f2b" stroke="#5aa9ff" stroke-width=".9"/>` +
      `<circle cx="19.6" cy="29.4" r="2.5" fill="#2a2f3b" stroke="#6b7385" stroke-width=".7"/><circle cx="28.4" cy="29.4" r="2.5" fill="#2a2f3b" stroke="#6b7385" stroke-width=".7"/>` +
      `<path d="M10.6 23.4h1.6v-1.6h1.6v1.6h1.6v1.6h-1.6v1.6h-1.6V25h-1.6z" fill="#9aa2b2"/>` +
      `<circle cx="36.4" cy="21.9" r=".95" fill="none" stroke="#5f8fe0" stroke-width=".6"/><circle cx="38.4" cy="23.9" r=".95" fill="none" stroke="#e06a6a" stroke-width=".6"/><circle cx="36.4" cy="25.9" r=".95" fill="none" stroke="#6ab06a" stroke-width=".6"/><circle cx="34.4" cy="23.9" r=".95" fill="none" stroke="#d08ad0" stroke-width=".6"/>` +
      `</g>`,
  ),
  pinball: svg(
    lg('pb', 0, 4, 0, 44, [[0, '#2a1d6b'], [1, '#0b0b2e']]) + rg('pbb', 22, 22, 6, [[0, '#ffffff'], [0.5, '#c8ccd6'], [1, '#6b7080']]),
    `<path d="M10 4h28l6 40H4z" fill="url(#pb)" stroke="#000"/><circle cx="18" cy="14" r="4" fill="#ff4fa3"/><circle cx="30" cy="14" r="4" fill="#4fd8ff"/><circle cx="24" cy="22" r="4" fill="#ffd84f"/><path d="M12 38l9 3M36 38l-9 3" stroke="#f2f2f2" stroke-width="2.6" stroke-linecap="round"/><circle cx="24" cy="31" r="3.4" fill="url(#pbb)"/>`,
  ),
  clock: svg(
    rg('ck', 22, 20, 22, [[0, '#ffffff'], [1, '#d6deea']]),
    `<circle cx="24" cy="24" r="20" fill="url(#ck)" stroke="#2a4f8f" stroke-width="2.4"/>${[...Array(12)].map((_, i) => { const a = (i * Math.PI) / 6; return `<circle cx="${24 + 16 * Math.sin(a)}" cy="${24 - 16 * Math.cos(a)}" r="${i % 3 ? 0.9 : 1.6}" fill="#2a4f8f"/>`; }).join('')}<path d="M24 24V12M24 24l8 5" stroke="#111" stroke-width="2.4" stroke-linecap="round"/><circle cx="24" cy="24" r="1.8" fill="#e2261b"/>`,
  ),
  mouse: svg(
    lg('ms', 0, 6, 0, 44, [[0, '#f7f5ec'], [1, '#c9c3a8']]),
    `<path d="M24 6c8 0 12 7 12 16v8c0 8-5 14-12 14s-12-6-12-14v-8c0-9 4-16 12-16z" fill="url(#ms)" stroke="#86806a"/><path d="M24 6v14M12 20h24" stroke="#86806a"/><path d="M24 6c-5 0-9 4-11 11" fill="none" stroke="#fff" opacity=".7"/><rect x="22.5" y="10" width="3" height="6" rx="1.5" fill="#8d876f"/>`,
  ),
  netconn: svg(
    lg('nc', 0, 6, 0, 30, [[0, '#f3f1e6'], [1, '#c9c3a8']]),
    `<rect x="2" y="6" width="20" height="15" rx="1.5" fill="url(#nc)" stroke="#86806a"/><rect x="4" y="8" width="16" height="10" fill="#2a6fd6"/><rect x="26" y="20" width="20" height="15" rx="1.5" fill="url(#nc)" stroke="#86806a"/><rect x="28" y="22" width="16" height="10" fill="#2a6fd6"/><path d="M12 21v8h24v-9" fill="none" stroke="#2f9a1d" stroke-width="2.4"/>`,
  ),
  folderOpts: folder(`<rect x="14" y="7" width="20" height="16" fill="#fff" stroke="#8c99aa"/><path d="M17 11l2 2 3-4M17 17l2 2 3-4" stroke="#2f9a1d" stroke-width="1.6" fill="none"/><path d="M25 11h7M25 17h7" stroke="#8fa3c0" stroke-width="1.4"/>`),
  taskbarProps: svg(
    lg('tbp', 0, 30, 0, 40, [[0, '#3682e5'], [1, '#1941a5']]),
    `<rect x="3" y="8" width="42" height="32" rx="2" fill="#3a6ea5" stroke="#3a4f73"/><rect x="3" y="31" width="42" height="9" fill="url(#tbp)"/><rect x="3" y="31" width="11" height="9" rx="0 4 4 0" fill="#3c9a3b"/><rect x="36" y="32" width="9" height="7" fill="#139ee9"/><rect x="8" y="13" width="18" height="14" fill="#fff" stroke="#3a4f73"/><rect x="8" y="13" width="18" height="3" fill="#0053ee"/>`,
  ),
  keyboard: svg(
    lg('kb', 0, 14, 0, 36, [[0, '#f7f5ec'], [1, '#c9c3a8']]),
    `<rect x="3" y="14" width="42" height="22" rx="3" fill="url(#kb)" stroke="#86806a"/>${[0, 1, 2].map((r) => [...Array(9)].map((_, c) => `<rect x="${6.5 + c * 4.2}" y="${17.5 + r * 5}" width="3.4" height="3.6" rx=".6" fill="#fff" stroke="#9a957f" stroke-width=".5"/>`).join('')).join('')}<rect x="12" y="32" width="22" height="2.4" rx=".6" fill="#fff" stroke="#9a957f" stroke-width=".5"/>`,
  ),
  gamepad: svg(
    lg('gp', 0, 14, 0, 36, [[0, '#5b5b66'], [1, '#22222a']]),
    `<path d="M14 15h20c6 0 9 6 9 12l-1 6c-1 4-6 5-8 2l-3-4H17l-3 4c-2 3-7 2-8-2l-1-6c0-6 3-12 9-12z" fill="url(#gp)" stroke="#000"/><path d="M14 20v8M10 24h8" stroke="#ddd" stroke-width="2.4"/><circle cx="32" cy="22" r="2" fill="#4fd84f"/><circle cx="36" cy="26" r="2" fill="#ff4f4f"/>`,
  ),
  // the four user accounts of the welcome screen, as XP's account pictures: a small illustrated scene on its own background
  recruiter: scene('u1', [[0, '#bfe3ff'], [0.64, '#eaf6ff'], [0.64, '#cdb894'], [1, '#a38b62']],
    `<ellipse cx="24" cy="42" rx="17" ry="2.4" fill="rgba(60,30,10,.3)"/><path d="M19 17v-3.5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2V17" fill="none" stroke="#4a210b" stroke-width="2.4"/><rect x="7" y="17" width="34" height="24" rx="3" fill="url(#u1b)" stroke="#4a210b"/><path d="M7 26.5h34" stroke="#4a210b" stroke-width="1.2"/><rect x="7.6" y="17.6" width="32.8" height="8" rx="2.4" fill="url(#u1h)"/><path d="M11 19.5v19M37 19.5v19" stroke="#e0a070" stroke-width=".8" stroke-dasharray="1.6 1.4" opacity=".7"/><rect x="20.5" y="24" width="7" height="5.4" rx="1" fill="#f6c94a" stroke="#8a6512" stroke-width=".8"/><rect x="23" y="26" width="2" height="1.6" fill="#8a6512"/>`,
    lg('u1b', 0, 17, 0, 41, [[0, '#b86b3c'], [1, '#6b3015']]) + lg('u1h', 0, 17, 0, 26, [[0, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']])),
  client: scene('u2', [[0, '#ffe6c4'], [1, '#ffb47a']],
    `<ellipse cx="23" cy="43" rx="15" ry="2.2" fill="rgba(120,40,10,.28)"/><path d="M34 18l6 3.4 1 19.6-5 1.4z" fill="#9b1736" stroke="#6a0c22" stroke-width=".8"/><path d="M10 18h24l2 24H8z" fill="url(#u2b)" stroke="#7e0f2a" stroke-width=".9"/><path d="M10.2 18.4h23.6l.3 3.4H9.9z" fill="rgba(255,255,255,.28)"/><circle cx="16" cy="22" r="1.3" fill="#6a0c22"/><circle cx="28" cy="22" r="1.3" fill="#6a0c22"/><path d="M16 22v-6a6 6 0 0 1 12 0v6" fill="none" stroke="#fff" stroke-width="2"/><path d="M22 29.5c-1.6-2-4.8-.6-3.4 2.2l3.4 3.4 3.4-3.4c1.4-2.8-1.8-4.2-3.4-2.2z" fill="#fff" opacity=".92"/>`,
    lg('u2b', 8, 0, 36, 0, [[0, '#ff6b7c'], [1, '#c81e45']])),
  dev: scene('u3', [[0, '#d6f1ff'], [0.62, '#a6dbf7'], [0.62, '#4aa7de'], [1, '#1d6aa8']],
    `<path d="M8.5 31.5l-4-5.5 7 2.2z" fill="#ffd21f" stroke="#b07a00" stroke-width=".8"/><ellipse cx="21" cy="33" rx="14" ry="8.4" fill="url(#u3y)" stroke="#b07a00" stroke-width=".8"/><path d="M13 31.5c4-3.4 10.5-3.2 12.6 1-3.4 3.2-9.4 3.2-12.6-1z" fill="#f2b300" opacity=".85"/><circle cx="29" cy="20" r="8" fill="url(#u3y)" stroke="#b07a00" stroke-width=".8"/><path d="M35.6 19.6c4.2-.2 6.6.9 6.6 2.4s-2.4 2.6-6.6 2.2z" fill="#ff8a1f" stroke="#c0560a" stroke-width=".7"/><path d="M36 22.2h5.6" stroke="#c0560a" stroke-width=".6"/><circle cx="31.2" cy="17.6" r="1.7" fill="#1a1a1a"/><circle cx="31.8" cy="17" r=".6" fill="#fff"/><rect y="37.5" width="48" height="10.5" fill="#2f86c8" opacity=".55"/><path d="M0 38c4-1.8 8 1.8 12 0s8-1.8 12 0 8 1.8 12 0 8-1.8 12 0" fill="none" stroke="#fff" stroke-width="1.1" opacity=".75"/>`,
    rg('u3y', 22, 26, 18, [[0, '#fff3a0'], [0.6, '#ffd21f'], [1, '#e8a400']], 18, 20)),
  player: scene('u4', [[0, '#ddd2ff'], [1, '#7a60e0']],
    `<ellipse cx="24" cy="41" rx="18" ry="2.2" fill="rgba(40,20,90,.3)"/><path d="M14 15h20c6 0 10 6 10 13l-1 6c-1 5-7 6-9 2l-3-5H17l-3 5c-2 4-8 3-9-2l-1-6c0-7 4-13 10-13z" fill="url(#u4p)" stroke="#4b4f63" stroke-width=".9"/><path d="M14 16h20c3 0 5 1.5 6.5 4h-33c1.5-2.5 3.5-4 6.5-4z" fill="#fff" opacity=".55"/><path d="M12 21h3v-3h3v3h3v3h-3v3h-3v-3h-3z" fill="#3d4152"/><circle cx="32" cy="19.6" r="1.9" fill="#2bb24c"/><circle cx="35.6" cy="23.2" r="1.9" fill="#e2353b"/><circle cx="28.4" cy="23.2" r="1.9" fill="#2d7fe0"/><circle cx="32" cy="26.8" r="1.9" fill="#f2c21a"/><rect x="21.2" y="22" width="2.4" height="1.4" rx=".6" fill="#7a7f95"/><rect x="24.6" y="22" width="2.4" height="1.4" rx=".6" fill="#7a7f95"/>`,
    lg('u4p', 0, 14, 0, 36, [[0, '#f6f6fa'], [1, '#b6b9c9']])),
  avChess: glossyTile('a1', '#f2f2f2', '#9aa3b5', `<path d="M19 36h10l-1-4h-8zM20 31h8l-1.5-9 2.5-3-2-3h-6l-2 3 2.5 3z" fill="#222"/><circle cx="24" cy="12" r="3" fill="#222"/>`),
  avGuitar: glossyTile('a2', '#ffc35a', '#e0532a', `<path d="M30 10l4-4 3 3-4 4-6 6c2 3 1 7-2 9-4 3-10 2-13-1s-3-8 0-11c2-2 6-3 9-1z" fill="#7a3d12" stroke="#3d1d06"/><circle cx="20" cy="27" r="2.6" fill="#2a1406"/>`),
  avCat: glossyTile('a3', '#ff7ac8', '#7a2bd8', `<path d="M14 18l2-7 5 5h6l5-5 2 7c2 3 2 8-1 11-2 3-6 4-10 4s-8-1-10-4c-3-3-3-8 1-11z" fill="#222"/><circle cx="20" cy="22" r="1.8" fill="#ffe27a"/><circle cx="28" cy="22" r="1.8" fill="#ffe27a"/>`),
  // Boot Camp: the Mac's silver disk, an apple drawn on its label, a blue arrow going round (restart in the other system)
  bootcamp: svg(
    lg('bcd', 0, 14, 0, 38, [[0, '#f6f7f9'], [0.5, '#cfd2d8'], [1, '#9ea3ab']]) + lg('bct', 0, 8, 0, 18, [[0, '#ffffff'], [1, '#dfe1e6']]) + lg('bca', 0, 18, 0, 34, [[0, '#9aa1ab'], [1, '#4d535c']]) + lg('bcr', 0, 26, 0, 46, [[0, '#6fc2ff'], [1, '#1460c8']]),
    `<path d="M5 18l8-8h29l-4 8z" fill="url(#bct)" stroke="#7f838c"/><path d="M5 18h33v18H5z" fill="url(#bcd)" stroke="#7f838c"/><path d="M38 18l4-8v17l-4 9z" fill="#a7abb3" stroke="#7f838c"/>
     <path d="M20.5 21.2c1.1 0 1.9-.6 2.7-.6.8 0 1.6.6 2.6.6-.2 1.2-.9 1.8-.9 3 0 1.4 1.1 2.1 1.1 2.1s-.8 2.6-2.3 2.6c-.8 0-1.1-.5-2-.5s-1.3.5-2 .5c-1.5 0-2.9-2.6-2.9-4.5s1.3-3.2 2.6-3.2zm2.7-1.1c0-1.1.8-2 1.9-2.1.1 1.1-.8 2.1-1.9 2.1z" fill="url(#bca)"/>
     <circle cx="34.5" cy="35.5" r="9" fill="url(#bcr)" stroke="#fff" stroke-width="1.6"/><path d="M30.2 35.2a4.4 4.4 0 0 1 7.6-3" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M39.4 29.4l-.5 4.1-3.9-1.2z" fill="#fff"/><path d="M38.8 35.8a4.4 4.4 0 0 1-7.6 3" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M29.6 41.6l.5-4.1 3.9 1.2z" fill="#fff"/>`,
  ),
  // Hackintosh: a PC tower, black, an apple glowing on its front (macOS on a PC)
  hackintosh: svg(
    lg('hkf', 0, 6, 0, 44, [[0, '#4a4f58'], [0.5, '#24272d'], [1, '#101215']]) + lg('hks', 0, 6, 0, 44, [[0, '#2a2d33'], [1, '#08090b']]) + lg('hkt', 0, 3, 0, 8, [[0, '#8b919b'], [1, '#4a4f58']]) + rg('hkg', 24, 27, 12, [[0, 'rgba(160,210,255,.55)'], [1, 'rgba(160,210,255,0)']]),
    `<path d="M12 7l6-4h20l-6 4z" fill="url(#hkt)" stroke="#0b0c0e" stroke-width=".6"/><path d="M12 7h20v38H12z" fill="url(#hkf)" stroke="#0b0c0e" stroke-width=".8"/><path d="M32 7l6-4v38l-6 4z" fill="url(#hks)" stroke="#0b0c0e" stroke-width=".6"/>
     <path d="M14.5 10.5h15M14.5 13.5h15" stroke="#5d636d" stroke-width="1.4"/><circle cx="27.5" cy="40.5" r="1.3" fill="#58d36a"/>
     <circle cx="22" cy="27" r="11" fill="url(#hkg)"/><g transform="translate(16.6 20.2) scale(.108)"><path d="${APPLE}" fill="#f4f7fb"/></g>`,
  ),
  // Windows Anytime Upgrade: a software box, the four panes on its face, a green arrow rising out of it
  anytime: svg(
    lg('auf', 0, 12, 0, 44, [[0, '#3c8fe0'], [0.55, '#14498f'], [1, '#06204a']]) + lg('aus', 30, 0, 44, 0, [[0, '#0b2f63'], [1, '#051833']]) + lg('aut', 0, 6, 0, 14, [[0, '#8cc6ff'], [1, '#3a7fd0']]) + lg('aua', 0, 0, 0, 30, [[0, '#9cf06a'], [1, '#2c9a1c']]),
    `<path d="M5 15l20-5 12 4-20 5z" fill="url(#aut)" stroke="#06204a" stroke-width=".6"/><path d="M5 15l12 4v26L5 41z" fill="url(#aus)" stroke="#031025" stroke-width=".6"/><path d="M17 19l20-5v26l-20 5z" fill="url(#auf)" stroke="#031025" stroke-width=".6"/>
     <g transform="translate(21 24) skewY(-14)"><rect width="5.5" height="5" fill="#f65314"/><rect x="6.5" width="5.5" height="5" fill="#7cbb00"/><rect y="6" width="5.5" height="5" fill="#00a1f1"/><rect x="6.5" y="6" width="5.5" height="5" fill="#ffbb00"/></g>
     <path d="M36 25V9m-6.5 6.5L36 9l6.5 6.5" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M36 25V9m-6.5 6.5L36 9l6.5 6.5" fill="none" stroke="url(#aua)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
  // « Basculer entre les fenêtres » (Flip 3D): three windows stacked in depth
  flip: svg(
    lg('fl1', 0, 8, 0, 40, [[0, '#9cc8f2'], [1, '#2a64b8']]) + lg('fl2', 0, 8, 0, 40, [[0, '#ffffff'], [1, '#cfdbe8']]),
    `<path d="M20 6l22 4v26l-22-4z" fill="url(#fl1)" stroke="#1b437e" opacity=".55"/><path d="M13 10l22 4v26l-22-4z" fill="url(#fl1)" stroke="#1b437e" opacity=".8"/><path d="M5 14l23 4v26L5 40z" fill="url(#fl1)" stroke="#123468"/><path d="M7 19.5l19 3.3v18.4L7 38z" fill="url(#fl2)"/>`,
  ),
  // System Restore: the clock and its green arrow turning back
  sysrestore: svg(
    rg('srf', 22, 20, 18, [[0, '#ffffff'], [0.7, '#e8eef8'], [1, '#b7c6de']]) + lg('srr', 0, 6, 0, 42, [[0, '#6f9be0'], [1, '#22489a']]) + lg('sra', 0, 0, 0, 48, [[0, '#8ae05a'], [1, '#2c8f1c']]),
    `<circle cx="25" cy="25" r="17" fill="url(#srr)"/><circle cx="25" cy="25" r="13.5" fill="url(#srf)"/><path d="M25 25V15M25 25l7 4" stroke="#1e2f55" stroke-width="2.4" stroke-linecap="round"/><circle cx="25" cy="25" r="1.8" fill="#1e2f55"/><path d="M9 20a17 17 0 0 1 9-10" fill="none" stroke="url(#sra)" stroke-width="4.6" stroke-linecap="round"/><path d="M3.5 21.5l6.6-8.4 4.8 9.6z" fill="#3aa52a" stroke="#1d6b12" stroke-width="0.6"/>`,
  ),
  avRocket: glossyTile('a4', '#4fd8ff', '#1a4fd0', `<path d="M24 8c6 4 8 12 6 20h-12c-2-8 0-16 6-20z" fill="#fff" stroke="#555"/><circle cx="24" cy="18" r="3" fill="#4fd8ff" stroke="#555"/><path d="M18 26l-4 6h5zM30 26l4 6h-5z" fill="#e2261b"/><path d="M21 30h6l-3 8z" fill="#ffb21c"/>`),
};

const cache = new Map<string, string>();
/** Vista, 7 and 11 redraw some icons (themes/*.ts): they replace XP's, before anything is painted. */
export function overrideIcons(map: Record<string, string>) {
  Object.assign(R, map);
  cache.clear();
}
/** The real icons of the running version (public/win/<version>/icons/<id>.png): they win over the drawn ones. */
const FILES: Record<string, string> = {};
export function useIconFiles(map: Record<string, string>) {
  Object.assign(FILES, map);
}
/** URL of an icon: the real file when there is one, else the drawn one (falls back to the generic application icon). */
export function iconUrl(name: string) {
  if (FILES[name]) return FILES[name];
  // an account picture this version does not have: the default user picture
  if (name.startsWith('pic:')) return iconUrl('user');
  const key = R[name] ? name : FILES.app ? '' : 'app';
  if (!key) return FILES.app;
  let u = cache.get(key);
  if (!u) {
    u = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(R[key])}`;
    cache.set(key, u);
  }
  return u;
}
/** <img> markup of an icon or of a picture URL (project icons are real images). */
export const iconImg = (name: string, size = 32, cls = 'xi') =>
  `<img class="${cls}" src="${name.startsWith('/') || name.startsWith('data:') ? name : iconUrl(name)}" width="${size}" height="${size}" alt="" draggable="false">`;

/** The running version's real flag (XP's until a version brings its own). */
let FLAG = '/win/xp/pics/flag.png';
export const useFlag = (url: string) => { FLAG = url; };
/** The four-pane flag, waving, in the manner of the XP logo (redrawn). `id` keeps gradient ids unique per copy. */
export function flagSvg(id = 'f', cls = 'xp-flag') {
  // the real flag wherever it is shown on its own; the drawing stays for the orbs that paint it inside their glass
  if (cls) return `<img class="${cls}" src="${FLAG}" alt="" aria-hidden="true" draggable="false">`;
  const p = (k: string) => `${id}${k}`;
  return `<svg class="${cls}" viewBox="0 0 100 92" aria-hidden="true"><defs>
    ${rg(p('r'), 20, 22, 30, [[0, '#ff9a6b'], [0.55, '#f2501e'], [1, '#c2300b']], 14, 14)}
    ${rg(p('g'), 70, 24, 30, [[0, '#c4f27a'], [0.55, '#7fc126'], [1, '#4c8f12']], 64, 16)}
    ${rg(p('b'), 18, 64, 30, [[0, '#8fd0ff'], [0.55, '#1ea0f0'], [1, '#0a6cc4']], 12, 56)}
    ${rg(p('y'), 68, 66, 30, [[0, '#fff09a'], [0.55, '#ffc218'], [1, '#e79a06']], 62, 58)}
  </defs>
  <path d="M9 14.5C18.5 8.5 30 8 44.5 13.5L40 44C27 38.6 16.5 39 4.5 45z" fill="url(#${p('r')})"/>
  <path d="M49 15.5C61 20.5 75 21 93.5 13.5L89 45C72.5 51.5 58.5 50.5 44.8 46z" fill="url(#${p('g')})"/>
  <path d="M4 49.5C16 43.6 27 43.3 39.4 48.5L35 80C23 74.6 12 75 -0.4 81z" fill="url(#${p('b')})"/>
  <path d="M44.2 50.5C57 55 71 56 88.4 49.5L84 81C67 87.5 52.6 86.5 39.8 82z" fill="url(#${p('y')})"/>
  </svg>`;
}
