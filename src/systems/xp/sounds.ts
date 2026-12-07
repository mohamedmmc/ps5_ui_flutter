// Windows XP sounds, composed for this site and synthesized live (Web Audio). The real recordings of each version
// (real.ts) play over them when the browser can read them.
// They follow the console's mute switch (html.muted) and XP's sound scheme (« Aucun son » silences them).
// Vista, 7 and 11 bring their own start-up, log-on, error… (themes/*.ts), over these.
import { noise, tone } from '../../scripts/sound';
import { getSet } from './settings';

const raw = {
  /** Start-up: a warm pad that opens up, then a rising chime. */
  startup: () => {
    [130.8, 196, 261.6, 329.6].forEach((f, i) => tone(f, 3.4, { vol: 0.045, attack: 0.6, delay: i * 0.05, type: 'triangle' }));
    [174.6, 261.6, 349.2, 440, 523.3].forEach((f, i) => tone(f, 3.2, { vol: 0.04, attack: 0.5, delay: 1.1 + i * 0.04, type: 'triangle' }));
    [784, 1046.5, 1318.5, 1568].forEach((f, i) => tone(f, 1.6, { vol: 0.03, attack: 0.01, delay: 0.55 + i * 0.16 }));
    tone(2093, 2.2, { vol: 0.022, attack: 0.02, delay: 1.35 });
  },
  /** Log-off / shut-down: the same colours, falling. */
  shutdown: () => {
    [1568, 1318.5, 1046.5, 784].forEach((f, i) => tone(f, 1.2, { vol: 0.03, attack: 0.01, delay: i * 0.17 }));
    [261.6, 196, 164.8, 130.8].forEach((f, i) => tone(f, 2.6, { vol: 0.04, attack: 0.3, delay: 0.3 + i * 0.05, type: 'triangle' }));
  },
  /** Log-off: the shut-down's falling colours (each version has its own recording). */
  logoff: () => raw.shutdown(),
  logon: () => { tone(660, 0.12, { vol: 0.06 }); tone(990, 0.22, { vol: 0.05, delay: 0.07 }); },
  click: () => tone(1900, 0.025, { vol: 0.035, type: 'square' }),
  open: () => { tone(740, 0.08, { vol: 0.04, type: 'triangle' }); tone(1110, 0.1, { vol: 0.03, delay: 0.04, type: 'triangle' }); },
  /** Message box. */
  ding: () => { tone(1046.5, 0.5, { vol: 0.06, type: 'triangle' }); tone(1568, 0.6, { vol: 0.035, delay: 0.02 }); },
  /** Error / critical stop. */
  error: () => { tone(220, 0.35, { vol: 0.08, type: 'square' }); tone(233, 0.35, { vol: 0.05, type: 'square', delay: 0.01 }); },
  /** Exclamation: a soft two-note warning. */
  exclamation: () => { tone(659.3, 0.3, { vol: 0.06, type: 'triangle' }); tone(523.3, 0.45, { vol: 0.05, type: 'triangle', delay: 0.12 }); },
  /** Balloon in the notification area. */
  notify: () => { tone(880, 0.25, { vol: 0.05, type: 'triangle' }); tone(1318.5, 0.4, { vol: 0.04, delay: 0.12, type: 'triangle' }); },
  minimize: () => tone(900, 0.12, { vol: 0.03, glide: 0.6, type: 'triangle' }),
  restore: () => tone(600, 0.12, { vol: 0.03, glide: 1.6, type: 'triangle' }),
  /** « Tada »: a little brass fanfare for a job well done. */
  tada: () => {
    [392, 523.3, 659.3].forEach((f, i) => tone(f, 0.16, { vol: 0.05, type: 'sawtooth', delay: i * 0.08 }));
    [523.3, 659.3, 784, 1046.5].forEach((f) => tone(f, 1.1, { vol: 0.035, type: 'sawtooth', attack: 0.02, delay: 0.3 }));
    tone(130.8, 0.6, { vol: 0.06, type: 'triangle', delay: 0.3 });
  },
  /** Paper crumpled into the Recycle Bin. */
  crumple: () => { for (let i = 0; i < 7; i++) noise(0.05 + Math.random() * 0.05, { vol: 0.09, delay: i * 0.045, freq: 1800 + Math.random() * 3000, q: 1.2 }); },
  /** A device plugged in / unplugged. */
  usbIn: () => { tone(523.3, 0.11, { vol: 0.06, type: 'triangle' }); tone(784, 0.18, { vol: 0.06, type: 'triangle', delay: 0.1 }); },
  usbOut: () => { tone(784, 0.11, { vol: 0.06, type: 'triangle' }); tone(523.3, 0.18, { vol: 0.06, type: 'triangle', delay: 0.1 }); },
  /** New mail: a bright « ding-ding ». */
  mail: () => { tone(1318.5, 0.18, { vol: 0.05, type: 'triangle' }); tone(1760, 0.3, { vol: 0.045, type: 'triangle', delay: 0.14 }); },
  /** Hard disk seeking (the boot, a defrag). */
  disk: (n = 6) => { for (let i = 0; i < n; i++) noise(0.012, { vol: 0.05, delay: i * (0.04 + Math.random() * 0.09), freq: 3500, q: 3 }); },
};

type Snd = typeof raw;
const table: Record<string, (...a: never[]) => void> = { ...raw };
/** The running version's sounds replace XP's of the same name. */
export function overrideSounds(map: Record<string, (...a: never[]) => void>) { Object.assign(table, map); }
/** The sound that plays under a name right now (the real one falls back to it). */
export const soundOf = (k: string) => table[k] as (() => void) | undefined;
/** Every sound, silenced when the sound scheme is « Aucun son ». */
export const xsnd = Object.fromEntries(
  Object.keys(raw).map((k) => [k, (...a: unknown[]) => { if (getSet().sounds !== 'none') (table[k] as (...x: unknown[]) => void)(...a); }]),
) as Snd;
