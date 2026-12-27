// How much of a race somebody rides ahead of you, and how races end, over many seeds, for three riders who know the trail and two who do not.
//   node tools/chase.mjs [--place 0] [--races 24] [--from 1] [--lanes 4]
import { parseArgs } from 'node:util';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { CRUDE, race, world } from './player.mjs';

const REGULARS = { GOOD: {}, CLUMSY: { clumsy: true }, KEYS: { keys: true } };
const FOLLOW = 8192;
const RIDERS = { ...REGULARS, CRUDE: { more: CRUDE }, FOLLOWER: { more: CRUDE | FOLLOW } }, FIVE = [0, 1, 2, 3, 4];

/** One race. Gaps are meters along the trail. A pass counts when somebody has gone from 3 m behind to 3 m ahead of the other. */
function watch(rider, seed, place) {
  const w = world({ place, seed, ...RIDERS[rider] }), t = { all: 0, chase: 0, close: 0, alone: 0, longest: 0, passed: 0, back: 0, leap: 0, mine: 0, knocks: 0, near: 9, nears: [0, 0, 0], among: 9, amongs: [0, 0, 0], card: 0, swaps: 0, under: [0, 0, 0, 0, 0], stays: [0, 0, 0, 0, 0], runs: [0, 0, 0, 0, 0], sheepOn: -1, steady: 0, up: 0, down: 0 }, side = FIVE.map(() => 1), was = [0, 1, 2, 3, 4, 5].map(() => ({ v: 0, from: 0, steps: 0 }));
  const clean = FIVE.map(() => true), last = FIVE.map(() => 0);
  let gone = 0, places = [], since = 0, apart = 0, solo = 0;
  if (RIDERS[rider].more && w.read(61)) throw new Error('First rides need speed help off');
  const r = race(w, { each: (i, read) => {
    if (read(10) !== 2) return;
    const gaps = FIVE.map((k) => read(100 + k * 10) - read(4)), some = gaps.some((g) => g >= 8 && g <= 60);
    t.all++; if (some) { t.chase++; gone = 0; } else t.longest = Math.max(t.longest, ++gone / 60);
    if (gaps.some((g) => g > 0 && g <= 60)) t.close++;
    if (!gaps.some((g) => g > 0)) t.alone++;
    // Count company on either side of the rider, including when leading.
    if (gaps.some((g) => Math.abs(g) <= 60)) apart = 0; else solo = Math.max(solo, ++apart / 60);
    // How often the place changes, and how often it is back within three seconds.
    if (places.at(-1)?.[0] !== read(12)) { if (places.length) { t.card++; read(12) < places.at(-1)[0] ? t.up++ : t.down++; } since = 0; if (places.at(-2)?.[0] === read(12) && i - places.at(-1)[1] < 180) t.swaps++; places.push([read(12), i]); }
    t.steady = Math.max(t.steady, ++since / 60);
    // In how many pictures somebody's helmet, trunk or pack is seen between your hands and arms, in a wide picture, a tall one, and a wide one with only those nearer than 5 m, in how many somebody is in the front wheel you see, wide and tall, and for how many in a row.
    [read(29), read(30), read(32), read(49), read(50)].forEach((n, k) => { t.runs[k] = n ? t.runs[k] + 1 : 0; t.under[k] += n > 0; t.stays[k] = Math.max(t.stays[k], t.runs[k]); });
    // How many sheep are on the trail when the first bike is 20 m away.
    if (t.sheepOn < 0 && Math.max(read(4), ...FIVE.map((k) => read(100 + k * 10))) > read(17) - 20) t.sheepOn = read(31);
    // How near bodies come: yours to theirs, and theirs to each other.
    const [near, among] = [read(26), read(27)];
    t.near = Math.min(t.near, near); t.among = Math.min(t.among, among);
    [0, 0.2, 0.4].forEach((m, k) => { t.nears[k] += near < m; t.amongs[k] += among < m; });
    // Only what happens on two bikes is a pass. Whoever falls or is put back has not been passed.
    FIVE.forEach((k) => {
      if (!read(105 + k * 10) || !read(7) || Math.abs(gaps[k] - last[k]) > 1.5) clean[k] = false;
      last[k] = gaps[k];
      if (side[k] > 0 && gaps[k] < -3) { side[k] = -1; t.passed += clean[k]; clean[k] = true; } else if (side[k] < 0 && gaps[k] > 3) { side[k] = 1; t.back += clean[k]; clean[k] = true; } else if (Math.abs(gaps[k]) > 3 && read(105 + k * 10) && read(7)) clean[k] = true;
    });
    // The most speed anybody gained in half a second of riding, in meters a second squared: the five, and you to hold it against. A knock from another bike or a landing comes within one step and is counted apart.
    [...FIVE.map((k) => [read(102 + k * 10), read(105 + k * 10)]), [read(6), read(7)]].forEach(([v, rides], k) => {
      const x = was[k], jumps = Math.abs(v - x.v) > 1.2;
      if (k < 5 && rides && x.v > 3 && v - x.v > 1.2) t.knocks++;
      if (!rides || jumps || v < 3) { x.from = v; x.steps = 0; } else if (++x.steps === 30) { const most = (v - x.from) * 2; if (k < 5) t.leap = Math.max(t.leap, most); else t.mine = Math.max(t.mine, most); x.from = v; x.steps = 0; }
      x.v = v;
    });
  } });
  const homes = Object.values(r.rivals).map((x) => x.time).sort((a, b) => a - b);
  const first = homes.find((time) => time > 0);
  const gap = r.finished && first ? r.time - first : null;
  return { ...t, solo, behind: gap === null ? null : Math.max(0, gap), course: places.map((x) => x[0]).join(''), seed, sheep: r.sheep, time: r.time, place: r.finished ? r.place : 0, falls: r.falls, finished: r.finished && homes.every((x) => x > 0), margin: gap === null ? null : Math.abs(gap), theirs: Object.values(r.rivals).reduce((s, x) => s + x.falls, 0) };
}

