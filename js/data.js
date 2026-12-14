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
  { v: "3.22.2", date: "15 DEC 2026", notes: "JSEA (test): one step card open at a time; the rest fold to one line (activity, hazard and control counts, risk before → after). Step quick picks are now actions (Unload tools & equipment, Release stored energy, Torque bolts …) instead of phases." },
  { v: "3.22.1", date: "15 DEC 2026", notes: "JSEA (test): risk shows the level only (HIGH, not HIGH Likely × Major); control types have short hints (Engineer: guard, barrier); scaffolding has its own hazard prompt and set-up step." },
  { v: "3.22.0", date: "14 DEC 2026", notes: "Forms: JSEA (test build, not an approved company form). Job, permits and job setup, 10 hazard prompt groups, steps from quick-pick activities with hazards, controls and the 5x5 risk matrix, sign-on for up to 10 people, then Share as PDF (Letter) or CSV. Saved on the phone; your own controls become quick picks." },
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
  "form-jsea":       "jsea jha jsa job safety environmental analysis hazard risk assessment permit lockout loto sign on signature crew controls take 5 pdf",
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

/* ---- Risk matrix (5 x 5). ONE source: the JSEA uses this, and scripts/check.mjs
   checks the Reference → Risk Matrix page matches it. p = probability (0 Rare … 4 Almost Certain),
   c = consequence (0 Insignificant … 4 Catastrophic). grid[p][c] = rating.               ---- */
NP.RISK = {
  prob: ["Rare", "Unlikely", "Possible", "Likely", "Almost Certain"],
  probDef: ["Requires unusual chain of events", "Not expected", "May occur", "Occasionally", "Expected"],
  cons: ["Insignificant", "Minor", "Moderate", "Major", "Catastrophic"],
  grid: [
    ["LOW", "LOW", "MED", "HIGH", "HIGH"],
    ["LOW", "LOW", "MED", "HIGH", "EXT"],
    ["LOW", "MED", "MED", "EXT", "EXT"],
    ["MED", "MED", "HIGH", "EXT", "EXT"],
    ["MED", "HIGH", "HIGH", "EXT", "EXT"],
  ],
  words: { LOW: "Low", MED: "Medium", HIGH: "High", EXT: "Extreme" },
  consPeople: ["First aid; exposure to minor health risk", "Medical treatment; exposure to major health risk", "Lost time; reversible health impact", "Single fatality; loss of quality of life; irreversible health impact", "Multiple fatalities; health impact: fatal"],
  consEnv: ["On-site; immediately contained", "Off-site; contained with on-site resources", "Off-site; nuisance or breach of license", "Off-site; impact on community or repeated breach", "Off-site; toxic to community/environment"],
};

