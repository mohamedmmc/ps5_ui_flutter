// A project: its presentation, its guided tour and its media. The address says which one is open: a click, a shared link
// and the browser's Back button all go through `apply`.
import { copied, played } from '../core/audience';
import { $, $$, copyOn, D, el, focusOn, icon, panel, reduced, sharpen, smooth, t, thrifty } from '../core/dom';
import { clamp } from '../core/math';
import { arrive, depart, say } from '../core/motion';
import { below, enter, hashOf, here, swap, up, type SheetRoute, type Tab } from '../core/route';
import { filtered, results } from '../ui/filters';
import { choose, neighbour } from '../ui/dock';
import { beatTry } from './beat';
import { onLeave, show } from './dialog';
import { openLens, type Lens } from './lens';
import { openLibrary } from './library';
import { player } from './player';
import { pad, sheetHTML } from './sheet-html';

interface Edition { i: number; apply(r: SheetRoute): void; keys(e: KeyboardEvent): void }
let edition: Edition | null = null;
/** The page that comes is before or after the one that leaves. */
let heading = 0;
const TABS: Tab[] = ['home', 'tour', 'cinema'];
export const sheetKeys = (e: KeyboardEvent) => edition?.keys(e);

const centred = (row: HTMLElement, b: HTMLElement) => row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.clientWidth) / 2, behavior: smooth() });

