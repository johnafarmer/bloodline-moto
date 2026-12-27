// Films a real run, picture by picture, with the sound Blood makes for it. A rider made of rules holds the bars. Needs FFmpeg.
//   node tools/film.mjs --from 1900 --seconds 20 --size 1920x1080 --out out/film.mp4 [--place 0] [--seed 7] [--soft]
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';
import { stand } from './browser.mjs';

const { values: v } = parseArgs({ options: { place: { type: 'string', default: '0' }, from: { type: 'string', default: '0' }, seconds: { type: 'string', default: '20' }, size: { type: 'string', default: '1920x1080' }, seed: { type: 'string', default: '7' }, out: { type: 'string', default: 'out/film.mp4' }, soft: { type: 'boolean' } } });
const [width, height] = v.size.split('x').map(Number), RATE = 48000, FRAMES = Math.round(v.seconds * 60), wav = `${v.out}.wav`;

/** The samples of the run: the same doors the page calls beside the speaker, asked without a speaker. */
function sound(lists) {
  const module = new WebAssembly.Module(readFileSync(new URL('../web/bloodline.wasm', import.meta.url))), env = {}, LONG = 128;
  for (const { name } of WebAssembly.Module.imports(module)) env[name] = () => 0;
  const e = new WebAssembly.Instance(module, { env }).exports; e.__wasm_call_ctors?.();
  const at = e.blood_alloc(LONG * 8 + 4096, 16) >>> 0, it = e.sound_start(RATE, +v.seed), blocks = Math.floor(lists.length * RATE / 60 / LONG), pcm = new Int16Array(blocks * LONG * 2);
  for (let b = 0, told = -1; b < blocks; b++) {
    const now = Math.min(lists.length - 1, Math.floor(b * LONG * 60 / RATE));
    for (; told < now; told++) { const n = lists[told + 1]; new Float32Array(e.memory.buffer, at + LONG * 8, n.length).set(n); e.sound_hear(it, at + LONG * 8, n.length); }
    e.sound_fill(it, at, LONG, at + LONG * 4, LONG);
    const both = new Float32Array(e.memory.buffer, at, LONG * 2);
    for (let i = 0; i < LONG; i++) for (let ear = 0; ear < 2; ear++) pcm[(b * LONG + i) * 2 + ear] = Math.max(-1, Math.min(1, both[ear * LONG + i])) * 32767;
  }
  const head = Buffer.alloc(44), bytes = pcm.byteLength;
  head.write('RIFF', 0); head.writeUInt32LE(36 + bytes, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22);
  head.writeUInt32LE(RATE, 24); head.writeUInt32LE(RATE * 4, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(bytes, 40);
  return Buffer.concat([head, Buffer.from(pcm.buffer)]);
}

mkdirSync(dirname(v.out), { recursive: true });
const { page, said, close } = await stand({ width, height, place: +v.place, seed: +v.seed, flags: 4, soft: v.soft });
try {
  await page.evaluate((from) => { for (let i = 0; i < 60000 && game.call('read', 4) < from; i++) game.call('frame', 1 / 60, 0); window.listening = true; }, +v.from);
  const film = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', '60', '-i', '-', '-c:v', 'libx264', '-crf', '17', '-preset', 'fast', '-pix_fmt', 'yuv420p', `${v.out}.silent.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < FRAMES; i++) {
    const picture = await page.evaluate(() => { game.call('frame', 1 / 60, 1); return document.querySelector('canvas').toDataURL('image/jpeg', 0.95).slice(23); });
    if (!film.stdin.write(Buffer.from(picture, 'base64'))) await once(film.stdin, 'drain');
  }
  film.stdin.end(); await once(film, 'close');
  writeFileSync(wav, sound((await page.evaluate(() => heard.map((n) => [...n]))).map((n) => Float32Array.from(n))));
  const join = spawn('ffmpeg', ['-v', 'error', '-y', '-i', `${v.out}.silent.mp4`, '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', v.out], { stdio: 'inherit' });
  const [code] = await once(join, 'close');
  if (code) throw new Error('FFmpeg could not join picture and sound.');
  if (said.length) console.error(said.slice(0, 5).join('\n'));
  console.log(`${v.out}: ${v.seconds} s from ${v.from} m along`);
} finally { rmSync(`${v.out}.silent.mp4`, { force: true }); rmSync(wav, { force: true }); await close(); }
