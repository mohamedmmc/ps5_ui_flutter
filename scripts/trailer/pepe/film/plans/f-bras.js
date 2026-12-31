module.exports = { name: 'bras', o: { show: 'yard', seed: 51 }, from: 0.6, len: 23.6, css: require('../style.cjs').bare + '.bubble,.bubble *{visibility:hidden!important}', win: [[22.3, 23.3, 'arm']],
  each: function (t) { const R = PEPE.game.link.room.scene; if (t > 22.0) { PEPE.mouse = null; const k = ease((t - 22.45) / .28); R.up.left = k; } },
  cam: function (H, P, t) { const h = soft('h', P('chest')); return { p: [h[0] - .75, 1.5, h[2] + 1.75], t: [h[0] + .12, 1.12, h[2] - .1], fov: 46, cut: 1 }; } };
