// The five live surfaces of the desk. Their order is the one of the corners in planes.json and of the textures in the
// shader: the two monitors, the MacBook, the picture on the left wall, the one on the right wall.
import { el } from '../core/dom';
import { state } from '../core/state';
import { invalidate } from '../scene/stage';

export const MONITOR = 0, ABOUT = 1, LAPTOP = 2, WALL_LEFT = 3, WALL_RIGHT = 4;
export const canvases = ([[1440, 810], [1440, 810], [1120, 698], [1040, 780], [1040, 780]] as const).map(([width, height]) => el('canvas', { width, height }));
export const brush = (i: number) => canvases[i].getContext('2d')!;
/** Shows on the desk what has just been drawn on a screen. */
export function show(i: number) { state.driver?.screen(i); invalidate(); }
