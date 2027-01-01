// What is on the desk, and what each thing opens. To add an object: model it in design/studio/, then give it a line here.
import type { Vec } from '../types';
import { D, placeOf, t } from '../core/dom';
import { middle } from '../core/math';
import { enter, openProject } from '../core/route';
import { state } from '../core/state';
import { toggleSound } from '../core/sound';
import { ABOUT, MONITOR, WALL_LEFT, WALL_RIGHT } from '../screens/canvases';
import { laptop } from '../screens/laptop';
import { wall } from '../screens/wall';
import { addObject, type DeskObject } from './hotspots';

/** The place of a screen or of a picture, read from the geometry. */
function around(k: number, more = 0): [Vec, number, number] {
  const q = D.planes[k];
  return [middle(q), q[1][0] - q[0][0] + more, q[2][2] - q[0][2] + more];
}
/** An object that opens a project. It goes away with the project. */
const project = (slug: string, at: DeskObject['at'], more: Partial<DeskObject> = {}): DeskObject[] =>
  placeOf(slug) < 0 ? [] : [{ id: slug, name: D.items[placeOf(slug)].name, at, open: () => openProject(placeOf(slug)), ...more }];

const things = (): DeskObject[] => [
  { id: 'monitor', name: t.seeProject, at: around(MONITOR), open: () => openProject(state.chosen), lit: 1, large: true },
  { id: 'about', name: t.thing.about, at: around(ABOUT), open: () => enter({ v: 'about' }), lit: 2, large: true },
  { id: 'laptop', name: () => t.thing.mac(D.worlds[laptop.now].name), at: [[-2.82, -0.38, 0.817], 2.12, 1.46], open: () => enter({ v: 'wallpapers', i: laptop.now }), lit: 3, hover: (on) => laptop.hold(on) },
  { id: 'headphones', name: t.thing.sounds, at: [[0, 0.704, 0.55], 1.15, 0.914], open: toggleSound },
  // ---------- the work, on the left
  ...project('the-landlord', [[-4.79, -0.55, 0.6], 1.27, 1.16]),
  ...project('botsitter', [[-1.04, -0.18, 0.5], 0.99, 0.76], { name: t.thing.bip }),
  ...project('workiversary', around(WALL_LEFT, 0.26), { lit: 12 }),
  ...project('mousecraft', [[1.456, -1.325, 0.193], 0.493, 0.359]),
  // ---------- the games, on the right
  ...project('tempora', [[3.03, -0.73, 1.01], 1.19, 1.84]),
  ...project('guess-the-flag', [[1.43, 0, 0.79], 1.06, 1.56]),
  { id: 'wall', name: () => (wall.night ? t.thing.night : t.thing.kitty), at: around(WALL_RIGHT, 0.26), open: () => openProject(placeOf(wall.night ? 'nightfarer-ledger' : 'hang-on-kitty')), lit: 13, hover: (on) => wall.hold(on) },
  { id: 'console', name: t.thing.ps5, at: [[4.96, 0.25, 1.221], 1.073, 2.391], open: () => enter({ v: 'system', id: 'console' }) },
  { id: 'mug', name: t.contactMe, at: [[3.77, -1.58, 0.34], 0.8, 0.66], open: () => enter({ v: 'contact' }) },
];
export const initObjects = () => things().forEach(addObject);
