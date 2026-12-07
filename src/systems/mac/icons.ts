// The icons of macOS Big Sur, édition MMC. Apple's own Big Sur icons, served as WebP files: the apps, Launchpad, the
// Trash, the internal disk, the folders and the preference panes, from Kevin Gutowski's collection (github.com/
// KevinGutowski/Big-Sur-Icons), and Preview from Wikipedia's 2020 copy (kept by the Wayback Machine). The projects folder
// is Apple's folder with the MMC ring embossed in the colour of Apple's own glyphs. The PDF is Big Sur's document icon for
// Preview (the collection's PNG one, its label set again as « PDF » in SF Pro, as Big Sur did). Parallels Desktop is the
// icon of Parallels Desktop 16.5 (April 2021, from Parallels' own installer) and PS Remote Play the one of PS Remote Play
// 4.1 (Sony's installer of March 2021, kept by the Wayback Machine). The Calendar is the collection's icon too, its
// « JUL 17 » taken off so that today's date is set on it, as the Dock did. Only the console of 2026 is drawn here.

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
  // Calendar: Big Sur's page, today's date set on it by calIcon
  trash: '/media/mac/trash.webp',
  pdf: '/media/mac/pdf.webp',
  folder: '/media/mac/folder.webp',
  projects: '/media/mac/folder-projects.webp',
  docsFolder: '/media/mac/folder-documents.webp',
  appsFolder: '/media/mac/folder-applications.webp',
  desktopFolder: '/media/mac/folder-desktop.webp',
  // the internal disk, also every volume of Startup Disk, as Big Sur showed them
  hd: '/media/mac/macintoshhd.webp',
  // web links open in the browser, as Spotlight showed them
  safari: '/media/mac/safari.webp',
  // Parallels Desktop 16.5: the iMac and the two red bars, filling the whole canvas as Parallels then drew it
  parallels: '/media/mac/parallels.webp',
  terminal: '/media/mac/terminal.webp',
  remoteplay: '/media/mac/remoteplay.webp',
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

/** The date set on the Calendar's page: measured on Apple's « JUL 17 » at 1024 px, the month in SF Pro Bold 168 and the
 * day in SF Pro Light 518, both centred on their advance at x 512, on baselines 293.6 and 801.7. */
const CAL_HEAD = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">')}`;
const SF = "-apple-system, BlinkMacSystemFont, system-ui, 'Helvetica Neue', Arial, sans-serif";

/** The Calendar icon carries today's date, as Big Sur's Dock drew it: Big Sur's own icon, its « JUL 17 » taken off (the
 * <img>'s background, .mi.cal), and the month and day of the date set on it as Apple set them. */
export function calIcon(d: Date, lang: string) {
  const mon = new Intl.DateTimeFormat(lang, { month: 'short' }).format(d).replace('.', '').toUpperCase();
  return CAL_HEAD + encodeURIComponent(`<g font-family="${SF}" text-anchor="middle"><text x="512" y="293.6" font-size="168" font-weight="700" fill="rgb(246,245,245)">${mon}</text><text x="512" y="801.7" font-size="518" font-weight="300" fill="rgb(44,44,44)">${d.getDate()}</text></g></svg>`);
}

/** Icons that fill their whole canvas, without Apple's margin: the Dock does not enlarge them. */
const BLEED = new Set(['parallels']);

/** An icon as an <img>: a name of MICONS, or a picture URL (a project's icon, masked to a squircle). */
export const micon = (name: string, size: number, cls = '') => {
  const own = name in MICONS || name.startsWith('data:');
  const more = BLEED.has(name) ? ' bleed' : name.startsWith(CAL_HEAD) ? ' cal' : '';
  return `<img class="mi${own ? '' : ' sq'}${more}${cls ? ` ${cls}` : ''}" src="${MICONS[name] ?? name}" width="${size}" height="${size}" alt="" draggable="false">`;
};
