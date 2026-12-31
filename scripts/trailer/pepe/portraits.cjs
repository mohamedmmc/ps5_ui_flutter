// portraits.cjs <port> <json> <t,t,…> <name> : a real outing stopped at given instants, with the screen's writing and without
const { open, S, sleep } = require('./lib.cjs'), { start } = require('./scene.cjs'); const [,, port, json, times, name] = process.argv;
(async () => { const T = await open({ port: +port, seed: 1, q: 'ultra', ss: 2 }); await T.idle(0.5); await start(T, JSON.parse(json)); let t = 0;
  for (const u of times.split(',').map(Number)) { await T.idle(u - t, 1, true); t = u; await sleep(120); await T.shot(`${S}/photos/${name}-${u}.png`); await T.ev(() => { const s = document.createElement('style'); s.id = 'nu'; s.textContent = '#ui *{visibility:hidden!important}'; document.head.append(s); }); await sleep(60); await T.shot(`${S}/photos/${name}-${u}-nu.png`); await T.ev(() => document.querySelector('#nu').remove()); console.log(name, u); }
  await T.close(); process.exit(0); })().catch((e) => { console.error(e); process.exit(1); });
