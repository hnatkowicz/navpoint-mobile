// Pre-release sanity check. Run from the project folder:   node scripts/check.mjs
// Also runs automatically on GitHub (see .github/workflows/check.yml).
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const problems = [];

// Load data.js and tools.js the way the browser would
const ctx = { window: {}, document: { getElementById: () => null }, console, atob: (b) => Buffer.from(b, "base64").toString("binary"), btoa: (s) => Buffer.from(s, "binary").toString("base64"),
  CompressionStream, DecompressionStream, Blob, Response, TextEncoder, TextDecoder };
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ["js/data.js", "js/shapes.js", "js/lib.js", "js/tools.js", "js/forms.js", "js/threads.js", "js/machining.js", "js/jsea.js", "js/jsea-review.js"]) vm.runInContext(read(f), ctx, { filename: f });
const NP = ctx.NP;

// 1. Version in sw.js matches the newest changelog entry
const sw = read("sw.js");
const swVersion = /const VERSION = "([^"]+)"/.exec(sw)?.[1];
if (swVersion !== NP.CHANGELOG[0].v)
  problems.push(`Version mismatch: sw.js says "${swVersion}", js/data.js CHANGELOG says "${NP.CHANGELOG[0].v}". Make them the same.`);

// 2. Every file the app uses is in the offline list, and every listed file exists
const listed = [...sw.matchAll(/^\s*"([^"]+)",?$/gm)].map((m) => m[1]).filter((f) => f !== "./");
for (const f of listed) if (!fs.existsSync(path.join(root, f))) problems.push(`sw.js FILES lists "${f}" but it doesn't exist.`);
const walk = (d) => fs.readdirSync(path.join(root, d), { withFileTypes: true })
  .flatMap((e) => e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]);
for (const f of ["css", "js", "icons"].flatMap(walk))
  if (!f.endsWith(".svg") && !listed.includes(f)) problems.push(`"${f}" is not in sw.js FILES, so it won't work offline.`);

// 3. Links, pages, and icons in index.html all line up
const html = read("index.html").replace(/<!--[\s\S]*?-->/g, "");
const templates = new Set([...html.matchAll(/<template id="([^"]+)"/g)].map((m) => m[1]));
for (const [, id] of html.matchAll(/data-nav="([^"]+)"/g))
  if (!templates.has(id)) problems.push(`A button goes to "${id}" but there's no <template id="${id}">.`);
for (const id of Object.keys(NP.tools))
  if (!templates.has(id)) problems.push(`js/tools.js has code for "${id}" but there's no <template id="${id}">.`);
for (const [, t] of html.matchAll(/<template id="([^"]+)"(?![^>]*data-title)/g))
  problems.push(`<template id="${t}"> has no data-title.`);
const symbols = new Set([...html.matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]));
for (const [, id] of html.matchAll(/<use href="#([^"]+)"/g))
  if (!symbols.has(id)) problems.push(`Icon "#${id}" is used but not defined in the icon library.`);
for (const [, id] of html.matchAll(/<a [^>]*href="#([^"]+)"/g))
  if (!templates.has(id)) problems.push(`A link goes to "#${id}" but there's no <template id="${id}">.`);

// 4. Calculator self-tests (known answers)
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const tests = [
  ["12+3/8", 12.375], ["(10-1)/2", 4.5], ["-4.5", -4.5], [" 6 * 2 ", 12], ["1/(2+2)", 0.25],
];
for (const [expr, want] of tests) {
  const r = NP.evalExpr(expr);
  if (!r.ok || !near(r.val, want)) problems.push(`evalExpr("${expr}") gave ${JSON.stringify(r)}, expected ${want}.`);
}
for (const bad of ["", "abc", "2**3", "1..2", "(1", "1/0", "alert(1)"])
  if (NP.evalExpr(bad).ok) problems.push(`evalExpr("${bad}") should have been rejected.`);

// 5. Mechanical calculator math (known answers)
const M = NP.mech;
const mechTests = [
  ["cylinder push 4in bore @1000psi", M.cylinder(4, 2, 1000).push, 12566.3706],
  ["cylinder pull 4in bore, 2in rod @1000psi", M.cylinder(4, 2, 1000).pull, 9424.7780],
  ["sync speed 4-pole 60 Hz", M.syncRpm(60, 4), 1800],
  ["sync speed 6-pole 50 Hz", M.syncRpm(50, 6), 1000],
  ["torque 1 hp @ 5252 rpm", M.lbftFromHp(1, 5252.113), 1],
  ["torque 1 kW @ 1000 rpm", M.nmFromKw(1, 1000), 9.5493],
  ["belt length 4/8 in pulleys, C 20", M.beltLength(4, 8, 20), 59.0496],
  ["wrap equal pulleys", M.wrapDeg(6, 6, 20), 180],
  ["spindle 100 SFM, 1 in", M.rpmFromSpeed(100, 1, false), 381.9719],
  ["spindle 30 m/min, 10 mm", M.rpmFromSpeed(30, 10, true), 954.9297],
];
for (const [name, got, want] of mechTests)
  if (!near(got, want, 1e-4)) problems.push(`Mechanical math "${name}" gave ${got}, expected ${want}.`);

// 6. Steel shapes data is complete, and the finder picks the right shape from real measurements
const counts = { W: 289, S: 28, HP: 22, C: 32, MC: 40 };
for (const [t, n] of Object.entries(counts))
  if (!NP.SHAPES[t] || NP.SHAPES[t].length !== n) problems.push(`js/shapes.js: expected ${n} ${t} shapes, found ${NP.SHAPES[t] ? NP.SHAPES[t].length : 0}. Re-run scripts/aisc-shapes.py.`);
for (const r of Object.values(NP.SHAPES).flat())
  if (r.length !== 7 || r.slice(1).some((v) => !(v > 0))) problems.push(`js/shapes.js: bad row ${JSON.stringify(r)}.`);
const finds = [
  ["beam", { d: 13.84, bf: 6.73, tf: 0.385, tw: 0.27 }, "W14X30"],          // exact
  ["beam", { d: 13.9, bf: 6.75, tf: 0.38, tw: 0.28 }, "W14X30"],            // field-rounded
  ["beam", { d: 12.0, bf: 5.0, tf: 0.544, tw: 0.35 }, "S12X31.8"],
  ["beam", { d: 11.8, bf: 12.0, tf: 0.435, tw: 0.435 }, "HP12X53"],
  ["channel", { d: 10, bf: 2.6, tf: 0.436, tw: 0.24 }, "C10X15.3"],
];
for (const [kind, m, want] of finds) {
  const got = NP.findShapes(kind, m)[0].r[0];
  if (got !== want) problems.push(`Shape finder: ${JSON.stringify(m)} gave ${got}, expected ${want}.`);
}

