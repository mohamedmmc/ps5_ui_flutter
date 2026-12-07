// The look of the running version, as its personalisation window sets it, painted on the root: XP's style and colour
// scheme (Luna blue, olive green, silver, or Classic), Vista's and 7's window colour, transparency and intensity (or
// Basic), 11's light or dark mode, accent colour and transparency effects. The choices come from the edition
// (edition.ts › appearance); the state is kept per version (settings › looks; XP's in `theme`, its old name).
import { getSet, setSet, type LookState, type Theme } from './settings';
import { ED, era, WIN } from './win';

const A = ED.appearance;

export function getLook(): LookState {
  if (ED.look === 'luna') {
    const t = getSet().theme;
    return { style: t === 'classic' ? 'classic' : 'luna', color: t === 'classic' ? A.def.color : t, glass: false, intensity: 1 };
  }
  return { style: A.def.style, color: A.def.color, glass: A.glass, intensity: A.intensity, ...getSet().looks?.[WIN] };
}

export function setLook(p: Partial<LookState>) {
  const n = { ...getLook(), ...p };
  if (ED.look === 'luna') setSet({ theme: (n.style === 'classic' ? 'classic' : n.color) as Theme });
  else setSet({ looks: { ...getSet().looks, [WIN]: n } });
}

/** The edition's colour of that id (or its first). */
export const swatch = (id: string) => A.colors.find((c) => c.id === id) ?? A.colors[0];

type RGB = [number, number, number];
const rgb = (hex: string): RGB => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a: RGB, b: RGB, t: number): RGB => a.map((v, i) => Math.round(v + (b[i] - v) * t)) as RGB;
const rgba = (c: RGB, a: number) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${Math.round(a * 1000) / 1000})`;
const BLACK: RGB = [0, 0, 0];

/** Aero's glass from one colour: the active and inactive frames, the Start menu, the taskbar (Vista's is darker). */
const AERO = era({
  xp: { gi: 0.55, giA: 0.67, sm: 0.4, tb: 0.62, tbA: 0.8 },
  seven: { gi: 0.8, giA: 0.83, sm: 0.55, tb: 0.72, tbA: 0.52 },
});
/** Basic (no glass): opaque frames, light blue; the taskbar black on Vista, blue on 7. */
const BASIC = era({
  xp: { ga: '#bccee4', gi: '#d6dfea', sm: '#1a2028', tb: '#0c0e12' },
  seven: { ga: '#b9d1ea', gi: '#d7e3f0', sm: '#3e6087', tb: '#4b6e95' },
});

export function applyLook(root: HTMLElement) {
  const k = getLook();
  root.dataset.style = k.style;
  if (ED.look === 'luna') { root.dataset.theme = k.style === 'classic' ? 'classic' : k.color; return; }
  delete root.dataset.theme;
  const set = (v: string, x: string) => root.style.setProperty(v, x);
  const c = rgb(swatch(k.color).color);
  if (ED.look === 'aero') {
    const basic = k.style === 'basic';
    root.classList.toggle('w-basic', basic);
    root.classList.toggle('w-noglass', basic || !k.glass);
    if (basic) { set('--g-a', BASIC.ga); set('--g-i', BASIC.gi); set('--sm-g', BASIC.sm); set('--tb-g', BASIC.tb); return; }
    // without transparency the frame is the colour itself, a little lighter, and opaque
    const I = k.glass ? Math.max(0.12, Math.min(0.95, k.intensity)) : 1;
    const base = k.glass ? c : mix(c, [255, 255, 255], 0.3);
    set('--g-a', rgba(base, I));
    set('--g-i', rgba(mix(c, [196, 210, 226], AERO.gi), k.glass ? I * AERO.giA : 1));
    set('--sm-g', rgba(mix(c, BLACK, AERO.sm), k.glass ? Math.min(0.92, I + 0.2) : 1));
    set('--tb-g', rgba(mix(c, BLACK, AERO.tb), k.glass ? AERO.tbA : 1));
    return;
  }
  // Fluent: the mode of Windows (taskbar, Start, menus), the accent colour, the transparency effects
  root.dataset.mode = k.style === 'dark' ? 'dark' : 'light';
  root.classList.toggle('w-noglass', !k.glass);
  set('--acc', rgba(mix(c, BLACK, 0.12), 1));
  set('--acc-l', rgba(c, 1));
  set('--x-sel', rgba(c, 1));
}
