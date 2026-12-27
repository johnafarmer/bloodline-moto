// Whole races in the finished wasm, without drawing. Needs `pnpm build`.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { race, ride, world } from '../../tools/player.mjs';

const again = (w) => { w.key('Enter', true); w.frame(); w.key('Enter', false); };

test('a whole race is the same twice, to the last number, for everybody in it', () => {
  const a = ride({ seed: 7 }), b = ride({ seed: 7 });
  assert.ok(a.finished, `stopped ${a.end[4]} m along`);
  assert.deepEqual(a, b);
  for (const [who, r] of Object.entries(a.rivals)) assert.ok(r.time > 0, `${who} stopped ${r.along} m along`);
  assert.notDeepEqual(ride({ seed: 8 }).end, a.end);
  console.log(`${a.time.toFixed(1)} s, place ${a.place}, ${a.falls} falls`);
});

test('the card and the timer on the bars leave the way ahead free and stay in the picture', () => {
  for (const [width, height] of [[1672, 941], [900, 1586]]) {
    const w = world({ seed: 7 }), long = w.read(18), parts = Array.from({ length: 18 }, () => [0, 0]); w.resize(width, height);
    let all = 0, hidden = 0, cut = 0;
    race(w, { each: (i, read) => {
      if (read(10) !== 2 || !read(7)) return;
      const h = read(24), part = parts[Math.min(17, Math.floor(read(4) / long * 18))]; all++; hidden += h; part[0] += h; part[1]++; if (read(25) > 1) cut++;
    } });
    // A wave may lift them into the way for a moment. No stretch of the trail may be ridden half blind.
    assert.ok(parts.every(([h, n]) => n > 0 && h / n < 0.03), `in 18 stretches: ${parts.map(([h, n]) => (h / n).toFixed(3))}`);
    assert.ok(hidden / all < 0.005, `${(100 * hidden / all).toFixed(2)}% of the way ahead lies behind them`);
    assert.ok(cut / all < 0.02, `${(100 * cut / all).toFixed(1)}% of the time a corner of them is cut off`);
  }
});

test('the size of a frame changes nothing', () => {
  const at = (seconds, steps) => { const w = world({ seed: 5 }); while (w.read(3) < steps) w.frame(seconds); return [w.read(3), w.read(20)]; };
  const big = at(1 / 40, 3600);
  assert.deepEqual(at(1 / 120, big[0]), big);
});

test('other seeds and clumsier hands come home too', () => {
  // The page draws its seed from all of 0 to 2 ** 31 - 1.
  for (const how of [{ seed: 11, clumsy: true }, { seed: 2 ** 31 - 1, clumsy: true }, { seed: 21, keys: true }, { seed: 1_500_000_000, keys: true }]) {
    const r = ride(how);
    assert.ok(r.finished && Object.values(r.rivals).every((x) => x.time > 0), JSON.stringify(r));
  }
});

test('nothing moves before somebody starts, and nobody before the last number', () => {
  const w = world({ seed: 3, auto: false }), at = () => [0, 1, 2].map(w.read);
  const before = at();
  w.key('KeyW', true); for (let i = 0; i < 200; i++) w.frame();
  assert.deepEqual(at(), before); assert.equal(w.read(10), 0);
  // The bike waits somewhere else than where it starts.
  again(w); const line = at(); for (let i = 0; i < 140; i++) w.frame();
  assert.equal(w.read(10), 1); assert.ok(Math.hypot(...at().map((x, i) => x - line[i])) < 0.2, 'held at the start');
  for (let i = 0; i < 180; i++) w.frame();
  assert.equal(w.read(10), 2); assert.ok(w.read(4) > 10);
});

test('the best run rides along from the second go, and is there tomorrow', () => {
  const w = world({ seed: 7 }), first = race(w), size = w.memory();
  assert.equal(w.kept.length, 1); assert.equal(first.best, first.time);
  again(w); assert.equal(w.read(16), -1, 'no ghost while everybody waits');
  let near = 0; const second = race(w, { each: (i, read) => { if (read(16) >= 0) near++; } });
  assert.ok(near > 60 * 60); assert.ok(second.best <= first.best); assert.equal(w.kept.length, second.time < first.time ? 2 : 1);
  assert.equal(w.memory(), size, 'a race asks for no memory');
  const best = (kept) => world({ seed: 1, kept }).read(13);
  assert.equal(best(w.kept.at(-1)), second.best);
  const hurt = w.kept[0].slice(); hurt[hurt.length >> 1] ^= 1;
  assert.equal(best(hurt), 0); assert.equal(best(new Uint8Array([1, 2, 3])), 0);
  console.log(`${w.kept[0].length} bytes for ${first.time.toFixed(1)} s`);
});

test('a kept run that somebody made up is forgotten, and the race goes on without it', () => {
  // The same sum as in game/ghost.blood, so that only what the run says is wrong.
  const signed = (b) => { let h = 2166136261; for (const x of b.subarray(0, -4)) { h = Math.imul(h ^ x, 16777619) >>> 0; h = (h ^ h >>> 15) >>> 0; } new DataView(b.buffer).setUint32(b.length - 4, h, true); return b; };
  const w = world({ seed: 7 }); race(w); const kept = w.kept[0];
  assert.deepEqual(signed(kept.slice()), kept);
  const made = (change) => { const b = kept.slice(); change(new DataView(b.buffer)); return signed(b); }, first = 35;
  const cases = {
    'only a head, and a time without an end': (() => { const b = new Uint8Array(39); b.set(kept.subarray(0, 35)); const v = new DataView(b.buffer); v.setUint32(7, 0xffffffff, true); v.setUint32(31, 0, true); return signed(b); })(),
    'as high as a number goes, and then higher': made((v) => { v.setUint16(first + 2, 0xffff, true); v.setUint32(first + 6, 0x7fff, true); v.setUint16(first + 18 + 2, 1, true); }),
    'splits before the start': made((v) => { for (let i = 0; i < 5; i++) v.setUint32(11 + i * 4, 0x80000000, true); }),
    'a split after the finish': made((v) => v.setUint32(27, v.getUint32(7, true) + 1, true)),
    'a time that is not as long as its notes': made((v) => v.setUint32(7, v.getUint32(7, true) - 600, true)),
  };
  for (const [what, b] of Object.entries(cases)) {
    const it = world({ seed: 1, kept: b });
    assert.equal(it.read(13), 0, what);
    assert.deepEqual(it.kept.map((k) => k.length), [0], `${what}: the page keeps nothing in its place`);
    for (let i = 0; i < 600; i++) it.frame();
    assert.ok(it.read(4) > 50, what);
  }
  const it = world({ seed: 1, kept });
  assert.equal(it.read(13), w.read(13)); assert.equal(it.kept.length, 0);
});
