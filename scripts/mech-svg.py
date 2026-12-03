# Drawings for the Cylinder Force and Motors calculators (+ menu icons).
# Run:  python3 scripts/mech-svg.py > /tmp/mech.svg
# then paste the output between the MECH DRAWINGS markers in index.html.
import math, sys

TEAL, LTEAL, INK = "#2d7d7d", "#8fc2c2", "#000"
STEEL, DARK, OIL, PALE = "#bdbdbd", "#a6a6a6", "#d7ebeb", "#eef6f6"

def f(x): return f"{x:.1f}".rstrip("0").rstrip(".")
def label(x, y, t, anchor="middle", size=8, fill="#555", weight=""):
    w = f' font-weight="{weight}"' if weight else ""
    return f'<text x="{f(x)}" y="{f(y)}" font-family="sans-serif" font-size="{size}" fill="{fill}" text-anchor="{anchor}"{w}>{t}</text>'
def line(pts, color=INK, w=1, extra=""):
    return f'<path d="M' + " L".join(f"{f(x)} {f(y)}" for x, y in pts) + f'" fill="none" stroke="{color}" stroke-width="{w}"{extra}/>'
def rect(x, y, w, h, fill, sw=1.2, extra=""):
    return f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" fill="{fill}" stroke="{INK}" stroke-width="{sw}"{extra}/>'
def head(x, y, ang, color=TEAL, s=4.5):
    """Arrowhead with its tip at x,y pointing along ang (radians)."""
    a1, a2 = ang + math.radians(155), ang - math.radians(155)
    return (f'<path d="M{f(x)} {f(y)} L{f(x + s*math.cos(a1))} {f(y + s*math.sin(a1))} '
            f'L{f(x + s*math.cos(a2))} {f(y + s*math.sin(a2))} Z" fill="{color}"/>')
def dim(x1, y1, x2, y2, color=TEAL, w=1):
    """Dimension line with arrowheads at both ends."""
    a = math.atan2(y2 - y1, x2 - x1)
    return line([(x1, y1), (x2, y2)], color, w) + head(x2, y2, a, color, 4) + head(x1, y1, a + math.pi, color, 4)
def arrow(x1, y1, x2, y2, color=TEAL, w=1.6):
    return line([(x1, y1), (x2, y2)], color, w) + head(x2, y2, math.atan2(y2 - y1, x2 - x1), color, 5)
def arc_arrow(cx, cy, r, a1, a2, color=TEAL, w=1.4):
    """Curved arrow around a center, from angle a1 to a2 (degrees, SVG y-down)."""
    p = lambda a: (cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a)))
    (x1, y1), (x2, y2) = p(a1), p(a2)
    sweep = 1 if a2 > a1 else 0
    large = 1 if abs(a2 - a1) > 180 else 0
    tang = math.radians(a2) + (math.pi / 2 if sweep else -math.pi / 2)
    return (f'<path d="M{f(x1)} {f(y1)} A{f(r)} {f(r)} 0 {large} {sweep} {f(x2)} {f(y2)}" fill="none" stroke="{color}" stroke-width="{w}"/>'
            + head(x2, y2, tang, color, 4.5))

S = {}
def add(sid, body):
    S[sid] = f'<symbol id="{sid}" viewBox="0 0 240 100">{body}</symbol>'

# ---------------- Hydraulic cylinder (cutaway) ----------------
c = rect(22, 22, 136, 56, STEEL)                     # barrel outside
c += rect(32, 30, 116, 40, OIL, 0.8)                 # bore (oil)
c += rect(78, 30, 10, 40, DARK)                      # piston
c += rect(88, 43, 132, 14, STEEL)                    # rod
c += rect(146, 26, 12, 48, DARK)                     # gland / head
c += rect(88, 43, 58, 14, STEEL, 0)                  # rod inside barrel (redraw over oil)
c += line([(88, 43), (146, 43)]) + line([(88, 57), (146, 57)])
c += rect(16, 26, 10, 48, DARK)                      # cap
c += rect(214, 40, 10, 20, DARK)                     # rod eye / end
c += rect(40, 16, 8, 6, DARK, 1) + rect(132, 16, 8, 6, DARK, 1)   # ports
c += dim(58, 31, 58, 69) + label(54, 53, "bore", "end", 8, TEAL)
c += dim(196, 43.5, 196, 56.5) + label(196, 38, "rod", "middle", 8, TEAL)
c += label(44, 12, "cap end", "middle", 7) + label(136, 12, "rod end", "middle", 7)
c += arrow(40, 86, 80, 86) + label(86, 89, "PUSH (extend): full bore area", "start", 7.5)
c += arrow(80, 96, 40, 96) + label(86, 99, "PULL (retract): bore area − rod area", "start", 7.5)
c += label(118, 66, "pull side", "middle", 6.5)
add("mech-cyl", c)

