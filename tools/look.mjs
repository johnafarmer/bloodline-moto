// Takes a picture of the game without a window.
//   node tools/look.mjs --spot bike --out out/bike.png [--soft]
//   node tools/look.mjs --at 0,2382,0,0,-0.16 --run 2 --hands KeyW --size 1672x941@1 --out out/a.png [--soft]
// `--place` is the number of a place, as in game/place.blood. `--ride 1300` lets a rider made of rules take the bike that far down the trail first. `--at` is x, y, z, yaw and pitch. `--run` lets that many seconds go by first, with the keys of `--hands` held (`KeyW:0-2,KeyA:1-1.5` holds them from and to a second).
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';
import { home, stand } from './browser.mjs';

const { values: v } = parseArgs({ options: { at: { type: 'string' }, spot: { type: 'string' }, run: { type: 'string', default: '0' }, hands: { type: 'string', default: '' }, ride: { type: 'string' }, size: { type: 'string', default: '1672x941' }, seed: { type: 'string', default: '7' }, place: { type: 'string', default: '0' }, out: { type: 'string', default: 'out/look.png' }, soft: { type: 'boolean' } } });
const [, width, height, dpr = '1'] = v.size.match(/^(\d+)x(\d+)(?:@([\d.]+))?$/);
const hands = v.hands.split(',').filter(Boolean).map((h) => { const [, code, from = '0', to = '1e9'] = h.match(/^(\w+)(?::([\d.]+)-([\d.]+))?$/); return [code, +from, +to]; });
const { page, said, close } = await stand({ width: +width, height: +height, dpr: +dpr, soft: v.soft, seed: +v.seed, place: +v.place, flags: v.ride ? 4 : 0 });
try {
  const made = await page.evaluate(async ([at, run, hands, far, spot]) => {
    for (let i = 0; far && game.call('read', 4) < far && i < 40000; i++) game.call('frame', 1 / 60, 0);
    if (spot && !game.spot(spot)) throw new Error(`There is no spot named ${spot}.`);
    if (at) game.call('look', ...at);
    for (let t = 0; t < run; t += 1 / 60) { for (const [code, from, to] of hands) game.key(code, t >= from && t < to); game.call('frame', 1 / 60, t + 1 / 30 >= run ? 1 : 0); }
    await new Promise((done) => requestAnimationFrame(() => { game.call('frame', 0, 1); requestAnimationFrame(done); }));
    return { made: window.made, problems: game.card?.problems ?? [], drawn: game.card?.state };
  }, [v.at?.split(',').map(Number), +v.run, hands, +(v.ride ?? 0), v.spot]);
  for (const p of made.problems) console.error(home(p));
  for (const s of said) console.error('page:', s);
  mkdirSync(dirname(v.out), { recursive: true });
  await page.screenshot({ path: v.out, timeout: 120000 });
  console.log(`${v.out}: made in ${made.made.toFixed(0)} ms`);
  if (made.problems.length) process.exitCode = 1;
} finally { await close(); }
