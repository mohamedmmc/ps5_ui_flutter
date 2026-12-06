// The icons of macOS Big Sur, édition MMC. The core app icons (Finder, Mail, Photos, TV, Contacts, Preview,
// System Preferences, Time Machine, Mission Control, Trash, Terminal) are Apple's originals, extracted from macOS
// and served as WebP files. The rest (Launchpad, Calendar, folders, disks, Parallels, Remote Play, the console
// and the preference panes) are drawn for the site in the manner of 2020.

/** A superellipse (n = 5), the squircle of Big Sur's icons: 104 px wide in a 128 px box. */
function squircle(o = 12, s = 104, n = 5) {
  const c = o + s / 2, r = s / 2, pts: string[] = [];
  for (let i = 0; i < 64; i++) {
    const t = (i / 64) * Math.PI * 2, ct = Math.cos(t), st = Math.sin(t);
    const x = c + r * Math.sign(ct) * Math.abs(ct) ** (2 / n), y = c + r * Math.sign(st) * Math.abs(st) ** (2 / n);
    pts.push(`${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return `M${pts.join('L')}Z`;
}
export const SQ = squircle();
const SHADOW = '<filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="2.2" stdDeviation="2.4" flood-color="#000" flood-opacity=".28"/></filter>';
const svg = (body: string, defs = '') =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><defs>${SHADOW}${defs}</defs>${body}</svg>`)}`;
const lin = (id: string, a: string, b: string, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
/** The squircle filled with a gradient, its shadow under it and a thin light rim on top. */
const plate = (fill: string, rim = '#fff') => `<path d="${SQ}" fill="${fill}" filter="url(#sh)"/><path d="${SQ}" fill="none" stroke="${rim}" stroke-opacity=".22" stroke-width="1"/>`;

/** The apple, drawn for the site (path shared with the menu bar, the boot screen and About This Mac). */
export const APPLE = 'M50 27C44 23 36 20 28 21C12 23 4 36 4 52C4 72 16 94 28 96C35 97 40 93 50 93C60 93 65 97 72 96C82 94 90 80 94 70C84 65 78 56 79 46C80 38 85 32 90 29C84 22 76 20 70 21C62 21 56 24 50 27ZM50 22C49 12 56 4 66 2C67 12 60 20 50 22Z';
export const appleSvg = (fill = 'currentColor') => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${APPLE}" fill="${fill}"/></svg>`;

// the folder of Big Sur: a flat, rounded, sky-blue folder, its back a shade darker
const FOLDER_DEFS = lin('fb', '#5ab6f5', '#3797e4') + lin('ff', '#8fd0fb', '#58b2f2');
const folderWith = (glyph = '') => svg(`<g filter="url(#sh)"><path d="M10 32a8 8 0 0 1 8-8h28c3 0 5 1 7 3l5 5h52a8 8 0 0 1 8 8v58a8 8 0 0 1-8 8H18a8 8 0 0 1-8-8Z" fill="url(#fb)"/><path d="M10 46a7 7 0 0 1 7-7h94a7 7 0 0 1 7 7v52a8 8 0 0 1-8 8H18a8 8 0 0 1-8-8Z" fill="url(#ff)"/></g><path d="M17 40h94" stroke="#fff" stroke-opacity=".55" stroke-width="1.5"/>${glyph}`, FOLDER_DEFS);
const disk = (face: string, defs = '') => svg(`<g filter="url(#sh)"><rect x="14" y="34" width="100" height="64" rx="10" fill="url(#dk)"/><rect x="14" y="34" width="100" height="30" rx="10" fill="#fff" opacity=".35"/></g><rect x="14.5" y="34.5" width="99" height="63" rx="9.5" fill="none" stroke="#5b6066" stroke-opacity=".45"/>${face}`, lin('dk', '#eceef1', '#a9afb7') + defs);

export const MICONS: Record<string, string> = {
  finder: '/media/mac/finder.webp',
  // Launchpad: a silver plate, nine coloured tiles
  launchpad: svg(`${plate('url(#a)')}${['#ff5f57', '#ffbd2e', '#28c840', '#22b7f0', '#5b6cff', '#bf5af2', '#ff6fb0', '#ff9f0a', '#64d2a5'].map((c, i) => `<rect x="${33 + (i % 3) * 22}" y="${33 + Math.floor(i / 3) * 22}" width="18" height="18" rx="5" fill="${c}"/>`).join('')}`,
    lin('a', '#f5f6f8', '#b9bcc4')),
  mail: '/media/mac/mail.webp',
  photos: '/media/mac/photos.webp',
  tv: '/media/mac/tv.webp',
  contacts: '/media/mac/contacts.webp',
  preview: '/media/mac/preview.webp',
  prefs: '/media/mac/prefs.webp',
  timemachine: '/media/mac/timemachine.webp',
  missioncontrol: '/media/mac/missioncontrol.webp',
  // Calendar (the icon of the date, drawn with today's day by calIcon)
  trash: '/media/mac/trash.webp',
  // a document: a white page, the corner folded, a red band
  pdf: svg(`<g filter="url(#sh)"><path d="M30 10h48l24 24v80a4 4 0 0 1-4 4H30a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4Z" fill="#fff"/></g><path d="M78 10v20a4 4 0 0 0 4 4h20" fill="#e4e6ea"/>${[...Array(6)].map((_, i) => `<rect x="38" y="${44 + i * 9}" width="${i === 5 ? 30 : 52}" height="3" rx="1.5" fill="#d3d6db"/>`).join('')}<rect x="38" y="98" width="52" height="14" rx="4" fill="#e5383b"/><text x="64" y="109" font-family="-apple-system, 'Helvetica Neue', Arial, sans-serif" font-size="11" font-weight="700" fill="#fff" text-anchor="middle">PDF</text>`),
  folder: folderWith(),
  // a folder with the MMC ring embossed on it (the projects)
  projects: folderWith('<circle cx="64" cy="75" r="16" fill="none" stroke="#2f86d6" stroke-width="5" opacity=".75"/><circle cx="64" cy="55" r="4" fill="#2f86d6" opacity=".75"/>'),
  docsFolder: folderWith('<path d="M56 60h12l8 8v22H56Z" fill="none" stroke="#2f86d6" stroke-width="3.5" stroke-linejoin="round" opacity=".75"/>'),
  appsFolder: folderWith('<path d="M52 92l12-30 12 30M57 80h14" fill="none" stroke="#2f86d6" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/>'),
  desktopFolder: folderWith('<rect x="48" y="62" width="32" height="22" rx="3" fill="none" stroke="#2f86d6" stroke-width="3.5" opacity=".75"/><path d="M58 90h12" stroke="#2f86d6" stroke-width="3.5" stroke-linecap="round" opacity=".75"/>'),
  recentsFolder: folderWith('<circle cx="64" cy="75" r="15" fill="none" stroke="#2f86d6" stroke-width="3.5" opacity=".75"/><path d="M64 66v10l6 4" fill="none" stroke="#2f86d6" stroke-width="3.5" stroke-linecap="round" opacity=".75"/>'),
  // the internal drive: silver, a slit and a green light
  hd: disk('<rect x="26" y="80" width="46" height="5" rx="2.5" fill="#8c939b"/><circle cx="100" cy="82" r="3.5" fill="#34c759"/>'),
  // the startup disks: Big Sur, Windows, the console
  diskMac: disk(`<g transform="translate(51 46) scale(.27)"><path d="${APPLE}" fill="#6a7078"/></g>`),
  diskWin: disk('<g transform="translate(50 46)"><rect width="13" height="13" rx="1" fill="#2a8de0"/><rect x="15" width="13" height="13" rx="1" fill="#2a8de0"/><rect y="15" width="13" height="13" rx="1" fill="#2a8de0"/><rect x="15" y="15" width="13" height="13" rx="1" fill="#2a8de0"/></g>'),
  diskConsole: svg(`<g filter="url(#sh)"><rect x="14" y="34" width="100" height="64" rx="10" fill="url(#a)"/></g><circle cx="64" cy="68" r="15" fill="none" stroke="#fff" stroke-width="5"/><circle cx="64" cy="47" r="4" fill="#8fb8ff"/>`, lin('a', '#2c2f36', '#0c0d10')),
  // Parallels Desktop (an homage, drawn for the site): a pale plate, a virtual screen with its own desktop, and the two red
  // bars of « parallels » standing beside it
  parallels: svg(`${plate('url(#a)', '#000')}<rect x="24" y="36" width="64" height="48" rx="6" fill="#2b2f38"/><rect x="28" y="40" width="56" height="40" rx="3" fill="url(#s)"/><path d="M28 70l14-9 12 6 14-11 16 10v11a3 3 0 0 1-3 3H31a3 3 0 0 1-3-3Z" fill="#3f8f4a" opacity=".85"/><rect x="28" y="76" width="56" height="4" fill="#1f4fb8"/><rect x="20" y="86" width="72" height="5" rx="2.5" fill="#9aa1ab"/><rect x="94" y="28" width="7" height="72" rx="2" fill="url(#r)"/><rect x="104" y="28" width="7" height="72" rx="2" fill="url(#r)"/>`,
    lin('a', '#ffffff', '#dfe2e7') + lin('s', '#7cc0ff', '#3a86e8') + lin('r', '#ff5a4f', '#d81f26')),
  terminal: '/media/mac/terminal.webp',
  // PS Remote Play (an homage): a deep blue plate, a white gamepad
  remoteplay: svg(`${plate('url(#a)')}<path d="M40 50h48c10 0 16 8 18 20l3 16c1 8-8 12-14 6l-9-9H42l-9 9c-6 6-15 2-14-6l3-16c2-12 8-20 18-20Z" fill="#fff"/><path d="M42 62v12M36 68h12" stroke="#1d4fc4" stroke-width="4" stroke-linecap="round"/><circle cx="82" cy="62" r="3.2" fill="#1d4fc4"/><circle cx="90" cy="69" r="3.2" fill="#1d4fc4"/><circle cx="74" cy="69" r="3.2" fill="#1d4fc4"/><circle cx="82" cy="76" r="3.2" fill="#1d4fc4"/>`,
    lin('a', '#3d86ff', '#0b2f9e')),
  // the console of 2026, as an app (TV, Launchpad): a black plate and the MMC ring
  console: svg(`${plate('url(#a)')}<circle cx="64" cy="70" r="20" fill="none" stroke="#fff" stroke-width="6"/><circle cx="64" cy="40" r="5" fill="#8fb8ff"/>`, lin('a', '#2d3038', '#08090b')),
  // System Preferences panes
  general: svg(`${plate('url(#a)')}<rect x="30" y="38" width="68" height="52" rx="8" fill="#f2f3f5"/><rect x="38" y="48" width="34" height="5" rx="2.5" fill="#9ca1a9"/><rect x="38" y="60" width="26" height="5" rx="2.5" fill="#9ca1a9"/><rect x="38" y="74" width="30" height="10" rx="5" fill="#34c759"/><circle cx="62" cy="79" r="4" fill="#fff"/><rect x="76" y="74" width="14" height="10" rx="5" fill="#0a84ff"/>`,
    lin('a', '#a3a6ad', '#5f636b')),
  wall: svg(`${plate('url(#a)')}<clipPath id="c"><rect x="26" y="34" width="76" height="56" rx="6"/></clipPath><g clip-path="url(#c)"><rect x="26" y="34" width="76" height="56" fill="url(#k)"/><path d="M26 76l18-14 12 8 16-16 30 24v12H26Z" fill="#4a2f6e"/><path d="M26 84l22-10 18 6 14-6 22 8v8H26Z" fill="#1d2c55"/></g><rect x="26" y="34" width="76" height="56" rx="6" fill="none" stroke="#fff" stroke-width="3"/>`,
    lin('a', '#5ab0ff', '#1a62d6') + lin('k', '#ffb07a', '#b46bd6')),
  dock: svg(`${plate('url(#a)')}<rect x="26" y="34" width="76" height="56" rx="6" fill="#eef1f5"/><rect x="34" y="74" width="60" height="12" rx="4" fill="#c9ced6"/>${['#0a84ff', '#30d158', '#ff9f0a', '#ff453a'].map((c, i) => `<rect x="${38 + i * 14}" y="76" width="10" height="8" rx="2.5" fill="${c}"/>`).join('')}`,
    lin('a', '#3a3d44', '#141518')),
  globe: svg(`${plate('url(#a)')}<circle cx="64" cy="64" r="32" fill="url(#g)"/><path d="M32 64h64M64 32c-14 16-14 48 0 64M64 32c14 16 14 48 0 64M37 48h54M37 80h54" stroke="#fff" stroke-opacity=".6" stroke-width="2.5" fill="none"/>`,
    lin('a', '#d9dde3', '#9aa0a9') + '<radialGradient id="g" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#7cc4ff"/><stop offset="1" stop-color="#1360d8"/></radialGradient>'),
  sound: svg(`${plate('url(#a)')}<path d="M36 52h14l18-15v54L50 76H36Z" fill="#3b4048"/><path d="M78 50c7 8 7 20 0 28M87 42c12 12 12 32 0 44" stroke="#3b4048" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    lin('a', '#f3f4f6', '#b8bcc3')),
  notif: svg(`${plate('url(#a)')}<rect x="30" y="38" width="68" height="20" rx="6" fill="#fff"/><rect x="30" y="64" width="68" height="20" rx="6" fill="#fff" opacity=".85"/><circle cx="40" cy="48" r="5" fill="#ff453a"/><circle cx="40" cy="74" r="5" fill="#ff453a" opacity=".85"/><rect x="50" y="45" width="38" height="5" rx="2.5" fill="#c9ccd2"/><rect x="50" y="71" width="30" height="5" rx="2.5" fill="#c9ccd2"/>`,
    lin('a', '#ff6b61', '#d92d23')),
  access: svg(`${plate('url(#a)')}<circle cx="64" cy="64" r="32" fill="#fff"/><circle cx="64" cy="46" r="6" fill="#0a6fe0"/><path d="M44 56h40M64 56v18l-10 18M64 74l10 18" stroke="#0a6fe0" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
    lin('a', '#4aa8ff', '#0b5fd0')),
  spotlightIcon: svg(`${plate('url(#a)')}<circle cx="58" cy="58" r="20" fill="none" stroke="#fff" stroke-width="8"/><path d="M73 73l18 18" stroke="#fff" stroke-width="10" stroke-linecap="round"/>`,
    lin('a', '#a3a6ad', '#5f636b')),
  mouse: svg(`${plate('url(#a)')}<rect x="44" y="28" width="40" height="72" rx="20" fill="#fff"/><path d="M64 28v24M44 52h40" stroke="#c2c6cc" stroke-width="2"/><rect x="61" y="36" width="6" height="11" rx="3" fill="#9aa0a8"/>`,
    lin('a', '#d9dde3', '#9aa0a9')),
};
// Windows XP's door to the Mac (src/systems/xp/apps/leopard.ts) still asks for Leopard's Dashboard and Front Row:
// their Big Sur heirs answer, the widgets and TV.
MICONS.dashboard = MICONS.notif;
MICONS.frontrow = MICONS.tv;

/** The Calendar icon carries the date, as on the Mac: the month in red, the day in big figures. */
export function calIcon(d: Date, lang: string) {
  const mon = new Intl.DateTimeFormat(lang, { month: 'short' }).format(d).replace('.', '').toUpperCase();
  return svg(`${plate('url(#a)', '#000')}<text x="64" y="44" font-family="-apple-system, 'Helvetica Neue', Arial, sans-serif" font-size="17" font-weight="600" fill="#ff3b30" text-anchor="middle">${mon}</text><text x="64" y="98" font-family="-apple-system, 'Helvetica Neue', Arial, sans-serif" font-size="56" font-weight="300" fill="#1d1d1f" text-anchor="middle">${d.getDate()}</text>`,
    lin('a', '#ffffff', '#ededed'));
}

/** An icon as an <img>: a name of MICONS, or a picture URL (a project's icon, masked to a squircle). */
export const micon = (name: string, size: number, cls = '') => {
  const own = name in MICONS || name.startsWith('data:');
  return `<img class="mi${own ? '' : ' sq'}${cls ? ` ${cls}` : ''}" src="${MICONS[name] ?? name}" width="${size}" height="${size}" alt="" draggable="false">`;
};
