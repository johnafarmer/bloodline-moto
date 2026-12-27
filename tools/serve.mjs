// The game on this machine. `node tools/serve.mjs [folder] [port]`
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.wasm': 'application/wasm', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };

export function serve(folder = 'web', port = 0) {
  const root = new URL(`../${folder}/`, import.meta.url).pathname;
  const it = createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://here'), file = join(root, normalize(pathname === '/' ? '/index.html' : pathname));
    if (/^\/music\/\d+\.mp3$/.test(pathname) && !existsSync(file)) return void res.writeHead(204).end();
    if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) return void res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache' });
    createReadStream(file).pipe(res);
  });
  return new Promise((done) => it.listen(port, '127.0.0.1', () => done(it)));
}

if (import.meta.main) {
  const [folder = 'web', port = '8149'] = process.argv.slice(2);
  await serve(folder, Number(port));
  console.log(`http://127.0.0.1:${port}`);
}
