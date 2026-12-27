# space

Points (`V3`), turns (`Turn`, a quaternion) and the sixteen numbers of a camera (`Grid`). Right-handed, `y` up, ahead is `-z`. All 32 bits, no allocation, no surprises: what has no
length stays nothing instead of becoming not-a-number.

`a.along(b, k)` is `a + b * k`. `facing(way, up)` makes a turn that looks along a way. `lens(high, across, near, far)` and `straight(wide, high, near, far)` are the two cameras.

`Bar` is a line between two places, thick all round. `a.gap(b)` is how much room there is between two of them, less than 0 when they are in each other, and `a.between(b)` the way from the nearest place on `b` to the nearest on `a`.
