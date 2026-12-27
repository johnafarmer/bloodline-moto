// Folds the game into one file, dist/index.html, that needs nothing else: a double click opens it from a disk.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { build } from 'esbuild';
import { policy } from './policy.mjs';
import { pieces } from '../web/music.js';

const root = new URL('../', import.meta.url), web = new URL('web/', root), dist = new URL('dist/', root), path = (f) => new URL(f, web).pathname;
/** The license and the credits. They travel with the file, so that it can be passed on by itself. */
const TEXTS = ['NOTICE', 'LICENSE.md', 'THIRD-PARTY-NOTICES.md', 'kit/type/OFL.txt'];

/** Puts something else where `from` stands, and stops when that is not in the page exactly once. */
function swap(page, from, to) {
  if (page.split(from).length !== 2) throw new Error(`web/index.html should have this once: ${from}`);
  return page.replace(from, () => to);
}

/** Only numbered recordings, with the opening of each first. */
function songs() {
  return readdirSync(path('music')).filter((f) => /^\d+\.mp3$/.test(f)).map((f) => [Number.parseInt(f), readFileSync(path(`music/${f}`))]);
}

export function tracks(files) {
  const rows = [];
  for (const [n, bytes] of files) {
    const parts = pieces(bytes);
    parts.forEach((b, i) => {
      (rows[i] ??= []).push(`<script type="audio/mpeg" id="music-${n}-${i}" data-parts="${parts.length}">${b.toString('base64')}</script>\n`);
    });
  }
  return rows.flat().join('');
}

export async function pack(files = songs()) {
  const parts = { name: 'parts', setup(b) { b.onResolve({ filter: /\/files\.js$/ }, () => ({ path: path('packed.js') })); } };
  const { outputFiles } = await build({ entryPoints: [path('main.js')], bundle: true, minify: true, write: false, format: 'esm', target: ['es2022', 'safari17'], legalComments: 'none', plugins: [parts] });
  // Nothing in here may end the tag it sits in, or begin a comment around the end of it.
  const js = outputFiles[0].text.trim().replaceAll('</', '<\\/').replaceAll('<!--', '<\\!--'), blood = deflateRawSync(readFileSync(path('bloodline.wasm')), { level: 9 });
  const texts = TEXTS.map((f) => readFileSync(new URL(f, root), 'utf8').trim()).join('\n\n');
  if (/<\/script|<!--/i.test(texts)) throw new Error('The license texts would end the tag they sit in.');
  // Pictures the game has drawn of its own places, for choosing between them.
  const places = readdirSync(path('places')).filter((f) => f.endsWith('.webp')).map((f) => `<script type="image/webp" id="place-${f.slice(0, -5)}">${readFileSync(path(`places/${f}`)).toString('base64')}</script>\n`).join('');
  let page = readFileSync(path('index.html'), 'utf8');
  page = swap(page, '<script type="module" src="main.js"></script>', `<script type="application/wasm" id="blood">${blood.toString('base64')}</script>\n${places}`);
  // No browser runs plain text. The words that wait for the whole page stay behind it.
  const last = '<!-- Last in the page';
  page = swap(page, last, `<script type="text/plain" id="license">\n${texts}\n</script>\n${last}`);
  // The game can start as soon as its canvas and words are there, while the songs still arrive.
  const music = tracks(files);
  page = swap(page, '</html>', `<script type="module" async>${js}</script>\n${music}</html>`);
  const first = '<meta charset="utf-8">\n';
  page = swap(page, first, `${first}<meta http-equiv="Content-Security-Policy" content="${policy(page, { inside: true })}">\n`);
  return { page, sizes: { js: js.length, blood: blood.length, texts: Buffer.byteLength(texts), music: music.length } };
}

if (import.meta.main) {
  const { page, sizes } = await pack();
  mkdirSync(dist, { recursive: true });
  writeFileSync(new URL('index.html', dist), page);
  console.log({ ...sizes, all: Buffer.byteLength(page) });
}
