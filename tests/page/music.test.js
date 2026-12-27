// The packed page, a different test tone in each place and a meter before a silent speaker.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { launch } from '../../tools/browser.mjs';
import { pack } from '../../tools/pack.mjs';

function tone(hz) {
  return execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', `sine=frequency=${hz}:duration=3`, '-ar', '48000', '-ac', '2',
    '-c:a', 'libmp3lame', '-b:a', '112k', '-reservoir', '0', '-id3v2_version', '0', '-write_xing', '0', '-f', 'mp3', 'pipe:1']);
}

function listen() {
  localStorage.setItem('bloodline-settings', btoa(String.fromCharCode(66, 83, 1, 1, 1, 2, 0)));
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (to, ...args) {
    if (!(to instanceof AudioDestinationNode)) return connect.call(this, to, ...args);
    const ear = this.context.createAnalyser(), mute = this.context.createGain();
    mute.gain.value = 0;
    connect.call(this, ear); connect.call(ear, mute); connect.call(mute, to);
    window.pitch = () => {
      const samples = new Float32Array(ear.fftSize);
      ear.getFloatTimeDomainData(samples);
      if (Math.max(...samples) < 0.001) return 0;
      let n = 0;
      for (let i = 1; i < samples.length; i++) if (samples[i] > 0 && samples[i - 1] <= 0) n++;
      return n * ear.context.sampleRate / samples.length;
    };
    return to;
  };
  // Advance the clock without waiting for each picture. Let the second rider ride to the end.
  const make = WebAssembly.instantiate;
  WebAssembly.instantiate = async (m, imports) => {
    const e = (await make.call(WebAssembly, m, imports)).exports;
    return { exports: { ...e, line_start(_, flags, place) {
      const it = e.line_start(7, flags | 1 | 32 | (place ? 4 : 0), place);
      window.read = (n) => e.line_read(it, n);
      window.tick = () => e.line_frame(it, 1 / 60, 0);
      return it;
    }, line_frame: () => tick() } };
  };
}

test('music begins on Go, pauses, restarts, obeys its own setting, changes with the trail and fades', async () => {
  const { page: html } = await pack([[0, tone(440)], [1, tone(880)]]);
  const browser = await launch({ soft: !!process.env.SOFT });
  // The title opens before the songs. Let only the first one arrive by Go.
  const first = html.indexOf('<script type="audio'), second = html.indexOf('>', html.indexOf('id="music-1-0"')) + 1;
  let send;
  const server = createServer((req, res) => {
    if (req.url !== '/') return res.writeHead(204).end();
    send = res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    send.write(html.slice(0, first));
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  try {
    const page = await browser.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.addInitScript(listen);
    await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'commit' });
    const ready = (place) => page.waitForFunction((p) => window.read && !document.querySelector('#bar') && read(45) === p, place);
    const hear = (hz) => page.waitForFunction((h) => window.pitch && Math.abs(pitch() - h) < 30, hz);
    async function press(...keys) { for (const key of keys) { await page.keyboard.press(key); await page.evaluate(() => tick()); } }
    await ready(0);
    assert.deepEqual(await page.evaluate(() => [60, 61, 62, 63, 67].map(read)), [1, 1, 2, 0, 0]);
    await press('Enter');
    await hear(0);
    assert.equal(await page.evaluate(() => read(10)), 1);
    send.write(html.slice(first, second));
    await hear(440);
    assert.equal(await page.evaluate(() => read(10)), 2);
    send.end(html.slice(second));
    await press('Escape'); await hear(0);
    await press('Escape'); await hear(440);
    await press('Escape', 'ArrowDown', 'Enter'); await hear(0);
    assert.equal(await page.evaluate(() => read(10)), 1);
    await hear(440);
    const change = (key) => press('Escape', 'ArrowDown', 'ArrowDown', 'Enter', ...Array(4).fill('ArrowDown'), ...Array(6).fill(key), 'Escape', 'Escape');
    await change('ArrowLeft'); await hear(0);
    assert.deepEqual(await page.evaluate(() => [read(44), read(67), atob(localStorage['bloodline-settings']).charCodeAt(7)]), [0, 0, 0]);
    await change('ArrowRight'); await hear(440);
    await press('Escape', 'ArrowUp', 'Enter'); await hear(0);
    await press('ArrowRight', 'Enter'); await ready(1); await hear(880);
    const levels = await page.evaluate(() => {
      for (let i = 0; i < 20000 && read(10) !== 3; i++) tick();
      const next = () => { for (let i = 0; i < 60; i++) tick(); return read(67); };
      return [read(67), next(), next()];
    });
    assert.ok(levels[0] > levels[1] && levels[1] > 0 && levels[2] === 0);
    await hear(0);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); server.close(); }
});
