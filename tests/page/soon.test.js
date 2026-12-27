// The other trail is made while it is chosen, beside the one that is shown, so that Enter only has to swap them. On the real page, with real keys. Needs `pnpm build` and a browser.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { hint, launch } from '../../tools/browser.mjs';
import { serve } from '../../tools/serve.mjs';

const soft = !!process.env.SOFT, LONG = { timeout: 240000 }, [PHASE, HERE] = [10, 45];
let server, browser;
before(async () => { server = await serve(); browser = await launch({ soft }); });
after(async () => { await browser?.close(); server?.close(); });

/** The page, with every world it begins in `worlds`: how far along it is, and `read` for its numbers. */
async function visit(run) {
  const page = await browser.newPage({ viewport: { width: 320, height: 180 } }), wrong = [];
  page.on('pageerror', (e) => wrong.push(e.message)); page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !hint(m.text())) wrong.push(m.text()); });
  await page.addInitScript(() => {
    // A card that is late never makes a second place. Here pictures come in step and the card is always done, however busy the machine is.
    const real = requestAnimationFrame; let at = performance.now(); window.requestAnimationFrame = (f) => real(() => f(at += 1000 / 60));
    WebGL2RenderingContext.prototype.clientWaitSync = () => 37146;
    window.worlds = []; const make = WebAssembly.instantiate, get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (...a) { const it = get.apply(this, a); if (a[0] === 'webgl2' && this.isConnected) window.gl = it; return it; };
    WebAssembly.instantiate = async (m, i) => {
      const e = (await make.call(WebAssembly, m, i)).exports; if (!e.line_start) return { exports: e };
      const w = { done: 0, frames: 0 }; worlds.push(w);
      return { exports: { ...e, line_start: (...a) => { const it = e.line_start(...a); w.place = a[2]; w.read = (n) => e.line_read(it, n); return it; }, line_make: (...a) => (w.done = e.line_make(...a)), line_frame: (...a) => { w.frames++; return e.line_frame(...a); } } };
    };
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/`); await open(page);
  try { await run(page); assert.deepEqual(wrong, []); assert.equal(await page.evaluate(() => gl.getError()), 0); } finally { await page.close(); }
}
const open = (page) => page.waitForFunction(() => !document.querySelector('#bar'), null, LONG), many = (page) => page.evaluate(() => worlds.length);
/** One press, held and let go for a few pictures each: two of them within one picture would be one. */
async function tap(page, n, key) { const some = () => page.evaluate((n) => { const from = worlds[n].frames; return new Promise((next) => { const look = () => (worlds[n].frames > from + 2 ? next() : setTimeout(look, 10)); look(); }); }, n); await page.keyboard.down(key); await some(); await page.keyboard.up(key); await some(); }
const made = (page, n) => page.waitForFunction((n) => worlds[n]?.done >= 1, n, LONG), rides = (page, n, phase) => page.waitForFunction(([n, phase, PHASE]) => worlds[n].frames > 2 && worlds[n].read(PHASE) === phase, [n, phase, PHASE], LONG);

test('a trail that is chosen is there before Enter, one way and the other, and is taken as it is', () => visit(async (page) => {
  await page.keyboard.press('ArrowRight'); await made(page, 1);
  assert.deepEqual(await page.evaluate(() => [worlds[0].read(10), worlds[1].place, worlds[1].frames]), [0, 1, 0], 'nothing goes by there before somebody comes');
  await page.keyboard.press('Enter'); await rides(page, 1, 1); await open(page);
  assert.equal(await many(page), 2); assert.equal(await page.evaluate((n) => worlds[1].read(n), HERE), 1);
  // Out of the race by the menu, and back to the first one.
  await rides(page, 1, 2); for (const key of ['Escape', ...Array(4).fill('ArrowDown'), 'Enter']) await tap(page, 1, key);
  await rides(page, 1, 0); await tap(page, 1, 'ArrowLeft'); await made(page, 2); await page.keyboard.press('Enter'); await rides(page, 2, 1); await open(page); assert.equal(await many(page), 3);
}));

test('Enter before it is there goes on from where it is', () => visit(async (page) => {
  await page.keyboard.press('ArrowRight'); await page.waitForFunction(() => worlds[1]?.done > 0.05, null, LONG); await page.keyboard.press('Enter');
  await rides(page, 1, 1); await open(page); assert.equal(await many(page), 2);
}));

test('whoever comes back and rides here lets the other one go', async () => {
  await visit(async (page) => {
    await page.keyboard.press('ArrowRight'); await page.waitForFunction(() => worlds[1]?.done > 0, null, LONG); await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(100); await page.keyboard.press('Enter');
    await rides(page, 0, 2); const at = await page.evaluate(() => worlds[1].done); await page.waitForTimeout(1000);
    assert.equal(await page.evaluate(() => worlds[1].done), at, 'nobody makes it any more'); assert.equal(await many(page), 2);
  });
});

test('the first trail is whole when the other one was ready and is not wanted after all', () => visit(async (page) => {
  await page.keyboard.press('ArrowRight'); await made(page, 1); await page.waitForTimeout(300); await tap(page, 0, 'ArrowLeft'); await page.keyboard.press('Enter');
  await rides(page, 0, 2); await tap(page, 0, 'KeyW'); await page.waitForTimeout(1000);
}));

test('when the card is taken away meanwhile, the title comes back and the other trail can still be ridden', () => visit(async (page) => {
  await page.keyboard.press('ArrowRight'); await page.waitForFunction(() => worlds[1]?.done > 0, null, LONG);
  await page.evaluate(() => new Promise((done) => { const it = gl.getExtension('WEBGL_lose_context'); it.loseContext(); setTimeout(() => { it.restoreContext(); done(); }, 300); }));
  await page.waitForFunction(() => { const n = worlds[0].frames; return new Promise((next) => setTimeout(() => next(worlds[0].frames > n && worlds[0].done >= 1), 500)); }, null, LONG);
  await page.keyboard.press('Enter'); await page.waitForFunction(() => worlds.at(-1).place === 1 && worlds.at(-1).frames > 2 && worlds.at(-1).read(10) === 1, null, LONG); await open(page);
}));
