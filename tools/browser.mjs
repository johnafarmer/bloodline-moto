// The browser for pictures, tests and timing: the machine's own Chrome, never in a window, on the real graphics card unless told otherwise. BROWSER=firefox and
// BROWSER=webkit take Playwright's own instead (`sfw pnpm exec playwright-core install firefox webkit`). WebKit is what Safari is made of, and not Safari.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { platform } from 'node:os';
import { chromium, firefox, webkit } from 'playwright-core';
import { serve } from './serve.mjs';

const PLACES = [process.env.CHROME ?? '', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
const CARD = platform() === 'darwin' ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--enable-gpu'];
const SOFT = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];

/** Lets Firefox draw where it knows no graphics card, and sound begin without a hand on the keys. */
const FIREFOX = { 'webgl.force-enabled': true, 'media.autoplay.default': 0 };

export function launch({ soft = false, args = [], kind = process.env.BROWSER ?? 'chrome' } = {}) {
  if (kind === 'firefox') return firefox.launch({ firefoxUserPrefs: FIREFOX });
  if (kind === 'webkit') return webkit.launch();
  const executablePath = PLACES.find((p) => existsSync(p));
  if (!executablePath) throw new Error('No Chrome on this machine. CHROME can say where it is.');
  return chromium.launch({ executablePath, args: [...(soft ? SOFT : CARD), '--autoplay-policy=no-user-gesture-required', ...args] });
}

/** Hints about speed and habits from this machine's own driver, and from Firefox, say nothing about the game. Errors do. */
export const hint = (text) => /GL Driver Message .*Performance|without vertex attrib 0 array|Depth texture comparison requests|execution of microtasks on this page/.test(text);

/** Opens web/look.html, where the game waits to be called. With `pace` it gives up points when it is late, as it does for a player. */
export async function stand({ width = 1672, height = 941, dpr = 1, soft = false, seed = 7, flags = 0, pace = false, place = 0 } = {}) {
  const server = await serve(), browser = await launch({ soft }), page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr }), said = [];
  page.on('console', (m) => { if (!hint(m.text())) said.push(m.text()); }); page.on('pageerror', (e) => said.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/look.html?seed=${seed}&flags=${flags}&place=${place}${pace ? '&pace' : ''}`);
  await page.waitForFunction('window.ready', null, { timeout: 180000 });
  return { page, said, close: async () => { await browser.close(); server.close(); } };
}

/** Runs in web/look.html with `pace`: pictures come late until everything is given up and the programs for that are made. */
export async function last() {
  for (let i = 0; i < 3000 && (game.call('read', 33) < 5 || game.call('read', 34)); i++) { game.call('frame', 0.05, 1); do await new Promise((next) => setTimeout(next)); while (game.card.hands.card_behind() > 1); }
}

const walk = (dir) => readdirSync(new URL(`../${dir}/`, import.meta.url), { withFileTypes: true }).flatMap((f) => (f.name.startsWith('.') ? [] : f.isDirectory() ? walk(`${dir}/${f.name}`) : f.name.endsWith('.blood') ? [`${dir}/${f.name}`] : []));

/** Leads an error of the graphics card back to Blood: line 12 of the piece `air` becomes `game/light.blood:57`. */
export function home({ program, piece, line, what }) {
  for (const f of [...walk('game'), ...walk('kit')]) {
    const lines = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').split('\n'), at = lines.findIndex((l) => l.includes(`shade.piece("${piece}"`) || l.includes(` piece("${piece}"`));
    if (at < 0) continue;
    const open = lines.findIndex((l, i) => i >= at && l.includes('"""'));
    return `${f}:${open + 1 + line}: ${what}  (in ${program})\n    ${lines[open + line]?.trim() ?? ''}`;
  }
  return `${program}: ${piece}:${line}: ${what}`;
}

/** In web/look.html, make a reader for the picture before streaks and lettering. */
export function scene() {
  const { gl } = game.card;
  // Capture the resolved scene target. Its fourth channel is distance in meters. B0_frame holds the eye and the projection, including roll.
  const blit = gl.blitFramebuffer;
  let target, block;
  gl.blitFramebuffer = function (...args) {
    blit.apply(this, args);
    target = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING);
    block = gl.getIndexedParameter(gl.UNIFORM_BUFFER_BINDING, 0);
  };
  return function picture() {
    target = null;
    game.call('frame', 0, 1);
    if (!target || !block || gl.isContextLost()) throw Error('Missing scene');
    const m = new Float32Array(32);
    gl.bindBuffer(gl.UNIFORM_BUFFER, block);
    gl.getBufferSubData(gl.UNIFORM_BUFFER, 0, m);
    const w = m[28], h = m[29], colors = new Float32Array(w * h * 4);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, target);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, colors);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    if (!w || !h || gl.getError()) throw Error('Could not read the scene');
    const at = (i,j) => colors[4 * (j * w + i) + 3];
    const ray = (i,j) => {
      const a = (2 * (i + 0.5) / w - 1) * m[24] ** 2, b = (2 * (j + 0.5) / h - 1) * m[25] ** 2;
      const d = [0,4,8].map(k => m[k+3] + a * m[k] + b * m[k+1]);
      const length = Math.hypot(...d);
      return d.map(x => x / length);
    };
    return { w, h, m, at, ray };
  };
}
