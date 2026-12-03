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

/* ---- W-flange beams (inches). D = depth, W = flange width, Tf = flange thickness ---- */
NP.W_SHAPES = [
  { type: "W8x18",   D: "8.14",  W: "5.25",  Tf: "0.330" },
  { type: "W8x24",   D: "7.93",  W: "6.50",  Tf: "0.400" },
  { type: "W8x31",   D: "8.00",  W: "8.00",  Tf: "0.435" },
  { type: "W10x22",  D: "10.20", W: "5.75",  Tf: "0.360" },
  { type: "W10x33",  D: "9.73",  W: "7.96",  Tf: "0.435" },
  { type: "W10x45",  D: "10.10", W: "8.02",  Tf: "0.620" },
  { type: "W12x26",  D: "12.20", W: "6.49",  Tf: "0.380" },
  { type: "W12x35",  D: "12.50", W: "6.56",  Tf: "0.520" },
  { type: "W12x40",  D: "11.90", W: "8.01",  Tf: "0.515" },
  { type: "W12x45",  D: "12.06", W: "8.05",  Tf: "0.575" },
  { type: "W12x53",  D: "12.10", W: "9.99",  Tf: "0.575" },
  { type: "W12x65",  D: "12.10", W: "12.00", Tf: "0.605" },
  { type: "W12x72",  D: "12.25", W: "12.04", Tf: "0.670" },
  { type: "W14x34",  D: "14.00", W: "6.75",  Tf: "0.455" },
  { type: "W14x48",  D: "13.80", W: "8.03",  Tf: "0.595" },
  { type: "W14x61",  D: "13.90", W: "9.99",  Tf: "0.645" },
  { type: "W14x74",  D: "14.20", W: "10.10", Tf: "0.785" },
  { type: "W18x35",  D: "17.70", W: "6.00",  Tf: "0.425" },
  { type: "W18x50",  D: "18.00", W: "7.50",  Tf: "0.570" },
  { type: "W18x76",  D: "18.20", W: "11.00", Tf: "0.680" },
  { type: "W24x55",  D: "23.60", W: "7.01",  Tf: "0.505" },
  { type: "W24x76",  D: "23.90", W: "8.99",  Tf: "0.680" },
  { type: "W24x104", D: "24.10", W: "12.80", Tf: "0.750" },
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
