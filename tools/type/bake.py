# Writes the outlines of a face down as numbers in a Blood file. Runs on a developer's machine, once for each face.
#   python bake.py FONT.ttf name out.blood [axis=value ..] [--flag]
# With --flag the 1 of a face with flat hairlines gets a flag that slopes, in the manner of the old cuts, so that it is never taken for an I.
# Needs fonttools, skia-pathops and uharfbuzz. The face must be under the SIL Open Font License; its license lies beside the file.
import sys, io
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.ttLib.removeOverlaps import removeOverlaps
from fontTools.pens.basePen import BasePen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.cu2quPen import Cu2QuPen

SIGNS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.,:+-\u2212'\u2019\u2013\u00aa\u00ba/!?&()"
src, name, out, *axes = sys.argv[1:]
flag = '--flag' in axes; axes = [a for a in axes if a != '--flag']
font = TTFont(src)
if axes: font = instantiateVariableFont(font, {k: float(v) for k, v in (a.split('=') for a in axes)}, inplace=False)
cmap, em = font.getBestCmap(), font['head'].unitsPerEm
have = [c for c in SIGNS if ord(c) in cmap]
# A colon between figures stands in the middle of their height. It has a sign of its own, U+2236, made of the plain one.
RAISED = '\u2236'; have.append(RAISED); have.sort(); like = lambda c: ':' if c == RAISED else c
if 'glyf' in font: removeOverlaps(font, [cmap[ord(like(c))] for c in have])
buf = io.BytesIO(); font.save(buf)
hbf = hb.Font(hb.Face(buf.getvalue())); hbf.scale = (em, em)
glyphs = font.getGlyphSet(); scale = 4096 / em
r = lambda v: int(round(v * scale))

class Pen(BasePen):
    def __init__(s, g): super().__init__(g); s.all = []
    def _moveTo(s, p): s.c = [p]
    def _lineTo(s, p): q = s.c[-1]; s.c += [((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), p]
    def _qCurveToOne(s, a, p): s.c += [a, p]
    def _closePath(s):
        if s.c[0] != s.c[-1]: s._lineTo(s.c[0])
        s.all.append(s.c)
    _endPath = _closePath

def sloping(all):
    """The 1 once more: its foot, stem and hairlines as they are, and a flag that falls away from the top of the stem to the left."""
    on = [p for k in all for p in k[::2]]; xs, ys = sorted({round(p[0]) for p in on}), sorted({round(p[1]) for p in on}); left, right, top = xs[0], xs[-1], ys[-1]; hair = ys[1] if ys[1] > 2 else ys[2]
    start, a, b = xs[1], *xs[2:4]; low = top * 0.845
    p = Pen(None); p._moveTo((left, 0)); [p._lineTo(q) for q in [(left, hair), (a, hair), (a, low - hair), (start - 14, low - hair), (start - 14, low)]]
    p._qCurveToOne((a + (b - a) * 0.30, low + (top - low) * 0.06), (b - (b - a) * 0.20, top)); [p._lineTo(q) for q in [(b, top), (b, hair), (right, hair), (right, 0)]]; p._closePath()
    return p.all[0]
def width(t, **f):
    b = hb.Buffer(); b.add_str(''.join(map(like, t))); b.guess_segment_properties(); hb.shape(hbf, b, {'kern': True, 'liga': False, **f}); return sum(p.x_advance for p in b.glyph_positions)
codes, wides, starts, points = [], [], [], []
for c in have:
    pen = Pen(glyphs); glyphs[cmap[ord(like(c))]].draw(Cu2QuPen(pen, em / 1000) if 'CFF ' in font else pen)
    if c == '1' and flag: pen.all = [sloping(pen.all)]
    codes.append(ord(c)); wides.append(r(width(c))); starts.append(len(points))
    if c == RAISED:
        ys, tall = [p[1] for k in pen.all for p in k], BoundsPen(glyphs); glyphs[cmap[ord('0')]].draw(tall)
        up = (tall.bounds[1] + tall.bounds[3] - min(ys) - max(ys)) / 2; pen.all = [[(x, y + up) for x, y in k] for k in pen.all]
    for k in pen.all: points.append(len(k)); points += [r(v) for p in k for v in p]
starts.append(len(points))
# How much closer or farther two letters stand than their widths say.
kern = []
for a in have:
    for b in have:
        k = r(width(a + b) - width(a) - width(b))
        if abs(k) >= 12: kern.append((ord(a) << 16 | ord(b), k))
os2 = font['OS/2']
def rows(values, wide=168):
    lines, line = [], ''
    for v in values:
        t = f'{v}, '
        if len(line) + len(t) > wide: lines.append('    ' + line.rstrip()); line = ''
        line += t
    return '\n'.join(lines + ['    ' + line.rstrip()])
rec = {n.nameID: str(n) for n in font['name'].names}
text = f'''// The outlines of {rec.get(16, rec.get(1))}{" " + " ".join(axes) if axes else ""}, as numbers. {rec.get(0, "").strip()}
// SIL Open Font License 1.1, in OFL.txt. Written by tools/type/bake.py{", which gave the 1 its sloping flag" if flag else ""}. 4096 to the em. Each outline is how many places it has, and then the places: on the
// curve, beside it, on the curve, and so on.
namespace type_{name}

pub const CAPITAL: i16 = {r(getattr(os2, "sCapHeight", 0) or 700)}

pub const CODES: [u16; {len(codes)}] = [
{rows(codes)}
]
pub const WIDES: [i16; {len(wides)}] = [
{rows(wides)}
]
pub const STARTS: [u16; {len(starts)}] = [
{rows(starts)}
]
/// Two letters in one number, and how much closer they stand.
pub const PAIRS: [u32; {len(kern)}] = [
{rows([k for k, _ in kern])}
]
pub const KERNS: [i16; {len(kern)}] = [
{rows([v for _, v in kern])}
]
pub const PLACES: [i16; {len(points)}] = [
{rows(points)}
]
'''
open(out, 'w').write(text)
print(name, len(codes), 'signs', len(points), 'numbers', len(kern), 'pairs', len(text) // 1024, 'KB', text.count('\n'), 'lines')
