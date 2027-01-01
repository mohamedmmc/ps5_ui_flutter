// The window every page of the studio opens in: the projects, a project, about, contact, help.
import { $, $$, area, focusOn, panel } from '../core/dom';
import { arrive, scrolled, scrollLike, still, vanish } from '../core/motion';
import { goingBack, here, up } from '../core/route';
import { tone } from '../core/sound';
import { state } from '../core/state';
import { hideTip } from '../scene/hotspots';
import { boxOf, carryTo, drop, onTheWay, originOf, walk, type Origin } from '../scene/passage';
import { invalidate } from '../scene/stage';
import { visiting } from '../screens/portal';
import { closeMenus } from '../ui/menu';
import { focusIcon, inDock } from '../ui/dock';

const body = $('#inside'), veil = $('#veil');
let leave: (() => void) | null = null;
/** What has to stop when this page goes away, whatever replaces it. */
export const onLeave = (f: () => void) => { leave = f; };
function end() { const f = leave; leave = null; f?.(); }

/** What the visitor came in by: whatever happens in the window, it goes back out by there. */
let entry: Origin | null = null;
/** The page that leaves, in a window of its own which only has its looks: the real one is free for the next page. */
function shell() {
  const { offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: h } = panel, old = panel.cloneNode(false) as HTMLDialogElement;
  for (const k of ['open', 'id', 'aria-label', 'aria-labelledby']) old.removeAttribute(k);
  old.classList.add('gone');
  old.inert = true;
  old.setAttribute('aria-hidden', 'true');
  old.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
  area.append(old);
  old.append(content(), $('#exit').cloneNode(true));
  return old;
}
/** The content that leaves: moved as it is, never loaded again. */
function content() {
  const old = body.cloneNode(false) as HTMLElement, was = scrolled(body);
  old.append(...body.childNodes);
  requestAnimationFrame(() => scrollLike(old, was));
  return old;
}
/** Nothing that has left keeps downloading. */
function forget(old: HTMLElement) {
  const films = $$<HTMLVideoElement>('video', old);
  old.remove();
  films.forEach((v) => { v.removeAttribute('src'); v.load(); });
}
/** Where a page that is closed goes back, in the page that was under it. */
const placeIn = (kind: string) => boxOf(kind === 'project' ? `[data-card="${state.chosen}"]` : kind === 'library' ? '#collection' : `#inside [data-go=${kind === 'tiny' ? 'contact' : 'about'}]`);

/** Shows a page in the window, in place of the one that was there. `way`: -1 or 1 for the page before or after it. Says
 *  how long its content should wait before it comes in. */
export function show(kind: string, html: string, way = 0) {
  const was = panel.open ? panel.className : '', origin = originOf(kind.split(' ')[0]), calm = still() || !state.driver, wide = kind === 'project';
  end();
  closeMenus();
  hideTip();
  let wait = 60;
  if (was === kind && !calm) {
    // The next page of the same kind. What is the same on both does not seem to move: only the parts slide away.
    const old = content();
    old.classList.add('gone', 'over');
    panel.append(old);
    vanish(old, { ms: 440 }, () => forget(old));
    $$('section,#rushes', old).forEach((part) => part.animate([{ offset: 1, opacity: 0, translate: `${-way * 60}px` }], { duration: 230, easing: 'ease-in', fill: 'forwards' }));
    wait = 130;
  } else if (was && !calm) {
    const at = drop(panel), old = shell();
    if (goingBack()) {
      // One level up: it goes back where it came from, above the page that was waiting under it.
      try { old.popover = 'manual'; old.showPopover(); } catch {}
      carryTo(0, old, placeIn(was.split(' ')[0]), at, () => forget(old));
    } else vanish(old, { scale: 0.97, ms: 520 }, () => forget(old));
  }
  panel.removeAttribute('aria-label');
  body.innerHTML = html;
  panel.className = kind;
  body.scrollTop = 0;
  veil.className = wide ? 'on deep' : 'on';
  area.classList.toggle('away', wide);
  if (!was) { entry = origin; panel.showModal(); tone(527); walk(entry, wide ? 1 : 0.5); } else if (!wide) focusOn($('#exit'));
  if (!calm && was !== kind) {
    if (was && goingBack()) arrive(body, { scale: 0.985, ms: 520 });
    else { carryTo(1, panel, origin, 0); wait = 'quad' in origin ? 430 : 30; }
  }
  if (!wide && !(was && goingBack())) arrive($$('.portrait,.stack>*,.shelfTop>*', body), { y: 16, wait, step: 45 });
  return wait;
}
/** Closes the window: the page goes back into what it came out of, and the camera to the desk. */
export function hide() {
  if (!panel.open) return;
  end();
  if (!still() && state.driver) {
    const at = drop(panel), old = shell();
    if (entry) carryTo(0, old, entry, at, () => forget(old)); else vanish(old, { scale: 0.96 }, () => forget(old));
  }
  panel.close();
  rest();
}
function rest() {
  veil.classList.remove('on');
  area.classList.remove('away');
  entry = null;
  walk(null);
}
export function initDialog() {
  $('#exit').onclick = () => up('desk');
  panel.onclick = (e) => {
    if (e.target !== panel || !e.detail || onTheWay(panel)) return;
    const b = panel.getBoundingClientRect();
    if (e.clientX < b.x || e.clientX > b.right || e.clientY < b.y || e.clientY > b.bottom) up('desk');
  };
  // Android's Back button asks the dialog to close: that is one level up, like everywhere else.
  panel.addEventListener('cancel', (e) => { if (e.target === panel) { e.preventDefault(); up(); } });
  panel.addEventListener('close', () => {
    if (panel.open) return;
    end();
    drop(panel);
    rest();
    body.replaceChildren();
    tone(291);
    invalidate();
    if (!['desk', 'system', 'wallpapers'].includes(here().v)) up('desk');
    const at = document.activeElement as HTMLElement | null;
    if (!visiting() && (at === document.body || inDock().includes(Number(at?.dataset.icon)))) focusIcon();
  });
}
