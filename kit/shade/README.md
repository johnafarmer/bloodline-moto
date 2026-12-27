# shade

Programs for the graphics card (GLSL ES 3.00), written in Blood files.

```blood
fn day() -> shade.Piece {
    shade.piece("day", [frame()], shade.Glsl"""
        vec3 lit(vec3 color, vec3 n) {
          return color * max(dot(n, $SUN), 0.0) * $BRIGHT;
        }
        """)
}
```

- **`shade.Glsl"""..."""`** is program text with holes. A hole takes `f32`, `u32`, `i32`, `bool`, `[f32; 2]` to `[f32; 4]` (they become `vec2` to `vec4`) or text. Numbers
  arrive exactly, and always look like the kind they are, so a number the game uses is written once, in Blood.
- **`shade.piece(name, needs, text)`** names a piece and the pieces it needs. `Book.join(last)` puts a whole program together: each piece once, after what it needs.
- **`shade.gap(name)`** is a piece without a text, for what is chosen later. `Book.fill(piece)` says once what stands wherever a program asks for that name, so the same programs
  can be made for another day or another place.
- **`shade.Block`** writes a block of numbers down once: it gives the text for the program and the places where Blood puts the numbers.

## When something is wrong

Every piece starts with `#line 1 <number>`, and the page knows the number of each name. The browser says `ERROR: 3:12`, and `tools/shaders.mjs` turns that into
`game/light.blood:41: 'colour' : undeclared identifier` with the line itself. For that to work, a piece's name is written out in its `shade.piece("name"` and its text starts on
the line after the opening quotes. A hole that holds several lines moves the lines after it.

## Good to know

- A program is made when the page opens, so making its text costs a little time and memory then, and nothing in a frame.
- The writer of numbers is small. All three packages with a first scene are 29 KB squeezed.
- Blood's own `pkg/shader` runs one picture-filling WGSL program without pictures or matrices. This package is for whole scenes.
