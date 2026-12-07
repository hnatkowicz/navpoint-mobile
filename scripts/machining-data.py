# Build js/threads.js (drill gauges and thread series) from saved reference pages.
#
#   python3 -I scripts/machining-data.py PAGES_DIR > js/threads.js
#
# PAGES_DIR must hold these pages, saved from the web as HTML:
#   wp_drill.html   https://en.wikipedia.org/wiki/Drill_bit_sizes
#   wp_uts.html     https://en.wikipedia.org/wiki/Unified_Thread_Standard
#   wp_iso.html     https://en.wikipedia.org/wiki/ISO_metric_screw_thread
#   et_drill.html   https://www.engineeringtoolbox.com/drill-bit-numer-gauge-inches-mm-d_2046.html
#   et_unc.html     https://www.engineeringtoolbox.com/unified-screw-threads-unc-unf-d_1809.html
#   et_metric.html  https://www.engineeringtoolbox.com/metric-threads-d_777.html
#   ames_clr_in.html https://amesweb.info/Screws/Clearance-Hole-Chart.aspx         (ASME B18.2.8, inch)
#   ames_clr_mm.html https://amesweb.info/Screws/Metric-Clearance-Hole-Chart.aspx  (ASME B18.2.8, metric)
#   bd_clearance.csv bd_warehouse/data/clearance_hole_sizes.csv from the bd_warehouse package on PyPI
#                    (Apache-2.0), used only to cross-check the inch clearance drills
#
# Every value comes from the Wikipedia pages; the Engineering ToolBox pages are a second
# source, and the script stops if the two disagree. Nothing is typed in by hand except the
# list of sizes the app covers (SIZES_IN, SIZES_MM) and the 8-UN series (8 threads per inch,
# 1 in and larger, from its name).
# Needs: pip install pandas lxml
import sys, os, io, re, json
import pandas as pd

D = sys.argv[1]
def tables(name):
    return pd.read_html(io.StringIO(open(os.path.join(D, name), encoding="utf-8").read()))
def die(msg):
    sys.exit("machining-data: " + msg)

SIZES_IN = ["#10", "1/4", "5/16", "3/8", "7/16", "1/2", "9/16", "5/8", "3/4", "7/8", "1",
            "1-1/8", "1-1/4", "1-3/8", "1-1/2"]
SIZES_MM = [4, 5, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 27, 30, 33, 36]
UN8 = ["1", "1-1/8", "1-1/4", "1-3/8", "1-1/2"]

# ---------- number and letter drills ----------
wp = pd.concat(tables("wp_drill.html")[6:11]); wp.columns = ["g", "inch", "mm"]
W = {str(r.g).strip(): float(r.inch) for r in wp.itertuples()}
et = tables("et_drill.html")[0]; et.columns = ["g", "frac", "inch", "mm"]
E = {str(r.g).strip(): float(r.inch) for r in et.itertuples()}
gauges = [str(n) for n in range(1, 81)] + [chr(c) for c in range(65, 91)]
for g in gauges:
    if g not in W or g not in E: die(f"drill {g} missing from a source")
    if abs(W[g] - E[g]) > 0.00051: die(f"drill {g}: {W[g]} vs {E[g]}")
drills = [["#" + g if g.isdigit() else g, W[g]] for g in gauges]

# ---------- Unified inch threads ----------
def clean(s):   # "1+1/8 in" -> "1-1/8"; a leading "+" (a Wikipedia marker) is dropped
    s = re.sub("[\u2060\u2033\"]", "", str(s)).strip()
    return re.sub(r"(\d)\+(\d)", r"\1-\2", s).lstrip("+")
uts = tables("wp_uts.html")[0]; uts.columns = [f"c{i}" for i in range(uts.shape[1])]
U = {}
for r in uts.itertuples():
    size = clean(r.c0)
    def tpi(v):   # "12[a]" -> 12; fractional tpi (2 in and up) aren't used here
        v = clean(re.sub(r"\[.*?\]", "", str(v)))
        return int(v) if v.isdigit() else None
    U[size] = {"maj": float(r.c1), "unc": tpi(r.c3), "unf": tpi(r.c6)}
ET = {}
for t, key in ((tables("et_unc.html")[0], "unc"), (tables("et_unc.html")[1], "unf")):
    t.columns = ["name", "tpi", "maj", "mm", "tap", "p"]
    for r in t.itertuples():
        size = clean(str(r.name).split(" - ")[0]).replace(" ", "-")
        if str(r.tpi).isdigit(): ET.setdefault(size, {})[key] = (int(str(r.tpi)), float(r.maj))
inch = []
for s in SIZES_IN:
    if s not in U: die(f"{s} missing from Wikipedia thread table")
    u = U[s]
    for key in ("unc", "unf"):
        e = ET.get(s, {}).get(key)
        if not e or e[0] != u[key] or abs(e[1] - u["maj"]) > 0.0006: die(f"{s} {key}: {u} vs {e}")
    inch.append([s, u["maj"], u["unc"], u["unf"]])

