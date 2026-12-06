// The icons of Mac OS X Leopard, édition MMC: redrawn for the site in the Aqua manner (glossy, lit from above,
// a soft shadow under each). Each one is a small SVG served as a data URI, so gradient ids never collide.
const svg = (body: string, defs = '') =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><defs>${defs}</defs>${body}</svg>`)}`;
const shadow = '<ellipse cx="64" cy="118" rx="44" ry="6" fill="#000" opacity=".22"/>';

/** The apple, drawn for the site (path shared with the menu bar and the boot screen). */
export const APPLE = 'M50 27C44 23 36 20 28 21C12 23 4 36 4 52C4 72 16 94 28 96C35 97 40 93 50 93C60 93 65 97 72 96C82 94 90 80 94 70C84 65 78 56 79 46C80 38 85 32 90 29C84 22 76 20 70 21C62 21 56 24 50 27ZM50 22C49 12 56 4 66 2C67 12 60 20 50 22Z';
export const appleSvg = (fill = 'currentColor') => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${APPLE}" fill="${fill}"/></svg>`;

export const MICONS: Record<string, string> = {
  // the two faces of the Finder, light and dark blue
  finder: svg(`${shadow}<rect x="10" y="8" width="108" height="104" rx="22" fill="url(#a)"/><path d="M64 8h32a22 22 0 0 1 22 22v60a22 22 0 0 1-22 22H64C56 96 52 80 58 64 60 50 70 40 64 8Z" fill="url(#b)"/><rect x="36" y="38" width="6" height="18" rx="3" fill="#13254d"/><rect x="82" y="38" width="6" height="18" rx="3" fill="#0a1530"/><path d="M34 80c16 12 44 12 60 0" stroke="#13254d" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="10" y="8" width="108" height="50" rx="22" fill="#fff" opacity=".18"/>`,
    '<linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe3ff"/><stop offset="1" stop-color="#5aa8f0"/></linearGradient><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d8be6"/><stop offset="1" stop-color="#1c4fb0"/></linearGradient>'),
  // the blue folder of Leopard
  folder: svg(`${shadow}<path d="M10 30a8 8 0 0 1 8-8h30l8 8h54a8 8 0 0 1 8 8v66a8 8 0 0 1-8 8H18a8 8 0 0 1-8-8Z" fill="url(#a)"/><path d="M10 44h108v60a8 8 0 0 1-8 8H18a8 8 0 0 1-8-8Z" fill="url(#b)"/><path d="M10 44h108" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>`,
    '<linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ec5f2"/><stop offset="1" stop-color="#4f93d6"/></linearGradient><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9d6fb"/><stop offset="1" stop-color="#5b9fe0"/></linearGradient>'),
  // a folder with the MMC ring printed on it (the projects)
  projects: svg(`${shadow}<path d="M10 30a8 8 0 0 1 8-8h30l8 8h54a8 8 0 0 1 8 8v66a8 8 0 0 1-8 8H18a8 8 0 0 1-8-8Z" fill="url(#a)"/><path d="M10 44h108v60a8 8 0 0 1-8 8H18a8 8 0 0 1-8-8Z" fill="url(#b)"/><circle cx="64" cy="78" r="17" fill="none" stroke="#2c6cb4" stroke-width="5" opacity=".75"/><circle cx="64" cy="57" r="4" fill="#2c6cb4" opacity=".75"/>`,
    '<linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ec5f2"/><stop offset="1" stop-color="#4f93d6"/></linearGradient><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9d6fb"/><stop offset="1" stop-color="#5b9fe0"/></linearGradient>'),
  // a stamp with a blue sky and a paper plane (Mail)
  mail: svg(`${shadow}<path d="M14 16h100v90H14Z" fill="#fff" stroke="#c9c9c9" stroke-width="2" stroke-dasharray="5 4"/><rect x="22" y="24" width="84" height="74" fill="url(#a)"/><path d="M34 70l60-26-22 44-10-14-14 8 4-14Z" fill="#fff"/><path d="M62 74l32-30" stroke="#9cc6ee" stroke-width="2"/>`,
    '<linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f8fe0"/><stop offset="1" stop-color="#a7d4ff"/></linearGradient>'),
  // a silver gear on a light switch (System Preferences)
  prefs: svg(`${shadow}<rect x="14" y="12" width="100" height="100" rx="20" fill="url(#a)"/><g transform="translate(64 62)"><g fill="#6f7680">${[...Array(10)].map((_, i) => `<rect x="-6" y="-38" width="12" height="16" rx="2" transform="rotate(${i * 36})"/>`).join('')}</g><circle r="28" fill="url(#b)"/><circle r="11" fill="#e9ecef" stroke="#6f7680" stroke-width="3"/></g>`,
    '<linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f5f7"/><stop offset="1" stop-color="#b9bec6"/></linearGradient><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a5acb5"/><stop offset="1" stop-color="#626a74"/></linearGradient>'),
  // the wire-mesh trash can
  trash: svg(`${shadow}<path d="M26 26h76l-8 84a6 6 0 0 1-6 5H40a6 6 0 0 1-6-5Z" fill="url(#a)" stroke="#8c939b" stroke-width="2"/>${[...Array(7)].map((_, i) => `<path d="M${36 + i * 9.5} 30l${-2 + i * 0.6} 80" stroke="#9aa1a9" stroke-width="1.6"/>`).join('')}${[...Array(6)].map((_, i) => `<path d="M${29 + i * 1.2} ${42 + i * 12}h${70 - i * 2.4}" stroke="#9aa1a9" stroke-width="1.6"/>`).join('')}<ellipse cx="64" cy="26" rx="40" ry="7" fill="#dfe3e7" stroke="#8c939b" stroke-width="2"/>`,
    '<linearGradient id="a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e9ecef" stop-opacity=".9"/><stop offset=".5" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#c9ced3" stop-opacity=".9"/></linearGradient>'),
  // a document with a red PDF band (the CV)
  pdf: svg(`${shadow}<path d="M28 8h52l24 24v80H28Z" fill="#fff" stroke="#bdbdbd" stroke-width="2"/><path d="M80 8v24h24" fill="#ececec" stroke="#bdbdbd" stroke-width="2"/>${[...Array(5)].map((_, i) => `<rect x="38" y="${40 + i * 9}" width="${i === 4 ? 30 : 54}" height="3" fill="#cfcfcf"/>`).join('')}<rect x="20" y="86" width="64" height="20" rx="4" fill="#d6262b"/><text x="52" y="101" font-family="Helvetica, Arial" font-size="14" font-weight="700" fill="#fff" text-anchor="middle">PDF</text>`),
  // the silver hard drive
  hd: svg(`${shadow}<rect x="12" y="38" width="104" height="58" rx="8" fill="url(#a)" stroke="#7d848c" stroke-width="2"/><rect x="12" y="38" width="104" height="22" rx="8" fill="#fff" opacity=".35"/><circle cx="100" cy="84" r="4" fill="#5fd35f"/><rect x="22" y="80" width="50" height="6" rx="3" fill="#8c939b"/>`,
    '<linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef0f2"/><stop offset="1" stop-color="#a9b0b8"/></linearGradient>'),
  // a loupe over two photos (Preview)
  preview: svg(`${shadow}<rect x="16" y="22" width="70" height="56" rx="3" fill="#fff" stroke="#c7c7c7" stroke-width="2" transform="rotate(-8 51 50)"/><rect x="22" y="28" width="58" height="40" fill="#7fb6e6" transform="rotate(-8 51 50)"/><rect x="36" y="34" width="70" height="56" rx="3" fill="#fff" stroke="#c7c7c7" stroke-width="2" transform="rotate(6 71 62)"/><rect x="42" y="40" width="58" height="40" fill="url(#a)" transform="rotate(6 71 62)"/><circle cx="82" cy="78" r="18" fill="#fff" fill-opacity=".35" stroke="#404850" stroke-width="6"/><path d="M95 91l16 16" stroke="#404850" stroke-width="10" stroke-linecap="round"/>`,
    '<linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcf7a"/><stop offset="1" stop-color="#e0723a"/></linearGradient>'),
  // three systems: the startup disk pane
  disk: svg(`${shadow}<rect x="16" y="30" width="96" height="66" rx="8" fill="url(#a)" stroke="#7d848c" stroke-width="2"/><circle cx="64" cy="63" r="20" fill="#c9ced3" stroke="#7d848c" stroke-width="2"/><circle cx="64" cy="63" r="5" fill="#7d848c"/>`,
    '<linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef0f2"/><stop offset="1" stop-color="#a9b0b8"/></linearGradient>'),
  // a blue globe with flags (International)
  globe: svg(`${shadow}<circle cx="64" cy="60" r="44" fill="url(#a)"/><path d="M20 60h88M64 16c-18 20-18 68 0 88M64 16c18 20 18 68 0 88M28 36h72M28 84h72" stroke="#fff" stroke-opacity=".55" stroke-width="3" fill="none"/>`,
    '<radialGradient id="a" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#9fd0ff"/><stop offset="1" stop-color="#1f62c4"/></radialGradient>'),
  // a speaker (Sound)
  sound: svg(`${shadow}<rect x="14" y="14" width="100" height="96" rx="18" fill="url(#a)"/><path d="M34 50h14l20-16v56L48 74H34Z" fill="#3b4148"/><path d="M78 46c8 8 8 24 0 32M88 38c13 13 13 35 0 48" stroke="#3b4148" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    '<linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f5f7"/><stop offset="1" stop-color="#b9bec6"/></linearGradient>'),
  // a landscape in a frame (Desktop & Screen Saver)
  wall: svg(`${shadow}<rect x="12" y="18" width="104" height="80" rx="6" fill="#2b2f36"/><rect x="18" y="24" width="92" height="68" fill="url(#a)"/><path d="M18 80c20-16 36-12 50-4s28 4 42-8v24H18Z" fill="#4a2d7a" opacity=".8"/>`,
    '<linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1a1d5e"/><stop offset=".5" stop-color="#7b3fb5"/><stop offset="1" stop-color="#e86ac8"/></linearGradient>'),
  // Time Machine: a clock turning back, green arrow round a dark dial
  timemachine: svg(`${shadow}<circle cx="64" cy="60" r="50" fill="url(#a)" stroke="#0e1114" stroke-width="2"/><circle cx="64" cy="60" r="38" fill="url(#b)"/><path d="M64 60V34M64 60l17 10" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="64" cy="60" r="4" fill="#fff"/><path d="M30 44a38 38 0 1 0 12-14" fill="none" stroke="#63d35b" stroke-width="7" stroke-linecap="round"/><path d="M30 26l14 3-6 13Z" fill="#63d35b"/>`,
    '<linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b626c"/><stop offset="1" stop-color="#1b1e23"/></linearGradient><radialGradient id="b" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="#3a4048"/><stop offset="1" stop-color="#121418"/></radialGradient>'),
  // Front Row: a black glossy box, the play sign, a blue glow
  frontrow: svg(`${shadow}<rect x="14" y="18" width="100" height="88" rx="16" fill="url(#a)" stroke="#000" stroke-width="2"/><path d="M14 52c30-14 70-14 100 0V34a16 16 0 0 0-16-16H30a16 16 0 0 0-16 16Z" fill="#fff" opacity=".16"/><path d="M52 44l30 18-30 18Z" fill="#fff"/><ellipse cx="64" cy="98" rx="34" ry="5" fill="#4aa3ff" opacity=".55"/>`,
    '<linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b3e45"/><stop offset="1" stop-color="#050506"/></linearGradient>'),
  // Dashboard: a speedometer
  dashboard: svg(`${shadow}<circle cx="64" cy="62" r="50" fill="url(#a)" stroke="#11161d" stroke-width="2"/><g stroke="#fff" stroke-width="4" stroke-linecap="round">${[...Array(9)].map((_, i) => { const a = Math.PI * (0.8 + (i / 8) * 1.4); return `<path d="M${(64 + Math.cos(a) * 36).toFixed(1)} ${(62 + Math.sin(a) * 36).toFixed(1)}L${(64 + Math.cos(a) * 44).toFixed(1)} ${(62 + Math.sin(a) * 44).toFixed(1)}"/>`; }).join('')}</g><path d="M64 62L90 38" stroke="#ff5a3c" stroke-width="5" stroke-linecap="round"/><circle cx="64" cy="62" r="7" fill="#e9edf2"/>`,
    '<radialGradient id="a" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#4c5866"/><stop offset="1" stop-color="#151a20"/></radialGradient>'),
  // the console of 2026 and Windows of 2005, as startup disks
  diskConsole: svg(`${shadow}<rect x="16" y="30" width="96" height="66" rx="8" fill="#14161c" stroke="#3b4048" stroke-width="2"/><circle cx="64" cy="63" r="18" fill="none" stroke="#fff" stroke-width="5"/><circle cx="64" cy="40" r="4" fill="#9cc0ff"/>`),
  diskXp: svg(`${shadow}<rect x="16" y="30" width="96" height="66" rx="8" fill="url(#a)" stroke="#7d848c" stroke-width="2"/><path d="M46 50l14-2 1 14-15 1Z" fill="#f25022"/><path d="M64 48l16-3-1 16-15 1Z" fill="#7fba00"/><path d="M45 66l15-1 1 14-16 2Z" fill="#00a4ef"/><path d="M64 65l15-1-1 16-15 2Z" fill="#ffb900"/>`,
    '<linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef0f2"/><stop offset="1" stop-color="#a9b0b8"/></linearGradient>'),
  diskMac: svg(`${shadow}<rect x="16" y="30" width="96" height="66" rx="8" fill="url(#a)" stroke="#7d848c" stroke-width="2"/><g transform="translate(46 44) scale(.36)"><path d="${APPLE}" fill="#5c636b"/></g>`,
    '<linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef0f2"/><stop offset="1" stop-color="#a9b0b8"/></linearGradient>'),
};

/** An icon as an <img>: a name of MICONS, or a picture URL (a project's icon). */
export const micon = (name: string, size: number, cls = '') =>
  `<img class="mi${cls ? ` ${cls}` : ''}" src="${MICONS[name] ?? name}" width="${size}" height="${size}" alt="" draggable="false">`;
