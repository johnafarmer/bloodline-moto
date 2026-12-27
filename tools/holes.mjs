// Look through the eye that actually drew the picture, before streaks and lettering.
//   SOFT=1 node tools/holes.mjs --from 1100 --to 1220 --step 4 [--place 1] [--crude] [--pace 9] [--view 2]
//   node tools/holes.mjs --at x,y,z,yaw,pitch --size 390x844
import { parseArgs } from 'node:util';
import { scene, stand } from './browser.mjs';
import { CRUDE } from './player.mjs';

const { values: v } = parseArgs({ options: {
  ...Object.fromEntries(['place', 'seed', 'from', 'to', 'step', 'size', 'pace', 'view', 'at'].map(k => [k, { type: 'string' }])),
  crude: { type: 'boolean' },
} });
const [width, height] = (v.size ?? '640x360').split('x').map(Number);
const step = Number(v.step ?? 4), pace = Number(v.pace ?? 0);
if (!(step > 0) || !(pace >= 0 && pace <= 9 && Number.isInteger(pace))) throw Error('Expected a positive step in meters and a pace from 0 to 9.');
const eye = v.at?.split(',').map(Number);
if (eye && (eye.length !== 5 || !eye.every(Number.isFinite))) throw Error('Expected --at x,y,z,yaw,pitch');
const { page, close, said } = await stand({ width, height, soft: !!process.env.SOFT, seed: Number(v.seed ?? 7), place: Number(v.place ?? 0), flags: v.at ? 0 : 4 | (v.crude ? CRUDE : 0), pace: pace > 0 });
try {
  const result = await page.evaluate(async ({ v, step, pace, eye, picture }) => {
    const { hands } = game.card, read = n => game.call('read', n);
    const wait = async () => { while (hands.card_behind()) await new Promise(resolve => setTimeout(resolve, 1)); };
    if (v.view) game.give('settings', [66, 83, 1, read(60), read(61), +v.view, read(63)]);
    const level = () => Math.round((1 - read(21)) * 10) < 4 ? Math.round((1 - read(21)) * 10) : 4 + read(33);
    // Let pace itself take each step. After that, advance without drawing and ask for each picture with no time elapsed.
    for (let i = 0; i < 3000 && (level() < pace || read(34)); i++) { await wait(); game.call('frame', 0.05, 1); }
    if (level() !== pace || read(34)) throw Error('Could not reach the requested detail');
    if (eye) game.call('look', ...eye);
    const until = Number(v.to ?? read(18)), start = Number(v.from ?? 0);
    if (!(until >= start && start >= 0)) throw Error('Expected a range along the trail');
    const result = { frames: 0, rays: 0, holes: 0, worst: null, pairs: 0, change: null, jumps: 0, places: [] };
    const tolerance = distance => 0.12 + distance * 0.005;

    // The four adjacent depths in the other picture bracket the same map point.
    // Intersect a vertical line there with a triangle of those samples. Skip silhouettes.
    function height({ m, w, h, ray, at }, x, y, z) {
      const row = k => (x-m[16])*m[k] + (y-m[17])*m[k+4] + (z-m[18])*m[k+8], ahead = row(3);
      if (ahead <= 0) return;
      const i = Math.floor((1+row(0)/ahead)*w/2-0.5), j = Math.floor((1+row(1)/ahead)*h/2-0.5);
      if (i < 0 || j < 0 || i+1 >= w || j+1 >= h) return;
      const points = [];
      for (const [a,b] of [[i,j],[i+1,j],[i,j+1],[i+1,j+1]]) {
        const d = at(a,b);
        if (!d || Math.abs(d - Math.hypot(x-m[16],y-m[17],z-m[18])) > 0.1*d) return;
        const [u,v,r] = ray(a,b);
        points.push([m[16]+u*d-x, m[17]+v*d, m[18]+r*d-z]);
      }
      const cross = (a,b) => a[0]*b[2] - b[0]*a[2];
      for (const a of [points[0],points[3]]) {
        const b = points[1], c = points[2], u = cross(b,c), v = cross(c,a), t = cross(a,b), sum = u+v+t;
        if (sum && Math.min(u/sum,v/sum,t/sum) >= 0) return (a[1]*u+b[1]*v+c[1]*t)/sum;
      }
    }

    // Within a meter or two it goes up or down by half of that. All of Utah beside the trail is rock.
    const rock = (x, z) => { const y = game.call('ground', x, z, 0); return [1,2].some(far => [[1,0],[-1,0],[0,1],[0,-1]].some(([a,b]) => Math.abs(game.call('ground', x+a*far, z+b*far, 0) - y) > 0.5*far)); };
    let prior, next = start, complete = false;
    for (let frame = 0; frame < 36000; frame++) {
      if (!v.at && read(4) < next && read(10) !== 3) { game.call('frame', 1/60, 0); continue; }
      await wait();
      const p = picture(), { w,h,m,at,ray } = p, along = read(4);
      const { holes, jumps } = result;
      result.frames++;
      for (let j = 1; j < h-1; j += Math.max(1, Math.floor(h/20))) for (let i = 1; i < w-1; i += Math.max(1,Math.floor(w/36))) {
        const [dx,dy,dz] = ray(i,j), d = at(i,j);
        // Where an edge mixes two distances, take the nearer one.
        const end = Math.min(d, at(i-1,j), at(i+1,j), at(i,j-1), at(i,j+1), 140);
        if (end < 1) continue;
        result.rays++;
        for (let r = 1; r < end-0.12; r += Math.max(0.25, 0.075*r)) {
          const x = m[16]+dx*r, z = m[18]+dz*r, below = game.call('ground', x, z, 0) - m[17] - dy*r;
          // Wheels feel loose stones. Standing rock beside the riding surface has niches and an outline of its own, and the map knows only how high it is.
          if (below <= tolerance(r)) continue;
          const edge = game.call('ground', x, z, 1);
          if (edge > 0 && (below < 0.5 + r*0.02 || edge > 0.55 && (+v.place === 1 || rock(x, z)))) continue;
          result.holes++;
          if (!result.worst || below > result.worst.below) result.worst = { along, i, j, x, z, edge, r, d, below };
          break;
        }
        if (!prior || d > 120 || d > end*1.1) continue;
        const x = m[16]+dx*d, y = m[17]+dy*d, z = m[18]+dz*d;
        if (game.call('ground',x,z,1) > 0) continue;
        const other = height(prior, x,y,z);
        if (other === undefined) continue;
        const ground = game.call('ground',x,z,0);
        if (Math.max(y,other) > ground + 0.15) continue;
        const moved = Math.abs(other-y);
        result.pairs++;
        // The farther picture has coarser samples. Give it the same room as the ground check.
        const was = Math.hypot(x-prior.m[16], other-prior.m[17], z-prior.m[18]);
        if (moved > tolerance(Math.max(was, d))) result.jumps++;
        if (!result.change || moved > result.change.moved) result.change = { along, x, z, d, moved };
      }
      // One or two rays in a picture are the crooked edge of a rock. A hole is wider than that.
      if (result.holes > holes + 2 || result.jumps > jumps) result.places.push({ along, holes: result.holes-holes, jumps: result.jumps-jumps });
      prior = p;
      if (eye || along >= until || read(10) === 3) { complete = true; break; }
      next = Math.min(until, along + step);
    }
    if (!result.frames || !result.rays || game.card.problems.length) throw Error('No usable depth samples');
    return { ...result, complete, end: read(4) };
  }, { v, step, pace, eye, picture: await page.evaluateHandle(scene) });
  console.dir({ ...v, ...result }, { maxArrayLength: null });
  if (said.length) console.error(said.join('\n'));
  if (!result.complete || result.places.length || said.length) process.exitCode = 1;
} finally { await close(); }
