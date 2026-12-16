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
  { v: "3.28.0", date: "16 DEC 2026", notes: "JSEA (test): crew sign-on after submission. Mark as submitted now locks everything except crew sign-on, so the crew can sign at the pre-start without an amendment and without asking the reviewer again. Signature drawings stay on the phone until Close out (Share page, after the job), which removes them, drops anyone who didn't sign on, and locks the JSEA for good. Closed JSEAs show as Closed on the list. Rack & pinion survey: on a full 0–360° survey, the ring pictures printed 0° and 360° on top of each other; now one label reads 0/360°." },
  { v: "3.27.4", date: "16 DEC 2026", notes: "JSEA PDF fix: in the Amendments section, a change too long for one line (such as a list of added hazard prompts) was printed on top of itself and couldn't be read. It now wraps onto separate lines, on your PDF and on the reviewer's copy." },
  { v: "3.27.3", date: "16 DEC 2026", notes: "JSEA (test): the Share page now says when the JSEA hasn't been reviewed (no reviewer signature, comments only, or the reviewer hasn't signed the current amendment). It's a reminder only: you can still share, for example to send it for review. Mark as submitted repeats it in the confirmation." },
  { v: "3.27.2", date: "16 DEC 2026", notes: "JSEA (test): a different reviewer or preparer for an amendment. The signing history now records who as well as when, on the Sign page and the PDF (\"Before: original Dana Ruiz …\"). On the Sign page, A different reviewer (or preparer) lets someone else sign the amendment; the earlier person stays in the history, and Undo puts them back. A reply link from someone other than the reviewer who signed before makes them the reviewer and keeps the earlier one in the history. Comments from someone else are shown with their name and don't change who signed." },
  { v: "3.27.1", date: "16 DEC 2026", notes: "JSEA (test): Paste reviewer's reply, on the JSEA list. On an iPhone a tapped link opens in the email app's own browser, which can't see the JSEAs in NavPoint on your home screen. So copy the reviewer's reply link (touch and hold, Copy link), open NavPoint, and tap Paste reviewer's reply. It finds the right JSEA by itself and works with links Outlook has rewritten. A reply link opened in the wrong place now explains this and offers Copy reply." },
  { v: "3.27.0", date: "16 DEC 2026", notes: "JSEA (test): remote review. On the Sign page, Send for review shares a link by email or text. The reviewer opens it in any browser (nothing to install), reads the JSEA, signs (date and time added for them), adds comments if they like, sends a link back, and can save a PDF copy for their records. Tap that link to add their signature; the app checks they reviewed the JSEA as you have it now and lists anything changed since. The JSEA travels inside the link and is never stored online. Signatures are now saved as pen strokes: sharper on the PDF and small enough for a link. A link opened in an older NavPoint updates it first." },
  { v: "3.26.3", date: "16 DEC 2026", notes: "Link test (Forms → JSEA → Link test): shares three test links of 4, 12 and 24 KB, and says whether each arrives intact. It checks whether long links survive your email before remote review is built. The links hold made-up characters only." },
  { v: "3.26.2", date: "16 DEC 2026", notes: "JSEA (test) PDF: after more than one amendment, a person's earlier signings ran past the edge of their sign-on box. Each earlier signing now has its own line and the box grows to fit." },
  { v: "3.26.1", date: "16 DEC 2026", notes: "JSEA (test): three more permits (Excavation / ground disturbance, Energized electrical work, Line break / line opening); a Site access & training checklist on the Permits page (site-specific orientation, MSHA Part 46 or 48, TWIC card, site badge, escort, plus two of your own); a hazard prompt for nuclear density and level gauges. The PDF section is now Permits & site access." },
  { v: "3.26.0", date: "16 DEC 2026", notes: "JSEA (test): the Job page adds Customer, Equipment, Work starts / ends and Date prepared (needed for the PDF), plus optional Equipment ID / serial, Job / work order no. and Customer contact on site. The PDF, CSV, list and file name use them. Older JSEAs open with the new fields blank; a submitted JSEA can always be shared as it was." },
  { v: "3.25.0", date: "16 DEC 2026", notes: "JSEA (test): amend a submitted JSEA at the last-minute check. Say what changed and why; the app keeps the submitted version, lists every change (Review and the PDF), marks changed steps A1, and asks the people who signed to sign the amendment or be marked as left the job. The PDF shows Amendment 1 in the header, an Amendments section, and which version each person signed. Changes now save as soon as you change pages or leave the app." },
  { v: "3.24.0", date: "15 DEC 2026", notes: "JSEA (test): new order Job · Permits · Prompts · Steps · Review · Sign · Share. Review shows each ticked hazard prompt as on a step, or lets you add it to a step or mark No step needed. Share holds Share PDF/CSV and Mark as submitted, and notes when the JSEA changed after people signed. Initial and residual risk sit in a gray band on each step. \"From your list\" control suggestions are gone (My saved steps keeps your steps). Drive on site adds rough or unmarked roads. \"Working over 12 hours (travel included)\" replaces the travel prompt." },
  { v: "3.23.1", date: "15 DEC 2026", notes: "JSEA (test): a step card now lists that step's own hazards and controls, ready to tap (hazard prompts no longer show on every card). Review lists your hazard prompts to check off against the steps. My saved steps & controls: Remove all my controls." },
  { v: "3.23.0", date: "15 DEC 2026", notes: "JSEA (test): 28 reviewed starter steps (Set up, Isolate, Lift & access, Mechanical, Hot work & electrical, Test & close). Each one offers suggested hazards and controls to tap; nothing is pre-ticked and ratings start blank. Save as my step keeps your own version (hazards and controls) under Yours. New: My saved steps & controls, to retype, retag or remove them." },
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
    ["exc", "Excavation / ground disturbance"], ["live", "Energized electrical work"], ["line", "Line break / line opening"],
  ],
  // what it takes to get through the gate (checked before you travel)
  access: [
    ["orient", "Site-specific orientation / training"], ["msha", "MSHA training (Part 46 or 48)"], ["twic", "TWIC card"],
    ["badge", "Site badge / gate pass"], ["escort", "Escort required"],
  ],
  statement: "I took part in or reviewed this JSEA, and I understand the hazards and the controls for this work.",
  tags: ["Eliminate", "Substitute", "Engineer", "Admin", "PPE"],   // hierarchy of controls, strongest first
  tagHelp: { Eliminate: "remove it", Substitute: "safer swap", Engineer: "guard, barrier", Admin: "procedure, permit", PPE: "gear worn" },
  // [group id, group name, [[item id, item text], ...]]  (order agreed Dec 2026)
  prompts: [
    ["energy", "Stored energy & isolation", [["e120", "Electrical supply, 120 V and up"], ["hyd", "Hydraulic or pneumatic pressure"], ["unbal", "Unbalanced rotating equipment (drums, kilns, barrels)"], ["spring", "Springs, tensioned belts or chains"], ["block", "Bin, hopper or chute blockage"], ["start", "Unexpected start-up or movement"], ["rad", "Radiation source (nuclear density or level gauge)"]]],
    ["elec", "Electrical", [["live", "Live or nearby live parts, 480 V and up"], ["cap", "Capacitors, drives (VFDs) and other stored charge"], ["temp", "Temporary power, cords, generators"], ["ohl", "Overhead lines"], ["wet", "Wet conditions"]]],
    ["mach", "Moving machinery", [["pinch", "Pinch and crush points"], ["tangle", "Entanglement (rotating shafts, couplings)"], ["trap", "Entrapment between fixed and moving parts"], ["sharp", "Sharp edges, cutting"]]],
    ["lift", "Lifting & mobile equipment", [["crane", "Crane or hoist lift"], ["rig", "Rigging and lifting gear"], ["crit", "Critical or tandem lift"], ["susp", "Suspended loads, people under loads"], ["fork", "Forklifts, telehandlers, mobile plant nearby"], ["mine", "Mine & earthmoving equipment (dozers, haul trucks, loaders, graders)"], ["rail", "Rail traffic or railcar movement"]]],
    ["tools", "Hand & power tools", [["debris", "Flying debris (grinding, cutting, hammering)"], ["grind", "Grinders and cut-off wheels: kickback, wheel burst, wheel rpm rating"], ["torque", "Torque and impact tools: reaction force, pinched hands"], ["hydtq", "Hydraulic torque wrenches and pumps: high pressure, reaction arm"], ["mag", "Mag drills: spin-out, safety strap, magnet loss on power cut"], ["strike", "Striking tools, sledges, drifts"], ["vib", "Vibration"]]],
    ["height", "Heights & falling objects", [["six", "Work above 6 ft (1.8 m)"], ["scaf", "Scaffolding (tagged, inspected)"], ["ladder", "Ladders, aerial lifts (EWP)"], ["edge", "Open edges, holes, removed grating"], ["drop", "Dropped tools or parts"], ["above", "Work above or below others"]]],
    ["hot", "Hot work & fire", [["spark", "Welding, cutting, grinding sparks"], ["flam", "Flammable or combustible material nearby"], ["hotsurf", "Hot surfaces, hot material"], ["cyl", "Gas cylinders"], ["watch", "Fire watch needed"]]],
    ["conf", "Confined & restricted spaces", [["entry", "Confined space entry"], ["air", "Bad air: low oxygen, toxic or flammable gas"], ["engulf", "Engulfment by bulk material"], ["access", "Tight access or a hard way out"], ["rescue", "Rescue plan in place"]]],
    ["health", "Health & environment", [["noise", "Noise"], ["dust", "Dust, silica"], ["fume", "Fumes, gases"], ["chem", "Chemicals, oils, greases (check SDS)"], ["heat", "Heat or cold stress"], ["weather", "Weather: wind, lightning, ice"], ["light", "Poor lighting"], ["spill", "Spill to ground or water"], ["rad", "Radiation: nuclear level/density gauges, X-ray inspection"]]],
    ["people", "People & site", [["simops", "Other work nearby (simultaneous operations)"], ["fatigue", "Fatigue, long shifts"], ["travel", "Working over 12 hours (travel included)"], ["alone", "Working alone"], ["manual", "Manual handling, awkward posture"], ["unfam", "Unfamiliar site or equipment"], ["slip", "Access, slips and trips"], ["comms", "Poor communication (noise, radio dead spots)"], ["water", "Working over or near water"]]],
  ],
  // Starter steps (reviewed Dec 2026). Each: n = name on the chip and the step, eg = example detail,
  // hz = suggested hazards, ctl = suggested controls [text, type]. Nothing is pre-ticked; ratings start blank.
  stepLib: [
    ["Set up", [
      { n: "Drive on site", eg: "haul road to shovel 4", hz: ["Heavy mobile equipment and haul trucks", "Blind spots", "Rail traffic", "Unfamiliar traffic rules", "Dust, poor visibility", "Rough, uneven or unmarked roads and tracks"],
        ctl: [["Park outside the haul road; walk or ride in with an escort", "Eliminate"], ["Escort vehicle, or radio contact on the site channel", "Admin"], ["Site induction and traffic rules (right of way, positive communication)", "Admin"], ["Mine flag, beacon and lights on the vehicle", "Engineer"], ["Stop, look and listen at every rail crossing", "Admin"], ["Follow marked routes; drive to conditions; ask for an escort where routes aren't marked", "Admin"]] },
      { n: "Unload and move tools", eg: "300 kg line boring kit from the truck", hz: ["Manual handling, back strain", "Crushed hands or feet", "Load falling from the truck or cart", "Slips and trips while carrying", "Tailgate or ramp failure"],
        ctl: [["Forklift, crane or tailgate lift instead of lifting by hand", "Substitute"], ["Carts, dollies and lifting points on heavy cases", "Engineer"], ["Two-person lift for awkward or heavy items", "Admin"], ["Clear the route before carrying", "Admin"], ["Gloves and safety boots", "PPE"]] },
      { n: "Mount and walk on equipment", eg: "shovel deck and boom walkway", hz: ["Falls from steps, ladders and decks", "Slippery surfaces (oil, mud, ice)", "Open edges and missing handrails", "Equipment moving while on it", "Carrying tools while climbing"],
        ctl: [["Equipment locked out and the operator told before mounting", "Engineer"], ["Three points of contact; nothing in your hands while climbing", "Admin"], ["Lift tools up with a rope or bag", "Engineer"], ["Clean the steps and walkway; check handrails before you trust them", "Admin"], ["Harness and anchor where edges are unprotected", "PPE"]] },
      { n: "Erect, inspect or use scaffold", eg: "3-lift tower at the pinion", hz: ["Falls from the scaffold", "Scaffold collapse or tipping", "Dropped tools and fittings", "Untagged or altered scaffold", "Overloading", "Base not level or poorly supported (sole boards, soft ground)", "Missing planks, handrails or toe boards", "Wind", "Access ladder or gate left open"],
        ctl: [["Use an aerial work platform instead, where it fits", "Substitute"], ["Built and tagged by a competent scaffolder; check the tag before climbing", "Admin"], ["Handrails, toe boards and a closed access gate", "Engineer"], ["Barricade below; tool lanyards", "Engineer"], ["Harness where the scaffold tag requires it", "PPE"]] },
      { n: "Run temporary power and hoses", eg: "50 m of 480 V cord to the welder", hz: ["Electric shock from damaged cords", "Trips over cords and hoses", "Hose whip from a failed coupling", "Cords crushed by equipment", "Wet conditions"],
        ctl: [["Cords and hoses inspected and tagged before use", "Admin"], ["GFCI (RCD) protection on temporary power", "Engineer"], ["Whip checks and pins on air and hydraulic hose couplings", "Engineer"], ["Route overhead or along walls; covers at crossings", "Engineer"], ["Keep connections out of water", "Admin"]] },
    ]],
    ["Isolate", [
      { n: "Isolate and lock out", eg: "swing motors, MCC room 2", hz: ["Wrong isolation point", "A missed energy source (second feed, backup supply, gravity)", "Someone removing a lock", "Arc flash at the disconnect"],
        ctl: [["Isolation list or drawing checked against the equipment before locking", "Admin"], ["Personal lock and tag on every isolation point, or on the group lock box", "Engineer"], ["Isolation done by a qualified person", "Admin"], ["Stand to the side when operating the disconnect", "Admin"], ["Arc-rated PPE at the disconnect, per site rules", "PPE"]] },
      { n: "Release energy, block, verify zero", eg: "bleed the swing brake, pin the barrel at 0°", hz: ["Hydraulic or pneumatic pressure", "Springs, tensioned belts or chains", "Raised parts or out-of-balance drums, barrels and kilns (gravity)", "Charged capacitors", "Isolation not effective, or a failed tester", "Equipment started by another person or by automatic control"],
        ctl: [["Lower raised parts; rotate to the balanced or rest position", "Eliminate"], ["Bleed pressure to zero through the proper valve; check the gauge", "Engineer"], ["Pins, blocks or chocks rated for the load; brakes set", "Engineer"], ["Try to start at every start point; return switches to off", "Admin"], ["Test for absence of voltage with a proven tester", "Admin"], ["Face shield and gloves when opening a bleed point", "PPE"]] },
    ]],
    ["Lift & access", [
      { n: "Crane or hoist lift", eg: "2 t pinion with the 50 t crawler", hz: ["Dropped load", "People under or near the load", "Rigging failure or wrong sling angle", "Load swing or spin", "Crane tipping or contact with power lines", "Unknown load weight or center of gravity"],
        ctl: [["Lift plan; critical lift study where site rules require it", "Admin"], ["Rigging inspected and tagged; rated for the load and sling angle", "Admin"], ["Barricade the lift zone; no one under the load", "Engineer"], ["Tag lines to control swing", "Engineer"], ["One signaler, agreed signals or radio channel", "Admin"], ["Gloves, hard hat", "PPE"]] },
      { n: "Chain block or jack lift", eg: "lower the motor with two 3 t chain blocks", hz: ["Anchor point failure", "Load slipping off a jack", "Shock loading", "Crushed hands", "Uncontrolled lowering"],
        ctl: [["Rated lifting point or beam clamp; check what you hang from", "Admin"], ["Jacks on solid, level packing; crib as you go", "Engineer"], ["Chain blocks and jacks inspected and in tag", "Admin"], ["Keep hands and feet out from under the load", "Admin"], ["Gloves, safety boots", "PPE"]] },
      { n: "Aerial work platform", eg: "60 ft boom to the head pulley", hz: ["Tip-over on soft or sloped ground", "Crushing between the basket and structure", "Ejection from the basket", "Contact with power lines", "Dropped tools"],
        ctl: [["Operator trained and authorized", "Admin"], ["Pre-use inspection; check ground conditions and slope", "Admin"], ["Spotter, and a person on the ground who can lower it in an emergency", "Admin"], ["Barricade below; tool lanyards", "Engineer"], ["Harness and short lanyard clipped to the basket anchor", "PPE"]] },
      { n: "Work from a ladder", eg: "8 ft step ladder at the coupling guard", hz: ["Falls", "Ladder slipping or tipping", "Over-reaching", "Carrying tools while climbing", "Damaged ladder"],
        ctl: [["Platform ladder, scaffold or aerial platform for longer work", "Substitute"], ["Ladder inspected; set at the right angle and tied off or footed", "Engineer"], ["Three points of contact; stay within the rails", "Admin"], ["Lift tools up in a bag or with a rope", "Engineer"], ["Harness above the height site rules set", "PPE"]] },
      { n: "Work near open edges or water", eg: "grating removed at the gearbox deck", hz: ["Falls through openings or from edges", "Removed grating or handrail", "Dropped tools onto people below", "Anchor point not rated", "Falling into water, drowning", "Cold water"],
        ctl: [["Do the work from ground level or the shore where possible", "Eliminate"], ["Temporary handrail or cover over openings", "Engineer"], ["Barricade below; tool lanyards", "Engineer"], ["Rescue plan for a person in a harness or in the water; throw ring or rescue boat on hand", "Admin"], ["Harness and lanyard on a rated anchor", "PPE"], ["Life jacket (PFD) over or near water", "PPE"]] },
      { n: "Operate heavy mobile equipment", eg: "loader to move the gearbox", hz: ["Striking people or structures", "Blind spots", "Rollover on slopes or soft ground", "Load falling from forks or bucket", "Other traffic"],
        ctl: [["Operator trained and authorized for that machine", "Admin"], ["Pre-start inspection", "Admin"], ["Spotter for tight areas and reversing", "Admin"], ["Exclusion zone around the machine; radio contact", "Admin"], ["Seat belt; secure the load", "Engineer"]] },
    ]],
    ["Mechanical", [
      { n: "Remove guards; unbolt and loosen", eg: "girth gear guard, then the bearing caps", hz: ["Heavy or awkward guard sections", "Exposed moving parts if not isolated", "Tool slipping, hand and knuckle injury", "Bolt or nut letting go suddenly", "Reaction force from impact or torque tools", "Part dropping once the last bolt is out"],
        ctl: [["Equipment isolated and verified first", "Engineer"], ["Support or sling the guard or part before the last fasteners come out", "Engineer"], ["Lifting aid or two people for heavy sections", "Engineer"], ["Penetrant or a nut splitter before heat", "Substitute"], ["Right size socket and reaction arm; no cheater bars; body out of the line of fire", "Admin"], ["Gloves, safety glasses", "PPE"]] },
      { n: "Open hydraulic or air lines", eg: "replace a hose on the hoist brake", hz: ["Trapped pressure", "Oil injection injury", "Hot oil", "Hose whip", "Spill to ground"],
        ctl: [["Pressure released to zero and proven before opening", "Engineer"], ["Crack fittings slowly, behind a rag or shield", "Admin"], ["Never feel for leaks with your hand", "Admin"], ["Drip trays and spill kit ready", "Engineer"], ["Face shield, gloves", "PPE"]] },
      { n: "Pull parts", eg: "coupling hub with a 50 t puller", hz: ["Puller slipping or a part flying off", "Hydraulic tool failure", "Part dropping when it comes free", "Heat if the hub is heated"],
        ctl: [["Puller rated for the job; square and fully engaged", "Engineer"], ["Shield or blanket over the puller", "Engineer"], ["Support the part so it can't drop when it lets go", "Engineer"], ["Stand out of line; clear people from the area", "Admin"], ["Face shield, gloves", "PPE"]] },
      { n: "Fit and assemble", eg: "heat and fit a new bearing", hz: ["Heavy parts, crushed hands", "Burns from heated parts (induction heater, torch)", "Parts falling during fit-up", "Sharp edges"],
        ctl: [["Lifting aid for parts too heavy to hold", "Engineer"], ["Induction heater instead of a torch", "Substitute"], ["Heat-resistant gloves for hot parts; mark hot parts", "PPE"], ["Guide pins and blocking to keep hands out", "Engineer"]] },
      { n: "Tighten and secure", eg: "torque 1-1/2″ base bolts, hydraulic wrench", hz: ["Reaction arm crushing hands", "Hose failure at high pressure", "Tool slipping off the nut", "Overexertion with hand wrenches", "Bolt failure from over-tightening"],
        ctl: [["Hydraulic or multiplier tool instead of a slugging wrench", "Substitute"], ["Reaction arm set on a solid point; hands clear before pressurizing", "Admin"], ["Hoses and fittings checked; never stand over a pressurized hose", "Admin"], ["Torque values from the maker or spec", "Admin"], ["Gloves, safety glasses", "PPE"]] },
      { n: "Align and set clearances", eg: "laser align motor to gearbox", hz: ["Turning shafts by hand while others work", "Pinch points at couplings", "Heavy jacking of motors", "Laser in the eyes"],
        ctl: [["Equipment isolated; turn by hand only with everyone clear and told", "Admin"], ["Jacking bolts or jacks, not pry bars, for heavy moves", "Engineer"], ["Keep hands out of coupling gaps", "Admin"], ["Don't look into the laser", "Admin"]] },
      { n: "Inspect and measure", eg: "rack and pinion backlash survey", hz: ["Moving equipment while inspecting", "Pinch points", "Working at height or in tight spaces", "Hot surfaces"],
        ctl: [["Inspect stopped and isolated where possible", "Eliminate"], ["On running equipment: guards on, stay outside the danger zone", "Admin"], ["Thermal or remote tools instead of reaching in", "Substitute"], ["Gloves, safety glasses", "PPE"]] },
      { n: "Enter a confined space", eg: "inside the chute to change liners", hz: ["Low oxygen, toxic or flammable gas", "Engulfment by material", "Tight access, hard way out", "Rescue delay", "Heat"],
        ctl: [["Do the work from outside where possible", "Eliminate"], ["Confined space permit; gas test before and during entry", "Admin"], ["Material above isolated and blocked; feeders locked out", "Engineer"], ["Attendant outside and a rescue plan in place", "Admin"], ["Ventilation", "Engineer"]] },
    ]],
    ["Hot work & electrical", [
      { n: "Grind or cut (abrasive wheel)", eg: "weld prep on the rack segment", hz: ["Wheel burst", "Kickback", "Flying sparks and debris", "Fire from sparks", "Noise", "Dust"],
        ctl: [["Wheel rated above the grinder's rpm; guard on and set", "Engineer"], ["Hot work permit; clear or cover flammables; fire watch", "Admin"], ["Spark screens to protect others", "Engineer"], ["Two hands on the grinder; let it stop before setting it down", "Admin"], ["Face shield over safety glasses, gloves, hearing protection", "PPE"]] },
      { n: "Weld, gouge, cut or heat", eg: "build up the worn shaft journal", hz: ["Fumes", "Arc flash to eyes and skin", "Fire and explosion (spatter, flashback)", "Electric shock", "Leaking cylinders or hoses", "Burns from hot metal"],
        ctl: [["Cold cutting or induction heating instead of a torch, where it works", "Substitute"], ["Hot work permit; fire watch during and after; extinguisher at hand", "Admin"], ["Fume extraction or ventilation; welding screens to protect others", "Engineer"], ["Flashback arrestors; leak-test hoses; cylinders upright and secured", "Engineer"], ["Ground clamp close to the weld; never across bearings or gears", "Admin"], ["Welding helmet or cutting goggles, leathers, gloves", "PPE"]] },
      { n: "Drill, tap or machine on site", eg: "line bore the pin bores, 4 in", hz: ["Entanglement in the cutter or rotating bar", "Mag drill spin-out if the magnet lets go (power cut, poor surface)", "Hot, sharp swarf and flying chips", "Machine mounting failure", "Long run times, fatigue", "Noise"],
        ctl: [["Safety strap or chain on every mag drill set-up", "Engineer"], ["Machine mounted to the maker's set-up; clean, flat steel under a magnet", "Engineer"], ["Guards or barricade around rotating parts", "Engineer"], ["Stop before measuring or clearing chips; clear swarf with a hook", "Admin"], ["No loose clothing, gloves or jewelry near rotating parts", "Admin"], ["Correct speed and feed for the cutter (NavPoint Spindle Speed)", "Admin"], ["Safety glasses, hearing protection", "PPE"]] },
      { n: "Electrical testing", eg: "megger the hoist motor", hz: ["Shock from live parts", "Arc flash", "Wrong meter range or a damaged meter", "Test voltage left on cables (insulation testers)"],
        ctl: [["Test de-energized wherever possible", "Eliminate"], ["Done by a qualified person", "Admin"], ["Meter and leads rated for the system; checked before use", "Engineer"], ["Discharge cables after insulation tests", "Admin"], ["Arc-rated PPE and insulated gloves, per site rules", "PPE"]] },
    ]],
    ["Test & close", [
      { n: "Remove locks, restore, test run", eg: "hand back the dumper; first full cycle", hz: ["Someone still in or on the equipment", "Tools or blocks left inside", "Guards not refitted", "Locks removed out of order", "Failure of new parts, overheating", "People near moving parts while observing"],
        ctl: [["Walk-down: people clear, tools and blocks out, guards on", "Admin"], ["Each person removes their own lock", "Admin"], ["Tell the control room and operators before energizing", "Admin"], ["Watch from outside the danger zone; temperature guns and vibration meters at a distance", "Substitute"], ["Stop criteria agreed before the run (temperature, noise, vibration)", "Admin"], ["Hearing protection", "PPE"]] },
      { n: "Bump, jog or roll test", eg: "breaker barrel, check rotation", hz: ["Unexpected movement", "People inside the danger zone", "Wrong rotation", "Out-of-balance roll-back", "Loose parts thrown"],
        ctl: [["Danger zone cleared and barricaded; head count", "Admin"], ["One person in charge of the test, with radio contact to the operator", "Admin"], ["Uncoupled run first to check rotation where possible", "Admin"], ["Brakes and holding devices proven before releasing", "Engineer"], ["Stand clear of couplings and open gearing", "Admin"]] },
      { n: "Pack and load out", eg: "boring kit at end of shift", hz: ["Manual handling", "Rushing at end of job, fatigue", "Load shifting in transit", "Tools left behind"],
        ctl: [["Forklift, crane or tailgate lift for heavy cases", "Substitute"], ["Tie-downs on every load", "Engineer"], ["Tool count against the list", "Admin"], ["Gloves, safety boots", "PPE"]] },
    ]],
  ],
};
