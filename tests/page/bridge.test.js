// The finished wasm in a real browser. Needs `pnpm build` and Chrome; SOFT=1 draws without a graphics card.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { hint, home, last, launch, stand } from '../../tools/browser.mjs';
import { pack } from '../../tools/pack.mjs';
import { world } from '../../tools/player.mjs';

const soft = !!process.env.SOFT;
let it;
before(async () => { it = await stand({ width: 320, height: 200, soft }); });
after(() => it.close());

test('every program compiles and a frame is drawn', async () => {
  const { problems, drawn } = await it.page.evaluate(() => { game.call('frame', 1 / 60, 1); return { problems: game.card.problems, drawn: game.card.state.drawn }; });
  assert.deepEqual(problems.map(home), []);
  assert.ok(drawn > 0);
});

test('the opening ends when the card has finished the first picture, and not before', async () => {
  const { draws, behind, answers } = await it.page.evaluate(async () => {
    const { state, hands } = game.card, answers = []; let was = 0, draws = 0;
    for (let done = game.call('make', 1); ; done = game.call('make', 0)) { if (state.drawn !== was) draws = state.drawn - was; was = state.drawn; answers.push(done); if (done >= 1) break; await new Promise((next) => setTimeout(next)); }
    // In the same breath as the answer: whatever is not finished now was not waited for.
    return { draws, behind: hands.card_behind(), answers: answers.slice(-6) };
  });
  assert.ok(draws > 200, `the last thing drawn is a whole picture, not ${draws} pieces`);
  assert.equal(behind, 0, answers.join()); assert.ok(answers.at(-2) < 1);
});

test('while the game opens, blood runs through the glass from left to right, as far as the making has come', async () => {
  const s = await stand({ width: 800, height: 600, soft });
  try {
    const seen = await s.page.evaluate(() => {
      const { gl } = game.card, W = gl.canvas.width, H = gl.canvas.height, high = Math.min(0.67, W / H * 0.56), y = Math.round((0.5 - high * 0.5 + 0.465 * high - 0.02 * high) * H), row = new Uint8Array(W * 4);
      const from = Math.round(W / 2 - 0.6 * high * H), to = Math.round(W / 2 + 0.6 * high * H), out = [];
      // Blood has hardly any green, empty glass has much.
      for (const part of [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]) { game.call('opening', part, 1 + part); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.readPixels(0, y, W, 1, gl.RGBA, gl.UNSIGNED_BYTE, row);
        let blood = 0, last = from; for (let x = from; x < to; x++) if (row[x * 4 + 1] < 50) { blood++; last = x; } out.push([part, blood / (to - from), (last - from) / (to - from)]); }
      return out;
    });
    for (const [part, blood, front] of seen) { assert.ok(Math.abs(front - part) < 0.05, `${part} made, and the front stands at ${front}`); assert.ok(blood > front - 0.08, `behind the front at ${front} the glass is full, ${blood}`); }
  } finally { await s.close(); }
});

test('no program is drawn with for the first time on the way, in any place, from the title or in a race', async () => {
  for (const place of [0, 1]) for (const flags of [0, 4]) {
    const s = await stand({ width: 320, height: 200, soft, flags, pace: true, place });
    try { assert.deepEqual(await s.page.evaluate(() => [game.card.cold(), game.card.gl.getError(), game.card.problems]), [[], 0, []], `place ${place}, flags ${flags}`); } finally { await s.close(); }
  }
});

test('a buffer made between two pictures leaves no mesh half chosen', async () => {
  const { was, now } = await it.page.evaluate(() => { const { state, hands } = game.card; game.call('frame', 1 / 60, 1); const was = !!state.mesh; hands.card_room(4000000000, 0, 64); const now = state.mesh; hands.card_forget(4000000000, 3); return { was, now }; });
  assert.ok(was); assert.equal(now, null);
});

