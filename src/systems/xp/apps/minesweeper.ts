// Démineur: Débutant 9×9 (10 mines), Intermédiaire 16×16 (40), Expert 30×16 (99). The first click is always safe,
// right click (or long press) plants a flag, a click on a satisfied number opens its neighbours.
import type { Ctx } from '../types';
import type { WM } from '../wm';

const LEVELS = { beginner: [9, 9, 10], intermediate: [16, 16, 40], expert: [30, 16, 99] } as const;
type Level = keyof typeof LEVELS;

export function openMinesweeper(wm: WM, ctx: Ctx) {
  const fr = ctx.D.lang === 'fr';
  const T = fr
    ? { title: 'Démineur', game: 'Jeu', help: '?', newGame: 'Nouvelle partie', beginner: 'Débutant', intermediate: 'Intermédiaire', expert: 'Expert', won: 'Bravo ! Vous avez gagné en', s: 's' }
    : { title: 'Minesweeper', game: 'Game', help: 'Help', newGame: 'New', beginner: 'Beginner', intermediate: 'Intermediate', expert: 'Expert', won: 'Well done! You won in', s: 's' };
  let level: Level = innerWidth < 700 ? 'beginner' : 'beginner';
  try { level = (localStorage.getItem('mmc-xp-mines') as Level) || level; if (!(level in LEVELS)) level = 'beginner'; } catch {}

  return wm.open({
    id: 'minesweeper',
    title: T.title,
    icon: 'mine',
    resizable: false,
    width: 300,
    height: 380,
    cls: 'xw-mines',
    build: (body, win) => {
      body.innerHTML = `
        <div class="xw-menu xms-menu"><button type="button" data-m="game">${T.game}</button><span>${T.help}</span></div>
        <div class="xms-pop" hidden>
          <button type="button" data-l="new">${T.newGame}</button><hr>
          <button type="button" data-l="beginner">${T.beginner}</button><button type="button" data-l="intermediate">${T.intermediate}</button><button type="button" data-l="expert">${T.expert}</button>
        </div>
        <div class="xms">
          <div class="xms-top"><span class="xms-led" data-left>010</span><button type="button" class="xms-face" aria-label="${T.newGame}"></button><span class="xms-led" data-time>000</span></div>
          <div class="xms-grid" role="grid"></div>
        </div>`;
      const grid = body.querySelector('.xms-grid') as HTMLElement;
      const face = body.querySelector('.xms-face') as HTMLElement;
      const leftEl = body.querySelector('[data-left]') as HTMLElement;
      const timeEl = body.querySelector('[data-time]') as HTMLElement;
      const pop = body.querySelector('.xms-pop') as HTMLElement;
      let W = 9, H = 9, M = 10;
      let mines: boolean[] = [], open: boolean[] = [], flag: boolean[] = [], cells: HTMLElement[] = [];
      let started = false, over = false, timer = 0, secs = 0;
      const led = (n: number) => (n < 0 ? `-${String(Math.min(99, -n)).padStart(2, '0')}` : String(Math.min(999, n)).padStart(3, '0'));
      const around = (i: number) => {
        const x = i % W, y = Math.floor(i / W), out: number[] = [];
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < W && ny < H) out.push(ny * W + nx);
        }
        return out;
      };
      const count = (i: number) => around(i).filter((k) => mines[k]).length;
      const setFace = (f: '' | 'oh' | 'win' | 'dead') => { face.className = `xms-face ${f}`; };
      const refreshLeft = () => { leftEl.textContent = led(M - flag.filter(Boolean).length); };
      const reset = () => {
        [W, H, M] = LEVELS[level];
        mines = new Array(W * H).fill(false);
        open = new Array(W * H).fill(false);
        flag = new Array(W * H).fill(false);
        started = false; over = false; secs = 0;
        clearInterval(timer);
        timeEl.textContent = '000';
        setFace('');
        grid.style.gridTemplateColumns = `repeat(${W}, var(--cell))`;
        grid.innerHTML = '';
        cells = [];
        for (let i = 0; i < W * H; i++) {
          const c = document.createElement('button');
          c.type = 'button';
          c.className = 'xms-c';
          c.dataset.i = String(i);
          grid.appendChild(c);
          cells.push(c);
        }
        refreshLeft();
        const cell = W > 16 ? 16 : 18;
        body.style.setProperty('--cell', `${innerWidth < 700 && W > 9 ? 14 : cell}px`);
        requestAnimationFrame(() => {
          const r = (body.querySelector('.xms') as HTMLElement).getBoundingClientRect();
          win.el.style.width = `${Math.ceil(r.width) + 6}px`;
          win.el.style.height = 'auto';
        });
      };
      const plant = (safe: number) => {
        const banned = new Set([safe, ...around(safe)]);
        let n = 0;
        while (n < M) {
          const k = Math.floor(Math.random() * W * H);
          if (mines[k] || banned.has(k)) continue;
          mines[k] = true; n++;
        }
      };
      const reveal = (i: number) => {
        const stack = [i];
        while (stack.length) {
          const k = stack.pop()!;
          if (open[k] || flag[k]) continue;
          open[k] = true;
          const c = cells[k];
          c.classList.add('open');
          const n = count(k);
          if (n) { c.textContent = String(n); c.dataset.n = String(n); }
          else around(k).forEach((x) => { if (!open[x]) stack.push(x); });
        }
      };
      const lose = (hit: number) => {
        over = true;
        clearInterval(timer);
        setFace('dead');
        mines.forEach((m, k) => {
          if (m && !flag[k]) cells[k].classList.add('open', 'mine');
          if (!m && flag[k]) cells[k].classList.add('wrong');
        });
        cells[hit].classList.add('boom');
      };
      const checkWin = () => {
        if (open.filter(Boolean).length !== W * H - M) return;
        over = true;
        clearInterval(timer);
        setFace('win');
        mines.forEach((m, k) => { if (m) { flag[k] = true; cells[k].classList.add('flag'); } });
        refreshLeft();
      };
      const click = (i: number) => {
        if (over || flag[i]) return;
        if (!started) {
          started = true;
          plant(i);
          timer = window.setInterval(() => { secs++; timeEl.textContent = led(secs); }, 1000);
          secs = 1; timeEl.textContent = led(1);
        }
        if (open[i]) {
          // chord: the flags around match the number → open the rest
          const n = count(i);
          const ns = around(i);
          if (n && ns.filter((k) => flag[k]).length === n) {
            for (const k of ns) if (!flag[k] && !open[k]) { if (mines[k]) { lose(k); return; } reveal(k); }
            checkWin();
          }
          return;
        }
        if (mines[i]) { lose(i); return; }
        reveal(i);
        checkWin();
      };
      const toggleFlag = (i: number) => {
        if (over || open[i]) return;
        flag[i] = !flag[i];
        cells[i].classList.toggle('flag', flag[i]);
        refreshLeft();
      };
      let press: number | null = null;
      let longT = 0;
      let longDone = false;
      grid.addEventListener('pointerdown', (e) => {
        const c = (e.target as HTMLElement).closest<HTMLElement>('.xms-c');
        if (!c || over) return;
        if (e.button === 2) return;
        setFace('oh');
        press = Number(c.dataset.i);
        longDone = false;
        if (e.pointerType === 'touch') longT = window.setTimeout(() => { longDone = true; toggleFlag(press!); setFace(''); }, 420);
      });
      grid.addEventListener('pointerup', (e) => {
        clearTimeout(longT);
        if (!over) setFace('');
        const c = (e.target as HTMLElement).closest<HTMLElement>('.xms-c');
        if (!c || e.button === 2 || longDone) { press = null; return; }
        if (press === Number(c.dataset.i)) click(press);
        press = null;
      });
      grid.addEventListener('pointerleave', () => { clearTimeout(longT); if (!over) setFace(''); });
      grid.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        const c = (e.target as HTMLElement).closest<HTMLElement>('.xms-c');
        if (c) toggleFlag(Number(c.dataset.i));
      });
      face.addEventListener('click', reset);
      body.querySelector('[data-m="game"]')!.addEventListener('click', (e) => { e.stopPropagation(); pop.hidden = !pop.hidden; });
      pop.addEventListener('click', (e) => {
        const l = (e.target as HTMLElement).closest<HTMLElement>('[data-l]')?.dataset.l;
        if (!l) return;
        pop.hidden = true;
        if (l !== 'new') { level = l as Level; try { localStorage.setItem('mmc-xp-mines', level); } catch {} }
        reset();
      });
      body.addEventListener('pointerdown', (e) => { if (!(e.target as HTMLElement).closest('.xms-pop, [data-m]')) pop.hidden = true; });
      win.el.addEventListener('keydown', (e) => { if (e.key === 'F2') { e.preventDefault(); reset(); } });
      reset();
    },
  });
}
