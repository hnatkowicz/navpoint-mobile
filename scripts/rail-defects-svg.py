# Generates rail-defect diagrams as SVG <symbol>s (all viewBox 0 0 240 100).
#   python3 -I scripts/rail-defects-svg.py out.svg
# Then paste the output into index.html, replacing the RAIL DEFECTS block
# (between the RAIL DEFECTS and END RAIL DEFECTS comments).
#
# Style matches the clip drawings: grey rail, black outlines, the defect in TEAL.
# Light teal with a dashed edge = metal that is gone. Not to scale; defects exaggerated.
import math, sys

TEAL, LTEAL, INK = "#2d7d7d", "#8fc2c2", "#000"
RAIL, HEAD, BAND, WEB = "#bdbdbd", "#a6a6a6", "#dcdcdc", "#cfcfcf"
STEEL, PLATE, RUST = "#d6d6d6", "#8a8a8a", "#a0522d"

def f(x): return f"{x:.1f}".rstrip('0').rstrip('.')
def poly(pts, fill, sw=1.2, extra=""):
    return f'<path d="M' + " L".join(f"{f(x)} {f(y)}" for x, y in pts) + f' Z" fill="{fill}" stroke="{INK}" stroke-width="{sw}"{extra}/>'
def line(pts, col=INK, sw=1.2, extra=""):
    return f'<path d="M' + " L".join(f"{f(x)} {f(y)}" for x, y in pts) + f'" fill="none" stroke="{col}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"{extra}/>'
def label(x, y, t, anchor="middle", size=8):
    return f'<text x="{f(x)}" y="{f(y)}" font-family="sans-serif" font-size="{size}" fill="#555" text-anchor="{anchor}">{t}</text>'
def leader(x1, y1, x2, y2, t, anchor="start"):
    return line([(x1, y1), (x2, y2)], INK, 0.8) + label(x1 + (3 if anchor == "start" else -3), y1 - 2, t, anchor, 8)
LOST = ' stroke-dasharray="2 1.5"'

# ---------------- END view (looking along the rail) ----------------
YB = 84
HALF = [(25, 0), (25, -4), (5, -10), (5, -44), (16, -49), (16, -62), (12, -66)]
def rail_pts(half=HALF, cx=120, yb=YB, left=None):
    """Mirror a half-profile. left = a different half for the flange (left) side."""
    r = [(cx + x, yb + y) for x, y in half]
    l = [(cx - x, yb + y) for x, y in reversed(left or half)]
    return r + l
def end_label(cx=120, t="END"): return label(cx, 97, t)

# ---------------- TOP view (looking down on the head) ----------------
TY, TW = 34, 28
def top_head(band=(0.3, 0.7), sides=True):
    s = f'<rect x="10" y="{TY}" width="220" height="{TW}" fill="{HEAD}" stroke="{INK}" stroke-width="1.2"/>'
    s += f'<rect x="10" y="{f(TY + TW*band[0])}" width="220" height="{f(TW*(band[1]-band[0]))}" fill="{BAND}"/>'
    s += f'<path d="M10 {TY} H230 M10 {TY+TW} H230" stroke="{INK}" stroke-width="1.2"/>'
    if sides: s += label(10, TY - 5, "flange side", "start", 7) + label(10, TY + TW + 11, "outer side", "start", 7)
    return s
def top_with_base(bg=None):
    """Top view showing the base on both sides of the head."""
    s = bg or ""
    s += f'<rect x="10" y="24" width="220" height="52" fill="{RAIL}" stroke="{INK}" stroke-width="1.2"/>'
    s += f'<rect x="10" y="37" width="220" height="26" fill="{HEAD}" stroke="{INK}" stroke-width="1.2"/>'
    return s
def top_label(t="TOP"): return label(120, 95, t)

