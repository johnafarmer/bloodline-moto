// The WebAssembly of the packed page: squeezed, and written into the page itself as letters.
const letters = (id) => { const it = document.querySelector(id); return it && Uint8Array.from(atob(it.textContent), (c) => c.charCodeAt(0)); };
export async function bytes() {
  return new Uint8Array(await new Response(new Blob([letters('#blood')]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
}
/** The picture of a place, or nothing where there is none. */
export const still = async (place) => { const b = letters(`#place-${place}`); return b && new Blob([b], { type: 'image/webp' }); };

/** The title can be up before the end of the page arrives. */
export async function recording(n) {
  async function part(i) {
    const tag = () => document.getElementById(`music-${n}-${i}`);
    // The following node proves even the closing tag has arrived. Do not wait for the other songs.
    const ready = () => document.readyState !== 'loading' || tag()?.nextSibling;
    if (!ready()) await new Promise((done) => {
      const check = () => {
        if (!ready()) return;
        observer.disconnect();
        document.removeEventListener('readystatechange', check);
        done();
      };
      const observer = new MutationObserver(check);
      observer.observe(document.body, { childList: true });
      document.addEventListener('readystatechange', check);
    });
    return tag();
  }
  const first = await part(0);
  return Array.from({ length: Number(first?.dataset.parts) }, (_, i) => async () => {
    const text = (await part(i)).textContent;
    if (Uint8Array.fromBase64) return Uint8Array.fromBase64(text).buffer;
    const raw = atob(text), b = new Uint8Array(raw.length);
    for (let j = 0; j < raw.length; j++) b[j] = raw.charCodeAt(j);
    return b.buffer;
  });
}
