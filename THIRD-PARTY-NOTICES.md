# Third-party notices

Bloodline contains work by others. Each part is listed with where it is, who made it and its license, and keeps that license. "The game" is the compiled `bloodline.wasm` and the packed file, `dist/index.html`.

## Music

John Farmer made “Redline Over Tre Cime” and “Through The Red Arch” with Suno for Bloodline. The game’s code license does not cover these recordings. You may pass them on unchanged, as part of the game or of your own copy of it, and never for money.

## Libraries and typefaces

- **Blood**, library and runtime code compiled into the game. https://github.com/anomalyco/blood
  Copyright (c) 2026 Anomaly. MIT License.
- **musl**, remainder and multiply-add inside Blood's runtime, in the game. https://musl.libc.org/
  Copyright © 2005-2020 Rich Felker, et al. MIT License.
- **FDLIBM**, arctangent, arcsine and constants of the exponential inside Blood's library, in the game. https://www.netlib.org/fdlibm/
  Copyright (C) 1993 by Sun Microsystems, Inc. FDLIBM notice.
- **Archivo**, outlines as numbers in `kit/type/archivo.blood`, and the game. https://github.com/Omnibus-Type/Archivo
  Copyright 2020 The Archivo Project Authors. SIL Open Font License 1.1, in `kit/type/OFL.txt`.
- **Bodoni Moda**, outlines as numbers in `kit/type/bodoni.blood`, `kit/type/bodoni_small.blood` and the name in `web/index.html`, and the game. https://github.com/indestructible-type/Bodoni
  Copyright 2020 The Bodoni Moda Project Authors. SIL Open Font License 1.1, in `kit/type/OFL.txt`.

The outlines were changed: overlaps removed, curves rounded to whole numbers, and the 1 of Bodoni Moda given a sloping flag. Neither face declares a reserved font name.

## Functions

- **Smooth minimum**, cubic in `kit/shape/solid.blood` and quadratic in `game/land_grain.blood`, and the game. https://iquilezles.org/articles/smin/
  **Distance to a rounded box, a capsule, an ellipsoid and a polygon**, in `kit/shape/solid.blood` and `kit/shape/flat.blood`, and the game. https://iquilezles.org/articles/distfunctions/
  **Normal from four places, and open sky from five steps**, in `kit/shape/skin.blood`, and the game. https://iquilezles.org/articles/normalsSDF/
  **Noise looked up in a picture**, in `game/bike_whole_look.blood`, and the game. https://www.shadertoy.com/view/4sfGzS
  Copyright (c) Inigo Quilez. MIT License.
- **Bump mapping without coordinates**, in `game/bike_look.blood`, `game/bike_whole_look.blood`, `game/land_things.blood` and `game/utah_paint.blood`, and the game. Published by Morten S. Mikkelsen in "Bump Mapping Unparametrized Surfaces on the GPU", 2010, and known in this form from three.js. https://mmikk.github.io/papers3d/mm_sfgrad_bump.pdf https://github.com/mrdoob/three.js
  Copyright © 2010-2026 three.js authors. MIT License.
- **PCG**, the random numbers in `game/parts.blood`, and the game. https://www.pcg-random.org/
  Copyright (c) 2014-2017 Melissa O'Neill and PCG Project contributors. MIT License.
- **xxHash**, the last steps of its 32-bit hash in `game/land_grain.blood` and `game/land_field.blood`, and the game. https://github.com/Cyan4973/xxHash
  Copyright (c) 2012-2021 Yann Collet. BSD 2-Clause License.
- **Hash Prospector**, 32-bit hashes in `game/sky.blood` and `kit/tone/tone.blood`, a number for one in `game/land_grain.blood` and `game/land_field.blood`, and the game. https://github.com/skeeto/hash-prospector
  By Christopher Wellons. Released into the public domain.

## Methods

These were published as a method or a formula, without a license. The code here is Bloodline's own unless it says otherwise.

- **Interleaved gradient noise**, one line in `game/finish.blood`, `game/sky.blood`, `game/ink.blood` and `game/bike_whole_look.blood`, and the glow made of 13 looks down and 9 up in `game/finish.blood`: Jorge Jimenez, "Next Generation Post Processing in Call of Duty: Advanced Warfare", SIGGRAPH 2014.
- **A sine made of two parabolas**, with its two constants, in `kit/tone/tone.blood`: Nicolas Capens, "Fast and accurate sine/cosine", DevMaster forum.
- **Filter that stays steady while its pitch moves**, in `kit/tone/tone.blood`: Andrew Simper, Cytomic, and Vadim Zavalishin, "The Art of VA Filter Design".
- **Xorshift random numbers**, in `kit/tone/tone.blood`: George Marsaglia, "Xorshift RNGs", 2003.
- **Shine of rough surfaces**, in `game/sky.blood` and `game/bike_whole_look.blood`: Trowbridge and Reitz 1975, Schlick 1994, Walter and others 2007, and Brian Karis, "Real Shading in Unreal Engine 4", 2013.
- **Rivers that cut a mountain**, in `game/land_water.blood`: Jean Braun and Sean Willett, "A very efficient O(n), implicit and parallel method to solve the stream power equation", 2013.
- **Fewer faces by joining corners that lie close together**, in `kit/shape/fewer.blood`: Jarek Rossignac and Paul Borrel, "Multi-resolution 3D approximations for rendering complex scenes", 1993.
- **Joints between pieces of rock**, in `game/utah_paint.blood`: Steven Worley, "A cellular texture basis function", 1996.
- **Mountain crests out of noise**, in `game/land_grain.blood`: F. Kenton Musgrave, in "Texturing and Modeling: A Procedural Approach".

## MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## BSD 2-Clause License (xxHash)

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

* Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

## FDLIBM notice

Copyright (C) 1993 by Sun Microsystems, Inc. All rights reserved.

Developed at SunPro, a Sun Microsystems, Inc. business. Permission to use, copy, modify, and distribute this software is freely granted, provided that this notice is preserved.
