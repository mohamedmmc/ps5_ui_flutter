// photos.cjs <menus|amis|journal|libre|telephone> : the screens no take goes through
const { open, S, sleep } = require('./lib.cjs'), { start } = require('./scene.cjs');
const what = process.argv[2], port = { menus: 4871, amis: 4872, journal: 4873, libre: 4874, telephone: 4875 }[what], P = (n) => `${S}/photos/${n}.png`;
(async () => {
  const phone = what === 'telephone', T = await open(phone ? { port, w: 844, h: 390, dsf: 2, mobile: true, q: 'ultra', ss: 3 } : { port, q: 'ultra', ss: 2 });
  const shot = async (n) => { await T.idle(0.1, 60, true); await sleep(150); await T.shot(P(n)); console.log(n); };
  await T.idle(0.5);
  if (what === 'menus') {
    await T.idle(3, 5); await shot('title');
    await T.ev(() => document.querySelectorAll('.front .act')[0].click()); await T.idle(1.5, 60); await shot('menu');
    await start2(T);
  }
  if (what === 'amis') {
    await T.idle(2, 5); await T.ev(() => { document.querySelector('#name').value = 'Theo'; document.querySelectorAll('.front .act')[1].click(); });
    for (let i = 0; i < 60; i++) { await T.idle(0.1, 60); if (await T.ev(() => !!document.querySelector('.room .code'))) break; }
    await T.ev(() => document.querySelector('#robots')?.click()); for (let i = 0; i < 20; i++) await T.idle(0.1, 60);
    await shot('friends');
    await T.ev(() => document.querySelectorAll('.room [role=tab], .room .tabs button, .tab')[2]?.click()); for (let i = 0; i < 20; i++) await T.idle(0.1, 60); await shot('friends-duel');
  }
  if (what === 'journal') { await start(T, { show: 'yard', seed: 51 }); await T.idle(55, 1); for (let i = 0; i < 60; i++) { await T.idle(0.5, 10); if (await T.ev(() => PEPE.game.over && !!document.querySelector('.end .page'))) break; } await T.idle(3, 60); await shot('newspaper'); }
  if (what === 'libre') {
    await start(T, { show: 'free:party', seed: 7, who: 'none' }); await T.idle(2.5, 5); await shot('free');
    // the prank list of tests/pranks.ts, given to the room in the page
    const hands = async (steps) => { for (const s of steps) await s(); };
    await T.ev(() => { const r = PEPE.game.link.room; window.__say1 = (m) => PEPE.game.link.say(m); });
  }
  if (phone) { await T.idle(1.5, 10); await shot('phone-title'); await start(T, { show: 'bank', seed: 43, say: 'cbccb' }); await T.idle(22, 1); await shot('phone-walk'); for (const [t, n] of [[14, 'phone-a'], [8, 'phone-b'], [16, 'phone-c'], [12, 'phone-d']]) { await T.idle(t, 1); await shot(n); } }
  await T.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
async function start2(T) { await T.ev(() => document.querySelectorAll('.game')[0].click()); await T.load(() => PEPE.game.mode === 'room' && !PEPE.game.link?.hold && !!PEPE.game.snap); for (let i = 0; i < 30; i++) await T.idle(0.1, 40); await T.idle(0.1, 60, true); await T.shot(P('fridge')); console.log('fridge'); }
