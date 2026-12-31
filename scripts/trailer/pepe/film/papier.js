// In the page: where everybody is, steady cameras, and the paper the trailer writes on (same paper, same marker as the game).
window.__helpers = async () => {
  const { B } = await import('/shared/rig.ts'); window.__B = B; const v = (o) => [o.x, o.y, o.z];
  window.H = (w) => v(PEPE.game.stage.cast[w].p[B.head]); window.PP = (k) => v(PEPE.game.stage.pepe.p[B[k]]); window.RR = (k) => v(PEPE.game.stage.rival.p[B[k]]);
};
{
  const mem = {};
  /** A point followed softly: the camera never shakes with him. */
  window.soft = (key, p, k = .06) => { const i = window.__i ?? 0, m = mem[key]; if (!m || i < m.i || i > m.i + 3) mem[key] = { i, p: [...p] }; else if (i > m.i) { m.i = i; m.p = m.p.map((x, j) => x + (p[j] - x) * k); } return mem[key].p; };
  window.say = (who, id, s, mood = 'happy') => PEPE.game.hear({ t: 'say', who, id, s, mood });
  window.at = (t, f, key) => { const d = (mem.done ??= {}); if (t !== undefined && !d[key] && (window.__i ?? 0) / 60 >= t) { d[key] = 1; f(); } };
  const css = document.createElement('style'); css.textContent = `
  #film{position:fixed;inset:0;z-index:60;pointer-events:none;overflow:hidden}
  #film .strip{position:absolute;background:#fff;color:var(--red);font-family:var(--hand);line-height:1;padding:.2em .42em .26em;white-space:nowrap;box-shadow:0 .8rem 2rem -.4rem rgba(20,12,30,.6)}
  #film .name{position:absolute;font:700 2.1rem/1 var(--ui);color:#1f1a29;padding:.42em .7em .48em;border-radius:.35em;white-space:nowrap;box-shadow:0 .6rem 1.4rem -.4rem rgba(20,12,30,.7);transform-origin:50% 50%}
  #film .name i{position:absolute;width:.5rem;background:inherit;transform-origin:50% 0}`;
  document.head.append(css);
  const box = document.createElement('div'); box.id = 'film'; document.body.append(box);
  const els = {}, back = (x) => { const c = 1.9, y = x - 1; return x <= 0 ? 0 : x >= 1 ? 1 : 1 + (c + 1) * y * y * y + c * y * y; };
  window.pop = back; window.ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  /** A strip of paper slapped on the picture at `t0`. */
  window.strip = (key, text, x, y, size, rot, t, t0, t1 = 1e9) => {
    let e = els[key]; if (!e) { e = els[key] = document.createElement('div'); e.className = 'strip'; e.textContent = text; box.append(e); }
    const on = t >= t0 && t < t1, k = Math.min(1, (t - t0) / .13), out = window.ease((t - t1 + .16) / .16); e.style.visibility = on ? '' : 'hidden'; if (!on) return;
    e.style.fontSize = size + 'px'; e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.opacity = Math.min(1, k * 2.5) * (1 - out); e.style.transform = `translate(-50%,-50%) rotate(${rot + (1 - k) * 7}deg) scale(${1.55 - .55 * back(k)})`;
  };
  const tmp = () => PEPE.game.stage.cam.position.clone();
  /** Pixel of a 3D point, for the camera of the film. */
  window.px = (p) => { const C = window.__cam?.(PEPE.game), cam = PEPE.game.stage.cam.clone(); if (C?.p) { cam.position.set(...C.p); cam.up.set(0, 1, 0); cam.fov = C.fov; cam.lookAt(...C.t); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); } const q = tmp().set(...p).project(cam); return [(q.x + 1) * 960, (1 - q.y) * 540]; };
  window.label = (key, text, color, p, dx, dy, t, t0, t1 = 1e9) => {
    let e = els[key]; if (!e) { e = els[key] = document.createElement('div'); e.className = 'name'; e.textContent = text; e.style.background = color; box.append(e); }
    const on = t >= t0 && t < t1; e.style.visibility = on ? '' : 'hidden'; if (!on) return; const [x, y] = window.soft('px' + key, [...window.px(p), 0], .2);
    e.style.left = x + dx + 'px'; e.style.top = y + dy + 'px'; e.style.transform = `translate(-50%,-50%) rotate(${dx < 0 ? -3 : 3}deg) scale(${back((t - t0) / .22)})`;
  };
  /** The game's own death notice, its marker drawn at our time. */
  window.notice = (o) => {
    const c = document.querySelector('.card.front'); if (!c) return; c.style.visibility = o.show ? 'visible' : 'hidden'; if (!o.show) return;
    c.style.left = o.x + 'px'; c.style.top = o.y + 'px'; c.style.transform = `translate(-50%,-50%) rotate(${o.rot}deg) scale(${o.k})`; c.style.opacity = o.a ?? 1;
    const ink = c.querySelector('h1 .ink path'), ins = c.querySelector('h1 ins'), w = Math.max(0, Math.min(1, o.write));
    ink.style.strokeDashoffset = 1 - Math.max(0, Math.min(1, o.strike)); ink.style.visibility = o.strike > 0 ? 'visible' : 'hidden'; ins.style.clipPath = `inset(-30% ${100 - 108 * w}% -30% -5%)`; ins.style.visibility = w > 0 ? 'visible' : 'hidden';
  };
}
/** Only the bubble of this line stays on screen (several talk at once in the game). */
window.only = (text) => { for (const b of document.querySelectorAll('.bubble')) b.style.setProperty('visibility', text !== null && b.textContent.includes(text) ? 'visible' : 'hidden', 'important'); };
/** A camera set once, on the first picture of a shot, that does not follow anybody. */
window.fixed = (key, f) => ((window.__fx ??= {})[key] ??= f());