# ---------------- Motor (side view) ----------------
m = rect(48, 22, 104, 56, STEEL)                                  # frame
m += "".join(line([(x, 22), (x, 78)], "#888", 0.8) for x in range(56, 150, 8))   # cooling fins
m += f'<path d="M48 26 H30 Q22 26 22 34 V66 Q22 74 30 74 H48 Z" fill="{DARK}" stroke="{INK}" stroke-width="1.2"/>'  # fan cover
m += "".join(line([(26, y), (44, y)], "#555", 0.8) for y in range(34, 68, 5))
m += rect(152, 30, 8, 40, DARK)                                   # end bell
m += rect(160, 46, 40, 8, STEEL)                                  # shaft
m += rect(176, 46, 14, 3, "#555", 0.6)                            # key
m += rect(58, 78, 20, 6, DARK) + rect(122, 78, 20, 6, DARK)       # feet
m += line([(14, 84), (226, 84)], INK, 1.2)
m += rect(78, 30, 46, 30, "#fff", 0.8)                            # nameplate
m += label(101, 39, "HP · RPM", "middle", 6.5, "#333") + label(101, 48, "Hz · V · FLA", "middle", 6.5, "#333") + label(101, 57, "FRAME", "middle", 6.5, "#333")
m += label(101, 95, "nameplate rpm = sync speed − slip", "middle", 7.5)
m += arc_arrow(205, 50, 13, -60, 60) + label(222, 28, "rpm", "middle", 8, TEAL) + label(222, 80, "torque", "middle", 8, TEAL)
add("mech-motor", m)

# ---------------- Pulleys and belt ----------------
c1, r1, c2, r2, cy = (58, 50), 17, (172, 50), 33, 50
d = c2[0] - c1[0]
def tangent(sign):
    a = sign * math.acos((r1 - r2) / d)
    return ((c1[0] + r1 * math.cos(a), cy + r1 * math.sin(a)), (c2[0] + r2 * math.cos(a), cy + r2 * math.sin(a)))
(t1a, t2a), (t1b, t2b) = tangent(-1), tangent(1)
p = f'<circle cx="{c1[0]}" cy="{cy}" r="{r1+2}" fill="#555"/><circle cx="{c2[0]}" cy="{cy}" r="{r2+2}" fill="#555"/>'
p += line([t1a, t2a], "#555", 4) + line([t1b, t2b], "#555", 4)
p += f'<circle cx="{c1[0]}" cy="{cy}" r="{r1}" fill="{STEEL}" stroke="{INK}" stroke-width="1"/><circle cx="{c2[0]}" cy="{cy}" r="{r2}" fill="{STEEL}" stroke="{INK}" stroke-width="1"/>'
p += f'<circle cx="{c2[0]}" cy="{cy}" r="{r2-8}" fill="{DARK}" stroke="{INK}" stroke-width="0.6"/>'
p += f'<circle cx="{c1[0]}" cy="{cy}" r="4" fill="#fff" stroke="{INK}"/><circle cx="{c2[0]}" cy="{cy}" r="5" fill="#fff" stroke="{INK}"/>'
p += dim(c1[0] - r1 + 1, cy, c1[0] - 5, cy) + dim(c1[0] + 5, cy, c1[0] + r1 - 1, cy)
p += dim(c2[0] - r2 + 1, cy, c2[0] - 6, cy) + dim(c2[0] + 6, cy, c2[0] + r2 - 1, cy)
p += label(c1[0] + 4, 80, "driver D1", "middle", 8, TEAL) + label(236, 97, "driven D2", "end", 8, TEAL)
mx, my = (t1a[0] + t2a[0]) / 2, (t1a[1] + t2a[1]) / 2
ang = math.atan2(t2a[1] - t1a[1], t2a[0] - t1a[0])
p += arrow(mx - 18 * math.cos(ang), my - 18 * math.sin(ang) - 6, mx + 18 * math.cos(ang), my + 18 * math.sin(ang) - 6)
p += label(mx - 4, my - 13, "belt speed", "middle", 7.5, TEAL)
p += arc_arrow(c1[0], cy, r1 + 8, 110, 200) + label(22, 76, "rpm", "middle", 8, TEAL)
p += dim(c1[0], 94, c2[0], 94, "#555", 0.8) + label(98, 91, "C = center distance", "middle", 7)
add("mech-pulley", p)

# ---------------- Spur gears ----------------
def gear(cx, cy, n, m, phase=0, fill=STEEL):
    ra, rp, rd = m * n / 2 + m, m * n / 2, m * n / 2 - 1.25 * m
    pts = []
    for k in range(n):
        a0 = math.radians(phase) + 2 * math.pi * k / n
        step = 2 * math.pi / n
        for frac, r in ((-0.25, rd), (-0.17, rp), (-0.1, ra), (0.1, ra), (0.17, rp), (0.25, rd)):
            pts.append((cx + r * math.cos(a0 + frac * step), cy + r * math.sin(a0 + frac * step)))
    s = f'<path d="M' + " L".join(f"{f(x)} {f(y)}" for x, y in pts) + f' Z" fill="{fill}" stroke="{INK}" stroke-width="1"/>'
    s += f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(rd*0.45)}" fill="{DARK}" stroke="{INK}" stroke-width="0.8"/>'
    s += f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(max(3, rd*0.16))}" fill="#fff" stroke="{INK}" stroke-width="0.8"/>'
    return s, rp
