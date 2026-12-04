# Drawing for the Steel Shapes page: W-shape and channel with d, bf, tf, tw, k.
# Run:  python3 scripts/shapes-svg.py > /tmp/shapes.svg
# then paste the output between the SHAPES DRAWING markers in index.html.
import math, sys

TEAL, INK, STEEL = "#2d7d7d", "#000", "#bdbdbd"
def f(x): return f"{x:.1f}".rstrip("0").rstrip(".")
def label(x, y, t, anchor="middle", size=8, fill=TEAL, style=""):
    st = f' font-style="{style}"' if style else ""
    return f'<text x="{f(x)}" y="{f(y)}" font-family="sans-serif" font-size="{size}" fill="{fill}" text-anchor="{anchor}"{st}>{t}</text>'
def line(pts, color=INK, w=0.8):
    return '<path d="M' + " L".join(f"{f(x)} {f(y)}" for x, y in pts) + f'" fill="none" stroke="{color}" stroke-width="{w}"/>'
def head(x, y, ang, color=TEAL, s=3.5):
    a1, a2 = ang + math.radians(155), ang - math.radians(155)
    return (f'<path d="M{f(x)} {f(y)} L{f(x + s*math.cos(a1))} {f(y + s*math.sin(a1))} '
            f'L{f(x + s*math.cos(a2))} {f(y + s*math.sin(a2))} Z" fill="{color}"/>')
def dim(x1, y1, x2, y2):
    a = math.atan2(y2 - y1, x2 - x1)
    return line([(x1, y1), (x2, y2)], TEAL, 0.9) + head(x2, y2, a) + head(x1, y1, a + math.pi)
def leader(x1, y1, x2, y2, t):
    return line([(x1, y1), (x2, y2)], TEAL, 0.8) + f'<circle cx="{f(x1)}" cy="{f(y1)}" r="1.2" fill="{TEAL}"/>' + label(x2 + 2, y2 + 3, t, "start")

T, B = 20, 90                      # top and bottom faces
# ---- W shape (centered at x=62) ----
cx, hb, tf, tw, r = 62, 25, 8, 2.5, 4
W = (f'<path d="M{cx-hb} {T} H{cx+hb} V{T+tf} H{cx+tw+r} Q{cx+tw} {T+tf} {cx+tw} {T+tf+r} V{B-tf-r} '
     f'Q{cx+tw} {B-tf} {cx+tw+r} {B-tf} H{cx+hb} V{B} H{cx-hb} V{B-tf} H{cx-tw-r} Q{cx-tw} {B-tf} {cx-tw} {B-tf-r} '
     f'V{T+tf+r} Q{cx-tw} {T+tf} {cx-tw-r} {T+tf} H{cx-hb} Z" fill="{STEEL}" stroke="{INK}" stroke-width="1.2"/>')
W += line([(cx - hb - 2, T), (24, T)], "#888", 0.5) + line([(cx - hb - 2, B), (24, B)], "#888", 0.5)
W += dim(28, T, 28, B) + label(22, (T + B) / 2 + 3, "d", "end", 9)
W += line([(cx - hb, T - 2), (cx - hb, 8)], "#888", 0.5) + line([(cx + hb, T - 2), (cx + hb, 8)], "#888", 0.5)
W += dim(cx - hb, 11, cx + hb, 11) + label(cx, 8, "bf", "middle", 8)
W += leader(cx + 20, T + 4, 96, T + 4, "tf")
W += leader(cx + 1, 52, 96, 52, "tw")
W += line([(cx + hb + 2, B - tf - r), (96, B - tf - r)], "#888", 0.5) + line([(cx + hb + 2, B), (96, B)], "#888", 0.5)
W += dim(93, B - tf - r, 93, B) + label(97, B - 3, "k", "start", 8)
W += label(cx, 103, "W, HP (S: sloped flange)", "middle", 7.5, "#555")

# ---- Channel (web on the left at x=152) ----
x0, bf, tw, tfo, tfi = 152, 30, 5, 6, 9    # flange thinner at the toe than at the web
C = (f'<path d="M{x0} {T} H{x0+bf} V{T+tfo} L{x0+tw+4} {T+tfi} Q{x0+tw} {T+tfi} {x0+tw} {T+tfi+4} V{B-tfi-4} '
     f'Q{x0+tw} {B-tfi} {x0+tw+4} {B-tfi} L{x0+bf} {B-tfo} V{B} H{x0} Z" fill="{STEEL}" stroke="{INK}" stroke-width="1.2"/>')
C += line([(x0 - 2, T), (136, T)], "#888", 0.5) + line([(x0 - 2, B), (136, B)], "#888", 0.5)
C += dim(140, T, 140, B) + label(134, (T + B) / 2 + 3, "d", "end", 9)
C += line([(x0, T - 2), (x0, 8)], "#888", 0.5) + line([(x0 + bf, T - 2), (x0 + bf, 8)], "#888", 0.5)
C += dim(x0, 11, x0 + bf, 11) + label(x0 + bf / 2, 8, "bf", "middle", 8)
C += leader(x0 + 18, T + 4, 192, T + 4, "tf (average)")
C += leader(x0 + 2.5, 55, 192, 55, "tw")
C += label(x0 + 15, 103, "C, MC", "middle", 7.5, "#555")

sys.stdout.write(f'<symbol id="shp-fig" viewBox="0 0 240 108">{W}{C}</symbol>\n')
