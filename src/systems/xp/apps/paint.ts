// Paint: pencil, brush, the airbrush, fill bucket, colour picker, eraser, text, line, rectangle, ellipse, rounded
// rectangle; left click draws in the primary colour, right click in the secondary one; three levels of undo (as in
// the original); « Définir comme papier peint » puts the drawing on the desktop; « Enregistrer sous » saves a PNG.
import { popup } from '../menu';
import { xsnd } from '../sounds';
import type { Ctx } from '../types';
import { V } from '../win';
import { esc } from '../util';
import type { WM } from '../wm';

type Tool = 'pencil' | 'brush' | 'spray' | 'fill' | 'picker' | 'eraser' | 'text' | 'line' | 'rect' | 'ellipse' | 'rrect' | 'magnify';
const PALETTE = ['#000000', '#808080', '#800000', '#808000', '#008000', '#008080', '#000080', '#800080', '#808040', '#004040', '#0080ff', '#004080', '#8000ff', '#804000',
  '#ffffff', '#c0c0c0', '#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff', '#ffff80', '#00ff80', '#80ffff', '#8080ff', '#ff0080', '#ff8040'];

const toolIcon = (t: Tool) => {
  const p: Record<Tool, string> = {
    pencil: '<path d="M3 13l1-3 7-7 2 2-7 7z" fill="#f2c94c" stroke="#333"/><path d="M3 13l1-3 2 2z" fill="#333"/>',
    brush: '<path d="M9 2l5 5-4 3-4-4z" fill="#c0c0c0" stroke="#333"/><path d="M6 6l4 4c-1 3-4 4-7 4 0-3 1-6 3-8z" fill="#2a64c9" stroke="#333"/>',
    spray: '<rect x="5" y="6" width="5" height="8" fill="#c0c0c0" stroke="#333"/><rect x="6" y="3" width="3" height="3" fill="#333"/>' + [[12, 2], [14, 4], [12, 5], [15, 1], [13, 7]].map(([x, y]) => `<rect x="${x}" y="${y}" width="1" height="1" fill="#000"/>`).join(''),
    fill: '<path d="M3 8l5-5 5 5-5 5z" fill="#fff" stroke="#333"/><path d="M13 8c1 2 2 3 1 5-1 1-2 0-2-1z" fill="#2a64c9"/>',
    picker: '<path d="M12 2l2 2-2 2-1-1-6 6-2 1 1-2 6-6-1-1z" fill="#fff" stroke="#333"/>',
    eraser: '<path d="M2 11l6-6 6 4-5 5H5z" fill="#f2a0c8" stroke="#333"/><path d="M5 14l3-3" stroke="#333"/>',
    text: '<text x="3" y="13" font-family="Times New Roman" font-weight="700" font-size="13" fill="#000">A</text>',
    line: '<path d="M2 14L14 2" stroke="#000" stroke-width="1.6"/>',
    rect: '<rect x="2.5" y="4.5" width="11" height="8" fill="none" stroke="#000"/>',
    ellipse: '<ellipse cx="8" cy="8.5" rx="6" ry="4.5" fill="none" stroke="#000"/>',
    rrect: '<rect x="2.5" y="4.5" width="11" height="8" rx="3" fill="none" stroke="#000"/>',
    magnify: '<circle cx="7" cy="7" r="4" fill="#dff0ff" stroke="#333"/><path d="M10 10l4 4" stroke="#8a5a2b" stroke-width="2"/>',
  };
  return `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">${p[t]}</svg>`;
};

