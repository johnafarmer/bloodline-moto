// Where the WebAssembly and the pictures of places come from while working on them. The packed page has its own way.
import { pieces } from './music.js';
export const bytes = async () => new Uint8Array(await (await fetch('bloodline.wasm')).arrayBuffer());
/** The picture of a place, or nothing where there is none. */
export const still = async (place) => { const got = await fetch(`places/${place}.webp`); return got.ok ? got.blob() : null; };

/** Only the two pieces at the speaker are ever unpacked. */
export async function recording(n) {
  const got = await fetch(`music/${n}.mp3`);
  if (!got.ok) return [];
  return pieces(new Uint8Array(await got.arrayBuffer())).map((part) => () => part.slice().buffer);
}
