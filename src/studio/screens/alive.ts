// The screens of the desk live on their own: a silent film on the left monitor, the wallpapers on the MacBook, a picture
// that changes on the wall. One button stops them, and they also stop behind a window, inside a screen, in a hidden tab
// or out of sight.
import { $$, frm, icon, panel, reduced, remember, t } from '../core/dom';
import { state } from '../core/state';
import { laptop } from './laptop';
import { monitor } from './monitor';
import { visiting } from './portal';
import { wall } from './wall';

/** A screen that moves: it takes one step about thirty times a second, and rests when nobody looks. */
export interface Living { step(dt: number): void; rest(): void }
const living: Living[] = [];

const KEY = 'studio:ecrans';
let on = (remember.get(KEY) ?? (reduced.matches ? '0' : '1')) === '1';
let seen = true, ticking = 0, tickAt = 0, lastTick = 0, pace = 16;
export const playing = () => on && seen && !document.hidden && !panel.open && !visiting() && !!state.driver && !state.driver.flat;
/** A computer that has trouble keeping up: fifteen pictures a second, and no WebGL on the small screens. */
export const slow = () => pace > 27;

const rest = () => living.forEach((s) => s.rest());
function tick(now: number) {
  if (!playing()) { ticking = 0; rest(); return; }
  ticking = requestAnimationFrame(tick);
  pace += (Math.min(now - lastTick, 120) - pace) * 0.04;
  lastTick = now;
  const dt = now - tickAt;
  if (dt < (slow() ? 64 : 31)) return;
  tickAt = now;
  living.forEach((s) => s.step(Math.min(dt, 400)));
}
/** Something that stopped the screens has gone: they start again. */
export function stir() {
  if (!playing()) return;
  if (!ticking) { tickAt = lastTick = performance.now(); ticking = requestAnimationFrame(tick); }
  monitor.cue();
}
function nameIt() {
  const say = on ? t.screensStop : t.screensGo;
  $$('[data-screens]').forEach((b) => { b.innerHTML = icon(on ? 'pause' : 'play'); b.title = say; b.setAttribute('aria-label', say); });
}
export function initScreens() {
  living.push(laptop, wall, monitor);
  $$('[data-screens]').forEach((b) => (b.onclick = () => {
    on = !on;
    remember.set(KEY, on ? '1' : '0');
    nameIt();
    if (on) stir(); else rest();
  }));
  nameIt();
  panel.addEventListener('close', () => { if (!panel.open) stir(); });
  document.addEventListener('visibilitychange', () => (document.hidden ? rest() : stir()));
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) stir(); else rest(); }, { threshold: 0.05 }).observe(frm);
}
