# Generates crane hand-signal figures as SVG <symbol>s.
#   python3 -I scripts/hand-signals-svg.py out.svg
# Then paste the output into index.html, replacing the HAND SIGNALS block.
#
# Every figure is the signal person FACING the operator (operator's view),
# so the person's right arm is on the LEFT of the drawing.
# Signal arm(s) are teal; the body is grey; motion arrows are black.
import math, sys

TEAL, BODY, HAT, INK = "#2d7d7d", "#555", "#f0b400", "#000"
def f(x): return f"{x:.1f}".rstrip('0').rstrip('.')

SH_R, SH_L = (42, 33), (58, 33)          # shoulders (person's right = drawing left)
REST_R = [SH_R, (39, 48), (40, 61)]
REST_L = [SH_L, (61, 48), (60, 61)]

def body():
    return "\n".join([
        f'<path d="M45 60 L43 101 M55 60 L57 101" stroke="{BODY}" stroke-width="7" stroke-linecap="round" fill="none"/>',
        f'<path d="M50 31 L50 58" stroke="{BODY}" stroke-width="17" stroke-linecap="round"/>',
        f'<circle cx="50" cy="17" r="7.5" fill="#d9b38c" stroke="{BODY}" stroke-width="1.2"/>',
        f'<path d="M41 15 A9 9 0 0 1 59 15 Z" fill="{HAT}" stroke="{INK}" stroke-width="1"/>',
        f'<path d="M39 15 H61" stroke="{INK}" stroke-width="1.6" stroke-linecap="round"/>',
    ])

def arm(pts, color=TEAL, hand="fist"):
    d = "M" + " L".join(f"{f(x)} {f(y)}" for x, y in pts)
    out = [f'<path d="{d}" stroke="{color}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>']
    hx, hy = pts[-1]
    if hand == "fist":
        out.append(f'<circle cx="{f(hx)}" cy="{f(hy)}" r="4" fill="{color}" stroke="{INK}" stroke-width="1"/>')
    return "\n".join(out)

def digit(x1, y1, x2, y2, color=TEAL):
    """A thumb or pointing finger."""
    return f'<path d="M{f(x1)} {f(y1)} L{f(x2)} {f(y2)}" stroke="{INK}" stroke-width="4.4" stroke-linecap="round"/>' \
           f'<path d="M{f(x1)} {f(y1)} L{f(x2)} {f(y2)}" stroke="{color}" stroke-width="2.6" stroke-linecap="round"/>'

def palm(x1, y1, x2, y2, color=TEAL):
    """Flat open hand."""
    return f'<path d="M{f(x1)} {f(y1)} L{f(x2)} {f(y2)}" stroke="{INK}" stroke-width="5.6" stroke-linecap="round"/>' \
           f'<path d="M{f(x1)} {f(y1)} L{f(x2)} {f(y2)}" stroke="{color}" stroke-width="3.6" stroke-linecap="round"/>'

def head(x, y, ang, size=4):
    """Arrowhead with tip at (x,y) pointing along angle ang (radians)."""
    p = []
    for da in (math.pi * 0.82, -math.pi * 0.82):
        p.append((x + size * math.cos(ang + da), y + size * math.sin(ang + da)))
    return f'<path d="M{f(x)} {f(y)} L{f(p[0][0])} {f(p[0][1])} L{f(p[1][0])} {f(p[1][1])} Z" fill="{INK}"/>'

def line_arrow(x1, y1, x2, y2, both=False):
    a = math.atan2(y2 - y1, x2 - x1)
    s = [f'<path d="M{f(x1)} {f(y1)} L{f(x2)} {f(y2)}" stroke="{INK}" stroke-width="1.8" fill="none"/>', head(x2, y2, a)]
    if both: s.append(head(x1, y1, a + math.pi))
    return "\n".join(s)

def ellipse_arrow(cx, cy, rx, ry):
    """Small circling motion (seen from the front, a flat ellipse)."""
    a0, a1 = math.radians(200), math.radians(500)
    pts = [(cx + rx * math.cos(a0 + (a1 - a0) * i / 30), cy + ry * math.sin(a0 + (a1 - a0) * i / 30)) for i in range(31)]
    d = "M" + " L".join(f"{f(x)} {f(y)}" for x, y in pts)
    (xa, ya), (xb, yb) = pts[-2], pts[-1]
    return f'<path d="{d}" stroke="{INK}" stroke-width="1.6" fill="none"/>' + head(xb, yb, math.atan2(yb - ya, xb - xa), 3.5)

