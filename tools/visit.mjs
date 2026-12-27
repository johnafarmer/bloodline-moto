// Opens the packed page as a stranger would, rides with the throttle open, and says what happened. No window opens. Needs `node tools/pack.mjs` first.
//   BROWSER=firefox node tools/visit.mjs [--disk] [--size 1920x1080] [--seconds 20] [--out out/visit.png] [--soft]
// It comes from a web address under the policy of policy.mjs, or with `--disk` straight from the file.
import { mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { hint, launch } from './browser.mjs';
import { policy } from './policy.mjs';

/** The page at a web address, with nothing beside it. */
export function host(page, says = policy(page)) {
  const it = createServer((req, res) => (req.url === '/' ? res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': says }).end(page) : res.writeHead(404).end()));
  return new Promise((done) => it.listen(0, '127.0.0.1', () => done(it)));
}

/** Runs in the page before anything of it: listens to what goes to the speaker, and writes down when pictures come and how the bar goes. */
export function watch() {
  const connect = AudioNode.prototype.connect, seen = window.seen = { bar: [], gaps: [], drawn: false };
  AudioNode.prototype.connect = function (to, ...a) { if (to instanceof AudioDestinationNode && !window.ear) { window.ear = this.context.createAnalyser(); connect.call(this, window.ear); } return connect.call(this, to, ...a); };
  window.loud = () => { if (!window.ear) return 0; const b = new Float32Array(2048); ear.getFloatTimeDomainData(b); return Math.max(...b); };
  let last = performance.now(), long = '';
  (function look(now) {
    requestAnimationFrame(look);
    const bar = document.querySelector('#bar'), open = !bar && document.readyState === 'complete';
    if (bar && bar.value !== long) seen.bar.push([Math.round(now), long = bar.value]);
    if (open && !seen.drawn) seen.drawn = Math.round(now);
    seen.gaps.push([Math.round(now), now - last]); last = now;
  })(last);
}

if (import.meta.main) {
  const { values: v } = parseArgs({ options: { disk: { type: 'boolean' }, soft: { type: 'boolean' }, size: { type: 'string', default: '1280x720' }, seconds: { type: 'string', default: '10' }, out: { type: 'string' }, page: { type: 'string', default: 'dist/index.html' } } });
  const [width, height] = v.size.split('x').map(Number), server = v.disk ? null : await host(readFileSync(v.page, 'utf8')), browser = await launch({ soft: v.soft });
  try {
    const page = await browser.newPage({ viewport: { width, height } }), said = [], asked = [];
    page.on('console', (m) => { if (!hint(m.text())) said.push(m.text()); }); page.on('pageerror', (e) => said.push(e.message)); page.on('request', (r) => { if (!/^(data|blob):/.test(r.url())) asked.push(r.url()); });
    await page.addInitScript(watch);
    await page.goto(server ? `http://127.0.0.1:${server.address().port}/` : pathToFileURL(v.page).href);
    const told = await page.waitForFunction(() => seen.drawn || document.querySelector('#sorry:not([hidden])')?.checkVisibility({ visibilityProperty: true }) && document.querySelector('#sorry').innerText.trim(), null, { timeout: 180000 }).then((h) => h.jsonValue());
    if (typeof told === 'string') console.log({ told });
    else {
      await page.keyboard.press('Enter'); await page.waitForTimeout(3500); await page.keyboard.down('KeyW');
      const from = await page.evaluate(() => performance.now());
      await page.waitForTimeout(+v.seconds * 1000);
      const r = await page.evaluate((from) => {
        const gl = document.createElement('canvas').getContext('webgl2'), info = gl?.getExtension('WEBGL_debug_renderer_info'), opening = seen.gaps.filter(([t]) => t <= seen.drawn), riding = seen.gaps.filter(([t]) => t > from).map(([, g]) => g).sort((a, b) => a - b);
        return { card: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '', opened: seen.drawn, bars: seen.bar.length, stuck: Math.round(Math.max(...opening.map(([, g]) => g))), sound: +loud().toFixed(3), pictures: +(1000 * riding.length / riding.reduce((s, g) => s + g, 0)).toFixed(1), half: +(riding[riding.length >> 1] ?? 0).toFixed(1), slow: +(riding[Math.floor(riding.length * 0.95)] ?? 0).toFixed(1) };
      }, from);
      console.log({ browser: `${browser.browserType().name()} ${browser.version()}`, size: v.size, ...r, asked: asked.length });
    }
    if (v.out) { mkdirSync(dirname(v.out), { recursive: true }); await page.screenshot({ path: v.out, timeout: 120000 }); }
    if (said.length) { console.error([...new Set(said)].join('\n')); process.exitCode = 1; }
  } finally { await browser.close(); server?.close(); }
}
