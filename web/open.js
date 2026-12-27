// Opens the WebAssembly, gives it the page's hands, and answers functions that call it. Nothing here knows what the game is.
import { carrier } from './stage.js';

/** Flags of game/world.blood. */
export const BLIND = 1, STEADY = 2, POCKET = 32, AT_ONCE = 1024;

/** Lets the page do what else it has to do, for a moment. A timer would wait four thousandths of a second each time, which is a third of a second for the whole opening. */
const door = new MessageChannel(), outside = [];
door.port1.onmessage = () => outside.shift()?.();
const breath = () => new Promise((next) => { outside.push(next); door.port2.postMessage(0); });

/** `page` carries out what is not drawn: sound, what is kept, and rumble. `name` is what the doors begin with, and `place` the number of the place to begin in. */
export async function open(module, name, { canvas, page, seed, flags = 0, place = 0 }) {
  const write = new TextEncoder();
  /** Who told the card something last. Two places can be on it at once. */
  let last;
  const card = () => { const of = {}, it = carrier(canvas, () => of.e.memory.buffer); return it && Object.assign(it, { of }); };
  /** A place has a copy of the WebAssembly to itself, so that going to another one leaves no holes in its memory. */
  async function born(place, seed, flags, carry = flags & BLIND ? null : card()) {
    const w = { carry }, heap = () => w.e.memory.buffer, copy = (at, long) => new Uint8Array(heap(), at >>> 0, long).slice();
    const env = {
      // A canvas that is given its size again is wiped, even when it is the same.
      page_size: (width, height) => { if (canvas.width !== width) canvas.width = width; if (canvas.height !== height) canvas.height = height; },
      page_hear: (at, long) => page.hear?.(new Float32Array(copy(at, long * 4).buffer)),
      page_music: (track, take, loud, seconds, again, until, held) => page.music?.(track, take, loud, seconds, again, until, held),
      page_keep: (at, long) => page.keep?.(copy(at, long)),
      page_settle: (at, long) => page.settle?.(copy(at, long)),
      page_go: (place) => page.go?.(place),
      page_soon: (place) => page.soon?.(place),
      page_rumble: (heavy, light, long) => page.rumble?.(heavy, light, long),
    };
    for (const it of WebAssembly.Module.imports(module)) if (it.name.startsWith('card_')) env[it.name] = (...a) => { const c = w.carry; if (!c) return 0; if (last !== c) { last = c; c.forget(); } return c.hands[it.name](...a) ?? 0; };
    w.e = (await WebAssembly.instantiate(module, { env })).exports;
    if (carry) carry.of.e = w.e; else flags |= BLIND;
    w.e.__wasm_call_ctors?.();
    const room = w.e.blood_alloc(256, 16) >>> 0, it = w.e[`${name}_start`](seed, flags, place);
    w.call = (what, ...a) => w.e[`${name}_${what}`](it, ...a);
    /** A few bytes, or numbers, in the same room every time. */
    w.lend = (b) => { new Uint8Array(heap(), room, b.byteLength).set(new Uint8Array(b.buffer, b.byteOffset, b.byteLength)); return [room, b.length]; };
    /** Hands over bytes of any length. */
    w.give = (what, b) => { const at = w.e.blood_alloc(b.length, 16) >>> 0; new Uint8Array(heap(), at, b.length).set(b); w.call(what, at, b.length); w.e.blood_free(at, b.length); };
    return w;
  }
  let now = await born(place, seed, flags), next = null;
  if (!now.carry) flags |= BLIND;
  const call = (...a) => now.call(...a), told = (b) => now.lend(typeof b === 'string' ? write.encode(b.slice(0, 64)) : b);
  // Whether the browser has taken the graphics card away, whether everything has to be made again since, and whether something is being made.
  let gone = false, anew = 0, making = false;
  // When the card was taken away, by the page's clock. A driver that had to start again may do so over the same thing, so the second time everything that can be given up is, and after the
  // third within so many milliseconds nobody asks it any more.
  const losses = [], AGAIN = 3, WITHIN = 600000;
  const game = {
    flags, call,
    get card() { return now.carry; },
    /** Set when the card was taken away so often that it is no use to go on. */
    over: false,
    /** How many bytes of memory it has. */
    get memory() { return now.e.memory.buffer.byteLength; },
    /** Makes everything that is seen, a piece at a time, and tells how far along it is. When the card goes away meanwhile it waits, and begins again with the next. */
    async make(tell) {
      making = true;
      for (let done = 0, was; done < 1 || gone || anew; await (done === was || gone ? new Promise((next) => setTimeout(next)) : breath())) if (game.over) throw new Error('The card was taken away again and again.'); else if (!gone) { const again = anew; anew = 0; was = done; done = call('make', again); tell?.(done); }
      making = game.lost = false;
    },
    /** Begins to make another place beside this one, for `go` to find there. `ready` is told when it is done. A place that is not wanted any more is let go. */
    async soon(place, begin, ready) {
      if (next) { next.off = true; next.w?.carry?.wipe(); }
      next = null;
      if (!begin || gone) return;
      const it = next = { place, done: 0, ready, w: null, born: born(place, begin.seed, flags | begin.flags) }, w = await it.born;
      if (it.off) { w.carry?.wipe(); return; }
      w.call('resize', canvas.width, canvas.height); it.w = w;
    },
    /** Goes on making it for a few milliseconds. Whoever calls this draws right after, or half a picture would be seen. */
    work() {
      const it = next, from = performance.now();
      if (!it?.w || it.done >= 1 || gone) return;
      while (it.done < 1 && performance.now() - from < 6) it.done = it.w.call('make', 0);
      if (it.done >= 1) it.ready?.(it.w);
    },
    /** Leaves for another place, which is there already or is made in pieces like the first. `anew` may bring another seed and more flags for it. Nothing may be drawn until then: `lost` says
     *  so, and `going` that it is no accident. Answers whether it was there. */
    async go(place, tell, anew = {}) {
      making = game.lost = game.going = true;
      const it = next?.place === place && !gone ? next : null, old = now;
      if (!it) { game.soon(); if (!gone) old.carry?.wipe(); }
      next = null;
      now = it ? await it.born : await born(place, anew.seed ?? seed, flags | (anew.flags ?? 0), old.carry);
      const there = it?.done >= 1;
      if (it && !gone) old.carry?.wipe();
      call('resize', canvas.width, canvas.height);
      try { await game.make(tell); } finally { game.going = false; }
      return there;
    },
    resize(width, height) { call('resize', width, height); next?.w?.call('resize', width, height); },
    key(code, down) { call('key', ...told(code), down ? 1 : 0); },
    give(what, b) { now.give(what, b); },
    /** Takes up a fixed moment by its name. */
    spot(name) { return call('spot', ...told(name)) === 1; },
    /** Where fingers are on the page, as kit/stage/fingers.blood lists it. */
    touch(list) { call('touch', ...told(new Float32Array(list.slice(0, 64)))); },
    /** Two sticks and the buttons of a controller, or nothing. */
    pad(p) { call('pad', ...told(new Float32Array(p ? [...Array.from({ length: 4 }, (_, i) => p.axes[i] ?? 0), ...Array.from({ length: 17 }, (_, i) => p.buttons[i]?.value ?? 0)] : []))); },
  };
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault(); gone = game.lost = true;
    if (next) next.off = true; next = null;
    const at = performance.now(); losses.push(at);
    game.over = losses.filter((t) => at - t < WITHIN).length >= AGAIN;
  });
  canvas.addEventListener('webglcontextrestored', async () => { if (game.over) return; const carry = card(); if (!carry) return; carry.of.e = now.e; now.carry = carry; gone = false; anew = Math.min(losses.length, 2); if (!making) await game.make().catch((error) => console.warn(error.message)); if (!gone && !game.over) page.remade?.(); });
  return game;
}
