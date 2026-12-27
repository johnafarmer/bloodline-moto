import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stand } from '../../tools/browser.mjs';

test('R puts blood over the change of place and leaves the lens clear a second later', async () => {
  const it = await stand({ width: 320, height: 180, flags: 1024, place: 99, soft: !!process.env.SOFT });
  try {
    const seen = await it.page.evaluate(() => {
      const { gl, state } = game.card;
      const frame = (seconds) => game.call('frame', seconds, 1);
      const cover = () => game.call('read', 66);
      game.key('KeyW', true);
      for (let i = 0; i < 300; i++) game.call('frame', 1 / 60, 0);
      frame(0);
      const start = cover();
      game.key('KeyR', true);
      frame(1 / 60);
      game.key('KeyR', false);
      const hit = cover(), moving = game.call('read', 11);
      for (let i = 0; i < 6; i++) frame(1 / 60);
      const red = () => {
        const pixels = new Uint8Array(320 * 180 * 4);
        gl.readPixels(0, 0, 320, 180, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        let ruby = 0;
        for (let i = 0; i < pixels.length; i += 4) if (pixels[i] > 2 * pixels[i + 1] && pixels[i] > 2 * pixels[i + 2]) ruby++;
        return ruby / (pixels.length / 4);
      };
      const middle = cover(), covered = red(), speed = game.call('read', 6);
      for (let i = 0; i < 55; i++) game.call('frame', 1 / 60, 0);
      state.drawn = 0;
      frame(0);
      return { start, hit, middle, covered, speed, clear: red(), end: cover(), seconds: game.call('read', 11) - moving, draws: state.drawn, error: gl.getError() };
    });
    assert.equal(seen.start, 0);
    assert.ok(seen.hit > 0 && seen.middle === 1 && seen.covered > 0.8 && seen.clear < 0.5, JSON.stringify(seen));
    assert.ok(seen.speed > 0 && seen.seconds >= 1 && seen.draws > 10);
    assert.equal(seen.end, 0);
    assert.equal(seen.error, 0);
    assert.deepEqual(it.said, []);
  } finally { await it.close(); }
});
