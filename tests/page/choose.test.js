// Choosing a trail. The plain slope is chosen like a second place where that is quicker, and the last test goes to the real one on the real page. Needs `pnpm build` and a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { home, launch, stand } from '../../tools/browser.mjs';
import { race, world } from '../../tools/player.mjs';
import { serve } from '../../tools/serve.mjs';

const soft = !!process.env.SOFT, PAIR = 256, AT_ONCE = 1024, SLOPE = 99, [PHASE, HERE, CHOSEN] = [10, 45, 46];
/** What `node tools/still.mjs` has made for every place that can be chosen. */
const picture = (place) => readFileSync(new URL(`../../web/places/${place}.webp`, import.meta.url));
const press = (w, key) => { w.key(key, true); w.frame(); w.key(key, false); w.frame(); };

test('where there is nothing to choose, arrows change nothing', () => {
  const w = world({ auto: false, place: SLOPE }); assert.equal(w.wants(), -1);
  press(w, 'ArrowRight'); for (let i = 0; i < 60; i++) w.frame();
  assert.equal(w.read(CHOSEN), SLOPE); press(w, 'Enter'); assert.equal(w.read(PHASE), 1);
});

test('from the Dolomites one can go to Utah and back, and each has its picture', () => {
  for (const [here, there] of [[0, 1], [1, 0]]) { const w = world({ auto: false, place: here }); assert.equal(w.wants(), there); press(w, there ? 'ArrowRight' : 'ArrowLeft'); press(w, 'Enter'); assert.deepEqual(w.gone, [there]); assert.equal(picture(there).toString('latin1', 8, 12), 'WEBP'); }
});

test('the bike stands on the ground of both places: it tilts nearly alike in them', () => {
  const [a, b] = [0, 1].map((place) => { const w = world({ auto: false, place }); w.frame(); return w.read(47) * 180 / Math.PI; });
  assert.ok(Math.abs(a - b) < 2, `${a.toFixed(1)} and ${b.toFixed(1)} degrees`);
});

test('keys choose, only the place where the game is starts at once, and the finish leads back', () => {
  const w = world({ auto: false, more: PAIR, place: SLOPE });
  assert.equal(w.wants(), 0); assert.equal(w.read(CHOSEN), SLOPE);
  press(w, 'ArrowLeft'); assert.equal(w.read(CHOSEN), 0); press(w, 'Enter'); assert.equal(w.read(PHASE), 0); assert.deepEqual(w.gone, [0]);
  press(w, 'KeyD'); press(w, 'Enter'); assert.equal(w.read(PHASE), 1); assert.deepEqual(w.gone, [0]);
  const b = world({ more: PAIR, place: SLOPE }); press(b, 'Escape'); assert.equal(b.read(44), 1); press(b, 'Escape'); press(b, 'ArrowLeft'); race(b); assert.equal(b.read(PHASE), 3);
  for (let i = 0; i < 30; i++) b.frame(); assert.equal(b.read(PHASE), 3, 'a key from the ride leads nowhere');
  press(b, 'Escape'); assert.equal(b.read(PHASE), 0); assert.equal(b.read(CHOSEN), SLOPE);
  press(b, 'Enter'); assert.equal(b.read(PHASE), 1);
});

test('a place that was chosen from another one is counted down at once', () => {
  const w = world({ auto: false, more: PAIR + AT_ONCE, place: SLOPE }); assert.equal(w.read(PHASE), 1); assert.equal(w.read(HERE), SLOPE);
});

test('both places, the line and the bike are drawn, with a picture of the other place and without', async () => {
  const it = await stand({ width: 480, height: 270, soft, place: SLOPE, flags: PAIR });
  try {
    const seen = await it.page.evaluate(async () => {
      const { gl, problems } = game.card, dot = (x, y) => { const p = new Uint8Array(4); gl.readPixels(480 * x | 0, 270 * y | 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); return [...p.slice(0, 3)]; };
      const look = (n) => { for (let i = 0; i < n; i++) game.call('frame', 1 / 60, 0); game.call('frame', 1 / 60, 1); return dot(0.10, 0.45); }, dark = look(60);
      const all = new Uint8Array(1024 * 1024 * 4); for (let i = 0; i < all.length; i += 4) { all[i + 1] = 200; all[i + 3] = 255; }
      game.give('still', all); const green = look(1);
      // Blood crosses the picture somewhere at every height: more red than anything else.
      let red = 0; for (let x = 0; x < 480; x++) { const [r, g, b] = dot(x / 480, 0.06); red += r > 30 && r > 3 * g && r > 3 * b; }
      return { problems, dark, green, red, wants: game.call('wants'), error: gl.getError() };
    });
    assert.deepEqual(seen.problems.map(home), []); assert.deepEqual(it.said.filter((s) => !/404/.test(s)), [], 'only the picture may be missing'); assert.equal(seen.error, 0); assert.equal(seen.wants, 0);
    assert.ok(seen.green[1] > seen.green[0] * 2 && seen.green[1] > seen.dark[1] + 30, JSON.stringify(seen)); assert.ok(seen.red >= 2 && seen.red < 20, `${seen.red} points of blood`);
  } finally { await it.close(); }
});

test('on the real page a thumb chooses the second place, goes there, and races', { skip: (process.env.BROWSER ?? 'chrome') !== 'chrome' ? 'only Chrome makes up touches' : false }, async () => {
  const server = await serve(), browser = await launch({ soft }), context = await browser.newContext({ viewport: { width: 280, height: 130 }, hasTouch: true, isMobile: true }), page = await context.newPage(), wrong = [];
  page.on('pageerror', (e) => wrong.push(e.message));
  try {
    await page.addInitScript(() => { const make = WebAssembly.instantiate; WebAssembly.instantiate = async (m, i) => { const e = (await make.call(WebAssembly, m, i)).exports; return { exports: { ...e, line_start: (...a) => { const it = e.line_start(...a); window.read = (n) => e.line_read(it, n); return it; } } }; }; });
    await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForFunction(() => !document.querySelector('#bar'), null, { timeout: 240000 });
    const cdp = await context.newCDPSession(page), send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }), is = (n, x) => page.waitForFunction(([n, x]) => read(n) === x, [n, x], { timeout: 240000 }), tap = async (x, y) => { await send('touchStart', { x, y, id: 0 }); await send('touchEnd'); };
    assert.equal(await page.evaluate(() => read(45)), 0);
    await tap(262, 60); await is(CHOSEN, 1); await page.waitForTimeout(1500); await tap(200, 60);
    await is(HERE, 1); await is(PHASE, 1);
    // Nothing of the countdown is over when the place can be seen.
    const steps = await page.waitForFunction(() => !document.querySelector('#bar') && [read(3)], null, { timeout: 240000 }).then((h) => h.jsonValue()); assert.ok(steps[0] < 100, `${steps[0]} steps went by unseen`);
    const left = { x: 50, y: 96, id: 1 }; await send('touchStart', left, { x: 230, y: 100, id: 2 }); await is(PHASE, 2); await send('touchMove', left, { x: 230, y: 34, id: 2 }); await is(36, 1); await send('touchEnd');
    assert.deepEqual(wrong, []);
  } finally { await browser.close(); server.close(); }
});
