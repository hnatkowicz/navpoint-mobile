# NavPoint Mobile: pinned ideas

Not started. Notes so nothing gets lost between sessions.

## The fluff test (every new idea must pass)

Build it only if it answers a question someone actually asks **on site**, with **only the tools in their bag**, at a moment when **getting it wrong costs something**.

- Passes: Bolt Thread ID, tap and clearance drills, Steel Shapes find-by-measurement, rack survey.
- Fails: fastener encyclopedias, head-style drawings, nut dimensions, anything that needs a tool or procedure FSEs don't carry on a breakdown visit.
- When in doubt, wait for a colleague to ask for it.

**Status (Dec 2026):** paused. Waiting for reviews from colleagues who already have the app. Next builds when ready (both agreed):
1. **Bolt grade markings.**
2. **Feed rate: BUILT in v3.21.0** on the Spindle Speed page (portable milling, line boring, flange facing and mag drilling are daily work). Two modes: per tooth (in/min = rpm × teeth × chip load) for mills and annular cutters; per revolution (in/min = rpm × feed/rev) for boring bars and facers. Works backwards to find chip load from a fixed feed setting. Imperial/metric toggle. **No speed or chip-load tables** (vendor-, grade- and setup-specific: same reason as hardness). One line on the page: "Start with the cutter maker's speed and chip load; reduce for long reach or a light setup."
   - **Open question:** a colleague asked for reference speeds/feeds for line boring and mag-drill annular cutters. Only from a named source table the user supplies or approves (e.g. a cutter maker's chart), labelled with the maker. Not built.

## Next small release (agreed: 1–5 together, bolt markings first)
1. **Bolt head and nut markings**: drawings of A325/F3125, A490, SAE Gr 5, Gr 8, A193 B7, metric 8.8, 10.9. Link from Bolt Torque.
2. **Slope & level**: % grade, degrees, in/ft, in per 10 ft, mm/m; rise over a run.
3. **Thermal expansion**: steel length change with temperature (ΔL = α·L·ΔT). Design being discussed.
4. **Wind for lifting**: mph / km/h / m/s / knots, Beaufort scale with what you see, gust vs sustained. Limits stay the crane maker's.
5. **Tape fractions**: decimal ↔ nearest 1/16 or 1/32 ↔ mm; maybe an "≈ 13 7/8″" line on inch results.

## Tabled (need a trusted source table first)
- **Crane rail sizes / Rail ID**: ASCE, ARA-A, 104/105/135/171/175. Needs a maker's catalog.
- **Pipe schedules**: Sch 5–160 (ASME B36.10). The AISC file has only STD/XS/XXS.
- **Motors reference**: NEMA frames, mounts, enclosures, nameplate, brakes.

## Other candidates
- Weld symbols (AWS A2.4)
- Heat index and wind chill (NWS formulas)
- Rebar ID (#3–#18, markings)
- General unit converter: force, torque, temperature, area
- Site card: user-entered emergency info, stored on the phone only

## Leave out on purpose
- Lockout/tagout steps, permits, lift-plan forms (site/company owned)
- Manufacturer load charts (shackles, slings, cranes)

## Machining (built in v3.19.0)

Tap Drills, Drill Sizes, Bolt Thread ID; Spindle Speed moved in; Motors renamed Rotary Motion.
Clearance holes added in v3.20.0 (ASME B18.2.8 via AmesWeb; inch cross-checked). Not in that table: 9/16″, M18, M22, M27, M33.

## Paused: waiting for user feedback before building more (Dec 2026)

### Thermal expansion (design sketched, not built)
- Home tile **Materials** (with Hardness later). Linked from Rail Defects → Joint Gap and Rail Creep.
- Tabs, each with a small drawing:
  1. **Length change**: length, temp now → temp later, material (carbon steel, stainless, cast iron, aluminum, bronze, concrete). Result in in, tape fraction, mm.
  2. **Joint gap**: rail length + gap measured at today's temp → predicted gap at hottest/coldest. Says plainly when the gap closes. Separates creep (gap wrong for the temperature) from expansion.
  3. **Heat to fit**: bore + needed growth → temperature to heat a coupling/gear/bearing. Points to the maker's heating limit; no number from us.
- Only the ~6 expansion coefficients need verifying.

### Hardness (on hold: no universal data source)
- Decision: **don't use one tester's conversion chart.** Other FSEs use other testers, and Leeb conversions are instrument- and material-specific. ASTM E140 is the universal source but isn't free.
- Parts that need no conversion table (could be built alone):
  - **Readings check**: spec range + any number of readings → count, average, min, max, spread; flags out-of-range and odd readings.
  - **Where to test / why readings lie**: surface prep and decarb, mass/thickness for Leeb, curvature on shafts, case depth on hardened journals and treads, work-hardened running band vs gauge corner.
  - Diagnostic notes: soft HAZ beside rail welds (dip over weld); wheel burns read hard and brittle; manganese work-hardens; file test as go/no-go; check the tester on its reference block.

### Rail defect photos (user thinking about it)
- Representative WebP photos, ~900 px wide, ~50–80 KB each: 27 ≈ 1.5–2 MB; two each ≈ 3–4 MB.
- Today: ~165 KB download, ~630 KB on the phone. Not near any limit.
- Must cache photos separately from the app (filenames never change) so app updates stay small; or cache each photo after first view.
- Strip GPS metadata; check frames for logos, equipment tags, site details.

## Forms → JSEA (TEST build in v3.22.0, Dec 2026)

**Goal:** a usable TEST version soon, to show the safety lead and get buy-in. If it isn't approved, delete it.

**Ground rules**
- Generic JSEA in our own words. Covers the content a JSEA must have (job description, emergency notes, tools, barricades/isolation/simultaneous work, crew acknowledgement, hazard prompts, job steps, hazards, controls by hierarchy, responsible person). Nothing copied from the company form or procedure: no logo, wording, layout, form number or hazard codes (the company codes aren't used anyway).
- Every PDF says **"TEST: not an approved company record"**; the Forms tile says "(test)" until approved.
- The app sends nothing. Submission stays manual, as today.
- The signed PDF is the only signed record. Editable exports (CSV) are reuse files and carry no signatures.

**Remote review (since 3.27.0):** replaces "send the Word doc, reviewer signs and archives". Sign page → Send for review (needs everything the PDF needs) shares a link; the JSEA (no crew) and the preparer's signature strokes ride after the # (never sent to a server; a 5-step JSEA is about 2,000 characters; the Outlook link test passed at 24 KB). The reviewer's page (#r/…): the whole JSEA read-only, name, optional comments, signature (time stamped), Sign and send back, or Send comments without signing; Save a PDF copy (marked Review copy). The reply link (#rs/…, about 300 characters) on the preparer's phone: shows who, when, comments, the signature, and whether it matches the JSEA now (fingerprint); if it changed since sending, lists the changes; Add the signature puts it in Reviewed by, marked "Signed (remote)", and flags it as signed before changes when it doesn't match. A new reply replaces earlier comments. Nothing is kept on the reviewer's device. A link opened in an older NavPoint updates it first (from 3.27.0 on). Link test page kept at #linktest for checking another company's email.

**Submit, then crew sign-on, then Close out (since 3.28.0):** the reviewer approves before site; the crew signs at the pre-start. Mark as submitted locks everything except the Sign page's crew rows (preparer and reviewer shown read-only, no Send for review); no amendment, reviewer not asked again. Drawings stay until Close out (Share page): removes drawings, drops unsigned crew, sets closedAt, locks for good (no Amend). List shows Closed. Older JSEAs submitted before 3.28 already lost their drawings at submission.

**Different reviewer or preparer (since 3.27.2):** each earlier signing in p.prev keeps {ver, at, name, remote}; the Sign page and PDF name the earlier signer when it isn't the current one ("Before: original Dana Ruiz …", wrapped to the column). During an amendment, the preparer and reviewer rows have A different preparer / A different reviewer: the earlier person moves to the history (other: true), the row takes a new name, Undo restores them, and cancelling the amendment does too. A reply from someone other than the reviewer who signed makes them the reviewer (earlier one kept); the same person at the same version just replaces. Comments-only replies from someone else don't rename a signed reviewer; the PDF shows "Comments from Kim".
   - **Getting the reply into the app (3.27.1):** on an iPhone a tapped link never reaches the home-screen app (links open in the email app's browser, which has its own, empty storage). So the reply comes in by Paste reviewer's reply on the JSEA list: clipboard, or a paste box if the phone won't allow reading it; finds the JSEA by itself; accepts the bare link, the whole email, Outlook Safe Links and Gmail redirects. A reply link opened where the JSEA isn't says so and offers Copy reply. Zero-step alternative: the reviewer's own Review copy PDF (both signatures) is the archive record.
   - **Later, if wanted:** remote crew sign-on (same mechanism).

**Permits & site access (since 3.26.1):** ten permits (adds Excavation / ground disturbance, Energized electrical work, Line break / line opening) plus three of your own; a Site access & training checklist (site-specific orientation / training, MSHA training Part 46 or 48, TWIC card, site badge / gate pass, escort required) plus two of your own, checked before travel. Operator certifications (aerial lift, forklift, rigger) left out: they belong to the person, not the job. Hazard prompt added under Stored energy & isolation: radiation source (nuclear density or level gauge).

**Job page (since 3.26.0):** Department, Customer, Site, Equipment, Work starts / ends, Date prepared, Task are needed for the PDF; Equipment ID / serial, Job / work order no. and Customer contact on site are optional. A warning if work ends before it starts. Copy and CSV keep all of them (Copy and an opened CSV set Date prepared to today).

**Sections** (as built since 3.24.0: Job · Permits & job setup · Prompts · Steps · Review · Sign · Share; autosaves)
1. **Job:** Department (FSE, Tech, Supervisor, Manager, HSE, Vendor, Contractor, Site rep, Other), Site, Date (picker, today), Task / project / activity. Required. Prepared by (name). One **responsible person** for the whole JSEA: "is the preparer" by default (about 95% of the time), or a name.
2. **Parties:** Prepared by and Reviewed by, each with name, finger signature and time (on the Sign page; the reviewer can sign later).
3. **Required permits (checkboxes):** Isolation/LOTO, Contractor permit to work, Lift plan, Critical lift study, Work at heights, Hot work, Confined space, plus 3 "Other" lines.
4. **Job setup:** emergency (muster point, nearest first aid, emergency contact/radio channel, nearest hospital), tools required, barricades yes/no + note, simultaneous work yes/no + who and where.
5. **Hazard prompts:** 10 groups in this order; ticking a group opens its items (unticking clears them). Prompts are for thinking the job through before the steps; they are not shown on step cards. Review lists each ticked prompt as "✓ On step N" (tap to open that step), or offers "Add to step…" (adds the prompt to that step's hazards and opens it) and "No step needed" (with Undo). The PDF prints them.
   1. Stored energy & isolation: electrical supply 120 V and up; hydraulic or pneumatic pressure; unbalanced rotating equipment (drums, kilns, barrels); springs, tensioned belts or chains; bin, hopper or chute blockage; unexpected start-up or movement.
   2. Electrical: live or nearby live parts 480 V and up; capacitors, drives (VFDs) and other stored charge; temporary power, cords, generators; overhead lines [Line Voltage Clearance]; wet conditions.
   3. Moving machinery: pinch and crush points; entanglement (rotating shafts, couplings); entrapment between fixed and moving parts; sharp edges, cutting.
   4. Lifting & mobile equipment: crane or hoist lift; rigging and lifting gear [Rigging]; critical or tandem lift [Critical Lift Check]; suspended loads, people under loads; forklifts, telehandlers, mobile plant nearby; mine & earthmoving equipment (dozers, haul trucks, loaders, graders); rail traffic or railcar movement.
   5. Hand & power tools: flying debris (grinding, cutting, hammering); grinders and cut-off wheels (kickback, wheel burst, wheel rpm rating) [Spindle Speed]; torque and impact tools (reaction force, pinched hands); hydraulic torque wrenches and pumps (high pressure, reaction arm); mag drills (spin-out, safety strap, magnet loss on power cut); striking tools, sledges, drifts; vibration.
   6. Heights & falling objects: work above 6 ft (1.8 m); ladders, scaffold, aerial lifts; open edges, holes, removed grating; dropped tools or parts; work above or below others.
   7. Hot work & fire: welding, cutting, grinding sparks; flammable or combustible material nearby; hot surfaces, hot material; gas cylinders; fire watch needed.
   8. Confined & restricted spaces (keep the sub-items: bad air and engulfment also occur outside permit spaces): confined space entry; bad air (low oxygen, toxic or flammable gas); engulfment by bulk material; tight access or a hard way out; rescue plan in place.
   9. Health & environment: noise; dust, silica; fumes, gases; chemicals, oils, greases (check SDS); heat or cold stress; weather (wind, lightning, ice); poor lighting; spill to ground or water; radiation (nuclear level/density gauges, X-ray inspection).
   10. People & site: other work nearby (simultaneous operations); fatigue, long shifts; travel over 12 hours (before or after the shift); working alone; manual handling, awkward posture; unfamiliar site or equipment; access, slips and trips; poor communication (noise, radio dead spots); working over or near water.
6. **Steps:** tap tasks in order. 28 starter steps in 6 groups (Set up, Isolate, Lift & access, Mechanical, Hot work & electrical, Test & close), reviewed in the "JSEA step library" doc in Dec 2026; 12 cut or merged from 40 to leave room. A starter step's card lists its own hazards (chips) and controls (a checklist with types), all off until tapped; nothing is pre-ticked, ratings always start blank, and the detail box shows an example ("breaker barrel"). **Save as my step** keeps your version (activity, hazards, controls; never detail or ratings) under "Yours", which comes back filled in. **My saved steps** (on the JSEA list) removes saved steps. Typed controls are no longer remembered or suggested ("From your list" was removed in 3.24.0; old saved controls are dropped on first open). Initial and residual risk sit in a gray band on each card. One card open at a time; the others fold to one line. The PDF prints a 6-column table (# · activity · hazards · initial · controls strongest-first · residual), portrait Letter.
   - **Pinned (wait for coworker feedback):** more starter steps (belt splicing and tensioning, rope changes, liner changes, hydro-excavation); whether any "per site rules" control should name a common rule (no company numbers in the app).
7. **Review:** what's still needed (job fields, one step, preparer name) and what's worth a look (unrated steps, no controls, prompts not on a step), then the prompt rows above.
8. **Sign-on:** up to 10 people: name, finger signature, date/time, under the acknowledgement statement.
9. **Share:** what's needed before the PDF, Share as PDF, Share CSV, Mark as submitted. If the Job, Permits, Prompts or Steps change after someone signed, Review, Sign and Share say "The JSEA changed after N people signed (names). Check the changes with them, or have them sign again." Nothing is blocked; it's a reminder.
10. **Amendments (since 3.25.0):** JSEAs are submitted before arriving on site; the last-minute check can change them. A submitted JSEA's Share page has "Changes at the last-minute check?": what changed and why (required), your name, Start Amendment N. The JSEA reopens; the submitted version is kept as a snapshot and every change is listed in plain words (job fields, permits, setup, prompts, and per step: hazards, controls, types, risk). People who signed an earlier version show "Needs to sign Amendment N", with Sign Amendment N or Left the job; only those still on the job re-sign. Earlier signings stay on the record (names and times; drawings stay until Close out). An amendment with no changes and no signatures can be cancelled. Mark Amendment N as submitted freezes the change list; it can be amended again (A2 …). PDF: "Amendment N · date" in the header, A1 beside changed step numbers, an Amendments section (when, by, why, changes), and Signed A1 / original with earlier signings on every person. File name ends _A1.
   - **Not built:** keeping earlier PDFs on the phone (share each version when you make it); amending before submission (edit and re-sign as before).

**Risk rating:** the app's own 5×5 matrix (Rare to Almost Certain × Insignificant to Catastrophic; Low, Medium, High, Extreme). "Rate" on a step card slides the matrix up over the JSEA; tap a cell and you're back on the same step with the rating filled in (e.g. HIGH, Likely × Major). Definitions are one tap away. The matrix moves into data.js so the Reference page and the JSEA share one source. The PDF prints the words with the rating.
- **Pinned for later (not in the TEST):** any note or check on residual risk (e.g. residual still HIGH/EXTREME, or residual rated higher than initial).

**Storage:** autosave on the phone (text in localStorage, signature drawings in IndexedDB). A list of saved JSEAs (typical use 15–35 a year), newest first, with Open, Copy and Delete. Copy keeps the job, permits, setup, prompts, steps and preparer name; date is today; reviewer, crew and signatures start blank. "Mark as submitted" (with a confirm) locks the JSEA except crew sign-on; "Close out" (after the job) removes the signature drawings and locks it for good; the record keeps who signed and when.
- **Later:** remove signature drawings automatically after 90 days; search the list by site or task (if the list gets long).

**Outputs:** signed PDF built on the phone by a small built-in PDF writer (Letter; red TEST band and template version on every page; page X of Y; text cleaned to characters the PDF fonts support). CSV for reuse: Forms → JSEA → "Open a shared JSEA" makes a new draft from it (no signatures, crew or dates). List cells in the CSV hold one item per line.

**Limits to tell users:** no backup beyond the PDF/CSV; always use the home-screen icon (Safari tabs keep separate storage); deleting the app deletes its data.

**Next, after feedback on the TEST:** **Changes** (amendments on site, nearly as important), residual-risk notes (pinned above), 90-day signature removal.

## Forms → Rack & Pinion Survey (step one built in v3.16.0)
For girth/ring gears on drums turning about a level axis: railcar dumpers, breaker barrels, kilns.

**Setup (once per job):** equipment, date, initials, free note · 0° reference in the user's words ("seated/level, mark at 12 o'clock") · angles increase CW or CCW **as seen from the Ingo end** · range always starts at 0: user types end and increment (15/30/45) → one page per angle · meshes 1–4, Mesh 1 at Ingo or Outgo end, numbers increase toward the other end · pinion width (one value; = distance between Ingo and Outgo measuring points) · pressure angle (one value, optional) · condition (optional: hot/cold, loaded/empty).

**Each angle page:** meshes in order; per mesh Backlash, Root, Rack overhang × (Ingo, Outgo). Rack overhang = how far the rack extends past the pinion face: + pinion within rack, − pinion hangs past rack edge (± button). Digits on the number pad ÷ 1000 (1125 = 1.125″), value shown live. NR on every field. One note per angle. NEXT in fixed order (Backlash In→Out, Root In→Out, Overhang In→Out, next mesh, next angle); Prev. Autosave on the phone; "New form" confirms before clearing. No drawing at the top.

**Output (Copy + Share .csv):** header block, then rows `Angle, Mesh, Backlash In, Backlash Out, Root In, Root Out, Overhang In, Overhang Out, Note` (NR written as NR). Summary per mesh: min/max/avg; In − Out for backlash and root; pinion position "(In − Out)/2 toward Ingo/Outgo" in words; check In + Out is constant (= rack width − pinion width) and flag stations that don't fit as probable misreads.

**SAE only for now**; built so a metric switch can be added later.

**Step two (after a real survey): Patterns.** Tilt per mesh = root difference ÷ pinion width. Skew = backlash difference minus tilt's share (2·Δroot·sin(pressure angle); feeler/caliper = normal backlash); raw differences only if no pressure angle. Whole-shaft vs single-pinion comparison. Off-center ring: wave fit of root vs angle, with a stated confidence (0–180° coverage is typical). Wording "suggests / consistent with"; no pass/fail. Verify with planted-fault test surveys as permanent release checks.

**Decided:** label "Rack overhang"; Ingo end is the rotation viewpoint for every machine, whichever end Mesh 1 starts at.

**Angles:** each page's angle is pre-filled from the plan but editable (whole degrees). The plan doesn't drift: later pages keep their planned angles. CSV has `Planned` and `Angle` (actual) columns; all math uses actual angles. Quiet warnings (never blocks) if an angle is below the previous page's or repeats one. Edited angles show differently, e.g. "33°, planned 30°". **Add a page here** for an unplanned stop; **Skip this angle** marks the whole page NR in one tap.

**Status:** step one BUILT in v3.16.0 (form + CSV + summary); v3.16.1 added position range and tilt consistency. v3.17.0 added Pictures (root-clearance ring per mesh, exaggerated; footprint to scale; Share as image) and Open a Shared Survey (import a NavPoint CSV, view-only, optional Continue). v3.18.0 added a backlash band (default 0.150–0.350″, user-editable) and a backlash ring per mesh. Step two (Patterns) waits for a real survey.

**Lesson from the user's deliberately bad test survey (0–150°):** a wave fit for an off-center ring extrapolated past the data (put max clearance at ~250°, never measured, and a mean above every reading). Patterns must only report eccentricity with enough coverage and a clean fit; otherwise state plainly where root is least and most.