test('a mistake in a program is found in its Blood file', async () => {
  const problem = await it.page.evaluate(() => {
    const { gl, hands, problems } = game.card, make = gl.shaderSource;
    // The next program Blood hands over gets one word wrong on its way to the card.
    gl.shaderSource = function (it, text) { return make.call(this, it, text.replace('return color * left', 'return colour * left')); };
    const before = problems.length;
    const all = () => { for (let done = game.call('make', 1), i = 0; done < 1 && i < 500; i++) done = game.call('make', 0); };
    all(); game.call('frame', 1 / 60, 1);
    delete gl.shaderSource;
    const found = problems.slice(before);
    problems.length = before;
    all();
    return found[0];
  });
  const says = home(problem), [, file, line] = says.match(/^(game\/sky\.blood):(\d+): .*colour/);
  assert.match(readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8').split('\n')[line - 1], /return color \* left/);
});

test('keys move the world, whole steps of time, the same every time', async () => {
  const ride = () => it.page.evaluate(async () => {
    const { open, BLIND } = await import('./open.js'), { bytes } = await import('./files.js');
    const g = await open(await WebAssembly.compile(await bytes()), 'line', { canvas: document.createElement('canvas'), page: {}, seed: 3, flags: BLIND });
    await g.make();
    g.key('Enter', true);
    for (let i = 0; i < 460; i++) { if (i === 10) g.key('KeyW', true); if (i === 260) g.key('KeyA', true); if (i === 290) g.key('KeyA', false); g.call('frame', i % 3 ? 0.016 : 0.018, 1); }
    return [0, 1, 2, 3].map((n) => g.call('read', n));
  });
  const a = await ride(), b = await ride();
  assert.deepEqual(a, b);
  assert.ok(a[2] < -20, `went ahead: ${a}`);
});

test('the plain paint of the last step is made on the side, compiles, and is drawn with', async () => {
  const s = await stand({ width: 320, height: 200, soft, flags: 4, pace: true });
  try {
    const { drawn, problems, share } = await s.page.evaluate(async (last) => {
      await last();
      const { gl, state } = game.card, real = gl.drawElementsInstanced, drawn = new Set();
      gl.drawElementsInstanced = function (...a) { drawn.add(state.program.name); return real.apply(this, a); };
      for (let i = 0; i < 8; i++) { game.call('frame', 0.05, 1); do await new Promise((next) => setTimeout(next)); while (game.card.hands.card_behind() > 1); }
      return { drawn: [...drawn], problems: game.card.problems, share: game.call('read', 21) };
    }, await s.page.evaluateHandle(`(${last})`));
    assert.deepEqual(problems.map(home), []); assert.ok(share < 0.46);
    assert.ok(drawn.includes('land plain') && drawn.includes('city plain') && !drawn.includes('land'), drawn.join());
  } finally { await s.close(); }
});

test('no more than two pictures ever stand in line for the card, and the world goes on without them', async () => {
  const s = await stand({ width: 320, height: 200, soft, flags: 4, pace: true });
  try {
    const { drawn, steps, later } = await s.page.evaluate(async () => {
      const { state, hands } = game.card, from = game.call('read', 3), ask = (n) => { let many = 0; for (let i = 0; i < n; i++) { const was = state.drawn; game.call('frame', 0.05, 1); if (state.drawn !== was) many++; } return many; };
      while (hands.card_behind()) await new Promise((next) => setTimeout(next, 5));
      // Without a moment to breathe the page cannot know that the card is done, as when it is not.
      const drawn = ask(12), steps = game.call('read', 3) - from;
      while (hands.card_behind()) await new Promise((next) => setTimeout(next, 5));
      return { drawn, steps, later: ask(1) };
    });
    assert.equal(drawn, 2); assert.equal(steps, 72); assert.equal(later, 1);
  } finally { await s.close(); }
});

test('a whole race ends as it does everywhere else, to the last number', async () => {
  // Node takes the same one. Whatever browser this is, its numbers are the same.
  const here = await it.page.evaluate(async () => {
    const { open, BLIND } = await import('./open.js'), { bytes } = await import('./files.js');
    const g = await open(await WebAssembly.compile(await bytes()), 'line', { canvas: document.createElement('canvas'), page: {}, seed: 7, flags: BLIND | 4 });
    await g.make();
    for (let i = 0; i < 36000 && g.call('read', 10) < 3; i++) g.call('frame', 1 / 60, 0);
    return [10, 11, 0, 1, 2, 3, 20].map((n) => g.call('read', n));
  });
  const w = world({ seed: 7 });
  for (let i = 0; i < 36000 && w.read(10) < 3; i++) w.frame();
  assert.equal(here[0], 3); assert.deepEqual(here, [10, 11, 0, 1, 2, 3, 20].map(w.read));
  console.log('the race ends in', here.at(-1));
});

test('late pictures give up points, the canvas and the race stay as they are, and nothing flickers', async () => {
  // The same gaps between pictures for one that may give up points and one that may not. Halfway the machine keeps up again.
  const ride = async (pace) => {
    const s = await stand({ width: 400, height: 250, soft, flags: 4, pace });
    try {
      return await s.page.evaluate(async () => {
        const { gl, problems, hands } = game.card, shares = [], dot = new Uint8Array(4), seen = () => { gl.readPixels(200, 20, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); return dot[0] + dot[1] + dot[2]; };
        for (let i = 0; i < 420; i++) { const was = game.call('read', 21); game.call('frame', i < 200 ? 0.036 : 1 / 60, 1); const is = game.call('read', 21); if (is !== was) shares.push([+is.toFixed(2), seen()]); do await new Promise((next) => setTimeout(next)); while (hands.card_behind() > 1); }
        return { shares, canvas: [gl.canvas.width, gl.canvas.height], error: gl.getError(), problems, race: [3, 4, 11, 20].map((n) => game.call('read', n)) };
      });
    } finally { await s.close(); }
  };
  const a = await ride(true), b = await ride(false);
  assert.deepEqual(a.shares.map(([s]) => s), [0.9, 0.8, 0.7, 0.6, 0.5, 0.45]); assert.deepEqual(b.shares, []);
  assert.ok(a.shares.every(([, light]) => light > 0), 'a change of size is never black');
  assert.deepEqual(a.canvas, [400, 250]); assert.equal(a.error, 0); assert.deepEqual(a.problems, []);
  assert.ok(a.race[1] > 1); assert.deepEqual(a.race, b.race);
});

test('the packed page opens from a disk, draws, asks for nothing, and makes sound', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'bloodline-')), browser = await launch({ soft });
  try {
    writeFileSync(join(dir, 'index.html'), (await pack()).page);
    const page = await browser.newPage({ viewport: { width: 320, height: 200 } }), asked = [], wrong = [];
    page.on('request', (r) => asked.push(r.url())); page.on('pageerror', (e) => wrong.push(e.message)); page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !hint(m.text())) wrong.push(m.text()); });
    // Listens to what goes to the speaker.
    await page.addInitScript(() => {
      const connect = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function (to, ...a) { if (to instanceof AudioDestinationNode && !window.ear) { window.ear = this.context.createAnalyser(); connect.call(this, window.ear); window.delay = this.context; } return connect.call(this, to, ...a); };
    });
    await page.goto(pathToFileURL(join(dir, 'index.html')).href);
    await page.waitForFunction(() => !document.querySelector('#bar'), null, { timeout: 60000 });
    await page.keyboard.down('KeyW');
    const loud = await page.waitForFunction(() => { if (!window.ear) return 0; const b = new Float32Array(2048); ear.getFloatTimeDomainData(b); return Math.max(...b) > 0.01 ? { most: Math.max(...b), delay: delay.baseLatency + (delay.outputLatency || 0) } : 0; }, null, { timeout: 15000 });
    console.log('sound', await loud.jsonValue());
    assert.deepEqual(asked.filter((u) => !u.startsWith('file:') && !u.startsWith('blob:') && !u.startsWith('data:')), []);
    assert.deepEqual(wrong, []);
  } finally { await browser.close(); rmSync(dir, { recursive: true }); }
});