// 7. Rack & Pinion Survey logic
{
  const R = NP.rack;
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  if (!eq(R.plan(180, 15).length, 13) || !eq(R.plan(100, 30), [0, 30, 60, 90, 100]) || !eq(R.plan(0, 1), [0]))
    problems.push("Rack survey: plan of angles is wrong.");
  for (const [raw, want] of [["042", 0.042], ["1125", 1.125], ["-060", -0.06], ["0500", 0.5], ["NR", "NR"], ["", null], ["-", null]])
    if (R.value(raw) !== want && !(typeof want === "number" && near(R.value(raw), want))) problems.push(`Rack survey: value("${raw}") gave ${R.value(raw)}, expected ${want}.`);
  // 2 meshes, 0–90 by 30; mesh 1 pinion shifted 1.000 toward Outgo (In 1.5 / Out -0.5); one planted misread at 60°
  const st = R.newSurvey({ equip: "Test, \"A\"", date: "2026-12-04", initials: "", zero: "", dir: "CW", end: 90, step: 30, meshes: 2, mesh1: "Ingo", width: 10, pa: 20, cond: "", note: "" });
  st.pages.forEach((p, i) => {
    Object.assign(p.v, { "1.bl.in": "040", "1.bl.out": "050", "1.rt.in": "1100", "1.rt.out": "1000", "1.oh.in": "1500", "1.oh.out": "-500" });
    Object.assign(p.v, { "2.bl.in": "045", "2.bl.out": "NR", "2.rt.in": "1050", "2.rt.out": "1050", "2.oh.in": "500", "2.oh.out": "500" });
  });
  st.pages[2].v["2.oh.in"] = "800";                   // misread: In + Out = 1.300 vs 1.000
  st.pages[1].angle = 33;                             // machine stopped at 33, planned 30
  st.pages.splice(2, 0, { planned: null, angle: 40, skip: true, note: "", v: {} });   // added + skipped stop
  const sum = R.summary(st), m1 = sum.meshes[0], m2 = sum.meshes[1];
  if (!near(m1.shift.avg, 1)) problems.push(`Rack survey: mesh 1 shift ${m1.shift.avg}, expected 1.000 toward Outgo.`);
  if (!R.positionText(m1.shift).includes("1.000 in toward Outgo")) problems.push("Rack survey: position text is wrong.");
  if (!near(m1.blDiff.avg, -0.01) || !near(m1.rtDiff.avg, 0.1)) problems.push("Rack survey: In - Out averages are wrong.");
  if (!m2.check || m2.check.flagged.length !== 1 || m2.check.flagged[0].angle !== 60) problems.push("Rack survey: overhang check didn't flag the planted misread at 60°.");
  if (m1.check.flagged.length) problems.push("Rack survey: overhang check flagged a good mesh.");
  if (m2.columns[1].n !== 0) problems.push("Rack survey: NR readings were counted.");
  if (sum.blank !== 0) problems.push(`Rack survey: ${sum.blank} blanks reported, expected 0.`);
  const csv = R.csv(st);
  if (!csv.includes('"Test, ""A"""')) problems.push("Rack survey: CSV doesn't quote commas and quotes.");
  if (!csv.includes("30,33,1,0.040,0.050,1.100,1.000,1.500,-0.500,")) problems.push("Rack survey: CSV row for the edited angle is wrong.");
  if (!csv.includes(",40,1,NR,NR,NR,NR,NR,NR,Angle skipped; Added stop")) problems.push("Rack survey: CSV row for the added, skipped stop is wrong.");
  if (R.angleWarnings([{ angle: 30 }, { angle: 20 }], 1).length !== 1) problems.push("Rack survey: no warning for a lower angle.");
}

// 8. No duplicate ids on one page, and no page id that clashes with an icon/drawing id
{
  const symbolIds = new Set([...html.matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]));
  for (const [, id, body] of html.matchAll(/<template id="([^"]+)"[^>]*>([\s\S]*?)<\/template>/g)) {
    const seen = new Set();
    for (const [, x] of body.matchAll(/\sid="([^"]+)"/g)) {
      if (seen.has(x)) problems.push(`Page "${id}" uses id="${x}" twice. Each id on a page must be unique.`);
      if (symbolIds.has(x)) problems.push(`Page "${id}" has id="${x}", the same as an icon/drawing. The drawing won't show.`);
      seen.add(x);
    }
  }
}

