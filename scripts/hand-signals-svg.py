# Generates crane hand-signal figures as SVG <symbol>s.
#   python3 -I scripts/hand-signals-svg.py out.svg
# Then paste the output into index.html, replacing the HAND SIGNALS block
# (between the HAND SIGNALS and END HAND SIGNALS comments).
#
# Style: outlined cartoon worker. White shirt, NavPoint blue pants, yellow
# hard hat, tan leather gloves with separate fingers. Motion marks are black.
# Every figure is the signal person FACING the operator (operator's view),
# so the person's right arm is on the LEFT of the drawing.
import math, sys

INK = "#000"
C = dict(pants="#80b9b9", pants_dark="#4f8f8f", hat="#f2c230", hat_dark="#c99a10",
         glove="#e0b27a", glove_dark="#c08f55", skin="#fff", shirt="#fff", boot="#555")
HAND_SCALE = 1.35        # hands drawn a little large so the signal reads on a phone

def f(x): return f"{x:.2f}".rstrip('0').rstrip('.')

def cap(x1, y1, x2, y2, w, col):
    return f'<path d="M{f(x1)} {f(y1)} L{f(x2)} {f(y2)}" stroke="{col}" stroke-width="{f(w)}" stroke-linecap="round"/>'

# ------------------------------------------------------------------ hands
def hand(kind, wx, wy, ang, flip=False):
    """Gloved hand. Local frame: wrist at (0,0), fingers point along +x, thumb on the -y side.
    kind: fist | thumb | point | flat | two | palmup
    ang:  direction the hand points, degrees (0 = right, 90 = down, -90 = up, 180 = left)
    flip: mirror so the thumb is on the other side."""
    O = 0.75                                  # outline thickness
    ys = [-2.7, -0.9, 0.9, 2.7]               # index, middle, ring, little
    lens = [7.2, 7.8, 7.3, 6.0]
    ext = {"fist": [], "thumb": [], "point": [0], "flat": [0, 1, 2, 3], "two": [0, 1], "palmup": [0, 1, 2, 3]}[kind]
    palm = (1.5, 0, 6.5, 0, 8.6)
    fingers = []
    for i, y in enumerate(ys):
        if i in ext:
            spread = (-1.6 if i == 0 else 1.0) if kind == "two" else 0
            fingers.append((6.0, y, 6.0 + lens[i], y + spread * lens[i] / 4, 2.2))
        else:
            fingers.append((6.2, y, 8.8, y, 2.2))           # curled finger = knuckle
    if kind == "thumb":
        thumb = (2.6, -3.6, 2.9, -10.5, 2.6)                 # sticking straight out
    elif kind in ("flat", "palmup"):
        thumb = (2.5, -3.6, 7.5, -4.6, 2.4)                  # alongside the fingers
    else:
        thumb = (4.4, -4.4, 5.3, 0.6, 2.5)                   # wrapped across the curled fingers
    svg = []
    for x1, y1, x2, y2, w in [palm] + fingers[::-1] + [thumb]:   # each part outlined on its own
        svg.append(cap(x1, y1, x2, y2, w + 2 * O, INK))
        svg.append(cap(x1, y1, x2, y2, w, C["glove"]))
    if kind == "thumb":
        svg.append(f'<path d="M1.9 -9.3 h2" stroke="{INK}" stroke-width="0.5"/>')       # thumbnail seam
    if kind in ("flat", "palmup"):
        svg.append(f'<path d="M2.6 -2.4 L6.8 -3.2" stroke="{INK}" stroke-width="0.55"/>')  # palm crease
    cuff = (f'<rect x="-3.2" y="-4.9" width="3.6" height="9.8" rx="1.2" fill="{C["glove_dark"]}" stroke="{INK}" stroke-width="0.9"/>'
            f'<path d="M-1.4 -4.6 V4.6" stroke="{INK}" stroke-width="0.5" opacity="0.6"/>')
    sy = -HAND_SCALE if flip else HAND_SCALE
    return f'<g transform="translate({f(wx)} {f(wy)}) rotate({f(ang)}) scale({HAND_SCALE} {f(sy)})">' + "".join(svg) + cuff + '</g>'

