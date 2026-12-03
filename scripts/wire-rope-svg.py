# Generates wire-rope SVG symbols (geometry computed, not hand-drawn).
import math
TEAL = "#2d7d7d"
def f(x): return f"{x:.2f}".rstrip('0').rstrip('.')

def strand_symbol(sid, rings):
    """Strand cross-section in a 100x100 box. rings = wires per ring, e.g. [1,6,12]."""
    n = len(rings) - 1
    R = 48                          # strand radius
    w = R / (2 * n + 1)             # wire radius (close-packed rings)
    out = [f'<symbol id="{sid}" viewBox="0 0 100 100">',
           f'<circle cx="50" cy="50" r="{f(R+1)}" fill="#fff" stroke="#000" stroke-width="2"/>']
    for k, count in enumerate(rings):
        rr = 2 * w * k
        for i in range(count):
            a = 2 * math.pi * i / count - math.pi / 2
            out.append(f'<circle cx="{f(50+rr*math.cos(a))}" cy="{f(50+rr*math.sin(a))}" r="{f(w*0.92)}" fill="#fff" stroke="#000" stroke-width="{f(max(0.8, w*0.18))}"/>')
    out.append('</symbol>')
    return "\n".join(out)

def place(sym, cx, cy, r, extra=""):
    return f'<use href="#{sym}" x="{f(cx-r)}" y="{f(cy-r)}" width="{f(2*r)}" height="{f(2*r)}"{extra}/>'

def fiber_core(cx, cy, r):
    s = [f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(r)}" fill="#c9b48a" stroke="#000" stroke-width="1.5"/>']
    for i in range(-3, 4):
        y = cy + i * r / 4
        half = math.sqrt(max(r*r - (y-cy)**2, 0)) * 0.8
        s.append(f'<path d="M{f(cx-half)} {f(y)} q{f(half/2)} -2 {f(half)} 0 t{f(half)} 0" stroke="#8a7550" stroke-width="1" fill="none"/>')
    return "\n".join(s)

def rope_symbol(sid, outer, strand_sym, core, highlight=False, size=100):
    """outer strands around a core. core: 'iwrc' | 'fc' | 'wsc' | ('layers', ...)"""
    c = size / 2
    Rrope = size / 2 - 2
    k = 1 / math.sin(math.pi / outer)          # centre distance / strand radius
    s = Rrope / (k + 1)                        # strand radius
    d = s * k
    core_r = d - s
    out = [f'<symbol id="{sid}" viewBox="0 0 {size} {size}">',
           f'<circle cx="{f(c)}" cy="{f(c)}" r="{f(Rrope+1)}" fill="#e6e6e6" stroke="#999" stroke-width="1" stroke-dasharray="3 2"/>']
    if core == "fc":
        out.append(fiber_core(c, c, core_r * 0.97))
    elif core == "iwrc":
        # 7x7 independent wire rope core: 1 centre strand + 6 around
        cs = core_r / 3
        out.append(place("ws7", c, c, cs))
        for i in range(6):
            a = 2 * math.pi * i / 6
            out.append(place("ws7", c + 2*cs*math.cos(a), c + 2*cs*math.sin(a), cs))
    elif core == "wsc":
        out.append(place("ws7", c, c, core_r * 0.97))
    for i in range(outer):
        a = 2 * math.pi * i / outer - math.pi / 2
        x, y = c + d * math.cos(a), c + d * math.sin(a)
        out.append(place(strand_sym, x, y, s * 0.98))
        if highlight and i == 1:
            out.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(s*0.99)}" fill="none" stroke="{TEAL}" stroke-width="3"/>')
    out.append('</symbol>')
    return "\n".join(out), dict(c=c, d=d, s=s, core_r=core_r)

