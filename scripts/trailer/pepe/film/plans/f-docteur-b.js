const s = require('../style.cjs');
module.exports = { name: 'docteur-b', o: { show: 'clinic', seed: 51, say: 'cbcbc' }, from: 30.5, len: 15.7, css: s.bare + s.mute, win: [[15.12, 15.55, 'knee']],
  cam: function (H, P, t) { const h = soft('h', P('pelvis')), d = soft('d', H('doctor')); return { p: [h[0] + .15, .75, h[2] + 2.3], t: [h[0] + .22, 1.02, h[2]], fov: 47, cut: 1 }; } };