# ------------------------------------------------------------------ figure
SH_R, SH_L = (41, 38), (59, 38)          # shoulders (person's right = drawing left)

def body():
    return "\n".join([
        # pants, belt, boots
        f'<path d="M40 63 H60 L61.5 99 H52 L50 74 L48 99 H38.5 Z" fill="{C["pants"]}" stroke="{INK}" stroke-width="1.3" stroke-linejoin="round"/>',
        f'<path d="M44.3 70 V97 M55.7 70 V97" stroke="{C["pants_dark"]}" stroke-width="0.8"/>',
        f'<path d="M40 63 H60 V66.5 H40 Z" fill="{C["pants_dark"]}" stroke="{INK}" stroke-width="1"/>',
        f'<rect x="47.8" y="63.3" width="4.4" height="2.9" rx="0.5" fill="#d8d8d8" stroke="{INK}" stroke-width="0.6"/>',
        f'<path d="M37 101.5 Q37 97.5 43 97.5 Q48.5 97.5 49 101.5 Z" fill="{C["boot"]}" stroke="{INK}" stroke-width="1.1"/>',
        f'<path d="M51 101.5 Q51.5 97.5 57 97.5 Q63 97.5 63 101.5 Z" fill="{C["boot"]}" stroke="{INK}" stroke-width="1.1"/>',
        # shirt
        f'<path d="M39 35 Q50 31 61 35 L62.5 42 L60.5 63.5 H39.5 L37.5 42 Z" fill="{C["shirt"]}" stroke="{INK}" stroke-width="1.3" stroke-linejoin="round"/>',
        f'<path d="M46 32.5 L50 38 L54 32.5" fill="none" stroke="{INK}" stroke-width="1.1" stroke-linejoin="round"/>',
        f'<path d="M50 38 V63" stroke="{INK}" stroke-width="0.7"/>',
        "".join(f'<circle cx="50" cy="{y}" r="0.6" fill="{INK}"/>' for y in (43, 49, 55)),
        f'<path d="M52.5 42 h5 v4 h-5 Z" fill="none" stroke="{INK}" stroke-width="0.7"/>',
        # head
        f'<path d="M47.5 26 V31.5 H52.5 V26" fill="{C["skin"]}" stroke="{INK}" stroke-width="1.1"/>',
        f'<ellipse cx="50" cy="19.5" rx="7.2" ry="8.3" fill="{C["skin"]}" stroke="{INK}" stroke-width="1.3"/>',
        f'<circle cx="47.3" cy="19.5" r="0.85" fill="{INK}"/><circle cx="52.7" cy="19.5" r="0.85" fill="{INK}"/>',
        f'<path d="M50 20 v2.4 h-1" fill="none" stroke="{INK}" stroke-width="0.7"/>',
        f'<path d="M47 24 Q50 26.2 53 24" fill="none" stroke="{INK}" stroke-width="0.9" stroke-linecap="round"/>',
        # hard hat
        f'<path d="M42 15 Q42.5 5 50 5 Q57.5 5 58 15 Z" fill="{C["hat"]}" stroke="{INK}" stroke-width="1.3" stroke-linejoin="round"/>',
        f'<path d="M46.5 6.2 Q47.5 10 47.5 15 M53.5 6.2 Q52.5 10 52.5 15" fill="none" stroke="{C["hat_dark"]}" stroke-width="1"/>',
        f'<path d="M39.5 15.4 H60.5" stroke="{INK}" stroke-width="3.8" stroke-linecap="round"/><path d="M39.5 15.4 H60.5" stroke="{C["hat"]}" stroke-width="2" stroke-linecap="round"/>',
    ])

def arm(pts, kind="fist", ang=None, flip=False):
    """Sleeve as an outlined white tube from the shoulder, ending in a gloved hand.
    ang defaults to the direction of the forearm."""
    d = "M" + " L".join(f"{f(x)} {f(y)}" for x, y in pts)
    s = [f'<path d="{d}" stroke="{INK}" stroke-width="10.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
         f'<path d="{d}" stroke="{C["shirt"]}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>']
    (ax, ay), (bx, by) = pts[-2], pts[-1]
    a = math.degrees(math.atan2(by - ay, bx - ax)) if ang is None else ang
    s.append(hand(kind, bx, by, a, flip))
    return "".join(s)

