// Takes the picture of a place that is seen past the line of blood while the game is in another one. Again whenever a place looks different at its start. Needs `pnpm build`.
//   node tools/still.mjs --place 1 [--soft]
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';
import { home, stand } from './browser.mjs';

/** The numbers of game/choose_place.blood and game/world_choose.blood. */
const POINTS = 1024, STILL = 512;

const { values: v } = parseArgs({ options: { place: { type: 'string', default: '0' }, out: { type: 'string' }, soft: { type: 'boolean' } } });
// Drawn twice as fine as it is kept.
const out = v.out ?? `web/places/${v.place}.webp`, it = await stand({ width: POINTS, height: POINTS, dpr: 2, soft: v.soft, place: +v.place, flags: STILL });
try {
  const { problems, tilt, data } = await it.page.evaluate((POINTS) => {
    for (let i = 0; i < 60; i++) game.call('frame', 1 / 60, i > 57 ? 1 : 0);
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = POINTS; g.imageSmoothingQuality = 'high'; g.drawImage(document.querySelector('canvas'), 0, 0, POINTS, POINTS);
    return { problems: game.card.problems, tilt: [game.call('read', 47), game.call('read', 9)].map((x) => (x * 57.3).toFixed(1)), data: c.toDataURL('image/webp', 0.86).split(',') };
  }, POINTS);
  for (const p of problems) console.error(home(p));
  if (!data[0].includes('webp')) throw new Error('This browser writes no webp.');
  const b = Buffer.from(data[1], 'base64'); mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, b); console.log(`${out}: ${b.length} bytes. The bike points ${tilt[0]} degrees up and leans ${tilt[1]}: where two places are within a degree or two, it stands on the ground of both.`);
} finally { await it.close(); }
