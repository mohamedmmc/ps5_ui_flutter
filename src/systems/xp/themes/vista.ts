// Windows Vista, édition MMC (2007): black glass, the Aurora, the orb, the green bar of the boot, the Sidebar.
// Wallpapers painted here in SVG, sounds composed for this site and played live (Web Audio): nothing is copied.
import aeroCss from '../aero.css?url';
import vistaCss from '../vista.css?url';
import { noise, tone } from '../../../scripts/sound';
import type { Theme } from '../theme';
import { svgBg } from '../theme';
import { AERO_ICONS, aeroBrand, orbSvg } from './aero';

// « Aurore »: the deep blue-green night of Vista, ribbons of light sweeping up from the lower left.
const aurore = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
<defs>
  <radialGradient id="bg" cx=".25" cy=".85" r="1.2"><stop offset="0" stop-color="#2a8f7a"/><stop offset=".28" stop-color="#0f4f63"/><stop offset=".62" stop-color="#06233d"/><stop offset="1" stop-color="#020a16"/></radialGradient>
  <linearGradient id="r1" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#9dff6a" stop-opacity="0"/><stop offset=".3" stop-color="#7cf08a" stop-opacity=".85"/><stop offset=".65" stop-color="#2fd0d8" stop-opacity=".6"/><stop offset="1" stop-color="#2f7cff" stop-opacity="0"/></linearGradient>
  <linearGradient id="r2" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#d8ff7a" stop-opacity="0"/><stop offset=".4" stop-color="#d8ffb0" stop-opacity=".9"/><stop offset="1" stop-color="#6ae0ff" stop-opacity="0"/></linearGradient>
  <linearGradient id="r3" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#1a6dff" stop-opacity="0"/><stop offset=".5" stop-color="#3aa0ff" stop-opacity=".55"/><stop offset="1" stop-color="#7a5cff" stop-opacity="0"/></linearGradient>
  <filter id="b40" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="40"/></filter>
  <filter id="b12" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="12"/></filter>
  <filter id="b3" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="2.5"/></filter>
