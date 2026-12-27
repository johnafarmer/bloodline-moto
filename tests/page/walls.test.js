// Steer off the trail at speed and look for the back of a bank or a wall.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scene, stand } from '../../tools/browser.mjs';
import { inside } from '../../tools/inside.mjs';

// Keep to the middle until the turn, with the same keys a rider uses.
function steer({ mark, right }) {
  game.give('settings', [66, 83, 2, 2, 0, 0, 0, 0]);
  const read = n => game.call('read', n), step = () => game.call('frame', 1 / 60, 0);
  game.key('Enter', true); step(); game.key('Enter', false);
  for (let i = 0; i < 400 && read(10) < 2; i++) step();
  let last = read(5);
  for (let i = 0; i < 22000 && read(4) < mark; i++) {
    const side = read(5), aim = side + (side - last) * (right ? 30 : 60 * 0.52);
    last = side;
    game.key('KeyA', aim > 0.65); game.key('KeyD', aim < -0.65);
    game.key('KeyW', read(6) < (right ? 21 : 18)); game.key('KeyS', read(6) > (right ? 23 : 19));
    game.key('KeyR', Math.abs(side) > 9 && i % 60 < 4);
    step();
  }
  if (Math.abs(read(4) - mark) > 0.5 || read(6) < 15) throw Error('Missed the approach');
  game.key('KeyR', false); game.key('KeyA', !right); game.key('KeyD', right);
  game.key('KeyS', false); game.key('KeyW', true);
}

for (const [place, name, mark] of [[0, 'Dolomites', 845], [1, 'Utah', 72]]) {
  test(`no view under the bank in ${name} after turning at ${mark} m`, async () => {
    const { page, close, said } = await stand({ place, seed: place === 0 ? 1 : 7, width: 384, height: 216, soft: !!process.env.SOFT });
    try {
      await page.evaluate(steer, { mark, right: false });
      const result = await page.evaluate(picture => {
        const read = n => game.call('read', n);
        let worst = 0, least = Infinity, rays = 0, impact = 0;
        for (let frame = 0; frame < 24; frame++) {
          for (let i = 0; i < (frame ? 4 : 24); i++) {
            game.call('frame', 1 / 60, 0);
            impact = Math.max(impact, read(54));
          }
          // A return to the trail holds the last picture under the splash.
          if (read(66) > 0) continue;
          const { m, w, h, at, ray } = picture();
          const [x, y, z] = m.slice(16, 19);
          least = Math.min(least, y - game.call('ground', x, z, 0));
          let holes = 0;
          for (let j = 1; j < h - 1; j += 10) for (let i = 1; i < w - 1; i += 10) {
            // At a silhouette take the nearer surface. Skip the hands and the tank.
            const end = Math.min(at(i, j), at(i+1, j), at(i-1, j), at(i, j+1), at(i, j-1));
            if (end < 0.25) continue;
            const [dx, dy, dz] = ray(i, j);
            rays++;
            for (let r = 0.15; r < Math.min(end - 0.10, 0.65); r += 0.10) {
              if (game.call('ground', x + r*dx, z + r*dz, 0) > y + r*dy + 0.15) { holes++; break; }
            }
          }
          worst = Math.max(worst, holes);
        }
        return { worst, least, rays, impact, falls: read(15) };
      }, await page.evaluateHandle(scene));
      assert.deepEqual(said, []);
      // The bike slides along the Dolomites bank and falls against the fin in Utah.
      assert.ok(result.impact > 5 && result.rays > 1000, JSON.stringify(result));
      assert.equal(result.falls, place === 0 ? 0 : 1, JSON.stringify(result));
      assert.ok(result.least > 0 && result.worst <= 2, JSON.stringify(result));
    } finally { await close(); }
  });
}

for (const mark of [2250, 3610]) {
  test(`no view into the mesa after steering right at ${mark} m`, async () => {
    const { page, close, said } = await stand({ place: 1, width: 384, height: 216, soft: !!process.env.SOFT });
    try {
      await page.evaluate(steer, { mark, right: true });
      const picture = await page.evaluateHandle(scene);
      const result = await page.evaluate(look => {
        let worst = 0, frames = 0, strips = 0;
        for (let i = 0; i < 160; i++) {
          game.call('frame', 1 / 60, 0);
          if (i % 4 || game.call('read', 66) > 0) continue;
          const sample = look();
          strips = sample.strips;
          worst = Math.max(worst, sample.open / sample.rays);
          frames++;
        }
        return { frames, worst, strips };
      }, await page.evaluateHandle(inside, picture));
      assert.deepEqual(said, []);
      // Allow isolated pixels at the edges of leaves.
      assert.ok(result.strips > 0 && result.frames >= 20 && result.worst < 0.003, JSON.stringify(result));
    } finally { await close(); }
  });
}
