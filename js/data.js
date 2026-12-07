/* =====================================================================
   NavPoint Mobile — DATA
   Edit tables and release notes here. No code knowledge needed:
   copy an existing line, change the values, keep the commas.
   ===================================================================== */

window.NP = window.NP || {};

/* ---- Release notes. NEWEST FIRST. The top entry is the app version. ----
   When you release: add a line at the top AND change VERSION in sw.js
   to the same number. (Run `node scripts/check.mjs` to confirm.)        */
NP.CHANGELOG = [
  { v: "3.21.0", date: "07 DEC 2026", notes: "Spindle Speed: new Feed rate section, per tooth (mills, annular cutters) or per revolution (line boring bars, flange facers). Finds feed rate or chip load; rpm carries down from the speed calculator." },
  { v: "3.20.0", date: "07 DEC 2026", notes: "Machining: Tap Drills is now Tap & Clearance Drills, with close and free clearance holes (ASME B18.2.8) for every size in the table." },
  { v: "3.19.0", date: "07 DEC 2026", notes: "New Machining section: Tap Drills (UNC, UNF, 8-UN, metric coarse and fine, with % thread and the next drill tighter and looser), Drill Sizes (fraction, number, letter, metric; find by measurement), and Bolt Thread ID. Spindle Speed moved here. Motors is now Rotary Motion." },
  { v: "3.18.0", date: "04 DEC 2026", notes: "Rack & Pinion Survey: backlash band in Setup (starts at 0.150–0.350″, editable or clear). New backlash ring picture for each mesh with the band shaded and readings outside it circled; the summary and CSV list readings outside the band." },
  { v: "3.17.0", date: "04 DEC 2026", notes: "Rack & Pinion Survey: Pictures (clearance ring and pinion footprint) with Share as image. New: Open a Shared Survey, to view a NavPoint survey CSV from anyone's phone and continue it if you want." },
  { v: "3.16.1", date: "04 DEC 2026", notes: "Rack & Pinion Survey summary: added pinion position range (how far it moves as the drum turns, and where it's farthest) and tilt consistency (which side has more root clearance, angle by angle)." },
  { v: "3.16.0", date: "04 DEC 2026", notes: "New Forms section: Rack & Pinion Survey. Readings by angle and mesh (backlash, root, rack overhang at Ingo and Outgo), NR for skips, editable angles, added stops, a summary, and Copy or Share as CSV. Readings stay on the phone." },
  { v: "3.15.0", date: "04 DEC 2026", notes: "Reference: W-Flange Beams is now Steel Shapes, with every W, S, HP, C and MC shape from the AISC Shapes Database v16.0, a find-by-measurement tool, and a mm/kg-per-m switch." },
  { v: "3.14.0", date: "03 DEC 2026", notes: "New Motors section: Motor Speed & Torque, Pulleys & Belts, Gears & Sprockets, Spindle Speed. Hydraulics: added Cylinder Force. Each has a small drawing." },
  { v: "3.13.1", date: "03 DEC 2026", notes: "Rail Defects: removed the Crane / Riding / Yard tags." },
  { v: "3.13.0", date: "03 DEC 2026", notes: "Rail: added Rail Defects (27 defects in 6 groups, each with a diagram). Search now jumps straight to the matching defect." },
  { v: "3.12.0", date: "03 DEC 2026", notes: "Fixed overlapping date boxes on iPhone. All number boxes now take arithmetic on iPhone. Trimmed Clips & Fasteners intro." },
  { v: "3.11.0", date: "03 DEC 2026", notes: "Crane hand signals redrawn: detailed leather-gloved hands, NavPoint blue pants, yellow hard hat." },
  { v: "3.10.0", date: "03 DEC 2026", notes: "Added search on the home page (works offline)." },
  { v: "3.9.0", date: "03 DEC 2026", notes: "Rail: added Clips & Fasteners ID page (13 types, end and top views, standard names)." },
  { v: "3.8.0", date: "03 DEC 2026", notes: "Crane Hand Signals: added Overhead tab (ASME B30.2) with bridge, trolley, multiple trolleys and magnet signals." },
  { v: "3.7.0", date: "03 DEC 2026", notes: "Added Crane Hand Signals (mobile cranes, ASME B30.5): 20 drawn signals, operator's view." },
  { v: "3.6.0", date: "03 DEC 2026", notes: "Added Rigging Basics (stop triggers, before the lift, hitches, angles, hardware, hoists, during/after) and Critical Lift Check with copyable summary. Removed the Portland Bolt link (use Bolt Torque instead)." },
  { v: "3.5.0", date: "03 DEC 2026", notes: "Added Wire Rope reference (anatomy, reading a rope description, lay, construction classes, cores, measuring, sizes)." },
  { v: "3.4.0", date: "03 DEC 2026", notes: "Added Back button (goes up one menu level) next to Home." },
  { v: "3.3.0", date: "03 DEC 2026", notes: "Added Bolt Torque calculator (structural, SAE, B7, metric; finish, lubrication, condition) and Turn-of-Nut reference with rotation calculator." },
  { v: "3.2.0", date: "03 DEC 2026", notes: "Added Rail section with Rail Profile Condition Index (RPCI) scoring." },
  { v: "3.1.0", date: "03 DEC 2026", notes: "Added Load Angles / Sling Tension calculator (Rigging)." },
  { v: "3.0.0", date: "03 DEC 2026", notes: "Installable app (PWA): works offline, updates itself when there's signal. Split into separate files. Fixed Weight Estimate units (L is feet / meters). Date ↔ Weeks now shows both last-day and same-day-later. Fixed PSI–HP rounding, broken Rigging links, and page markup. Phone number removed from About. Includes everything from 2.6, plus the 750–1,000 kV row and the 50 ft rule for lines over 350 kV." },
  { v: "2.6",   date: "14 SEP 2026", notes: "Added power line clearance table." },
  { v: "2.5",   date: "28 APR 2026", notes: "Fixed bad page loads. Kept outside links, moved to Reference." },
  { v: "2.3–4", date: "14 APR 2026", notes: "Fixed bad page loads. Kept outside links, moved to Reference." },
  { v: "2.2",   date: "11 FEB 2026", notes: "Added outside links (Stearns, Portland Bolt)." },
  { v: "2.1",   date: "10 FEB 2026", notes: "More entries in W-flange table." },
  { v: "2.0",   date: "09 FEB 2026", notes: "Added hydraulic pressure calculator." },
  { v: "1.9",   date: "06 FEB 2026", notes: "Added NFPA hazard diamond guide and calendar tools." },
  { v: "1.8",   date: "05 FEB 2026", notes: "Hydraulics sub-pages, icons throughout, thread ID guide." },
  { v: "1.7",   date: "03 FEB 2026", notes: "Added Rigging main page and sub-menus." },
  { v: "1.6",   date: "02 FEB 2026", notes: "Added Aerial Ops template (slings and hardware)." },
  { v: "1.5",   date: "02 FEB 2026", notes: "Added 811 reference tables. Moved SVGs into a shared library." },
  { v: "1.4",   date: "02 FEB 2026", notes: "Added concrete weight calculator and hydraulics page." },
  { v: "1.3",   date: "26 JAN 2026", notes: "Added length converter." },
  { v: "1.2",   date: "26 JAN 2026", notes: "Input mode changes." },
  { v: "1.1",   date: "26 JAN 2026", notes: "Added version table." },
  { v: "1.0",   date: "26 JAN 2026", notes: "Initial release." },
];

