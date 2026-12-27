// How well thumbs on glass ride, against the keys: the same rider made of rules on the same seeds, with other hands.
//   node tools/grips.mjs [--races 16] [--from 1] [--lanes 4] [--size 844x390]
import { parseArgs } from 'node:util';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { race, world } from './player.mjs';

const THUMBS = 64, HELPLESS = 128, CLUMSY = 8;
const HANDS = { keys: { keys: true }, thumbs: { more: THUMBS }, 'thumbs, no help': { more: THUMBS + HELPLESS }, 'clumsy thumbs': { more: THUMBS + CLUMSY } };

function one(name, seed, [wide, high]) {
  const w = world({ seed, ...HANDS[name] }); w.resize(wide * 3, high * 3); if (HANDS[name].more) w.touch([wide, high, 0, 47, 21, 47, 1]);
  let off = 0, n = 0, out = 0, was = 0, moves = 0;
  const r = race(w, { each: (_, read) => { if (read(10) !== 2 || !read(7)) return; const lean = read(35), o = Math.abs(read(48)); n++; off += o; out += o > 2.5; moves += Math.abs(lean - was); was = lean; } });
  return { time: r.time, falls: r.falls, place: r.place, done: r.finished, off: off / n, out: out / n, moves: moves / n * 60 };
}

/** Somebody who has never held it: some gas, and no lean at all. How far he comes before the first fall or 5 m off the trail. */
function still(more) {
  const w = world({ seed: 7, auto: false, more }), page = [844, 390, 0, 47, 21, 47, 1], at = (up) => w.touch([...page, 2, 130, 300, 30, 3, 700, 300 - up, 30]);
  w.resize(844, 390); w.touch([...page, 1, 400, 200, 30]); w.frame(); at(0); for (let i = 0; i < 200; i++) w.frame(); at(14);
  for (let i = 0; i < 9000 && w.read(10) < 3 && !w.read(15) && Math.abs(w.read(5)) < 5; i++) w.frame();
  return w.read(4);
}

if (!isMainThread) parentPort.postMessage(workerData.jobs.map(([n, s]) => [n, one(n, s, workerData.size)]));
else {
  const { values: v } = parseArgs({ options: { races: { type: 'string', default: '16' }, from: { type: 'string', default: '1' }, lanes: { type: 'string', default: '4' }, size: { type: 'string', default: '844x390' } } });
  const jobs = Object.keys(HANDS).flatMap((n) => Array.from({ length: +v.races }, (_, i) => [n, i + +v.from])), size = v.size.split('x').map(Number), done = [];
  await Promise.all(Array.from({ length: +v.lanes }, (_, l) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: { size, jobs: jobs.filter((_, i) => i % v.lanes === l) } }).on('message', (m) => { done.push(...m); ok(); }).on('error', no))));
  console.log('hands            time     falls  place  off the line  out wide  lean moved a second  unfinished');
  for (const n of Object.keys(HANDS)) {
    const all = done.filter(([k]) => k === n).map(([, r]) => r), mean = (k, d = 2) => (all.reduce((s, r) => s + r[k], 0) / all.length).toFixed(d);
    console.log(n.padEnd(16), `${mean('time', 1)} s`.padEnd(8), mean('falls').padEnd(6), mean('place', 1).padEnd(6), `${mean('off')} m`.padEnd(13), `${(100 * mean('out', 4)).toFixed(1)}%`.padEnd(9), mean('moves').padEnd(20), all.filter((r) => !r.done).length);
  }
  console.log(`gas and never a lean: ${still(0).toFixed(0)} m before the first fall or 5 m off, without help ${still(HELPLESS).toFixed(0)} m`);
}