REST_R = lambda: arm([SH_R, (37, 52), (37, 60)], "fist", 90, False)
REST_L = lambda: arm([SH_L, (63, 52), (63, 60)], "fist", 90, True)

# ------------------------------------------------------------------ motion marks
def head(x, y, ang, size=4):
    p = [(x + size * math.cos(ang + da), y + size * math.sin(ang + da)) for da in (math.pi * 0.82, -math.pi * 0.82)]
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

def taps(x, y, n=3, r=8, start=-150, end=-30):
    """Short lines radiating from a point = tapping."""
    s = []
    for i in range(n):
        a = math.radians(start + (end - start) * i / max(1, n - 1))
        s.append(f'<path d="M{f(x + r*math.cos(a))} {f(y + r*math.sin(a))} L{f(x + (r+4)*math.cos(a))} {f(y + (r+4)*math.sin(a))}" stroke="{INK}" stroke-width="1.5" stroke-linecap="round"/>')
    return "\n".join(s)

def flex(x, y):
    """Fingers flexing in and out."""
    return (f'<path d="M{f(x-6)} {f(y)} q2 3 4 0 q2 -3 4 0 q2 3 4 0" stroke="{INK}" stroke-width="1.4" fill="none"/>'
            f'<path d="M{f(x-6)} {f(y+4)} q2 3 4 0 q2 -3 4 0 q2 3 4 0" stroke="{INK}" stroke-width="1.4" fill="none"/>')

def figure(sid, *parts, rest_r=True, rest_l=True):
    out = [f'<symbol id="{sid}" viewBox="0 -8 100 113">', body()]
    if rest_r: out.append(REST_R())
    if rest_l: out.append(REST_L())
    out += parts
    out.append('</symbol>')
    return "\n".join(out)

EXT = [SH_R, (27, 37), (21, 37)]     # right arm straight out to the side
EXT_L = [SH_L, (73, 37), (79, 37)]

S = []
# --- Hoist / lower ---
S.append(figure("hs-hoist", arm([SH_R, (28, 48), (28, 34)], "point", -90), ellipse_arrow(24.5, 12, 7, 2.5), rest_r=False))
S.append(figure("hs-lower", arm([SH_R, (31, 52), (29, 62)], "point", 95), ellipse_arrow(29, 85, 7, 2.5), rest_r=False))
S.append(figure("hs-main", arm([SH_R, (25, 26), (36, 13)], "fist", -30), taps(47, 4, 3, 8, -160, -20), rest_r=False))
S.append(figure("hs-whip",
    arm([SH_L, (70, 51), (70, 36)], "fist", -90, True),
    arm([SH_R, (44, 55), (59, 51)], "fist", 0), taps(71, 52, 3, 8, -10, 70),
    rest_r=False, rest_l=False))
# --- Boom ---
S.append(figure("hs-boom-up", arm(EXT, "thumb", 180, True), rest_r=False))
S.append(figure("hs-boom-down", arm(EXT, "thumb", 180, False), rest_r=False))
S.append(figure("hs-boom-up-load-down", arm(EXT, "thumb", 180, True), flex(12, 47), rest_r=False))
S.append(figure("hs-boom-down-load-up", arm(EXT, "thumb", 180, False), flex(12, 22), rest_r=False))
S.append(figure("hs-swing", arm(EXT, "point", 180, True),
    f'<path d="M32 26 Q18 15 5 23" stroke="{INK}" stroke-width="1.8" fill="none"/>' + head(5, 23, math.atan2(23 - 19, 5 - 11)),
    rest_r=False))
