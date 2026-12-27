# How Bloodline is built

This says how the parts of the game fit together, so that several people can build at once.

## The shape of it

Blood owns the game. It compiles to one WebAssembly file. The page lends it memory, tells it what the hands do and how much time went by, and
carries out what it asks for. The page does not know there is a motorcycle.

```
keys, controller, time ──> doors ──> hands ──> world (steps) ──> scene ──> kit/stage ──> web/stage.js (WebGL2)
                                                  └──────> what is heard ──> web/sound.js ──> sound doors ──> ears (a second copy, beside the speaker)
```

- **WebGL2**, no library. One canvas. Blood makes the models, letters and sound effects. Each place brings its own title picture and recorded song.
- **The programs of the graphics card are written in Blood files**, as GLSL ES 3.00 text that Blood puts together and hands over. An error in one
  names the Blood file and line it came from.
- **One file at the end**, `dist/index.html`, which opens by itself from a disk.

## Where things are

`game/` is Bloodline. Each folder in `kit/` is a Blood package of its own with a README, tests, and nothing in it about motorcycles, so another
project can take it as it is. A kit package never depends on `game`.

| Where | What |
| --- | --- |
| `kit/stage` | everything Blood can ask of a page: programs, meshes, pictures, targets, draws, hands, sound, a small save. With `web/stage.js`, which carries it out |
| `kit/space` | points, turns and cameras |
| `kit/shade` | programs for the graphics card written in Blood: pieces, shared numbers, errors that lead home |
| `kit/shape` | making solid things: tubes, turned shapes, rounded boxes, soft melted shapes, normals, baked shade |
| `kit/tone` | making sound: oscillators, noise, filters, resonators, delays, all without allocating |
| `kit/type` | Punch, drawn from rounded corners in Blood, and the open faces. The graphics card fills a sheet a few signs at a time |
| `kit/heart` | two pushes in a beat and how far they carry a liquid |
| `kit/liquid` | liquid in a small tank that is shaken |
| `kit/pace` | smooth before sharp: from how long pictures take to how many points the next one has |
| `kit/path` | a smooth line through space, with places along it by distance |
| `game/ground.blood` | the one question about the mountain: how high, which way up, what it is made of |
| `game/menu*.blood` | the pause plates, the controls for each pair of hands, and how the same places are used to draw and choose |
| `game/music*.blood`, `game/world_music.blood` | Music starts on Go. It dips on a landing, a fall or the first rush of boost, holds its place in a pause and fades under the result. `place.song` sets the recording and two beats sixteen bars apart for a long ride. |
| `game/settings.blood` | what a player has chosen for himself, and how it is kept |
| `game/ride*.blood`, `game/hands.blood`, `game/eye.blood` | how the bike moves, what the hands do to it and who helps them, where the rider's eyes are |
| `game/place.blood` | what is different from one place to another, chosen by its name when a world is made. See [A place](#a-place) |
| `game/dolomites.blood`, `game/dolomites_*.blood` | what the Dolomites are made of: `dolomites_course` the trail, its jumps and its wear, `dolomites_land` the ridge, the towers, the scree and where trees end, `dolomites_city` the streets and their pillars, `dolomites_day` the sun and the air, `dolomites_shots` its named shots, `dolomites_life` who lives there |
| `game/utah_*.blood` | what Utah is made of: `utah_course` the trail, `utah_rock` the fins and what of them stops a wheel, `utah_arch`, `utah_slab` the ground beside the trail, `utah_mesa` the mesa and the country around it, `utah_scree` and `utah_growth` what lies and grows there, `utah_city` the streets, `utah_paint` the skin of all of it, `utah_day`, `utah_spots`, `utah_life` the rock ledges and who lives on them |
| `game/slope.blood` | a plain slope with a short trail, a place for tests alone |
| `kit/stage/fingers.blood`, `web/fingers.js` | where fingers are on the glass, for how long, how wide, and what a notch takes of it. The page passes on places and nothing else |
| `game/grips.blood`, `game/grips_words.blood`, `game/grips_player.blood`, `game/world_grips.blood` | two thumbs on glass: what they mean and the help they get, what is written for them, somebody made of rules who has them, and where they meet the race: a tap, the pause, the way back |
| `kit/liquid/strand.blood`, `game/blood_strand.blood` | a line of blood that hangs, swings and drips: how it moves, and the piece that draws it for whoever wants one |
| `game/words.blood` | the one door for every word on the picture before, after and between rides: how a title, a trail, a number and small words look |
| `game/choose.blood`, `game/choose_words.blood`, `game/choose_place.blood`, `game/world_choose.blood` | choosing a trail while the bike waits, what is written then, the other place past the line, and leaving for it |
| `game/course.blood`, `game/trail.blood`, `game/trail_*.blood` | the trail: `course.blood` says what a course is made of, `trail_drawn` the racing line of every trail as numbers, `trail_hops` holds the shape of jumps, `trail_line` the fast and the short line and good speeds, `trail_wear` which ribbon of the trail is bare earth and what rock stands beside it, `trail` answers questions |
| `game/land.blood`, `game/land_*.blood` | the mountain: `land_form` turns a place's broad strokes into heights, `land_water` the rain that cuts it, `land_towers` the shape of towers and crags, `land_surface` the trail underfoot, `land_life` what stands on it, `land_solid` what of that a bike runs into (`solid.touch`, once for each bike after its step), `land_works` makes it all when the game opens, `land` answers questions |
| `game/land_body.blood`, `game/land_body_draw.blood`, `game/land_body_heard.blood` | solids of a place's own that are more than one height over a spot on the map, such as an arch or a wall that leans over: what bikes and riders meet of them, how they are drawn, and what they give back of a sound |
| `game/land_draw.blood` and what it calls | the mountain on the graphics card: `land_field` is the same ground as `land` and `land_surface`, written for the card, `land_tiles` chooses which squares of it are drawn and how fine, `land_ridge` knows what is behind the hills, `land_paint` its colors, `land_grass` blades and flowers, `land_rock` towers and crags, `land_things` boulders and which trees are drawn how fine, `land_trees` spruce, larch and low pine bough by bough, `land_sward` what summer does to the grass, and sheep tracks, `land_loose` the loose stones on the trail, `land_chips` where the smallest of them lie, `land_beds` how layered rock is broken, `land_wall` the pale wall and the outcrops on the bank before it, `land_fallen` the broken rock at their foot and the grass on their ledges |
| `game/city.blood`, `game/city_*.blood` | the city: `city_build` makes houses, arches and trees; `city_district`, `city_walls` and `city_under` lay them out in squares of 64 or 128 m for the top and the edges, the sides, and the underside; `city_plan` stands beams and pillars and covers them, `city_quarters` says which square lies where, `city_look` paints, `city` draws |
| `game/bike.blood`, `game/bike_saddle.blood`, `game/bike_body.blood`, `game/bike_glove.blood`, `game/bike_guard.blood`, `game/bike_hands.blood`, `game/bike_look.blood`, `game/bike_glass.blood` | the view from the saddle: its parts as solids, gloves and sleeves in parts that move, what the hands do (`Hold`: throttle, brake, a tighter grip, letting go), how all of it is painted, and the window with the blood. `bike_blood` is the one recipe for blood and glass, here and on the whole machine |
| `game/bike_veins.blood`, `game/bike_heart.blood`, `game/bike_surprises.blood`, `game/world_pulse.blood` | clear hoses and the beat that moves the blood through them |
| `game/bike_whole*.blood`, `game/rider*.blood` | the whole machine and whoever rides it: `front`, `bars`, `body`, `engine` and `wheels` make its parts, `move` places them, `ride` reads the ride's pose, `look` and `glass` paint. `rider` finds the joints, `rider_build` makes the clothes, `rider_look` paints them. Who fills `Crew.all` with one `Stance` each gets them drawn, ghosts too. `rider_fall` is a rider who has come off: keep a `Fall` beside each ride, call its `step` after the ride's, and make the `Stance` with `bike_whole_ride.stance_of` |
| `game/light.blood`, `game/sky*.blood`, `game/finish.blood`, `game/parts.blood` | the frame block and the sun's shade, air, sky and light on a surface, the last steps of a picture, and what every part needs |
| `game/motor*.blood`, `game/ears*.blood` | the engine's voice, and everything heard, mixed. `ears_heard.blood` is the list of numbers the game tells the ears |
| `game/good_line.blood`, `game/blood_line.blood`, `game/blood_line_paint.blood` | the way through each bend and a speed for every meter, worked back from turns and narrow stretches. Brakes buy no distance in flight. The thin vein pools when smoothed speed along the trail calls for braking. It allows half a second to react and counts the speed a held boost can add in that time. Each signal holds for at least 0.4 seconds and stays put over a jump and on touchdown. Putting the bike back starts a fresh reading. The grass and the ground share the same banks, so blades lie flat under the blood and stand again as it drains. The line never works the brakes. |
| `game/race.blood` | the race: waiting, counting, riding, over the line; time, place, splits, and the best run |
| `game/rivals.blood`, `game/rivals_way.blood`, `game/rivals_chase.blood`, `game/rivals_room.blood`, `game/rivals_view.blood` | the five others: who they are and how they ride, the line each of them takes, who rides where around you, and how they get past somebody or wait |
| `game/bike_whole_room.blood` | how near two bikes and their riders really are, for tests and tools |
| `game/ghost.blood` | a run written down small, ridden again, and kept for the next visit |
| `game/title*.blood`, `game/tin.blood`, `game/ink.blood` | what is written before and after the ride, and letters on the picture or on the bike |
| `game/shots.blood` | what a place says about how it is looked at |
| `game/bike_timer.blood` | what is told on the way: the tin card with the place, and the timer with its drums and its flag |
| `game/race_band.blood` | the finish, a band over the trail |
| `game/grounds.blood` | where somebody could stand: places found by distance along the trail and by what the ground is like |
| `game/flock.blood`, `game/flock_stream.blood`, `game/flock_bounds.blood`, `game/people.blood`, `game/burrow.blood`, `game/burrow_lizards.blood` | who is there: sheep that graze and sheep in long lines, bighorn on rock, families and walkers, marmots, lizards and birds |
| `game/beasts.blood`, `game/beasts_paint.blood`, `game/beasts_sheep.blood`, `game/beasts_bighorn.blood`, `game/beasts_people.blood`, `game/beasts_solid.blood` | all of them: `beasts` places and draws them, `beasts_paint` moves and paints them, and the others have their shapes |
| `game/dust.blood` | what wheels throw: dust and stones |
| `game/city_above.blood` | how far it is up to the beam overhead |
| `game/world.blood`, `game/world_ahead.blood`, `game/world_saddle.blood`, `game/world_heard.blood`, `game/world_pulse.blood`, `game/world_life.blood`, `game/world_read.blood`, `game/scene.blood`, `game/scene_warm.blood`, `game/doors.blood` | everything there is, what of it is heard, who lives in it, numbers for tests, how much of the way ahead the bars hide (`world_ahead`), what is drawn when, how the programs get ready before that (`scene_warm`), and what the page can call |
| `game/pilot.blood` | the trail as a rider made of rules sees it, for tests, pictures and rivals |
| `web/` | the page, as little of it as can be |
| `tools/` | build, pack, pictures, films and timing. They run on a developer's machine, never in the game |

## What everybody agrees on

- **Units:** meters, seconds, radians. `y` is up, `x` is to the right and `-z` is ahead when the race starts. Right-handed. The view looks along `-z`.
- **A step is 1/120 of a second.** The world only ever moves by whole steps. A picture is drawn between the last two steps, so it is smooth at any
  rate. The same seed and the same hands give the same race, bit for bit. No clock and no browser randomness in Blood.
- **No allocation in a step or a frame.** Memory is made at the start and reused. `World` is moved in and out for every call from the page, so big things are lists.
- **Far from zero, 32 bits are coarse.** What is sent to the graphics card is placed relative to the eye, which Blood subtracts first.
- **Light is linear** and may be brighter than 1 until the last pass, which brings it to the screen.
- **Colors** in code are written as linear numbers, with the painting's color in a comment where it was matched.
- **Every visual part** has `make`, called when the game opens and cut into short pieces so the page can show how far along it is, and `draw`, called for
  each pass. A part never reaches into another part's numbers. What all programs may read is in the shared frame block that `light` fills.
- **Numbers of programs, meshes, pictures and targets** come in blocks, so that nobody collides: light and sky 100, land 200, city 300, bike and riders 400,
  life 500, dust and grass 600, words 700, the last passes 800. A part that needs more than its hundred, as for buffers, takes the thousand of the same digit: the city 3000 to 3999.

## A place

A place is one thing: `place.Name` says which, and `place.of` answers a `Place` with everything that is its own. It is handed to `works.begin` when a world is made. The trail keeps its course as `trail.course`, and the
land its strokes as `form.of`. The trail, the mountain and whoever rides there read those and never ask where they are. The city is built
from the place's solids, and every program reads the place's day. The named shots, the paint of ground, rock and houses, and who lives there are the place's as well.
The ears hear a place only through what the game tells them: walls, whatever hangs overhead, sheep, birds. No number of a place is in them.

**Which place it is** comes from outside as a number, `place.numbered`: the third one of `line_start`, `--place` for `look`, `measure` and `player`, `?place=` for `look.html`. In the page `go` in `web/main.js` makes a place
while the glass gauge shows how far along it is, the first one and any later one. Each has a copy of the WebAssembly to itself: leaving frees everything on the graphics card and drops the old copy whole, so nothing grows from place to
place. The best run is kept for each place under a name of its own, `bloodline` for the first and `bloodline-` with the number for the others.

A new place brings its files, with the same names in each place, and a line in every `match` of `game/place.blood`. The compiler names each `match` that lacks it.

| Function | What it answers |
| --- | --- |
| `line()` | a `course.Course`: marks, parts with their character, gates, jumps, wear, rims, rocks beside the trail, sheep. A part says how it is ridden by its fields: `bank`, `swings`, `crowd`, `wall`, `call` |
| `strokes()` | a `form.Strokes`: the ridge as ribs from south to north, the height of the valley floor, the great rocks and the crags, and the heights between which things grow |
| `skirt(x, z)`, `scree(x, z)` | the ground around the great rocks and the loose stone on it, where there are any |
| `city()` | the solids of the city: beams first, then the pillars. An empty list makes no city |
| `day()` | a `sky.Day`: where the sun stands, the color and strength of sun, air and open sky, and how high the clouds float |
| `ground(land)`, `turf()` | the program that paints every point of the ground, and whether grass and flowers stand on it. `land_paint` is that of the Dolomites. Without a program the shared ground is not drawn, nor what lies and grows on it, and the place draws its ground as bodies |
| `beside(...)`, `bank()` | another shape of the ground right beside its trail, for wheels and, as the piece `bank`, for the card. Both say the same |
| `plan()` | where the districts stand. The usual plan is `city_plan.make(city())` |
| `houses()`, `district(kind, plain)` | the pieces `city_paint` and `city_light`, an optional `city_laid` to fit houses to the stone, and the shape of each district |
| `bodies(land)`, `drawing(land)` | solids of its own. The first answers the rounded bars that bikes and riders meet, placed when the mountain is ready. The second answers the mesh in parts for the eye, plants and stones included, and may ask the finished mountain. A small place makes both in one function |
| `skin()`, `picture()` | the program that paints them, and a picture of the place's own to paint with, read as `t5_own` |
| `shot(trail, name)`, `sights(trail)` | the views from the saddle by name, and where the great line, loose sheep and a family stand for them. `.None` where nobody has to be anywhere |
| `lives()` | a `place.Lives`: sheep in lines, families and walkers, the homes of marmots, birds and choughs, and how many birds sing |
| `breeds()` | the four builds in which its sheep come, or whatever walks in lines there |
| `all()` | the `Place` made of these |

The trail starts at `x 0, z 0`, runs toward `-z` and stays on the grid of `land.blood`: `x` from -2600 to 2200, `z` from 1400 to -5192, and 88 m or more from its rim. A course may have up to `ghost.SPLITS` gates and one part with a `wall`.
The ridge has three ribs or more, and `z` falls from each to the next. The numbers may be anything else: `game/slope.blood` has no rocks, no trees and no sheep, but an arch and a wall that leans over, and `slope_tests.blood` makes it and rides it.

Utah is number 1. It draws its ground and the stone inside its towns as bodies. `utah_vaults` fits streets to the spans and arches in `utah_city`. The `pueblo` houses in `utah_districts`, `utah_houses` and `utah_cells` get
their colors and light from `utah_clay`. Only the low crossing changes the sound of the bike. The shipped page offers no choice. Use `look.html?place=1` or `--place 1` for `fins`, `arch-far`, `arch-out`, `rim`, `beam` and `finish`.

Across the last window in Utah, eight rows of the fin turn down its far side. Long beds follow the rim and the three chimneys widen into the cliff below the trail. The bars that stop a wheel follow the feet of the rocks and the bends in the juniper trunks. Where the mesa rises on the right, the wheels and the eye use the same triangles that draw the ledges. The trail and its downhill shoulder keep their smooth grade.

The number of the slope is 99, and `tests/page/place.test.js` races on it, draws it, and goes from there to the Dolomites and back.

## The Dolomites

The Dolomites, made of numbers. Heights are real ones for the Tre Cime di Lavaredo.

| What | Where |
| --- | --- |
| Start | `x 0, z 0`, 2380 m up, on open grass below the towers |
| Trail | 4.1 km along the ground, winding within about 260 m of a line toward `-z`. It ends at `x 280, z -3400`, 1390 m up. Its parts, widths and jumps are the tables in `game/dolomites_course.blood` |
| The three towers | ahead on the left, a broken group at `x -1206, z -968`, the great one at `x -892, z -1180`, the sharp one at `x -588, z -1420`, and three stumps going down to the right. The towers reach down into the scree. Their tops stand 2857, 2999 and 2973 m up |
| The ridge | the meadow narrows to a crest in the first sweep. The right shoulder falls away along the Pale Wall. From `z -1500` to `-2100` the ridge is a knife edge with nothing on either side. It broadens on the Saddle and falls away again above the Rolls |
| The valley floor | 250 m up, farmland, woods and villages out to 40 km, clouds between it and the rider |
| The sun | toward `(0.62, 0.74, 0.26)`: right of the rider, a little behind, about 48 degrees up |

For every 100 m across the map, the steepest runs drop 40 m in the first sweep, 45 m on the Knife and 43 m on the Saddle.
At speed on gentler ground the rider looks over the next edge. Bumps move the bars more than the horizon. An upright view takes in 79 degrees from top to bottom so there is room for both sky and valley.
The middle of the pad rests about 83% down a wide picture and 91% down an upright one, a little higher when the bars lean.

| Part of the city | Where to see it |
| --- | --- |
| Start | A street 2560 m up begins on a pillar east of the line near `x 432, z -407`, leaving sky behind the towers. Another street runs behind the rider |
| First sweep and Stairs | The arch on the right carries a street 2220 m up. Its pier at `x 1550, z -1014` also carries the streets over the Knife and Saddle. Below it two streets cross near `x 2150, z -2560`. Their two storeys start at 1230 and 540 m |
| Knife and Saddle | The street above the Knife runs nearly toward the sun. The one above the Saddle turns on the pier at `x 15, z -2375`. Its roofs stay at 2208 m while the underside falls from 2080 to 2016 m on the west side |
| Crossing below the Knife | Streets 256 m wide cross near `x 1170, z -4680`. Their two storeys stand on the same five pillars. Their undersides are 1110 and 400 m up. A branch of the upper street at `x -330, z -4280` comes into view to the left of the green shoulder on the Saddle |
| Rolls and finish | A street 1660 m up crosses the valley near `z -4140` and turns back along it on the pier at `x 1998, z -4824`. From the last jump the finish line stands between two of its pillars. Beyond the arch lie fields, low clouds and a further crossing at `z -9000` |

The arches have a radius of 256 m. Most clouds float between the streets and the fields. One in seven stands above the city, about 3 km up.

The sun is behind the rider and to the right. On the fast line the streets and the buildings on their edges shade the bike at about 640 to 750 m and 2710 to 2865 m.
Each passage lasts about six to seven seconds. The flock on the Saddle and the last jump are in sunlight.

A house is small and a beam is huge, so `city_quarters` puts sizes between them: rows of great arches and belts of green that go on for 700 m, stairs through the whole height,
quarters with a character of their own, and a palace, a monastery or a harbor every 800 m or so. On a great curve the ground bends and the houses hang straight. Each street sets the spacing and color of the planted terraces behind its stairs.

The pale towers carry long cracks with shorter beds slipping past them. Turf stays green between slabs, needles merge into clumps, and beyond the fields whole woods give way to blue ridges.

## A race

Everybody starts in two staggered rows on the grass, held by `Ride.held`. The five put their weight over the bars and roll straight before steering across to their lines. Mistakes wait until ten seconds in.
In each step the five choose and ride, you ride, then whoever comes too near is pushed apart.

- **The rivals ride for real**: the same bike on the same ground with the hands of `ride.Rider`. A character in `rivals.PACK` is a skill, a share of the fast and the short line, and habits: slides, long
  jumps, closing the door, mistakes. The seed says where the mistakes wait, and they come sooner with you on somebody's back wheel. Where wheels have worn only a ribbon into the turf, their lines keep to it.
- **Somebody to chase.** `rivals_chase.blood` gives each of them a place around you, one to three ahead, 17 m and then 13 m apart, the rest close behind. Every `course.change` meters or so (150 in the Dolomites, 133 in Utah) the number ahead changes
  by one. Somebody is there to be passed, or somebody you passed comes back. Whoever has just gone past, you or he, stays past for `STAYS` seconds. They aim for 0.60 to 1.22 of a good pace. More than 42 m ahead, they ease off.
  If all five are ahead, the nearest eases off from 24 m. On the mesa, when you pull away from all five, the closest brakes later and rides up to the speed of the quickest. Nobody is ever moved, and nobody gains speed faster than a bike does.
- **Two bikes never share a place.** `Ride.hull` is the room a bike takes with whoever hangs off it, and `Ride.jostle` keeps half a meter between two of them: they slow each other before they meet, and beside each
  other they push to the side alone, so that one can still ride past. The five do not need it often. `rivals_room.blood` swings out where there is room, waits where there is none, makes way for you, and nobody passes on
  a jump. `Pack.verges` knows for every meter how far out the turf can be ridden, and how fast it may be taken. Whoever is put back after a fall gets a place where nobody is.
  `tests/page/room.test.js` measures bodies, limbs and machines as they are drawn, over 24 races.
- **No head slides by under your arm.** Leaning, the arm on the side that goes up covers whoever is beside you or up to about 3 m ahead. There he waits behind, gets away ahead, or keeps wide, 1.7 m and more. Upright and on the
  low side he passes as close as two bikes can. `rivals_view.blood` looks at your lean, the bends of the next seconds and the next lip, and does it all with throttle, brakes, steering and pace. Whoever is just ahead takes a
  little distance before a bend, and lets you by on the side that goes down.
- **Your head does the rest.** `world_saddle.blood` says where it goes and `eye.makes_room` takes it there: with somebody close it sits back, low and away from him, and when he would come between your arms it glances past him into
  the bend, about 8 degrees, some five times a race. The ride does not notice, so none of it costs a pass. The bike you see reaches 0.6 m farther ahead than the one that rides. With the head back they lie on each other,
  and a back wheel stays clear of your fender.
- **Nobody rides up a back wheel.** `Ride.holds_up` takes the speed off you, late and firmly, when somebody straight ahead brakes hard. To the side of him you get past.
- **Whoever hurries stays on the trail.** Rivals brake for the slope and keep to `ROUND` in tight turns. On fast stretches they follow the bend of the trail and make up speed on the straights. On the mesa they line up before a gap and take the double on the left. Only your bike has boost.
  After a fall, when chasing or within 60 m of a rival, you roll away at 9.5 m/s, or 6 m/s where the trail is narrow or steep. On the narrow ridge the five see you back on the trail as soon as you rejoin them.
- `world.intrudes` counts who is seen with helmet, trunk or pack between your hands, forearms and tank, in a wide and in a tall picture (`line_read(29)` and `(30)`, `(32)` only those nearer than 5 m), and `world.rammed` how deep
  somebody is in the front wheel you see (`(40)` and `(41)`). `tools/chase.mjs` counts all of them. One or two pictures of 13,000 in a race are left, mostly somebody who runs wide 8 to 13 m ahead. To slow the rivals near you costs the
  race its life: a fast rider is then alone for minutes.
- **The last 400 m are everybody's own.** The pace each one rides there is settled when it begins, and nothing you do after that makes him ride faster. Whoever is caught there gives up the line, to the side that goes down in the next bend. The faster you were all the way down, the farther ahead they start it.
  Their pace comes from how fast you ride when going well. After a slower descent they pick up the pace, less so when boost helped you on the way down. They have no tank of their own.
  Time lost to falls brings them closer at the start of the stretch, but they still ride at least at `EARNEST`.
- **How hard it is** was set by races against riders made of rules. `node tools/chase.mjs --races 48` shows how long somebody is ahead, the passes and the places at the finish for a good rider, one with only the keys and a clumsy one who is fast.
  The aim is for the good rider to win about half his races, and about two in three when he boosts on the straights. Two first-time riders have speed help off. Crude holds the gas and Follower also brakes when the line of blood says to.
  The table shows their longest spell with nobody within 60 m either way and their largest loss in seconds. Unfinished runs have no place or finish time. Check with `--from 1001` on seeds nobody tuned on.
  Set `course.fair` to the good rider's pace when the course changes. The first number of `course.finish_pace` holds the pack back. The second lets them ride harder after a slow descent. The third allows for their head start after a fast one.
  Add `--place 1` to measure Utah. A race lives when the place goes up seven or eight times and down three or four, and no two races take the same course. The same table counts that, falls, touched sheep, and how often the card with the place turns back.
- **Two ways around the fin.** At the fork in Utah the direct line takes two low rock steps. The leaper carries speed along a longer, smooth arc on the right. Both ruts meet beyond the jump. The ground, the paint and the rider follow `Trail.outside`.
- **Escape or Start** brings up the plates in the countdown and on the trail. While `World.halt.on` is set, only the menu takes steps. Escape or B goes back one page. On the first page it resumes the race.
  The keys, stick, cross, mouse and thumbs choose from the same rows. The arrows change a setting. A tap on the glass gauge sets the volume. The ears fade over at most sixty milliseconds and wait at silence.
- **What a player has chosen** is `settings.Settings`: the line on the ground, speed help, the view, sound and music. Seven-byte saves keep every choice and start music at six. The menu changes `World.set` and sets `World.settles`, and `Page.settle` keeps it for every place and every visit. Whoever draws, steers
  or sounds reads it there. What was kept and is no choice of ours changes nothing.
- **The ghost** is twelve notes a second in whole numbers, 14 bytes each, about 36 KB for a run. What is kept carries a print of the trail: when the trail or the ground on it changes, the old run is thrown
  away. A change to how a note is written needs a new `ghost.FORM`.
- **V or the top button of a controller** goes from Saddle to Chase to Far and round again. View in Settings makes the same choice. It holds from the countdown through the finish and is kept for the next ride.
  `world_view` follows a rider of your own, even when he comes off. `chase` moves the eye in forty steps and `chase_room` keeps it clear of the ground, walls, trees and finish band.
  In all three views the eye leaves 62 cm for the near edge of the picture and the distance between steps. It slides away from steep ground and eases back into place.
  The front tire feels a steep bank one step ahead. A glancing blow leaves the speed along the wall. A hard blow straight into it throws the rider.
  From behind, your place, time and speed share one tin plate above the trail. The same split as on the bars appears below it.
- **In the saddle** the rider looks down the trail from the countdown on. Speed widens the view without tipping it down. The bars tell the race. A tin card on the left has your place: as you draw level with somebody it goes up, over its pin and folds down behind the others with a clap, and the better one
  was under it all along. The timer on the right counts on drums, and for a moment after each split a flag rolls up in it, white when you are ahead of your best and red when you are behind. The rest of the race its third side looks
  out: dull enamel with the name of the towers cut into it, quiet enough that the flag is an event.
- **They leave the way ahead free.** `line_read(24)` says how much of the bare earth from 6 to 30 m ahead lies behind them. Over a whole race it is less than half a percent. `line_read(25)` says how far out in the picture they reach, 1 being the edge, and a
  narrow picture brings the bars in and up when they lean. `tests/page/ride.test.js` holds them to both. Nothing painted on a drum reaches past the box, so it is seen through the windows only, from wherever one looks.
  They are drawn with the world, so look at them at 1280 by 720 with a share of 0.6 after a change.
- **The number plate** carries the name above and below a glass gauge. During opening blood runs in from the left, and its front shows how much is made (`Plate.run`). On the countdown it runs through in three beats. Go turns down on the last one and clears as the bike sets off. Everywhere else the blood rests at `Plate.level`.
  `tin.Plate` places the paint and metal in one plane. Light rolls across the enamel. Only the letters cast shade on the view. The hose leaves at `title.mouth`, turns down beside the plate and meets the parked bike at `title.cap_from`.
  At the finish the glass tube fills from left to right as the clock counts up to the time of the ride. `title.under` marks the room below it.
  `kit/type/punch.blood` draws the face used on the plate and the timer. The small words lean forward. The countdown stands in the open sky on the right. A narrow picture has smaller letters, and `title.lens` opens until all of the bike is in it.
- **The bike runs on blood.** The heart takes its pace from the engine. It presses on the first step of each number, holds back in a fall and catches when the rider gets up.
  The ride never reads it. Each step can leave a beat for the ears. A picture takes it once. The ears cover it as the engine climbs from 2100 to 5200 turns a minute.
  The gauge hands `title.waiting_line` and `title.counting_line` a fitting in heights from the lower left corner. The other end is the cap or the trail, in meters from the eye.
  The gauge and the line fill together by `title.third`. The hanging strand ends at Go, where the ride line begins.
  Blood has three small jokes: a gulp after a big landing, a slap against the glass in a hard turn or after a fall, and once in ten races a wink. They are at least twenty seconds apart, at most one in either half of the trail,
  and none lasts longer than a second and a half. The seed and the number of the race choose what to look for, without drawing a random number from the ride. The page passes on changes to the device's reduced motion setting through
  `line_motion`. With less motion a few beads and a drop on the glass take their place. A gulp changes the pitch sent to the ears only.

- **Back on the trail.** On `ride.SAID_BACK`, `world_wipe` takes the chase eye to the bike. `wipe_draw` shows the last picture under a splash until it covers the glass, at most twelve steps.
  The race and the rider's hands never wait. `wipe` chooses the hit from the seed and the number of returns, and `ears_wipe` gives it a slap and a squeak. The last drop falls off after 100 steps.
  Another return within three seconds takes 55 steps. With less motion a quiet wash takes 60. `line_read(66)` gives the share under the sheet, leaving out the last drop.

- **Letters** come from `kit/type`. `ink.write` sets a line by its ink, so that edges stand exactly under each other. The colon of a clock is `type.COLON`, which stands in the middle of the figures.

## Choosing a trail

`place.MANY` says how many places there are. With one, nobody sees any of this and nothing of it is made. The title shows the first two side by side with a line of blood between them, behind the one bike.

- **The line gives the chosen place its room.** Left and right, A and D, the stick, the cross of a controller or a thumb send it over. A tap on the narrow side chooses it, a tap on the wide one rides. Escape, or B on a
  controller, leads back from the finish; thumbs have their own line for that.
- **Only one place is shown.** The other one is a picture the game has drawn of itself: `node tools/still.mjs --place 1` writes `web/places/1.webp`, taken by the same eye without the bike but with its shade. It keeps light
  as `x / (x + 1)`, so that sky and shade both fit. Take it again whenever a place looks different where the bike stands.
- **The other place is made while it is chosen.** When the choice has rested on it for 0.3 s, `world.soon` asks the page for it with `Page.soon`, and `web/open.js` makes it beside the shown one: its own copy of the WebAssembly and its own side of the card, six milliseconds of making before every
  picture of the title, about 120 pictures in all. It costs 250 MB more on the card and 110 MB in the page until somebody rides. Whoever rides here after all lets it go. A phone and a card that is already late never make it.
- **Whoever rides where the game is not** makes `Page.go` ask the page for that place. When it is there, the two only swap and the race is counted down at once. Otherwise the page goes on from where it is: Blood draws the opening plate as it fills the gauge, then counts down the race as soon as the place is there.
- **A place brings** `number`, `called` for its large name, and `stand` when the bike should wait somewhere better than at the start. The eye is the same for all of them: low, looking up a little, so that the bike stands in the lower part of the picture. Its heading turns bike and eye together: choose one with `title.sunny` over 0.5, or the
  side one sees is gray, in the open sun, and where `still.mjs` says nearly the same tilt as for the other places, or the bike floats over the ground of the other one.
- **Your best in the other place** is read from what was kept. Whether its trail has changed since only that place can say, so an old time can stand there until somebody goes.
- **`rooms`** in `choose_words.blood` says where everything stands: a place for a plate 1.54 times as wide as high for the name of the game, one of 4.4 to 1 for each trail, clear of each other, the edges, the list of keys and the
  bike's handlebar in every shape of picture. `words.blood` alone says how letters look, so whoever changes them changes nothing else.
- With `world.PAIR` tests can choose the plain slope like a second place.

## A bike that goes where it is pointed

- **Your bike is not the others'.** `Ride.nimble` is on for you alone. It turns as hard as `CARVE` says, at once, at any speed. The tires give what they can and `Ride.carves` pushes the rest at the middle of the weight, so nothing tips over. The lean
  follows the turn and does not lead it. The others turn by their tires. Every number is in `ride_tune.blood`, under Turning.
- **A key that is down steers, alone.** From the first step to the last nothing is added to it and nothing taken away. `Rider.helps` in `ride_help.blood` stands beside every pair of hands, on keys, sticks and glass alike, and acts only while they do not steer: he
  settles the bike after a turn with up to `HELPS` of his own lean, and after two seconds lets go. With the gas alone nobody gets home. Speed help is a choice, and off at first: with it he eases the gas and brakes softly before a bend that cannot be made and beside the trail.
- **Late is worse than weak.** Somebody who sees a quarter of a second late weaves on a bike that answers late. A tenth of a second in the hands, the turn or the nose does more harm than a bike that turns too hard.
- **A hop does not stop the turn**, and a hard turn costs speed (`CARVE_COSTS`), because the tires dig in. Whoever is over the edge and well below the trail is put back at once, and a second time at the same place
  a little earlier on the trail (`Put`), with room to straighten up.
- **Fifth gear is the same on all six bikes.** It carries them to 135 km/h on the flat. Your brakes get extra grip in proportion to what the tires hold. The rider takes part of the dive so the rear wheel stays down.
- **Pulling away stays level.** The rider leans into the gas (`CARVE_LEVEL`), so that the front wheel stays on the ground and the view does not tip up. Weight put back lets it rise. `line_read(47)`, `(55)`, `(56)` and `(57)` are
  the nose, the view and what each wheel carries.
- **From steering alone it never falls.** What throws you off is a wall, a rock, an animal, somebody else, or a landing, and it takes more than it takes the others (`CARVE_FORGIVES`).
- **A good rider made of rules can steer anything, so he is no judge.** `ride_crude.blood` holds the gas, sees a quarter of a second late and presses all the way or not at all. He has to get home on both trails, in `pilot_tests` and with
  `node tools/player.mjs --crude`. Try every change to the steering on him first.

- **Boost.** Hold either Shift, the left bumper or X. On glass roll the right thumb to full gas and slide it left. Up alone never spends blood.
  In `ride_boost` the reserve lasts five seconds and refills in twelve. A dry line needs twelve percent to catch. Falling stops the refill.
  The push goes through the middle of the weight along the ground, only with the rear tire down. The same reserve fills the tank and the tube on the chase plate.
  `ears_boost` gives the rush its own voice. `line_read(64)` is the share left and `(65)` says whether it runs. `node tools/player.mjs --boost` lets the good rider use it on straights.

## Moving on the bike

- **WASD ride.** The arrows and the right stick move the rider. Back takes weight off the fork, forward holds it down, and hanging inside a bend tightens it a little. At the title the arrows still choose a trail.
- **A jump.** The rider can tip the bike either way or lift or drop the nose. Let go and it lines up with the landing. Stay too far over at touchdown and he comes off.
- **One wheel.** Weight back and gas set the angle above the ground. Over a crest the rider keeps that angle above the landing slope. A fresh press in the air tips the bike further. Either hand can lower the front. Only holding both all the way from rest carries him over backward.
- **The picture.** `Ride.pose` carries the shift of weight to `bike_whole_ride` and the eyes. The rider slides along the saddle and stands on the pegs in a jump. His hands stay on the grips and his eyes look past the raised wheel.

## Two thumbs

- **The left thumb slides sideways and the bike leans. The right one goes up for gas and down for the brake.** A thumb means nothing by where it lands, only by where it goes from there, and what it is measured from
  comes along when it goes too far. So nobody has to look down, and turning back answers at once. 56 points of the page, about 9 mm, are all of a lean or all of the gas.
- **A hard pull down in a lean** throws the back out, until the brake is let go. **Pulling the brake anew once the bike stands** puts it back on the trail.
- **Nothing sticks.** A lifted thumb closes the gas within a tenth of a second. When the page changes its shape, every thumb counts as landed anew. A palm is told from a thumb by where it lies and that it lies still, and
  by its breadth only when that is plain, because browsers measure it very differently.
- **The race waits** when both thumbs have been off for two seconds, or the page goes out of sight, and goes on when both are back. Quit leads back to the bike on its stand. After a race a line leads there too.
- **`Raw.glass`** says whether hands hold the glass: from the first touch to the first key or button, and from the beginning on a machine whose first pointer is a finger. Without it not one step is different.
- **In a tall picture with thumbs the bars stand higher**, so that thumbs lie on tank and knees and hide neither card nor timer.
- **Sound and the whole screen** may only be asked for when a touch lifts. The whole screen is asked for on held machines until it was given once, and never again. Some phones never give it.
- `node tools/grips.mjs` holds thumbs against keys, and `node tools/phone.mjs` takes pictures and films with the thumbs drawn over them. Both simulate them in a desktop browser.

## Life on the trail

- **Somebody is always there**: a rider ahead with dust hanging behind him, a long line of sheep over the ridge, a family waving.
- **Bighorn on sandstone.** The ram, ewe and lamb come from `utah_life` and `beasts_bighorn`. The shape of a ledge and where its feet go come from the same numbers. For portraits use `--place 1 --spot ram1`, `ewe1`, `ram10` or `ram200`.
  A fall of stones and a ram on the skyline announce thirteen at 2,840 m. Each drops to the lip, springs across the trail through a break in the shadow of the city and bounds out onto the rim. The last lamb turns to look and calls before it follows.
  In `flock_bounds` the speed of the approaching bike sets the timing. At the lip each waits for room among all six bikes, checking the height of the jump at both ends of each rider’s path under it. The landings throw stones and dust and sound in `ears_bighorn`.
- **In the Dolomites nobody has a place on the map.** The great flock, two loose groups of sheep and one family stand where the spots `flock`, `spur` and `bank` look. For the others the lines and parties in `dolomites_life.blood` name a part of the trail and a share of it, and `grounds` finds the best spot there: gentle, grassy, free of trees and stones. When the
  trail or the mountain changes, everybody finds a new one.
- **Sheep and people are part of the race**: they move in steps, from the seed and the bikes alone. Sheep in a line make room late and close it again, and everybody can ride into one. People step aside.
- **The great line streams.** In `flock_stream.blood` it walks as one body: up along the trail on the left, across, and up the slope on the right. Everybody has a place in it, and `Flock.herd` deals
  the places: stragglers first, then clumps of three to seven, two and three deep, with gaps between them. Whoever is in the way of a bike hops clear of it 7 to 9 m before it, sooner for a fast one, and is drawn back to
  that place, so the gap is a good meter to each side, travels with the bike and closes behind it. A touch costs at most about half a meter a second and never a fall. A new race deals anew who hops early.
  Everything there is measured along the trail, so the trail may bend.
- **A person turns from the hips.** Head and chest follow whoever comes, each after a moment of his own, and the feet come after in steps when that is no longer enough. A rider on his bike has the same patience: `Sits` is
  how he sits just now, and a leg, a hip and a back take several steps to get where `stance` wants them.
- **Whoever stands, stands on one leg.** The other knee is loose, the hip goes out over the leg that carries, elbows and gaze are each one's own, and some have a hand on the hip. `beasts_paint.blood` draws all of it from the luck of each.
- **Feet stand while they carry.** `beasts.paces` is the one gait for all: a foot on the ground goes back exactly as fast as the body goes on, and is carried ahead in between. Whoever turns takes steps for it, and nobody
  turns faster than `flock` allows.
- **Animals are asked `Comer.passes`**: how soon a bike is closest, how close that is, and on which side.
- **Dust and stones are written down once**, when they are thrown. Where they are later follows from the time, so the graphics card works it out. They change nothing in the race.
- **Powder belongs where the earth is bare and wide, or a wheel slides.** A thin ribbon in turf gives a wisp, grass nothing, and the worn turf beside it next to nothing. A sliding wheel throws it to the outside of the bend. It lies low along the ground, no higher than a rider's hip, and never hides the rider, the crest or the
  valley. `dust.ENOUGH` keeps a whole pack from adding up to a wall.
- **A sheep is one of four builds**: woolly, shorn, a lamb, or an old one with horns. `BREEDS` in `beasts_sheep.blood` holds their measures, and `flock.Sheep.build` says who is which. Color, dark face, paint of the owner and bell follow from its luck.
- **Wool is locks**: short tongues that hang over each other, dark at the root and round at the tip, over a thousand on a woolly one. All of them stand up to 15 m away. By 20 m two thirds have shrunk into the body, by 42 m the rest, and the body
  grows as thick as they were, so nothing jumps. They lie in the mesh in the order in which they go, so a farther sheep draws fewer faces of the same mesh.
- **Two fleeces never run together.** Up close every sheep is told where its two nearest neighbors stand, and the wool that faces them lies in shade.
- **They look at you.** `Sheep.watch` turns the head of whoever is within 26 m of a bike. Ears flick and eyes blink on the graphics card, and nothing in the race depends on it.
- **What the card interpolates can lie outside its corners** at the edge of a thin face. Clamp it before it goes into a color: a color below 0 becomes a black dash in the streaks.
- **A new animal** needs its solid in `beasts_solid.blood` and its joints in `beasts.blood`, with up to ten parts that stride, nod, wave, bend at the elbow, wag, flick or beat.
- `node tools/look.mjs --spot sheep`, `crossing`, `family`, `walkers` and `marmot` show them close, `sheep1`, `sheep3` and `sheep8` one from so many meters away, and `shorn`, `lamb` and `horned` the other builds.

## A picture

| Pass | What | Begins and ends |
| --- | --- | --- |
| `SUN_WORLD` | the sun's shade of what never moves, once when the game opens | 7.2 km across, 1.8 m a point |
| `SUN_NEAR`, `SUN_MID` | the shade near the rider, every picture | 52 m and 380 m across |
| `COCKPIT` | bars, gloves, tank, front wheel | 4 cm to 6 m |
| `NEAR` | ground, grass, stones, riders, animals, and any of the city that hangs low | 0.25 to 112 m |
| `FAR` | city, valley, towers, trees, and the sky last | 100 m to 60 km |
| `finish.end` | streaks, glow, film, screen | |

Each pass has its own slice of the depth (`finish.within`), the cockpit in front of what is near and that in front of what is far, and depth is wiped once. A thing that is less than 112 m away is drawn in `NEAR`, one farther
than 100 m in `FAR`, and one that reaches across is drawn in both. `scene.draw` goes from the nearest to the farthest, so what is hidden is never painted. What one looks through (the ghost, clouds, dust) comes
after everything solid of all passes, farthest first, with `OVER` or `ADD`.

A part draws the same mesh in every pass. Its program sees `B0_frame`, where only `see` differs:

```blood
let corners = shade.piece("house_corners", [light.frame()], shade.Glsl"""
    layout(location = 0) in vec3 place;
    out vec3 from;
    void main() { from = place - eye.xyz; gl_Position = see * vec4(from, 1.0); }
    """)
parts.program(mut book, 300, "house", corners, shade.piece("house_points", [sky.surface()], shade.Glsl"""
    in vec3 from;
    out vec4 color;
    void main() {
      vec3 n = normalize(cross(dFdx(from), dFdy(from)));
      vec3 c = lit(vec3(0.4, 0.3, 0.2), n, sunlit(from, n), 1.0);
      color = vec4(air(c, from), length(from));
    }
    """))
parts.program(mut book, 301, "house dark", corners, light.dark())     // for the three passes of the sun
```

- **The fourth number of a color is how far away the point is.** The streaks read it. In the cockpit it is 0, and nothing there is ever smeared.
- **The day of a place** stands in every program as `SUNLIGHT` and the names in `game/sky_day.blood`. `sky.air()` has a gap for it, which the book fills when the programs are made. Where the sun is comes with the frame.
- **`sky.surface()`** brings `lit`, `shine`, `sunlit`, `around_light`, `air` and `sky`. `open` is how much of the sky a place sees: 1 on a ridge, 0.1 under a beam.
- **`sky.chance()`** brings numbers that look like chance and noise made of them.
- Samplers `t14` and `t15` hold the sun's shade. A part uses `t0` to `t13`.
- The streaks are half of the speed. They come from how the eye moves and turns, for a shutter of 14 ms, whatever the frame rate.
- **Its bars are heard as well.** For every picture the rider asks straight to each side how far the rock is. A bar gives sound back when it stands three meters over him, and more the farther away it is, so give a bar the height that is drawn.
  One high over the trail that nobody can meet, such as the span of an arch, is there for the ears alone. Between two walls close by the sound is hollow, and one window on either side opens it. In Utah it closes under the arch and is gone where the view opens.
- **A solid of a place's own exists twice too**, as a mesh and as bars, and both come from the same few functions that say where a foot of rock stands. `Bodies.smooth` makes rows of corners round, and corners left alone are flat. A wall that leans over is a few bars, one above the other. The ground under it stays what the map says.
- **Trees have three meshes** for three distances, and two of them for a machine that cannot keep up (`land_trees.spans`). Between two of them the boughs of one draw in while those of the other come out, so nothing pops. Every tree shapes its boughs by its own number. How far the woods come up to the crest
  is in `life.edge` and again in `wood_edge` of `land_paint`.
  `life.standing` is what bikes run into and people keep clear of, so changing it changes races. `life.seen` is how the same trunks look, with low pine between them that gives way.
- **The ground exists twice**, for the wheels in `land.blood` and `land_surface.blood` and for the card in `land_field.blood`, with the same numbers and the same chance. Whoever changes one changes the other, or wheels sink into what is seen.
- **The trail can cross a hollow eight meters above the hill.** Before leaving out a small square, `land_tiles` checks the trail's height too. The ends of both passes are measured straight ahead, all the way to the corners.
  Both paints keep the trail's height through cells two meters apart. Run `node tools/holes.mjs --from 1196 --to 1204 --step 1` to check the turn after the wall. It reads distances before streaks and checks them against the ground under the wheels.
  At the same spot in two pictures it compares heights. The test lists the meters where it finds gaps or jumps, and fails if the rider cannot cover the stretch.
  Omit the range for a whole ride. Add `--crude`, `--place 1`, `--pace 0` to `--pace 9` or `--at x,y,z,yaw,pitch` for another rider, place, level of detail or eye.
- **Only what a place has is made**: no program, mesh or picture for grass, crags, the pale wall or a city where there is none.
- **Some shape is for the eye alone**, and lies where no wheel goes or is too small to feel. The pale wall and the outcrops on the bank are drawn by `land_wall`, carved out of the ground a wheel would meet, and `land_field` keeps its own ground
  out of the way behind them (`skinned`, `banked`). Where the bare earth widens before a jump or in a bend, `fray` breaks its edge into islands and lines; the wheel feels the plain ribbon of `trail_wear`.
- **A stone lies on ground that is drawn**: `land_wall.rests` and `lies` say how high that is, and that nothing lies where a crag stands. A test asks it for every loose stone there is.

## Spots

A spot is a name for a fixed moment: place, speed, lean, light. `tools/look.mjs --spot bike` takes its picture, and `--at` one from anywhere. The same spot before and after a change shows what the change did.

| Spot | What it shows |
| --- | --- |
| `city` | 1300 m along, at `x -10, z -1088`: towers left, a beam across the top, a rider ahead with dust, sheep, cockpit below |
| `bike` | the whole bike from the front left, on the trail, on its stand |
| `shade` | in the dark of a beam, underside filling the top of the view |
| `ridge` | the edge, with the city on both sides |
| `start`, `finish` | the first and the last picture of a race |
| `rear`, `side`, `jump`, `slide` | one rider close by: leaning ahead, from the side, in the air, a foot out |
| `fall1` to `fall9`, `thrown1` to `thrown9` | so many tenths of a second after coming off: sliding away in a turn, and stopped dead and over the bars |
| `coast`, `gas`, `touch`, `brake`, `letgo` | what the hands do, from the saddle. With `--ride 300` they are seen that far along |
| `pack`, `ghost`, `trail` | five riders, two of them as ghosts, and the same view without anybody, to measure what they cost |

## Budgets

| What | At most |
| --- | --- |
| a step, with six bikes | 0.15 ms |
| Blood's work for a frame, with sound | 3 ms |
| the graphics card, on an M5 Pro at 1920 by 1200 real pixels | 10 ms |
| from opening the file to the start screen, on an M5 Pro | 3.5 s the first time, 2 s after that |
| until the plate is on the screen, there | 0.5 s |
| `dist/index.html` without songs | 4 MB |
| `dist/index.html` with both songs | 11 MB |

## Fast enough

A picture is on time when it comes a sixtieth of a second after the one before, on a screen of any speed. A whole race on an M5 Pro should have none that is late, at 1920 by 1200 and full screen.

A machine that cannot keep up, because the screen is big or it does other work as well, gives up points before it gives up smooth movement. `web/main.js` tells `line_frame` how long the last picture really took,
and `kit/pace` answers with a share of the width and height, from 1 down to 0.6 in steps of a tenth, and then with five steps of what else can go. How long pictures take is all that counts, never the name of a machine:

| Step | What goes |
| --- | --- |
| 1 to 4 | points: 0.9, 0.8, 0.7 and 0.6 of the width and height |
| 5 | two samples a point instead of four |
| 6 | every second blade of grass, the rest broader, and the finer houses of the city only nearer by |
| 7 | one sample a point |
| 8 | points once more: 0.5 of the width and height |
| 9 | the plain paint, fewer corners, and 0.45 of the width and height, as below |

- **Down** after six late pictures in a row, or one in ten for about two seconds, and three steps at once when they take four times as long as they may. The first pictures, a tab that was away, and the moments after a change of size do not count.
- **Up** by one step where a race begins, when half a minute went by without a step down. Never during a race, so nothing flickers.
- **The canvas keeps its size.** Only the pictures the world is drawn on shrink, and the last step stretches them, so what is written on it is always sharp. A browser lets everything in flight finish before it
  gives a canvas another size, about 60 ms on a busy Mac. New pictures cost less than one.
- **The race does not know.** The view has the shape of the canvas whatever the share, and nothing that rides reads it.

- **A rhythm.** With all steps gone and still behind, `Pace.turn` leaves out turns of the screen so that pictures come evenly, thirty a second or twenty. From twenty it tries thirty again after a while.

The last step is made of things that are each hard to see at that size:

- **`game/land_plain.blood`** paints the ground. Its colors come from `land_paint` as they are there, so whoever changes those changes both. What is slow is to find out for every point where the trail runs and what lies there: the corners of
  the squares are asked instead, and only beside the trail is a point asked again. A place whose ground is not `land_paint.points` keeps its own paint. The city is painted as if it stood twice as far away, and an edge of shade is looked at four times instead of eight.
- **Fewer corners**: a third mesh for trees, a fourth of the faces on rocks that are not close, `shape.fewer` for the bike under the rider's hands, animals and people in the shape of somebody farther away, a third of the grass.
- **Taking turns**: the wider shade is drawn for one picture, and one of the two maps the grass stands on for the next. The hill throws no fine shade of its own.
- Its programs are made when step 8 is reached and not before. The card makes them on the side, and `Card.ready` says when. Taking them over costs a slow machine about a third of a second, once, and a slow machine gets there while the title is up.

On an Intel UHD Graphics 630, a laptop chip of 2018, at 1920 by 1080, a picture takes 150 ms with everything, 95 ms after step 4, 50 to 55 ms after step 8, and 31 to 37 ms after step 9. Thirty a second are steady on most of the way and twenty where the
trail looks down on the whole valley, five seconds after the first late picture. When the chip gets hot it is a third slower.

### Drawn only when it can be seen

- **Behind a hill** nothing is drawn. For every picture `land_ridge` follows 56 rays over the ground. Trees, houses, towers and the wall ask it with the height of their top.
- **Beside the picture** neither: grass goes in small parts, each asked as a box. An animal is in one run of the rows for each pass that needs it. Beside a wall or a rock the height of the grass is not guessed closely.
- **The wider shade is thrown by a plainer shape** than the one that is seen, as plain as a point of that shade is big.
- **What lies side by side goes together**: the parts of a row of grass, the squares of a wood, and up to `BRIDGE` trees nobody sees between two that are.
- At 1,610, 1,980 and 3,170 m, where the ride is dearest, a picture at 1920 by 1200 has 4 to 5.5 million triangles in at most 450 draws. Count again after adding something big.

### Kind to the driver

A driver takes its card for dead when the card does not stop for somebody else in time, and starts it again. An Intel driver on Linux waits 0.64 s. A card can often be interrupted only between two drawings, and a laptop's card gets slower when its
processor is busy: that UHD 630 falls from 1150 to 100 MHz, and everything takes twelve times as long. So a drawing of 0.06 s is one of 0.7 s on a bad day.

- **No drawing takes long.** The ground goes to the card a few squares at a time (`land_draw.AT_ONCE`), a mesh of more than 96,000 corners in several goes (`List.draw`), and the letters in thirty. Somebody else waits at most 0.02 s for that chip, and 0.2 s
  when it is slowest. A new part whose one drawing takes more than 0.02 s there is cut too.
- **No line.** `Card.behind` says how many lists the card has not finished. With two of them no picture is asked for, and the world goes on without. It is known anew only when the page has breathed, so whoever calls `frame` in a loop, in a test or a
  tool, waits between two pictures.
- **When the card is taken away** the world stands still, everything is made again and goes on. After the second time only as much is asked for as at the last step. After the third within ten minutes the page stops and says so.
- **Before measuring on somebody's machine** see that nobody uses it, begin with one picture, then ten seconds, and read the kernel's log after each run.

`line_read(21)` is the share and `line_read(33)` the steps after it, 0 to 5. With `world.STEADY`, as in `look`, `film` and `measure`, it is always 1. `node tools/measure.mjs --ride 2140 --pace` lets it work as for a player and prints `share`, `least` and how many pictures were `late`.

## Other people's machines

The page needs WebGL2 that can draw on half floats, WebAssembly, `DecompressionStream`, and sound worklets for the sound. It holds about 40 MB of its own memory, and about 310 MB on the graphics card at 1920 by 1080.

- **The same race everywhere.** A race with seed 7 and the rider made of rules ends in the same `line_read(20)` in Chrome, Firefox, WebKit and Safari as in Node. `tests/page/bridge.test.js` holds each browser to it.
- **When it cannot run it says so**, in one sentence what is missing and in one what to do. `web/sorry.js` has the words, except those for a browser too old to read it: they stand in `web/index.html` and show by themselves four seconds
  after the page has arrived, unless the game says that it has begun. The name above them is drawn from the outlines in `kit/type`.
- **A card that goes away** and comes back gets everything made again, also while the game is still opening. After six seconds without one the page says so, and takes it back when the card returns.
- **Try a browser** with `BROWSER=firefox` or `BROWSER=webkit` before any tool or `pnpm test:page`. They come with `sfw pnpm exec playwright-core install firefox webkit`. `node tools/visit.mjs` opens the packed page as a stranger would,
  from a web address, or from the disk with `--disk`, and says how long it took to open, how many pictures came a second and whether there was sound. WebKit is near Safari and not the same.

### Something held in the hand

A page without a mouse, on a screen for fingers, opens the game with `world.POCKET`. `pace.gentle` then never draws more than sixty pictures a second, whatever the screen can, and takes two samples a point from the beginning. No screen gets more than two
points to one of the page each way, so a phone with three draws 780 by 1688 of 1170 by 2532, and holds about 230 MB on the card.

- **What memory goes to**, at that size: 32 MB for the samples, 21 for the pictures of the world, 60 for corners and faces, 50 for the shade of the sun, 29 for the quarters of the city, about 3 for the letters.
- **Opening is cut into short pieces**, none longer than about 0.15 s on a fast machine and 0.9 s on one six times as slow. The shade of the whole world is drawn in three parts. `scene.share` weighs the pieces by how long they take. `line_opening` draws the plate on the canvas as each part is made, once a picture of the screen at most.
- **Programs get ready beside the making.** A browser finishes a program only when it is drawn with for the first time, which takes from a hundredth to half of a second each and three seconds for all of them on a machine that has never seen them. So `scene.start` starts every one that needs no mountain right after the letters', and `scene.warm` draws one corner with each into a single point as soon as the browser has them, a part at a time, while the mountain, the city and the bikes are still being made. A mesh can say how it lies before its numbers are there, so nothing has to be made first. Nothing on that way may ask the card a question, because the answer waits for everything it has been told before. Whoever makes a program adds it to `scene_warm.blood`; a page test names any that is still cold when the opening ends.
- **Solids are laid through a window** of twelve layers (`kit/shape/skin.blood`), so the finest of them takes no more memory than a coarse one.

### Music

[The recordings](../web/music/README.md) come last in the packed file. The game opens while they arrive.
`Page.music` gives the page a recording, take, gain, time to reach it, loop marks and a hold. A new take starts at zero.
Pause keeps the sample at the press, fades out over 120 ms and stops both pieces. Resume fades in over 100 ms from that sample.
`web/music.js` plays two short pieces in turn on the same clock as the engine, with a 32 ms crossfade just before the beat that starts the loop.
The browser reads bytes from the page itself, even from a disk. No separate player or extra permission is needed.

Each step above silence adds 1.2 dB. At the speaker, `game/music_sound.blood` dips the song around 100 and 1700 Hz to leave room for the engine and road.
The same worklet adds both sounds and rounds the loudest peaks toward 0.86 without delaying a sample. With no music the samples pass through unchanged.

### The policy

The packed page runs under this `Content-Security-Policy`, and nothing tighter. `node tools/policy.mjs` prints it for `dist/index.html`, with the real prints of the script and the style, which change with every build:

```
default-src 'none'; script-src 'sha256-...' 'wasm-unsafe-eval' data:; style-src 'sha256-...'; img-src data:;
require-trusted-types-for 'script'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
```

| Part | Without it |
| --- | --- |
| `'wasm-unsafe-eval'` | nothing runs |
| `data:` for scripts | no sound: what runs beside the speaker has to come from an address, and this is the only one that also works from a disk |
| `data:` for pictures | the empty icon is refused, and the browser says so in its console |

The page carries it in a `<meta http-equiv>` near its top, so it also holds from a disk and from a host that sends no headers. `frame-ancestors` works only as a header, so a host should send the whole policy as well. The page has to come over https,
or browsers give it no sound.

## Working

You need the Blood named in `workspace.blood` (any toolchain finds it there), Clang and lld 19 or newer, Node 24 or newer, pnpm and Chrome.

| To | Do |
| --- | --- |
| set up | `sfw pnpm install` |
| test Blood | `blood test`, and at the end `blood check` and `blood lint`. Tests tagged `native` are too big for CI's machine and run only here. On a busy machine give them time: `blood test --timeout 90` |
| build the wasm | `pnpm build` |
| find mistakes in programs | `node tools/shaders.mjs`, which names the Blood file and line |
| take a picture | `node tools/look.mjs --at x,y,z,yaw,pitch --run 2 --hands KeyW --out out/a.png` |
| let a rider made of rules take whole races | `node tools/player.mjs --every 20 --races 3`; `node tools/look.mjs --ride 2050` takes a picture from the saddle that far along |
| see how races go | `node tools/chase.mjs --races 24`: how long somebody is ahead, passes, places, for three riders made of rules |
| film a real run, with its sound | `node tools/film.mjs --from 1900 --seconds 20 --out out/film.mp4`, which needs FFmpeg. Motion shows what a picture hides |
| time a frame | `node tools/measure.mjs --size 1920x1200` |
| hear a made-up ride | `blood run hear.main --release`, then listen to `out/hear/` |
| see the trail and the mountain without a graphics card | `blood build survey.main -o out/survey`, then `out/survey map out/a.ppm`, or `eyes <meters along>` for a rider's view; `tools/survey/survey.blood` lists the rest |
| play | `pnpm start`, or `node tools/pack.mjs` and open `dist/index.html` |
| test the page | `pnpm test`, and `pnpm test:page` for the finished wasm in a browser (FFmpeg makes two test tones) |
| visit the packed page | `node tools/visit.mjs`, see [Other people's machines](#other-peoples-machines) |

- `web/bloodline.wasm` and `dist/` are built files and stay out of the history.
- Look at what you made. A part that is seen or heard is finished when its picture or its sound has been judged by eye or by ear, not when it compiles.
