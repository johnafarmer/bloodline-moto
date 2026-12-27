# shape

Making solid things, in two ways that end in the same `Skin`: places, the way each of them looks, and faces.

**Solids as numbers** (`solid.blood`, `flat.blood`): each answers how far a place is from its surface. They are joined (`join`, `melt`), cut (`cut`, `carve`), hollowed (`shell`) and
mirrored. `outline`, `rounded` and `raised` begin with a drawing on paper. `skin.blood` lays a surface through whatever comes out: `lay(skin, bench, low, high, step, { p => ... })` adds corners
about `step` apart, moved right onto the solid, each with the way it looks, so round things come out round at any size. For what is soft, melted or cast. A sheet thinner than `step`, or cut to a
sharp outline, comes out ragged: use `sheet` for it.

**Shapes laid down corner by corner** (`build.blood`): `turned` for the lathe, `tube` and `flat_tube` along a `line`, `brick` with broken edges, `sheet` for bent plates with an edge all around. They cost
a tenth of the corners, and their edges stay where they are put. `mirror_from` adds the other side.

**Shade in corners**: `open_at` says how much light reaches a place past a solid. `dark.blood` does it for anything that has faces: `Dark.add` writes skins into a grid of small rooms, and `Dark.look`
answers how much of its half of the world a place sees, and which way that lies.

**Fewer faces** (`fewer.blood`): over the corners that are there, for a card that is slow with corners. Corners in one small `room` that look the same way become one.

It works lump by lump and skips what is far from the surface. Memory is asked for when a shape is made, never later. The tests check that everything is closed, looks outward and holds as much
as it should.
