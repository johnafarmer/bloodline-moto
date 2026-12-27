# type

Letters of real faces, sharp at every size, for a game that loads no font. The outlines are numbers in Blood files. When the game opens, the graphics card works out once how far every
point of a sheet is from the edge of its letter, and from then on a letter is two triangles, as high as the screen or eight points small.

```blood
let sheet = type.blank()
let face = sheet.punch(128.0)
sheet.program(mut book, SHEET)                        // uses the numbers SHEET and SHEET + 1
sheet.make(SHEET)
sheet.fill(mut list, SHEET, go)                       // once, for each go of 0..sheet.goes(), with time for the card in between

let line = type.EMPTY                                 // up to 48 signs, without asking for memory
line.text("Go ")
line.number(7, 2)
```

| Piece | What it is for |
| --- | --- |
| `Sheet.place` | where a sign lies, around the point it stands on and on the sheet |
| `Sheet.advance`, `Sheet.long` | how far it is to the next sign with pairs moved closer, and how long a line is |
| `Sheet.edges` | the empty room at both ends of a line, to set it by its ink |
| `Sheet.reach` | how far to the right a sign goes between two heights, to set something small close beside its head |
| `Sheet.capital` | how high a capital is, to give sizes by what one sees |
| `cover` | for a program: how much of a point is ink, with strokes a little wider if asked. It works on the flat picture and on anything that is turned and tilted |
| `COLON` | a colon that stands in the middle of the figures, for clocks |

Distances and sizes are in ems. The sheet holds a distance, more than 0 inside a letter, so a program can also round an edge or draw a line around it.

## The faces

`punch.blood` draws Punch, an original square face with rounded shoulders and fixed-width figures. Each corner has two coordinates and the distance back from it to start the bend.
The capitals are 100 units high. A sign's advance includes eight units of space. The inside of a loop runs the other way round from the outside.

The other faces come from open fonts. Use `Sheet.add` for one of these.

| File | Face | For |
| --- | --- | --- |
| `archivo.blood` | Archivo, narrow and extra bold | numbers read at a glance |
| `bodoni.blood` | Bodoni Moda, bold, cut for large sizes | titles |
| `bodoni_small.blood` | Bodoni Moda, bold, cut for the smallest sizes, with sturdier thin strokes | everything under about 40 points |

These three are under the SIL Open Font License 1.1. The notice of each is in `OFL.txt`, and its first lines are on top of each file. Figures differ in width, as in good print. For a clock that runs, give each figure a place of its
own and set it around its middle.

`tools/type/bake.py` writes such a file from any face under that license: digits, letters without accents, and the most needed signs. It needs fonttools, skia-pathops and uharfbuzz, and only whoever adds a face
runs it.