// 9. Summary lines checked against the user's own deliberately bad test survey (Dec 2026)
{
  const R = NP.rack;
  const st = R.newSurvey({ equip: "", date: "", initials: "", zero: "", dir: "CW", end: 150, step: 30, meshes: 2, mesh1: "Ingo", width: 4, pa: null, cond: "", note: "" });
  const angles = [0, 28, 55, 88, 110, 150];
  const m1 = [["340","355","450","525","750","750"],["195","210","450","462","750","750"],["285","270","380","408","625","890"],["180","185","302","338","550","950"],["250","277","402","416","525","908"],["308","315","566","592","650","850"]];
  const m2 = [["325","352","380","390","625","1125"],["210","205","455","460","625","875"],["205","225","380","365","615","910"],["215","202","265","278","700","800"],["253","266","508","552","625","975"],["340","335","480","495","625","785"]];
  const keys = ["bl.in", "bl.out", "rt.in", "rt.out", "oh.in", "oh.out"];
  st.pages.forEach((p, i) => { p.angle = angles[i]; keys.forEach((k, j) => { p.v["1." + k] = m1[i][j]; p.v["2." + k] = m2[i][j]; }); });
  const [a, b] = R.summary(st).meshes;
  const want = [
    [R.positionText(a.shift), "Pinion sits 0.104 in toward Ingo of rack center"],
    [R.rangeText(a), "0.000 to 0.200 in toward Ingo; farthest from center at 88°"],
    [R.tiltText(a), "Root larger on the Outgo side at 6 of 6 angles"],
    [R.checkText(a), "In + Out typically 1.500 in; check 110° (1.433)"],
    [R.rangeText(b), "0.050 to 0.250 in toward Ingo; farthest from center at 0°"],
    [R.tiltText(b), "Root larger on Outgo at 5, on Ingo at 1, of 6 angles"],
    [R.checkText(b), "In + Out typically 1.512 in; check 0° (1.750), 110° (1.600), 150° (1.410)"],
    [R.bandText(a), "1 of 12 readings outside 0.150–0.350 in: above at 0° Outgo (0.355)"],
    [R.bandText(b), "1 of 12 readings outside 0.150–0.350 in: above at 0° Outgo (0.352)"],
  ];
  st.setup.blLo = 0.2; st.setup.blHi = 0.3;
  const nb = R.summary(st).meshes[0];
  if (R.bandText(nb) !== "7 of 12 readings outside 0.200–0.300 in: below at 28° Ingo (0.195), 88° Ingo (0.180), 88° Outgo (0.185); above at 0° Ingo (0.340), 0° Outgo (0.355), 150° Ingo (0.308), 150° Outgo (0.315)")
    problems.push(`Rack survey: changed band text is wrong: ${R.bandText(nb)}`);
  st.setup.blLo = null; st.setup.blHi = null;
  if (R.bandText(R.summary(st).meshes[0]) !== "No band set") problems.push("Rack survey: a cleared band still shows.");
  for (const [got, exp] of want) if (got !== exp) problems.push(`Rack survey summary: got "${got}", expected "${exp}".`);
  const mixed = { shiftAt: [{ angle: 0, s: -0.1 }, { angle: 90, s: 0.05 }], rootDiffs: [] };
  if (R.rangeText(mixed) !== "0.100 in toward Ingo to 0.050 in toward Outgo; farthest from center at 0° (0.100 toward Ingo)")
    problems.push(`Rack survey: mixed-side range text is wrong: ${R.rangeText(mixed)}`);
}

// 10. Open a Shared Survey: CSV -> survey -> CSV gives the same file; pictures draw cleanly
{
  const R = NP.rack;
  const st = R.newSurvey({ equip: 'Kiln "B", north', date: "2026-12-04", initials: "RAH", zero: "seated, mark at 9", dir: "CCW", end: 60, step: 30, meshes: 3, mesh1: "Outgo", width: 4.5, pa: 20, cond: "hot", note: "after rebuild" });
  st.pages.forEach((p, i) => { for (let m = 1; m <= 3; m++) Object.assign(p.v, { [`${m}.bl.in`]: "042", [`${m}.bl.out`]: "NR", [`${m}.rt.in`]: String(1100 + 10 * i), [`${m}.rt.out`]: "1050", [`${m}.oh.in`]: "-125", [`${m}.oh.out`]: "1625" }); });
  st.pages[1].note = "chipped tooth; mesh 2";
  st.pages.splice(1, 0, { planned: null, angle: 12, skip: true, note: "couldn't reach", v: {} });
  const csv1 = R.csv(st), back = R.fromCsv(csv1), csv2 = R.csv(back);
  if (csv1 !== csv2) problems.push("Open a Shared Survey: reading a CSV back doesn't give the same survey.");
  if (back.setup.dir !== "CCW" || back.setup.mesh1 !== "Outgo" || back.setup.meshes !== 3 || back.setup.width !== 4.5) problems.push("Open a Shared Survey: setup fields didn't come back right.");
  if (!back.pages[1].skip || back.pages[1].note !== "couldn't reach" || back.pages[1].planned !== null) problems.push("Open a Shared Survey: added, skipped stop didn't come back right.");
  for (const bad of ["", "hello,world", "Rack & Pinion Survey\nEquipment,x\n\nfoo,bar"]) {
    let threw = false; try { R.fromCsv(bad); } catch { threw = true; }
    if (!threw) problems.push(`Open a Shared Survey: accepted a non-survey file: ${JSON.stringify(bad)}`);
  }
  const svg = R.reportSvg(back);
  if (!svg.startsWith("<svg") || /NaN|undefined|Infinity/.test(svg)) problems.push("Pictures: the drawing has bad numbers in it.");
  if (!svg.includes('fill="#c0392b"')) problems.push("Pictures: a pinion past the rack edge isn't shown in red.");
  if (back.setup.blLo !== undefined && R.band(back.setup).lo !== 0.15) problems.push("Open a Shared Survey: backlash band didn't come back right.");
  const tep = R.fromCsv(csv1.replace(/Backlash band (low|high) \(in\),[^\r]*\r\n/g, ""));
  if (tep.setup.blLo !== undefined || R.band(tep.setup).hi !== 0.35) problems.push("Open a Shared Survey: a CSV from before the band didn't get the default band.");
  const cleared = R.fromCsv(R.csv({ ...back, setup: { ...back.setup, blLo: null, blHi: null } }));
  if (R.band(cleared.setup) !== null) problems.push("Open a Shared Survey: a cleared band came back.");
  if (!svg.includes("Backlash around the ring") || !svg.includes('stroke="#dcefd2"') || !svg.includes("circled = outside")) problems.push("Pictures: backlash ring or its band is missing.");
  const noWidth = R.reportSvg({ ...back, setup: { ...back.setup, width: null } });
  if (!noWidth.includes("Enter the pinion width")) problems.push("Pictures: missing pinion width isn't explained.");
}