export function openPaint(wm: WM, ctx: Ctx) {
  const fr = ctx.D.lang === 'fr';
  const T = fr
    ? { title: 'sans titre - Paint', file: 'Fichier', edit: 'Édition', view: 'Affichage', image: 'Image', colors: 'Couleurs', help: '?', status: 'Pour obtenir de l’aide, cliquez sur Rubriques d’aide dans le menu ?.', newImg: 'Nouveau', save: 'Enregistrer sous… (PNG)', wallC: 'Définir comme papier peint (centré)', wallT: 'Définir comme papier peint (mosaïque)', quit: 'Quitter', undo: 'Annuler', clear: 'Effacer l’image', invert: 'Inverser les couleurs', flip: 'Retourner horizontalement', zoom: 'Zoom', done: 'Votre dessin est maintenant le papier peint du bureau.', tools: { pencil: 'Crayon', brush: 'Pinceau', spray: 'Aérographe', fill: 'Remplissage', picker: 'Sélection de couleur', eraser: 'Gomme/Gomme de couleur', text: 'Texte', line: 'Ligne', rect: 'Rectangle', ellipse: 'Ellipse', rrect: 'Rectangle arrondi', magnify: 'Loupe' } as Record<Tool, string> }
    : { title: 'untitled - Paint', file: 'File', edit: 'Edit', view: 'View', image: 'Image', colors: 'Colors', help: 'Help', status: 'For Help, click Help Topics on the Help Menu.', newImg: 'New', save: 'Save As… (PNG)', wallC: 'Set As Background (Centered)', wallT: 'Set As Background (Tiled)', quit: 'Exit', undo: 'Undo', clear: 'Clear Image', invert: 'Invert Colors', flip: 'Flip Horizontal', zoom: 'Zoom', done: 'Your drawing is now the desktop background.', tools: { pencil: 'Pencil', brush: 'Brush', spray: 'Airbrush', fill: 'Fill With Color', picker: 'Pick Color', eraser: 'Eraser/Color Eraser', text: 'Text', line: 'Line', rect: 'Rectangle', ellipse: 'Ellipse', rrect: 'Rounded Rectangle', magnify: 'Magnifier' } as Record<Tool, string> };
  const tools: Tool[] = ['eraser', 'fill', 'picker', 'magnify', 'pencil', 'brush', 'spray', 'text', 'line', 'rect', 'ellipse', 'rrect'];
  const W = 640, H = 420;
  let tool: Tool = 'brush';
  let size = 3;
  let fill: 0 | 1 | 2 = 0; // 0 outline, 1 outline+fill, 2 fill
  let mag = 1;
  let c1 = '#000000', c2 = '#ffffff';
  const undo: ImageData[] = [];

  return wm.open({
    id: 'paint',
    title: T.title,
    icon: 'paint',
    width: 800,
    height: 600,
    minWidth: 360,
    cls: 'xw-paint',
    build: (body, win) => {
      body.innerHTML = `
        <div class="xw-menu xp-menubar">${[['file', T.file], ['edit', T.edit], ['view', T.view], ['image', T.image], ['colors', T.colors], ['help', T.help]].map(([k, l]) => `<button type="button" data-menu="${k}">${esc(l)}</button>`).join('')}</div>
        <div class="xpt">
          <div class="xpt-tools">
            <div class="xpt-grid">${tools.map((t) => `<button type="button" data-tool="${t}" title="${esc(T.tools[t])}" class="${t === tool ? 'on' : ''}">${toolIcon(t)}</button>`).join('')}</div>
            <div class="xpt-opts" data-opts></div>
          </div>
          <div class="xpt-area"><div class="xpt-stage"><canvas class="xpt-c" width="${W}" height="${H}"></canvas><canvas class="xpt-o" width="${W}" height="${H}"></canvas></div></div>
        </div>
        <div class="xpt-pal"><div class="xpt-cur"><i class="c2"></i><i class="c1"></i></div><div class="xpt-sw">${PALETTE.map((c) => `<button type="button" style="background:${c}" data-c="${c}" aria-label="${c}"></button>`).join('')}</div></div>
        <div class="xw-status"><span>${esc(T.status)}</span><span data-xy></span></div>`;
      const cv = body.querySelector('.xpt-c') as HTMLCanvasElement;
      const ov = body.querySelector('.xpt-o') as HTMLCanvasElement;
      const stage = body.querySelector('.xpt-stage') as HTMLElement;
      const g = cv.getContext('2d', { willReadFrequently: true })!;
      const o = ov.getContext('2d')!;
      const xy = body.querySelector('[data-xy]') as HTMLElement;
      const opts = body.querySelector('[data-opts]') as HTMLElement;
      const swatch = () => { (body.querySelector('.xpt-cur .c1') as HTMLElement).style.background = c1; (body.querySelector('.xpt-cur .c2') as HTMLElement).style.background = c2; };
      const snap = () => { undo.push(g.getImageData(0, 0, W, H)); if (undo.length > 3) undo.shift(); };
      const paintOpts = () => {
        if (['brush', 'eraser', 'spray', 'line'].includes(tool)) opts.innerHTML = [1, 3, 5, 8].map((s) => `<button type="button" data-size="${s}" class="${s === size ? 'on' : ''}" aria-label="${fr ? 'Épaisseur' : 'Size'} ${s}" title="${fr ? 'Épaisseur' : 'Size'} ${s}"><i style="width:${s + 1}px;height:${s + 1}px"></i></button>`).join('');
        else if (['rect', 'ellipse', 'rrect'].includes(tool)) opts.innerHTML = [0, 1, 2].map((f) => `<button type="button" data-fill="${f}" class="${f === fill ? 'on' : ''}"><i class="f${f}"></i></button>`).join('');
        else if (tool === 'magnify') opts.innerHTML = [1, 2, 4].map((m) => `<button type="button" data-mag="${m}" class="${m === mag ? 'on' : ''}">${m}x</button>`).join('');
        else opts.innerHTML = '';
      };
      const setMag = (m: number) => { mag = m; stage.style.width = `${W * m}px`; stage.style.height = `${H * m}px`; };

      // ---------- the pre-loaded drawing ----------
      const welcome = () => {
        g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
        g.fillStyle = '#9fd4ff'; g.fillRect(0, 0, W, 260);
        g.fillStyle = '#3fae2a'; g.fillRect(0, 260, W, H - 260);
        g.fillStyle = '#ffd400'; g.beginPath(); g.arc(560, 70, 38, 0, 7); g.fill();
        g.strokeStyle = '#ffb000'; g.lineWidth = 4;
        for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.moveTo(560 + Math.cos(a) * 48, 70 + Math.sin(a) * 48); g.lineTo(560 + Math.cos(a) * 66, 70 + Math.sin(a) * 66); g.stroke(); }
        g.fillStyle = '#c0392b'; g.beginPath(); g.moveTo(90, 190); g.lineTo(170, 120); g.lineTo(250, 190); g.closePath(); g.fill();
        g.fillStyle = '#f5deb3'; g.fillRect(105, 190, 130, 100);
        g.fillStyle = '#8a5a2b'; g.fillRect(155, 235, 30, 55);
        g.fillStyle = '#6ab8ff'; g.fillRect(118, 205, 26, 22); g.fillRect(198, 205, 26, 22);
        g.strokeStyle = '#000'; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.arc(380, 200, 16, 0, 7); g.stroke();
        g.beginPath(); g.moveTo(380, 216); g.lineTo(380, 268); g.moveTo(380, 230); g.lineTo(352, 250); g.moveTo(380, 230); g.lineTo(410, 200); g.moveTo(380, 268); g.lineTo(360, 300); g.moveTo(380, 268); g.lineTo(400, 300); g.stroke();
        g.fillStyle = '#e2261b';
        g.font = `700 34px "Comic Sans MS", "Chalkboard SE", "Comic Neue", cursive`;
        g.fillText(fr ? 'Bienvenue !' : 'Welcome!', 300, 130);
        g.fillStyle = '#1a3fb0';
        g.font = `700 18px "Comic Sans MS", "Chalkboard SE", cursive`;
        g.fillText(fr ? 'Dessine ce que tu veux, puis Fichier › papier peint' : 'Draw anything, then File › Set As Background', 30, 400);
        g.fillStyle = '#000';
        for (let i = 0; i < 380; i++) { const a = Math.random() * 7, r = Math.random() * 22; g.fillRect(500 + Math.cos(a) * r, 330 + Math.sin(a) * r, 1, 1); }
        g.font = `700 22px "Comic Sans MS", cursive`;
        g.fillText('MMC', 478, 338);
      };
      welcome();
      swatch();
      paintOpts();

      // ---------- drawing ----------
      const pos = (e: PointerEvent) => {
        const r = cv.getBoundingClientRect();
        return { x: Math.floor(((e.clientX - r.left) / r.width) * W), y: Math.floor(((e.clientY - r.top) / r.height) * H) };
      };
      const pencilLine = (x0: number, y0: number, x1: number, y1: number, c: string, w = 1) => {
        g.fillStyle = c;
        const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
        let err = dx + dy;
        for (;;) {
          g.fillRect(x0 - Math.floor(w / 2), y0 - Math.floor(w / 2), w, w);
          if (x0 === x1 && y0 === y1) break;
          const e2 = 2 * err;
          if (e2 >= dy) { err += dy; x0 += sx; }
          if (e2 <= dx) { err += dx; y0 += sy; }
        }
      };
      const hex = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
      const flood = (x: number, y: number, c: string) => {
        const img = g.getImageData(0, 0, W, H);
        const d = img.data;
        const i0 = (y * W + x) * 4;
        const t = [d[i0], d[i0 + 1], d[i0 + 2], d[i0 + 3]];
        const [r, gg, b] = hex(c);
        if (t[0] === r && t[1] === gg && t[2] === b) return;
        const same = (i: number) => d[i] === t[0] && d[i + 1] === t[1] && d[i + 2] === t[2] && d[i + 3] === t[3];
        const stack = [[x, y]];
        while (stack.length) {
          const [px, py0] = stack.pop()!;
          let py = py0;
          while (py >= 0 && same((py * W + px) * 4)) py--;
          py++;
          let left = false, right = false;
          while (py < H && same((py * W + px) * 4)) {
            const i = (py * W + px) * 4;
            d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
            if (px > 0) { const l = same((py * W + px - 1) * 4); if (l && !left) { stack.push([px - 1, py]); left = true; } else if (!l) left = false; }
            if (px < W - 1) { const rr = same((py * W + px + 1) * 4); if (rr && !right) { stack.push([px + 1, py]); right = true; } else if (!rr) right = false; }
            py++;
          }
        }
        g.putImageData(img, 0, 0);
      };
      const shape = (k: CanvasRenderingContext2D, t: Tool, a: { x: number; y: number }, b: { x: number; y: number }, line: string, inner: string, square: boolean) => {
        let w = b.x - a.x, h = b.y - a.y;
        if (square) { const m = Math.max(Math.abs(w), Math.abs(h)); w = Math.sign(w || 1) * m; h = Math.sign(h || 1) * m; }
        k.lineWidth = t === 'line' ? size : 1;
        k.strokeStyle = line; k.fillStyle = inner;
        k.beginPath();
        if (t === 'line') { k.moveTo(a.x + 0.5, a.y + 0.5); k.lineTo(a.x + w + 0.5, a.y + h + 0.5); k.stroke(); return; }
        if (t === 'rect') k.rect(a.x + 0.5, a.y + 0.5, w, h);
        else if (t === 'rrect') k.roundRect(Math.min(a.x, a.x + w) + 0.5, Math.min(a.y, a.y + h) + 0.5, Math.abs(w), Math.abs(h), 10);
        else k.ellipse(a.x + w / 2, a.y + h / 2, Math.abs(w / 2) || 1, Math.abs(h / 2) || 1, 0, 0, 7);
        if (fill === 1 || fill === 2) k.fill();
        if (fill !== 2) k.stroke();
      };
      let drag: { b: number; last: { x: number; y: number }; start: { x: number; y: number }; spray?: number } | null = null;
      ov.addEventListener('contextmenu', (e) => e.preventDefault());
      ov.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const p = pos(e);
        const right = e.button === 2;
        const col = right ? c2 : c1;
        if (tool === 'picker') { const d = g.getImageData(p.x, p.y, 1, 1).data; const c = `#${[d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`; if (right) c2 = c; else c1 = c; swatch(); return; }
        if (tool === 'magnify') { setMag(mag === 1 ? 4 : 1); paintOpts(); return; }
        snap();
        if (tool === 'fill') { flood(p.x, p.y, col); return; }
        if (tool === 'text') { textAt(p, col); return; }
        ov.setPointerCapture(e.pointerId);
        drag = { b: e.button, last: p, start: p };
        if (tool === 'pencil') pencilLine(p.x, p.y, p.x, p.y, col);
        else if (tool === 'brush') { g.fillStyle = col; g.beginPath(); g.arc(p.x, p.y, size / 2, 0, 7); g.fill(); }
        else if (tool === 'eraser') { g.fillStyle = right ? c1 : c2; g.fillRect(p.x - size * 2, p.y - size * 2, size * 4, size * 4); }
        else if (tool === 'spray') {
          const r = size * 3 + 4;
          drag.spray = window.setInterval(() => { if (!drag) return; g.fillStyle = col; for (let i = 0; i < r * 1.4; i++) { const a = Math.random() * 7, d = Math.random() * r; g.fillRect(Math.round(drag.last.x + Math.cos(a) * d), Math.round(drag.last.y + Math.sin(a) * d), 1, 1); } }, 30);
        }
      });
      ov.addEventListener('pointermove', (e) => {
        const p = pos(e);
        xy.textContent = `${p.x},${p.y}`;
        if (!drag) return;
        const right = drag.b === 2;
        const col = right ? c2 : c1;
        if (tool === 'pencil') pencilLine(drag.last.x, drag.last.y, p.x, p.y, col);
        else if (tool === 'brush') { g.strokeStyle = col; g.lineWidth = size; g.lineCap = 'round'; g.beginPath(); g.moveTo(drag.last.x, drag.last.y); g.lineTo(p.x, p.y); g.stroke(); }
        else if (tool === 'eraser') pencilLine(drag.last.x, drag.last.y, p.x, p.y, right ? c1 : c2, size * 4);
        else if (['line', 'rect', 'ellipse', 'rrect'].includes(tool)) { o.clearRect(0, 0, W, H); shape(o, tool, drag.start, p, col, right ? c1 : c2, e.shiftKey); }
        drag.last = p;
      });
      const end = (e: PointerEvent) => {
        if (!drag) return;
        clearInterval(drag.spray);
        if (['line', 'rect', 'ellipse', 'rrect'].includes(tool)) { o.clearRect(0, 0, W, H); shape(g, tool, drag.start, pos(e), drag.b === 2 ? c2 : c1, drag.b === 2 ? c1 : c2, e.shiftKey); }
        drag = null;
      };
      ov.addEventListener('pointerup', end);
      ov.addEventListener('pointercancel', end);

      const textAt = (p: { x: number; y: number }, col: string) => {
        const ta = document.createElement('textarea');
        ta.className = 'xpt-text';
        Object.assign(ta.style, { left: `${p.x * mag}px`, top: `${p.y * mag}px`, color: col, fontSize: `${16 * mag}px` });
        stage.appendChild(ta);
        setTimeout(() => ta.focus(), 0);
        ta.addEventListener('pointerdown', (e) => e.stopPropagation());
        ta.addEventListener('blur', () => {
          if (ta.value.trim()) {
            g.fillStyle = col;
            g.font = '16px Arial, sans-serif';
            ta.value.split('\n').forEach((l, i) => g.fillText(l, p.x + 2, p.y + 15 + i * 19));
          }
          ta.remove();
        });
      };

      // ---------- toolbox, palette ----------
      body.querySelector('.xpt-tools')!.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        const tb = t.closest<HTMLElement>('[data-tool]');
        if (tb) { tool = tb.dataset.tool as Tool; body.querySelectorAll('[data-tool]').forEach((x) => x.classList.toggle('on', x === tb)); paintOpts(); ov.dataset.tool = tool; return; }
        const sz = t.closest<HTMLElement>('[data-size]');
        if (sz) { size = Number(sz.dataset.size); paintOpts(); return; }
        const fl = t.closest<HTMLElement>('[data-fill]');
        if (fl) { fill = Number(fl.dataset.fill) as 0 | 1 | 2; paintOpts(); return; }
        const mg = t.closest<HTMLElement>('[data-mag]');
        if (mg) { setMag(Number(mg.dataset.mag)); paintOpts(); }
      });
      ov.dataset.tool = tool;
      const pal = body.querySelector('.xpt-sw') as HTMLElement;
      pal.addEventListener('click', (e) => { const c = (e.target as HTMLElement).closest<HTMLElement>('[data-c]')?.dataset.c; if (c) { c1 = c; swatch(); } });
      pal.addEventListener('contextmenu', (e) => { e.preventDefault(); const c = (e.target as HTMLElement).closest<HTMLElement>('[data-c]')?.dataset.c; if (c) { c2 = c; swatch(); } });

      // ---------- menus ----------
      const setWall = (mode: 'center' | 'tile') => {
        try { localStorage.setItem('mmc-xp-paint', cv.toDataURL('image/png')); localStorage.setItem('mmc-xp-paint-mode', mode); } catch {}
        ctx.setWallpaper('paint');
        xsnd.tada();
      };
      const doUndo = () => { const u = undo.pop(); if (u) g.putImageData(u, 0, 0); };
      body.querySelector('.xp-menubar')!.addEventListener('click', (e) => {
        const b = (e.target as HTMLElement).closest<HTMLElement>('[data-menu]');
        if (!b) return;
        const r = b.getBoundingClientRect();
        const m = b.dataset.menu;
        const items = m === 'file' ? [
          { label: T.newImg, action: () => { snap(); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); } },
          { label: T.save, action: () => { const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = fr ? 'sans-titre.png' : 'untitled.png'; a.click(); } },
          { sep: true },
          { label: T.wallC, action: () => setWall('center') },
          { label: T.wallT, action: () => setWall('tile') },
          { sep: true },
          { label: T.quit, action: () => win.close() },
        ] : m === 'edit' ? [
          { label: `${T.undo}   Ctrl+Z`, disabled: !undo.length, action: doUndo },
          { label: T.clear, action: () => { snap(); g.fillStyle = c2; g.fillRect(0, 0, W, H); } },
        ] : m === 'image' ? [
          { label: T.flip, action: () => { snap(); const img = g.getImageData(0, 0, W, H); const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; tmp.getContext('2d')!.putImageData(img, 0, 0); g.save(); g.scale(-1, 1); g.drawImage(tmp, -W, 0); g.restore(); } },
          { label: T.invert, action: () => { snap(); const img = g.getImageData(0, 0, W, H); for (let i = 0; i < img.data.length; i += 4) { img.data[i] = 255 - img.data[i]; img.data[i + 1] = 255 - img.data[i + 1]; img.data[i + 2] = 255 - img.data[i + 2]; } g.putImageData(img, 0, 0); } },
        ] : m === 'view' ? [1, 2, 4].map((k) => ({ label: `${T.zoom} ${k}x`, action: () => { setMag(k); paintOpts(); } })) : [{ label: `Paint · ${V.name} MMC`, disabled: true }];
        popup(items, r.left, r.bottom, ctx.root);
      });
      win.el.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); doUndo(); } });
    },
  });
}