# Wikipedia's "preferred cutting tap drill" column (UNC, UNF), kept so the release check
# can compare the app's 75%-thread rule against it.
pref = {}
for r in uts.itertuples():
    s = clean(r.c0)
    if s in SIZES_IN and str(r.c12) != "nan":
        pref[s] = [clean(r.c12), clean(r.c14)]

# ---------- ISO metric threads ----------
iso = tables("wp_iso.html")[1]
M = {}
for r in iso.itertuples(index=False):
    for a in (0, 5):
        try: d = float(r[a])
        except (TypeError, ValueError): continue
        coarse = float(r[a + 2]); fine = [float(x) for x in str(r[a + 3]).split(" or ")]
        M[d] = (coarse, fine)
etc = tables("et_metric.html")[0]; etc.columns = ["size", "p", "clr", "tap", "area"]
EC = {float(str(r.size).replace("M", "").strip()): float(r.p) for r in etc.itertuples()}
etf = tables("et_metric.html")[1]; etf.columns = ["size", "p", "tap", "area"]
EF = set()
for r in etf.itertuples():
    m = re.match(r"M\s*([\d.]+)\s*x\s*([\d.]+)", str(r.size))
    if m: EF.add((float(m.group(1)), float(m.group(2))))
metric = []
for d in SIZES_MM:
    if d not in M: die(f"M{d} missing from Wikipedia")
    coarse, fine = M[d]
    if d in EC and EC[d] != coarse: die(f"M{d} coarse {coarse} vs {EC[d]}")
    for p in fine:
        if (d, p) not in EF: die(f"M{d}x{p} fine pitch not in Engineering ToolBox list")
    metric.append([d, coarse, fine])

# ---------- clearance holes, ASME B18.2.8 (close and normal fit) ----------
import csv
def ames(name):
    t = tables(name)[0]
    rows = {}
    for r in t.itertuples(index=False):
        size = clean(r[0]).replace(" ", "-")
        try: float(r[2])
        except (TypeError, ValueError): continue
        rows[size] = {"normal": (clean(r[1]).replace(" ", "-"), float(r[2])), "close": (clean(r[4]).replace(" ", "-"), float(r[5]))}
    return rows
CI, CM = ames("ames_clr_in.html"), ames("ames_clr_mm.html")
BD = {r["Size"].replace(" ", "-"): r for r in csv.DictReader(open(os.path.join(D, "bd_clearance.csv")))}
clr_in = []
for s_ in SIZES_IN:
    if s_ not in CI:
        print(f"note: {s_} isn't in the ASME B18.2.8 inch chart; left blank", file=sys.stderr); continue
    c = CI[s_]
    b = BD.get(s_)
    for fit, col in (("close", "Close"), ("normal", "Normal")):
        if not b or b[col].replace(" ", "-") != c[fit][0]: die(f"clearance {s_} {fit}: {c[fit][0]} vs {b and b[col]}")
    clr_in.append([s_, c["close"][0], c["close"][1], c["normal"][0], c["normal"][1]])
clr_mm = []
for d in SIZES_MM:
    k = f"M{d}"
    if k not in CM:
        print(f"note: {k} isn't in the ASME B18.2.8 metric chart; left blank", file=sys.stderr); continue
    clr_mm.append([d, CM[k]["close"][1], CM[k]["normal"][1]])

def num(v): return f"{v:g}"
out = [
    "/* =====================================================================",
    "   Drill gauges and thread series for the Machining pages.",
    "   GENERATED by scripts/machining-data.py: don't edit by hand; re-run the script.",
    "   Sources: Wikipedia (Drill bit sizes; Unified Thread Standard; ISO metric screw thread),",
    "   cross-checked against Engineering ToolBox. 8-UN = 8 threads per inch, 1 in and up.",
    "   ===================================================================== */",
    "window.NP = window.NP || {};",
    "NP.DRILL_GAUGE = " + json.dumps(drills, separators=(",", ":")) + ";",
    "// [size, major dia (in), UNC tpi, UNF tpi]",
    "NP.UN_SIZES = " + json.dumps(inch, separators=(",", ":")) + ";",
    "NP.UN8_SIZES = " + json.dumps(UN8) + ";",
    "// [nominal (mm), coarse pitch, [fine pitches]]  (ISO 261/262 selected sizes)",
    "NP.M_SIZES = " + json.dumps(metric, separators=(",", ":")) + ";",
    "// Wikipedia's preferred cutting tap drills [UNC, UNF], for the release check only",
    "NP.UN_PREFERRED_TAP = " + json.dumps(pref, separators=(",", ":")) + ";",
    "// Clearance holes, ASME B18.2.8 via AmesWeb. Inch: [size, close drill, close in, normal drill, normal in]",
    "NP.CLEAR_IN = " + json.dumps(clr_in, separators=(",", ":")) + ";",
    "// Metric: [nominal mm, close mm, normal mm]",
    "NP.CLEAR_MM = " + json.dumps(clr_mm, separators=(",", ":")) + ";",
]
sys.stdout.write("\n".join(out) + "\n")
print(f"drills {len(drills)}, inch sizes {len(inch)}, metric sizes {len(metric)}, preferred {len(pref)}", file=sys.stderr)
