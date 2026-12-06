// Desktop wallpapers painted for this site (vector). The real ones of each version (real.ts) replace them.
// « Colline » is the default: a green hill under a deep blue sky with soft clouds, in the spirit of the XP era.

const colline = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b4fc4"/><stop offset=".45" stop-color="#3687e6"/><stop offset=".78" stop-color="#8fc4f2"/><stop offset="1" stop-color="#d4ebfb"/></linearGradient>
  <linearGradient id="hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9bd64e"/><stop offset=".22" stop-color="#6ab82f"/><stop offset=".6" stop-color="#3f8d1d"/><stop offset="1" stop-color="#255e10"/></linearGradient>
  <linearGradient id="far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb257"/><stop offset="1" stop-color="#3f7a2a"/></linearGradient>
  <radialGradient id="sun" cx=".72" cy=".38" r=".55"><stop offset="0" stop-color="#fffbe0" stop-opacity=".55"/><stop offset="1" stop-color="#fffbe0" stop-opacity="0"/></radialGradient>
  <radialGradient id="crest" cx=".35" cy=".55" r=".5"><stop offset="0" stop-color="#d8f58a" stop-opacity=".55"/><stop offset="1" stop-color="#d8f58a" stop-opacity="0"/></radialGradient>
  <filter id="soft" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="16"/></filter>
  <filter id="softer" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="30"/></filter>
  <filter id="grass" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9 .35" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 .12  0 0 0 0 .3  0 0 0 0 .05  0 0 0 .55 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
</defs>
<rect width="1600" height="1000" fill="url(#sky)"/>
<rect width="1600" height="1000" fill="url(#sun)"/>
<g fill="#fff" filter="url(#softer)" opacity=".55"><ellipse cx="260" cy="150" rx="260" ry="46"/><ellipse cx="1180" cy="120" rx="300" ry="40"/><ellipse cx="760" cy="300" rx="360" ry="34"/></g>
<g fill="#fff" filter="url(#soft)">
  <g opacity=".92"><ellipse cx="1080" cy="300" rx="120" ry="52"/><ellipse cx="1170" cy="270" rx="95" ry="62"/><ellipse cx="1260" cy="305" rx="110" ry="46"/><ellipse cx="1150" cy="330" rx="190" ry="34"/></g>
  <g opacity=".85"><ellipse cx="380" cy="360" rx="90" ry="40"/><ellipse cx="450" cy="335" rx="70" ry="48"/><ellipse cx="520" cy="365" rx="85" ry="36"/><ellipse cx="450" cy="385" rx="150" ry="26"/></g>
  <g opacity=".7"><ellipse cx="1480" cy="430" rx="80" ry="30"/><ellipse cx="1420" cy="445" rx="110" ry="22"/><ellipse cx="160" cy="470" rx="120" ry="24"/><ellipse cx="760" cy="470" rx="90" ry="20"/></g>
</g>
<path d="M0 660C180 600 380 585 560 610C700 630 780 650 860 640L860 1000H0Z" fill="url(#far)" opacity=".85"/>
<path d="M0 700C220 610 470 560 760 575C1030 590 1250 660 1600 640V1000H0Z" fill="url(#hill)"/>
<path d="M0 700C220 610 470 560 760 575C1030 590 1250 660 1600 640V1000H0Z" fill="url(#crest)"/>
<path d="M0 700C220 610 470 560 760 575C1030 590 1250 660 1600 640V1000H0Z" filter="url(#grass)" fill="#000"/>
<path d="M0 702C220 612 470 562 760 577C1030 592 1250 662 1600 642" fill="none" stroke="#c9ef7a" stroke-width="3" opacity=".45"/>
</svg>`;

// « Azul »: deep water-blue with soft light ribbons, in the spirit of the abstract XP wallpapers.
const azul = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
<defs>
  <radialGradient id="b" cx=".35" cy=".3" r=".95"><stop offset="0" stop-color="#3d9bf0"/><stop offset=".45" stop-color="#0b5fc7"/><stop offset="1" stop-color="#03215f"/></radialGradient>
  <filter id="g" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>
  <filter id="g2" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
</defs>
<rect width="1600" height="1000" fill="url(#b)"/>
<g fill="none" stroke-linecap="round">
  <path d="M-100 620C250 430 520 760 860 560S1400 300 1720 470" stroke="#9fe0ff" stroke-width="90" opacity=".22" filter="url(#g)"/>
  <path d="M-100 700C260 520 560 820 900 640S1420 400 1720 560" stroke="#c6f1ff" stroke-width="14" opacity=".55" filter="url(#g2)"/>
  <path d="M-100 380C300 260 600 520 980 360S1450 180 1720 260" stroke="#7fd0ff" stroke-width="60" opacity=".18" filter="url(#g)"/>
  <path d="M-100 420C300 300 620 560 980 400S1450 220 1720 300" stroke="#e2f7ff" stroke-width="6" opacity=".5" filter="url(#g2)"/>
</g>
</svg>`;

// « Aube »: a dawn sky over dark hills.
const aube = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
<defs>
  <linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2a6b"/><stop offset=".45" stop-color="#7a4f9a"/><stop offset=".72" stop-color="#f08a5d"/><stop offset=".85" stop-color="#ffd59a"/></linearGradient>
  <radialGradient id="sun" cx=".62" cy=".8" r=".3"><stop offset="0" stop-color="#fff6d6"/><stop offset=".3" stop-color="#ffd59a" stop-opacity=".8"/><stop offset="1" stop-color="#ffd59a" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1600" height="1000" fill="url(#s)"/>
<rect width="1600" height="1000" fill="url(#sun)"/>
<path d="M0 760C200 690 360 700 520 740S860 650 1040 690S1380 760 1600 700V1000H0Z" fill="#3b2a4f"/>
<path d="M0 840C260 780 520 800 760 830S1220 770 1600 810V1000H0Z" fill="#1c1430"/>
</svg>`;

const svgUrl = (s: string) => `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}") center / cover no-repeat`;

export const WALLPAPERS: Record<string, { css: string; label: Record<'fr' | 'en', string>; thumb?: string }> = {
  colline: { css: `${svgUrl(colline)}, #3a6ea5`, label: { fr: 'Colline', en: 'Hill' } },
  azul: { css: `${svgUrl(azul)}, #0b5fc7`, label: { fr: 'Azul', en: 'Azul' } },
  aube: { css: `${svgUrl(aube)}, #7a4f9a`, label: { fr: 'Aube', en: 'Dawn' } },
  bleu: { css: '#3a6ea5', label: { fr: 'Bleu (classique)', en: 'Blue (classic)' } },
};

let DEFAULT = 'colline';
/** Vista, 7 and 11 paint their own wallpapers (themes/*.ts): they replace XP's in Display and on the desktop. */
export function useWallpapers(walls: typeof WALLPAPERS, def: string) {
  for (const k of Object.keys(WALLPAPERS)) delete WALLPAPERS[k];
  Object.assign(WALLPAPERS, walls);
  DEFAULT = def;
}
export const defaultWall = () => DEFAULT;
export const wallpaperCss = (id: string | null) => (WALLPAPERS[id ?? ''] ?? WALLPAPERS[DEFAULT]).css;
/** A small version for previews (Display, Settings): the thumbnail of a real wallpaper. */
export const wallpaperThumb = (id: string | null) => { const w = WALLPAPERS[id ?? ''] ?? WALLPAPERS[DEFAULT]; return w.thumb ? `#1c3f7a url("${w.thumb}") center / cover no-repeat` : w.css; };