/* ---- PSI–HP rule-of-thumb rows. HP is calculated, so it can't be mistyped. ---- */
NP.HP_RULE_ROWS = [
  { psi: 2000, gpm: 10 },
  { psi: 3000, gpm: 10 },
  { psi: 3000, gpm: 20 },
  { psi: 5000, gpm: 10 },
  { psi: 5000, gpm: 20 },
  { psi: 5000, gpm: 30 },
];

/* ---- Material densities for Weight Estimate (kg/m³, typical) ---- */
NP.DENSITY_KG_M3 = {
  steel: 7850, // mild steel
  al:    2700, // aluminum
  mn:    7470, // manganese (varies by grade)
  cu:    8960, // copper
};

/* ---- Concrete mixes (lb/ft³, approx.) ---- */
NP.CONCRETE_MIX = {
  normal: { label: "Normal-weight", pcf: 145 },
  light:  { label: "Lightweight",   pcf: 110 },
  heavy:  { label: "Heavyweight",   pcf: 155 },
  grout:  { label: "Cement grout",  pcf: 140 },
};

/* =====================================================================
   BOLTING — used by Bolt Torque and Turn-of-Nut
   ===================================================================== */
NP.BOLT = {
  /* Inch sizes: d = nominal diameter (in), threads per inch by series */
  inchSizes: [
    { label: '1/4"',    d: 0.25,   unc: 20, unf: 28 },
    { label: '5/16"',   d: 0.3125, unc: 18, unf: 24 },
    { label: '3/8"',    d: 0.375,  unc: 16, unf: 24 },
    { label: '7/16"',   d: 0.4375, unc: 14, unf: 20 },
    { label: '1/2"',    d: 0.5,    unc: 13, unf: 20 },
    { label: '9/16"',   d: 0.5625, unc: 12, unf: 18 },
    { label: '5/8"',    d: 0.625,  unc: 11, unf: 18 },
    { label: '3/4"',    d: 0.75,   unc: 10, unf: 16 },
    { label: '7/8"',    d: 0.875,  unc: 9,  unf: 14 },
    { label: '1"',      d: 1.0,    unc: 8,  unf: 12, un8: 8 },
    { label: '1-1/8"',  d: 1.125,  unc: 7,  unf: 12, un8: 8 },
    { label: '1-1/4"',  d: 1.25,   unc: 7,  unf: 12, un8: 8 },
    { label: '1-3/8"',  d: 1.375,  unc: 6,  unf: 12, un8: 8 },
    { label: '1-1/2"',  d: 1.5,    unc: 6,  unf: 12, un8: 8 },
  ],

  /* Metric sizes: d = nominal diameter (mm), pitch (mm) */
  metricSizes: [
    { label: "M6",  d: 6,  coarse: 1.0,  fine: 0.75 },
    { label: "M8",  d: 8,  coarse: 1.25, fine: 1.0 },
    { label: "M10", d: 10, coarse: 1.5,  fine: 1.25 },
    { label: "M12", d: 12, coarse: 1.75, fine: 1.25 },
    { label: "M14", d: 14, coarse: 2.0,  fine: 1.5 },
    { label: "M16", d: 16, coarse: 2.0,  fine: 1.5 },
    { label: "M20", d: 20, coarse: 2.5,  fine: 1.5 },
    { label: "M22", d: 22, coarse: 2.5,  fine: 1.5 },
    { label: "M24", d: 24, coarse: 3.0,  fine: 2.0 },
    { label: "M27", d: 27, coarse: 3.0,  fine: 2.0 },
    { label: "M30", d: 30, coarse: 3.5,  fine: 2.0 },
    { label: "M36", d: 36, coarse: 4.0,  fine: 3.0 },
  ],

  /* Grades. stress = the strength the target % is applied to.
     Each entry: up to maxD (in or mm), stress (ksi or MPa).
     structural = sizes and pretension come from rcscPretension below.   */
  grades: {
    a325: { label: "ASTM F3125 A325", group: "Structural", sys: "inch", basis: "proof",
            structural: true, stress: [{ maxD: 1.5, v: 85 }] },
    a490: { label: "ASTM F3125 A490", group: "Structural", sys: "inch", basis: "proof",
            structural: true, stress: [{ maxD: 1.5, v: 120 }] },
    sae5: { label: "SAE J429 Grade 5", group: "SAE", sys: "inch", basis: "proof",
            stress: [{ maxD: 1.0, v: 85 }, { maxD: 1.5, v: 74 }] },
    sae8: { label: "SAE J429 Grade 8", group: "SAE", sys: "inch", basis: "proof",
            stress: [{ maxD: 1.5, v: 120 }] },
    b7:   { label: "ASTM A193 B7 (stud)", group: "Studs", sys: "inch", basis: "yield",
            stress: [{ maxD: 1.5, v: 105 }] },
    m88:  { label: "ISO 898-1 Class 8.8", group: "Metric", sys: "metric", basis: "proof",
            stress: [{ maxD: 16, v: 580 }, { maxD: 99, v: 600 }] },
    m109: { label: "ISO 898-1 Class 10.9", group: "Metric", sys: "metric", basis: "proof",
            stress: [{ maxD: 99, v: 830 }] },
  },
  /* RCSC minimum bolt pretension, kips (published table). Also sets which
     sizes are offered for structural grades.   diameter: [A325, A490]     */
  rcscPretension: {
    0.5: [12, 15], 0.625: [19, 24], 0.75: [28, 35], 0.875: [39, 49], 1.0: [51, 64],
    1.125: [64, 80], 1.25: [81, 102], 1.375: [97, 121], 1.5: [118, 148],
  },
  defaultGrade: "a325",
  defaultTargetPct: 75,

  /* Nut factor K by finish and lubrication. TYPICAL values only:
     real K varies ±25% or more. Your spec or supplier data governs.        */
  finishes: {
    plain: "Plain / black oxide",
    zinc:  "Zinc plated",
    hdg:   "Hot-dip galvanized",
  },
  lubes: {
    dry:       "Dry / cleaned",
    asrec:     "As received (light oil / wax)",
    antiseize: "Anti-seize (nickel/copper)",
    moly:      "Moly paste / grease",
  },
  K: {
    plain: { dry: 0.20, asrec: 0.18, antiseize: 0.15, moly: 0.12 },
    zinc:  { dry: 0.20, asrec: 0.17, antiseize: 0.15, moly: 0.12 },
    hdg:   { dry: 0.25, asrec: 0.17, antiseize: 0.15, moly: 0.12 },
  },
  defaultFinish: "plain",
  defaultLube: "asrec",
};