def circle_arrow(cx, cy, r, start=-60, sweep=300):
    a0 = math.radians(start)
    pts = [(cx + r * math.cos(a0 + math.radians(sweep) * i / 40), cy + r * math.sin(a0 + math.radians(sweep) * i / 40)) for i in range(41)]
    d = "M" + " L".join(f"{f(x)} {f(y)}" for x, y in pts)
    (xa, ya), (xb, yb) = pts[-2], pts[-1]
    return f'<path d="{d}" stroke="{INK}" stroke-width="1.6" fill="none"/>' + head(xb, yb, math.atan2(yb - ya, xb - xa), 3.5)

def taps(x, y, n=3, r=7, start=-150, end=-30):
    """Short lines radiating from a point = tapping."""
    s = []
    for i in range(n):
        a = math.radians(start + (end - start) * i / max(1, n - 1))
        s.append(f'<path d="M{f(x + r*math.cos(a))} {f(y + r*math.sin(a))} L{f(x + (r+4)*math.cos(a))} {f(y + (r+4)*math.sin(a))}" stroke="{INK}" stroke-width="1.5" stroke-linecap="round"/>')
    return "\n".join(s)

def flex(x, y):
    """Fingers flexing in and out."""
    return (f'<path d="M{f(x-5)} {f(y+7)} q2 3 4 0 q2 -3 4 0 q2 3 4 0" stroke="{INK}" stroke-width="1.4" fill="none"/>'
            f'<path d="M{f(x-5)} {f(y+11)} q2 3 4 0 q2 -3 4 0 q2 3 4 0" stroke="{INK}" stroke-width="1.4" fill="none"/>')

def figure(sid, *parts, rest_r=True, rest_l=True):
    out = [f'<symbol id="{sid}" viewBox="0 -8 100 113">', body()]
    if rest_r: out.append(arm(REST_R, BODY))
    if rest_l: out.append(arm(REST_L, BODY))
    out += parts
    out.append('</symbol>')
    return "\n".join(out)

EXT = [SH_R, (25, 33), (13, 33)]     # right arm straight out to the side
EXT_L = [SH_L, (75, 33), (87, 33)]

S = []
# --- Hoist / lower ---
S.append(figure("hs-hoist", arm([SH_R, (29, 44), (29, 26)]), digit(29, 23, 29, 15), ellipse_arrow(29, 11, 8, 3), rest_r=False))
S.append(figure("hs-lower", arm([SH_R, (32, 50), (27, 64)]), digit(26, 67, 25, 76), ellipse_arrow(25, 81, 8, 3), rest_r=False))
S.append(figure("hs-main", arm([SH_R, (27, 22), (46, 2)]), taps(46, 2, 3, 6, -165, -60), rest_r=False))
S.append(figure("hs-whip",
    arm([SH_L, (68, 45), (68, 24)]),
    arm([SH_R, (43, 50), (63, 46)]), taps(68, 45, 3, 6, -20, 60),
    rest_r=False, rest_l=False))
# --- Boom ---
S.append(figure("hs-boom-up", arm(EXT), digit(13, 29, 13, 21), rest_r=False))
S.append(figure("hs-boom-down", arm(EXT), digit(13, 37, 13, 45), rest_r=False))
S.append(figure("hs-boom-up-load-down", arm(EXT), digit(13, 29, 13, 21), flex(13, 35), rest_r=False))
S.append(figure("hs-boom-down-load-up", arm(EXT), digit(13, 37, 13, 45), flex(13, 12), rest_r=False))
S.append(figure("hs-swing", arm(EXT), digit(10, 33, 3, 33),
    f'<path d="M30 24 Q17 15 5 22" stroke="{INK}" stroke-width="1.8" fill="none"/>' + head(5, 22, math.atan2(22 - 18.5, 5 - 11)),
    rest_r=False))
# --- Stop ---
S.append(figure("hs-stop", arm(EXT, hand="none"), palm(10, 33, 3, 33), line_arrow(8, 44, 32, 44, both=True), rest_r=False))
S.append(figure("hs-estop",
    arm(EXT, hand="none"), palm(10, 33, 3, 33), arm(EXT_L, hand="none"), palm(90, 33, 97, 33),
    line_arrow(5, 44, 30, 44, both=True), line_arrow(70, 44, 95, 44, both=True),
    rest_r=False, rest_l=False))