# --- Stop ---
S.append(figure("hs-stop", arm(EXT, "flat", 180, True), line_arrow(6, 50, 32, 50, both=True), rest_r=False))
S.append(figure("hs-estop",
    arm(EXT, "flat", 180, True), arm(EXT_L, "flat", 0, False),
    line_arrow(4, 50, 30, 50, both=True), line_arrow(70, 50, 96, 50, both=True),
    rest_r=False, rest_l=False))
S.append(figure("hs-dog",
    arm([SH_R, (37, 53), (44, 60)], "fist", 0), arm([SH_L, (63, 53), (56, 60)], "fist", 180, True),
    rest_r=False, rest_l=False))
S.append(figure("hs-slow",
    arm([SH_R, (29, 64), (26, 59)], "point", -90),
    arm([SH_L, (68, 48), (43, 34)], "flat", 180, True),
    rest_r=False, rest_l=False))
# --- Telescoping boom ---
S.append(figure("hs-extend",
    arm([SH_R, (33, 57), (38, 48)], "thumb", 90, True), arm([SH_L, (67, 57), (62, 48)], "thumb", 90, False),
    line_arrow(24, 38, 14, 38), line_arrow(76, 38, 86, 38), rest_r=False, rest_l=False))
S.append(figure("hs-retract",
    arm([SH_R, (26, 57), (29, 48)], "thumb", 90, False), arm([SH_L, (74, 57), (71, 48)], "thumb", 90, True),
    line_arrow(30, 38, 40, 38), line_arrow(70, 38, 60, 38), rest_r=False, rest_l=False))
S.append(figure("hs-extend-1",
    arm([SH_R, (32, 57), (37, 47)], "thumb", 90, False), taps(47, 46, 3, 7, -150, -60), rest_r=False))
S.append(figure("hs-retract-1",
    arm([SH_R, (32, 57), (43, 47)], "thumb", 90, True), taps(45, 60, 3, 7, 10, 90), rest_r=False))
# --- Travel ---
S.append(figure("hs-travel", arm([SH_R, (28, 42), (21, 40)], "flat", -100), line_arrow(8, 30, 1, 30), rest_r=False))
S.append(figure("hs-travel-both",
    arm([SH_R, (35, 57), (42, 50)], "fist", 0), arm([SH_L, (65, 61), (58, 57)], "fist", 180, True), circle_arrow(50, 53, 16),
    rest_r=False, rest_l=False))
S.append(figure("hs-travel-one",
    arm([SH_L, (73, 50), (73, 34)], "fist", -90, True), arm([SH_R, (30, 57), (33, 50)], "fist", -30),
    circle_arrow(38, 46, 12, 200, 300),
    rest_r=False, rest_l=False))
# --- Overhead cranes (B30.2) ---
S.append(figure("hs-trolley", arm([SH_R, (29, 48), (24, 46)], "thumb", 90, True),
    line_arrow(26, 62, 8, 62),
    f'<path d="M22 66 l-3 3 l3 3 M16 66 l-3 3 l3 3" stroke="{INK}" stroke-width="1.4" fill="none"/>',
    rest_r=False))
S.append(figure("hs-multi", arm([SH_R, (28, 48), (28, 34)], "two", -90),
    f'<text x="9" y="17" font-family="sans-serif" font-size="13" font-weight="700" fill="{INK}">2</text>',
    rest_r=False))
S.append(figure("hs-magnet",
    arm([SH_R, (36, 55), (30, 58)], "palmup", 180, True), arm([SH_L, (64, 55), (70, 58)], "palmup", 0, False),
    line_arrow(14, 70, 4, 70), line_arrow(86, 70, 96, 70),
    rest_r=False, rest_l=False))

# --- Menu icon (24x24): person signalling with one raised arm ---
S.append('''<symbol id="hs-icon" viewBox="0 0 24 24">
  <circle cx="12" cy="4" r="2.6" fill="#000"/>
  <path d="M12 8 V15 M12 15 L9 22 M12 15 L15 22 M12 9 L18 11 M12 9 L6 9 L4 3" stroke="#000" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
</symbol>''')

out = "\n".join(S) + "\n"
open(sys.argv[1], "w").write(out) if len(sys.argv) > 1 else sys.stdout.write(out)
