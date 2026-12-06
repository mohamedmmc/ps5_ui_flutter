// « Flipper MMC »: an original pinball table in the portfolio's colours (not a copy of any existing table).
// Bumpers wear the icons of three projects, the M-M-C drop targets and the three top lanes raise the multiplier,
// slingshots, plunger, ball save, three balls, high score kept. Z / left Shift / ← and / / right Shift / → move the
// flippers, Space or ↓ pulls the plunger; on a touch screen, the two halves of the table and the Launch button.
// The table itself (geometry, rules, physics) lives in pinball-table.ts; this file draws it and plays it.
import { noise as rawNoise, tone as rawTone } from '../../../scripts/sound';
import { getSet } from '../settings';
import { xsnd } from '../sounds';
import type { Ctx } from '../types';
import type { WM } from '../wm';
import { createTable, H, R, W, type PinEvent } from './pinball-table';

const KEY = 'mmc-xp-pinball';
// the table's own sounds follow the « Aucun son » scheme, like the system's
const quiet = () => getSet().sounds === 'none';
const tone = (...a: Parameters<typeof rawTone>) => { if (!quiet()) rawTone(...a); };
const noise = (...a: Parameters<typeof rawNoise>) => { if (!quiet()) rawNoise(...a); };

export function openPinball(wm: WM, ctx: Ctx) {
  const fr = ctx.D.lang === 'fr';
  const T = fr
    ? { title: 'Flipper MMC', score: 'SCORE', ball: 'BILLE', high: 'RECORD', launch: 'Lancer', start: 'Espace pour lancer la bille', over: 'PARTIE TERMINÉE · Espace pour rejouer', save: 'BILLE SAUVÉE !', mmc: 'M-M-C ! MULTIPLICATEUR', lanes: 'COULOIRS ! MULTIPLICATEUR', newHigh: 'NOUVEAU RECORD !', keys: 'Z  ·  /  ou  ←  →  ·  Espace' }
    : { title: 'MMC Pinball', score: 'SCORE', ball: 'BALL', high: 'HIGH', launch: 'Launch', start: 'Space to launch the ball', over: 'GAME OVER · Space to play again', save: 'BALL SAVED!', mmc: 'M-M-C! MULTIPLIER', lanes: 'LANES! MULTIPLIER', newHigh: 'NEW HIGH SCORE!', keys: 'Z  ·  /  or  ←  →  ·  Space' };

  // on a touch screen the hints talk about the screen, not the keyboard
  if (matchMedia('(pointer: coarse)').matches) {
    T.start = fr ? 'Touchez « Lancer » pour jouer' : 'Tap “Launch” to play';
    T.over = fr ? 'PARTIE TERMINÉE · « Lancer » pour rejouer' : 'GAME OVER · “Launch” to replay';
    T.keys = fr ? 'Touchez à gauche ou à droite pour les flippers' : 'Tap left or right for the flippers';
  }
  let high = 0;
  try { high = Number(localStorage.getItem(KEY)) || 0; } catch {}
  let msg = T.start, msgUntil = Infinity;
  const say = (m: string, s = 1.8) => { msg = m; msgUntil = tb.S.t + s; };

  const onEvent = (e: PinEvent, mult?: number) => {
    switch (e) {
      case 'bump': tone(520 + Math.random() * 80, 0.09, { vol: 0.07, type: 'square' }); break;
      case 'sling': tone(300, 0.07, { vol: 0.06, type: 'square' }); noise(0.05, { vol: 0.05, freq: 1500 }); break;
      case 'drop': tone(880, 0.15, { vol: 0.06, type: 'triangle' }); tone(1320, 0.2, { vol: 0.05, type: 'triangle', delay: 0.08 }); break;
      case 'lane': tone(1046, 0.1, { vol: 0.05, type: 'triangle' }); break;
      case 'mmc': say(`${T.mmc} x${mult}`); xsnd.tada(); break;
      case 'lanes': say(`${T.lanes} x${mult}`); [784, 988, 1175].forEach((f, i) => tone(f, 0.18, { vol: 0.05, type: 'triangle', delay: i * 0.08 })); break;
      case 'launch': noise(0.12, { vol: 0.08, freq: 400, q: 0.7 }); if (msgUntil === Infinity) msgUntil = 0; break;
      case 'save': say(T.save); xsnd.ding(); break;
      case 'drain': tone(330, 0.5, { vol: 0.07, glide: 0.5, type: 'triangle' }); break;
      case 'over': tone(330, 0.5, { vol: 0.07, glide: 0.5, type: 'triangle' }); say(T.over, Infinity); break;
      case 'high':
        high = tb.S.score;
        try { localStorage.setItem(KEY, String(high)); } catch {}
        say(`${T.newHigh} · ${T.over}`, Infinity); xsnd.tada();
        break;
      case 'nudge': noise(0.08, { vol: 0.05, freq: 200, q: 0.5 }); break;
    }
  };
  const tb = createTable(onEvent, high);
  const { S, walls, gate, bumpers, targets, lanes, flips } = tb;

  const icons = new Map<string, HTMLImageElement>();
  for (const b of bumpers) {
    const p = ctx.bySlug(b.slug);
    if (p) { const im = new Image(); im.src = p.iconLarge; icons.set(b.slug, im); }
  }

  return wm.open({
    id: 'pinball',
    title: T.title,
    icon: 'pinball',
    width: 420,
    height: 700,
    minWidth: 260,
    minHeight: 360,
    cls: 'xw-pinball',
    build: (body, win) => {
      body.innerHTML = `<div class="pb"><canvas width="${W * 2}" height="${H * 2}" aria-label="${T.title}"></canvas><button type="button" class="pb-launch">${T.launch}</button></div>`;
      const cv = body.querySelector('canvas') as HTMLCanvasElement;
      const g = cv.getContext('2d')!;
      g.scale(2, 2);
      // the static playfield is painted once
      const bg = document.createElement('canvas');
      bg.width = W * 2; bg.height = H * 2;
      const b2 = bg.getContext('2d')!;
      b2.scale(2, 2);
      const grad = b2.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#1b0d4a'); grad.addColorStop(0.6, '#0d0a2e'); grad.addColorStop(1, '#050414');
      b2.fillStyle = grad; b2.fillRect(0, 0, W, H);
      b2.globalAlpha = 0.08; b2.strokeStyle = '#7a5cff'; b2.lineWidth = 1;
      for (let y = 0; y < H; y += 24) { b2.beginPath(); b2.moveTo(0, y); b2.lineTo(W, y); b2.stroke(); }
      b2.globalAlpha = 1;
      b2.textAlign = 'center';
      b2.fillStyle = 'rgba(255,79,163,.13)'; b2.font = '900 58px "Trebuchet MS", Arial'; b2.fillText('MMC', 192, 420);
      b2.fillStyle = 'rgba(79,216,255,.35)'; b2.font = '700 13px "Trebuchet MS", Arial'; b2.fillText('P I N B A L L', 192, 442);
      b2.fillStyle = 'rgba(255,255,255,.28)'; b2.font = '10px Tahoma, Arial'; b2.fillText(T.keys, 192, 652);
      // slingshot bodies
      for (const tri of [[[84, 430], [84, 496], [112, 532]], [[296, 430], [296, 496], [282, 528]]]) {
        b2.fillStyle = 'rgba(255,79,163,.22)';
        b2.beginPath(); tri.forEach(([x, y], i) => (i ? b2.lineTo(x, y) : b2.moveTo(x, y))); b2.closePath(); b2.fill();
      }
      b2.lineCap = 'round'; b2.lineWidth = 3; b2.shadowColor = '#4fd8ff'; b2.shadowBlur = 6;
      for (const s of walls) { b2.strokeStyle = s.tag === 'sling' ? '#ff4fa3' : '#7fd8ff'; b2.beginPath(); b2.moveTo(s.a.x, s.a.y); b2.lineTo(s.b.x, s.b.y); b2.stroke(); }
      b2.shadowBlur = 0;

      const draw = () => {
        const now = S.t;
        g.drawImage(bg, 0, 0, W, H);
        g.lineCap = 'round';
        g.lineWidth = 3;
        g.strokeStyle = S.ball && !S.ball.inLane ? '#ffd84f' : 'rgba(255,216,79,.35)';
        g.beginPath(); g.moveTo(gate.a.x, gate.a.y); g.lineTo(gate.b.x, gate.b.y); g.stroke();
        for (const l of lanes) { g.fillStyle = l.on ? '#ffd84f' : '#3a2f6b'; g.beginPath(); g.arc(l.x, 88, 6, 0, 7); g.fill(); }
        g.textAlign = 'center'; g.font = '700 10px Arial';
        for (const t of targets) {
          g.fillStyle = t.down ? '#2a2246' : '#ff4fa3';
          g.fillRect(t.x - 4, t.y, 8, t.h - 4);
          if (!t.down) { g.fillStyle = '#fff'; g.fillText(t.l, t.x + 14, t.y + 16); }
        }
        for (const b of bumpers) {
          const lit = now < b.lit;
          g.fillStyle = lit ? '#fff' : '#ff4fa3';
          g.beginPath(); g.arc(b.x, b.y, b.r + (lit ? 6 : 4), 0, 7); g.fill();
          g.save(); g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.clip();
          const im = icons.get(b.slug);
          if (im?.complete && im.naturalWidth) g.drawImage(im, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
          else { g.fillStyle = '#222'; g.fill(); }
          g.restore();
        }
        for (const f of flips) {
          const tx = f.p.x + Math.cos(f.a) * f.len, ty = f.p.y + Math.sin(f.a) * f.len;
          g.strokeStyle = '#fff'; g.lineWidth = 13; g.beginPath(); g.moveTo(f.p.x, f.p.y); g.lineTo(tx, ty); g.stroke();
          g.strokeStyle = '#ff4fa3'; g.lineWidth = 7; g.beginPath(); g.moveTo(f.p.x, f.p.y); g.lineTo(tx, ty); g.stroke();
        }
        g.fillStyle = '#8a8fa0'; g.fillRect(358, 630 + S.charge * 22, 16, 30);
        const b = S.ball;
        if (b) {
          const bb = g.createRadialGradient(b.p.x - 3, b.p.y - 3, 1, b.p.x, b.p.y, R);
          bb.addColorStop(0, '#fff'); bb.addColorStop(0.5, '#c8ccd6'); bb.addColorStop(1, '#5b6070');
          g.fillStyle = bb; g.beginPath(); g.arc(b.p.x, b.p.y, R, 0, 7); g.fill();
        }
        g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 0, W, 26);
        g.font = '700 12px "Trebuchet MS", Arial';
        g.textAlign = 'left'; g.fillStyle = '#ffd84f'; g.fillText(`${T.score} ${S.score.toLocaleString(ctx.D.lang)}`, 8, 17);
        g.textAlign = 'center'; g.fillStyle = '#4fd8ff'; g.fillText(`${T.ball} ${Math.min(3, 4 - S.balls)}/3 · x${S.mult}`, 200, 17);
        g.textAlign = 'right'; g.fillStyle = '#ff9ad8'; g.fillText(`${T.high} ${Math.max(high, S.high).toLocaleString(ctx.D.lang)}`, W - 8, 17);
        if (now < msgUntil) {
          g.textAlign = 'center'; g.font = '800 15px "Trebuchet MS", Arial'; g.fillStyle = '#fff'; g.shadowColor = '#ff4fa3'; g.shadowBlur = 8;
          g.fillText(msg, 200, 152); g.shadowBlur = 0;
        }
      };

      let raf = 0, last = performance.now(), acc = 0;
      const frame = (t: number) => {
        raf = requestAnimationFrame(frame);
        acc += Math.min(0.05, (t - last) / 1000);
        last = t;
        if (!win.minimized) { while (acc >= 1 / 240) { tb.step(1 / 240); acc -= 1 / 240; } }
        else acc = 0;
        draw();
      };
      raf = requestAnimationFrame(frame);

      const flip = (i: number, on: boolean) => {
        if (on && !flips[i].held) noise(0.04, { vol: 0.06, freq: 900, q: 1 });
        flips[i].held = on;
      };
      const pull = () => { if (S.over) { tb.reset(); say(T.start, Infinity); return; } if (S.ball?.inLane) S.charging = true; };
      const release = () => { if (S.charging) tb.launch(); };
      const which = (e: KeyboardEvent) => {
        if (e.code === 'ShiftLeft' || e.key === 'z' || e.key === 'Z' || e.key === 'w' || e.key === 'W' || e.key === 'ArrowLeft') return 0;
        if (e.code === 'ShiftRight' || e.key === '/' || e.key === ':' || e.key === '!' || e.key === 'ArrowRight') return 1;
        return -1;
      };
      const down = (e: KeyboardEvent) => {
        if (!win.el.classList.contains('active') || win.minimized) return;
        const i = which(e);
        if (i >= 0) { e.preventDefault(); flip(i, true); return; }
        if (e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); if (!e.repeat) pull(); }
      };
      const up = (e: KeyboardEvent) => {
        const i = which(e);
        if (i >= 0) { flip(i, false); return; }
        if (e.key === ' ' || e.key === 'ArrowDown') release();
      };
      addEventListener('keydown', down);
      addEventListener('keyup', up);
      // touch or mouse: the left and right halves of the table are the flippers
      cv.addEventListener('pointerdown', (e) => {
        const r = cv.getBoundingClientRect();
        const i = e.clientX - r.left < r.width / 2 ? 0 : 1;
        flip(i, true);
        cv.setPointerCapture(e.pointerId);
        const off = () => { flip(i, false); cv.removeEventListener('pointerup', off); cv.removeEventListener('pointercancel', off); };
        cv.addEventListener('pointerup', off);
        cv.addEventListener('pointercancel', off);
      });
      const lb = body.querySelector('.pb-launch') as HTMLElement;
      lb.addEventListener('pointerdown', (e) => { e.preventDefault(); pull(); });
      lb.addEventListener('pointerup', release);
      lb.addEventListener('pointercancel', release);
      win.opts.onClose = () => { cancelAnimationFrame(raf); removeEventListener('keydown', down); removeEventListener('keyup', up); };
    },
  });
}