</defs>
<rect width="1600" height="1000" fill="url(#bg)"/>
<path d="M-120 1040C220 820 420 760 700 640S1240 330 1720 160L1720 420C1260 520 960 700 700 800S260 980 -120 1100Z" fill="url(#r3)" filter="url(#b40)"/>
<path d="M-120 980C200 790 480 720 760 590S1260 300 1720 130" fill="none" stroke="url(#r1)" stroke-width="150" filter="url(#b40)"/>
<path d="M-120 1000C220 800 500 740 780 610S1280 320 1720 160" fill="none" stroke="url(#r1)" stroke-width="44" filter="url(#b12)" opacity=".9"/>
<path d="M-120 1010C220 812 500 752 780 622S1280 334 1720 176" fill="none" stroke="url(#r2)" stroke-width="5" filter="url(#b3)"/>
<path d="M-120 1060C260 860 560 800 840 690S1320 420 1720 300" fill="none" stroke="url(#r2)" stroke-width="2.5" filter="url(#b3)" opacity=".7"/>
<path d="M-120 930C180 760 440 690 720 560S1240 260 1720 70" fill="none" stroke="url(#r2)" stroke-width="2" filter="url(#b3)" opacity=".55"/>
<g fill="#fff" opacity=".5">${[[180, 120], [420, 80], [640, 200], [980, 90], [1240, 60], [1460, 240], [1320, 420], [880, 300], [300, 300], [1540, 80]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${1 + (i % 3) * 0.6}"/>`).join('')}</g>
</svg>`;

// « Vague » : the light ribbons on a lighter teal, the wallpaper of the box.
const vague = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#06406a"/><stop offset=".55" stop-color="#0a7a8a"/><stop offset="1" stop-color="#43b58a"/></linearGradient>
  <linearGradient id="w" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#e8fff6" stop-opacity=".8"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <filter id="b" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>
  <filter id="s" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>
</defs>
<rect width="1600" height="1000" fill="url(#bg)"/>
${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M-100 ${520 + i * 40}C300 ${380 + i * 30} 700 ${760 - i * 20} 1100 ${560 + i * 18}S1500 ${360 + i * 26} 1720 ${420 + i * 30}" fill="none" stroke="url(#w)" stroke-width="${i % 2 ? 2 : 60}" ${i % 2 ? 'filter="url(#s)"' : 'filter="url(#b)" opacity=".35"'}/>`).join('')}
</svg>`;

export const theme: Theme = {
  css: [aeroCss, vistaCss],
  walls: {
    aurore: { css: svgBg(aurore, '#06233d'), label: { fr: 'Aurore (Windows Vista)', en: 'Aurora (Windows Vista)' } },
    vague: { css: svgBg(vague, '#0a7a8a'), label: { fr: 'Vague', en: 'Wave' } },
    nuit: { css: 'radial-gradient(circle at 30% 80%, #1d6f78, #06233d 55%, #020a16)', label: { fr: 'Nuit (dégradé)', en: 'Night (gradient)' } },
    bleu: { css: '#2b5797', label: { fr: 'Bleu uni', en: 'Solid blue' } },
  },
  wall: 'aurore',
  icons: AERO_ICONS,
  brand: (id, S) => aeroBrand(id, 'Vista', S.edition, 'w-brand-vista'),
  startFace: (id) => orbSvg(id, 'black'),
  // a dark screen, a thin bar where green lights glide, the copyright line at the bottom
  boot: (S) => `<div class="wbv-bar" aria-hidden="true"><i></i></div><p class="wb-copy">© ${S.tribute} · Mohamed Melek Chtourou</p>`,
  sounds: {
    /** Start-up: a slow swell of strings, then a shower of glass bells (Lydian), a long airy tail. */
    startup: () => {
      [65.4, 98, 130.8, 164.8, 246.9].forEach((f, i) => tone(f, 5.4, { vol: 0.045, attack: 1.6, delay: i * 0.08, type: 'triangle' }));
      [523.3, 659.3, 740, 987.8, 1174.7, 1480].forEach((f, i) => tone(f, 2.6, { vol: 0.026, attack: 0.02, delay: 1.3 + i * 0.13 }));
      [392, 493.9, 587.3, 740].forEach((f) => tone(f, 3.6, { vol: 0.03, attack: 0.5, delay: 2.2, type: 'sine' }));
      noise(2.4, { vol: 0.012, freq: 6000, q: 0.5, delay: 1.2 });
    },
    shutdown: () => {
      [987.8, 740, 587.3, 493.9].forEach((f, i) => tone(f, 1.4, { vol: 0.026, delay: i * 0.18 }));
      [246.9, 164.8, 130.8, 98].forEach((f, i) => tone(f, 2.8, { vol: 0.04, attack: 0.4, delay: 0.3 + i * 0.06, type: 'triangle' }));
    },
    logon: () => { [440, 659.3, 880].forEach((f, i) => tone(f, 0.9, { vol: 0.035, delay: i * 0.06, type: 'sine', attack: 0.04 })); },
    ding: () => { tone(1318.5, 0.6, { vol: 0.05, type: 'sine' }); tone(1975.5, 0.5, { vol: 0.02, delay: 0.03 }); },
    error: () => { tone(311.1, 0.5, { vol: 0.07, type: 'triangle' }); tone(207.7, 0.6, { vol: 0.06, type: 'triangle', delay: 0.14 }); },
    exclamation: () => { tone(830.6, 0.5, { vol: 0.05, type: 'sine' }); tone(622.3, 0.6, { vol: 0.04, type: 'sine', delay: 0.12 }); },
    click: () => tone(2400, 0.02, { vol: 0.025, type: 'sine' }),
  },
};
