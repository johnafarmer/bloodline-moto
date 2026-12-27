// Pictures and films of the game on a phone, with the thumbs that hold it drawn faintly over them. Everything is simulated in a desktop browser. Films need FFmpeg.
//   node tools/phone.mjs --moment upright --size 844x390@3 --out out/a.png
//   node tools/phone.mjs --film 20 --from 0 --size 844x390@2 --out out/a.mp4
// `--size 1672x941 --desk` takes them as on a desk, with keys. `--place` is the number of a place, as in game/place.blood.
// `--film 8 --choose` films how a trail is chosen, with keys.
// The moments: `title`, `start` with what thumbs are told, `upright`, `lean`, `jump`, `paused`, `done`, and where there are two trails `left`, `right` and `between` while one is chosen.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';
import { home, stand } from './browser.mjs';

const { values: v } = parseArgs({ options: { moment: { type: 'string', default: 'upright' }, film: { type: 'string', default: '0' }, from: { type: 'string', default: '0' }, size: { type: 'string', default: '844x390@3' }, seed: { type: 'string', default: '7' }, out: { type: 'string', default: 'out/phone.png' }, place: { type: 'string', default: '0' }, desk: { type: 'boolean' }, choose: { type: 'boolean' }, flags: { type: 'string', default: '0' }, soft: { type: 'boolean' } } });
const [, width, height, dpr = '1'] = v.size.match(/^(\d+)x(\d+)(?:@([\d.]+))?$/), film = +v.film, byRules = !v.choose && (film || ['upright', 'lean', 'jump', 'done'].includes(v.moment)), AUTO = 4, THUMBS = 64;
/** What a phone with a notch keeps for itself: top, right, bottom, left. */
const page = [+width, +height, ...(v.desk ? [0, 0, 0, 0] : +width > +height ? [0, 47, 21, 47] : [47, 0, 34, 0]), v.desk ? 0 : 1, ...(v.choose ? [1] : [])];
const it = await stand({ width: +width, height: +height, dpr: +dpr, soft: v.soft, seed: +v.seed, place: +v.place, flags: +v.flags + (byRules ? AUTO + THUMBS : 0) });
try {
  const found = await it.page.evaluate(([page, dpr, moment, from]) => {
    game.touch(page.slice(0, 7));
    const sheet = document.createElement('canvas'), g = sheet.getContext('2d'), canvas = document.querySelector('canvas'), read = window.read = (n) => game.call('read', n);
    sheet.width = canvas.width; sheet.height = canvas.height;
    const step = (n = 1) => { for (let i = 0; i < n; i++) game.call('frame', 1 / 60, 0); }, until = (is, most = 40000) => { for (let i = 0; i < most; i++) { if (is()) return true; step(); } return false; };
    /** Draws the game and over it each thumb: where it presses, and faintly how far it covers the glass on its way to the hand. */
    let at = 0;
    window.shot = (seconds, kind, how) => {
      for (const [when, key] of window.keys ?? []) if (when === at) { game.key(key, true); game.call('frame', 0, 0); } else if (when === at - 6) game.key(key, false);
      at++;
      game.call('frame', seconds, 1); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(canvas, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const [x, y, right] of read(10) < 3 ? [[read(39), read(40), 0], [read(41), read(42), 1]] : []) {
        if (x <= 0) continue;
        const wide = page[0] > page[1], hx = right ? page[0] + (wide ? 70 : 40) : (wide ? -70 : -40), hy = y + (wide ? 120 : 130), a = Math.atan2(hy - y, hx - x), n = [-Math.sin(a), Math.cos(a)];
        g.beginPath(); g.arc(x, y, 23, a + Math.PI / 2, a - Math.PI / 2); g.lineTo(hx - n[0] * 34, hy - n[1] * 34); g.lineTo(hx + n[0] * 34, hy + n[1] * 34); g.closePath();
        g.fillStyle = 'rgba(255,240,228,.16)'; g.fill(); g.strokeStyle = 'rgba(255,240,228,.38)'; g.lineWidth = 1; g.stroke();
        g.beginPath(); g.ellipse(x, y, 17, 20, a + Math.PI / 2, 0, 7); g.fillStyle = 'rgba(255,240,228,.34)'; g.fill();
      }
      return sheet.toDataURL(kind, how).split(',')[1];
    };
    const ahead = () => Math.min(...[0, 1, 2, 3, 4].map((k) => read(100 + k * 10) - read(4)).filter((d) => d > 5));
    const begin = () => { game.touch([...page, 1, 20, 20, 30]); step(); game.touch(page); step(); };
    const both = (up) => { const y = page[1] * 0.8; game.touch([...page, 2, page[0] * 0.16, y, 30, 3, page[0] * 0.84, y - up, 30]); };
    if (moment === 'title') { step(200); return true; }
    if (moment === 'film' && page[7]) { step(200); window.keys = [[60, 'ArrowRight'], [200, 'ArrowLeft'], [340, 'ArrowRight']]; return true; }
    if (moment === 'left' || moment === 'right' || moment === 'between') {
      const press = (key) => { game.key(key, true); step(); game.key(key, false); }, push = (by) => { const [w, h] = page; game.touch([...page, 9, w / 2, h * 0.6, 30]); step(3); game.touch([...page, 9, w / 2 + by, h * 0.6, 30]); step(3); game.touch(page); step(); };
      step(240); if (page[6]) push(moment === 'left' ? 120 : -120); else press(moment === 'left' ? 'ArrowLeft' : 'ArrowRight');
      step(moment === 'between' ? 9 : 240); return true;
    }
    if (moment === 'start') { begin(); step(76); return true; }
    if (moment === 'paused') {
      begin(); both(0); step(200); both(40); step(200); game.touch(page); step(180); return read(44) === 1;
    }
    if (from && !until(() => read(4) >= from)) return false;
    if (moment === 'upright') return until(() => Math.abs(read(9)) < 0.05 && read(6) > 14 && ahead() < 24 && read(36) > 0.3);
    if (moment === 'lean') return until(() => Math.abs(read(9)) > 0.56 && read(6) > 11 && ahead() < 25 && Math.abs(read(35)) > 0.7);
    if (moment === 'jump') { let was = read(1), up = 0; return until(() => { const y = read(1); up = y > was + 0.02 ? up + 1 : 0; was = y; return up > 14 && read(4) > 300; }); }
    if (moment === 'done') { const ok = until(() => read(10) === 3); step(170); return ok; }
    return true;
  }, [page, +dpr, film ? 'film' : v.moment, +v.from]);
  if (!found) throw new Error(`No ${v.moment} after ${v.from} m.`);
  mkdirSync(dirname(v.out), { recursive: true });
  if (film) {
    const to = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', '60', '-i', '-', '-vf', 'crop=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-crf', '20', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', v.out], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = 0; i < film * 60; i++) if (!to.stdin.write(Buffer.from(await it.page.evaluate(() => shot(1 / 60, 'image/jpeg', 0.94)), 'base64'))) await once(to.stdin, 'drain');
    to.stdin.end(); await once(to, 'close');
  } else {
    // Twice: how the eye moves is known from the second picture on.
    await it.page.evaluate(() => shot(1 / 60, 'image/jpeg', 0.5));
    writeFileSync(v.out, Buffer.from(await it.page.evaluate(() => shot(1 / 60, 'image/png')), 'base64'));
  }
  const { problems, at } = await it.page.evaluate(() => ({ problems: game.card.problems, at: [4, 6, 9].map(read) }));
  for (const p of problems) console.error(home(p));
  for (const s of it.said) console.error('page:', s);
  console.log(`${v.out}: ${at[0].toFixed(0)} m along, ${(at[1] * 3.6).toFixed(0)} km/h, leaning ${at[2].toFixed(2)}`);
} finally { await it.close(); }
