// pub.cjs <port> <plan.js> : one outing for the trailer. The game plays exactly as in the page's takes (same seed, same start); only the
// frames inside the windows are photographed, with the plan's own camera and on-screen style. The sound comes out on four tracks
// (noises 1-2, voices 3-4, no music), with the list of everything said and heard.
const { open, S } = require('./lib.cjs'), { start } = require('./scene.cjs'), { prime } = require('./betises.cjs');
const fs = require('fs'), { spawn, execFileSync } = require('child_process');
const [,, port, file] = process.argv, P = require(require('path').resolve(file)), D = `${S}/film`;
(async () => {
  const t0 = Date.now(), T = await open({ port: +port, seed: 1, w: 1920, h: 1080, q: P.q || 'ultra', ss: P.ss ?? 2 });
  await T.ev((c) => { window.__four = true; window.__crew = c; }, !!P.crew); await T.idle(0.5);
  if (P.before) await P.before(T); else await start(T, P.o);
  if (P.free) await prime(T, ...P.free);
  await T.idle(P.from, 1);
  await T.ev(() => { const g = PEPE.game, E = window.__ev = [], n = (k) => (...a) => E.push([window.__i, k, ...a]); window.__i = 0;
    const s = g.snd, say = s.say.bind(s), fx = s.fx.bind(s), eye = s.eye.bind(s), fin = s.finale.bind(s);
    s.say = (w, id, m, at) => { n('say')(w, id); say(w, id, m, at); }; s.fx = (f, at, k) => { n('fx')(f, +k.toFixed?.(2)); fx(f, at, k); }; s.eye = (b, k) => { n('eye')(b, k); eye(b, k); }; s.finale = (h) => { n('fin')(h); fin(h); }; });
  await T.p.addScriptTag({ path: `${D}/papier.js` }); await T.ev(async () => { await window.__helpers(); });
  if (P.each) await T.ev(`window.__each = ${P.each.toString()}`);
  if (P.css) await T.p.addStyleTag({ content: P.css });
  if (P.cam) await T.ev(`window.__shots = ${P.cam.toString()}; window.__cam = (g) => window.__on ? window.__shots(H, PP, window.__i / 60, g) : null`);
  await T.ev((s) => { __film.arm(s); PEPE.game.snd.unlock(); }, P.len);
  const W = P.win || [], N = Math.round(P.len * 60); let ff = null, cur = null, shot = 0;
  for (let i = 0; i < N;) {
    const w = W.find((w) => i >= Math.round(w[0] * 60) && i < Math.round(w[1] * 60));
    if (w !== cur) { if (ff) { ff.stdin.end(); await new Promise((r) => ff.on('close', r)); ff = null; } cur = w;
      if (w) ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '60', '-i', '-', '-vf', 'scale=out_range=tv:out_color_matrix=bt709,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '11', '-g', '30', `${D}/prises/${w[2]}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] }); }
    const next = Math.min(N, ...W.map((w) => Math.round(w[0] * 60)).filter((a) => a > i)), n = w ? 1 : Math.min(12, next - i);
    await T.ev(async ([i, n, on]) => { window.__on = on; for (let k = 0; k < n; k++) await __film.step(() => { window.__i = i + k; window.__each?.((i + k) / 60); PEPE.step(1 / 60, 60, 1); __vtick(1000 / 60); }); }, [i, n, !!w]);
    if (w) { const { data } = await T.cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 96, optimizeForSpeed: true }), b = Buffer.from(data, 'base64'); if (!ff.stdin.write(b)) await new Promise((r) => ff.stdin.once('drain', r)); shot++; }
    i += n;
  }
  if (ff) { ff.stdin.end(); await new Promise((r) => ff.on('close', r)); }
  const n = await T.ev(() => __film.sound()), raw = `${D}/prises/${P.name}.f32`, fd = fs.openSync(raw, 'w');
  for (let a = 0; a < n; a += 6e6) fs.writeSync(fd, Buffer.from(await T.ev(([a, n]) => __film.part(a, n), [a, 6e6]), 'base64'));
  fs.closeSync(fd); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '48000', '-ac', '4', '-i', raw, '-c:a', 'pcm_f32le', `${D}/prises/${P.name}.wav`]); fs.unlinkSync(raw);
  const ev = await T.ev(() => window.__ev); fs.writeFileSync(`${D}/log/${P.name}.txt`, ev.map(([i, ...r]) => `${(i / 60).toFixed(2)}\t${r.join('\t')}`).join('\n'));
  console.log(P.name, `${shot} photos sur ${N} images, ${((Date.now() - t0) / 1000).toFixed(0)} s`); await T.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
