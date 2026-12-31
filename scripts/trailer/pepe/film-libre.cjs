// film-libre.cjs <port> <place> <pranks,…> <from s> <length s> <name> [seed]
const { open, S } = require('./lib.cjs'), { start } = require('./scene.cjs'), { prime } = require('./betises.cjs');
const [,, port, place, list, from, len, name, seed = '7'] = process.argv;
(async () => { const T = await open({ port: +port, seed: 1, w: 1920, h: 1080, q: 'ultra', ss: 2 }); await T.idle(0.5); await start(T, { show: `free:${place}`, seed: +seed, who: 'none' }); await prime(T, place, list); await T.idle(+from, 1);
  await T.film(`${S}/clips/${name}`, +len, { crf: 14 }); await T.close(); process.exit(0); })().catch((e) => { console.error(e); process.exit(1); });
