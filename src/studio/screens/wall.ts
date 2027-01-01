// The two pictures on the wall: Elden Ring Nightreign on the left, Hang On, Kitty! on the right.
import { D, loadPic } from '../core/dom';
import { brush, canvases, WALL_LEFT, WALL_RIGHT } from './canvases';

async function hang(screen: number, src: string) {
  const pic = await loadPic(src).catch(() => null);
  if (pic) brush(screen).drawImage(pic, 0, 0, canvases[screen].width, canvases[screen].height);
}
/** Puts them in their frames, before the desk opens. */
export const hangPictures = () => Promise.all([hang(WALL_LEFT, D.files.walls.left), hang(WALL_RIGHT, D.files.walls.right)]);
