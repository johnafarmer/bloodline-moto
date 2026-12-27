# tone

Making sound out of numbers, one sample at a time. No sample is loaded, nothing is allocated after the start, and the same seed gives the same sound.

| Piece | What it is for |
| --- | --- |
| `Luck` | noise and chance from a seed |
| `sine` | a quick sine by turns, good to a thousandth |
| `Soft` | one number that remembers: a gentle filter, or a glide to a new value |
| `Ease` | a glide whose speed never jumps, for distances, because the speed of a distance is heard as pitch |
| `Follow` | how loud something is lately |
| `Band` | low, middle and high around a pitch, steady while the pitch moves |
| `Ring` | something that rings when it is struck |
| `squash` | bends what is loud and never lets it reach 1 |
| `Line` | gives back what went in some time ago, also between two samples |
| `Pipe` | a pipe in which very loud sound runs ahead of itself, so that a round push comes out as a crack |
| `Room` | the sound of a big rough space, for two ears |
| `Guard` | turns both ears down just before something too loud arrives |

Make everything at the start, for the rate of the speaker. Then call each piece once for every sample:

```blood
let luck = tone.luck(7)
let body = tone.band(180.0, 2.0, rate)
let wall = tone.line(4800)
let x = body.middle(luck.hiss())
wall.put(x)
let y = tone.squash(x + wall.get(4410.0) * 0.4)
```

A `Line` and all that is built on it (`Pipe`, `Room`, `Guard`) keep their samples in a list, so they are cheap to move. What feeds back never sinks into the
very small numbers that make a processor slow.

The tests measure instead of comparing with a stored sound: how much of a pitch comes through a filter, how long a ring takes to die, how steep a front gets in a
pipe. The one with the tag `native` needs the native test engine.
