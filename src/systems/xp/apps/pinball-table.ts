// The « Flipper MMC » table itself: geometry, rules and physics, with no DOM and no sound, so it can also run
// headless. The window in pinball.ts draws it, feeds it the keys and plays the sounds it reports.

export type V = { x: number; y: number };
export type Seg = { a: V; b: V; kick?: number; tag?: string };
export type PinEvent = 'bump' | 'sling' | 'drop' | 'lane' | 'mmc' | 'lanes' | 'launch' | 'save' | 'drain' | 'over' | 'high' | 'nudge';

export const W = 400, H = 660, R = 8;
const G = 780; // gravity, table units per s²
const MAX = 1500; // speed cap, keeps every step under the ball radius (no tunnelling at 240 Hz)

const sub = (a: V, b: V): V => ({ x: a.x - b.x, y: a.y - b.y });
const dot = (a: V, b: V) => a.x * b.x + a.y * b.y;
const len = (a: V) => Math.hypot(a.x, a.y);
function closest(p: V, a: V, b: V): V {
  const ab = sub(b, a);
  const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / (dot(ab, ab) || 1)));
  return { x: a.x + ab.x * t, y: a.y + ab.y * t };
}

export function createTable(onEvent: (e: PinEvent, mult?: number) => void = () => {}, high0 = 0) {
  // ---------- geometry ----------
  const walls: Seg[] = [];
  const poly = (pts: number[][], extra: Partial<Seg> = {}) => {
    for (let i = 0; i < pts.length - 1; i++) walls.push({ a: { x: pts[i][0], y: pts[i][1] }, b: { x: pts[i + 1][0], y: pts[i + 1][1] }, ...extra });
  };
  // outer shell with a rounded top, the plunger lane on the right
  const arc: number[][] = [];
  for (let k = 1; k < 24; k++) { const a = Math.PI + (k / 24) * Math.PI; arc.push([200 + Math.cos(a) * 180, 190 + Math.sin(a) * 170]); }
  poly([[20, 560], [20, 190], ...arc, [380, 190], [380, 660]]);
  poly([[352, 660], [352, 200]]); // lane wall
  // inlane slopes: each one ends tangent to its flipper's pivot cap, so the ball rolls onto the flipper with no
  // pocket to rest in; the slingshots sit far enough above for the ball to pass beneath them
  poly([[20, 454.5], [128.8, 596.4]]);
  poly([[352, 444.8], [270.7, 597.2]]);
  walls.push({ a: { x: 84, y: 430 }, b: { x: 112, y: 532 }, kick: 520, tag: 'sling' });
  walls.push({ a: { x: 296, y: 430 }, b: { x: 282, y: 528 }, kick: 520, tag: 'sling' });
  poly([[84, 430], [84, 496], [112, 532]]);
  poly([[296, 430], [296, 496], [282, 528]]);
  // top lane posts, a guide on the left
  for (const x of [130, 175, 225, 270]) poly([[x, 72], [x, 104]], { tag: 'post' });
  poly([[60, 300], [60, 200]]);
  // the one-way gate at the top of the plunger lane
  const gate: Seg = { a: { x: 352, y: 200 }, b: { x: 380, y: 170 } };

  const bumpers = [
    { x: 145, y: 210, r: 24, slug: 'the-landlord', lit: 0 },
    { x: 255, y: 210, r: 24, slug: 'nightfarer-ledger', lit: 0 },
    { x: 200, y: 290, r: 24, slug: 'hang-on-kitty', lit: 0 },
  ];
  const targets = [
    { x: 84, y: 330, h: 26, down: false, l: 'M' },
    { x: 84, y: 362, h: 26, down: false, l: 'M' },
    { x: 84, y: 394, h: 26, down: false, l: 'C' },
  ];
  const lanes = [{ x: 152, on: false }, { x: 200, on: false }, { x: 248, on: false }];
  const flips = [
    { p: { x: 124, y: 600 }, len: 64, rest: 0.52, up: -0.48, a: 0.52, w: 0, dir: 1, held: false },
    { p: { x: 276, y: 600 }, len: 64, rest: Math.PI - 0.52, up: Math.PI + 0.48, a: Math.PI - 0.52, w: 0, dir: -1, held: false },
  ];

  // ---------- state ----------
  const S = {
    t: 0,
    ball: null as { p: V; v: V; inLane: boolean } | null,
    balls: 3, score: 0, mult: 1, saveUntil: 0, over: false, charge: 0, charging: false, high: high0,
    still: 0, // seconds the ball has barely moved outside the lane
  };
  const timers: { at: number; fn: () => void }[] = [];
  const later = (s: number, fn: () => void) => timers.push({ at: S.t + s, fn });
  const add = (n: number) => { S.score += n * S.mult; };
  const newBall = () => { S.ball = { p: { x: 366, y: 620 }, v: { x: 0, y: 0 }, inLane: true }; S.charge = 0; S.still = 0; };
  const reset = () => {
    S.balls = 3; S.score = 0; S.mult = 1; S.over = false;
    targets.forEach((t) => (t.down = false)); lanes.forEach((l) => (l.on = false));
    newBall();
  };
  reset();

  const launch = () => {
    if (S.over) { reset(); return; }
    const b = S.ball;
    if (!b?.inLane || b.p.y < 600) return;
    b.v.y = -(900 + S.charge * 900);
    S.saveUntil = S.t + 8;
    S.charge = 0; S.charging = false;
    onEvent('launch');
  };

  // ---------- physics ----------
  const collideSeg = (s: Seg, e: number) => {
    const b = S.ball!;
    const c = closest(b.p, s.a, s.b);
    const d = sub(b.p, c);
    const dist = len(d);
    if (dist >= R || dist === 0) return false;
    const n = { x: d.x / dist, y: d.y / dist };
    b.p.x = c.x + n.x * R; b.p.y = c.y + n.y * R;
    const vn = dot(b.v, n);
    if (vn < 0) { b.v.x -= (1 + e) * vn * n.x; b.v.y -= (1 + e) * vn * n.y; }
    if (s.kick && vn < -40) { b.v.x += n.x * s.kick; b.v.y += n.y * s.kick; add(10); onEvent('sling'); }
    return true;
  };

  const step = (dt: number) => {
    S.t += dt;
    for (let i = timers.length - 1; i >= 0; i--) if (timers[i].at <= S.t) { timers[i].fn(); timers.splice(i, 1); }
    for (const f of flips) {
      const target = f.held ? f.up : f.rest;
      const speed = 22;
      const prev = f.a;
      if (f.dir === 1) f.a = f.held ? Math.max(target, f.a - speed * dt) : Math.min(target, f.a + speed * 0.6 * dt);
      else f.a = f.held ? Math.min(target, f.a + speed * dt) : Math.max(target, f.a - speed * 0.6 * dt);
      f.w = (f.a - prev) / dt;
    }
    const b = S.ball;
    if (!b) return;
    if (b.inLane && S.charging) S.charge = Math.min(1, S.charge + dt * 1.2);
    b.v.y += G * dt;
    b.p.x += b.v.x * dt;
    b.p.y += b.v.y * dt;
    if (b.inLane && b.p.y > 620) { b.p.y = 620; b.v.x = 0; b.v.y = 0; }
    // once above the gate, the ball belongs to the playfield and the gate closes the lane behind it
    if (b.inLane && b.p.y < 150) b.inLane = false;
    for (const s of walls) collideSeg(s, s.kick ? 0.2 : 0.42);
    if (!b.inLane) collideSeg(gate, 0.3);
    for (const bp of bumpers) {
      const d = sub(b.p, bp);
      const dist = len(d);
      if (dist < bp.r + R && dist > 0) {
        const n = { x: d.x / dist, y: d.y / dist };
        b.p.x = bp.x + n.x * (bp.r + R); b.p.y = bp.y + n.y * (bp.r + R);
        const vn = dot(b.v, n);
        if (vn < 0) { b.v.x -= 2 * vn * n.x; b.v.y -= 2 * vn * n.y; }
        b.v.x += n.x * 380; b.v.y += n.y * 380;
        bp.lit = S.t + 0.16;
        add(100); onEvent('bump');
      }
    }
    for (const t of targets) {
      if (t.down) continue;
      if (collideSeg({ a: { x: t.x, y: t.y }, b: { x: t.x, y: t.y + t.h } }, 0.5)) {
        t.down = true; add(500); onEvent('drop');
        if (targets.every((x) => x.down)) {
          S.mult = Math.min(5, S.mult + 1); add(5000); onEvent('mmc', S.mult);
          later(1.2, () => targets.forEach((x) => (x.down = false)));
        }
      }
    }
    if (b.p.y < 100 && b.p.y > 66) for (const l of lanes) if (!l.on && Math.abs(b.p.x - l.x) < 12) {
      l.on = true; add(250); onEvent('lane');
      if (lanes.every((x) => x.on)) { S.mult = Math.min(5, S.mult + 1); add(2500); onEvent('lanes', S.mult); later(0.9, () => lanes.forEach((x) => (x.on = false))); }
    }
    // flippers: rotating capsules that pass on their surface speed
    for (const f of flips) {
      const tip = { x: f.p.x + Math.cos(f.a) * f.len, y: f.p.y + Math.sin(f.a) * f.len };
      const c = closest(b.p, f.p, tip);
      const d = sub(b.p, c);
      const dist = len(d);
      const rad = R + 6;
      if (dist < rad && dist > 0) {
        const n = { x: d.x / dist, y: d.y / dist };
        b.p.x = c.x + n.x * rad; b.p.y = c.y + n.y * rad;
        const r = sub(c, f.p);
        const vc = { x: -f.w * r.y, y: f.w * r.x };
        const vn = dot(sub(b.v, vc), n);
        if (vn < 0) { b.v.x -= 1.3 * vn * n.x; b.v.y -= 1.3 * vn * n.y; }
      }
    }
    const sp = len(b.v);
    if (sp > MAX) { b.v.x *= MAX / sp; b.v.y *= MAX / sp; }
    // a ball balanced on a post or wedged somewhere gets the little nudge a player would give the cabinet
    if (!b.inLane && sp < 25) { S.still += dt; if (S.still > 1.2) { b.v.x += (b.p.x < 200 ? 1 : -1) * 160; b.v.y -= 120; S.still = 0; onEvent('nudge'); } }
    else S.still = 0;
    if (b.p.y > H + 20) {
      if (S.t < S.saveUntil) { newBall(); onEvent('save'); return; }
      S.balls--;
      S.mult = 1;
      if (S.balls <= 0) {
        S.ball = null; S.over = true;
        if (S.score > S.high) { S.high = S.score; onEvent('high'); } else onEvent('over');
      } else { newBall(); onEvent('drain'); }
    }
  };

  return { S, walls, gate, bumpers, targets, lanes, flips, step, launch, reset };
}