def rotation_resistant(sid, size=100):
    """19x7: 1 centre strand, 6 inner (one lay direction), 12 outer (opposite)."""
    c = size / 2; R = size / 2 - 2
    s = R / 5.0                                  # strand radius; 1 + 2 rings of strands
    out = [f'<symbol id="{sid}" viewBox="0 0 {size} {size}">',
           f'<circle cx="{f(c)}" cy="{f(c)}" r="{f(R+1)}" fill="#e6e6e6" stroke="#999" stroke-width="1" stroke-dasharray="3 2"/>',
           place("ws7", c, c, s * 0.97)]
    for i in range(6):
        a = 2*math.pi*i/6
        out.append(place("ws7", c+2*s*math.cos(a), c+2*s*math.sin(a), s*0.97))
    for i in range(12):
        a = 2*math.pi*i/12 + math.pi/12
        out.append(place("ws7", c+3.95*s*math.cos(a), c+3.95*s*math.sin(a), s*1.0))
    out.append(f'<circle cx="{f(c)}" cy="{f(c)}" r="{f(3*s)}" fill="none" stroke="{TEAL}" stroke-width="1.5" stroke-dasharray="4 3"/>')
    out.append('</symbol>')
    return "\n".join(out)

def lay_symbol(sid, right=True, lang=False):
    """Side view of rope held VERTICAL (60 x 160). Right lay: strands rise to the right ("/", like a Z).
    Regular lay: wires run ~parallel to the rope axis. Lang lay: wires run across the rope, steeper than the strands."""
    W, H, x0, x1 = 60, 160, 10, 50
    width = x1 - x0
    rise = 52                       # strand edge climbs this much across the rope (~20 deg from axis, exaggerated a bit)
    pitch = 26                      # vertical spacing of strand edges
    sgn = 1 if right else -1
    out = [f'<symbol id="{sid}" viewBox="0 0 {W} {H}">',
           f'<defs><clipPath id="{sid}-clip"><rect x="{x0}" y="4" width="{width}" height="{H-8}" rx="6"/></clipPath></defs>',
           f'<rect x="{x0}" y="4" width="{width}" height="{H-8}" rx="6" fill="#fff"/>',
           f'<g clip-path="url(#{sid}-clip)">']
    edges = []
    wires = []
    for i in range(-3, 9):
        yb = i * pitch + rise          # y at the low end of the edge
        xa, xb = (x0, x1) if right else (x1, x0)
        edges.append(f"M{f(xa)} {f(yb)} L{f(xb)} {f(yb-rise)}")
        # wires: 2 short marks along the middle of each band
        for t in (0.3, 0.7):
            xc = x0 + t * width if right else x1 - t * width
            yc = yb - t * rise + pitch / 2
            if lang:
                dx, dy = 6 * sgn, -3          # shallow: runs across the rope
            else:
                dx, dy = 0, -5                # along the rope axis
            wires.append(f"M{f(xc-dx)} {f(yc-dy)} L{f(xc+dx)} {f(yc+dy)}")
    out.append(f'<path d="{" ".join(wires)}" stroke="#666" stroke-width="1.6" stroke-linecap="round" fill="none"/>')
    out.append(f'<path d="{" ".join(edges)}" stroke="#000" stroke-width="2" fill="none"/>')
    out.append('</g>')
    out.append(f'<rect x="{x0}" y="4" width="{width}" height="{H-8}" rx="6" fill="none" stroke="#000" stroke-width="2"/>')
    out.append('</symbol>')
    return "\n".join(out)