# ---------------- SIDE view (elevation) ----------------
def side_rail(x1, x2, top=22, dy=None):
    """Rail from the side: head 16, web 30, base 8. dy(x) bends it (for dips)."""
    if dy is None:
        return (f'<rect x="{f(x1)}" y="{top}" width="{f(x2-x1)}" height="16" fill="{RAIL}" stroke="{INK}" stroke-width="1.2"/>'
                f'<rect x="{f(x1)}" y="{top+16}" width="{f(x2-x1)}" height="30" fill="{WEB}" stroke="{INK}" stroke-width="1"/>'
                f'<rect x="{f(x1)}" y="{top+46}" width="{f(x2-x1)}" height="8" fill="{RAIL}" stroke="{INK}" stroke-width="1.2"/>')
    xs = [x1 + (x2 - x1) * i / 60 for i in range(61)]
    def band(a, b, fill, sw):
        return poly([(x, top + a + dy(x)) for x in xs] + [(x, top + b + dy(x)) for x in reversed(xs)], fill, sw)
    return band(0, 16, RAIL, 1.2) + band(16, 46, WEB, 1) + band(46, 54, RAIL, 1.2)
def side_label(t="SIDE"): return label(120, 95, t)
def hexa(x, y, r, fill=PLATE):
    return poly([(x + r*math.cos(math.radians(30+60*i)), y + r*math.sin(math.radians(30+60*i))) for i in range(6)], fill, 1)

S = {}
def add(sid, body): S[sid] = f'<symbol id="{sid}" viewBox="0 0 240 100">{body}</symbol>'

# ======================= 1. WEAR =======================
worn = [(25, 0), (25, -4), (5, -10), (5, -44), (16, -49), (16, -57), (13, -60)]
add("rd-headwear",
    poly(rail_pts(worn), RAIL)
    + poly([(108, YB-66), (132, YB-66), (136, YB-62), (136, YB-57), (133, YB-60), (107, YB-60), (104, YB-57), (104, YB-62)], LTEAL, 0.8, LOST)
    + leader(150, 12, 133, 21, "lost metal")
    + line([(170, YB), (170, YB-60)], INK, 0.8) + line([(166, YB), (174, YB)], INK, 0.8) + line([(166, YB-60), (174, YB-60)], INK, 0.8)
    + label(176, 54, "height", "start", 8) + end_label())

side_worn = [(25, 0), (25, -4), (5, -10), (5, -44), (12, -50), (10, -64), (8, -66)]
add("rd-sidewear",
    poly(rail_pts(HALF, left=side_worn), RAIL)
    + poly([(104, YB-49), (108, YB-50), (110, YB-64), (112, YB-66), (108, YB-66), (104, YB-62)], LTEAL, 0.8, LOST)
    + leader(60, 22, 102, 30, "lost metal", "end")
    + label(80, 12, "flange side", "middle", 7) + end_label())

add("rd-offcenter",
    top_head(band=(0.06, 0.42)).replace(f'fill="{BAND}"', f'fill="{LTEAL}"')
    + line([(10, TY + TW/2), (230, TY + TW/2)], INK, 0.8, ' stroke-dasharray="4 3"')
    + label(230, TY - 5, "dashed line = center of head", "end", 7) + top_label("TOP: running band hugs one side"))

wave = [(x, 22 + 2.2*(1 - math.cos(2*math.pi*(x - 10)/24))) for x in range(10, 231)]
add("rd-corrugation",
    side_rail(10, 230) + poly(wave + [(230, 17), (10, 17)], "#fff", 0) + line(wave, TEAL, 1.8)
    + line([(58, 12), (58, 17)], INK, 0.8) + line([(82, 12), (82, 17)], INK, 0.8) + line([(58, 14.5), (82, 14.5)], INK, 0.8)
    + label(70, 9, "wavelength", "middle", 7) + side_label("SIDE (ripples exaggerated)"))

# ======================= 2. DEFORMATION =======================
flat = [(25, 0), (25, -4), (5, -10), (5, -44), (16, -49), (16, -62), (13, -64)]
add("rd-lipping",
    poly(rail_pts(flat), RAIL)
    + poly([(104, YB-62), (97, YB-63), (96, YB-60), (104, YB-58)], TEAL)
    + poly([(136, YB-62), (142, YB-63), (143, YB-60.5), (136, YB-58.5)], TEAL)
    + line([(96, YB-68), (96, YB-73)], INK, 0.8) + line([(104, YB-68), (104, YB-73)], INK, 0.8) + line([(96, YB-70.5), (104, YB-70.5)], INK, 0.8)
    + label(100, 8, "overhang", "middle", 7) + end_label())