export function sheet(r: SheetRoute) {
  if (edition?.i === r.i && panel.open) { edition.apply(r); return; }
  const { i, from } = r, p = D.items[i], s = t.sheet;
  choose(i, false);
  const list = from === 'library' && results().includes(i) ? results() : filtered();
  const way = heading, wait = show('project', sheetHTML(r, list), way);
  heading = 0;
  panel.setAttribute('aria-label', p.name);

  const ed = $('#edition'), stage = $('#playback'), rail = $('#filmstrip'), reels = $$('[data-reel]'), chap = $$('[data-chapter]'), row = $('#features');
  const shots = p.shots, v = p.clips.length, total = v + shots.length, on = (sel: string, f: () => void) => $$(sel, ed).forEach((b) => (b.onclick = f));
  let mode: Tab | '' = '', slot = 0, step = 0, prior: Tab = 'home', wantPlay = false, lens: Lens | null = null, opener: HTMLElement | null = null;

  const route = (tab: Tab): SheetRoute => ({ v: 'sheet', i, from, tab });
  const turn = (n: number, way: number) => { heading = way; swap({ v: 'sheet', i: n, from, tab: 'home' }); };
  const enlarge = (j: number, button: HTMLElement) => { opener = button; enter({ ...(here() as SheetRoute), lens: j }); };
  // « Présentation » is the first level of a project; the two other tabs are one level above it, and share it.
  function chooseTab(tab: Tab) {
    if (tab === mode) return;
    if (tab !== 'home') { if (mode === 'home') enter(route(tab)); else swap(route(tab)); return; }
    const under = below();
    if (under?.v === 'sheet' && under.i === i && under.tab === 'home') up(); else swap(route('home'));
  }
  function setMode(to: Tab) {
    const way = mode ? Math.sign(TABS.indexOf(to) - TABS.indexOf(mode)) : 0;
    if (mode) {
      depart($({ home: '#showcase', tour: '#tour', cinema: '#theatre' }[mode]), { x: -way * 46, ms: 210 });
      if (to === 'tour') depart($('#rushes'), { y: 34 });
    }
    if (mode && mode !== 'cinema') prior = mode;
    if (to !== 'cinema') { panel.setAttribute('aria-label', p.name); stage.replaceChildren(); }
    mode = to;
    ed.dataset.page = to;
    $('#showcase').hidden = to !== 'home';
    $('#tour').hidden = to !== 'tour';
    $('#theatre').hidden = to !== 'cinema';
    $('#rushes').hidden = to === 'tour';
    $$('[data-tab]', ed).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === to)));
    const say = to === 'home' ? [s.left, s.right] : [s.prevMedia, s.nextMedia];
    [$('#shotPrev'), $('#shotNext')].forEach((b, k) => { b.title = say[k]; b.setAttribute('aria-label', say[k]); });
    if (to === 'home') {
      $('#caption').textContent = v ? s.stripBoth : s.stripShots;
      $('#counter').textContent = s.media_n(total);
      reels.forEach((b) => b.removeAttribute('aria-current'));
      rail.scrollLeft = 0;
    }
    enterMode(to, way, way ? 100 : wait);
    const swing = ed.querySelector<HTMLVideoElement>('.panorama video');
    if (swing) { if (to === 'home') swing.play().catch(() => {}); else swing.pause(); }
    ed.scrollTop = 0;
    railEnds();
  }
  /** The parts of a page come in one after the other, from the side one is going to. */
  function enterMode(to: Tab, way: number, wait: number) {
    const x = way * 60, was = mode === to ? '' : mode;
    if (to === 'home') {
      arrive($('.introCopy').children, { x, y: way ? 0 : 20, wait, step: 42, ms: 560 });
      arrive($$('#showroom,#beat,#proofs'), { x: way ? x * 1.5 : 56, wait: wait + 60, ms: 680 });
    } else if (to === 'tour') {
      arrive($('#context').children, { x, wait, step: 42, ms: 560 });
      arrive($('#focusShot').children, { x: x * 1.4, wait: wait + 60, step: 70, ms: 640 });
    } else arrive($('#theatre'), { x, scale: 0.985, wait, ms: 560 });
    if (to !== 'tour' && (!was || was === 'tour')) arrive($('#rushes'), { y: 36, wait: wait + 110, ms: 620 });
  }
  // On the presentation the arrows only move the strip: they go away when everything fits, and stop at both ends.
  function railEnds() {
    const all = rail.scrollWidth - rail.clientWidth, home = mode === 'home';
    ed.classList.toggle('whole', home && all < 4);
    // The strip may still be moving once the page has left.
    $<HTMLButtonElement>('#shotPrev', ed).disabled = home && rail.scrollLeft < 4;
    $<HTMLButtonElement>('#shotNext', ed).disabled = home && rail.scrollLeft > all - 4;
  }
  function rowEnds() {
    const all = row.scrollWidth - row.clientWidth;
    row.classList.toggle('before', row.scrollLeft > 6);
    row.classList.toggle('after', row.scrollLeft < all - 6);
  }
  rail.addEventListener('scroll', railEnds, { passive: true });
  row.addEventListener('scroll', rowEnds, { passive: true });

  // ---------- the guided tour
  function chapter(n: number) {
    const d = Math.sign(n - step);
    step = (n + chap.length) % chap.length;
    const item = p.steps[step], shot = shots[item.shot], pic = $<HTMLImageElement>('#inspect img');
    if (d) depart(pic, { x: -d * 44 });
    sharpen(pic, shot, () => pic.isConnected && shots[p.steps[step].shot] === shot);
    $('#inspect').setAttribute('aria-label', `${s.fullScreen} · ${shot.title}`);
    $('#inspect').classList.toggle('tall', shot.ar < 0.8);
    $('.chapterInfo h4').textContent = item.title;
    $('.chapterInfo p').textContent = item.text;
    $('#stepName').innerHTML = s.step(step + 1, chap.length);
    chap.forEach((b, k) => b.setAttribute('aria-pressed', String(k === step)));
    if (d) { arrive(pic, { x: d * 64 }); arrive($('.chapterInfo>div').children, { y: 10 }); }
    if (row.scrollWidth > row.clientWidth + 2) centred(row, chap[step]);
    rowEnds();
  }

  // ---------- the media: the videos first, then the captures
  function media(n: number, play = false) {
    const d = Math.sign(n - slot), old = stage.querySelector<HTMLElement>(':scope>:not(.gone)');
    slot = (n + total) % total;
    depart(old, { x: -d * 60 });
    const clip = p.clips[slot], shot = shots[slot - v], title = (clip ?? shot).title;
    panel.setAttribute('aria-label', `${p.name} · ${title}`);
    if (old) say($('#caption'), title); else $('#caption').textContent = title;
    $('#counter').textContent = `${pad(slot + 1)} / ${pad(total)}`;
    reels.forEach((b, k) => b.setAttribute('aria-current', String(slot === k)));
    centred(rail, reels[slot]);
    old?.remove();
    const gone = $$('.gone', stage), comes = () => { if (old) arrive(stage.querySelector(':scope>:not(.gone)'), { x: d * 80 }); stage.append(...gone); };
    if (clip) { player(stage, clip, play, () => media(v), () => played(p.slug, clip.film)); comes(); return; }
    const still = el('button', { type: 'button', id: 'still' }), image = el('img', { draggable: false });
    still.setAttribute('aria-label', `${s.fullScreen} · ${title}`);
    still.append(image);
    still.insertAdjacentHTML('beforeend', icon('big'));
    still.onclick = () => enlarge(slot - v, still);
    stage.append(still);
    sharpen(image, shot);
    comes();
  }
  const watch = (n: number, play: boolean) => { slot = n; if (mode === 'cinema') media(n, play); else { wantPlay = play; chooseTab('cinema'); } };
  function shift(d: number) {
    if (mode === 'tour') chapter(step + d);
    else if (mode === 'cinema') media(slot + d);
    else rail.scrollBy({ left: rail.clientWidth * d * 0.83, behavior: smooth() });
  }

  // ---------- the buttons
  on('#return', () => up(from === 'library' ? 'library' : 'desk'));
  on('#collection', openLibrary);
  on('#toDesk', () => up('desk'));
  for (const [id, d] of [['#back', -1], ['#forward', 1]] as const) on(id, () => { const held = document.activeElement === $(id); turn(neighbour(d, list), d); if (held) focusOn($(id)); });
  on('#shotPrev', () => shift(-1));
  on('#shotNext', () => shift(1));
  on('#stepPrev', () => chapter(step - 1));
  on('#stepNext', () => chapter(step + 1));
  on('#leaveMedia', () => chooseTab(prior));
  on('#watch', () => watch(0, v > 0));
  on('#inspect', () => enlarge(p.steps[step].shot, $('#inspect')));
  on('#guided', () => chooseTab('tour'));
  const each = (key: string, f: (n: number, b: HTMLElement) => void) => $$(`[data-${key}]`, ed).forEach((b) => (b.onclick = () => f(Number(b.getAttribute(`data-${key}`)), b)));
  each('pick-chapter', (n) => { step = n; chooseTab('tour'); });
  each('kin', (n) => { if (n !== i) { turn(n, Math.sign(n - i)); focusOn($(`[data-kin="${n}"]`)); } });
  each('clip', (n) => watch(n, true));
  each('frame', enlarge);
  each('reel', (n) => watch(n, n < v));
  each('chapter', (n) => chapter(n));
  $$('[data-tab]', ed).forEach((b) => (b.onclick = () => chooseTab(b.dataset.tab as Tab)));
  copyOn($('#share'), location.href.split('#')[0] + hashOf(route('home')), s.shared, () => copied(`share:${p.slug}`));
  if (p.play === 'beat') beatTry($('#beat'));

  // ---------- the background: the loop of a game (the trailer of a product has words, which would fight with the text),
  // and a slight lean under the pointer
  if (p.loop && ed.classList.contains('scenic') && !reduced.matches && !thrifty()) {
    const swing = el('video', { muted: true, loop: true, playsInline: true, src: p.loop });
    swing.setAttribute('aria-hidden', 'true');
    swing.oncanplay = () => swing.classList.add('on');
    $('.panorama', ed).append(swing);
  }
  ed.onpointermove = (e) => {
    if (mode !== 'home' || reduced.matches || e.pointerType !== 'mouse') return;
    const x = e.clientX / ed.clientWidth - 0.5, y = e.clientY / ed.clientHeight - 0.5;
    for (const [k, to] of [['--rx', `${-y * 10}deg`], ['--ry', `${x * 13}deg`], ['--sx', `${-x * 16}px`], ['--sy', `${-y * 12}px`]]) ed.style.setProperty(k, to);
  };

  // ---------- a finger, and the keys
  let down: Touch | null = null;
  ed.addEventListener('touchstart', (e) => { down = e.touches.length === 1 && !(e.target as Element).closest('#filmstrip,#features,video,#bar,#lens,#beat,#family') ? e.touches[0] : null; }, { passive: true });
  ed.addEventListener('touchend', (e) => {
    if (!down) return;
    const dx = e.changedTouches[0].clientX - down.clientX, dy = e.changedTouches[0].clientY - down.clientY;
    down = null;
    if (Math.abs(dx) < 54 || Math.abs(dy) > Math.abs(dx) * 0.68) return;
    if (mode === 'home') $(dx > 0 ? '#back' : '#forward')?.click(); else shift(dx > 0 ? -1 : 1);
  }, { passive: true });
  function keys(e: KeyboardEvent) {
    if (lens) { lens.key(e); return; }
    if ((e.target as Element).tagName === 'VIDEO' || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    const across = e.key === 'ArrowLeft' || e.key === 'ArrowRight', d = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
    if (!across && ed.scrollHeight > ed.clientHeight + 4) return;
    e.preventDefault();
    if (mode === 'home' || !across) $(d === 1 ? '#forward' : '#back')?.click(); else shift(d);
  }

  const size = () => { railEnds(); rowEnds(); };
  addEventListener('resize', size);
  const others = () => [...ed.children].filter((c) => c.id !== 'lens') as HTMLElement[];
  edition = {
    i, keys,
    apply(to) {
      if (lens && to.lens === undefined) {
        lens.close(opener);
        lens = null;
        ed.classList.remove('zoomed');
        others().forEach((c) => (c.inert = false));
        focusOn(opener?.isConnected ? opener : $('#return'));
        opener = null;
      }
      if (to.tab !== mode) {
        const was = mode;
        setMode(to.tab);
        if (to.tab === 'tour') chapter(step);
        if (to.tab === 'cinema') { media(slot, wantPlay); wantPlay = false; }
        if (was) focusOn($(`[data-tab="${to.tab}"]`));
      }
      if (to.lens !== undefined && !lens) {
        others().forEach((c) => (c.inert = true));
        ed.classList.add('zoomed');
        lens = openLens(ed, shots, clamp(to.lens, 0, shots.length - 1), opener);
      }
    },
  };
  onLeave(() => { lens?.close(); removeEventListener('resize', size); $$<HTMLVideoElement>('video', ed).forEach((film) => film.pause()); edition = null; });
  focusOn($('#return'));
  edition.apply(r);
}
