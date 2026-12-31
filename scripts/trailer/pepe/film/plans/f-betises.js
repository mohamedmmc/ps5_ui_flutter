const { bare } = require('../style.cjs');
module.exports = { name: 'betises', o: { show: 'free:party', seed: 7, who: 'none' }, free: ['party', 'groom,shrimp,sing'], from: 3.5, len: 19.1, css: bare + '.quiet .bubble,.quiet .bubble *{visibility:hidden!important}', each: function (t) { only(t < 9 ? 'Did he just' : null); },
  win: [[5.0, 8.0, 'groom'], [18.28, 18.9, 'bride']],
  cam: function (H, P, t) { const h = soft('h', P('head')), b = soft('b', H('bride'));
    return t < 9 ? { p: [(h[0] + b[0]) / 2, 1.5, Math.max(h[2], b[2]) + 2.1], t: [(h[0] + b[0]) / 2, 1.42, (h[2] + b[2]) / 2], fov: 43, cut: 1 } : { p: [b[0] - .5, 1.45, b[2] + 1.5], t: [b[0], 1.4, b[2]], fov: 42, cut: 2 }; } };
