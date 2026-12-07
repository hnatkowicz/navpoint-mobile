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
