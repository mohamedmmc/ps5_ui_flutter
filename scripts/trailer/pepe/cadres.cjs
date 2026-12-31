// cadres.cjs <port> <plan.js> : the same instant seen by several cameras. plan.marks = [[t, {name: '(H, P, g) => ({p,t,fov})'}], …]
const { open, S } = require('./lib.cjs'), { start } = require('./scene.cjs'), { prime } = require('./betises.cjs');
const [,, port, file] = process.argv, P = require(require('path').resolve(file)), D = `${S}/film/cadres`;
(async () => {
  require('fs').mkdirSync(D, { recursive: true });
  const T = await open({ port: +port, seed: 1, w: 1920, h: 1080, q: 'ultra', ss: 1 }); await T.ev((c) => { window.__crew = c; }, !!P.crew); await T.idle(0.5);
  if (P.before) await P.before(T); else await start(T, P.o); if (P.free) await prime(T, ...P.free); await T.idle(P.from, 1);
  await T.p.addScriptTag({ path: `${S}/film/papier.js` }); await T.ev(async () => { await window.__helpers(); window.__i = 0; window.__on = 1; });
  if (P.each) await T.ev(`window.__each = ${P.each.toString()}`);
  if (P.css) await T.p.addStyleTag({ content: P.css });
  let i = 0;
  for (const [t, cams] of P.marks) {
    const n = Math.round(t * 60) - i; for (let k = 0; k < n; k += 15) await T.ev((m) => { for (let j = 0; j < m; j++) { window.__each?.(window.__i++ / 60); PEPE.step(1 / 60, 60, 1); __vtick(1000 / 60); } }, Math.min(15, n - k)); i += n;
    const pos = await T.ev(() => { const v2 = (o) => [o.x, o.y, o.z], r = (a) => a.map((x) => +x.toFixed(2)).join(','), g = PEPE.game, c = g.stage.cam; return `cam ${r(c.position.toArray())} fov ${c.fov.toFixed(0)} | pepe tete ${r(PP('head'))} bassin ${r(PP('pelvis'))} | ` + (g.stage.rival ? 'rival ' + r(v2(g.stage.rival.p[__B.head])) + ' ' : '') + Object.keys(g.stage.cast).filter((k) => g.stage.cast[k].group.visible).map((k) => `${k} ${r(H(k))}`).join(' '); });
    console.log(P.name, t, pos);
    for (const [n, f] of Object.entries(cams)) { await T.ev((f) => { const fn = f ? eval(f) : null; window.__cam = fn ? (g) => fn(H, PP, window.__i / 60, g) : null; window.__again(); }, f); await T.shot(`${D}/${P.name}-${t}-${n}.jpg`, 'jpeg'); await T.ev(() => { window.__cam = null; }); }
  }
  await T.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
