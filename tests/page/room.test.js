// Nobody rides through anybody: how near bodies and bikes come over 24 whole races, for three riders made of rules who steer round nobody. Needs `pnpm build`.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { races } from '../../tools/chase.mjs';

test('two bikes never share a place', async () => {
  const all = (await races({ many: 8, from: 301 })).map(([rider, x]) => ({ rider, ...x })), least = (k) => Math.min(...all.map((x) => x[k]));
  console.log(`${all.length} races: ${least('near').toFixed(2)} m to you, ${least('among').toFixed(2)} m among the five, ${all.reduce((s, x) => s + x.falls, 0)} falls`);
  assert.equal(all.length, 24);
  for (const x of all) {
    assert.ok(x.near > 0.3, `${x.near} m between you and somebody, ${x.rider} ${x.seed}`);
    assert.ok(x.among > 0, `two of the five in each other, ${x.rider} ${x.seed}`);
    assert.ok(x.amongs[2] < 60, `two of the five side by side for ${x.amongs[2] / 60} s, ${x.rider} ${x.seed}`);
  }
  assert.ok(all.reduce((s, x) => s + x.falls, 0) <= 8, 'nobody is knocked off by the others');
});

test('no head slides by under your arm, nobody is in your front wheel, and the race is alive', async () => {
  const all = (await races({ many: 8, from: 401 })).map(([, x]) => x), sum = (f) => all.reduce((s, x) => s + f(x), 0), mean = (f) => sum(f) / all.length;
  const longest = Math.max(...all.map((x) => x.stays[0])) / 60, courses = new Set(all.map((x) => x.course)).size;
  console.log(`${all.length} races: ${mean((x) => x.under[0]).toFixed(1)} wide pictures a race, ${mean((x) => x.under[1]).toFixed(1)} tall ones, ${mean((x) => Math.max(x.under[3], x.under[4])).toFixed(1)} in the wheel, at most ${longest.toFixed(2)} s; you pass ${mean((x) => x.passed).toFixed(1)}, passed ${mean((x) => x.back).toFixed(1)}, place up ${mean((x) => x.up).toFixed(1)} and down ${mean((x) => x.down).toFixed(1)}, ${courses} courses`);
  assert.ok(mean((x) => x.under[0]) < 5 && mean((x) => x.under[1]) < 2 && longest < 0.7);
  assert.ok(mean((x) => Math.max(x.under[3], x.under[4])) < 5);
  assert.ok(mean((x) => x.passed) > 2.5 && mean((x) => x.back) > 1);
  assert.ok(mean((x) => x.up) > 6 && mean((x) => x.down) > 2.5 && courses > 12);
  assert.ok(mean((x) => x.sheepOn) > 6, 'the line of sheep goes on crossing');
});
