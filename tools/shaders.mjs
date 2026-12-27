// Compiles every program of the graphics card, those for weak machines too, and says where in Blood each mistake is. `node tools/shaders.mjs [--soft]`
import { home, last, stand } from './browser.mjs';

const { page, said, close } = await stand({ width: 64, height: 64, soft: process.argv.includes('--soft'), pace: true });
try {
  const problems = await page.evaluate(async (last) => { game.call('frame', 1 / 60, 1); if (game.card) await last(); return game.card ? [...game.card.problems] : [{ program: 'page', piece: '', line: 0, what: 'This browser has no WebGL2.' }]; }, await page.evaluateHandle(`(${last})`));
  for (const p of problems) console.error(home(p));
  if (problems.length) process.exitCode = 1; else console.log('Every program compiles.');
  if (!problems.length && said.length) { console.error(said.join('\n')); process.exitCode = 1; }
} finally { await close(); }
