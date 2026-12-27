# pace

Smooth before sharp. A game tells `Pace.took` how many seconds went by from one picture to the next, and `share()` says how much of the full width and height to draw, from 1 down to 0.6 in steps of
a tenth. `of(points)` is a width or a height at that share. When that is not enough, `plain()` goes from 0 to `PLAINER`: how much else the game should do without, whatever that is there. With the last two the share is 0.5 and 0.45. Far behind, three steps go at once.

- **Points go** when the game falls behind sixty pictures a second and stays behind: six late in a row, or one in ten for about two seconds. One late in 25 is let go, and so is a single hitch, however long. Screens of 50, 120
  or 144 pictures a second are not late.
- **Points come back** only in `again()`, called where something begins anew and nobody minds: one step, when half a minute went by without giving anything up. In between the share only ever goes down, so it never flickers.
- **What says nothing is left out**: no time at all, one long gap, unless another comes within three seconds, the first moments after a beginning or a change of size. `quiet()` tells of anything else, such as a window that was made bigger.
- **When fewer points are no use**, because the screen shows only thirty a second or something else is slow, all of them come back at the next `again()`.

It knows no clock: the same times give the same answers. A handful of numbers, no allocation.

`turn(seconds)` says at every turn of the screen whether a picture should be drawn now. When everything is given up and sixty a second still cannot be kept, it finds a rhythm that can: thirty a second, or twenty, evenly, and
steps come back at the next beginnings while that is kept. From twenty it tries thirty again after eight seconds, then after sixteen and so on, so that one hard view does not slow down the rest. `gentle()` is for something held in the hand: never more than sixty, on a screen of any speed, and at least the first step of `plain()`.
