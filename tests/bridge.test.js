// What can be known without a browser: the numbers both sides of the bridge use are the same ones.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), js = read('web/stage.js'), blood = ['stage', 'list'].map((f) => read(`kit/stage/${f}.blood`)).join('\n');
const number = (name) => Number(blood.match(new RegExp(`const ${name}: u32 = (\\d+)`))?.[1]);

test('the page knows every flag by the number Blood gives it', () => {
  for (const [, names, values] of js.matchAll(/const \[([A-Z0-9, ]+)\] = \[([\d, ]+)\]/g)) names.split(', ').forEach((name, i) => assert.equal(Number(values.split(', ')[i]), number(name), name));
  const kinds = { F32: 'F32', F16: 'F16', U8N: 'U8_NORMAL', I8N: 'I8_NORMAL', I16N: 'I16_NORMAL', U16N: 'U16_NORMAL', U32: 'U32', U16: 'U16', U8: 'U8', TENS: 'TENS' };
  js.match(/const \[(F32.*?)\] = Array\(10\)/)[1].split(', ').forEach((name, i) => assert.equal(i, number(kinds[name]), name));
});

test('the page carries out everything Blood can ask for', () => {
  const all = js + read('web/open.js');
  for (const [, name] of blood.matchAll(/= "((?:card|page)_\w+)"/g)) assert.ok(all.includes(name), name);
});

test('the graphics card makes the land from the same chance as the wheels feel', () => {
  // The shifts and numbers of a function, in the order in which they are used, up to the last shift by 16.
  const steps = (f, begin) => { const inside = read(f).split(begin)[1].replace(/^.*?\{/s, ''); return inside.slice(0, inside.indexOf('>> 16')).match(/(?<![iu\d])\d{2,}/g).join(' '); };
  assert.equal(steps('game/land_grain.blood', ' corner('), steps('game/land_field.blood', ' corner('));
  assert.equal(steps('game/land_grain.blood', ' hash('), steps('game/land_field.blood', ' hash('));
});

test('the page never learns what the game is', () => {
  for (const f of readdirSync(new URL('../web/', import.meta.url)).filter((f) => f.endsWith('.js') && !['main.js'].includes(f))) assert.doesNotMatch(read(`web/${f}`), /bike|motor|rider|trail|city|race|sheep/i, f);
});
