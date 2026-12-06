// Windows 7, édition MMC (2009): sky-blue glass, the orb, the Superbar, the four lights that become the flag at boot.
// Wallpapers painted here in SVG, sounds composed for this site and played live (Web Audio): nothing is copied.
import aeroCss from '../aero.css?url';
import sevenCss from '../seven.css?url';
import { tone } from '../../../scripts/sound';
import { flagSvg } from '../icons';
import type { Theme } from '../theme';
import { svgBg } from '../theme';
import { AERO_ICONS, aeroBrand, orbSvg } from './aero';

const flagInner = (id: string) => flagSvg(id, '').replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');

// « Harmonie »: a bright blue sky of light, swooshes of white and cyan, the flag glowing in the middle.
const harmonie = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
<defs>
  <radialGradient id="bg" cx=".5" cy=".45" r=".85"><stop offset="0" stop-color="#47b4f0"/><stop offset=".45" stop-color="#1477cf"/><stop offset="1" stop-color="#062f74"/></radialGradient>
  <radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#e8fbff" stop-opacity=".95"/><stop offset=".35" stop-color="#8fe0ff" stop-opacity=".45"/><stop offset="1" stop-color="#8fe0ff" stop-opacity="0"/></radialGradient>
  <linearGradient id="sw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <linearGradient id="sw2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9ff7ff" stop-opacity="0"/><stop offset=".5" stop-color="#bff6ff" stop-opacity=".55"/><stop offset="1" stop-color="#9ff7ff" stop-opacity="0"/></linearGradient>
  <filter id="b30" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="30"/></filter>
  <filter id="b6" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="b2" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="1.6"/></filter>
</defs>
<rect width="1600" height="1000" fill="url(#bg)"/>
<path d="M-100 760C300 560 620 520 820 520S1300 600 1720 420" fill="none" stroke="url(#sw)" stroke-width="120" filter="url(#b30)" opacity=".45"/>
<path d="M-100 780C300 590 620 548 820 546S1300 622 1720 446" fill="none" stroke="url(#sw)" stroke-width="10" filter="url(#b6)"/>
<path d="M-100 300C260 420 560 470 820 470S1320 380 1720 520" fill="none" stroke="url(#sw2)" stroke-width="80" filter="url(#b30)" opacity=".5"/>
<path d="M-100 330C260 442 560 494 820 494S1320 404 1720 546" fill="none" stroke="url(#sw2)" stroke-width="3" filter="url(#b2)"/>
<path d="M200 1000C420 760 620 640 820 620S1240 700 1500 1000" fill="none" stroke="url(#sw)" stroke-width="2" filter="url(#b2)" opacity=".6"/>
<ellipse cx="800" cy="490" rx="330" ry="250" fill="url(#glow)"/>
<g transform="translate(672 372) scale(2.6)" filter="url(#b2)">${flagInner('h7')}</g>
</svg>`;

// « Lagon »: turquoise water under a pale sky, in the spirit of the landscapes of the time.
const lagon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f8fd8"/><stop offset=".55" stop-color="#bfe3f7"/><stop offset=".6" stop-color="#e9f6fb"/></linearGradient>
  <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2ec4c6"/><stop offset=".5" stop-color="#0d8fb0"/><stop offset="1" stop-color="#0a5a86"/></linearGradient>
  <filter id="b" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="14"/></filter>
</defs>
<rect width="1600" height="1000" fill="url(#sky)"/>
<g fill="#fff" filter="url(#b)" opacity=".8"><ellipse cx="300" cy="240" rx="220" ry="40"/><ellipse cx="1180" cy="180" rx="280" ry="46"/><ellipse cx="820" cy="360" rx="300" ry="30"/></g>
<path d="M0 600H1600V1000H0Z" fill="url(#sea)"/>
<path d="M0 600H1600" stroke="#fff" stroke-width="3" opacity=".6"/>
<g stroke="#e6ffff" stroke-width="2" opacity=".35">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${(i * 230) % 1600} ${660 + i * 46}h${140 + i * 20}"/>`).join('')}</g>
<path d="M1060 600c60-40 160-50 260-24 90 24 180 20 280 0V600z" fill="#2c6b3a"/>
</svg>`;

export const theme: Theme = {
  css: [aeroCss, sevenCss],
  walls: {
    harmonie: { css: svgBg(harmonie, '#1477cf'), label: { fr: 'Harmonie (Windows 7)', en: 'Harmony (Windows 7)' } },
    lagon: { css: svgBg(lagon, '#2ec4c6'), label: { fr: 'Lagon', en: 'Lagoon' } },
    ciel: { css: 'radial-gradient(circle at 50% 40%, #47b4f0, #1477cf 50%, #062f74)', label: { fr: 'Ciel (dégradé)', en: 'Sky (gradient)' } },
    bleu: { css: '#245edb', label: { fr: 'Bleu uni', en: 'Solid blue' } },
  },
  wall: 'harmonie',
  icons: AERO_ICONS,
  brand: (id, S) => aeroBrand(id, '7', S.edition, 'w-brand-seven'),
  startFace: (id) => orbSvg(id, 'blue'),
  // « Démarrage de Windows »: four coloured lights swirl in and become the flag
  boot: (S) => `<div class="wb7" aria-hidden="true"><i class="r"></i><i class="g"></i><i class="b"></i><i class="y"></i>${flagSvg('wb7f', 'wb7-flag')}</div><p class="wb7-t">${S.start === 'Start' ? 'Starting Windows' : 'Démarrage de Windows'}</p><p class="wb-copy">© ${S.tribute} · Mohamed Melek Chtourou</p>`,
  sounds: {
    /** Start-up: a soft pad, four bright notes rising and settling, a warm chord under them. */
    startup: () => {
      [146.8, 220, 293.7, 370].forEach((f, i) => tone(f, 3.8, { vol: 0.04, attack: 0.7, delay: i * 0.05, type: 'triangle' }));
      [587.3, 880, 1174.7, 1108.7].forEach((f, i) => tone(f, 1.9, { vol: 0.034, attack: 0.015, delay: 0.25 + i * 0.22 }));
      [440, 554.4, 659.3, 830.6].forEach((f) => tone(f, 2.6, { vol: 0.022, attack: 0.35, delay: 1.1, type: 'sine' }));
    },
    shutdown: () => {
      [1108.7, 880, 740, 587.3].forEach((f, i) => tone(f, 1.2, { vol: 0.03, delay: i * 0.17 }));
      [293.7, 220, 146.8].forEach((f, i) => tone(f, 2.4, { vol: 0.04, attack: 0.3, delay: 0.25 + i * 0.05, type: 'triangle' }));
    },
    logon: () => { [523.3, 784, 1046.5].forEach((f, i) => tone(f, 0.8, { vol: 0.035, delay: i * 0.07, type: 'sine', attack: 0.03 })); },
    ding: () => { tone(1567.98, 0.55, { vol: 0.045, type: 'sine' }); tone(2349.3, 0.4, { vol: 0.018, delay: 0.02 }); },
    error: () => { tone(293.7, 0.45, { vol: 0.07, type: 'triangle' }); tone(220, 0.55, { vol: 0.06, type: 'triangle', delay: 0.12 }); },
    exclamation: () => { tone(880, 0.45, { vol: 0.045, type: 'sine' }); tone(659.3, 0.55, { vol: 0.04, type: 'sine', delay: 0.11 }); },
    click: () => tone(2600, 0.018, { vol: 0.022, type: 'sine' }),
  },
};
