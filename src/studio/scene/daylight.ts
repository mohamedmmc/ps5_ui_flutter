// The light outside, hour by hour. The window of the desk looks on the gulf of Tunis, and the clocks of the studio give
// the time of Tunis: the sky follows the real sun there, whatever the season. Everything depends on one number, how high
// the sun is, in degrees; below zero, it has set.
import { blend, clamp, ease } from '../core/math';

const RAD = Math.PI / 180, LATITUDE = 36.87, LONGITUDE = 10.32;
const { asin, atan2, cos, sin } = Math;

/** Where the sun is above Tunis, and whether it is on its way up. */
function sunAbove(date: Date) {
  const days = date.getTime() / 864e5 - 10957.5, tilt = 23.439 * RAD, turn = (357.529 + 0.98560028 * days) * RAD;
  const along = (280.459 + 0.98564736 * days + 1.915 * sin(turn) + 0.02 * sin(2 * turn)) * RAD;
  const north = asin(sin(tilt) * sin(along)), east = atan2(cos(tilt) * sin(along), cos(along));
  const hour = (280.46061837 + 360.98564736629 * days + LONGITUDE) * RAD - east, lat = LATITUDE * RAD;
  return { height: asin(sin(lat) * sin(north) + cos(lat) * cos(north) * cos(hour)) / RAD, rising: sin(hour) < 0 };
}

/** The colours of one moment: the air from the horizon to the top, the glow around the sun (far, then near), the clouds
 *  (shade, light), the mountains (far, near), the sea, the houses, the sails. Then what comes in the room. */
interface Moment { sun: number; hues: string; room: [number, number, number] }
const NIGHT: Moment = { sun: -13, hues: '7a587e 50467f 29306e 121a4a 060920 000000 000000 1a1c40 575e94 2b2e61 16183d 1d2152 0b0d21 666b96', room: [0.035, 0.055, 0.13] };
const DUSK: Moment = { sun: -4.5, hues: 'ee8f62 bd647c 6c4a8a 2f3578 0f1640 ff5a3c ff8a58 553769 ee8a84 6b4a7c 3a2756 54427c 1d1636 cf9fa4', room: [0.17, 0.085, 0.12] };
const SUNRISE: Moment = { sun: 1.5, hues: 'ffcb78 ff9f55 d8705a 6f4f74 1d2149 ff8024 ffb352 804754 ffb873 8a5262 573350 a8746c 3a2236 facb9c', room: [0.5, 0.235, 0.1] };
const SUNSET: Moment = { sun: 1.5, hues: 'ffb075 f78773 c45e80 664082 171745 ff5c42 ff9e5c 6b386e ff9980 784278 4a2b5e 93607f 2b1a3d fac2ad', room: [0.5, 0.17, 0.085] };
const LOW: Moment = { sun: 9, hues: 'ffe3b8 f6d3b4 c3c4cf 7fa3cf 4674b4 ffb870 ffd9a0 a79db0 ffefd8 9a98b4 5b5f80 6f97ae cdbcb0 fff6e6', room: [1.25, 0.95, 0.62] };
const DAY: Moment = { sun: 20, hues: 'd3ecfb 9fd2f7 57a8ea 2a7dd6 1450a6 fff0d0 fff4dc b9cfe2 ffffff 8fb0cc 4f7391 2e8cb4 e6ebef ffffff', room: [1.5, 1.62, 1.75] };
const colours = (m: Moment) => m.hues.split(' ').flatMap((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));

export interface Daylight {
  /** The colours above, three numbers each. */
  hues: Float32Array;
  /** Where the sun is in the window, how much one sees of it, and how much it shines on the sea. */
  sun: [number, number, number, number];
  /** The lights of the coast, the stars, the moon, and the share of the lamps in the room. */
  night: [number, number, number, number];
  /** What the window gives to the room. */
  room: [number, number, number];
  /** From 0 to 1: a clear sky needs more shade under the menu of the page. */
  day: number;
}
const between = (x: number, a: number, b: number) => ease(clamp((x - a) / (b - a)));

export function daylight(date = new Date()): Daylight {
  const { height, rising } = sunAbove(date), steps = [NIGHT, DUSK, rising ? SUNRISE : SUNSET, LOW, DAY];
  const next = clamp(steps.findIndex((m) => m.sun > height), 0, 4) || (height >= DAY.sun ? 4 : 1);
  const [a, b] = [steps[next - 1], steps[next]], k = clamp((height - a.sun) / (b.sun - a.sun)), from = colours(a), to = colours(b);
  return {
    hues: Float32Array.from(from, (v, i) => blend(v, to[i], k)),
    sun: [rising ? -2.3 + height * 0.06 : -1.02 - height * 0.06, 0.3 + height * 0.15, between(height, -7, -1), between(height, 14, 4) * between(height, -3, 0)],
    night: [between(height, 6, -5), between(height, -6, -12), between(height, -5, -11), blend(0.78, 1, between(height, 12, -4))],
    room: a.room.map((v, i) => blend(v, b.room[i], k)) as [number, number, number],
    day: between(height, 2, 13),
  };
}

/** The moment to show: now, or the hour of Tunis given in the address, to look at another one: `?heure=18.5`. */
export function moment() {
  const asked = new URLSearchParams(location.search).get('heure'), now = new Date();
  return asked && isFinite(+asked) ? new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) + (+asked - 1) * 36e5) : now;
}
