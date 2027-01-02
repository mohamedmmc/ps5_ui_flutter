// The studio: a desk in 3D where each screen and each object opens a part of the portfolio. This file starts it; each
// module keeps to its own subject (see README.md in this folder).
import { initAudience, ready } from './core/audience';
import { $, area, D, focusOn, loadPic, panel, t, thrifty, upright } from './core/dom';
import { enter, firstRoute, here, initRoute, openProject, render, up } from './core/route';
import { state } from './core/state';
import { initStage, home, invalidate, open, renewSurface, resize, surface } from './scene/stage';
import { initObjects } from './scene/objects';
import { card, flat, solid } from './scene/renderer';
import { initScreens, stir } from './screens/alive';
import { drawAbout } from './screens/about';
import { canvases } from './screens/canvases';
import { initClock } from './screens/clock';
import { laptop } from './screens/laptop';
import { artOf, preview } from './screens/monitor';
import { visiting } from './screens/portal';
import { initSystem } from './screens/system';
import { initWallpapers } from './screens/wallpapers';
import { hangPictures } from './screens/wall';
import { initDialog } from './pages/dialog';
import { openLibrary } from './pages/library';
import { sheetKeys } from './pages/sheet';
import { choose, focusIcon, inDock, initDock, neighbour } from './ui/dock';
import { initFilters } from './ui/filters';
import { initHeader } from './ui/header';
import { initMenus, menuKeys } from './ui/menu';
import { initSpot } from './ui/spot';

/** The keys of the desk. A menu, a screen and the window each take theirs first. */
function keys(e: KeyboardEvent) {
  if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented || menuKeys(e) || visiting()) return;
  if (panel.open) { if (e.key === 'Escape') { e.preventDefault(); up(); } else sheetKeys(e); return; }
  const at = e.target as Element;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    const move = document.activeElement?.closest('#icons,#hot,#trio');
    choose(neighbour(e.key === 'ArrowLeft' ? -1 : 1));
    // Entrée must open the project that has just been announced, not the one the focus was on.
    if (move) { if (upright.matches) focusOn($('#spotOpen')); else focusIcon(); }
  } else if (e.key === 'Enter' && !at.closest?.('button,a,input')) openProject(state.chosen);
  else if (e.key.toLowerCase() === 'g' && !e.repeat) openLibrary();
  else if (e.key === 'Escape' || e.key === 'Home') home();
}

async function begin() {
  const scene = { desk: D.files.desk, cams: D.cams, planes: D.planes };
  const then = firstRoute();
  resize();
  render();
  // Without a graphics card, only the front render is needed.
  const canvas = surface(), gl = card(canvas);
  const [renders, inlet] = await Promise.all([
    Promise.all(D.files.rooms.slice(0, gl ? undefined : 1).map(loadPic)), gl && loadPic(D.files.inlet), document.fonts.load('500 40px Outfit').catch(() => {}).then(drawAbout), artOf(state.chosen).sharp, hangPictures(), laptop.ready(),
  ]);
  await preview(state.chosen);
  const plain = () => { state.driver = flat(scene, renewSurface(t.canvasFlat), renders[0], canvases); area.dataset.mode = 'image'; invalidate(); };
  if (gl && inlet) try {
    state.driver = await solid(scene, gl, renders, inlet, canvases);
    canvas.addEventListener('webglcontextlost', plain, { once: true });
    area.dataset.mode = '3d';
    open(!panel.open);
  } catch (e) { console.warn(e); plain(); }
  else plain();
  const cover = $('#loading');
  cover.style.opacity = '0';
  cover.style.pointerEvents = 'none';
  setTimeout(() => (cover.hidden = true), 430);
  ready(area.dataset.mode === '3d' ? '3d' : 'image');
  then?.();
  stir();
  // Then the pictures of the icons in the dock, so they are sharp before the pointer gets there.
  (window.requestIdleCallback ?? setTimeout)(() => { if (!thrifty()) inDock().forEach(artOf); });
}

for (const init of [initAudience, initRoute, initMenus, initHeader, initFilters, initDock, initSpot, initClock, initDialog, initScreens, initSystem, initWallpapers, initObjects, initStage]) init();
addEventListener('keydown', keys);
begin().catch((e) => { console.error(e); $('#loading').hidden = true; if (here().v === 'desk') enter({ v: 'library' }); });
