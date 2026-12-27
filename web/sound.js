// Carries the samples Blood makes to the speaker, and tells Blood what there is to hear.

import { recording } from './files.js';
import { music } from './music.js';

/** Runs beside the speaker, on the sound's own clock, with its own copy of the WebAssembly. A slow picture is not heard here. It travels as text, so it uses nothing from outside. */
function speaker() {
  registerProcessor('blood', class extends AudioWorkletProcessor {
    constructor({ processorOptions: { bytes, seed } }) {
      super();
      const module = new WebAssembly.Module(bytes), env = {};
      for (const { name } of WebAssembly.Module.imports(module)) env[name] = () => 0;
      const e = new WebAssembly.Instance(module, { env }).exports, LONG = 128, MOST = 1024;
      e.__wasm_call_ctors?.();
      const at = e.blood_alloc(LONG * 16 + MOST * 4, 16) >>> 0, it = e.sound_start(sampleRate, seed), mixer = e.sound_mixer(sampleRate);
      const right = at + LONG * 4, song = right + LONG * 4, other = song + LONG * 4, told = other + LONG * 4;
      const samples = (where) => new Float32Array(e.memory.buffer, where, LONG);
      const [l, r, inL, inR] = [at, right, song, other].map(samples);
      this.port.onmessage = ({ data }) => { const n = Math.min(data.length, MOST); new Float32Array(e.memory.buffer, told, n).set(data.subarray(0, n)); e.sound_hear(it, told, n); };
      this.fill = (from, to) => {
        e.sound_fill(it, at, LONG, right, LONG);
        if (from.length) {
          inL.set(from[0]);
          inR.set(from[1] ?? from[0]);
          e.sound_add(mixer, at, LONG, right, LONG, song, LONG, other, LONG);
        }
        to[0].set(l); to[1].set(r);
      };
    }
    process([from], [to]) { this.fill(from, to); return true; }
  });
}

export function sound(bytes, seed) {
  let port = null, context = null, output = null;
  const play = music(recording);
  return {
    get context() { return context; },
    /** Browsers allow sound only after a person has touched something. */
    async wake() {
      try {
        if (document.hidden) return;
        if (context) { if (context.state !== 'running') await context.resume(); return; }
        context = new AudioContext({ latencyHint: 'interactive' });
        output = context.createGain();
        // A page opened from a disk may load it from a data address, and not from a blob.
        await context.audioWorklet.addModule(`data:text/javascript,${encodeURIComponent(`(${speaker})()`)}`);
        const node = new AudioWorkletNode(context, 'blood', { outputChannelCount: [2], processorOptions: { bytes, seed } });
        output.connect(node).connect(context.destination);
        port = node.port;
      } catch { /* Sound is optional. */ }
    },
    rest() { context?.suspend().catch(() => {}); },
    music(track, take, loud, seconds, again, until, held) { play(output, track, take, loud, seconds, again, until, held); },
    hear(numbers) { port?.postMessage(numbers); },
  };
}
