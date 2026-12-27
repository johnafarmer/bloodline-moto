# stage

What Blood can ask of a page: drawing with WebGL2, sound, hands, rumble and a few kept bytes. `web/stage.js`, `web/open.js` and `web/sound.js` carry it out. They do not know what
they draw, so another game can take the package and those three files as they are.

## Drawing

Everything has a number that Blood chooses. Making a number again replaces what it had.

```blood
stage.Card.program(300, "houses", vert, frag)                      // text from kit/shade
stage.Card.words(301, stage.VERTICES, corners)                     // numbers for corners
stage.Card.words(302, stage.FACES, faces)
let l = stage.Layout.new()
l.corner(0, 301, 4, stage.F16, 12, 0)                              // location 0: four half floats, 12 bytes from corner to corner
l.corner(1, 301, 4, stage.TENS, 12, 8)                             // location 1: a direction in four bytes
l.each(2, 303, 4, stage.F32, 16, 0)                                // location 2: once for each house
l.make(304, 302)
```

A frame is one list that is filled and handed over whole. It keeps its memory, so a frame allocates nothing.

```blood
list.pass(TARGET, stage.COLOR + stage.DEEP)
list.how(stage.SOLID)
list.bind(3, SUN_DEPTH)                                            // seen as `uniform sampler2DShadow t3_sun`
list.draw(300, 304, first, count, from, many, [1.0, 0.0, 0.0, 0.0]) // the last are seen as `uniform vec4 push[1]`
```

- **Names carry the places.** A sampler called `t3_anything` looks at place 3, a block called `B0_anything` is block 0.
- **`from`** starts at a later one of the many, so one buffer can hold all houses and a draw picks a district.
- **Targets** draw on up to four pictures and a depth, on any layer and size. **`Card.smooth`** makes one with several samples a point, and `list.settle` turns it into pictures and lets it go.
- **`list.depths(from, to)`** gives what follows a slice of the depth. Worlds with lenses of their own, such as a cockpit, what is near and what is far, share one target and one wipe that way. Draw the nearest first:
  what is hidden is never painted, and a card that draws in tiles never has to send the picture to memory in between.
- **`Card.ready(id)`** says whether a program that was started while the game goes on can be drawn with, without making anybody wait.
- **`list.time(n)`** marks where part `n` begins, for `tools/measure.mjs`.
- **`list.how`** takes what is there into account: `TEST`, `WRITE`, `SAME`, `OVER`, `ADD`, `TIMES`, `FRONTS`, `BACKS`, `BLIND`, `PUSHED`, `COVER`.

## Sound

The page starts a second copy of the same WebAssembly beside the speaker, on the browser's sound thread, so a slow picture never makes a gap. `Page.hear(numbers)` tells it once a frame what
there is to hear, and it calls three doors: `sound_start(rate, seed)`, `sound_hear(it, numbers)`, and `sound_fill(it, left, right)` for 128 samples at a time. The sound thread is loaded
from a `data:` address, which also works for a page opened from a disk. The delay is about 40 ms.

## Hands

`stage.Raw` holds which keys are down, by their place on the keyboard, and the sticks and buttons of a controller. `held`, `pressed` (once for each press) and `pad[stage.RIGHT_TRIGGER]`.

## A world behind a number

The game lives on Blood's heap. `line_start` answers a number from `std.hot.box_new`, and every other door finds the world again with `std.hot.with_box_mut`. Only flat memory can cross
to the page, and this way the world may hold lists. That call moves the world out and back, so keep big things in lists and not inside the struct.
