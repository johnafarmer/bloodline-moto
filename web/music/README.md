# The two recordings

A song has the number of its place. The page can play with either file absent.
The masters stay outside the repository. See [the music credit](../../THIRD-PARTY-NOTICES.md#music).

| File | Trail | Master | Length | Gain |
| --- | --- | --- | --- | --- |
| `0.mp3` | Dolomites | `redline-over-tre-cime.wav` | 180.20 s | -0.6 dB |
| `1.mp3` | Utah | `through-the-red-arch.wav` | 174.36 s | -0.4 dB |

Use one constant gain for the whole recording, for about -16 LUFS integrated and peaks below -3 dB.
From the root of the game with the two stereo WAVs in `$masters`, this makes both files.

```sh
encode_song() {
  ffmpeg -v error -i "$masters/$1.wav" -map 0:a:0 -map_metadata -1 -af "volume=${2}dB" \
    -ar 48000 -ac 2 -c:a libmp3lame -b:a 112k -reservoir 0 -write_xing 0 -id3v2_version 0 "web/music/$3.mp3"
}
encode_song redline-over-tre-cime -0.6 0
encode_song through-the-red-arch -0.4 1
```

Keep these settings. Each 24 ms frame takes 336 bytes, stands on its own and has no tags or cover.
The page unpacks about four seconds at a time. The marks in `game/place.blood` are seconds
from the start of the master, at the beats either side of the sixteen bars to repeat.