M, N1, N2 = 3.2, 12, 22
gx1, gy = 62, 50
g1, rp1 = gear(gx1, gy, N1, M, 0)
gx2 = gx1 + M * (N1 + N2) / 2
g2, rp2 = gear(gx2, gy, N2, M, 180 + 180 / N2)
g = g1 + g2
g += arc_arrow(gx1, gy, rp1 + 9, 120, 220) + arc_arrow(gx2, gy, rp2 + 9, 60, -40)
g += label(gx1 + 20, 90, "driver: N1 teeth", "end", 8, TEAL) + label(gx2, 98, "driven: N2 teeth", "middle", 8, TEAL)
g += label(236, 12, "ratio = N2 ÷ N1", "end", 7.5) + label(236, 22, "meshing gears reverse", "end", 7) + label(236, 30, "direction; chain doesn't", "end", 7)
add("mech-gears", g)

# ---------------- Spindle / surface speed ----------------
cx, cy, r = 66, 52, 32
s = f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{STEEL}" stroke="{INK}" stroke-width="1.2"/>'
s += "".join(line([(cx + (r - 5) * math.cos(math.radians(a)), cy + (r - 5) * math.sin(math.radians(a))),
                   (cx + r * math.cos(math.radians(a + 8)), cy + r * math.sin(math.radians(a + 8)))], INK, 1) for a in range(0, 360, 30))
s += f'<circle cx="{cx}" cy="{cy}" r="6" fill="#fff" stroke="{INK}"/>'
s += dim(cx - r + 1, cy, cx - 7, cy) + dim(cx + 7, cy, cx + r - 1, cy) + label(cx, cy + 16, "D", "middle", 9, TEAL, "bold")
s += arrow(cx - 2, cy - r, cx + 40, cy - r) + label(cx + 44, cy - r + 3, "surface speed", "start", 8, TEAL)
s += label(cx + 44, cy - r + 13, "(SFM or m/min)", "start", 7)
s += arc_arrow(cx, cy, r + 8, 100, 170) + label(cx - 40, cy + 34, "rpm", "middle", 8, TEAL)
s += label(124, 62, "Cutter, drill, wheel, blade,", "start", 7.5) + label(124, 72, "or the work in a lathe:", "start", 7.5)
s += label(124, 82, "D is what's turning.", "start", 7.5)
add("mech-spindle", s)

# ---------------- Menu icons (24x24) ----------------
icons = {
 "mot-icon": '<path d="M7 5 H18 V17 H7 Z" fill="#000"/><path d="M2.5 7 Q2 7 2 8 V14 Q2 15 2.5 15 H7 V7 Z" fill="#000"/><rect x="18" y="10" width="5" height="2.6" fill="#000"/><rect x="8" y="17" width="3" height="2.5" fill="#000"/><rect x="14" y="17" width="3" height="2.5" fill="#000"/><path d="M10 7.5 V14.5 M12.5 7.5 V14.5 M15 7.5 V14.5" stroke="#fff" stroke-width="1"/>',
 "cyl-icon": '<rect x="1.5" y="7" width="13" height="10" fill="#000"/><rect x="14.5" y="10.5" width="8" height="3" fill="#000"/><rect x="3.5" y="9" width="4" height="6" fill="#fff"/><rect x="9" y="9" width="3.5" height="6" fill="#fff"/>',
 "pul-icon": '<circle cx="6" cy="12" r="3.8" fill="none" stroke="#000" stroke-width="2"/><circle cx="16.5" cy="12" r="6" fill="none" stroke="#000" stroke-width="2"/><path d="M6 7.2 L16.5 5 M6 16.8 L16.5 19" stroke="#000" stroke-width="2"/><circle cx="6" cy="12" r="1.2" fill="#000"/><circle cx="16.5" cy="12" r="1.6" fill="#000"/>',
 "gear-icon": None,
 "sp-icon": '<circle cx="10" cy="14" r="7.5" fill="none" stroke="#000" stroke-width="2.2"/><circle cx="10" cy="14" r="2" fill="#000"/><path d="M10 6.5 H20" stroke="#000" stroke-width="2"/><path d="M23 6.5 L18.5 3.8 V9.2 Z" fill="#000"/>',
}
# gear icon: a single 10-tooth gear
gpts = []
for k in range(10):
    a0 = 2 * math.pi * k / 10
    for frac, rr in ((-0.25, 7.2), (-0.12, 10.5), (0.12, 10.5), (0.25, 7.2)):
        gpts.append((12 + rr * math.cos(a0 + frac * 2 * math.pi / 10), 12 + rr * math.sin(a0 + frac * 2 * math.pi / 10)))
icons["gear-icon"] = ('<path d="M' + " L".join(f"{f(x)} {f(y)}" for x, y in gpts) + ' Z" fill="#000"/><circle cx="12" cy="12" r="3.2" fill="#fff"/>')

out = "\n".join(S.values()) + "\n" + "\n".join(f'<symbol id="{k}" viewBox="0 0 24 24">{v}</symbol>' for k, v in icons.items()) + "\n"
sys.stdout.write(out)
print(len(S), "drawings,", len(icons), "icons", file=sys.stderr)
