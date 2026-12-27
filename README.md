<p align="center">
  <a href="https://bloodline-moto.johnf.work/"><img src="docs/images/cover.jpg" width="100%" alt="Bloodline, stamped in black on a yellow number plate, with the words Written in Blood under it. A clear hose full of blood runs from the plate to the glass tank of a bone-white motorcycle on a green meadow under pale rock towers. A line of blood parts them from the red rock of Utah. The picture opens the game."></a>
</p>

<h3 align="center">Written in <a href="https://github.com/anomalyco/blood">Blood</a>. The bikes run on blood. So does the code.</h3>

<h2 align="center"><a href="https://bloodline-moto.johnf.work/">Play Bloodline in your browser</a></h2>

<p align="center"><sub>To play offline on a computer, <a href="dist/index.html">open the game file</a>, press <b>Download raw file</b>, and open the saved file.</sub></p>

Bloodline is a first-person motorcycle race down a mountain, against five riders and your own best run, under cities the size of weather. The mountains, the engines, the riders, the sound effects and every word on the screen are written in
[Blood](https://github.com/anomalyco/blood), a young programming language.

```
Blood  ████████████████████████████████████████  45,005 lines, with tests
Page   █                                         847 lines of HTML and JavaScript
```

The page only opens the game, passes on what your hands do, and draws and plays what Blood tells it. Tools and browser tests are not in the count.

There are two trails, both downhill:

- **The Dolomites.** Green ridges, pale towers, and sheep that do not hurry.
- **Utah.** Slickrock and red buttes in late gold light.

## What it needs

A computer with a graphics card, or a phone or tablet, and a current Chrome, Edge, Firefox or Safari. A slower machine gets a plainer picture, so that the ride stays smooth. When the game cannot run, it says why.

There is nothing to install and no account. Once the page is open it needs no internet connection and asks for nothing from anywhere. It keeps two things, in your own browser: your best run on each trail, so that its ghost can ride with you next time, and what you chose in the settings.

## Controls

| | Keys | Controller | Two thumbs |
| --- | --- | --- | --- |
| Choose a trail | `←` `→` | left stick | push the red line over, or tap the other trail |
| Start, and go again | `Enter` | `Start` | tap |
| Gas | `W` | right trigger | right thumb up |
| Boost | hold `Shift` | `LB` or `X` | at full gas, slide the right thumb left |
| Brake | `S` | left trigger | right thumb down |
| Steer | `A` `D` | left stick | left thumb sideways |
| Slide | `Space` | `A` or `RB` | pull the brake hard in a bend |
| Move your weight | `←` `→` `↑` `↓` | right stick | |
| Change view: first person, chase, far | `V` | top face button | View in Settings |
| Back on the trail | `R` | `B` | hold the brake |
| Pause, settings, all controls | `Escape` | `Start` | lift both thumbs |
| The other trail, after a race | `Escape` | `B` | |

Lean back and give it gas to lift the front wheel. Ease off either to bring it down. Hold both all the way from a stop and you can go over backward. In a jump, let go of the arrows or right stick to line up for landing.

The blood in the glass tank is your boost. A full tank lasts about five seconds and fills again by itself. Seen from behind, the small glass on the number plate shows how much is left.

A line of blood runs down the trail and shows the way. Thin, you are fine. When it pools across the trail, you are too fast: slow down until it is thin again. Settings can keep it for braking alone or turn it off. Speed help eases the gas and brakes for you. It is off until you turn it on.

It does not matter where your thumbs land, only where they go from there. When both let go, the race waits for you.

## Play your own copy

The whole game is one file, [`dist/index.html`](dist/index.html). Save it anywhere and open it with a double click. It also runs from any web host that serves it over https.

The license and all credits are at the end of the file, so it can be passed on by itself.

## Build and test

You need [Blood](https://github.com/anomalyco/blood) 0.0.22, Clang and lld 19 or newer, Node 24 or newer, and pnpm. In a copy of this repository:

```sh
pnpm install
pnpm build
pnpm start
```

Then open <http://127.0.0.1:8149>.

| To | Do |
| --- | --- |
| Pack the one file | `pnpm pack-game` |
| Test the Blood code | `blood test` |
| Test the bridge between Blood and the page | `pnpm test` |
| Test the game in a browser, after `pnpm build` | `pnpm test:page` |
| Let a rider made of rules take a race | `node tools/player.mjs --every 20` |
| Take a picture | `node tools/look.mjs --spot bike --out out/bike.png` |

The music test needs FFmpeg. The browser tests and the pictures use the Chrome on your machine. `BROWSER=firefox` or `BROWSER=webkit` takes another one, after `pnpm exec playwright-core install firefox webkit`.

## What is where

Blood decides everything, and the page only carries it out: it passes on the keys, draws and plays what it is told, and does not know there is a motorcycle. Blood makes the models, lettering and sound effects. Each trail has its own recorded song. Settings has a separate volume for music. The only two pictures are the game's own, one of each trail, for choosing between them. The same seed and the same hands give the same race.

| Where | What |
| --- | --- |
| `game/` | the game: rules, physics, trails, land, cities, riders, camera, sound and words, with their tests |
| `kit/` | pieces for any Blood project, see below |
| `web/` | the page |
| `tools/` | build, pack, serve, pictures, films, timing and test riders |
| `tests/` | tests of the page and of whole races |
| `docs/building.md` | how it all fits together |
| `dist/index.html` | the finished game |

### The kit

Each folder in `kit/` is a Blood package of its own, with a README, tests, and nothing in it about motorcycles.

| Package | What it does |
| --- | --- |
| [`kit/shade`](kit/shade) | programs for the graphics card written in Blood, with mistakes found in the Blood file |
| [`kit/stage`](kit/stage) | everything Blood can ask of a page: WebGL2 drawing, sound beside the speaker, keys and controllers |
| [`kit/shape`](kit/shape) | solids as numbers, melted and cut, with a smooth surface laid through them |
| [`kit/type`](kit/type) | letters of real, open faces, sharp at every size, without a font file |
| [`kit/heart`](kit/heart) | a heart that beats as fast as it is told, and pushes what flows |
| [`kit/liquid`](kit/liquid) | liquid in a small tank that is shaken |
| [`kit/space`](kit/space) | points, turns and cameras |
| [`kit/tone`](kit/tone) | making sound out of numbers: noise, filters, things that ring, pipes, echoes |
| [`kit/pace`](kit/pace) | smooth before sharp: how many points to draw, from how long pictures take |
| [`kit/path`](kit/path) | a smooth line through space, with places along it by distance |

## License

The source is up: play it, read it, run it, change it, and pass it on. What the license does not allow is selling it or any other commercial use. It is the [PolyForm Noncommercial License 1.0.0](LICENSE.md). Issues and pull requests are switched off here, so make
your copy your own.

Required Notice: Copyright (c) 2026 John Farmer (https://github.com/johnafarmer/bloodline-moto)

The code license excludes the two songs. See the music credit and the licenses for other work in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
