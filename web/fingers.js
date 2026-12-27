// Passes on where fingers are on the glass, and keeps the browser's own gestures out of the way. What they mean is for others to say.

/** Calls `tell` with the numbers kit/stage/fingers.blood asks for, whenever a finger moves or the page changes its shape, and `lifted` when one has left. `edge` is an element as thick as what is to be kept clear. */
export function fingers(canvas, edge, tell, lifted) {
  const down = new Map();
  const send = () => {
    const s = getComputedStyle(edge), kept = [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map((x) => parseFloat(x) || 0);
    tell([innerWidth, innerHeight, ...kept, matchMedia('(pointer: coarse)').matches ? 1 : 0, ...[...down.values()].slice(0, 6).flat()]);
  };
  const lay = (e) => { down.set(e.pointerId, [e.pointerId & 0xffff, e.clientX, e.clientY, Math.max(e.width, e.height) || 0]); };
  canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; lay(e); send(); });
  // A finger belongs to what it landed on, wherever it goes from there.
  canvas.addEventListener('pointermove', (e) => { if (down.has(e.pointerId)) { lay(e); send(); } });
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(end, (e) => { if (!down.delete(e.pointerId)) return; send(); if (end === 'pointerup') lifted(); });
  // Scrolling, zooming, the swipe back from the edge, the magnifier. A menu only where a finger was held: a mouse may have its own.
  for (const what of ['touchstart', 'touchmove', 'touchend', 'gesturestart', 'gesturechange']) canvas.addEventListener(what, (e) => e.preventDefault(), { passive: false });
  canvas.addEventListener('contextmenu', (e) => { if (down.size || e.pointerType === 'touch') e.preventDefault(); });
  addEventListener('resize', send);
  send();
  return { gone() { down.clear(); send(); }, again: send };
}
