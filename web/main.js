// The page: opens the game, passes on what the hands do and how much time went by.
import { AT_ONCE, open, POCKET } from './open.js';
import { sound } from './sound.js';
import { bytes } from './files.js';
import { fingers } from './fingers.js';
import { picture } from './still.js';
import { reason, refused, say } from './sorry.js';

/** What is kept for each place. The first one has the plain name. And what the player has chosen, for all of them. */
const KEPT = (place) => (place ? `bloodline-${place}` : 'bloodline');
const CHOSEN = 'bloodline-settings';
const canvas = document.querySelector('canvas'), bar = document.querySelector('#bar'), seed = Math.random() * 2 ** 31 | 0;
say(null);
const pads = () => { try { return [...navigator.getGamepads()].find((p) => p?.connected && p.mapping === 'standard'); } catch { return null; } };
let voice, game, glass, here = 0, went = 0;
const another = () => ({ seed: seed + ++went | 0, flags: AT_ONCE });
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const sendMotion = () => game.call('motion', Number(motion.matches));
const page = {
  hear: (numbers) => voice.hear(numbers),
  music: (track, take, loud, seconds, again, until, held) => voice.music(track, take, loud, seconds, again, until, held),
  keep: (b) => keep(KEPT(here), b),
  settle: (b) => keep(CHOSEN, b),
  remade: () => neighbor(),
  soon: (place) => game.soon(place, place >= 0 && another(), neighbor).catch((error) => console.warn(error.message)),
  // Not from within the call that asks for it.
  go: (place) => { queueMicrotask(() => go(place).then((why) => { if (why) say(why); }, (error) => { console.error(error); say(reason(error)); })); },
  rumble: (strongMagnitude, weakMagnitude, duration) => pads()?.vibrationActuator?.playEffect('dual-rumble', { strongMagnitude, weakMagnitude, duration }).catch(() => {}),
};

/** At most this many real pixels, and at most so many to a point of the page each way. More would cost speed and show little. */
const MOST = 2560 * 1600, DENSE = 2;
function fit() {
  const dense = Math.min(devicePixelRatio, DENSE), w = innerWidth * dense, h = innerHeight * dense, k = Math.min(1, Math.sqrt(MOST / (w * h)));
  game.resize(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
}

/** Keeps bytes under a name, where the browser lets it. */
function keep(name, b) { try { localStorage.setItem(name, btoa(b.reduce((s, c) => s + String.fromCharCode(c), ''))); } catch { /* A browser that keeps nothing. */ } }

/** Hands over what was kept under a name. */
function hand(name, what, to = game) { try { const kept = localStorage.getItem(name); if (kept) to.give(what, Uint8Array.from(atob(kept), (c) => c.charCodeAt(0))); } catch { /* Nothing was kept, or nothing that can be read. */ } }

/** Hands over what is seen and known of the place that could be chosen instead. */
async function neighbor(to = game) { const other = to.call('wants'); if (other >= 0) { hand(KEPT(other), 'best', to); await picture(to, other); } }

/** Makes a place while the bar shows how far along it is: the first one, or later another one. Answers why it cannot be, or nothing. */
async function go(place) {
  const start = performance.now();
  let there = false;
  const tell = (done) => {
    bar.value = done;
    if (done > 0 && done < 1) game.call('opening', done, (performance.now() - start) / 1000);
  };
  tell(0); document.body.append(bar);
  if (place === here) await game.make(tell); else { here = place; there = await game.go(place, tell, another()); glass.again(); }
  // The bar goes when the page can listen, and not before.
  const why = refused(game.card);
  hand(CHOSEN, 'settings');
  hand(KEPT(place), 'kept');
  if (!there) await neighbor();
  sendMotion();
  bar.remove();
  return why;
}

/** Opens everything. Answers why it cannot be, or nothing. */
async function begin() {
  const wasm = await bytes();
  voice = sound(wasm, seed);
  game = await open(await WebAssembly.compile(wasm), 'line', { canvas, page, seed, flags: matchMedia('(hover: none) and (pointer: coarse)').matches ? POCKET : 0 });
  if (!game.card) return canvas.getContext('webgl2') ? 'card' : 'draw';
  fit(); addEventListener('resize', fit);
  return go(here);
}
const why = await begin().catch((error) => { console.error(error); return game?.over ? 'again' : reason(error); });
bar.remove();
if (why) say(why); else play();

function play() {
  motion.addEventListener('change', sendMotion);
  addEventListener('keydown', (e) => { if (e.metaKey || e.altKey) return; if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault(); voice.wake(); if (!e.repeat) game.key(e.code, true); });
  addEventListener('keyup', (e) => game.key(e.code, false));
  addEventListener('pointerdown', () => voice.wake());
  // A phone counts a touch as one only when it lifts. Then there may be sound, and the whole screen where a phone gives it: asked for until it was given once, and never again.
  let whole = !document.documentElement.requestFullscreen || !matchMedia('(pointer: coarse)').matches;
  glass = fingers(canvas, document.querySelector('#edge'), (list) => game.touch(list), () => {
    voice.wake();
    if (!whole && !document.fullscreenElement) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => { whole = true; }, () => {});
  });
  for (const what of ['pointermove', 'pointerup']) canvas.addEventListener(what, (e) => {
    if (e.pointerType === 'mouse' && (what === 'pointermove' || e.button === 0)) game.call('mouse', e.clientX, e.clientY, Number(what === 'pointerup'));
  });
  const away = () => { glass.gone(); game.call('away'); };
  addEventListener('blur', away);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { away(); voice.rest(); } else if (voice.context) voice.wake(); });

  /** A card that is away longer than this many seconds may not come back by itself. */
  const PATIENCE = 6;
  let last = performance.now(), missing = 0;
  function frame(now) {
    const seconds = Math.max(0, now - last) / 1000, pad = pads(), was = missing;
    last = now;
    if (pad?.buttons.some((b) => b.pressed)) voice.wake();
    game.pad(pad);
    // On the way to another place no time goes by: its countdown begins when there is something to see. And nobody rides blind: when the card is taken away the world stands still.
    game.work();
    if (game.lost && !game.going) game.call('away'); else game.call('frame', game.going ? 0 : seconds, game.lost ? 0 : 1);
    missing = game.lost && !game.going ? missing + Math.min(seconds, 1) : 0;
    if (missing > PATIENCE !== was > PATIENCE) say(missing > PATIENCE ? 'lost' : null);
  }
  requestAnimationFrame(function next(now) {
    if (game.over) { voice.rest(); say('again'); return; }
    try { frame(now); } catch (error) { console.error(error); voice.rest(); say('stopped'); return; }
    requestAnimationFrame(next);
  });
}
