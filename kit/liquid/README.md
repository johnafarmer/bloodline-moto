# liquid

Liquid in a small tank that is shaken. `step` takes what the tank feels in its own frame (gravity less its own acceleration) and moves the surface: it leans, swings past, and comes to rest at the
speed a tank of that size really has. `up()` is the way out of the surface, `waves` and `phase` are the chop on top. A handful of numbers, no allocation, never breaks.

`strand` is a thick strand that runs down between two ends, seen flat. `Strand.step` takes how far the place it hangs from has moved and where somebody holds it. The strand stays behind, swings past once and is calm,
and beads run down through it. `off` and `thick` say where each of its sixteen places is and how thick. It knows nothing of how it is drawn.