// 11. Machining: drill gauges, tap drill rule, Bolt Thread ID
{
  const M = NP.mach, G = NP.DRILL_GAUGE;
  if (G.length !== 106) problems.push(`Drill gauge: ${G.length} sizes, expected 106 (#1-#80, A-Z).`);
  for (let i = 1; i < 80; i++) if (!(G[i][1] < G[i - 1][1])) problems.push(`Drill gauge: ${G[i][0]} isn't smaller than ${G[i - 1][0]}.`);
  for (let i = 81; i < 106; i++) if (!(G[i][1] > G[i - 1][1])) problems.push(`Drill gauge: ${G[i][0]} isn't bigger than ${G[i - 1][0]}.`);
  // the 75% rule against Wikipedia's preferred tap drills; these 3 fine threads have no drill near 75%
  const knownDiff = ["9/16-18 UNF", "5/8-18 UNF", "7/8-14 UNF"];
  for (const k of ["UNC", "UNF"]) for (const th of M.series(k)) {
    const pref = NP.UN_PREFERRED_TAP[th.size];
    if (!pref) continue;
    const want = pref[k === "UNC" ? 0 : 1], got = M.tap(th).drill.name.split(" · ")[0];
    if (got !== want && !knownDiff.includes(th.label)) problems.push(`Tap drill ${th.label}: app says ${got}, Wikipedia's chart says ${want}.`);
    if (got === want && knownDiff.includes(th.label)) problems.push(`Tap drill ${th.label}: now matches Wikipedia; update the known differences.`);
  }
  for (const k of ["UNC", "UNF", "UN8", "M", "MF"]) for (const th of M.series(k)) {
    const t = M.tap(th);
    if (!(t.drill.pct > 60 && t.drill.pct < 85)) problems.push(`Tap drill ${th.label}: ${t.drill.pct.toFixed(0)}% thread is out of range.`);
    if (th.metric && Math.abs(t.drill.mm - (th.majMm - th.pm)) > 1e-9) problems.push(`Tap drill ${th.label}: not nominal − pitch.`);
    if (t.tighter && !(t.tighter.pct > t.drill.pct && t.tighter.pct <= 95)) problems.push(`Tap drill ${th.label}: tighter drill is wrong.`);
    if (t.looser && !(t.looser.pct < t.drill.pct && t.looser.pct >= 50)) problems.push(`Tap drill ${th.label}: looser drill is wrong.`);
  }
  if (M.tap(M.series("UNC")[1]).drill.name !== "#7") problems.push("Tap drill 1/4-20 should be #7.");
  const id = (q) => M.identify(q).map((h) => h.label);
  const cases = [
    [{ what: "bolt", dia: 0.494, pitch: 1 / 13 }, "1/2-13 UNC"],
    [{ what: "bolt", dia: 11.8 / 25.4, pitch: 1.75 / 25.4 }, "M12 × 1.75"],
    [{ what: "bolt", dia: 0.37, pitch: 1 / 24 }, "3/8-24 UNF"],
    [{ what: "bolt", dia: 1.12, pitch: 1 / 8 }, "1-1/8-8 UN"],
    [{ what: "hole", dia: 0.42, pitch: 1 / 13 }, "1/2-13 UNC"],
    [{ what: "hole", dia: 8.5 / 25.4, pitch: 1.5 / 25.4 }, "M10 × 1.5"],
  ];
  for (const [q, want] of cases) if (id(q)[0] !== want) problems.push(`Bolt Thread ID ${JSON.stringify(q)}: got ${id(q)[0]}, expected ${want}.`);
  const noPitch = id({ what: "bolt", dia: 0.494, pitch: null });
  if (!noPitch.includes("1/2-13 UNC") || !noPitch.includes("M12 × 1.75")) problems.push("Bolt Thread ID: a 0.494 in bolt should list both 1/2-13 and M12 × 1.75.");
  if (id({ what: "bolt", dia: 3, pitch: null }).length) problems.push("Bolt Thread ID: a 3 in bolt shouldn't match anything.");
  // clearance holes (ASME B18.2.8): spot values from the table, and every drill name must resolve
  const clr = (k, i) => M.clearance(M.series(k)[i]);
  const q = clr("UNC", 1);
  if (!q || q.close.name !== "17/64" || q.free.name !== "9/32") problems.push("Clearance 1/4: expected close 17/64, free 9/32.");
  const m12 = clr("M", 5);
  if (!m12 || m12.close.mm !== 13 || m12.free.mm !== 13.5) problems.push("Clearance M12: expected close 13, free 13.5 mm.");
  for (const k of ["UNC", "UNF", "UN8", "M", "MF"]) for (const th of M.series(k)) {
    const c = M.clearance(th);
    if (!c) { if (!["9/16", "M18", "M22", "M27", "M33"].includes(th.size)) problems.push(`Clearance: ${th.label} has no hole.`); continue; }
    if (!c.close || !c.free || !(c.close.in > th.maj && c.free.in > c.close.in)) problems.push(`Clearance: ${th.label} holes don't make sense.`);
  }
  // feed rate: 400 rpm x 4 inserts x 0.004 in = 6.4 in/min; and back again
  if (Math.abs(NP.mech.feedRate(400, 4, 0.004) - 6.4) > 1e-9) problems.push("Feed rate: 400 rpm x 4 x 0.004 should be 6.4 in/min.");
  if (Math.abs(NP.mech.chipLoad(6.4, 400, 4) - 0.004) > 1e-12) problems.push("Feed rate: chip load back-calculation is wrong.");
  const near = M.nearestDrills(0.201, ["fraction", "number", "letter", "metric"]);
  if (near[0].name !== "#7") problems.push("Drill Sizes: 0.201 in should find #7 first.");
}