add("rd-crushed",
    side_rail(10, 230)
    + f'<path d="M92 21 Q120 34 148 21 Z" fill="#fff"/>'
    + f'<path d="M92 22 Q120 34 148 22" fill="none" stroke="{TEAL}" stroke-width="2"/>'
    + line([(110, 30), (113, 36), (111, 41)], TEAL, 1.4) + line([(130, 30), (127, 37), (129, 42)], TEAL, 1.4)
    + leader(160, 12, 140, 24, "flattened, cracked") + side_label())

dipf = lambda x: 5 * math.exp(-((x - 120) / 38) ** 2)
add("rd-dip",
    "".join(f'<rect x="{x}" y="76" width="16" height="5" fill="#555" stroke="{INK}" stroke-width="0.8"/>' for x in (14, 44, 180, 210))
    + f'<rect x="10" y="81" width="220" height="6" fill="{STEEL}" stroke="{INK}" stroke-width="1"/>'
    + side_rail(10, 230, 22, dipf)
    + f'<path d="M50 {f(22 + dipf(50))} ' + " ".join(f"L{x} {f(22 + dipf(x))}" for x in range(50, 191, 4)) + f' L190 {f(22 + dipf(190))} L190 20 L50 20 Z" fill="{LTEAL}" opacity="0.8"/>'
    + f'<rect x="48" y="16" width="144" height="4" fill="#333"/>'
    + label(120, 13, "straightedge", "middle", 7) + label(120, 97, "SIDE", "middle", 8))

def mini_top(y0):
    return (f'<rect x="10" y="{y0}" width="220" height="20" fill="{HEAD}" stroke="{INK}" stroke-width="1.2"/>'
            f'<rect x="10" y="{y0+6}" width="220" height="8" fill="{BAND}"/>')
wb = mini_top(18) + mini_top(58)
for y in (28, 68):
    wb += f'<ellipse cx="120" cy="{y}" rx="16" ry="6" fill="{TEAL}" stroke="{INK}" stroke-width="0.8"/>'
    wb += "".join(f'<path d="M{110+i*5} {y-3} l2 6" stroke="#0b3b3b" stroke-width="0.7"/>' for i in range(4))
add("rd-wheelburn", wb + label(10, 14, "rail 1", "start", 7) + label(10, 54, "rail 2", "start", 7) + top_label("TOP (both rails)"))

# ======================= 3. SURFACE CRACKS & FATIGUE =======================
add("rd-headchecks",
    top_head(band=(0.2, 0.6)) + "".join(line([(x, TY + 1), (x + 6, TY + 11)], TEAL, 1.3) for x in range(40, 200, 6))
    + top_label())

add("rd-squat",
    top_head() + f'<ellipse cx="120" cy="{TY+14}" rx="15" ry="9" fill="#555" opacity="0.85"/>'
    + line([(105, TY + 7), (120, TY + 16), (135, TY + 7)], TEAL, 2.2)
    + f'<path d="M95 {TY+9} Q120 {TY+1} 145 {TY+9}" fill="none" stroke="{INK}" stroke-width="0.7" stroke-dasharray="2 2"/>'
    + leader(160, 22, 134, TY + 8, "V-crack") + top_label())

add("rd-shelling",
    poly(rail_pts(), RAIL)
    + poly([(104, YB-62), (108, YB-66), (115, YB-66), (107, YB-59), (104, YB-55)], TEAL)
    + line([(104, YB-53), (110, YB-58), (118, YB-64)], INK, 0.9)
    + leader(60, 20, 104, 26, "shell lifting off", "end") + label(80, 10, "flange side", "middle", 7) + end_label())

spalls = [[(40, 36), (48, 35), (50, 40), (43, 42)], [(78, 35), (90, 35), (93, 42), (84, 45), (77, 41)],
          [(128, 36), (134, 35), (137, 40), (131, 43)], [(160, 35), (172, 36), (170, 44), (161, 43)],
          [(196, 37), (202, 36), (204, 41), (198, 42)]]
add("rd-spalling", top_head(band=(0.2, 0.65)) + "".join(poly(p, TEAL, 1) for p in spalls)
    + leader(105, 24, 89, 36, "chips out") + top_label())

