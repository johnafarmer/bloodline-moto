// Thumbs on glass in the finished wasm, and on the page with touches a browser makes up. Needs `pnpm build` and a browser; SOFT=1 draws without a graphics card. No real phone is in it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { launch } from '../../tools/browser.mjs';
import { race, world } from '../../tools/player.mjs';
import { serve } from '../../tools/serve.mjs';

const THUMBS = 64, POCKET = 32, WIDE = [844, 390, 0, 47, 21, 47, 1], TALL = [390, 844, 47, 0, 34, 0, 1], LAPTOP = [1280, 800, 0, 0, 0, 0, 0];
const [LEAN, GAS, BRAKE, GLASS, WAITS] = [35, 36, 37, 43, 44], PHASE = 10, STEPS = 3, RIDING = 2;
const step = (w, n = 1) => { for (let i = 0; i < n; i++) w.frame(); };
const tap = (w, page, x, y, id = 90) => { w.touch([...page, id, x, y, 30]); step(w, 3); w.touch(page); step(w, 2); };
/** Both thumbs down at home, the right one so many points higher and the left one so far to the side. */
const thumbs = (page, up = 0, side = 0, id = 2) => { const [w, h] = page, y = h * (w > h ? 0.74 : 0.88); return [...page, id, w * 0.16 + side, y, 30, id + 1, w * 0.84, y - up, 30]; };
/** A phone in somebody's hands, riding with the gas open. The page says that it is one, and still nobody else's thumbs may hold it. */
function riding(page = WIDE) {
  const w = world({ seed: 5, auto: false, more: POCKET }); w.resize(page[0], page[1]); w.touch(page); assert.equal(w.read(GLASS), 1);
  tap(w, page, 200, 150); assert.equal(w.read(PHASE), 1, 'a tap begins the count');
  w.touch(thumbs(page)); step(w, 200); w.touch(thumbs(page, 60)); step(w, 90);
  assert.equal(w.read(PHASE), RIDING); assert.equal(w.read(GAS), 1); assert.ok(w.read(6) > 4);
  return w;
}

test('the same touches give the same race, either way up, and thumbs come home', () => {
  for (const page of [WIDE, TALL]) {
    const go = () => { const w = world({ seed: 5, more: THUMBS }); w.resize(page[0], page[1]); w.touch(page); return race(w); }, a = go();
    assert.ok(a.finished, `stopped ${a.end[4]} m along`); assert.deepEqual(a, go()); assert.ok(a.falls <= 1, `${a.falls} falls`);
  }
});

test('a lifted thumb, a turned phone and a call hold nothing open', () => {
  const w = riding();
  w.touch(thumbs(WIDE).slice(0, 11)); step(w, 8); assert.equal(w.read(GAS), 0, 'lifted');
  w.touch(thumbs(WIDE, 0, 0, 4)); step(w); w.touch(thumbs(WIDE, 60, 0, 4)); step(w, 20); assert.equal(w.read(GAS), 1);
  w.resize(390, 844); w.touch(thumbs(TALL, 60, 20, 4)); step(w, 20); assert.equal(w.read(GAS), 0, 'turned'); assert.equal(w.read(PHASE), RIDING);
  w.touch(thumbs(TALL, 130, 20, 4)); step(w, 20); assert.equal(w.read(GAS), 1);
  const at = w.read(4), steps = w.read(STEPS); w.away(); step(w, 600);
  assert.equal(w.read(WAITS), 1, 'a call'); assert.equal(w.read(4), at); assert.equal(w.read(STEPS), steps);
  w.touch(thumbs(TALL, 0, 0, 6)); step(w, 20); assert.equal(w.read(WAITS), 1); step(w, 10); assert.equal(w.read(WAITS), 0); step(w, 10);
  assert.equal(w.read(GAS), 0); assert.ok(w.read(STEPS) > steps);
});

test('with both thumbs off the race waits and goes on where it was, or leads back to the bike on its stand', () => {
  const w = riding(), going = () => [0, 1, 2, 6, 20].map(w.read);
  w.touch(WIDE); step(w, 110); assert.equal(w.read(WAITS), 0); step(w, 20); assert.equal(w.read(WAITS), 1);
  const was = going(); step(w, 300); assert.deepEqual(going(), was); assert.equal(w.heard[0], 0, 'and is silent');
  tap(w, WIDE, 700, 60); assert.equal(w.read(WAITS), 1, 'a tap beside the line does nothing');
  w.touch(thumbs(WIDE, 0, 0, 8)); step(w, 40); assert.equal(w.read(WAITS), 0); assert.equal(w.heard[0], 1);
  w.touch(WIDE); step(w, 130); assert.equal(w.read(WAITS), 1);
  // Somewhere down the picture stands the line that leads back. Only a tap on it does.
  let y = 40; for (; y < 390 && w.read(PHASE) === RIDING; y += 15) tap(w, WIDE, 200, y, 100 + y);
  assert.equal(w.read(PHASE), 0); assert.equal(w.read(WAITS), 0);
  tap(w, WIDE, 200, 150); assert.equal(w.read(PHASE), 1);
});

test('after a race a tap goes again, one on the line leads back, and thumbs still on the grips do neither', () => {
  const w = world({ seed: 5, more: THUMBS }); w.resize(844, 390); w.touch(WIDE);
  race(w); assert.equal(w.read(PHASE), 3); w.touch(WIDE); step(w, 5); assert.equal(w.read(PHASE), 3);
  tap(w, WIDE, 500, 300); assert.equal(w.read(PHASE), 1);
  race(w); assert.equal(w.read(PHASE), 3); step(w, 200); assert.equal(w.read(PHASE), 3);
  tap(w, WIDE, 200, 170); assert.equal(w.read(PHASE), 0, 'the line stands about 170 points down');
});