/* ---- JSEA (TEST). Lists only; the form is in js/jsea.js. Edit wording here. ---- */
NP.JSEA = {
  TEMPLATE: "NavPoint JSEA template v0.1 (TEST)",
  TEST_BANNER: "TEST: not an approved company record",
  depts: ["FSE", "Tech", "Supervisor", "Manager", "HSE", "Vendor", "Contractor", "Site rep", "Other"],
  permits: [
    ["loto", "Isolation / LOTO"], ["ptw", "Contractor permit to work"], ["lift", "Lift plan"],
    ["crit", "Critical lift study"], ["height", "Work at heights"], ["hot", "Hot work"], ["cse", "Confined space"],
  ],
  statement: "I took part in or reviewed this JSEA, and I understand the hazards and the controls for this work.",
  tags: ["Eliminate", "Substitute", "Engineer", "Admin", "PPE"],   // hierarchy of controls, strongest first
  tagHelp: { Eliminate: "remove it", Substitute: "safer swap", Engineer: "guard, barrier", Admin: "procedure, permit", PPE: "gear worn" },
  // [group id, group name, [[item id, item text], ...]]  (order agreed Dec 2026)
  prompts: [
    ["energy", "Stored energy & isolation", [["e120", "Electrical supply, 120 V and up"], ["hyd", "Hydraulic or pneumatic pressure"], ["unbal", "Unbalanced rotating equipment (drums, kilns, barrels)"], ["spring", "Springs, tensioned belts or chains"], ["block", "Bin, hopper or chute blockage"], ["start", "Unexpected start-up or movement"]]],
    ["elec", "Electrical", [["live", "Live or nearby live parts, 480 V and up"], ["cap", "Capacitors, drives (VFDs) and other stored charge"], ["temp", "Temporary power, cords, generators"], ["ohl", "Overhead lines"], ["wet", "Wet conditions"]]],
    ["mach", "Moving machinery", [["pinch", "Pinch and crush points"], ["tangle", "Entanglement (rotating shafts, couplings)"], ["trap", "Entrapment between fixed and moving parts"], ["sharp", "Sharp edges, cutting"]]],
    ["lift", "Lifting & mobile equipment", [["crane", "Crane or hoist lift"], ["rig", "Rigging and lifting gear"], ["crit", "Critical or tandem lift"], ["susp", "Suspended loads, people under loads"], ["fork", "Forklifts, telehandlers, mobile plant nearby"], ["mine", "Mine & earthmoving equipment (dozers, haul trucks, loaders, graders)"], ["rail", "Rail traffic or railcar movement"]]],
    ["tools", "Hand & power tools", [["debris", "Flying debris (grinding, cutting, hammering)"], ["grind", "Grinders and cut-off wheels: kickback, wheel burst, wheel rpm rating"], ["torque", "Torque and impact tools: reaction force, pinched hands"], ["hydtq", "Hydraulic torque wrenches and pumps: high pressure, reaction arm"], ["mag", "Mag drills: spin-out, safety strap, magnet loss on power cut"], ["strike", "Striking tools, sledges, drifts"], ["vib", "Vibration"]]],
    ["height", "Heights & falling objects", [["six", "Work above 6 ft (1.8 m)"], ["scaf", "Scaffolding (tagged, inspected)"], ["ladder", "Ladders, aerial lifts (EWP)"], ["edge", "Open edges, holes, removed grating"], ["drop", "Dropped tools or parts"], ["above", "Work above or below others"]]],
    ["hot", "Hot work & fire", [["spark", "Welding, cutting, grinding sparks"], ["flam", "Flammable or combustible material nearby"], ["hotsurf", "Hot surfaces, hot material"], ["cyl", "Gas cylinders"], ["watch", "Fire watch needed"]]],
    ["conf", "Confined & restricted spaces", [["entry", "Confined space entry"], ["air", "Bad air: low oxygen, toxic or flammable gas"], ["engulf", "Engulfment by bulk material"], ["access", "Tight access or a hard way out"], ["rescue", "Rescue plan in place"]]],
    ["health", "Health & environment", [["noise", "Noise"], ["dust", "Dust, silica"], ["fume", "Fumes, gases"], ["chem", "Chemicals, oils, greases (check SDS)"], ["heat", "Heat or cold stress"], ["weather", "Weather: wind, lightning, ice"], ["light", "Poor lighting"], ["spill", "Spill to ground or water"], ["rad", "Radiation: nuclear level/density gauges, X-ray inspection"]]],
    ["people", "People & site", [["simops", "Other work nearby (simultaneous operations)"], ["fatigue", "Fatigue, long shifts"], ["travel", "Travel over 12 hours (before or after the shift)"], ["alone", "Working alone"], ["manual", "Manual handling, awkward posture"], ["unfam", "Unfamiliar site or equipment"], ["slip", "Access, slips and trips"], ["comms", "Poor communication (noise, radio dead spots)"], ["water", "Working over or near water"]]],
  ],
  // [phase, [activities in job order]]
  activities: [   // each one an action you can attach a hazard to: verb + object
    ["Set up", ["Travel to site", "Unload tools & equipment", "Carry tools to the work area", "Set up barricades & signs", "Erect or inspect scaffold", "Run power cords & hoses"]],
    ["Isolate", ["Apply locks & tags", "Release stored energy", "Block or pin moving parts", "Verify zero energy"]],
    ["Open up", ["Remove guards & covers", "Rig & lift", "Unbolt & loosen", "Pull parts (puller, jacks)", "Clean parts"]],
    ["Work", ["Inspect & measure", "Grind, cut or weld", "Drill & tap", "Machine on site (mill, bore, face)", "Fit & assemble", "Torque bolts", "Align & set clearances"]],
    ["Close", ["Refit guards & covers", "Remove locks & restore", "Test run", "Clean up spills & waste", "Pack & load out"]],
  ],
};
