// Pre-release sanity check. Run from the project folder:   node scripts/check.mjs
// Also runs automatically on GitHub (see .github/workflows/check.yml).
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const problems = [];

// Load data.js and tools.js the way the browser would
const ctx = { window: {}, document: { getElementById: () => null }, console };
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ["js/data.js", "js/shapes.js", "js/lib.js", "js/tools.js"]) vm.runInContext(read(f), ctx, { filename: f });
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

if (problems.length) {
  console.error(`✖ ${problems.length} problem(s):\n  - ` + problems.join("\n  - "));
  process.exit(1);
}
console.log(`✔ All checks passed (v${NP.CHANGELOG[0].v}, ${templates.size} pages, ${listed.length} offline files).`);