vs = [(25, 0), (25, -4), (5, -10), (5, -44), (17, -49), (18, -62), (13, -66)]
add("rd-splithead",
    poly(rail_pts(vs, cx=65), RAIL) + line([(65, YB-66), (66, YB-56), (64, YB-48), (65, YB-44)], TEAL, 2)
    + poly(rail_pts([(25, 0), (25, -4), (5, -10), (5, -44), (18, -49), (18, -62), (12, -66)], cx=175), RAIL)
    + line([(160, YB-55), (168, YB-56), (176, YB-54), (186, YB-56), (190, YB-55)], TEAL, 2)
    + end_label(65, "END: vertical") + end_label(175, "END: horizontal"))

# ======================= 4. JOINTS & WELDS =======================
add("rd-jointgap",
    side_rail(10, 114) + side_rail(126, 230)
    + line([(114, 14), (114, 20)], INK, 0.8) + line([(126, 14), (126, 20)], INK, 0.8)
    + line([(100, 16), (113, 16)], TEAL, 1.6) + line([(127, 16), (140, 16)], TEAL, 1.6)
    + f'<path d="M113 16 l-4 -2.5 v5 Z M127 16 l4 -2.5 v5 Z" fill="{TEAL}"/>'
    + label(120, 9, "gap", "middle", 8) + side_label())

add("rd-mismatch",
    side_rail(10, 118, 24) + side_rail(122, 230, 20)
    + line([(118, 24), (118, 20), (122, 20)], TEAL, 2.4)
    + leader(132, 8, 119, 19, "step") + side_label())

add("rd-batter",
    side_rail(10, 118) + side_rail(122, 230)
    + '<path d="M86 21 Q108 22 118 29 L118 21 Z" fill="#fff"/><path d="M122 29 Q132 22 154 21 L122 21 Z" fill="#fff"/>'
    + f'<path d="M86 22 Q108 22.5 118 29" fill="none" stroke="{TEAL}" stroke-width="2"/>'
    + f'<path d="M122 29 Q132 22.5 154 22" fill="none" stroke="{TEAL}" stroke-width="2"/>'
    + leader(98, 12, 106, 23, "ends hammered down", "end") + side_label())

holes = [70, 100, 140, 170]
bh = side_rail(10, 118) + side_rail(122, 230)
bh += '<rect x="50" y="40" width="140" height="24" rx="3" fill="none" stroke="#000" stroke-width="1" stroke-dasharray="4 2"/>'
bh += "".join(f'<circle cx="{x}" cy="52" r="4" fill="#fff" stroke="#000" stroke-width="1"/>' for x in holes)
bh += line([(102.8, 49.2), (110, 42)], TEAL, 2) + line([(102.8, 54.8), (109, 61)], TEAL, 2)
bh += line([(100, 56), (99, 66)], RUST, 1.4)
add("rd-bolthole", bh + label(190, 36, "joint bar (removed)", "end", 7) + side_label())

jb = side_rail(10, 118) + side_rail(122, 230)
jb += f'<rect x="50" y="39" width="140" height="26" rx="3" fill="{PLATE}" stroke="{INK}" stroke-width="1.2"/>'
jb += "".join(hexa(x, 52, 5, "#666") for x in holes)
jb += line([(120, 39), (118, 45), (121, 50), (119, 55)], TEAL, 2.2)
add("rd-jointbar", jb + leader(150, 13, 121, 40, "crack at mid-length") + side_label())

lb = side_rail(10, 118) + side_rail(122, 230)
lb += f'<rect x="50" y="39" width="140" height="26" rx="3" fill="{PLATE}" stroke="{INK}" stroke-width="1.2"/>'
lb += hexa(70, 52, 5, "#666") + hexa(140, 52, 5, "#666") + hexa(100, 52, 5, TEAL) + line([(100, 57), (101, 72)], RUST, 1.6)
lb += f'<path d="M92 44 A11 11 0 0 1 108 44" fill="none" stroke="{TEAL}" stroke-width="1.4"/><path d="M108 44 l-1 -4 l-3 3 Z" fill="{TEAL}"/>'
lb += f'<circle cx="170" cy="52" r="4.5" fill="#fff" stroke="{TEAL}" stroke-width="2"/>'
add("rd-loosebolts", lb + leader(80, 12, 98, 44, "loose", "end") + leader(186, 12, 172, 47, "missing") + side_label())

