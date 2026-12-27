// The packed page on a stranger's machine: under the tight policy, with things refused or missing, and with a card that goes away. Needs `pnpm build` and a browser; BROWSER says which, and
// SOFT=1 draws without a graphics card.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { launch } from '../../tools/browser.mjs';
import { pack } from '../../tools/pack.mjs';
import { host, watch } from '../../tools/visit.mjs';

const soft = !!process.env.SOFT;
let page_, server, browser, address;
const away = mkdtempSync(join(tmpdir(), 'bloodline-')), disk = join(away, 'index.html');
before(async () => { page_ = (await pack()).page; writeFileSync(disk, page_); server = await host(page_); address = `http://127.0.0.1:${server.address().port}/`; browser = await launch({ soft }); });
after(async () => { await browser.close(); server.close(); rmSync(away, { recursive: true, force: true }); });

/** Opens the page with something changed before it begins. Answers the page, what it wrote and what it asked for. */
async function visit(change, given, from = address) {
  const page = await browser.newPage({ viewport: { width: 320, height: 200 } }), said = [], asked = [];
  page.on('console', (m) => said.push(`${m.type()}: ${m.text()}`)); page.on('pageerror', (e) => said.push(`error: ${e.message}`)); page.on('request', (r) => { if (!/^(data|blob):/.test(r.url())) asked.push(r.url()); });
  await page.addInitScript(watch);
  if (change) await page.addInitScript(change, given);
  await page.goto(from);
  return { page, said, asked, told: () => page.waitForSelector('#sorry:not([hidden])', { timeout: 60000 }).then(() => page.locator('#sorry p').allInnerTexts()), opened: () => page.waitForFunction(() => !document.querySelector('#bar') && document.querySelector('#sorry').hidden, null, { timeout: 90000 }) };
}

test('from a web address under the tight policy it opens, sounds, and asks for nothing', async () => {
  const { page, said, asked, opened } = await visit();
  await opened();
  assert.ok(await page.evaluate(() => seen.bar.length > 20), 'the bar moves');
  await page.keyboard.press('Enter'); await page.keyboard.down('KeyW');
  await page.waitForFunction(() => loud() > 0.01, null, { timeout: 20000 });
  assert.deepEqual(asked, [address]);
  assert.deepEqual(said.filter((s) => /policy|refused|error:/i.test(s)), []);
  await page.close();
});

test('from a double click on the disk its own policy holds, it sounds, asks for nothing, and keeps nothing before there is a best run', async () => {
  const { page, said, asked, opened } = await visit(null, null, pathToFileURL(disk).href);
  await opened();
  // The policy is at work: a script nobody named is refused, and so is a way out.
  const held = await page.evaluate(async () => { const refused = []; addEventListener('securitypolicyviolation', (e) => refused.push(e.effectiveDirective)); await fetch('https://example.com/').catch(() => {}); const it = document.createElement('style'); it.textContent = 'body{}'; document.head.append(it); await new Promise((done) => setTimeout(done, 300)); return refused; });
  assert.ok(held.includes('connect-src') && held.some((d) => d.startsWith('style-src')), held.join());
  const from = said.length;
  await page.keyboard.press('Enter'); await page.keyboard.down('KeyW');
  await page.waitForFunction(() => loud() > 0.01, null, { timeout: 20000 });
  // Firefox does not count the opening of the file itself.
  assert.deepEqual(asked.filter((u) => !u.startsWith('https://example.com/') && u !== pathToFileURL(disk).href), []);
  assert.deepEqual(said.slice(from).filter((s) => /policy|refused|error:/i.test(s)), []);
  assert.deepEqual(await page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage), document.cookie]), [[], [], '']);
  await page.close();
});

test('what is missing is said in plain words', async () => {
  const gone = (name) => { delete globalThis[name]; };
  const cases = [
    [() => { HTMLCanvasElement.prototype.getContext = () => null; }, null, /cannot draw the game/],
    [gone, 'WebAssembly', /too old/], [gone, 'DecompressionStream', /too old/],
    [() => { WebGL2RenderingContext.prototype.getExtension = () => null; }, null, /graphics card in this device/],
    [() => { const real = WebGL2RenderingContext.prototype.shaderSource; WebGL2RenderingContext.prototype.shaderSource = function (it, text) { real.call(this, it, text.replace('return color * left', 'return colour * left')); }; }, null, /Part of the picture/],
    [() => { WebAssembly.instantiate = async () => { throw new RangeError('no room'); }; }, null, /not enough free memory/],
    [() => { WebGL2RenderingContext.prototype.getError = () => 0x0505; }, null, /not enough free memory/],
  ];
  for (const [change, given, words] of cases) {
    const { page, told } = await visit(change, given), [missing, todo] = await told();
    assert.match(missing, words); assert.ok(todo.length > 20);
    assert.doesNotMatch(missing + todo, /WebGL|Assembly|shader|error|undefined/i);
    assert.equal(await page.locator('#bar').count(), 0);
    await page.close();
  }
});

