# Generates rail clip / fastener ID drawings as SVG <symbol>s.
#   python3 -I scripts/rail-fasteners-svg.py out.svg
# Each symbol = END view (left, looking along the rail) + TOP view (right).
# The part being identified is TEAL; everything else is grey.
import sys

TEAL, LTEAL, INK = "#2d7d7d", "#8fc2c2", "#000"
RAIL, HEAD, STEEL, HW = "#bdbdbd", "#8f8f8f", "#d6d6d6", "#666"
WOOD, PLATE, CONC = "#c9a46c", "#7a7a7a", "#cfcfcf"
CX, YB = 60, 62          # end view: rail centre line, bottom of rail base
TX = 190                 # top view: rail centre line

def f(x): return f"{x:.1f}".rstrip('0').rstrip('.')
def poly(pts, fill, sw=1.2, extra=""):
    return f'<path d="M' + " L".join(f"{f(x)} {f(y)}" for x, y in pts) + f' Z" fill="{fill}" stroke="{INK}" stroke-width="{sw}"{extra}/>'
def rect(x1, y1, x2, y2, fill, sw=1.2, rx=0, extra=""):
    return f'<rect x="{f(x1)}" y="{f(y1)}" width="{f(x2-x1)}" height="{f(y2-y1)}" rx="{rx}" fill="{fill}" stroke="{INK}" stroke-width="{sw}"{extra}/>'
def circ(x, y, r, fill, sw=1.2):
    return f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{fill}" stroke="{INK}" stroke-width="{sw}"/>'
def hexa(x, y, r, fill=HW):
    import math
    return poly([(x + r*math.cos(math.radians(30+60*i)), y + r*math.sin(math.radians(30+60*i))) for i in range(6)], fill, 1)
def mirror_end(s):  return f'<g transform="translate({2*CX} 0) scale(-1 1)">{s}</g>' + s
def mirror_top(s):  return f'<g transform="translate({2*TX} 0) scale(-1 1)">{s}</g>' + s

# ---------- shared scenery ----------
def rail_end(yb=YB):
    half = [(25, 0), (25, -3), (4, -8), (4, -36), (14, -40), (14, -51), (10, -54)]
    right = [(CX + x, yb + y) for x, y in half]
    left = [(CX - x, yb + y) for x, y in reversed(half)]
    return poly(right + left, RAIL)

def girder_end(x1=4, x2=116, yb=YB):
    return rect(x1, yb, x2, yb + 7, STEEL) + rect(CX - 4, yb + 7, CX + 4, 100, STEEL)

def tie_end(yb=YB, plate=True):
    s = rect(4, yb + 4, 116, 100, WOOD)
    s += "".join(f'<path d="M8 {f(y)} Q60 {f(y-3)} 112 {f(y)}" stroke="#8a6a3a" stroke-width="0.8" fill="none"/>' for y in (yb + 14, yb + 24, yb + 32))
    if plate: s += rect(24, yb, 96, yb + 4, PLATE)
    return s

def concrete_end(y1, y2=100, x1=4, x2=116):
    dots = "".join(f'<circle cx="{x}" cy="{y}" r="0.9" fill="#888"/>' for x in range(x1 + 6, x2, 11) for y in range(int(y1) + 6, y2, 9))
    return rect(x1, y1, x2, y2, CONC) + dots

def rail_top(y1=6, y2=94, gap=None):
    s = rect(TX - 25, y1, TX + 25, y2, RAIL) + rect(TX - 14, y1, TX + 14, y2, HEAD)
    if gap: s += f'<path d="M{TX-25} {gap} H{TX+25}" stroke="#fff" stroke-width="2"/><path d="M{TX-25} {gap-1.5} H{TX+25} M{TX-25} {gap+1.5} H{TX+25}" stroke="{INK}" stroke-width="0.8"/>'
    return s

def flange_top(x1=134, x2=246):
    return rect(x1, 4, x2, 96, STEEL, 1, extra=' stroke-dasharray="4 2"')

