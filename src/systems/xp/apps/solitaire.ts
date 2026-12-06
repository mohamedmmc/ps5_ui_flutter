// Solitaire (Klondike, draw one): drag cards and stacks, double-click sends a card to the foundations, the stock
// recycles, standard scoring and a timer. Winning sets off the bouncing-cards cascade. Cards and backs drawn here.
import type { Ctx } from '../types';
import type { WM } from '../wm';

type Card = { s: number; r: number; up: boolean; el: HTMLElement };
type PileKind = 'stock' | 'waste' | 'found' | 'tab';
type Pile = { kind: PileKind; i: number; cards: Card[]; el: HTMLElement };

const SUITS = ['♠', '♣', '♥', '♦'];
const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const red = (c: Card) => c.s >= 2;

export function openSolitaire(wm: WM, ctx: Ctx) {
  const fr = ctx.D.lang === 'fr';
  const T = fr
    ? { title: 'Solitaire', game: 'Jeu', help: '?', deal: 'Distribuer', score: 'Score', time: 'Temps', won: 'Bravo ! Partie gagnée.' }
    : { title: 'Solitaire', game: 'Game', help: 'Help', deal: 'Deal', score: 'Score', time: 'Time', won: 'Congratulations! You won.' };
  return wm.open({
    id: 'solitaire',
    title: T.title,
    icon: 'cards',
    width: 640,
    height: 520,
    minWidth: 320,
    minHeight: 360,
    cls: 'xw-sol',
    build: (body, win) => {
      body.innerHTML = `
        <div class="xw-menu"><button type="button" class="xsol-deal">${T.game} · ${T.deal}</button><span>${T.help}</span></div>
        <div class="xsol"><canvas class="xsol-fx" hidden></canvas></div>
        <div class="xw-status"><span></span><span class="xsol-st"></span></div>`;
      const board = body.querySelector('.xsol') as HTMLElement;
      const fx = body.querySelector('.xsol-fx') as HTMLCanvasElement;
      const st = body.querySelector('.xsol-st') as HTMLElement;
      let piles: Pile[] = [];
      let score = 0, secs = 0, timer = 0, started = false, done = false;
      let CW = 71, CH = 96, GAP = 10, DOWN = 5, UPOFF = 18;

      const paintStatus = () => { st.textContent = `${T.score} : ${score}   ${T.time} : ${secs}`; };
      const cardEl = (c: Card) => {
        const e = document.createElement('div');
        e.className = `xsc${red(c) ? ' red' : ''}`;
        e.innerHTML = `<span class="xsc-tl">${RANKS[c.r]}<br>${SUITS[c.s]}</span><span class="xsc-c">${c.r > 10 ? `<b>${RANKS[c.r]}</b>` : ''}${SUITS[c.s]}</span><span class="xsc-br">${RANKS[c.r]}<br>${SUITS[c.s]}</span>`;
        e.setAttribute('aria-label', `${RANKS[c.r]} ${SUITS[c.s]}`);
        return e;
      };
      const pileEl = (cls: string) => { const e = document.createElement('div'); e.className = `xsp ${cls}`; board.appendChild(e); return e; };

      const measure = () => {
        const w = board.clientWidth;
        CW = Math.max(38, Math.min(86, Math.floor((w - 8 * 8) / 7)));
        CH = Math.round(CW * 96 / 71);
        GAP = Math.max(5, Math.min(14, Math.floor((w - 7 * CW) / 8)));
        DOWN = Math.max(3, Math.round(CH * 0.06));
        UPOFF = Math.max(12, Math.round(CH * 0.22));
        board.style.setProperty('--cw', `${CW}px`);
        board.style.setProperty('--ch', `${CH}px`);
      };
      const pos = (p: Pile) => {
        const x = GAP + (p.kind === 'tab' ? p.i : p.kind === 'stock' ? 0 : p.kind === 'waste' ? 1 : 3 + p.i) * (CW + GAP);
        const y = p.kind === 'tab' ? GAP * 2 + CH : GAP;
        return { x, y };
      };
      const layout = (animate = true) => {
        let z = 1;
        for (const p of piles) {
          const { x, y } = pos(p);
          Object.assign(p.el.style, { left: `${x}px`, top: `${y}px` });
          let off = 0;
          p.cards.forEach((c, k) => {
            c.el.classList.toggle('down', !c.up);
            c.el.style.transition = animate ? 'left .14s ease-out, top .14s ease-out' : 'none';
            const cy = p.kind === 'tab' ? y + off : y;
            Object.assign(c.el.style, { left: `${x}px`, top: `${cy}px`, zIndex: String(z++), transform: '' });
            if (p.kind === 'tab') off += c.up ? UPOFF : DOWN;
            c.el.dataset.pile = `${p.kind}${p.i}`;
            c.el.dataset.k = String(k);
          });
        }
      };
      const deal = () => {
        clearInterval(timer);
        board.querySelectorAll('.xsc, .xsp').forEach((e) => e.remove());
        fx.hidden = true;
        score = 0; secs = 0; started = false; done = false;
        piles = [
          { kind: 'stock', i: 0, cards: [], el: pileEl('stock') },
          { kind: 'waste', i: 0, cards: [], el: pileEl('waste') },
          ...[0, 1, 2, 3].map((i) => ({ kind: 'found' as const, i, cards: [] as Card[], el: pileEl('found') })),
          ...[0, 1, 2, 3, 4, 5, 6].map((i) => ({ kind: 'tab' as const, i, cards: [] as Card[], el: pileEl('tab') })),
        ];
        const deck: Card[] = [];
        for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) { const c = { s, r, up: false } as Card; c.el = cardEl(c); deck.push(c); }
        for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
        const tabs = piles.filter((p) => p.kind === 'tab');
        tabs.forEach((p, i) => { for (let k = 0; k <= i; k++) { const c = deck.pop()!; c.up = k === i; p.cards.push(c); } });
        piles[0].cards = deck;
        for (const p of piles) for (const c of p.cards) board.appendChild(c.el);
        measure();
        layout(false);
        paintStatus();
      };
      const startClock = () => { if (started) return; started = true; timer = window.setInterval(() => { secs++; if (secs % 10 === 0) score = Math.max(0, score - 2); paintStatus(); }, 1000); };
      const pileOf = (el: HTMLElement) => piles.find((p) => `${p.kind}${p.i}` === el.dataset.pile)!;
      const canFound = (c: Card, p: Pile) => { const top = p.cards[p.cards.length - 1]; return top ? top.s === c.s && c.r === top.r + 1 : c.r === 1; };
      const canTab = (c: Card, p: Pile) => { const top = p.cards[p.cards.length - 1]; return top ? top.up && red(top) !== red(c) && c.r === top.r - 1 : c.r === 13; };
      const flipTops = () => {
        for (const p of piles) if (p.kind === 'tab') { const t = p.cards[p.cards.length - 1]; if (t && !t.up) { t.up = true; score += 5; } }
      };
      const move = (from: Pile, k: number, to: Pile) => {
        const moving = from.cards.splice(k);
        to.cards.push(...moving);
        if (to.kind === 'found') score += 10;
        if (from.kind === 'waste' && to.kind === 'tab') score += 5;
        if (from.kind === 'found' && to.kind === 'tab') score = Math.max(0, score - 15);
        flipTops();
        startClock();
        layout();
        paintStatus();
        checkWin();
      };
      const toFoundation = (from: Pile, k: number) => {
        if (k !== from.cards.length - 1) return false;
        const c = from.cards[k];
        const f = piles.find((p) => p.kind === 'found' && canFound(c, p));
        if (!f) return false;
        move(from, k, f);
        return true;
      };
      const clickStock = () => {
        const stock = piles[0], waste = piles[1];
        startClock();
        if (stock.cards.length) { const c = stock.cards.pop()!; c.up = true; waste.cards.push(c); }
        else { while (waste.cards.length) { const c = waste.cards.pop()!; c.up = false; stock.cards.push(c); } score = Math.max(0, score - 100); }
        layout();
        paintStatus();
      };

      // ---------- dragging ----------
      let drag: { from: Pile; k: number; cards: Card[]; sx: number; sy: number; moved: boolean } | null = null;
      board.addEventListener('pointerdown', (e) => {
        if (done) return;
        const t = e.target as HTMLElement;
        const cardNode = t.closest<HTMLElement>('.xsc');
        if (!cardNode) { if (t.closest('.xsp.stock')) clickStock(); return; }
        const from = pileOf(cardNode);
        const k = Number(cardNode.dataset.k);
        if (from.kind === 'stock') { clickStock(); return; }
        const c = from.cards[k];
        if (!c.up) return;
        if ((from.kind === 'waste' || from.kind === 'found') && k !== from.cards.length - 1) return;
        e.preventDefault();
        drag = { from, k, cards: from.cards.slice(k), sx: e.clientX, sy: e.clientY, moved: false };
        board.setPointerCapture(e.pointerId);
      });
      board.addEventListener('pointermove', (e) => {
        if (!drag) return;
        const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
        if (!drag.moved && Math.hypot(dx, dy) < 4) return;
        drag.moved = true;
        drag.cards.forEach((c, i) => { c.el.style.transition = 'none'; c.el.style.zIndex = String(1000 + i); c.el.style.transform = `translate(${dx}px, ${dy}px)`; });
      });
      const endDrag = () => {
        if (!drag) return;
        const d = drag;
        drag = null;
        if (!d.moved) return;
        const r = d.cards[0].el.getBoundingClientRect();
        let best: Pile | null = null, area = 0;
        for (const p of piles) {
          if (p === d.from || p.kind === 'stock' || p.kind === 'waste') continue;
          const legal = p.kind === 'found' ? d.cards.length === 1 && canFound(d.cards[0], p) : canTab(d.cards[0], p);
          if (!legal) continue;
          const top = p.cards[p.cards.length - 1];
          const q = (top ? top.el : p.el).getBoundingClientRect();
          const ov = Math.max(0, Math.min(r.right, q.right) - Math.max(r.left, q.left)) * Math.max(0, Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top));
          if (ov > area) { area = ov; best = p; }
        }
        if (best) move(d.from, d.k, best);
        else layout();
      };
      board.addEventListener('pointerup', endDrag);
      board.addEventListener('pointercancel', endDrag);
      board.addEventListener('dblclick', (e) => {
        const cardNode = (e.target as HTMLElement).closest<HTMLElement>('.xsc');
        if (!cardNode) return;
        const from = pileOf(cardNode);
        if (from.kind === 'tab' || from.kind === 'waste') toFoundation(from, Number(cardNode.dataset.k));
      });

      // ---------- the win: cards bounce off the foundations, leaving trails ----------
      const checkWin = () => {
        if (piles.filter((p) => p.kind === 'found').reduce((n, p) => n + p.cards.length, 0) < 52) return;
        done = true;
        clearInterval(timer);
        if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm')) return;
        cascade();
      };
      const drawCard = (g: CanvasRenderingContext2D, c: Card, x: number, y: number) => {
        g.fillStyle = '#fff';
        g.strokeStyle = '#222';
        g.lineWidth = 1;
        g.beginPath();
        g.roundRect(x + 0.5, y + 0.5, CW - 1, CH - 1, 4);
        g.fill(); g.stroke();
        g.fillStyle = red(c) ? '#d40000' : '#000';
        g.font = `700 ${Math.round(CW * 0.2)}px Arial`;
        g.fillText(RANKS[c.r], x + 4, y + CW * 0.22);
        g.font = `${Math.round(CW * 0.45)}px Arial`;
        g.fillText(SUITS[c.s], x + CW * 0.3, y + CH * 0.62);
      };
      const cascade = () => {
        const dpr = devicePixelRatio || 1;
        fx.hidden = false;
        fx.width = board.clientWidth * dpr;
        fx.height = board.clientHeight * dpr;
        const g = fx.getContext('2d')!;
        g.scale(dpr, dpr);
        const queue: { c: Card; x: number; y: number }[] = [];
        const founds = piles.filter((p) => p.kind === 'found');
        for (let r = 13; r >= 1; r--) for (const f of founds) { const c = f.cards.find((x) => x.r === r); if (c) { const p = pos(f); queue.push({ c, ...p }); } }
        board.querySelectorAll('.xsc').forEach((e) => ((e as HTMLElement).style.visibility = 'hidden'));
        const floor = board.clientHeight - CH;
        let cur: { c: Card; x: number; y: number; vx: number; vy: number } | null = null;
        const step = () => {
          if (!win.el.isConnected || fx.hidden) return;
          if (!cur || cur.x < -CW || cur.x > board.clientWidth) {
            const n = queue.shift();
            if (!n) return;
            cur = { ...n, vx: (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 4), vy: -Math.random() * 6 };
          }
          cur.vy += 0.6;
          cur.x += cur.vx;
          cur.y += cur.vy;
          if (cur.y > floor) { cur.y = floor; cur.vy = -cur.vy * 0.78; }
          drawCard(g, cur.c, cur.x, cur.y);
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
        fx.addEventListener('pointerdown', deal, { once: true });
      };

      body.querySelector('.xsol-deal')!.addEventListener('click', deal);
      win.el.addEventListener('keydown', (e) => { if (e.key === 'F2') { e.preventDefault(); deal(); } });
      new ResizeObserver(() => { if (!done) { measure(); layout(false); } }).observe(board);
      win.opts.onClose = () => clearInterval(timer);
      requestAnimationFrame(deal);
    },
  });
}