/** So many races for each rider, from seed `from` on, shared among `lanes` threads. Answers [rider, what happened] for each. */
export async function races({ many = 24, from = 1, lanes = 4, place = 0, riders = Object.keys(REGULARS) } = {}) {
  const jobs = riders.flatMap((r) => Array.from({ length: many }, (_, i) => [r, i + from])), done = [];
  await Promise.all(Array.from({ length: lanes }, (_, l) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: { place, jobs: jobs.filter((_, i) => i % lanes === l) } }).on('message', (m) => { done.push(...m); ok(); }).on('error', no))));
  return done;
}

if (!isMainThread && workerData?.jobs) parentPort.postMessage(workerData.jobs.map(([rider, seed]) => [rider, watch(rider, seed, workerData.place)]));
else if (import.meta.main) {
  const { values: v } = parseArgs({ options: { place: { type: 'string', default: '0' }, races: { type: 'string', default: '24' }, from: { type: 'string', default: '1' }, lanes: { type: 'string', default: '4' } } });
  const done = await races({ riders: Object.keys(RIDERS), place: +v.place, many: +v.races, from: +v.from, lanes: +v.lanes });
  console.log('rider    chase 8-60 m  ahead 0-60 m  alone  longest gap  you pass  they pass  places 1-6          time   falls  theirs  first by  max solo  max loss  unfinished');
  for (const rider of Object.keys(RIDERS)) {
    const all = done.filter(([r]) => r === rider).map(([, x]) => x), sum = (f) => all.reduce((s, x) => s + f(x), 0), share = (k) => `${(100 * sum((x) => x[k]) / sum((x) => x.all)).toFixed(0)}%`, mean = (f) => (sum(f) / all.length).toFixed(1);
    // A timeout has no finish time or margin.
    const home = all.filter((x) => x.place), timed = home.filter((x) => x.margin !== null);
    const average = (a, key) => a.length ? (a.reduce((s, x) => s + x[key], 0) / a.length).toFixed(1) : '-';
    const max = (a, key) => a.length ? `${Math.max(...a.map((x) => x[key])).toFixed(1)} s` : '-';
    console.log([rider.padEnd(8), share('chase').padEnd(13), share('close').padEnd(13), share('alone').padEnd(6), `${mean((x) => x.longest)} s`.padEnd(12), mean((x) => x.passed).padEnd(9), mean((x) => x.back).padEnd(10),
      [1, 2, 3, 4, 5, 6].map((p) => all.filter((x) => x.place === p).length).join(' ').padEnd(19), average(home, 'time').padEnd(6), mean((x) => x.falls).padEnd(6), mean((x) => x.theirs).padEnd(7), average(timed, 'margin').padEnd(9),
      max(all, 'solo').padEnd(9), max(timed, 'behind').padEnd(9), all.length - home.length].join(' '));
  }
  console.log(`the most speed gained in half a second: a rival ${Math.max(...done.map(([, x]) => x.leap)).toFixed(1)}, you ${Math.max(...done.map(([, x]) => x.mine)).toFixed(1)} m/s2; knocks forward from another bike or the ground, all five together: ${(done.reduce((s, [, x]) => s + x.knocks, 0) / done.length).toFixed(1)} a race`);
  for (const rider of Object.keys(RIDERS)) { const all = done.filter(([r]) => r === rider).map(([, x]) => x); console.log(`${rider}: place up ${(all.reduce((s, x) => s + x.up, 0) / all.length).toFixed(1)}, down ${(all.reduce((s, x) => s + x.down, 0) / all.length).toFixed(1)}, like ${all.slice(0, 3).map((x) => x.course).join(' ')}`); }
  const regular = done.filter(([rider]) => rider in REGULARS);
  const course = new Set(regular.map(([, x]) => x.course)).size, avg = (f) => (regular.reduce((s, [, x]) => s + f(x), 0) / regular.length).toFixed(1);
  console.log(`riders who know the trail: you pass ${avg((x) => x.passed)} and are passed ${avg((x) => x.back)} times a race; the place goes ${avg((x) => x.up)} up and ${avg((x) => x.down)} down; between two changes ${avg((x) => x.time / (x.card + 1))} s, the longest ${avg((x) => x.steady)} s; ${course} courses of places in ${regular.length} races`);
  const least = (k) => Math.min(...done.map(([, x]) => x[k])).toFixed(2), long = (k) => [0, 1, 2].map((n) => (done.reduce((s, [, x]) => s + x[k][n], 0) / 60 / done.length).toFixed(2)).join(', ');
  console.log(`your falls in all of them ${done.reduce((s, [, x]) => s + x.falls, 0)}; the place changes ${(done.reduce((s, [, x]) => s + x.card, 0) / done.length).toFixed(1)} times a race, and ${(done.reduce((s, [, x]) => s + x.swaps, 0) / done.length).toFixed(1)} times back within 3 s; bikes touched a sheep in ${done.filter(([, x]) => x.sheep).length} of ${done.length} races`);
  console.log(`nearest to you ${least('near')} m; seconds a race nearer than 0, 0.2, 0.4 m: ${long('nears')}`);
  console.log(`nearest among them ${least('among')} m; seconds a race nearer than 0, 0.2, 0.4 m: ${long('amongs')}`);
  const all = (f) => done.map(([, x]) => f(x)), sum = (a) => a.reduce((s, x) => s + x, 0);
  ['head or back between your arms, wide', 'head or back between your arms, tall', 'head or back between your arms, wide, nearer than 5 m', 'in the front wheel you see, wide', 'in the front wheel you see, tall'].forEach((name, k) => console.log(`${name}: ${sum(all((x) => x.under[k]))} pictures of ${sum(all((x) => x.all))}, ${(sum(all((x) => x.under[k])) / done.length).toFixed(1)} a race, longest ${(Math.max(...all((x) => x.stays[k])) / 60).toFixed(2)} s`));
  console.log(`sheep on the trail with the first bike 20 m away: ${(sum(all((x) => x.sheepOn)) / done.length).toFixed(1)}, from ${Math.min(...all((x) => x.sheepOn))} to ${Math.max(...all((x) => x.sheepOn))}`);
}