def tie_top(y1=30, y2=70):
    return rect(134, y1, 246, y2, WOOD) + "".join(f'<path d="M136 {y} H244" stroke="#8a6a3a" stroke-width="0.7"/>' for y in (y1 + 10, y1 + 20, y1 + 30))

def concrete_top():
    dots = "".join(f'<circle cx="{x}" cy="{y}" r="0.9" fill="#888"/>' for x in range(140, 246, 11) for y in range(10, 96, 9))
    return rect(134, 4, 246, 96, CONC, 1) + dots

def weld(pts): return poly(pts, INK, 0.5)
def bolt_v(x, ytop, ybot, nut=True, head=True, fill=HW):
    s = rect(x - 2, ytop, x + 2, ybot, fill, 0.8)
    if nut: s += rect(x - 5, ytop - 4, x + 5, ytop + 1, fill)
    if head: s += rect(x - 5, ybot - 4, x + 5, ybot, fill)
    return s

def symbol(sid, end, top):
    lab = '<text x="60" y="111" font-family="sans-serif" font-size="9" fill="#666" text-anchor="middle">END</text>' \
          '<text x="190" y="111" font-family="sans-serif" font-size="9" fill="#666" text-anchor="middle">TOP</text>' \
          '<path d="M125 6 V104" stroke="#ccc" stroke-width="1"/>'
    return f'<symbol id="{sid}" viewBox="0 0 250 114">{end}{top}{lab}</symbol>'

S = []
Y = YB
# 1. Weld-on clip
S.append(symbol("rf-weld",
    girder_end() + rail_end() + mirror_end(poly([(80, Y-4), (86, Y-4), (86, Y), (102, Y), (102, Y-10), (80, Y-10)], TEAL) + weld([(102, Y), (102, Y-6), (108, Y)])),
    flange_top() + rail_top() + mirror_top(rect(211, 40, 229, 60, TEAL) + rect(229, 38, 232, 62, INK, 0.5) + rect(215, 37, 232, 40, INK, 0.5) + rect(215, 60, 232, 63, INK, 0.5))))
# 2. Bolted clamp plate (one bolt)
S.append(symbol("rf-clamp",
    girder_end() + rail_end() + mirror_end(poly([(80, Y-4), (86, Y-4), (86, Y), (106, Y), (106, Y-10), (80, Y-10)], TEAL) + bolt_v(98, Y-10, Y+11)),
    flange_top() + rail_top() + mirror_top(rect(211, 38, 234, 62, TEAL) + hexa(225, 50, 5.5) + circ(225, 50, 2, "#444", 0.6))))
# 3. Two-part adjustable clamp
S.append(symbol("rf-adjust",
    girder_end() + rail_end() + mirror_end(rect(86, Y-5, 113, Y, LTEAL) + weld([(113, Y), (113, Y-4), (117, Y)])
        + poly([(80, Y-4), (85, Y-4), (85, Y-5), (105, Y-5), (105, Y-11), (80, Y-11)], TEAL) + bolt_v(97, Y-11, Y+11)),
    flange_top() + rail_top() + mirror_top(rect(214, 32, 244, 68, LTEAL) + rect(211, 39, 236, 61, TEAL)
        + rect(220, 46, 234, 54, "#fff", 1, 4) + hexa(226, 50, 4.5))))
# 4. Eccentric / cam clip
S.append(symbol("rf-cam",
    girder_end() + rail_end() + mirror_end(poly([(80, Y-4), (86, Y-4), (86, Y), (106, Y), (106, Y-9), (80, Y-9)], HW)
        + rect(89, Y-14, 107, Y-9, TEAL) + bolt_v(98, Y-14, Y+11, fill="#444")),
    flange_top() + rail_top() + mirror_top(rect(211, 38, 236, 62, HW) + circ(225, 50, 9, TEAL) + hexa(228, 50, 4.5, "#444")
        + '<path d="M214 36 A15 15 0 0 1 238 38" stroke="#000" stroke-width="1.2" fill="none"/><path d="M238 38 l-4 -1 l2.5 4 Z" fill="#000"/>')))
