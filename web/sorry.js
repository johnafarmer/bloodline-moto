// Says in plain words that the game cannot run here, and what to do. It needs no graphics card: the words stand in the page and are only filled in.

/** For each reason: what is missing, and what to do. The words for `old` stand in index.html, because a browser that old may never read this file. */
const WORDS = {
  draw: ['This browser cannot draw the game.', 'Turn on graphics acceleration in its settings, or try another browser.'],
  card: ['The graphics card in this device cannot draw the game.', 'Try another browser first, and then a newer device.'],
  program: ['Part of the picture could not be made here.', 'Update this browser and your system, or try another browser.'],
  memory: ['There is not enough free memory for the game.', 'Close other tabs and programs, then load this page again.'],
  lost: ['The graphics card has stopped answering.', 'Wait a moment. If the picture does not come back, load this page again.'],
  again: ['The graphics card has stopped several times.', 'Update this browser and your system, or play on another device.'],
  stopped: ['The game has stopped because something went wrong.', 'Load this page again to start over.'],
};

/** What went wrong while the game was opening. Whatever a browser does not know at all makes it too old, and the game only ever gives up here when it gets no more memory. */
export const reason = (error) => (error instanceof RangeError || globalThis.WebAssembly?.RuntimeError && error instanceof WebAssembly.RuntimeError ? 'memory' : 'old');

/** The card as it is after everything was made for it: a reason, or nothing when all is well. */
export function refused({ gl, problems }) {
  const error = gl.getError();
  if (error === gl.OUT_OF_MEMORY) return 'memory';
  // Anything else the card complains about, such as a picture that is too big for it, leaves a hole somewhere.
  if (error) return 'card';
  return problems.length ? problems.some((p) => p.what === 'cannot be drawn on') ? 'card' : 'program' : null;
}

/** Shows the words for a reason, or takes them away when there is none. */
export function say(why) {
  const all = document.querySelector('#sorry');
  if (WORDS[why]) all.querySelectorAll('p').forEach((p, i) => { p.textContent = WORDS[why][i]; });
  // Nobody has to wait for it now, as in a page whose script never ran.
  all.style.animation = 'none';
  all.hidden = !why;
}
