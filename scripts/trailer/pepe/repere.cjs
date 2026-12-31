// repere.cjs <port> <every> <max> <json> : plays an outing off camera, one photo every few seconds, on contact sheets
const { open, S } = require('./lib.cjs'), { start } = require('./scene.cjs'); const fs = require('fs'), { execFileSync } = require('child_process');
const [,, port, every, max, json] = process.argv, o = JSON.parse(json);
(async () => {
  const T = await open({ port: +port, seed: 1, w: 960, h: 540, q: 'medium' }); const D = `${S}/reperage/${o.show.replace(':', '-')}-${o.seed}-${o.who || 'human'}${o.tag || ''}`; fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
  await T.idle(0.5); await start(T, o);
  const marks = []; let n = 0;
  for (let t = 0; t < +max; t += +every) {
    await T.idle(+every, 1, true); await T.shot(`${D}/${String(n++).padStart(3, '0')}.jpg`, 'jpeg');
    const st = await T.ev(() => { const g = PEPE.game; return { s: `${g.room?.phase}/${g.room?.shot} ${g.room?.tasks.filter((t) => !t.done).map((t) => t.id).join()}`, e: g.room?.eyes, over: g.over, bub: [...document.querySelectorAll('.bubble')].map((b) => b.innerText).join(' / ').replace(/\s+/g, ' ').slice(0, 90) }; });
    marks.push(`${t + +every}s ${st.s} e${st.e} ${st.bub}`); if (st.over && marks.length > 3 && marks.at(-4).includes('*')) break; if (st.over) marks[marks.length - 1] += '*'; if (/^fridge/.test(st.s)) break;
  }
  fs.writeFileSync(D + '/marks.txt', marks.join('\n')); await T.close(); execFileSync('python3', [__dirname + '/planche.py', D]); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
