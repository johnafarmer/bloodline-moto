// How long a frame takes: Blood's part, and the card's part. No window opens, and the picture is always as sharp as asked.
// `--ride 2140` lets a rider made of rules take the bike that far first, and on from there. With `--pace` the game is told how long each picture really took and may
// give up points, as it does for a player, and `--place` is the number of a place; `share` says how much of the width and height was left at the end, `least` at the worst, and `plain` how much else had gone.
//   node tools/measure.mjs --size 1920x1200 [--spot pack | --at 0,2382,0,0,-0.16] --frames 600 [--hands KeyW] [--json]
import { cpus, hostname, platform } from 'node:os';
import { parseArgs } from 'node:util';
import { stand } from './browser.mjs';

const { values: v } = parseArgs({ options: { size: { type: 'string', default: '1920x1200' }, place: { type: 'string', default: '0' }, at: { type: 'string' }, spot: { type: 'string' }, frames: { type: 'string', default: '600' }, hands: { type: 'string', default: '' }, ride: { type: 'string', default: '0' }, pace: { type: 'boolean' }, json: { type: 'boolean' } } });
const [width, height] = v.size.split('x').map(Number), { page, said, close } = await stand({ width, height, place: +v.place, flags: +v.ride ? 4 : 0, pace: v.pace });
try {
  const r = await page.evaluate(async ([at, frames, hands, spot, far, pace]) => {
    for (let i = 0; far && game.call('read', 4) < far && i < 40000; i++) game.call('frame', 1 / 60, 0);
    if (spot && !game.spot(spot)) throw new Error(`There is no spot named ${spot}.`);
    const { gl, times, state } = game.card, blood = [], whole = [], gaps = [];
    if (at) game.call('look', ...at);
    for (const h of hands) game.key(h, true);
    for (let i = 0; i < 30; i++) game.call('frame', 1 / 60, 1);
    gl.finish(); times.on = true;
    // One frame after another as the browser asks for them: what the hand feels.
    let last = performance.now(), least = 1;
    for (let i = 0; i < frames; i++) {
      const now = await new Promise(requestAnimationFrame); gaps.push(now - last); last = now;
      state.drawn = state.corners = 0;
      const a = performance.now(); game.call('frame', pace ? gaps.at(-1) / 1000 : 1 / 60, 1); blood.push(performance.now() - a); least = Math.min(least, game.call('read', 21));
    }
    await new Promise((d) => setTimeout(d, 300)); game.call('frame', 1 / 60, 1);
    const card = {}; for (const [n, ms] of times.done) (card[n] ??= []).push(ms);
    // And one at a time, waited for, for a browser whose card tells no times.
    times.on = false; const px = new Uint8Array(4);
    for (let i = 0; i < 60; i++) { while (game.card.hands.card_behind()) await new Promise((next) => setTimeout(next)); const a = performance.now(); game.call('frame', 1 / 60, 1); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); whole.push(performance.now() - a); }
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return { share: game.call('read', 21), plain: game.call('read', 33), least, points: `${gl.canvas.width}x${gl.canvas.height}`, card, blood, whole, gaps: gaps.slice(1), drawn: state.drawn / 60, corners: state.corners / 60, made: window.made, name: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '' };
  }, [v.at?.split(',').map(Number), +v.frames, v.hands.split(',').filter(Boolean), v.spot, +v.ride, v.pace]);
  const at = (list, p) => +[...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * p))].toFixed(2), short = (list) => (list.length ? { half: at(list, 0.5), most: at(list, 0.95), worst: at(list, 0.99) } : null);
  const parts = Object.fromEntries(Object.entries(r.card).map(([n, list]) => [n, short(list)])), many = Math.min(...Object.values(r.card).map((l) => l.length)), sums = Number.isFinite(many) ? Array.from({ length: many }, (_, i) => Object.values(r.card).reduce((s, l) => s + l[i], 0)) : [];
  const out = { machine: `${hostname()} ${platform()} ${cpus()[0].model}`, renderer: r.name, size: v.size, points: r.points, share: +r.share.toFixed(2), least: +r.least.toFixed(2), plain: r.plain, made: Math.round(r.made), triangles: Math.round(r.corners / 3), draws: Math.round(r.drawn), blood: short(r.blood), card: short(sums), parts, waited: short(r.whole), between: short(r.gaps), late: r.gaps.filter((g) => g > 21.7).length };
  console.log(v.json ? JSON.stringify(out) : out);
  if (said.length) { console.error(said.join('\n')); process.exitCode = 1; }
} finally { await close(); }