test('a browser that runs no script shows the words by itself', async () => {
  const context = await browser.newContext({ javaScriptEnabled: false }), page = await context.newPage();
  await page.goto(address);
  assert.equal(await page.locator('#sorry').isVisible(), false);
  await page.waitForTimeout(5000);
  assert.equal(await page.locator('#sorry').isVisible(), true);
  await context.close();
});

test('on a slow line nobody is told anything while the page still arrives', async () => {
  // The first half at once, the rest after longer than the words wait.
  const slow = createServer(async (req, res) => { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.write(page_.slice(0, page_.length / 2)); await new Promise((done) => setTimeout(done, 5500)); res.end(page_.slice(page_.length / 2)); });
  await new Promise((done) => slow.listen(0, '127.0.0.1', done));
  const page = await browser.newPage({ viewport: { width: 320, height: 200 } });
  try {
    await page.goto(`http://127.0.0.1:${slow.address().port}/`, { waitUntil: 'commit' });
    await page.waitForTimeout(5000);
    assert.equal(await page.locator('#sorry').isVisible(), false);
    await page.waitForFunction(() => document.readyState === 'complete' && !document.querySelector('#bar') && document.querySelector('#sorry').hidden, null, { timeout: 90000 });
  } finally { await page.close(); slow.close(); }
});

test('a card that draws on half floats only is enough', async (t) => {
  const { page, said, opened } = await visit(() => { const real = WebGL2RenderingContext.prototype.getExtension; WebGL2RenderingContext.prototype.getExtension = function (name) { return name === 'EXT_color_buffer_float' ? null : real.call(this, name); }; });
  if (!await page.evaluate(() => document.createElement('canvas').getContext('webgl2').getExtension('EXT_color_buffer_half_float'))) { await page.close(); return t.skip('this browser has no such cards'); }
  await opened();
  assert.deepEqual(said.filter((s) => s.startsWith('error')), []);
  await page.close();
});

test('nothing may be kept, and it plays all the same', async () => {
  const { page, said, opened } = await visit(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('no', 'SecurityError'); } }); });
  await opened();
  await page.waitForTimeout(500);
  assert.deepEqual(said.filter((s) => s.startsWith('error')), []);
  await page.close();
});

test('a card that goes away while the game opens, and again afterwards, comes back with the whole picture', async () => {
  const { page, said, opened } = await visit(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (...a) { return window.card ??= real.apply(this, a); };
    window.lose = (long) => { const it = card.getExtension('WEBGL_lose_context'); it.loseContext(); setTimeout(() => it.restoreContext(), long); };
    const wait = setInterval(() => { const at = document.querySelector('#bar')?.value; if (at > 0.7) { clearInterval(wait); lose(300); } });
    window.light = () => new Promise((done) => requestAnimationFrame(() => { const px = new Uint8Array(4); let sum = 0; for (let i = 0; i < 9; i++) { card.readPixels(card.canvas.width * (i + 1) / 10, card.canvas.height * 0.8, 1, 1, card.RGBA, card.UNSIGNED_BYTE, px); sum += px[0] + px[1] + px[2]; } done(sum); }));
  });
  await opened();
  assert.ok(await page.waitForFunction(() => light(), null, { timeout: 30000 }));
  await page.evaluate(() => lose(7500));
  const told = await page.waitForFunction(() => { const all = document.querySelector('#sorry'); return !all.hidden && all.innerText; }, null, { timeout: 20000 });
  assert.match(await told.jsonValue(), /stopped answering/);
  await page.waitForFunction(() => document.querySelector('#sorry').hidden, null, { timeout: 60000 });
  assert.ok(await page.waitForFunction(() => light(), null, { timeout: 30000 }));
  assert.deepEqual(said.filter((s) => s.startsWith('error')), []);
  await page.close();
});

test('a card that goes away again and again is left in peace, and the page says so', async () => {
  const { page, said, opened } = await visit(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (...a) { return window.card ??= real.apply(this, a); };
    window.back = 0; addEventListener('webglcontextrestored', () => { back++; }, true);
    // Every time everything is there again it goes away again, as when a driver stumbles over the same thing.
    window.lose = () => { const it = card.getExtension('WEBGL_lose_context'); it.loseContext(); setTimeout(() => it.restoreContext(), 200); };
  });
  await opened();
  for (const n of [1, 2]) { await page.evaluate(() => lose()); await page.waitForFunction((n) => back === n && !card.isContextLost(), n, { timeout: 30000 }); await page.waitForTimeout(6000); }
  await page.evaluate(() => { window.asked = 0; const real = card.drawElements; card.drawElements = function (...a) { asked++; return real.apply(this, a); }; lose(); });
  // On a busy machine it may say first that the card is away.
  await page.waitForFunction(() => { const all = document.querySelector('#sorry'); return !all.hidden && /stopped several times/.test(all.innerText); }, null, { timeout: 40000 });
  await page.waitForTimeout(1500);
  assert.equal(await page.evaluate(() => { const was = asked; return new Promise((done) => setTimeout(() => done(asked - was), 1000)); }), 0, 'nothing is drawn any more');
  assert.equal(await page.locator('#sorry').isVisible(), true);
  assert.deepEqual(said.filter((s) => s.startsWith('error')), []);
  await page.close();
});
