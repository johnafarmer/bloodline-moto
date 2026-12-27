import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { BOOST, race, world } from '../tools/player.mjs';

const built = { skip: !existsSync(new URL('../web/bloodline.wasm', import.meta.url)) && 'needs pnpm build' };

test('Shift follows the hand through pause, restart and losing the window', built, () => {
  const w = world({ auto: false, place: 99, seed: 2147483647 });
  const tap = code => { w.key(code, true); w.frame(); w.key(code, false); };
  const ride = () => {
    for (let i = 0; i < 180 && w.read(10) !== 2; i++) w.frame();
    assert.equal(w.read(10), 2);
    assert.equal(w.read(65), 1);
  };
  w.key('ShiftRight', true);
  tap('Enter');
  ride();
  for (let i = 0; i < 40; i++) w.frame();
  const left = w.read(64);
  assert.ok(left < 0.9);
  tap('Escape');
  for (let i = 0; i < 40; i++) w.frame();
  assert.equal(w.read(64), left);
  assert.equal(w.read(65), 0);
  tap('Escape');
  w.frame();
  assert.equal(w.read(65), 1);
  tap('Enter');
  assert.equal(w.read(64), 1);
  assert.equal(w.read(65), 0);
  ride();
  w.away();
  w.frame();
  assert.equal(w.read(65), 0);
  w.key('ShiftLeft', true);
  w.frame();
  tap('Escape');
  w.key('ShiftLeft', false);
  tap('Escape');
  w.frame();
  assert.equal(w.read(65), 0);
});

test('the automatic rider needs the boost flag, and repeats his race exactly', built, () => {
  function run(more, shift) {
    const w = world({ place: 99, more });
    w.key('ShiftLeft', shift);
    let used = false;
    const r = race(w, { most: 60, each: (_, read) => {
      if (read(65)) used = true;
      if (!more) assert.equal(read(64), 1);
    } });
    assert.ok(r.finished);
    assert.equal(used, Boolean(more));
    return r;
  }
  assert.deepEqual(run(0, false), run(0, true));
  assert.deepEqual(run(BOOST, false), run(BOOST, false));
});
