// Virtual clock for frame-by-frame capture. Injected before any page script: time only moves when the capture
// script calls window.__vtick(ms). Timers, requestAnimationFrame, performance.now, Date, and every CSS/WAAPI
// animation follow it, so each screenshot is exactly 1/60 s after the previous one whatever the machine does.
(() => {
  const W = window;
  const EPOCH = __EPOCH__;
  const RDate = Date;
  const perf0 = performance.now();
  let t = 0;

  // ---- time
  performance.now = () => perf0 + t;
  class VDate extends RDate {
    constructor(...a) { if (a.length === 0) super(EPOCH + t); else super(...a); }
    static now() { return EPOCH + t; }
  }
  W.Date = VDate;

  // ---- timers
  let nextId = 1;
  const timers = new Map();
  const add = (fn, ms, args, every) => {
    const id = nextId++;
    const d = Math.max(0, Number(ms) || 0);
    timers.set(id, { at: t + (every ? Math.max(1, d) : d), fn, args, every: every ? Math.max(1, d) : 0, seq: id });
    return id;
  };
  W.setTimeout = (fn, ms, ...args) => add(fn, ms, args, false);
  W.setInterval = (fn, ms, ...args) => add(fn, ms, args, true);
  W.clearTimeout = W.clearInterval = (id) => { timers.delete(id); };

  // ---- frames
  let rafId = 1;
  let rafs = new Map();
  W.requestAnimationFrame = (cb) => { const id = rafId++; rafs.set(id, cb); return id; };
  W.cancelAnimationFrame = (id) => { rafs.delete(id); };

  // ---- animations (CSS transitions/animations and element.animate): paused, then seeked to the virtual time
  const born = new WeakMap();
  const seek = (prev) => {
    for (const a of document.getAnimations()) {
      let s = born.get(a);
      if (s === undefined) { s = prev; born.set(a, s); try { a.pause(); } catch {} }
      try { a.currentTime = (t - s) * (a.playbackRate || 1); } catch {}
    }
  };

  const run = (fn, args) => { try { typeof fn === 'function' ? fn(...(args || [])) : (0, eval)(String(fn)); } catch (e) { console.error(e); } };

  W.__vtick = (dt) => {
    const prev = t;
    const end = t + dt;
    for (let guard = 0; guard < 20000; guard++) {
      let best = null; let bid = 0;
      for (const [id, x] of timers) if (x.at <= end && (!best || x.at < best.at || (x.at === best.at && x.seq < best.seq))) { best = x; bid = id; }
      if (!best) break;
      t = Math.max(t, best.at);
      if (best.every) { best.at += best.every; best.seq = nextId++; } else timers.delete(bid);
      run(best.fn, best.args);
    }
    t = end;
    seek(prev);
    const cbs = rafs; rafs = new Map();
    const now = perf0 + t;
    for (const cb of cbs.values()) run(cb, [now]);
    return EPOCH + t;
  };
  W.__vnow = () => EPOCH + t;
})();
