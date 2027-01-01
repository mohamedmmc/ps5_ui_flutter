// A system of the site (the PS5, Windows, macOS) inside a screen of the desk. It is the real page of that system, in a
// frame: one can use it, switch to another system from it, and come back out by the same screen.
import { $, D, el, esc, focusOn, icon, link, t } from '../core/dom';
import { wayIn } from '../core/audience';
import { phase } from '../core/math';
import { here, swap, type SystemRoute } from '../core/route';
import { tone } from '../core/sound';
import { LAPTOP, MONITOR } from './canvases';
import { inside, staying, visiting, type Door } from './portal';
import { invalidate } from '../scene/stage';
import { stat, type SystemId } from '../../systems/registry';

const box = $('#source'), dark = $('#tunnel'), face = $('#inputSignal'), tv = $('#tv'), osd = $('#osd'), back = $('#desk'), way = $('#wayBack');
type Run = { id: SystemId; frame: HTMLIFrameElement | null; answer: 'live' | 'none' | null; switched: boolean; launched: boolean; timeout: number };
let run: Run | null = null, wayTimer = 0;
const card = (id: SystemId) => D.systems.find((s) => s.id === id)!;

/** The badge of the monitor: « HDMI 1, MacBook Pro », then the system that takes its place. */
function input(id: SystemId | null) {
  const n = id ? D.systems.findIndex((s) => s.id === id) + 2 : 1;
  $('b', osd).textContent = String(n);
  $('small', osd).textContent = id ? card(id).name : 'MacBook Pro';
  box.classList.toggle('switched', !!id);
}
/** Says once, when the system has started, how to come back from it. */
function tellWay() {
  box.classList.add('told');
  clearTimeout(wayTimer);
  wayTimer = window.setTimeout(() => box.classList.remove('told'), 6500);
}
const waiting = () => { tv.innerHTML = `<div class="bridge wait">${icon('orbit')}</div>`; };
/** Nothing behind the screen: say so, and leave three ways out. */
function silent(r: Run) {
  if (run !== r || !staying(system) || r.answer) return;
  clearTimeout(r.timeout);
  r.answer = 'none';
  r.frame = null;
  const { name, home } = card(r.id);
  tv.innerHTML = `<div class="bridge">${icon('orbit')}<strong>${esc(t.system.none(name))}</strong><p>${esc(t.system.noneText)}</p><div class="row"><button type="button" id="again" class="primary">${icon('reset')} ${t.system.retry}</button><button type="button" id="giveUp" class="outline">${icon('arr', 'left')} ${t.system.back}</button>${link(home, t.system.alone)}</div></div>`;
  $('#again').onclick = () => { r.answer = null; launch(r); focusOn(back); };
  $('#giveUp').onclick = closeSystem;
  if (!visiting()!.moving) focusOn($('#again'));
  invalidate();
}
/** The system shown by the frame, when it has changed from the inside (the time tunnel, the boot menu). */
function follow(r: Run, doc: Document | null) {
  const now = (doc?.documentElement.dataset.system ?? r.id) as SystemId;
  if (now === r.id) return;
  r.id = now;
  input(now);
  box.setAttribute('aria-label', t.system.region(card(now).name));
  const at = here();
  if (at.v === 'system') swap({ ...at, id: now });
}
function launch(r: Run) {
  stat('switch', r.id, wayIn());
  const frame = el('iframe', { title: card(r.id).name, allow: 'fullscreen; autoplay; gamepad' });
  r.frame = frame;
  r.launched = true;
  clearTimeout(r.timeout);
  r.timeout = window.setTimeout(() => silent(r), 12000);
  frame.onload = () => {
    if (run !== r || !staying(system) || r.frame !== frame || r.answer === 'none') return;
    let doc: Document | null = null;
    try { doc = frame.contentDocument; } catch {}
    // The page can be read: it must be one of this site, not an error page.
    if (!r.answer && !doc?.querySelector('#os-stats')) { silent(r); return; }
    clearTimeout(r.timeout);
    const first = !r.answer;
    r.answer = 'live';
    follow(r, doc);
    frame.classList.add('live');
    if (!visiting()!.moving) { focusOn(frame); if (first) tellWay(); }
    // Inside a system Échap has its own use. Maj + Échap leaves it, here and there.
    frame.contentWindow?.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !e.shiftKey) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      closeSystem();
    }, true);
    invalidate();
  };
  frame.src = card(r.id).home;
  waiting();
  tv.append(frame);
}
/** The system piles its own pages up in the history above ours: leaving replaces our entry instead of going back. */
export function closeSystem() { if (here().v === 'system') swap({ v: 'desk' }); }