/* Turn-of-nut rotation from snug-tight (RCSC), by bolt length ÷ diameter.
   Columns: both faces square | one face sloped ≤1:20 | both faces sloped ≤1:20 */
NP.TURN_OF_NUT = {
  rows: [
    { maxLd: 4,  label: "L ≤ 4d",       turns: ["1/3", "1/2", "2/3"] },
    { maxLd: 8,  label: "4d < L ≤ 8d",  turns: ["1/2", "2/3", "5/6"] },
    { maxLd: 12, label: "8d < L ≤ 12d", turns: ["2/3", "5/6", "1"] },
  ],
  faces: [
    "Both faces square to bolt axis",
    "One face square, one sloped ≤ 1:20 (no beveled washer)",
    "Both faces sloped ≤ 1:20 (no beveled washers)",
  ],
};

/* Wire rope, 6x19 / 6x37 class, IWRC, EIPS. Typical catalog values.
   d (in), weight (lb/ft), MBF = minimum breaking force (US tons)        */
NP.WIRE_ROPE = [
  { d: '1/4"',   lbft: 0.12, mbf: 3.40 },
  { d: '5/16"',  lbft: 0.18, mbf: 5.27 },
  { d: '3/8"',   lbft: 0.26, mbf: 7.55 },
  { d: '7/16"',  lbft: 0.35, mbf: 10.2 },
  { d: '1/2"',   lbft: 0.46, mbf: 13.3 },
  { d: '9/16"',  lbft: 0.59, mbf: 16.8 },
  { d: '5/8"',   lbft: 0.72, mbf: 20.6 },
  { d: '3/4"',   lbft: 1.04, mbf: 29.4 },
  { d: '7/8"',   lbft: 1.42, mbf: 39.8 },
  { d: '1"',     lbft: 1.85, mbf: 51.7 },
  { d: '1-1/8"', lbft: 2.34, mbf: 65.0 },
  { d: '1-1/4"', lbft: 2.89, mbf: 79.9 },
  { d: '1-3/8"', lbft: 3.50, mbf: 96.0 },
  { d: '1-1/2"', lbft: 4.16, mbf: 114 },
];

