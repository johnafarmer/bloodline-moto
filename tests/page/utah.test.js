// The same finished game and hands as every other race. The place is chosen by its number when the world opens.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { race, world } from '../../tools/player.mjs';

test('Utah runs the same twice, and all three riders get through the fins and home', () => {
  const run = (hands) => {
    const w = world({ place: 1, ...hands }), size = w.memory();
    assert.ok(w.read(18) >= 3500 && w.read(18) <= 4200);
    let crossed = false, close = false, outside = false, inside = false;
    const r = race(w, { each: (_, read) => {
      if (read(31) > 0) {
        crossed = true;
        if (read(4) > 2808 && read(4) < 2848) close = true;
      }
      if (read(120) >= 3357 && read(120) <= 3359 && read(121) > 4) outside = true;
      if (read(4) >= 3357 && read(4) <= 3359 && read(5) < 1) inside = true;
    } });
    assert.ok(crossed && r.sheep === 0, 'the band crosses without anybody touching it');
    if (hands.seed === 7) assert.ok(close && outside && inside, 'the band bounds ahead and both ways around the fin are ridden');
    assert.ok(r.finished && r.falls <= 1, JSON.stringify(r));
    for (const [who, other] of Object.entries(r.rivals)) assert.ok(other.time > 0, `${who} stopped at ${other.along} m`);
    assert.equal(w.memory(), size);
    return r;
  };
  const clean = run({ seed: 7 });
  assert.ok(clean.time >= 190 && clean.time <= 230);
  assert.deepEqual(run({ seed: 7 }), clean);
  run({ clumsy: true, seed: 0 });
  run({ keys: true, seed: 2 ** 31 - 1 });
});