# 5. Hook bolt / J-bolt
hook = f'<path d="M108 {Y-14} V{Y+11} H99 V{Y+7}" stroke="{INK}" stroke-width="5.4" fill="none" stroke-linejoin="round"/>' \
       f'<path d="M108 {Y-14} V{Y+11} H99 V{Y+7}" stroke="{TEAL}" stroke-width="3.4" fill="none" stroke-linejoin="round"/>'
S.append(symbol("rf-hook",
    girder_end(16, 104) + rail_end() + mirror_end(rect(80, Y-9, 113, Y-4, HW) + hook + rect(103, Y-14, 113, Y-9, "#444")),
    rect(150, 4, 230, 96, STEEL, 1, extra=' stroke-dasharray="4 2"') + rail_top()
        + mirror_top(rect(211, 42, 240, 58, HW) + f'<path d="M235 50 H226" stroke="{TEAL}" stroke-width="3" stroke-dasharray="3 2"/>' + circ(235, 50, 3.5, TEAL) + hexa(235, 50, 5, "none"))))
# 6. Rail pad
P = 4
S.append(symbol("rf-pad",
    girder_end() + rect(31, Y-P, 89, Y, TEAL) + rail_end(Y-P) + mirror_end(poly([(80, Y-P-4), (86, Y-P-4), (86, Y), (106, Y), (106, Y-P-10), (80, Y-P-10)], HW) + bolt_v(98, Y-P-10, Y+11, fill="#444")),
    flange_top() + rect(TX-29, 6, TX+29, 94, TEAL) + rail_top() + mirror_top(rect(211, 40, 234, 60, HW) + hexa(225, 50, 4.5, "#444"))))
# 7. Custom welded clip (anything fabricated on site)
S.append(symbol("rf-custom",
    girder_end() + rail_end() + mirror_end(rect(78, Y-9, 103, Y-4, TEAL) + rect(90, Y-4, 98, Y, TEAL)
        + weld([(98, Y), (98, Y-4), (102, Y)]) + weld([(103, Y-4), (103, Y-8), (107, Y-4)]))
        + '<text x="104" y="38" font-family="sans-serif" font-size="16" font-weight="700" fill="#2d7d7d">?</text>'
        + '<text x="8" y="38" font-family="sans-serif" font-size="16" font-weight="700" fill="#2d7d7d">?</text>',
    flange_top() + rail_top() + mirror_top(poly([(210, 36), (230, 40), (233, 58), (212, 64)], TEAL) + weld([(230, 40), (236, 40), (238, 58), (233, 58)]))))
# --- Track on ties ---
TP = YB - 4   # rail base sits on a 4-unit tie plate
# 8. Cut spike + tie plate
spike = poly([(86, TP+26), (86, TP-4), (83, TP-4), (83, TP-7), (91, TP-7), (91, TP+26), (88.5, TP+30)], TEAL)
S.append(symbol("rf-spike",
    tie_end(TP) + rail_end(TP) + mirror_end(spike),
    tie_top() + rect(160, 32, 220, 68, PLATE) + rail_top() + mirror_top(rect(213, 37, 221, 44, TEAL) + rect(213, 56, 221, 63, TEAL))))
# 9. Screw spike
thr = "".join(f'<path d="M86 {f(y)} L91 {f(y+2)}" stroke="#000" stroke-width="0.8"/>' for y in range(TP+2, TP+26, 3))
S.append(symbol("rf-screw",
    tie_end(TP) + rail_end(TP) + mirror_end(rect(86, TP, 91, TP+27, TEAL, 1) + thr + rect(82, TP-7, 95, TP-3, TEAL) + rect(85, TP-12, 92, TP-7, TEAL)),
    tie_top() + rect(160, 32, 220, 68, PLATE) + rail_top() + mirror_top(circ(220, 40, 6, TEAL) + rect(217.5, 37.5, 222.5, 42.5, "#444", 0.6)
        + circ(220, 60, 6, TEAL) + rect(217.5, 57.5, 222.5, 62.5, "#444", 0.6))))