test('keys and a controller never see any of it, and a laptop loses it with the first key', () => {
  const w = world({ seed: 5, auto: false }); w.resize(1280, 800); w.touch(LAPTOP); assert.equal(w.read(GLASS), 0);
  const press = (k) => { w.key(k, true); step(w, 2); w.key(k, false); };
  press('Enter'); step(w, 200); assert.equal(w.read(PHASE), RIDING); step(w, 400); assert.equal(w.read(WAITS), 0); w.away(); step(w, 10); assert.equal(w.read(WAITS), 0, 'a race with keys never waits');
  w.touch(thumbs(LAPTOP)); step(w); assert.equal(w.read(GLASS), 1); w.touch(thumbs(LAPTOP, 60)); step(w, 20); assert.equal(w.read(GAS), 1);
  w.key('KeyA', true); step(w, 10); assert.equal(w.read(GLASS), 0); assert.equal(w.read(GAS), 0); assert.ok(w.read(LEAN) < 0);
  w.touch(thumbs(LAPTOP, 20)); step(w, 5); assert.equal(w.read(GLASS), 0, 'fingers that were there already are no first touch');
});

test('a best run is the same kind of run, whoever rode it', () => {
  const w = world({ seed: 7, more: THUMBS }); w.touch(WIDE); const r = race(w);
  assert.equal(world({ seed: 1, kept: w.kept[0] }).read(13), r.time);
});

test('in a tall picture with thumbs the bars stand higher and still leave the way ahead free', () => {
  const w = world({ seed: 7, more: THUMBS }); w.resize(1170, 2532); w.touch(TALL);
  let all = 0, hidden = 0, cut = 0;
  race(w, { each: (_, read) => { if (read(PHASE) !== RIDING || !read(7)) return; all++; hidden += read(24); cut += read(25) > 1; } });
  console.log(`${(100 * hidden / all).toFixed(2)}% of the way ahead hidden, ${(100 * cut / all).toFixed(1)}% of the time cut off`);
  assert.ok(hidden / all < 0.03); assert.ok(cut / all < 0.05);
});

/** The page itself, on a small phone that is made up. `refuse` is one that never gives the whole screen. */
async function phone(refuse) {
  const server = await serve(), browser = await launch({ soft: !!process.env.SOFT }), context = await browser.newContext({ viewport: { width: 280, height: 130 }, hasTouch: true, isMobile: true }), page = await context.newPage(), wrong = [];
  page.on('pageerror', (e) => wrong.push(e.message));
  // Listens at the door, because the page itself tells nobody anything.
  await page.addInitScript((refuse) => {
    const make = WebAssembly.instantiate;
    WebAssembly.instantiate = async (m, i) => { const e = (await make.call(WebAssembly, m, i)).exports; return { exports: { ...e, line_start: (...a) => { const it = e.line_start(...a); window.read = (n) => e.line_read(it, n); return it; } } }; };
    window.asked = []; const real = AudioContext; window.AudioContext = class extends real { constructor(...a) { super(...a); window.sounds = this; } };
    if (refuse === 'missing') delete Element.prototype.requestFullscreen;
    else Element.prototype.requestFullscreen = async () => { asked.push(navigator.userActivation?.isActive ?? true); if (refuse) throw new TypeError('no'); };
  }, refuse);
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => !document.querySelector('#bar'), null, { timeout: 240000 });
  const cdp = await context.newCDPSession(page), send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }), read = (n) => page.evaluate((n) => read(n), n);
  return { page, wrong, send, read, at: (x, y, id = 0) => ({ x, y, id, radiusX: 12, radiusY: 14 }), is: (n, x) => page.waitForFunction(([n, x]) => read(n) === x, [n, x], { timeout: 240000 }), close: async () => { await browser.close(); server.close(); } };
}

test('the page passes real touches on, asks for the whole screen and sound with the first, and the browser does nothing with them', { skip: (process.env.BROWSER ?? 'chrome') !== 'chrome' }, async () => {
  for (const refuse of [false, true, 'missing']) {
    const p = await phone(refuse), { page, send, at, is, read } = p;
    try {
      assert.equal(await read(GLASS), 1);
      await send('touchStart', at(100, 40)); await send('touchEnd'); await is(PHASE, 1);
      assert.deepEqual(await page.evaluate(() => asked), refuse === 'missing' ? [] : [true], 'with a touch that counts');
      await page.waitForFunction(() => window.sounds?.state === 'running', null, { timeout: 30000 });
      await send('touchStart', at(50, 96, 1)); await send('touchStart', at(50, 96, 1), at(230, 96, 2)); await is(PHASE, RIDING);
      await send('touchMove', at(50, 96, 1), at(230, 30, 2)); await is(GAS, 1);
      await send('touchMove', at(110, 96, 1), at(230, 30, 2)); await page.waitForFunction((n) => read(n) > 0.9, LEAN);
      assert.equal(await page.evaluate(() => { const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); document.querySelector('canvas').dispatchEvent(e); return e.defaultPrevented; }), true);
      // The finger that is named here is the one that lifts.
      await send('touchEnd', at(230, 30, 2)); await is(GAS, 0);
      await send('touchEnd'); await is(WAITS, 1);
      assert.deepEqual(await page.evaluate(() => [scrollX, scrollY, visualViewport.scale, String(getSelection()), document.querySelector('#sorry').hidden]), [0, 0, 1, '', true]); assert.deepEqual(p.wrong, []);
    } finally { await p.close(); }
  }
});
