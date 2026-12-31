const { bank } = require('../style.cjs');
module.exports = { name: 'banque2', o: { show: 'bank', seed: 43, say: 'cbccb' }, from: 68.5, len: 21, css: bank + `.party .eyes,.party .eyes *{visibility:hidden!important}`,
  each: function (t) { document.body.classList.toggle('party', t > 9.5 && t < 14.5); only(t < 9.5 ? 'My doctor' : t < 14.5 ? 'Eight hundred' : t < 19 ? 'dead' : null); },
  win: [[5.3, 9.3, 'sign'], [9.67, 13.67, 'cash'], [15.72, 18.72, 'poke'], [19.92, 20.92, 'eyes']],
  cam: function (H, P, t) {
    if (t < 9.5) return { zoom: 1.22, cut: 1 };
    if (t < 14) return fixed('c', () => { const h = P('head'), f = H('pinson'); return { p: [h[0] - .55, h[1] + .12, h[2] + 1.25], t: [(h[0] + f[0]) / 2, 1.47, (h[2] + f[2]) / 2], fov: 38, cut: 2 }; });
    if (t < 19) return fixed('d', () => { const h = P('pelvis'); return { p: [h[0] - .95, 1.15, h[2] + 1.6], t: [h[0] + 1.62, 1.17, h[2] - 1.4], fov: 37, cut: 3 }; });
    const h = soft('h3', P('head')); return { p: [h[0] - .85, h[1] - .08, h[2] + 1.25], t: [h[0] + .1, h[1] + .06, h[2]], fov: 38 - 3 * (t - 19.92), cut: 4 };
  } };
