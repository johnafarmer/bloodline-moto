// Another place: the plain test slope has nothing but a trail, and everything that makes, rides and draws a world must do without the rest. Needs `pnpm build`
// and Chrome; SOFT=1 draws without a graphics card.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { home, stand } from '../../tools/browser.mjs';
import { race, world } from '../../tools/player.mjs';

const soft = !!process.env.SOFT, SLOPE = 99;

test('the test slope is raced to its finish by every kind of rider, the same every time', () => {
  for (const how of [{ seed: 7 }, { seed: 2 ** 31 - 1, clumsy: true }, { seed: 0, keys: true }]) {
    const a = race(world({ ...how, place: SLOPE }));
    assert.ok(a.finished && a.time < 30 && Object.values(a.rivals).every((r) => r.time > 0), JSON.stringify(a));
    assert.deepEqual(race(world({ ...how, place: SLOPE })), a);
  }
});

test('ten changes of place ask for no more memory, and a place is the same whenever one comes to it', async () => {
  const it = await stand({ width: 64, height: 64, soft, place: SLOPE, flags: 1 });
  try {
    const all = await it.page.evaluate(async (SLOPE) => {
      const { open, BLIND } = await import('./open.js'), { bytes } = await import('./files.js'), out = [];
      const g = await open(await WebAssembly.compile(await bytes()), 'line', { canvas: document.createElement('canvas'), page: {}, seed: 7, flags: BLIND | 4, place: SLOPE });
      const ride = () => { for (let i = 0; i < 900; i++) g.call('frame', 1 / 60, 0); return [g.call('read', 18), g.call('read', 4), g.call('read', 20), g.memory]; };
      await g.make(); out.push(ride());
      for (let i = 1; i <= 10; i++) { await g.go(i % 2 ? 0 : SLOPE); out.push(ride()); }
      return out;
    }, SLOPE);
    assert.ok(all[0][0] < 400 && all[1][0] > 4000 && all[0][1] > 100 && all[1][1] > 100, JSON.stringify(all));
    for (let i = 2; i < all.length; i++) assert.deepEqual(all[i], all[i % 2]);
  } finally { await it.close(); }
});

test('a best run is kept for the place it was ridden in', () => {
  const a = world({ seed: 7, place: SLOPE }), time = race(a).time, kept = a.kept[0];
  assert.ok(kept.length > 0);
  assert.equal(world({ seed: 1, place: SLOPE, kept }).read(13), time);
  assert.equal(world({ seed: 1, kept }).read(13), 0);
});

test('a page goes from one place to another and back, draws both, and frees what the other had', async () => {
  const it = await stand({ width: 320, height: 200, soft, place: SLOPE });
  try {
    const seen = await it.page.evaluate(async (SLOPE) => {
      const { gl, state, problems } = game.card, things = { Buffer: 0, Texture: 0, Program: 0, VertexArray: 0, Framebuffer: 0 }, all = [];
      // Counted from the first change on, when everything there was is freed.
      for (const k of Object.keys(things)) for (const [does, by] of [['create', 1], ['delete', -1]]) { const was = gl[does + k]; gl[does + k] = function (...a) { things[k] += by; return was.apply(this, a); }; }
      const look = () => { state.drawn = 0; game.call('frame', 1 / 60, 1); const dot = new Uint8Array(4); gl.readPixels(160, 180, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); return { drawn: state.drawn, light: dot[0] + dot[1] + dot[2], error: gl.getError() }; };
      const first = look(), told = [];
      for (const to of [SLOPE, 0, SLOPE]) { told.length = 0; await game.go(to, (done) => told.push(done)); all.push({ ...look(), things: { ...things }, long: game.call('read', 18), told: [told[0], told.at(-1), told.length] }); }
      return { first, all, problems };
    }, SLOPE);
    assert.deepEqual(seen.problems.map(home), []); assert.deepEqual(it.said, []);
    const [slope, dolomites, again] = seen.all;
    for (const v of [seen.first, ...seen.all]) assert.ok(v.drawn > 0 && v.light > 0 && v.error === 0, JSON.stringify(v));
    assert.ok(dolomites.long > 4000 && again.long < 400);
    assert.deepEqual(again.things, slope.things);
    assert.ok(dolomites.things.Program > slope.things.Program && dolomites.things.Texture > slope.things.Texture, 'only what a place has is made');
    // The bar goes from nothing to everything.
    for (const { told: [from, to, many] } of seen.all) assert.ok(from < 0.1 && to === 1 && many > 20, `${from} to ${to} in ${many}`);
  } finally { await it.close(); }
});
