// The same races step for step, and the menu on the packed page.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { launch } from '../../tools/browser.mjs';
import { pack } from '../../tools/pack.mjs';
import { world } from '../../tools/player.mjs';
import { host } from '../../tools/visit.mjs';

const step = (w) => w.frame(1 / 120);
function key(w, name) { w.key(name, true); step(w); w.key(name, false); }
const here = (w) => [3, 10, 11, 20, 23, 53].map(w.read);

for (const place of [0, 1]) test(`pauses at the count, in a bend and in the air leave no trace in place ${place}`, () => {
  const w = world({ place }), other = world({ place });
  const held = new Set();
  for (let i = 0; i < 50000 && w.read(10) !== 3; i++) {
    step(w); step(other);
    const when = i === 100 ? 'count' : w.read(53) > 0.14 ? 'jump' : Math.abs(w.read(9)) > 0.29 ? 'bend' : '';
    if (when && !held.has(when)) {
      held.add(when);
      key(w, 'Escape');
      for (let n = 0; n < 180; n++) step(w);
      assert.equal(w.read(44), 1);
      assert.equal(w.heard[0], 0);
      assert.deepEqual(here(w), here(other));
      key(w, 'Escape');
      assert.equal(w.read(44), 0);
      assert.equal(w.heard[0], 1);
    }
    assert.equal(w.read(20), other.read(20), `step ${i}`);
  }
  assert.equal(held.size, 3);
  assert.equal(w.read(10), 3);
  assert.deepEqual(w.kept[0], other.kept[0]);
});

test('the packed game takes a mouse and keys, keeps settings across visits and trails, restarts and quits', async () => {
  const server = await host((await pack()).page), browser = await launch({ soft: !!process.env.SOFT });
  try {
    const page = await browser.newPage({ viewport: { width: 480, height: 270 } }), errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.addInitScript(() => {
      const make = WebAssembly.instantiate;
      WebAssembly.instantiate = async (m, imports) => {
        const e = (await make.call(WebAssembly, m, imports)).exports;
        return { exports: { ...e, line_start(...args) {
          const it = e.line_start(...args);
          window.read = (n) => e.line_read(it, n);
          return it;
        } } };
      };
    });
    const ready = () => page.waitForFunction(() => !document.querySelector('#bar') && window.read !== undefined, null, { timeout: 240000 });
    const is = (n, x) => page.waitForFunction(([n, x]) => read(n) === x, [n, x], { timeout: 240000 });
    const frame = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
    async function press(...names) { for (const name of names) { await page.keyboard.press(name); await frame(); } }
    const choices = () => page.evaluate(() => [60, 61, 62, 63].map(read));
    await page.goto(`http://127.0.0.1:${server.address().port}/`); await ready();
    await press('Enter', 'Escape'); await is(44, 1);
    await page.mouse.click(74, 149); await frame();
    await press('ArrowRight', 'KeyS', 'Enter', 'ArrowDown', 'ArrowLeft');
    const view = (await choices())[2];
    if (view) await press('ArrowDown', 'ArrowLeft');
    const saved = [1, 1, view, 9];
    assert.deepEqual(await choices(), saved);
    await press('Escape', 'KeyW', 'Enter'); await is(44, 0); await is(10, 1);
    await press('Escape', 'ArrowUp', 'Enter'); await is(10, 0);
    await page.reload(); await ready(); assert.deepEqual(await choices(), saved);
    await press('ArrowRight', 'Enter'); await is(45, 1); await ready();
    assert.deepEqual(await choices(), saved);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); server.close(); }
});
