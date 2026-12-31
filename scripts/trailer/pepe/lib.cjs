// Films the real game frame by frame: a virtual clock moves the page 1/60 s at a time, and the game's own sound engine
// plays into an OfflineAudioContext suspended at every frame, so picture and sound come out of the same single pass.
const { chromium } = require('/Users/macbook/Desktop/workiversary/node_modules/playwright');
const fs = require('fs'), path = require('path'), { spawn, execFileSync } = require('child_process');
const S = path.join(__dirname, '..');
const VCLOCK = fs.readFileSync('/Users/macbook/Desktop/a envoyer/ps5_ui_flutter/scripts/capture/vclock.js', 'utf8').replace('__EPOCH__', String(Date.UTC(2026, 11, 25, 18)));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function open({ port = 4820, w = 1920, h = 1080, dsf = 1, seed = 1, lang = 'en', q = 'ultra', mobile = false, query = '', ss = 0 } = {}) {
  const srv = spawn('node', ['server/index.ts', '--dev', '--still'], { cwd: path.join(S, 'jeu'), env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'pipe'] });
  srv.stderr.on('data', (d) => process.stderr.write('[srv] ' + d));
  for (let i = 0; i < 100; i++) { try { await fetch(`http://127.0.0.1:${port}/api/status`); break; } catch { await sleep(150); } }
  const b = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--force-color-profile=srgb', '--hide-scrollbars'] });
  const x = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf, hasTouch: mobile, isMobile: mobile });
  const p = await x.newPage();
  p.on('pageerror', (e) => console.log('ERR', e.message));
  p.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 300)); });
  await p.addInitScript(VCLOCK);
  await p.addInitScript(({ seed, lang }) => {
    let s = (seed * 2654435761) >>> 0;
    window.__reseed = (k) => { s = (k * 2654435761) >>> 0; };
    let z = 12345; window.__srnd = () => { z = (z + 0x6D2B79F5) | 0; let t = Math.imul(z ^ (z >>> 15), 1 | z); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    try { localStorage.setItem('pepe-langue', lang); localStorage.setItem('pepe-lang', lang); } catch {}
    // ---- sound: one offline context, stopped at every frame
    const Off = OfflineAudioContext, SR = 48000; let ctx = null, frame = 0, total = 0, done = null;
    window.AudioContext = function () { Object.defineProperty(ctx, 'state', { get: () => 'running' }); return ctx; };
    window.__film = {
      arm(sec) { total = Math.ceil(sec * 60); ctx = new Off(window.__four ? 4 : 2, Math.ceil((sec + 0.2) * SR), SR); if (window.__four) ctx.destination.channelInterpretation = 'discrete'; window.__take = true; frame = 0; },
      /** One frame: the sound runs up to it, then the game moves by 1/60 s and draws. */
      step(act) {
        return new Promise((ok) => {
          const go = () => { frame++; act(); ok(frame); };
          if (frame === 0) { ctx.suspend(0).then(go); done = ctx.startRendering(); }
          else { ctx.suspend(frame / 60).then(go); ctx.__resume(); }
        });
      },
      async sound() {
        ctx.__resume(); const b = await done, C = b.numberOfChannels, ch = Array.from({ length: C }, (_, k) => b.getChannelData(k)), n = Math.round(frame / 60 * SR), o = new Float32Array(n * C);
        for (let k = 0; k < C; k++) for (let i = 0; i < n; i++) o[C * i + k] = ch[k][i];
        window.__pcm = new Uint8Array(o.buffer); return window.__pcm.length;
      },
      part(a, n) { let s = ''; const u = window.__pcm.subarray(a, a + n); for (let q = 0; q < u.length; q += 32768) s += String.fromCharCode.apply(null, u.subarray(q, q + 32768)); return btoa(s); },
    };
    const R0 = Off.prototype.resume; Off.prototype.__resume = R0; Off.prototype.resume = () => Promise.resolve();
  }, { seed, lang });
  if (ss) await p.addInitScript((k) => { window.__ss = k; }, ss);
  await p.goto(`http://127.0.0.1:${port}/?test&q=${q}${query}`);
  const cdp = await x.newCDPSession(p);
  // Loading waits on timers: let virtual time run beside real time.
  for (let i = 0; i < 1200; i++) { if (await p.evaluate(() => { __vtick(16); return !!window.PEPE; })) break; await sleep(25); }
  if (!(await p.evaluate(() => !!window.PEPE))) throw new Error('the game never got ready');
  const T = {
    p, cdp, b, x, srv,
    ev: (f, a) => p.evaluate(f, a),
    /** Let n virtual frames pass off camera, giving real time to loads. */
    async idle(sec, real = 0, draw = false) { const N = Math.round(sec * 60); for (let i = 0; i < N; i += 30) { await p.evaluate(([n, d]) => { for (let k = 0; k < n; k++) { PEPE.step(1 / 60, 60, d && k > n - 3 ? 1 : 0); __vtick(1000 / 60); } }, [Math.min(30, N - i), draw && i + 30 >= N]); if (real) await sleep(real); } },
    /** While a set loads: frame by frame, so the take always starts on the same one. */
    async load(f, a) { for (let i = 0; i < 4000; i++) { if (await p.evaluate(f, a)) return; await p.evaluate(() => { PEPE.step(1 / 60, 60, 0); __vtick(1000 / 60); }); await sleep(3); } throw new Error('never loaded'); },
    /** Until `f` (in the page) is true, off camera. */
    async until(f, a, max = 90) { for (let i = 0; i < max * 10; i++) { if (await p.evaluate(f, a)) return true; await T.idle(0.1); } console.log('  (never)', f.toString().slice(0, 120)); return false; },
    async shot(file, type = 'png') { const { data } = await cdp.send('Page.captureScreenshot', { format: type, ...(type === 'jpeg' ? { quality: 93 } : {}) }); fs.writeFileSync(file, Buffer.from(data, 'base64')); },
    /** Films `sec` seconds into out.mp4 (picture), out.wav (sound). `each(i)` runs before every frame, in the page. */
    async film(out, sec, { each = null, stop = null, crf = 12 } = {}) {
      await p.evaluate((s) => { __film.arm(s); PEPE.game.snd.unlock(); }, sec);
      const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '60', '-i', '-', '-vf', 'scale=out_range=tv:out_color_matrix=bt709,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(crf), '-g', '60', out + '.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
      if (each) await p.evaluate(`window.__each = ${each.toString()}`); else await p.evaluate(() => { window.__each = null; });
      const N = Math.round(sec * 60), log = []; let t0 = Date.now(), i = 0;
      for (; i < N; i++) {
        const st = await p.evaluate(async (i) => { await __film.step(() => { window.__each?.(i); PEPE.step(1 / 60, 60, 1); __vtick(1000 / 60); }); const g = PEPE.game; return `${g.room?.show}/${g.room?.phase}/${g.room?.shot} ${g.room?.tasks.filter((t) => !t.done).map((t) => t.id).join()} e${g.room?.eyes} €${g.room?.money}`; }, i);
        if (log.at(-1)?.[1] !== st) log.push([+(i / 60).toFixed(2), st]);
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 95, optimizeForSpeed: true });
        const buf = Buffer.from(data, 'base64'); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
        if (stop && await p.evaluate(stop)) { i++; break; }
      }
      ff.stdin.end(); await new Promise((r) => ff.on('close', r));
      const n = await p.evaluate(() => __film.sound()), fd = fs.openSync(out + '.f32', 'w');
      for (let a = 0; a < n; a += 6e6) fs.writeSync(fd, Buffer.from(await p.evaluate(([a, n]) => __film.part(a, n), [a, 6e6]), 'base64'));
      fs.closeSync(fd);
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', out + '.f32', '-c:a', 'pcm_s24le', out + '.wav']); fs.unlinkSync(out + '.f32');
      fs.writeFileSync(out + '.txt', log.map((l) => l.join('  ')).join('\n'));
      console.log(path.basename(out), `${i} images, ${((Date.now() - t0) / i).toFixed(0)} ms each`);
    },
    async close() { await b.close(); srv.kill(); },
  };
  process.on('exit', () => { try { srv.kill(); } catch {} });
  return T;
}
module.exports = { open, sleep, S };
