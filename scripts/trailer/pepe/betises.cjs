// betises.cjs <port> <place> <pranks,…> <every s> <max s> [seed] : the pranks of the free mode, one after another, seen from the page
const { open, S } = require('./lib.cjs'), { start } = require('./scene.cjs'), fs = require('fs'), { execFileSync } = require('child_process');
const [,, port, place, list = '', every, max, seed = '7'] = process.argv, dir = `${S}/reperage/libre-${place}-${list.replace(/,/g, '_')}`;
if (require.main === module) (async () => { fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const T = await open({ port: +port, seed: 1, w: 960, h: 540, q: 'medium' }); await T.idle(0.5); await start(T, { show: `free:${place}`, seed: +seed, who: 'none' });
  await prime(T, place, list); const marks = [];
  for (let t = 0, i = 0; t < +max; t += +every, i++) { await T.idle(+every, 1, true); const f = `${String(i).padStart(3, '0')}.jpg`; await T.shot(`${dir}/${f}`, 'jpeg');
    const m = await T.ev(() => { const g = PEPE.game; return `${window.__now} e${g.room.eyes} ${g.room.list.filter((x) => x.done).map((x) => x.id).join()} | ${[...document.querySelectorAll('.bubble,.say')].map((b) => b.textContent.replace(/\s+/g, ' ')).join(' / ')}`; }); marks.push(`${f}\t${(t + +every).toFixed(1)}s ${m}`); if (await T.ev(() => window.__now === 'fin')) break; }
  fs.writeFileSync(`${dir}/marks.txt`, marks.join('\n')); execFileSync('python3', [__dirname + '/planche.py', dir]); console.log(marks.map((m) => m.split('\t')[1]).join('\n')); await T.close(); process.exit(0); })().catch((e) => { console.error(e); process.exit(1); });
async function prime(T, place, list) { await T.ev(async ([place, list]) => { const { prank } = await import('/src/dev/pranks.ts'); const L = list.split(','); let i = -1, go = null; window.__now = '-'; window.__go = () => { const woe = PEPE.game.room?.tasks.some((t) => !t.done); PEPE.auto = !!woe; if (woe) return; if (!go || go()) { i++; if (i >= L.length) { window.__go = null; window.__now = 'fin'; return; } window.__now = L[i]; go = prank(PEPE.game, place, L[i]); } }; }, [place, list]); }
module.exports = { prime };
