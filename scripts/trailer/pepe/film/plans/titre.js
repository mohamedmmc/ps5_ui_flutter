// 0-8 s: the notice, the marker, then Grandpa on his four strings, one name each. 49-55 s: the title again, and the strings are let go.
const bare = require('../style.cjs').bare;
const css = bare + `#ui{visibility:hidden!important}.card.front *{animation:none!important}.card.front{max-height:none!important;width:31rem!important}.card.front :is(.acts,.pitch,.note,.load){display:none!important}.card.front .news{visibility:inherit;padding-bottom:.6rem}.card.front .news *{visibility:inherit}.fin0 .card.front .last{display:none!important}#ui,#ui>*{opacity:1!important}#film,#film *{visibility:inherit}#film{visibility:visible!important}`;
const each = function (t) {
  const g = PEPE.game; g.demo = null; const F = window.__F0 + t, R = g.link?.room.scene; if (R && !window.__wet) { window.__wet = 1; const q = R.props.find((b) => { const p = b.translation(); return p.x < -1.9 && p.x > -4 && p.z > .3 && p.y < .6; }); if (q) q.setTranslation({ x: -6, y: q.translation().y, z: -3 }, true); } const c = PP('chest'), end = F > 40; document.body.classList.toggle('fin0', !end);
  // ---- he is held by four people: the hands go up and down on the beat
  const b = (F - (end ? 49 : 4)) * 2, on = F >= 4, n = Math.floor(b), wob = Math.sin(F * 5) * .02; let r = [-.34, -.28, .3], l = [.34, -.28, .3];
  if (on && F < 5) { r = [-.5, .5, .25]; l = [.5, .5, .25]; if (b >= 1) { r[1] = .1; l[1] = .1; } }
  else if (on && F < 8) { const k = (a) => F >= a ? (F < a + .3 ? .62 : .3) : -.12; r = [-.55, k(5) + wob, .25]; l = [.55, k(5.5) - wob, .25]; }
  else if (end) { const s = n % 2 ? 1 : -1; r = [-.5, .22 + .33 * s, .25]; l = [.5, .22 - .33 * s, .25]; if (F >= 51) { r = [-.55, .56 + wob, .2]; l = [.55, .56 - wob, .2]; } }
  if (R && !window.__cut) { R.aim(0, 1, { x: c[0] + r[0], y: c[1] + r[1], z: c[2] + r[2] }); R.aim(1, 1, { x: c[0] + l[0], y: c[1] + l[1], z: c[2] + l[2] }); R.aim(3, 0, { x: PEPE.cx ?? c[0], y: 1.5 + (F >= 6.5 && F < 6.9 && !end ? .7 : on ? .12 * Math.sin(b * Math.PI) : 0), z: c[2] + 3 }); }
  if (end && F >= 53.22 && !window.__cut) { window.__cut = true; R.teams[0].pepe.drop(); }
  // ---- the notice
  const dead = F < 4, cv = document.querySelector('canvas'); cv.style.filter = dead ? 'grayscale(1) brightness(.34) blur(5px)' : '';
  if (!end) { const go = Math.max(0, (F - 4) / .3), z = 1.62 + .03 * F; notice({ show: go < 1, x: 960 - 900 * go * go - 200 * go, y: 545 - 1250 * go, rot: -1.4 - 55 * go, k: z * (1 + .3 * go), strike: (F - 2.5) / .34, write: (F - 3) / .52 }); }
  else { const k = Math.min(1, (F - 49) / .16); notice({ show: true, x: 520, y: 385, rot: -2 + (1 - k) * 10, k: 1.05 * (1.7 - .7 * pop(k)), a: Math.min(1, k * 2.5), strike: 1, write: 1 }); }
  // ---- one name per limb
  const K = getComputedStyle(document.documentElement), col = (x) => K.getPropertyValue(x).trim();
  if (!end && window.__on) { const h = PP('head'), p = PP('pelvis'); label('r', 'Cousin Dennis', col('--right'), PP('handR'), -190, 0, F, 5); label('l', 'Aunt Ginny', col('--left'), PP('handL'), 175, 0, F, 5.5); label('g', 'Uncle Gerald', col('--legs'), [p[0], .8, p[2]], 285, 0, F, 6); label('h', 'You', col('--head'), h, 0, -205, F, 6.5); }
  if (end) { strip('a', 'FREE.', 243, 776, 60, -2.5, F, 50); strip('b', 'IN YOUR BROWSER.', 676, 782, 60, 1, F, 50.5); strip('c', 'BRING THREE FRIENDS.', 1393, 776, 60, -1, F, 51); strip('d', 'pepe.mohamedmelekchtourou.com', 960, 874, 56, .4, F, 51.5); }
};
const cam = `(H,P,t)=>{const F=window.__F0+t,h=PP('pelvis'),e=F>40;window.__hx??=h[0];window.__hz??=h[2];const x=window.__hx,z=window.__hz;return e?{p:[x-1.02,1.25,z+4.2],t:[x-1.02,.5,z],fov:42,cut:'e'}:{p:[x+.06,1.2,z+2.75-.03*Math.max(0,F-4)],t:[x+.03,1.22,z],fov:39,cut:F>=4?'b':'a'}}`;
const mk = (name, f0, from) => ({ name, before: async (T) => { await T.ev((f) => { window.__F0 = f; }, f0); }, from, css, each, q: 'ultra' });
module.exports = { mk, cam };