# 10. Elastic rail clip (e-clip) on a concrete tie
eclip_end = (f'<path d="M83 {Y-5} C83 {Y-17} 101 {Y-17} 101 {Y-8} L101 {Y-2}" stroke="{INK}" stroke-width="5.4" fill="none" stroke-linecap="round"/>'
             f'<path d="M83 {Y-5} C83 {Y-17} 101 {Y-17} 101 {Y-8} L101 {Y-2}" stroke="{TEAL}" stroke-width="3.4" fill="none" stroke-linecap="round"/>')
eclip_top = (f'<path d="M214 43 C214 33 238 33 238 46 C238 58 222 60 222 52 L231 50" stroke="{INK}" stroke-width="5.4" fill="none" stroke-linecap="round"/>'
             f'<path d="M214 43 C214 33 238 33 238 46 C238 58 222 60 222 52 L231 50" stroke="{TEAL}" stroke-width="3.4" fill="none" stroke-linecap="round"/>')
S.append(symbol("rf-eclip",
    concrete_end(Y) + rect(34, Y-2, 86, Y, "#333", 0.5) + rail_end(Y-2) + mirror_end(rect(95, Y-11, 107, Y, "#9a9a9a") + rect(85, Y-5, 89, Y, "#333", 0.5) + eclip_end),
    concrete_top() + rail_top() + mirror_top(rect(226, 42, 240, 58, "#9a9a9a") + eclip_top)))
# 11. Rail anchor (anti-creeper)
anchor = poly([(30, TP), (90, TP), (90, TP-5), (82, TP-5), (82, TP-3), (87, TP-3), (87, TP+3), (33, TP+3), (33, TP-3), (37, TP-3), (37, TP-5), (30, TP-5)], TEAL)
S.append(symbol("rf-anchor",
    tie_end(TP) + rail_end(TP) + mirror_end(spike.replace(TEAL, HW)) + anchor,
    tie_top() + rect(160, 32, 220, 68, PLATE) + rail_top() + rect(161, 71, 219, 77, TEAL)
        + '<path d="M236 98 V80" stroke="#000" stroke-width="1.4"/><path d="M236 78 l-3.5 6 h7 Z" fill="#000"/>'
        + '<text x="236" y="107" font-family="sans-serif" font-size="8" text-anchor="middle">creep</text>'))
# 12. Joint bar (splice bar)
bar = poly([(CX+5, TP-38), (CX+13, TP-37), (CX+15, TP-13), (CX+5, TP-11)], TEAL)
S.append(symbol("rf-joint",
    tie_end(TP) + rail_end(TP) + mirror_end(bar) + rect(38, TP-27, 82, TP-23, HW, 0.8) + rect(34, TP-29, 40, TP-21, "#444") + rect(80, TP-29, 86, TP-21, "#444"),
    tie_top(58, 94) + rail_top(gap=50) + mirror_top(rect(205, 14, 213, 86, TEAL))
        + "".join(circ(x, y, 3.5, "#444") for x, y in ((209, 22), (171, 36), (209, 64), (171, 78))) + "".join(hexa(x, y, 4) for x, y in ((171, 22), (209, 36), (171, 64), (209, 78)))))
# 13. Anchor bolt into concrete
ab = (rect(96, Y-14, 100, Y+30, TEAL, 1) + poly([(95, Y+22), (101, Y+22), (103, Y+32), (93, Y+32)], TEAL)
      + rect(93, Y-18, 103, Y-13, "#444"))
S.append(symbol("rf-anchorbolt",
    concrete_end(Y+5) + rect(18, Y, 102, Y+5, HW) + rail_end() + mirror_end(poly([(80, Y-4), (86, Y-4), (86, Y), (106, Y), (106, Y-10), (80, Y-10)], HW).replace(f'L106 {Y}', f'L106 {Y}') + ab),
    concrete_top() + rect(150, 4, 230, 96, HW, 1) + rail_top() + mirror_top(rect(211, 38, 236, 62, "#9a9a9a") + circ(226, 50, 3, TEAL) + hexa(226, 50, 5.5, "none"))))

out = "\n".join(S) + "\n"
open(sys.argv[1], "w").write(out) if len(sys.argv) > 1 else sys.stdout.write(out)
