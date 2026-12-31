const { bank, mute } = require('../style.cjs');
module.exports = { name: 'banque', o: { show: 'bank', seed: 43, say: 'cbccb' }, from: 68.5, len: 28.2, css: bank + `.quiet .bubble,.quiet .bubble *,.party .eyes,.party .eyes *{visibility:hidden!important}`,
  each: function (t) { document.body.classList.toggle('quiet', t > 13.4 && t < 15.6); document.body.classList.toggle('party', t > 20.9); at(25.68, () => say('guard', 'guard.wow', 2.35, 'happy'), 'w'); },
  win: [[5.3, 9.3, 'sign'], [9.67, 13.67, 'cash'], [15.72, 18.72, 'poke'], [19.92, 20.92, 'eyes'], [20.92, 22.92, 'disco1'], [22.92, 24.42, 'disco2'], [25.6, 28.1, 'guard']],
  cam: function (H, P, t) {
    if (t < 9.5) return { zoom: 1.22, cut: 1 };
    if (t < 14) { const h = soft('h1', P('head')), f = soft('f1', H('pinson')); return { p: [h[0] - .55, h[1] + .12, h[2] + 1.25], t: [(h[0] + f[0]) / 2, 1.38, (h[2] + f[2]) / 2], fov: 36, cut: 2 }; }
    if (t < 19) { const h = soft('h2', P('pelvis')), k = soft('k2', H('kid')); return { p: [h[0] - .95, .8, h[2] + 1.6], t: [k[0] - .4, 1.2, k[2]], fov: 43, cut: 3 }; }
    if (t < 20.92) { const h = soft('h3', P('head')); return { p: [h[0] - .85, h[1] - .08, h[2] + 1.25], t: [h[0] + .1, h[1] + .06, h[2]], fov: 38 - 3 * (t - 19.92), cut: 4 }; }
    if (t < 22.92) { const h = soft('h4', P('pelvis')); return { p: [h[0] - .7 + .12 * (t - 21), .42, h[2] + 2.7], t: [h[0] + .05, 1.12, h[2]], fov: 46, cut: 5 }; }
    if (t < 25) { const h = soft('h5', P('chest')); return { p: [h[0] + 1.6, 1.15, h[2] + 2.6], t: [h[0] - .5, 1.05, h[2]], fov: 44, cut: 6 }; }
    const g = soft('g6', H('guard')); return { p: [g[0] + 1.0, 1.58, g[2] + 1.4], t: [g[0] + .06, 1.76, g[2]], fov: 41, cut: 7 };
  } };