export const system: Door<SystemRoute> = {
  // macOS lives in the MacBook, everything else comes in by a cable on the left monitor.
  screen: (r) => (r.id === 'mac' ? LAPTOP : MONITOR),
  face, enter: 3220, leave: 1390, least: 250, walk: [0.155, 0.84], spread: [0.84, 0.999],
  ready: () => !!run?.answer,
  open(r, already) {
    run = { id: r.id, frame: null, answer: null, switched: false, launched: false, timeout: 0 };
    box.hidden = false;
    box.className = already ? 'over' : '';
    box.classList.toggle('mac', visiting()?.screen === LAPTOP);
    box.setAttribute('aria-label', t.system.region(card(r.id).name));
    input(null);
    tv.replaceChildren();
    tv.style.transition = 'opacity .19s';
    tv.style.opacity = '0';
    focusOn(back);
    tone(292);
    const mine = run;
    requestAnimationFrame(() => { if (run === mine && staying(system)) tv.style.opacity = '1'; });
  },
  show(r) {
    if (!run || run.id === r.id) return;
    // Another system asked for by its address, in the same screen.
    run = { id: r.id, frame: null, answer: null, switched: true, launched: false, timeout: 0 };
    input(r.id);
    launch(run);
  },
  draw(at, spread, [a, b, c, d]) {
    const r = run!, v = visiting()!, now = at >= 1 || v.duration === 1;
    const [W, H] = [innerWidth, innerHeight];
    dark.style.opacity = String(phase(at, [0.29, 0.92]));
    // The page keeps its final shape on the way: this undoes the squeeze of the screen, so a circle stays a circle.
    const w = (b[0] + c[0] - a[0] - d[0]) * 0.5, h = (c[1] + d[1] - a[1] - b[1]) * 0.5, squeeze = Math.max(0.15, (w * H) / (h * W));
    tv.style.transform = spread === 1 ? 'none' : `scale(${Math.max(1, 1 / squeeze)},${Math.max(1, squeeze)})`;
    osd.style.transform = `scaleY(${squeeze})`;
    if (v.back) return;
    if (!r.switched && (at > 0.14 || now)) { r.switched = true; input(r.id); tone(544); }
    if (!r.launched && (at > 0.213 || now)) launch(r);
    box.classList.toggle('clean', (at > 0.499 || now) && !!r.answer);
  },
  arrived() {
    box.classList.add('active');
    if (run!.answer === 'live') { focusOn(run!.frame); tellWay(); } else if (run!.answer) focusOn($('#again'));
  },
  leaving() {
    const r = run!;
    clearTimeout(r.timeout);
    clearTimeout(wayTimer);
    box.classList.remove('active', 'clean', 'told');
    if (r.answer === 'live') stat('back', r.id);
    // Another door has already opened behind this screen: this one melts into it.
    if (!inside(system)) box.classList.add('fade');
    input(null);
    tv.style.transition = 'opacity .38s';
    tv.style.opacity = '0';
    try { r.frame?.contentDocument?.querySelectorAll<HTMLMediaElement>('video,audio').forEach((m) => m.pause()); } catch {}
    focusOn(back);
    tone(368);
  },
  closed() {
    tv.replaceChildren();
    box.hidden = true;
    box.className = '';
    run = null;
    // The choice of a system only lasts as long as the visit: the site's own home is the studio.
    try { sessionStorage.removeItem('mmc-os'); } catch {}
  },
};

export function initSystem() {
  way.firstChild!.textContent = t.system.back;
  back.onclick = closeSystem;
  addEventListener('mmc-studio', closeSystem);
  addEventListener('keydown', (e) => {
    if (!inside(system) || e.key !== 'Escape') return;
    e.preventDefault();
    if (e.shiftKey || visiting()!.moving || run?.answer !== 'live') closeSystem(); else focusOn(run.frame);
  });
}
