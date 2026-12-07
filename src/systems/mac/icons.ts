// The icons of macOS Big Sur, édition MMC. Apple's own Big Sur icons, served as WebP files: the apps, Launchpad, the
// Trash, the internal disk, the folders and the preference panes, from Kevin Gutowski's collection (github.com/
// KevinGutowski/Big-Sur-Icons), and Preview from Wikipedia's 2020 copy (kept by the Wayback Machine). The projects folder
// is Apple's folder with the MMC ring embossed in the colour of Apple's own glyphs. Only what has no Big Sur original is
// drawn here: the Calendar with today's date, the PDF, Parallels Desktop, PS Remote Play and the console.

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

export const MICONS: Record<string, string> = {
  finder: '/media/mac/finder.webp',
  launchpad: '/media/mac/launchpad.webp',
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
  folder: '/media/mac/folder.webp',
  projects: '/media/mac/folder-projects.webp',
  docsFolder: '/media/mac/folder-documents.webp',
  appsFolder: '/media/mac/folder-applications.webp',
  desktopFolder: '/media/mac/folder-desktop.webp',
  // the internal disk, also every volume of Startup Disk, as Big Sur showed them
  hd: '/media/mac/macintoshhd.webp',
  // web links open in the browser, as Spotlight showed them
  safari: '/media/mac/safari.webp',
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
  general: '/media/mac/pane-general.webp',
  wall: '/media/mac/pane-wall.webp',
  dock: '/media/mac/pane-dock.webp',
  globe: '/media/mac/pane-globe.webp',
  sound: '/media/mac/pane-sound.webp',
  notif: '/media/mac/pane-notif.webp',
  access: '/media/mac/pane-access.webp',
  spotlightIcon: '/media/mac/pane-spotlight.webp',
  mouse: '/media/mac/pane-mouse.webp',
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
