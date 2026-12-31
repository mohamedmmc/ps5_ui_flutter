const s = require('../style.cjs'); module.exports = { name: 'crew', crew: true, o: { show: 'bank', seed: 43, who: 'none' }, from: 0.1, len: 5, css: s.bare + s.mute, win: [[0.8, 4.8, 'crew']],
  each: function (t) { const F = t - .8 + 8; strip('p', '4 PLAYERS.', 1330, 800, 130, -3, F, 10); strip('g', '1 GRANDPA.', 1400, 960, 130, 2, F, 11); },
  cam: function (H, P, t) { const h = soft('h', P('chest'), .1); return { p: [h[0] + 2.0, .95, h[2] + 1.5], t: [h[0] + .35, 1.02, h[2]], fov: 47, cut: 1 }; } };