// 12. JSEA (test): matrix matches the Reference page, CSV round-trip, PDF builds, required fields
{
  const R = NP.RISK, J = NP.jsea, D = NP.JSEA;
  const page = /<template id="ref-risk"[\s\S]*?<\/template>/.exec(html)?.[0] || "";
  for (let p = 0; p < 5; p++) {
    const row = new RegExp(`<tr><th>${R.prob[p]}</th>((?:<td class="r-\\w+">\\w+</td>){5})</tr>`).exec(page);
    const cells = row ? [...row[1].matchAll(/>(\w+)</g)].map((m) => m[1]) : [];
    if (cells.join() !== R.grid[p].join()) problems.push(`JSEA: matrix row "${R.prob[p]}" doesn't match the Reference → Risk Matrix page.`);
  }
  const flat = page.replace(/<br>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").toLowerCase();
  for (const t of [...R.probDef, ...R.consPeople.flatMap((x) => x.split("; ")), ...R.consEnv.flatMap((x) => x.split("; "))])
    if (!flat.includes(t.toLowerCase())) problems.push(`JSEA: definition "${t}" isn't on the Reference → Risk Matrix page.`);
  const keys = new Set();
  for (const [g, , items] of D.prompts) for (const [i] of items) { if (keys.has(`${g}.${i}`)) problems.push(`JSEA: prompt ${g}.${i} twice.`); keys.add(`${g}.${i}`); }

  const j = J.blank();
  Object.assign(j.admin, { dept: "FSE", customer: "Acme Mining, \"North\"", site: "Mine A, \"North\" pit", equip: "Apron feeder", equipId: "AF-2", jobNo: "W-1001", contact: "Lee, radio ch 4", from: "2026-12-14", to: "2026-12-16", date: "2026-12-14", task: "Replace pinion, 1-1/2″ bolts" });
  j.prep = { name: "Pat Lee", at: Date.UTC(2026, 11, 14, 15, 0) };
  j.permits = ["loto", "lift", "line"]; j.permitOther = ["Excavation", "", ""];
  j.access = ["msha", "twic"]; j.accessOther = ["Customer portal sign-up", ""];
  j.setup.muster = "Gate 3"; j.setup.barricades = "yes"; j.setup.simops = "no";
  j.groups = ["energy", "lift"]; j.prompts = ["energy.e120", "lift.crane", "lift.mine"];
  const s1 = J.newStep("Isolate & lock out"); s1.hz = ["energy.e120", "x:Wet floor, near drain"]; s1.ri = [3, 3]; s1.rr = [1, 1];
  s1.ctl = [{ t: "Wear gloves", tag: "PPE" }, { t: "Lock and try", tag: "Engineer" }, { t: "Spotter; radio ch 4", tag: "" }];
  const s2 = J.newStep("Rig & lift"); s2.detail = "Pinion, ~2 t"; s2.hz = ["lift.crane"]; s2.ri = [2, 4];
  j.steps = [s1, s2];
  j.crew = [{ k: "a", name: "Sam O'Neil", at: Date.UTC(2026, 11, 14, 15, 5) }, { k: "b", name: "Jo", at: null }];
  const csv = J.csv(j);
  const back = J.fromCsv(csv);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  if (!same(back.admin, { ...j.admin, date: J.today() })) problems.push("JSEA CSV: job fields don't round-trip.");
  if (back.prep.name !== "Pat Lee" || back.prep.at) problems.push("JSEA CSV: preparer name should come back unsigned.");
  if (!same(back.permits, j.permits) || back.permitOther[0] !== "Excavation") problems.push("JSEA CSV: permits don't round-trip.");
  if (!same(back.setup, j.setup)) problems.push("JSEA CSV: job setup doesn't round-trip.");
  if (!same(back.access, j.access) || !same(back.accessOther, j.accessOther)) problems.push("JSEA CSV: site access doesn't round-trip.");
  if (!J.norm({ admin: {} }).access || J.norm({ admin: {} }).accessOther.length !== 2) problems.push("JSEA: older JSEAs should get an empty site access list.");
  if (!same(J.copyOf(j).access, j.access)) problems.push("JSEA: Copy should keep site access.");
  if (!same(back.prompts, j.prompts) || !same(back.groups.sort(), ["energy", "lift"])) problems.push("JSEA CSV: hazard prompts don't round-trip.");
  if (!same(back.steps.map(({ id, ...x }) => ({ ...x, ctl: J.sortCtl(x.ctl) })), j.steps.map(({ id, ...x }) => ({ ...x, ctl: J.sortCtl(x.ctl) }))))
    problems.push("JSEA CSV: steps don't round-trip.");
  if (back.crew.length) problems.push("JSEA CSV: crew should not come back.");
  try { J.fromCsv("Rack & Pinion Survey\n"); problems.push("JSEA CSV: should refuse other CSVs."); } catch {}

  if (J.missing(j, { prep: { img: "x" } }).length) problems.push(`JSEA: complete JSEA reports missing: ${J.missing(j, { prep: 1 })}`);
  const m0 = J.missing(J.blank());
  for (const w of ["Department", "Customer", "Site", "Equipment", "Work starts (date)", "Task / project / activity", "Prepared by (name)", "At least one job step", "Prepared by: signature"])
    if (!m0.includes(w)) problems.push(`JSEA: blank JSEA should be missing "${w}".`);
  const old = J.norm({ admin: { dept: "FSE", site: "X", date: "2026-01-01", task: "T" } });
  if (old.admin.customer !== "" || old.admin.from !== "" || old.admin.date !== "2026-01-01") problems.push("JSEA: older JSEAs should get the new job fields, blank.");
  if (J.workDates({ from: "2026-12-16", to: "2026-12-18" }) !== "2026-12-16 to 2026-12-18" || J.workDates({ from: "2026-12-16", to: "2026-12-16" }) !== "2026-12-16") problems.push("JSEA: work dates read wrong.");
  if (!J.warnings({ ...j, admin: { ...j.admin, to: "2026-12-01" } }).some((w) => w.startsWith("Work ends before"))) problems.push("JSEA: work ending before it starts should be flagged.");
  if (J.rating([3, 3]).text !== "EXT (Likely × Major)") problems.push("JSEA: rating text is wrong.");
  const c = J.copyOf(j);
  if (c.prep.at || c.crew.length || c.steps.length !== 2 || c.admin.site !== j.admin.site) problems.push("JSEA: Copy should keep the job and steps, drop signatures and crew.");

  // Starter steps: valid types, unique names, 3+ hazards and controls each; suggestions and saved steps
  const names = new Set();
  for (const [ph, list] of D.stepLib) for (const st of list) {
    if (names.has(st.n.toLowerCase())) problems.push(`JSEA starter step "${st.n}" is listed twice.`);
    names.add(st.n.toLowerCase());
    if (st.n.length > 34) problems.push(`JSEA starter step "${st.n}" is too long for a chip (34 characters max).`);
    if (st.hz.length < 3 || st.ctl.length < 3) problems.push(`JSEA starter step "${st.n}" needs 3+ hazards and 3+ controls.`);
    for (const [t, tag] of st.ctl) if (!D.tags.includes(tag)) problems.push(`JSEA starter step "${st.n}": control "${t}" has an unknown type "${tag}".`);
    if (!st.eg) problems.push(`JSEA starter step "${st.n}" has no example detail.`);
  }
  if (names.size !== 28) problems.push(`JSEA: expected the 28 reviewed starter steps, found ${names.size}.`);
  const sc = J.newStep("Bump, jog or roll test");
  const st0 = J.starter(sc);
  if (st0.hz.length !== 5 || st0.ctl.length !== 5 || st0.eg !== "breaker barrel, check rotation") problems.push("JSEA: starter suggestions for Bump, jog or roll test are wrong.");
  sc.hz.push(st0.hz[0]); sc.ctl.push(st0.ctl[0]);
  if (J.starter(sc).hz.length !== 4 || J.starter(sc).ctl.length !== 4) problems.push("JSEA: starter suggestions should drop what the step already has.");
  const lib = { controls: [], steps: ["Old custom step"] };
  if (J.mine(lib)[0]?.n !== "Old custom step" || "steps" in lib) problems.push("JSEA: older saved step names should move to the new list.");
  sc.detail = "breaker barrel"; sc.ri = [2, 2]; sc.rr = [1, 1];
  J.saveMine(lib, sc);
  const back2 = J.stepFrom(lib, "bump, jog or roll test", true);
  if (back2.hz.length !== 1 || back2.ctl.length !== 1 || back2.detail || back2.ri || back2.rr) problems.push("JSEA: a saved step should come back with hazards and controls only (no detail, no ratings).");
  J.saveMine(lib, { ...sc, hz: [] });
  if (J.mine(lib).length !== 2 || J.findMine(lib, "Bump, jog or roll test").hz.length) problems.push("JSEA: saving a step again should replace it, not add a copy.");
  J.learnStep(lib, "Crane or hoist lift"); J.learnStep(lib, "Change belt scraper");
  if (J.mine(lib).length !== 3) problems.push("JSEA: typed step names are remembered once; starter names aren't.");
  if (J.learnCtl || J.suggest) problems.push("JSEA: \"From your list\" was removed; learnCtl/suggest should be gone.");
  // Changed after signing: names of people who signed before the last content edit
  const cj = J.blank(); cj.prep = { name: "A", at: 100 }; cj.crew = [{ k: "a", name: "B", at: 200 }, { k: "b", name: "C", at: 400 }];
  cj.editedAt = 300;
  if (J.signedBefore(cj).join() !== "A,B") problems.push("JSEA: changed-after-signing should name only those who signed before the edit.");
  cj.editedAt = 0;
  if (J.signedBefore(cj).length) problems.push("JSEA: no edit after signing should give no note.");
  // Link test (before remote review): a link checks out intact; a short or changed one doesn't
  {
    const L = NP.linkTest, u = L.url("https://x/", 4000), h = u.split("#")[1];
    if (!L.check(h).ok) problems.push("Link test: an intact link should pass.");
    const changed = h.slice(0, -1) + (h.endsWith("A") ? "B" : "A");
    if (L.check(h.slice(0, -10)).ok || L.check(changed).ok || L.check("lt/4000/zz").ok) problems.push("Link test: a damaged link should fail.");
    if (L.data(4000) !== L.data(4000) || L.data(24000).length !== 24000) problems.push("Link test: test data should be the same every time.");
  }
  // Remote review: link out, sign, link back
  {
    const Lk = NP.jseaLink;
    const rj = J.blank(); Object.assign(rj.admin, { dept: "FSE", customer: "Acme", site: "North pit", equip: "Feeder", from: "2026-12-16", task: "Pinion" });
    rj.prep = { name: "Pat", at: 100 }; rj.access = ["twic"];
    const r1 = J.newStep("Crane or hoist lift"); r1.hz = ["lift.crane", "x:Soft ground"]; r1.ctl = [{ t: "Mats", tag: "Engineer" }]; r1.ri = [3, 3]; r1.rr = [1, 2];
    rj.steps = [r1, J.newStep("Pull parts")];
    const strokes = [[10, 20, 5, 5, 5, -5], [100, 100, 0, 10]];
    if (JSON.stringify(J.strokePts(strokes[0])) !== "[[10,20],[15,25],[20,20]]") problems.push("Review: signature strokes unpack wrong.");
    const req = Lk.request(rj, { prep: { strokes } });
    const packed = await Lk.pack(req);
    if (packed[0] !== "z") problems.push("Review: links should be compressed.");
    const back = await Lk.unpack(packed);
    const seen = Lk.fromRequest(back);
    if (Lk.fp(seen) !== Lk.fp(rj)) problems.push("Review: the reviewer's copy should match the sender's (fingerprint).");
    if (seen.crew.length || JSON.stringify(back.sig) !== JSON.stringify(strokes)) problems.push("Review: the link carries the JSEA and the preparer's signature, no crew.");
    try { await Lk.unpack("z" + packed.slice(1, -20)); problems.push("Review: a cut-short link should be refused."); } catch {}
    const rep = Lk.reply(back, " Dana ", "Add a spotter", strokes);
    const rlink = "https://hnatkowicz.github.io/navpoint-mobile/#rs/" + (await Lk.pack(rep));
    const data = rlink.split("#rs/")[1];
    const safe = "https://nam12.safelinks.protection.outlook.com/?url=" + encodeURIComponent(rlink) + "&data=05%7C02%7Cx&reserved=0";
    const gm = "https://www.google.com/url?q=" + encodeURIComponent(encodeURIComponent(rlink)) + "&sa=D";
    for (const [label, t] of [["bare link", rlink], ["whole email", `Dana signed…\n\nTo add it…\n\n${rlink}\n`], ["Outlook Safe Links", safe], ["Gmail redirect", gm]])
      if (Lk.findReply(t)?.data !== data) problems.push(`Review: a pasted reply should be found in a ${label}.`);
    if (!Lk.findReply("https://x/#r/" + packed.slice(0, 40))?.request || Lk.findReply("hello")) problems.push("Review: a pasted request or junk should not count as a reply.");
    if (Lk.judge(rj, rep).state !== "match") problems.push("Review: an unchanged JSEA should match the reply.");
    const st1 = Lk.apply(rj, rep);
    if (!st1 || rj.rev.name !== "Dana" || !rj.rev.remote || rj.rev.stale || rj.rev.note !== "Add a spotter") problems.push("Review: adding a reply should sign the reviewer, remotely, with comments.");
    if (Lk.judge(rj, rep).state !== "done") problems.push("Review: the same reply twice should say already added.");
    rj.sent = { at: 50, fp: req.fp, ver: 0, base: J.snapshot(rj) };
    r1.ctl.push({ t: "Spotter", tag: "Admin" });
    const rep2 = Lk.reply(back, "Dana", "Looks good now", strokes); rep2.at = 999;
    const jd = Lk.judge(rj, rep2);
    if (jd.state !== "changed" || !jd.lines || !jd.lines[0].includes("added control: Spotter")) problems.push("Review: changes after sending should be listed: " + JSON.stringify(jd));
    Lk.apply(rj, rep2);
    if (!rj.rev.stale || !J.signedBefore(rj).includes("Dana")) problems.push("Review: a signature on an earlier version should be flagged as changed after signing.");
    const note = Lk.reply(back, "Lee", "Not yet: add a lift plan", null);
    const rj2 = J.blank();
    if (Lk.apply(rj2, note) || rj2.rev.at || rj2.rev.note !== "Not yet: add a lift plan") problems.push("Review: comments without signing shouldn't sign.");
    const txt = Buffer.from(J.pdf(rj, { rev: { strokes } }, { footNote: "Review copy" })).toString("latin1");
    for (const w of ["Signed \\(remote\\)", "Reviewer's comments", "Review copy", " m\n", " l\nS"]) if (!txt.includes(w)) problems.push(`Review: PDF should include ${JSON.stringify(w)}.`);
    // A different reviewer: the one before stays in the history, with their name
    const rj3 = J.blank(); rj3.rev = { name: "Dana Ruiz", at: 500, ver: 0, remote: true };
    rj3.amend = [{ n: 1, at: 600, by: "Pat", why: "x", changes: [], steps: [] }];
    Lk.apply(rj3, { ...Lk.reply({ id: rj3.id, fp: "f", ver: 1, sentAt: 1 }, "Lee Chen", "", strokes), at: 700 });
    if (rj3.rev.name !== "Lee Chen" || rj3.rev.at !== 700 || rj3.rev.prev?.[0]?.name !== "Dana Ruiz" || !rj3.rev.prev[0].other) problems.push("Review: a reply from a new reviewer should keep the earlier one in the history: " + JSON.stringify(rj3.rev));
    const t3 = Buffer.from(J.pdf(rj3, {})).toString("latin1");
    if (!t3.includes("Before: original Dana Ruiz")) problems.push("Review: the PDF history should name an earlier, different reviewer.");
    Lk.apply(rj3, { ...Lk.reply({ id: rj3.id, fp: "f", ver: 1, sentAt: 2 }, "lee chen ", "", strokes), at: 800 });
    if (rj3.rev.prev.length !== 1 || rj3.rev.at !== 800) problems.push("Review: the same reviewer signing the same version again should replace, not add history.");
    Lk.apply(rj3, Lk.reply({ id: rj3.id, fp: "f", ver: 1, sentAt: 3 }, "Kim", "One question", null));
    if (rj3.rev.name !== "lee chen" || rj3.rev.noteBy !== "Kim" || !Buffer.from(J.pdf(rj3, {})).toString("latin1").includes("Comments from Kim")) problems.push("Review: comments from someone else shouldn't rename the signed reviewer: " + JSON.stringify(rj3.rev).slice(0, 200));
    // Taking over on the Sign page, then cancelling the amendment, puts the earlier reviewer back
    const rj4 = J.blank(); rj4.status = "submitted"; rj4.rev = { name: "Dana", at: 500, ver: 0 };
    J.startAmend(rj4, "why", "Pat");
    rj4.rev.prev = [J.prevEntry(rj4.rev, true)]; Object.assign(rj4.rev, { name: "", at: null, ver: 1 });
    J.cancelAmend(rj4);
    if (rj4.rev.name !== "Dana" || rj4.rev.at !== 500 || rj4.rev.prev) problems.push("Review: cancelling the amendment should undo a reviewer takeover.");
  }
  // A long amendment change wraps onto separate lines (not drawn on top of each other)
  {
    const lj = J.blank(); lj.status = "submitted";
    lj.amend = [{ n: 1, at: 6, by: "Pat", why: "Missing risks", changes: ["Hazard prompts added: " + Array.from({ length: 12 }, (_, i) => `Long prompt number ${i + 1} about something`).join("; "), "Task: Replace cover"], steps: [] }];
    const t = Buffer.from(J.pdf(lj, {})).toString("latin1");
    const at = [...t.matchAll(/\/F1 8\.5 Tf [^\n]*? rg ([\d.]+) ([\d.]+) Td/g)].map((m) => m[1] + "," + m[2]);
    if (new Set(at).size !== at.length) problems.push("PDF: wrapped amendment lines are drawn on top of each other.");
    if (!t.includes("Long prompt number 12")) problems.push("PDF: a long amendment line lost its end.");
  }
  // Crew sign-on stays open after submission, until Close out
  {
    const cj = J.blank();
    if (J.crewOpen(cj)) problems.push("JSEA: a draft isn't in crew sign-on.");
    cj.status = "submitted";
    if (!J.crewOpen(cj)) problems.push("JSEA: crew sign-on should stay open after submission.");
    cj.closedAt = 5;
    if (J.crewOpen(cj)) problems.push("JSEA: Close out should end crew sign-on.");
    if (J.copyOf(cj).closedAt) problems.push("JSEA: a copy shouldn't be closed out.");
  }
  // Review reminder on the Share page (a note, never a block)
  {
    const q = J.blank();
    if (J.reviewNote(q) !== "Not reviewed yet: no reviewer signature.") problems.push("JSEA: an unreviewed JSEA should say so.");
    q.rev = { name: "Kim", at: null, note: "Add a spotter", noteBy: "Kim" };
    if (!J.reviewNote(q).includes("sent comments and hasn't signed")) problems.push("JSEA: comments without a signature should say so.");
    q.rev = { name: "Dana", at: 5, ver: 0 };
    if (J.reviewNote(q)) problems.push("JSEA: a reviewed JSEA needs no review note.");
    q.amend = [{ n: 1, at: 6, by: "Pat", why: "x", changes: [], steps: [] }];
    if (J.reviewNote(q) !== "Dana hasn't signed Amendment 1 yet.") problems.push("JSEA: an amendment the reviewer hasn't signed should say so: " + J.reviewNote(q));
  }
  // Amendments: changes after submission
  {
    const aj = J.blank(); Object.assign(aj.admin, { dept: "FSE", customer: "Acme", site: "North pit", equip: "Shovel", from: "2026-12-16", date: "2026-12-15", task: "Swing pinion" });
    aj.prep = { name: "Pat", at: 100 }; aj.crew = [{ k: "a", name: "Sam", at: 200 }, { k: "b", name: "Jo", at: 300 }];
    const st = J.newStep("Crane or hoist lift"); st.hz = ["lift.crane"]; st.ctl = [{ t: "Exclusion zone", tag: "Admin" }]; st.rr = [1, 1];
    const st2 = J.newStep("Pull parts"); aj.steps = [st, st2]; aj.status = "submitted";
    if (J.ver(aj) !== 0 || J.amending(aj)) problems.push("JSEA: a new JSEA has no amendment.");
    J.startAmend(aj, "Ground soft", "Pat");
    if (!J.amending(aj) || J.ver(aj) !== 1 || aj.status === "submitted") problems.push("JSEA: Start amendment should reopen the JSEA as Amendment 1.");
    if (!J.canCancel(aj)) problems.push("JSEA: an amendment with no changes and no signatures can be cancelled.");
    if (J.toResign(aj).map((p) => p.name).join() !== "Pat,Sam,Jo") problems.push("JSEA: everyone who signed the original should need to sign the amendment.");
    if (J.missing(aj, {}).includes("Prepared by: signature")) problems.push("JSEA: the preparer's original signature should still count during an amendment.");
    if (!J.fileBase(aj).endsWith("_A1")) problems.push("JSEA: the amended file name should end in _A1.");
    st.hz.push("x:Soft ground"); st.ctl.push({ t: "Crane mats under outriggers", tag: "Engineer" }); st.rr = [2, 2];
    aj.steps.push(J.newStep("Relocate crane")); aj.setup.muster = "Gate 4";
    const d = J.changes(aj, aj.amend[0]);
    const want = ["Muster point: Gate 4", "Step 1 (Crane or hoist lift): added hazard: Soft ground; added control: Crane mats under outriggers [Engineer]; residual risk LOW → MED", "Step 3 (Relocate crane): new step"];
    if (JSON.stringify(d.lines) !== JSON.stringify(want)) problems.push("JSEA: amendment changes listed wrong: " + JSON.stringify(d.lines));
    if (d.steps.length !== 2 || d.steps.includes(st2.id)) problems.push("JSEA: only changed steps should be marked.");
    if (J.canCancel(aj)) problems.push("JSEA: an amendment with changes can't be cancelled.");
    aj.crew[1].left = 1;
    Object.assign(aj.prep, { prev: [{ ver: 0, at: 100 }], at: 500, ver: 1 });
    if (J.toResign(aj).map((p) => p.name).join() !== "Sam") problems.push("JSEA: re-signed and left-the-job people shouldn't need to sign.");
    aj.editedAt = 600;
    if (J.signedBefore(aj).join() !== "Pat") problems.push("JSEA: changed-after-signing should count only signatures on this amendment.");
    J.closeAmend(aj); aj.status = "submitted";
    if (aj.amend[0].base || aj.amend[0].changes.length !== 3) problems.push("JSEA: submitting should freeze the change list.");
    const txt = Buffer.from(J.pdf(aj, {}, { now: Date.UTC(2026, 11, 16) })).toString("latin1");
    for (const w of ["Amendment 1", "Why: Ground soft", "(A1)", "Crane mats under outriggers [Engineer]", "Left the job before Amendment 1", "Not yet signed Amendment 1", "Before: original"])
      if (!txt.includes(w)) problems.push(`JSEA: amended PDF should include "${w}".`);
    if (J.copyOf(aj).amend) problems.push("JSEA: Copy should start without amendments.");
  }

  // Prompt reminder: a prompt is covered when it's on a step or checked off on Review
  const pj = J.blank(); pj.prompts = ["people.alone", "lift.crane", "noise.x"].slice(0, 2);
  const ps = J.newStep("Crane or hoist lift"); ps.hz = ["lift.crane"]; pj.steps = [ps];
  if (J.uncovered(pj).join() !== "people.alone") problems.push("JSEA: prompt reminder should list only prompts not on a step.");
  pj.pchk = ["people.alone"];
  if (J.uncovered(pj).length || J.warnings(pj).some((w) => w.includes("prompt"))) problems.push("JSEA: a prompt checked off on Review should stop the reminder.");
  if (J.copyOf(pj).pchk.length) problems.push("JSEA: Copy should start the prompt check-offs blank.");
  if (J.starterAll(J.newStep("Pull parts")).hz.length !== 4) problems.push("JSEA: the card should list all of a starter step's hazards.");

  // 1x1 white JPEG as a signature
  const jpg = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";
  const big = JSON.parse(JSON.stringify(j));
  for (let i = 0; i < 25; i++) big.steps.push({ ...s1, id: "x" + i, act: "Step with a much longer activity name " + i });
  for (const [label, doc, sg] of [["one page", j, { prep: { img: jpg, w: 1, h: 1 }, crew_a: { img: jpg, w: 1, h: 1 } }], ["many pages", big, {}]]) {
    const bytes = J.pdf(doc, sg, { now: Date.UTC(2026, 11, 14) });
    const txt = Buffer.from(bytes).toString("latin1");
    if (!txt.startsWith("%PDF-1.4") || !txt.trimEnd().endsWith("%%EOF")) problems.push(`JSEA PDF (${label}): not a PDF.`);
    if (/NaN|undefined|null/.test(txt)) problems.push(`JSEA PDF (${label}): has NaN/undefined/null in it.`);
    const xref = +/startxref\n(\d+)/.exec(txt)[1];
    if (!txt.slice(xref).startsWith("xref")) problems.push(`JSEA PDF (${label}): cross-reference offset is wrong.`);
    const offs = txt.slice(xref).split("\n").filter((l) => / n $/.test(l)).map((l) => +l.slice(0, 10));
    offs.forEach((off, i) => { if (!txt.slice(off).startsWith(`${i + 1} 0 obj`)) problems.push(`JSEA PDF (${label}): object ${i + 1} offset is wrong.`); });
    const pages = +/\/Count (\d+)/.exec(txt)[1];
    if (label === "many pages" && pages < 2) problems.push("JSEA PDF: 27 steps should run past one page.");
    if (!txt.includes(`Page ${pages} of ${pages}`)) problems.push(`JSEA PDF (${label}): page numbers are wrong.`);
    if (!txt.includes("TEST: not an approved company record")) problems.push(`JSEA PDF (${label}): TEST banner missing.`);
    if (label === "one page" && !txt.includes("/DCTDecode")) problems.push("JSEA PDF: signature image missing.");
  }
  if (J.pdfText(J.pdfText("a — b • c")) !== J.pdfText("a — b • c")) problems.push("JSEA PDF: text cleanup run twice changes dashes or bullets.");
  if (J.pdfText("1-1/2″ ≥ 3 → ✓ café — ok") !== '1-1/2" >= 3 -> v café \u0097 ok') problems.push(`JSEA PDF: text cleanup is wrong (${J.pdfText("1-1/2″ ≥ 3 → ✓ café — ok")}).`);
}

if (problems.length) {
  console.error(`✖ ${problems.length} problem(s):\n  - ` + problems.join("\n  - "));
  process.exit(1);
}
console.log(`✔ All checks passed (v${NP.CHANGELOG[0].v}, ${templates.size} pages, ${listed.length} offline files).`);
