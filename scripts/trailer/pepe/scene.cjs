// The start of an outing, the same every time: seed, place, who holds the mouse, what he answers.
async function start(T, { show, seed = 1, who = 'human', say = '', tricks = [], money, coupon = 1 }) {
  const [kind, place] = show.split(':'), week = { bank: 1, clinic: 2, party: 3, heist: 4, yard: 5 }[kind];
  await T.ev((k) => __reseed(k), seed);
  await T.ev(() => document.querySelectorAll('.front .act')[0].click()); await T.idle(0.3); await T.ev((k) => __reseed(k), seed);
  await T.ev(([k, p]) => { document.querySelectorAll('.game')[k].click(); if (k === 1) document.querySelectorAll('.place')[p].click(); }, [kind === 'free' ? 1 : kind === 'duel' ? 2 : 0, { bank: 0, clinic: 1, party: 2, yard: 3 }[place] ?? 0]);
  await T.load(() => PEPE.game.mode === 'room' && !PEPE.game.link?.hold && !!PEPE.game.snap && PEPE.game.stage.place === PEPE.game.room?.place);
  if (kind === 'fridge') return;
  if (kind === 'bank') { await T.idle(2.6); await T.ev((c) => document.querySelectorAll('.coupon')[c].click(), coupon); await T.load(() => PEPE.game.room?.phase !== 'fridge' && !PEPE.game.link?.hold); }
  if (week > 1) { await T.ev(([w, m, tr]) => PEPE.game.link.room.skip(w, m, tr), [week, money ?? 1200 * (week - 1), tricks]); await T.idle(0.05); await T.load(() => { const g = PEPE.game; return !g.link?.hold && g.stage.place === g.room?.place && g.room?.phase !== 'fridge'; }); }
  await T.ev(([k, who, say]) => { __reseed(k); window.__say = say.split(''); if (who === 'none') return; if (who === 'auto') PEPE.auto = true; else { const m = PEPE.human(); m.lag = 0.4; if (who === 'clumsy') m.clumsy = 0.7; } }, [seed, who, say]);
}
module.exports = { start };
