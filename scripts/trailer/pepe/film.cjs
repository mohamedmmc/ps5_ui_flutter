// film.cjs <port> <from s> <length s> <name> <json> : the same outing as repere.cjs with the same seed, filmed for real between two instants
const { open, S } = require('./lib.cjs'), { start } = require('./scene.cjs');
const [,, port, from, len, name, json] = process.argv, o = JSON.parse(json);
(async () => { const T = await open({ port: +port, seed: 1, w: 1920, h: 1080, q: 'ultra', ss: 2, lang: o.lang || 'en' }); await T.idle(0.5); await start(T, o); await T.idle(+from, 1); if (o.bare) await T.p.addStyleTag({ content: '#ui{visibility:hidden}' });
  await T.film(`${S}/clips/${name}`, +len, { crf: 14 }); await T.close(); process.exit(0); })().catch((e) => { console.error(e); process.exit(1); });