def measure_symbol(sid, correct=True):
    """Caliper on a 6-strand rope cross-section. 140 x 110."""
    W, H = 140, 110
    c = (70, 58); Rr = 38
    out = [f'<symbol id="{sid}" viewBox="0 0 {W} {H}">',
           f'<g transform="translate({f(c[0]-Rr)} {f(c[1]-Rr)})"><use href="#wr-6x19-fc" width="{f(2*Rr)}" height="{f(2*Rr)}"/></g>']
    # rope cross-section has strands at -90°, -30°, 30°, 90°... (top is a crown).
    # Correct: jaws on opposite crowns (top & bottom strands). Wrong: across flats (left & right).
    color = TEAL if correct else "#b00000"
    if correct:
        top, bot = c[1] - Rr, c[1] + Rr
        out.append(f'<rect x="{f(c[0]-34)}" y="{f(top-6)}" width="{f(34+Rr+10)}" height="6" fill="{color}"/>')
        out.append(f'<rect x="{f(c[0]-34)}" y="{f(bot)}" width="{f(34+Rr+10)}" height="6" fill="{color}"/>')
        out.append(f'<rect x="{f(c[0]+Rr+4)}" y="{f(top-6)}" width="6" height="{f(bot-top+12)}" fill="{color}"/>')
    else:
        # flats are at the sides: distance from centre to flat ≈ crown radius × cos30°
        # 6-strand rope: strand radius = Rr/3, centres at 2Rr/3 -> side strands reach Rr*(2/3*cos30 + 1/3)
        flat = Rr * (2/3 * math.cos(math.pi/6) + 1/3) + 0.5
        l, r = c[0] - flat, c[0] + flat
        out.append(f'<rect x="{f(l-6)}" y="{f(c[1]-30)}" width="6" height="60" fill="{color}"/>')
        out.append(f'<rect x="{f(r)}" y="{f(c[1]-30)}" width="6" height="60" fill="{color}"/>')
        out.append(f'<rect x="{f(l-6)}" y="{f(c[1]+Rr+4)}" width="{f(r-l+12)}" height="6" fill="{color}"/>')
        out.append(f'<rect x="{f(l-6)}" y="{f(c[1]-30)}" width="6" height="{f(Rr+34)}" fill="{color}"/>')
        out.append(f'<rect x="{f(r)}" y="{f(c[1]-30)}" width="6" height="{f(Rr+34)}" fill="{color}"/>')
    mark = "✔" if correct else "✘"
    out.append(f'<text x="{W-6}" y="18" font-size="18" font-family="sans-serif" font-weight="bold" text-anchor="end" fill="{color}">{mark}</text>')
    out.append('</symbol>')
    return "\n".join(out)

parts = ["\n    <!-- ===== WIRE ROPE (generated by scripts/wire-rope-svg.py) ===== -->"]
parts.append(strand_symbol("ws7",  [1, 6]))
parts.append(strand_symbol("ws19", [1, 6, 12]))
parts.append(strand_symbol("ws37", [1, 6, 12, 18]))
anat, g = rope_symbol("wr-anatomy", 6, "ws19", "iwrc", highlight=True)
parts.append(anat)
parts.append(rope_symbol("wr-6x7-fc",    6, "ws7",  "fc")[0])
parts.append(rope_symbol("wr-6x19-fc",   6, "ws19", "fc")[0])
parts.append(rope_symbol("wr-6x19-iwrc", 6, "ws19", "iwrc")[0])
parts.append(rope_symbol("wr-6x37-iwrc", 6, "ws37", "iwrc")[0])
parts.append(rope_symbol("wr-8x19-iwrc", 8, "ws19", "iwrc")[0])
parts.append(rope_symbol("wr-6x19-wsc",  6, "ws19", "wsc")[0])
parts.append(rotation_resistant("wr-19x7"))
parts.append(lay_symbol("wr-rrl", right=True,  lang=False))
parts.append(lay_symbol("wr-lrl", right=False, lang=False))
parts.append(lay_symbol("wr-rll", right=True,  lang=True))
parts.append(lay_symbol("wr-lll", right=False, lang=True))
parts.append(measure_symbol("wr-measure-ok", True))
parts.append(measure_symbol("wr-measure-bad", False))
parts.append('''    <symbol id="wire-rope-icon" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10.5" fill="none" stroke="#000" stroke-width="1.6"/>
      <circle cx="12" cy="12" r="3" fill="#000"/>
      <g fill="#000">''' + "".join(
        f'<circle cx="{f(12+6.3*math.cos(2*math.pi*i/6))}" cy="{f(12+6.3*math.sin(2*math.pi*i/6))}" r="3"/>' for i in range(6)) +
'''</g>
    </symbol>''')
import sys
open(sys.argv[1], "w").write("\n".join(parts) + "\n")
print("anatomy geometry", {k: round(v,2) for k,v in g.items()})
