# NavPoint Mobile: numbers to verify

Values in the app that came from general references, not from a checked source.
Work down the list. When a row is confirmed (or corrected), tick it and fill in
**Checked** with your initials, date, and the source you used.

- If a value is wrong, fix it where the **Where** column says, then bump the version (see README).
- Most values live in `js/data.js`. Page text lives in `index.html`.

## 1. Bolting (Bolt Torque, Turn-of-Nut)

| ✓ | Item | Value in app | Where | Check against | Checked |
|---|------|--------------|-------|---------------|---------|
| [ ] | A325 proof stress | 85 ksi, all sizes 1/2"–1-1/2" | `NP.BOLT.grades.a325` | ASTM F3125 | |
| [ ] | A490 proof stress | 120 ksi | `NP.BOLT.grades.a490` | ASTM F3125 | |
| [ ] | SAE Grade 5 proof | 85 ksi to 1"; 74 ksi over 1" to 1-1/2" | `NP.BOLT.grades.sae5` | SAE J429 | |
| [ ] | SAE Grade 8 proof | 120 ksi | `NP.BOLT.grades.sae8` | SAE J429 | |
| [ ] | A193 B7 basis | 105 ksi **yield** (not proof) | `NP.BOLT.grades.b7` | ASTM A193 (B7 yield is 105 ksi to 2-1/2") | |
| [ ] | Metric 8.8 proof | 580 MPa to M16; 600 MPa over | `NP.BOLT.grades.m88` | ISO 898-1 | |
| [ ] | Metric 10.9 proof | 830 MPa | `NP.BOLT.grades.m109` | ISO 898-1 | |
| [ ] | RCSC minimum pretension (kips, A325 / A490) | 1/2": 12/15 · 5/8": 19/24 · 3/4": 28/35 · 7/8": 39/49 · 1": 51/64 · 1-1/8": 64/80 · 1-1/4": 81/102 · 1-3/8": 97/121 · 1-1/2": 118/148 | `NP.BOLT.rcscPretension` | RCSC Specification, Table 8.1 | |
| [ ] | Default target | 75% of proof | `NP.BOLT.defaultTargetPct` | Your company spec | |
| [ ] | Nut factor K: plain / black oxide | dry .20 · as received .18 · anti-seize .15 · moly .12 | `NP.BOLT.K.plain` | Your spec or supplier data | |
| [ ] | Nut factor K: zinc plated | dry .20 · as received .17 · anti-seize .15 · moly .12 | `NP.BOLT.K.zinc` | Your spec or supplier data | |
| [ ] | Nut factor K: hot-dip galvanized | dry .25 · as received .17 · anti-seize .15 · moly .12 | `NP.BOLT.K.hdg` | Your spec or supplier data | |
| [ ] | Thread pitches (UNC / UNF / 8-UN, metric coarse / fine) | as listed | `NP.BOLT.inchSizes`, `metricSizes` | ASME B1.1, ISO 261 | |
| [ ] | Turn-of-nut rotations | ≤4d: 1/3, 1/2, 2/3 · 4d–8d: 1/2, 2/3, 5/6 · 8d–12d: 2/3, 5/6, 1 | `NP.TURN_OF_NUT` | RCSC Specification, Table 8.2 | |

## 2. Rigging

| ✓ | Item | Value in app | Where | Check against | Checked |
|---|------|--------------|-------|---------------|---------|
| [ ] | Wire rope weight and minimum breaking force (6x19 / 6x37 IWRC, EIPS), 1/4"–1-1/2" | `NP.WIRE_ROPE` table (e.g. 1/2": 0.46 lb/ft, 13.3 t · 1": 1.85 lb/ft, 51.7 t) | `js/data.js` | Your rope supplier's catalog | |
| [ ] | New rope diameter tolerance | "up to about 5% over nominal" | Wire Rope page, `index.html` | ASME B30.9 / supplier | |
| [ ] | Sling angle leg loads | 45° ≈ 1.4×, 30° = 2× each leg's share | Rigging Basics, `index.html` | ASME B30.9 | |
| [ ] | Hoists & forklifts lines (no cheater bars; no loads from forks without a rated attachment) | as written | Rigging Basics, `index.html` | Your site procedures | |
| [ ] | Critical lift triggers | > 75% of rated capacity; > 50 US tons; 6 tick-box items; send-to list | `NP.CRITICAL_LIFT` | Your company lift procedure | |
| [ ] | Mobile crane hand signals (20) | wording and drawings | Crane Hand Signals, Mobile tab | ASME B30.5 chart | |
| [ ] | Overhead crane hand signals (9) | wording and drawings | Crane Hand Signals, Overhead tab | ASME B30.2 chart | |

## 3. Reference pages

| ✓ | Item | Value in app | Where | Check against | Checked |
|---|------|--------------|-------|---------------|---------|
| [ ] | Power line clearance table | 0–50 kV: 10 ft · 50–200: 15 · 200–350: 20 · 350–500: 25 · 500–750: 35 · 750–1,000: 45 | Power Line Clearance, `index.html` | OSHA 29 CFR 1926.1408, Table A | |
| [ ] | Unknown voltage rule | 20 ft up to 350 kV; 50 ft over 350 kV | Power Line Clearance | OSHA 1926.1408(a)(2) / 1926.1407 | |
| [ ] | Insulator rule of thumb | 1 disc ≈ 11 kV (rough estimate only) | Power Line Clearance | Your utility / electrical lead | |
| [ ] | MSHA reportable incidents list | as written (you said you'd fix this) | MSHA page, `index.html` | 30 CFR 50.2(h) | |
| [ ] | Risk matrix cell colors | e.g. Possible × Major = EXT (you said you'd review) | Risk Matrix, `index.html` | Your company risk matrix | |
| [ ] | Steel shapes (W, S, HP, C, MC) | Converted by script straight from the AISC Shapes Database v16.0 (no hand typing). Spot-check 2–3 shapes you know | `js/shapes.js` (made by `scripts/aisc-shapes.py`) | AISC Steel Construction Manual, 16th ed., Part 1 | |
| [ ] | Utility marking colors | as listed | Utility Markings, `index.html` | APWA Uniform Color Code | |

## 4. Calculator constants

| ✓ | Item | Value in app | Where | Check against | Checked |
|---|------|--------------|-------|---------------|---------|
| [ ] | Densities (kg/m³) | steel 7850 · aluminum 2700 · manganese steel 7470 · copper 8960 | `NP.DENSITY_KG_M3` | Supplier / handbook for the actual alloy | |
| [ ] | Concrete unit weights (lb/ft³) | normal 145 · lightweight 110 · heavyweight 155 · grout 140 | `NP.CONCRETE_MIX` | Mix design for the job | |

Exact conversions (inch/mm, psi/bar, HP/kW, the 1714 hydraulic HP constant) are
standard definitions and don't need checking.

## 5. Rail pages

| ✓ | Item | Where | Checked |
|---|------|-------|---------|
| [ ] | 13 clip and fastener drawings match what you see in the field | Rail → Clips & Fasteners (`scripts/rail-fasteners-svg.py`) | |
| [ ] | 27 rail defect descriptions and drawings | Rail → Rail Defects (`index.html`, `scripts/rail-defects-svg.py`) | |

## 6. Mechanical calculators

The formulas are standard and `scripts/check.mjs` tests them against known answers.
Worth a spot check against a job you already know the answer to.

| ✓ | Item | Where | Checked |
|---|------|-------|---------|
| [ ] | Cylinder force (push = P × bore area; pull = P × (bore − rod) area) | Hydraulics → Cylinder Force | |
| [ ] | Slip warning above 10% (flags a wrong supply or pole count) | Motors → Motor Speed & Torque, `js/tools.js` | |
| [ ] | Belt length and wrap formulas (open belt, pitch diameters) | Motors → Pulleys & Belts | |

## 7. Forms

| ✓ | Item | Where | Checked |
|---|------|-------|---------|
| [ ] | Overhang check flags a station when Ingo + Outgo is more than 1/16″ (0.0625″) from the typical value for that mesh | `NP.rack.FLAG_IN`, `js/forms.js` | |
| [ ] | Run one real survey end to end; open the shared .csv in Excel | Forms → Rack & Pinion Survey | |
| [ ] | Pictures: 0° at 9 o'clock, rotation matches the Setup direction, footprint red where overhang is negative; Share as image gives a readable PNG | Review → Pictures | |
| [ ] | Backlash band: defaults 0.150–0.350″; a reading outside it is circled on the backlash ring and listed in the summary/CSV; clearing both boxes removes the band | Setup → Backlash band; `NP.rack.BAND` | |
| [ ] | Open a coworker's shared .csv (from Files and by paste); your own survey stays untouched until "Continue" | Forms → Open a Shared Survey | |

## 8. Machining

| ✓ | Item | Where | Checked |
|---|------|-------|---------|
| [ ] | Tap drills on the UNC and UNF tabs match the chart you trust (#7 for 1/4-20, F for 5/16-18, 27/64 for 1/2-13, …) | Machining → Tap Drills | |
| [ ] | Three fine threads have no drill near 75%: 9/16-18 → 33/64 (65%), 5/8-18 → 37/64 (65%), 7/8-14 → 13/16 (67%). Wikipedia's chart lists the tighter drill (1/2, 9/16, 51/64, about 85%); both show on the page | `NP.mach.tap`, `js/machining.js` | |
| [ ] | 8-UN sizes (1″ to 1-1/2″, 8 TPI) are in neither web source; confirm against ASME B1.1 or a tap catalogue | `NP.UN8_SIZES`, `scripts/machining-data.py` | |
| [ ] | Metric tap drill = nominal − pitch; the metric drill list (0.1 mm to 13 mm, 0.5 mm above) matches what you can buy | `NP.mach.metricDrills` | |
| [ ] | Bolt Thread ID picks the right thread for a few known bolts and tapped holes on site | Machining → Bolt Thread ID | |
| [ ] | Clearance holes: close and free (ASME B18.2.8 close and normal fit) match the chart you trust, e.g. 1/4: 17/64 and 9/32; M12: 13 and 13.5 mm. Metric free holes at M12–M16 are 0.5 mm smaller than ISO 273 | Machining → Tap & Clearance Drills; `NP.CLEAR_IN`, `NP.CLEAR_MM` | |
| [ ] | 9/16″, M18, M22, M27, M33 show no clearance hole (not in the ASME table): add them if you have a trusted source | `scripts/machining-data.py` | |
| [ ] | Feed rate: 400 rpm × 4 inserts × 0.004″ = 6.4 in/min; a boring bar at 30 rpm × 0.008″/rev = 0.24 in/min; check one real job against the machine's feed setting | Machining → Spindle Speed → Feed rate | |

## 9. JSEA (test)

| ✓ | Item | Where | Checked |
|---|------|-------|---------|
| [ ] | Hazard prompts, activities, permits and departments read right for our work (wording is ours, not the company form's) | `NP.JSEA`, `js/data.js` | |
| [ ] | Starter steps: hazards and controls read right for our work; the safety lead has seen the "JSEA step library" doc | `NP.JSEA.stepLib`, `js/data.js` | |
| [ ] | Review: each ticked prompt shows On step N, or Add to step… / No step needed; Add to step opens that step with the prompt ticked | Forms → JSEA → Review | |
| [ ] | Sign, then change a step: Review, Sign and Share say the JSEA changed after people signed, with their names | Forms → JSEA → Share | |
| [ ] | Amend a submitted JSEA: change a step, re-sign one person, mark one as left the job; the PDF shows Amendment 1, A1 on the step, the change list and who signed which version | Forms → JSEA → Share → Start Amendment | |
| [ ] | Remote review: Send for review to someone else; they open it in a browser, sign, send the link back; tap it, Add the signature; the PDF shows Reviewed by … Signed (remote) and their comments | Forms → JSEA → Sign → Send for review | |
| [ ] | Crew sign-on after submission: Mark as submitted, then Sign page still lets you add and sign crew (preparer/reviewer locked); Share PDF shows them; Close out removes drawings and anyone unsigned, list says Closed | Forms → JSEA → Sign / Share | |
| [ ] | Review reminder: Share page shows "Not reviewed yet" until the reviewer signs (and "hasn't signed Amendment N" during an amendment); Share as PDF still works; Mark as submitted repeats it | Forms → JSEA → Share | |
| [ ] | Different reviewer: during an amendment tap A different reviewer, enter a new name, sign (or send for review); the PDF shows the new reviewer with "Before: original" and the earlier name under it. Undo puts the earlier reviewer back | Forms → JSEA → Sign (during an amendment) | |
| [ ] | Save as my step, then add it from "Yours" on a new JSEA: hazards and controls come back, detail and ratings blank | Forms → JSEA → Steps | |
| [ ] | The JSEA risk matrix and definitions match Reference → Risk Matrix (the release check compares them) | `NP.RISK`, `js/data.js` | |
| [ ] | Do one real JSEA on the phone: Share as PDF opens in Mail/Files, prints on Letter, signatures are readable, TEST band on every page | Forms → JSEA (test) | |
| [ ] | Share CSV, open it on another phone: new draft with the same job and steps, no signatures or crew | Forms → JSEA → Open a shared JSEA | |
| [ ] | Mark as submitted removes the signature drawings; the PDF made afterwards still shows who signed and when | Review | |
| [ ] | Use the home-screen icon, not a Safari tab (a Safari tab keeps its own, separate storage) | | |
| [ ] | Safety lead review: does this cover what our JSEA procedure requires? Record the answer before any use beyond testing | | |
