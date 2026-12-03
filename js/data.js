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
