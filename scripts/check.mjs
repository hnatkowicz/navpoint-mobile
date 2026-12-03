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
for (const f of ["js/data.js", "js/lib.js", "js/tools.js"]) vm.runInContext(read(f), ctx, { filename: f });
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

if (problems.length) {
  console.error(`✖ ${problems.length} problem(s):\n  - ` + problems.join("\n  - "));
  process.exit(1);
}
console.log(`✔ All checks passed (v${NP.CHANGELOG[0].v}, ${templates.size} pages, ${listed.length} offline files).`);
