// Lets a rider made of rules take the whole race in the finished wasm, without drawing.
//   node tools/player.mjs [--place 0] [--seed 7] [--clumsy | --keys | --crude] [--helped] [--boost] [--every 10] [--races 3]
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const module = () => new WebAssembly.Module(readFileSync(new URL('../web/bloodline.wasm', import.meta.url)));

/** He has never ridden: gas held, keys toward the middle, always late. */
export const CRUDE = 2048, HELPED = 4096, BOOST = 16384;

/** A world without a page. `kept` is what an earlier visit kept. */
export function world({ seed = 7, clumsy = false, keys = false, auto = true, more = 0, kept = null, place = 0 } = {}) {
  const wasm = module(), env = {}, out = { kept: [], settled: [], heard: null, gone: [] };
  for (const { name } of WebAssembly.Module.imports(wasm)) env[name] = () => 0;
  let e;
  env.page_keep = (at, long) => { out.kept.push(new Uint8Array(e.memory.buffer, at >>> 0, long).slice()); };
  env.page_settle = (at, long) => { out.settled.push(new Uint8Array(e.memory.buffer, at >>> 0, long).slice()); };
  env.page_go = (to) => { out.gone.push(to); };
  env.page_hear = (at, long) => { out.heard = new Float32Array(e.memory.buffer, at >>> 0, long).slice(); };
  e = new WebAssembly.Instance(wasm, { env }).exports; e.__wasm_call_ctors?.();
  const it = e.line_start(seed, 1 | (auto ? 4 : 0) | (clumsy ? 8 : 0) | (keys ? 16 : 0) | more, place);
  if (kept) { const at = e.blood_alloc(kept.length, 16) >>> 0; new Uint8Array(e.memory.buffer, at, kept.length).set(kept); e.line_kept(it, at, kept.length); e.blood_free(at, kept.length); }
  while (e.line_make(it, 0) < 1);
  const room = e.blood_alloc(256, 16) >>> 0;
  return Object.assign(out, {
    read: (n) => e.line_read(it, n), frame: (seconds = 1 / 60) => e.line_frame(it, seconds, 0), resize: (width, height) => e.line_resize(it, width, height), memory: () => e.memory.buffer.byteLength,
    touch(list) { new Float32Array(e.memory.buffer, room, list.length).set(list); e.line_touch(it, room, list.length); }, away: () => e.line_away(it), wants: () => e.line_wants(it),
    settings(b) { const at = e.blood_alloc(8, 16) >>> 0; new Uint8Array(e.memory.buffer, at, b.length).set(b); e.line_settings(it, at, b.length); e.blood_free(at, 8); },
    key(code, down) { const b = new TextEncoder().encode(code); new Uint8Array(e.memory.buffer, room, b.length).set(b); e.line_key(it, room, b.length, down ? 1 : 0); },
  });
}

const NAMES = ['smooth', 'wild', 'leaper', 'fighter', 'steady'];

/** Rides one race until the finish or for so many seconds. Answers what happened, with every number that matters at the end. */
export function race(w, { most = 600, each = () => {} } = {}) {
  const { read } = w, out = { falls: 0, top: 0, wide: 0, places: [] };
  let steps = 0;
  for (let i = 0; i < most * 60 && read(10) < 3; i++) {
    w.frame(); steps++;
    out.top = Math.max(out.top, read(6)); out.wide = Math.max(out.wide, Math.abs(read(5)));
    if (read(10) === 2 && out.places.at(-1) !== read(12)) out.places.push(read(12));
    each(i, read);
  }
  out.finished = read(10) === 3; out.time = read(11); out.place = read(12); out.falls = read(15); out.best = read(13); out.sheep = read(28);
  // The others come home too.
  for (let i = 0; i < 200 * 60 && NAMES.some((_, k) => !read(103 + k * 10)); i++) w.frame();
  out.rivals = Object.fromEntries(NAMES.map((n, k) => [n, { time: read(103 + k * 10), falls: read(104 + k * 10), along: read(100 + k * 10) }]));
  out.end = [0, 1, 2, 3, 4, 5, 6, 8, 9, 20].map(read);
  return out;
}

export const ride = (how = {}) => race(world(how), how);

if (import.meta.main) {
  const { values: v } = parseArgs({ options: { place: { type: 'string', default: '0' }, seed: { type: 'string', default: '7' }, clumsy: { type: 'boolean' }, keys: { type: 'boolean' }, crude: { type: 'boolean' }, helped: { type: 'boolean' }, boost: { type: 'boolean' }, every: { type: 'string', default: '0' }, races: { type: 'string', default: '1' } } });
  const w = world({ seed: +v.seed, clumsy: v.clumsy, keys: v.keys, more: (v.crude ? CRUDE : 0) + (v.helped ? HELPED : 0) + (v.boost ? BOOST : 0), place: +v.place });
  for (let n = 0; n < +v.races; n++) {
    if (n) { w.key('Enter', true); w.frame(); w.key('Enter', false); }
    const from = performance.now(), r = race(w, { each: (i, read) => { if (+v.every && i % (v.every * 60) === 0) console.log(`${(i / 60).toFixed(0)} s: ${read(12)}., ${read(4).toFixed(0)} m along, ${read(5).toFixed(1)} m off, ${(read(6) * 3.6).toFixed(0)} km/h, others at ${NAMES.map((_, k) => read(100 + k * 10).toFixed(0)).join(' ')}`); } });
    console.log(`${r.time.toFixed(1)} s, place ${r.place}, ${r.falls} falls, best ${r.best.toFixed(1)}; ${Object.entries(r.rivals).map(([n, x]) => `${n} ${x.time.toFixed(0)} s ${x.falls}`).join(', ')}; ${((performance.now() - from) / r.time / 120 * 1000).toFixed(0)} us a step`);
  }
}
