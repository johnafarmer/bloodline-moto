// Fixed-rate MP3, 336 bytes per 24 ms. Give the decoder five earlier frames to settle at each cut.
// It can read anywhere because the encoder borrows no bits from another frame.
const FRAME = 336, BLOCK = 180, LEAD = 5, TIME = 0.024, DELAY = 1105 / 48000;

export function pieces(bytes) {
  const count = bytes.length / FRAME;
  if (!Number.isInteger(count) || count < LEAD * 2) return [];
  for (let i = 0; i < bytes.length; i += FRAME) {
    if (bytes[i] !== 255 || bytes[i + 1] !== 251 || bytes[i + 2] !== 132 || bytes[i + 4] || bytes[i + 5] & 128) return [];
  }
  const all = [];
  for (let i = 0; i < count; i += BLOCK) {
    // Keep a short tail together with the piece before it.
    const end = count - i < BLOCK + 50 ? count : i + BLOCK;
    all.push(bytes.subarray(Math.max(0, i - LEAD) * FRAME, end * FRAME));
    if (end === count) break;
  }
  return all;
}

function ramp(gain, level, now, seconds) {
  const from = gain.value;
  gain.cancelScheduledValues(now);
  gain.setValueAtTime(from, now).linearRampToValueAtTime(level, now + seconds);
}

// Keep one piece playing and one ready. Both use the speaker's clock, even across a slow picture.
async function fill(p) {
  if (p.busy) return;
  p.busy = true;
  try {
    const { context, sources, output, again, until } = p;
    const parts = await p.file;
    if (!parts?.length) return;
    while (!p.off && sources.size < 2) {
      const i = p.index;
      const buffer = await (p.first ?? context.decodeAudioData(await parts[i]()));
      p.first = p.next;
      p.next = null;
      if (p.off || !buffer) return;
      const first = i * BLOCK * TIME, lead = i ? LEAD * TIME : 0;
      const limit = first + buffer.duration - lead;
      // Cross over just before the beat. Only the incoming downbeat sounds.
      const last = i === parts.length - 1, overlap = 0.032;
      const marked = until > 0 && until + DELAY <= limit;
      const turn = marked || last;
      const to = marked ? until + DELAY - 0.008 : limit - (last ? TIME : 0);
      const length = to - p.from, at = Math.max(p.when, context.currentTime), end = at + length;
      const source = context.createBufferSource(), edge = context.createGain();
      source.buffer = buffer;
      source.connect(edge).connect(output);
      if (p.fade) edge.gain.setValueAtTime(0, at).linearRampToValueAtTime(1, at + p.fade);
      if (turn) edge.gain.setValueAtTime(1, end - overlap).linearRampToValueAtTime(0, end);
      source.start(at, lead + p.from - first, length);
      sources.set(source, { index: i, from: p.from, at, end });
      source.onended = () => { sources.delete(source); if (!p.off) fill(p); };
      p.when = end - (turn ? overlap : 0);
      p.from = turn ? DELAY + (marked ? again - 0.008 - overlap : 0) : to;
      p.index = turn ? Math.floor(p.from / (BLOCK * TIME)) : i + 1;
      p.fade = turn ? overlap : 0;
    }
  } catch { /* Missing or unreadable recordings leave the rest of the sound alone. */ }
  finally { p.busy = false; }
}

// Keep the sample at the press, before the fade. During a crossfade the incoming piece goes on.
function hold(p, now, resume) {
  let mark = { index: p.index, from: p.from, first: p.first };
  for (const [source, { index, from, at, end }] of p.sources) {
    if (at <= now && now < end) mark = { index, from: from + (now - at), first: source.buffer };
    if (at > now) mark.next = source.buffer;
  }
  return { ...mark, resume };
}

export function music(load) {
  let track, take, file, first, playing, level, mark;
  return (to, number, run, loud, seconds, again, until, held) => {
    const context = to?.context;
    const changed = number !== track || run !== take;
    if (playing && (held || changed)) {
      const now = context.currentTime;
      if (held) mark = hold(playing, now, held);
      playing.off = true;
      ramp(playing.output.gain, 0, now, seconds);
      for (const source of playing.sources.keys()) source.stop(now + seconds);
      playing = null;
    }
    if (changed) {
      mark = null;
      if (number !== track) {
        file = load(number).catch(() => null);
        first = null;
      }
      track = number;
      take = run;
    }
    if (!context || held) return;
    if (!playing) {
      // The first user gesture unlocks the speaker. Get the first piece ready while it is still quiet.
      if (!mark) first ??= file.then(async (parts) => parts?.length ? context.decodeAudioData(await parts[0]()) : null).catch(() => null);
      if (!take) return;
      const output = context.createGain();
      level = loud;
      output.gain.value = mark ? 0 : loud;
      if (mark) ramp(output.gain, loud, context.currentTime, mark.resume);
      output.connect(to);
      playing = { output, context, sources: new Map(), file, first, again, until, index: 0, from: DELAY, when: 0, fade: 0.004, ...mark };
      mark = null;
      first = null;
      fill(playing);
    }
    if (loud !== level) {
      ramp(playing.output.gain, loud, context.currentTime, seconds);
      level = loud;
    }
  };
}