wd = side_rail(10, 230)
wd += f'<rect x="111" y="35" width="18" height="40" rx="3" fill="#9a9a9a" stroke="{INK}" stroke-width="1"/>'
wd += '<path d="M96 21 Q120 27 144 21 Z" fill="#fff"/>'
wd += f'<path d="M96 22 Q120 26 144 22" fill="none" stroke="{TEAL}" stroke-width="2"/>'
wd += line([(120, 40), (118, 48), (121, 56), (119, 64)], TEAL, 2)
add("rd-weld", wd + leader(150, 12, 136, 23, "dip over weld") + label(134, 84, "weld collar", "start", 7) + side_label())

# ======================= 5. BREAKS =======================
jag = [(0, 0), (-2, 6), (2, 12), (-1, 19), (3, 26), (0, 34), (2, 42), (-1, 50), (1, 54)]
L = [(10, 22)] + [(116 + dx, 22 + dy) for dx, dy in jag] + [(10, 76)]
R = [(124 + dx, 25 + dy) for dx, dy in jag] + [(230, 79), (230, 25)]
br = poly(L, WEB, 1.2) + poly(R, WEB, 1.2)
br += f'<rect x="10" y="22" width="{f(116 - 10)}" height="16" fill="{RAIL}" stroke="none"/>'
br += f'<rect x="10" y="68" width="{f(116 - 10)}" height="8" fill="{RAIL}" stroke="none"/>'
br += f'<rect x="126" y="25" width="104" height="16" fill="{RAIL}" stroke="none"/><rect x="126" y="71" width="104" height="8" fill="{RAIL}" stroke="none"/>'
br += line([(10, 38), (115, 38)], INK, 1) + line([(10, 68), (115, 68)], INK, 1) + line([(126, 41), (230, 41)], INK, 1) + line([(126, 71), (230, 71)], INK, 1)
br += line([(116 + dx, 22 + dy) for dx, dy in jag], TEAL, 2) + line([(124 + dx, 25 + dy) for dx, dy in jag], TEAL, 2)
br += line([(10, 22), (116, 22)], INK, 1.2) + line([(10, 76), (117, 76)], INK, 1.2) + line([(124, 25), (230, 25)], INK, 1.2) + line([(125, 79), (230, 79)], INK, 1.2)
add("rd-break", br + leader(140, 12, 126, 24, "gap + step") + side_label())

hw = side_rail(10, 230)
hw += line([(60, 38.5), (90, 39.5), (120, 38), (150, 39.5), (185, 38.5)], TEAL, 2.2)
hw += "".join(line([(x, 40), (x + 0.5, 47)], RUST, 1.2) for x in (75, 112, 160))
add("rd-headweb", hw + leader(150, 12, 140, 37, "crack along the fillet") + side_label())

bb = top_with_base(f'<rect x="10" y="10" width="220" height="80" fill="{STEEL}" stroke="{INK}" stroke-width="0.8" stroke-dasharray="4 2"/>')
bb += f'<rect x="148" y="70" width="18" height="16" fill="{PLATE}" stroke="{INK}" stroke-width="1"/>'
bb += f'<path d="M108 76 A12 12 0 0 1 132 76 Z" fill="{STEEL}" stroke="none"/>'
bb += f'<path d="M108 76 A12 12 0 0 1 132 76" fill="none" stroke="{TEAL}" stroke-width="2.2"/>'
bb += label(178, 84, "clip", "start", 7) + label(14, 96, "piece broken out of the toe", "start", 8) + line([(70, 90), (110, 75)], INK, 0.8)
add("rd-base", bb + label(120, 7, "TOP (base showing)", "middle", 8))

# ======================= 6. BASE & SUPPORT =======================
pits = "".join(f'<circle cx="{f(x)}" cy="{f(y)}" r="1.6" fill="{TEAL}" stroke="{INK}" stroke-width="0.5"/>'
               for x, y in ((99, YB-3.2), (103, YB-4.6), (108, YB-6.2), (133, YB-6.2), (138, YB-4.6), (142, YB-3.2), (96, YB-1.5), (145, YB-1.5)))
