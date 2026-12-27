import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { tracks } from '../tools/pack.mjs';
import { music } from '../web/music.js';

// A speaker we can move forward a piece at a time, without waiting five minutes.
function speaker() {
  const sources = [], gain = { cancelScheduledValues() {}, setValueAtTime() { return this; }, linearRampToValueAtTime() {} };
  const context = {
    currentTime: 0,
    createGain: () => ({ gain, connect() {} }),
    createBufferSource: () => ({
      connect(to) { return to; },
      start(at, skip, length) { sources.push({ source: this, at, skip, length, end: at + length }); },
      stop(at) { this.stopAt = at; },
    }),
    decodeAudioData: async (bytes) => {
      if (!bytes) throw new Error('unreadable');
      return { duration: bytes / 336 * 0.024 };
    },
  };
  return { context, sources };
}

test('absent and broken songs leave the page quiet', async () => {
  assert.equal(tracks([]), '');
  assert.equal(tracks([[0, Buffer.from('broken')]]), '');
  for (const load of [async () => [], async () => { throw new Error('absent'); }, async () => [() => null]]) {
    const out = speaker(), play = music(load);
    play(null, 0, 0, 0);
    play(out, 0, 1, 0.2);
    await setImmediate();
    assert.equal(out.sources.length, 0);
  }
});

test('a minute on pause at twenty seconds holds the exact sample, including across a loop', async () => {
  for (const second of [20, 168.38, 289]) {
    const out = speaker();
    const play = music(async () => Array.from({ length: 42 }, (_, i) => () => (i ? 185 : 180) * 336));
    const tell = (held) => play(out, 0, 1, held ? 0 : 0.6, held ? 0.12 : 0.025, 149.205, 168.405, held ? 0.1 : 0);
    tell(false);
    await setImmediate();
    while (out.sources[0].end <= second) {
      out.context.currentTime = out.sources[0].end;
      out.sources.shift().source.onended();
      await setImmediate();
    }
    out.context.currentTime = second;
    const playing = out.sources.filter((s) => s.at <= second).at(-1);
    tell(true);
    for (const { source } of out.sources) assert.equal(source.stopAt, second + 0.12);
    out.sources.length = 0;
    out.context.currentTime += 60;
    tell(true);
    await setImmediate();
    assert.equal(out.sources.length, 0);
    tell(false);
    await setImmediate();
    const resumed = out.sources.filter((s) => s.at <= out.context.currentTime).at(-1);
    assert.equal(resumed.source.buffer, playing.source.buffer);
    assert.ok(Math.abs(resumed.skip - (playing.skip + second - playing.at)) < 1 / 48000);
    assert.equal(resumed.at, second + 60);
  }
});

test('two pieces cover a five-minute ride and cross once per turn, always at the same beat', async () => {
  const out = speaker(), turns = [];
  const play = music(async () => Array.from({ length: 42 }, (_, i) => () => (i ? 185 : 180) * 336));
  play(out, 0, 0, 0);
  await setImmediate();
  assert.equal(out.sources.length, 0);
  play(out, 0, 1, 0.2, 0.025, 149.205, 168.405);
  while (out.context.currentTime < 300) {
    await setImmediate();
    assert.equal(out.sources.length, 2);
    const [a, b] = out.sources;
    assert.ok(a.skip >= 0 && a.length > 0 && a.skip + a.length <= a.source.buffer.duration + 1e-6);
    if (b.at < a.end) {
      assert.ok(Math.abs(a.end - b.at - 0.032) < 1e-6);
      if (b.at < 300) turns.push(b.at);
    } else assert.equal(b.at, a.end);
    out.context.currentTime = a.end;
    out.sources.shift().source.onended();
  }
  assert.equal(turns.length, 7);
  turns.forEach((t, i) => assert.ok(Math.abs(t + 0.04 - 168.405 - i * 19.2) < 1e-6));
});
