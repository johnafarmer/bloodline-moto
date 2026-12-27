# path

A smooth line through points in space, and quick answers about it: a trail, a road, a rail, the way a camera flies.

```blood
let p = path.Path.through(points, 1.0)     // a mark every meter; the only call that allocates
let q = p.at(120.0)                        // x y z, heading, climb and bend, 120 m along
let n = p.near(x, z, last.along)           // how far along, and how far to the right, from a guess
let m = p.nearest(x, z)                    // the same without a guess: looks at the whole line
```

- **Smooth:** the line, its heading and its bend have no breaks, so a wheel or a camera that follows it never jerks.
- **Distance is along the ground**, as on a map. `y` is up and does not count. The right of the line is positive, and so is a bend to the right.
- **`at` and `near` always do the same small amount of work** and allocate nothing. `near` wants a guess good to about a quarter of a turn: the last
  answer is one.
- Before the start and past the end the line runs straight on, so nothing falls off it.
- The same points give the same line, bit for bit. No clock, no chance.