/* =====================================================================
   CRITICAL LIFT — company criteria. Edit freely.
   ===================================================================== */
NP.CRITICAL_LIFT = {
  pctLimit: 75,          // % of crane's rated capacity (at radius & configuration)
  tonsLimit: 50,         // total weight, US tons
  checks: [              // tick-box criteria (the two numeric ones are automatic)
    { id: "multi",    text: "More than one crane" },
    { id: "equip",    text: "Over or near critical operating equipment" },
    { id: "guided",   text: "Load guided by hand" },
    { id: "points",   text: "Lifting points unknown" },
    { id: "people",   text: "Lifting personnel" },
    { id: "power",    text: "Over or near power lines", link: "ref-powerlines", linkText: "Check clearance →" },
  ],
  sendTo: ["Engineer of record", "Senior FSE on site", "Manager", "On-site HSE"],
};

/* ---------- Search: extra words people might type for a page ----------
   The search already reads every word on every page. Add words here only
   for things that AREN'T written on the page (nicknames, other spellings). */
NP.SEARCH_WORDS = {
  "calc-torque":     "torque tighten tightening ft-lb ftlb nm wrench bolt grade 8 a325 a490 b7 stud nut factor",
  "calc-turnofnut":  "turn of nut structural snug tight pretension rcsc",
  "calc-weight":     "weight steel plate bar block lbs kg how heavy",
  "calc-concrete":   "concrete cement yard yd3 m3 slab footing weight",
  "calc-24h":        "military time 24 hour clock am pm",
  "calc-dates":      "date weeks days calendar week number schedule",
  "conv-hp-kw":      "horsepower kilowatt motor power convert",
  "conv-length":     "inch inches mm millimeter feet foot meter metric convert fraction",
  "forms":           "form survey record readings csv",
  "form-rack-open":  "open import shared survey csv view picture airdrop",
  "form-rack":       "rack pinion girth gear ring gear backlash root clearance overhang offset mesh ingo outgo dumper kiln breaker barrel survey csv",
  "hyd-cyl":         "cylinder ram bore rod push pull extend retract force tons piston",
  "motors":          "rotary motion motor electric drive power transmission",
  "machining":       "machining machine shop drill tap",
  "mach-tap":        "clearance hole close free fit asme b18.2.8 bolt hole tap drill chart tapping thread unc unf un 8un 8-un metric fine coarse percent thread",
  "mach-drills":     "drill size chart number letter fractional metric decimal equivalent gauge index jobber",
  "mach-threadid":   "thread id identify bolt screw stud pitch gauge tpi threads per inch metric inch unknown measure",
  "mot-speed":       "motor rpm poles hz hertz synchronous slip torque horsepower hp kw nameplate lb-ft",
  "mot-pulley":      "pulley sheave belt v-belt ratio rpm speed fpm belt length center distance wrap",
  "mot-gears":       "gear sprocket chain teeth reducer gearbox ratio rpm torque stage",
  "mot-spindle":     "spindle rpm sfm surface speed drill tap mill lathe cutting speed grinding wheel saw blade feed rate feeds and speeds chip load ipm per tooth per rev inserts annular cutter mag drill line boring boring bar flange facing portable milling",
  "hyd-pressure":    "psi bar kpa mpa pressure convert",
  "hyd-ruleofthumb": "pump horsepower gpm flow psi",
  "hyd-threads":     "thread npt bspp bspt jic orfs sae fitting hose",
  "hyd-oil":         "oil viscosity iso vg aw hydraulic fluid",
  "rig-signals":     "hand signal signals crane operator signal person signalman b30.5 b30.2 overhead bridge trolley",
  "rig-angles":      "sling angle tension bridle leg load angle factor",
  "rig-critical":    "critical lift plan percent capacity 75% 50 tons",
  "rig-basics":      "rigging basics hitch choker basket shackle hook eyebolt sling",
  "rig-wirerope":    "wire rope cable lay iwrc fiber core diameter breaking strength mbf",
  "rig-inspection":  "inspection sling shackle hook chain discard remove from service",
  "ref-powerlines":  "power line powerline voltage clearance distance electrical kv overhead lines",
  "ref-utilities":   "utility locate apwa marking paint color dig 811",
  "ref-diamond":     "nfpa 704 hazard diamond chemical health flammability",
  "ref-risk":        "risk matrix likelihood severity consequence",
  "ref-wshapes":     "beam wide flange w shape i-beam steel section channel s-shape american standard hp pile mc structural aisc flange web depth identify",
  "ref-msha":        "msha reportable incident dirty dozen mine",
  "rail-clips":      "rail clip clips fastener spike e-clip clamp hook bolt pad joint bar anchor",
  "rail-rpci":       "rail profile condition rpci wear head",
  "rail-defects":    "rail defect defects failure crack wear damage head joint weld break broken fatigue rcf",
};
