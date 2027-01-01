// The pictures on the wall: Workiversary on the side of the work, and on the side of the games Hang On, Kitty! in turn
// with Nightreign. The picture under the pointer stays, so the click opens the one that is seen.
import { D, loadPic } from '../core/dom';
import { clamp } from '../core/math';
import { rename } from '../scene/hotspots';
import { brush, canvases, show, WALL_LEFT, WALL_RIGHT } from './canvases';

const STAY = 9000, MELT = 900, { walls } = D.files;
let pair: [HTMLImageElement | null, HTMLImageElement | null] = [null, null], k = 0, age = 0, held = false;
function put(screen: number, pic: HTMLImageElement | null, alpha = 1) {
  if (!pic) return;
  const c = brush(screen);
  c.globalAlpha = alpha;
  c.drawImage(pic, 0, 0, canvases[screen].width, canvases[screen].height);
  c.globalAlpha = 1;
}
const load = (src: string) => loadPic(src).catch(() => null);
export const wall = {
  get night() { return k === 1; },
  hold(on: boolean) { held = on; },
  step(dt: number) {
    if (held || !pair[1]) return;
    age += dt;
    if (age < STAY) return;
    const u = clamp((age - STAY) / MELT);
    put(WALL_RIGHT, pair[k]);
    put(WALL_RIGHT, pair[1 - k], u);
    if (u === 1) { k = 1 - k; age = 0; rename('wall'); }
    show(WALL_RIGHT);
  },
  rest() {},
  async ready() {
    const [work, kitty] = await Promise.all([load(walls.work), load(walls.kitty)]);
    pair = [kitty, null];
    put(WALL_LEFT, work);
    put(WALL_RIGHT, kitty);
  },
  /** The second picture, once the desk is open. */
  async more() { pair[1] = await load(walls.night); },
};