thin = [(25, 0), (25, -2.2), (5, -9), (5, -44), (16, -49), (16, -62), (12, -66)]
add("rd-corrosion",
    poly(rail_pts(HALF), LTEAL, 0.8, LOST) + poly(rail_pts(thin), RAIL) + pits
    + f'<rect x="80" y="{YB}" width="80" height="6" fill="{STEEL}" stroke="{INK}" stroke-width="1"/>'
    + leader(82, 66, 98, 80, "thinned, pitted toe", "end") + end_label())

ns = f'<rect x="70" y="{YB}" width="100" height="7" fill="{STEEL}" stroke="{INK}" stroke-width="1"/>'
ns += f'<g transform="rotate(-3 95 {YB})">' + poly(rail_pts(), RAIL) + f'<rect x="95" y="{YB-1.5}" width="30" height="1.5" fill="#333"/></g>'
ns += poly([(118, YB), (145, YB), (145, YB - 2.6)], LTEAL, 0.8)
ns += "".join(f'<circle cx="{x}" cy="{YB+2}" r="0.9" fill="#7a5a2a"/>' for x in (148, 151, 153, 156, 150, 154))
ns += f'<path d="M100 10 Q120 2 140 10" fill="none" stroke="{TEAL}" stroke-width="1.4"/><path d="M100 10 l1 -4 l3 3 Z M140 10 l-1 -4 l-3 3 Z" fill="{TEAL}"/>'
add("rd-notseated", ns + label(236, 62, "gap, fines pumping out", "end", 8) + line([(200, 64), (150, 82)], INK, 0.8) + label(120, 98, "END", "middle", 8))

cp = f'<rect x="10" y="10" width="220" height="80" fill="{STEEL}" stroke="{INK}" stroke-width="0.8" stroke-dasharray="4 2"/>'
cp = top_with_base(cp) + f'<rect x="108" y="14" width="18" height="12" fill="{PLATE}" stroke="{INK}" stroke-width="1"/><rect x="108" y="74" width="18" height="12" fill="{PLATE}" stroke="{INK}" stroke-width="1"/>'
cp += line([(100, 80), (100, 90)], INK, 2) + line([(128, 24), (128, 76)], TEAL, 2)
cp += line([(100, 18), (100, 24)], INK, 2)
cp += line([(101, 50), (125, 50)], TEAL, 1.6) + f'<path d="M127 50 l-5 -3 v6 Z" fill="{TEAL}"/>'
cp += label(100, 8, "mark on support", "middle", 7) + label(150, 47, "mark on rail", "start", 7)
add("rd-creep", cp + label(120, 98, "TOP", "middle", 8))

al = line([(10, 30), (230, 30)], INK, 4) + line([(10, 30), (230, 30)], "#bdbdbd", 2)
bow = [(x, 70 + 7 * math.sin(math.pi * (x - 10) / 220)) for x in range(10, 231, 5)]
al += line(bow, INK, 4) + line(bow, TEAL, 2.2) + line([(10, 70), (230, 70)], INK, 0.7, ' stroke-dasharray="4 3"')
for x in (40, 120):
    y2 = 70 + 7 * math.sin(math.pi * (x - 10) / 220)
    al += line([(x, 33), (x, y2 - 3)], INK, 0.8) + f'<path d="M{x} 33 l-2.5 4 h5 Z M{x} {f(y2-3)} l-2.5 -4 h5 Z" fill="#000"/>'
al += label(46, 52, "span", "start", 7) + label(126, 52, "span", "start", 7)
add("rd-alignment", al + label(120, 96, "PLAN, both rails (bow exaggerated)"))

# --- Menu icon (24x24): rail end view with a crack ---
icon = '''<symbol id="rd-icon" viewBox="0 0 24 24">
  <path d="M8 2 H16 L17 4 V7 L14 8.5 V16 L20 18 V21 H4 V18 L10 16 V8.5 L7 7 V4 Z" fill="#000"/>
  <path d="M12.6 2 L11.4 4.6 L12.8 6.4 L11.6 8.6" fill="none" stroke="#fff" stroke-width="1.4"/>
</symbol>'''

out = "\n".join(S.values()) + "\n" + icon + "\n"
open(sys.argv[1], "w").write(out) if len(sys.argv) > 1 else sys.stdout.write(out)
print(len(S), "diagrams", file=sys.stderr)