S.append(figure("hs-dog",
    arm([SH_R, (38, 48), (48, 56)]), arm([SH_L, (62, 48), (52, 56)]),
    f'<circle cx="50" cy="56" r="5" fill="{TEAL}" stroke="{INK}" stroke-width="1"/>',
    rest_r=False, rest_l=False))
S.append(figure("hs-slow",
    arm([SH_R, (30, 54), (30, 45)]), digit(30, 42, 30, 36),
    arm([SH_L, (66, 44), (44, 32)], hand="none"), palm(42, 31, 20, 31),
    rest_r=False, rest_l=False))
# --- Telescoping boom ---
S.append(figure("hs-extend",
    arm([SH_R, (36, 50), (42, 45)]), digit(38, 45, 31, 45), arm([SH_L, (64, 50), (58, 45)]), digit(62, 45, 69, 45),
    line_arrow(30, 39, 20, 39), line_arrow(70, 39, 80, 39), rest_r=False, rest_l=False))
S.append(figure("hs-retract",
    arm([SH_R, (31, 50), (34, 45)]), digit(38, 45, 44, 45), arm([SH_L, (69, 50), (66, 45)]), digit(62, 45, 56, 45),
    line_arrow(22, 39, 32, 39), line_arrow(78, 39, 68, 39), rest_r=False, rest_l=False))
S.append(figure("hs-extend-1",
    arm([SH_R, (34, 50), (46, 42)]), digit(46, 42, 51, 40), taps(48, 41, 3, 7, -150, -60), rest_r=False))
S.append(figure("hs-retract-1",
    arm([SH_R, (34, 50), (47, 43)]), digit(44, 41, 37, 37), taps(49, 44, 3, 7, -60, 30), rest_r=False))
# --- Travel ---
S.append(figure("hs-travel", arm([SH_R, (25, 36), (13, 32)], hand="none"), palm(10, 24, 10, 33),
    line_arrow(7, 28, 0.5, 28), rest_r=False))
S.append(figure("hs-travel-both",
    arm([SH_R, (36, 52), (44, 44)]), arm([SH_L, (64, 56), (56, 52)]), circle_arrow(50, 48, 12),
    rest_r=False, rest_l=False))
S.append(figure("hs-travel-one",
    arm([SH_L, (70, 44), (70, 22)]), arm([SH_R, (34, 52), (36, 44)]),
    circle_arrow(36, 44, 9, 200, 300),
    rest_r=False, rest_l=False))

# --- Overhead cranes (B30.2) ---
S.append(figure("hs-trolley", arm([SH_R, (28, 44), (18, 42)]), digit(14, 42, 7, 42),
    line_arrow(24, 52, 6, 52),
    f'<path d="M22 56 l-3 3 l3 3 M16 56 l-3 3 l3 3" stroke="{INK}" stroke-width="1.4" fill="none"/>',
    rest_r=False))
S.append(figure("hs-multi", arm([SH_R, (29, 44), (29, 26)]), digit(28, 23, 25, 14), digit(30, 23, 33, 14),
    f'<text x="14" y="16" font-family="sans-serif" font-size="13" font-weight="700" fill="{INK}">2</text>',
    rest_r=False))
S.append(figure("hs-magnet",
    arm([SH_R, (36, 50), (24, 52)], hand="none"), palm(22, 52, 12, 52),
    arm([SH_L, (64, 50), (76, 52)], hand="none"), palm(78, 52, 88, 52),
    line_arrow(16, 60, 6, 60), line_arrow(84, 60, 94, 60),
    rest_r=False, rest_l=False))

# --- Menu icon (24x24): person signalling with one raised arm ---
S.append('''<symbol id="hs-icon" viewBox="0 0 24 24">
  <circle cx="12" cy="4" r="2.6" fill="#000"/>
  <path d="M12 8 V15 M12 15 L9 22 M12 15 L15 22 M12 9 L18 11 M12 9 L6 9 L4 3" stroke="#000" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
</symbol>''')

out = "\n".join(S) + "\n"
open(sys.argv[1], "w").write(out) if len(sys.argv) > 1 else sys.stdout.write(out)
