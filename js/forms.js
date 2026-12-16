/* =====================================================================
   NavPoint Mobile — Forms: Rack & Pinion Survey
   Readings stay on the phone (localStorage) until the user taps Copy or
   Share. Nothing is sent by the app.
   NP.rack holds the pure logic (tested by scripts/check.mjs);
   NP.tools["form-rack"] is the screen.
   ===================================================================== */

window.NP = window.NP || {};

NP.rack = {
  STORE: "np_rack_v1",
  FIELDS: [["bl", "Backlash"], ["rt", "Root"], ["oh", "Rack overhang"]],
  SIDES: [["in", "Ingo"], ["out", "Outgo"]],
  FLAG_IN: 0.0625,          // overhang check: flag In + Out more than 1/16" from the typical value

  BAND: [0.15, 0.35],   // default backlash band (in); the user can change or clear it in Setup
  /** The backlash band for a survey: {lo, hi}, or null when cleared. Older surveys without one get the defaults. */
  band(st) {
    const lo = st.blLo === undefined ? NP.rack.BAND[0] : st.blLo, hi = st.blHi === undefined ? NP.rack.BAND[1] : st.blHi;
    return lo != null && hi != null && hi > lo ? { lo, hi } : null;
  },
  key: (mesh, f, side) => `${mesh}.${f}.${side}`,

  /** Planned angles: 0, step, 2·step … and always the end angle. */
  plan(end, step) {
    const out = [];
    for (let a = 0; a < end; a += step) out.push(a);
    out.push(end);
    return out;
  },

  /** Stored text -> number (inches), "NR", or null (blank). "0425" = 0.425, "-060" = -0.060 */
  value(raw) {
    if (raw == null || raw === "" || raw === "-") return null;
    if (raw === "NR") return "NR";
    const neg = raw.startsWith("-"), digits = raw.replace(/\D/g, "");
    if (!digits) return null;
    return (neg ? -1 : 1) * Number(digits) / 1000;
  },

  inch: (v) => (v === "NR" ? "NR" : v == null ? "" : v.toFixed(3)),

  newSurvey(setup) {
    return {
      setup,
      pages: NP.rack.plan(setup.end, setup.step).map((a) => ({ planned: a, angle: a, skip: false, note: "", v: {} })),
      cur: 0,
      started: true,
    };
  },

  /** Readings for one page and mesh: { bl: {in, out}, rt: {...}, oh: {...} } (numbers, "NR" or null). */
  readings(page, mesh) {
    const r = {};
    for (const [f] of NP.rack.FIELDS) {
      r[f] = {};
      for (const [s] of NP.rack.SIDES) r[f][s] = page.skip ? "NR" : NP.rack.value(page.v[NP.rack.key(mesh, f, s)]);
    }
    return r;
  },

  /** Quiet warnings about a page's angle (never blocks). */
  angleWarnings(pages, i) {
    const p = pages[i], w = [];
    if (p.angle == null) return ["No angle entered."];
    const prev = pages.slice(0, i).reverse().find((q) => q.angle != null);
    if (prev && p.angle < prev.angle) w.push(`${p.angle}° is below the last page (${prev.angle}°).`);
    if (pages.some((q, j) => j !== i && q.angle === p.angle)) w.push(`${p.angle}° is used on another page too.`);
    return w;
  },

  stats(nums) {
    if (!nums.length) return null;
    const min = Math.min(...nums), max = Math.max(...nums);
    return { n: nums.length, min, max, avg: nums.reduce((a, b) => a + b, 0) / nums.length };
  },

  median(nums) {
    const s = [...nums].sort((a, b) => a - b), m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  },

  /** Summary per mesh: column stats, In − Out, pinion position, overhang check. */
  summary(state) {
    const R = NP.rack, out = [];
    let blank = 0;
    for (let m = 1; m <= state.setup.meshes; m++) {
      const cols = {}, diff = { bl: [], rt: [] }, shift = [], shiftAt = [], sums = [], blAll = [];
      for (const [f] of R.FIELDS) for (const [s] of R.SIDES) cols[`${f}.${s}`] = [];
      for (const p of state.pages) {
        const r = R.readings(p, m);
        for (const [f] of R.FIELDS) for (const [s] of R.SIDES) {
          const v = r[f][s];
          if (typeof v === "number") cols[`${f}.${s}`].push(v);
          else if (v == null) blank++;
        }
        const num = (v) => typeof v === "number";
        for (const [s, sname] of R.SIDES) if (num(r.bl[s])) blAll.push({ angle: p.angle, side: sname, v: r.bl[s] });
        for (const f of ["bl", "rt"]) if (num(r[f].in) && num(r[f].out)) diff[f].push(r[f].in - r[f].out);
        if (num(r.oh.in) && num(r.oh.out)) {
          shift.push((r.oh.in - r.oh.out) / 2);
          shiftAt.push({ angle: p.angle, s: (r.oh.in - r.oh.out) / 2 });
          sums.push({ angle: p.angle, sum: r.oh.in + r.oh.out });
        }
      }
      const columns = [];
      for (const [f, fname] of R.FIELDS) for (const [s, sname] of R.SIDES) columns.push({ label: `${fname} ${sname}`, n: 0, ...R.stats(cols[`${f}.${s}`]) });
      let check = null;
      if (sums.length >= 3) {
        const typical = R.median(sums.map((x) => x.sum));
        check = { typical, flagged: sums.filter((x) => Math.abs(x.sum - typical) > R.FLAG_IN) };
      }
      const b = R.band(state.setup);
      const band = b && { ...b, n: blAll.length, below: blAll.filter((x) => x.v < b.lo - 1e-9), above: blAll.filter((x) => x.v > b.hi + 1e-9) };
      out.push({
        mesh: m, columns, band,
        blDiff: R.stats(diff.bl), rtDiff: R.stats(diff.rt),
        shift: R.stats(shift), shiftAt, rootDiffs: diff.rt, check, checkCount: sums.length,
      });
    }
    return { meshes: out, blank };
  },

  /** "Pinion sits 1.000 in toward Outgo of rack center" (positive shift = toward Outgo). */
  positionText(shift) {
    if (!shift) return "Not enough overhang readings.";
    const a = shift.avg;
    if (Math.abs(a) < 0.0005) return "Pinion is centered on the rack.";
    return `Pinion sits ${Math.abs(a).toFixed(3)} in toward ${a > 0 ? "Outgo" : "Ingo"} of rack center`;
  },

  meshName(setup, m) {
    const start = setup.mesh1, other = start === "Ingo" ? "Outgo" : "Ingo";
    if (m === 1) return `Mesh 1 (${start} end)`;
    if (m === setup.meshes) return `Mesh ${m} (${other} end)`;
    return `Mesh ${m}`;
  },

  csv(state) {
    const R = NP.rack, st = state.setup;
    const q = (x) => {
      const s = String(x ?? "");
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const line = (...cells) => cells.map(q).join(",");
    const L = [
      "Rack & Pinion Survey",
      line("Equipment", st.equip), line("Date", st.date), line("Initials", st.initials),
      line("0° reference", st.zero), line("Rotation", `${st.dir}, seen from the Ingo end`),
      line("Mesh 1 at", `${st.mesh1} end`), line("Meshes", st.meshes),
      line("Pinion width (in)", st.width ?? ""), line("Pressure angle (deg)", st.pa ?? ""),
      line("Backlash band low (in)", R.band(st) ? R.band(st).lo.toFixed(3) : ""), line("Backlash band high (in)", R.band(st) ? R.band(st).hi.toFixed(3) : ""),
      line("Condition", st.cond), line("Note", st.note), line("Units", "inches; NR = no reading"),
      "",
      line("Planned", "Angle", "Mesh", "Backlash In", "Backlash Out", "Root In", "Root Out", "Overhang In", "Overhang Out", "Note"),
    ];
    for (const p of state.pages) {
      const note = [p.skip ? "Angle skipped" : "", p.planned == null ? "Added stop" : "", p.note].filter(Boolean).join("; ");
      for (let m = 1; m <= st.meshes; m++) {
        const r = R.readings(p, m);
        L.push(line(p.planned ?? "", p.angle ?? "", m, R.inch(r.bl.in), R.inch(r.bl.out), R.inch(r.rt.in), R.inch(r.rt.out), R.inch(r.oh.in), R.inch(r.oh.out), note));
      }
    }
    const sum = R.summary(state);
    L.push("", "Summary", line("Mesh", "Item", "Count", "Min", "Max", "Average"));
    const row = (m, label, s) => L.push(line(m, label, s ? s.n : 0, s ? s.min.toFixed(3) : "", s ? s.max.toFixed(3) : "", s ? s.avg.toFixed(3) : ""));
    for (const ms of sum.meshes) {
      for (const c of ms.columns) row(ms.mesh, c.label, c.n ? c : null);
      row(ms.mesh, "Backlash In - Out", ms.blDiff);
      row(ms.mesh, "Root In - Out", ms.rtDiff);
      L.push(line(ms.mesh, "Backlash band", "", "", "", R.bandText(ms)));
      L.push(line(ms.mesh, "Pinion position", "", "", "", R.positionText(ms.shift)));
      L.push(line(ms.mesh, "Pinion position range", "", "", "", R.rangeText(ms)));
      L.push(line(ms.mesh, "Tilt consistency", "", "", "", R.tiltText(ms)));
      L.push(line(ms.mesh, "Overhang check", "", "", "", R.checkText(ms)));
    }
    if (sum.blank) L.push("", line("Blank readings", sum.blank));
    return L.join("\r\n") + "\r\n";
  },

  /** How far the pinion position moves as the drum turns. Shift + = toward Outgo. */
  bandText(ms) {
    const b = ms.band;
    if (!b) return "No band set";
    const rng = `${b.lo.toFixed(3)}–${b.hi.toFixed(3)} in`;
    if (!b.n) return `No backlash readings (band ${rng})`;
    const out = b.below.length + b.above.length;
    if (!out) return `All ${b.n} readings inside ${rng}`;
    const list = (xs) => {
      const t = xs.slice(0, 8).map((x) => `${x.angle}° ${x.side} (${x.v.toFixed(3)})`).join(", ");
      return xs.length > 8 ? `${t} and ${xs.length - 8} more` : t;
    };
    const parts = [];
    if (b.below.length) parts.push(`below at ${list(b.below)}`);
    if (b.above.length) parts.push(`above at ${list(b.above)}`);
    return `${out} of ${b.n} readings outside ${rng}: ${parts.join("; ")}`;
  },

  rangeText(ms) {
    const at = ms.shiftAt;
    if (at.length < 2) return "Needs 2 or more stations with both overhang readings.";
    const side = (x) => (x > 0 ? "Outgo" : "Ingo");
    const far = at.reduce((a, b) => (Math.abs(b.s) > Math.abs(a.s) ? b : a));
    if (Math.abs(far.s) < 0.0005) return "Centered at every angle.";
    const vals = at.map((x) => x.s), lo = Math.min(...vals), hi = Math.max(...vals);
    const farText = `farthest from center at ${far.angle}°`;
    if (lo >= -0.0005 || hi <= 0.0005) {   // all on one side (or centered)
      const a = vals.map(Math.abs);
      return `${Math.min(...a).toFixed(3)} to ${Math.max(...a).toFixed(3)} in toward ${side(far.s)}; ${farText}`;
    }
    return `${(-lo).toFixed(3)} in toward Ingo to ${hi.toFixed(3)} in toward Outgo; ${farText} (${Math.abs(far.s).toFixed(3)} toward ${side(far.s)})`;
  },

  /** Which side has the larger root clearance, angle by angle (In − Out < 0 = Outgo larger). */
  tiltText(ms) {
    const d = ms.rootDiffs, n = d.length;
    if (!n) return "Needs Ingo and Outgo root readings.";
    const out = d.filter((x) => x < -0.0005).length, inn = d.filter((x) => x > 0.0005).length, eq = n - out - inn;
    if (out === n) return `Root larger on the Outgo side at ${n} of ${n} angles`;
    if (inn === n) return `Root larger on the Ingo side at ${n} of ${n} angles`;
    return `Root larger on Outgo at ${out}, on Ingo at ${inn}${eq ? `, equal at ${eq}` : ""}, of ${n} angles`;
  },

  checkText(ms) {
    if (!ms.check) return "Needs 3 or more stations with both overhang readings.";
    const t = `In + Out typically ${ms.check.typical.toFixed(3)} in`;
    if (!ms.check.flagged.length) return `${t}; all stations agree.`;
    return `${t}; check ${ms.check.flagged.map((x) => `${x.angle}° (${x.sum.toFixed(3)})`).join(", ")}`;
  },
};

/* ---------- Shared by the survey screen and the "Open a survey" viewer ---------- */
Object.assign(NP.rack, {
  esc: (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]),

  summaryHtml(state) {
    const R = NP.rack, esc = R.esc, sum = R.summary(state), st = state.setup;
    const cells = (s) => (s && s.n ? `<td>${s.n}</td><td>${s.min.toFixed(3)}</td><td>${s.max.toFixed(3)}</td><td>${s.avg.toFixed(3)}</td>` : "<td>0</td><td></td><td></td><td></td>");
    let html = sum.blank ? `<p class="error">${sum.blank} reading${sum.blank > 1 ? "s are" : " is"} still blank (not NR).</p>` : "";
    for (const ms of sum.meshes) {
      html += `<h3>${esc(R.meshName(st, ms.mesh))}</h3><div class="table-wrap"><table class="np-table compact"><thead><tr><th></th><th>n</th><th>Min</th><th>Max</th><th>Avg</th></tr></thead><tbody>`;
      for (const c of ms.columns) html += `<tr><td>${c.label}</td>${cells(c)}</tr>`;
      html += `<tr><td>Backlash In − Out</td>${cells(ms.blDiff)}</tr><tr><td>Root In − Out</td>${cells(ms.rtDiff)}</tr></tbody></table></div>`;
      const outBand = ms.band && ms.band.below.length + ms.band.above.length;
      html += `<p${outBand ? ' class="rp-flag"' : ""}><strong>Backlash band:</strong> ${esc(R.bandText(ms))}.</p>`;
      html += `<p><strong>Pinion position:</strong> ${esc(R.positionText(ms.shift))}.</p>`;
      html += `<p><strong>Position range:</strong> ${esc(R.rangeText(ms))}.</p>`;
      html += `<p><strong>Tilt consistency:</strong> ${esc(R.tiltText(ms))}.</p>`;
      const flagged = ms.check && ms.check.flagged.length;
      html += `<p${flagged ? ' class="rp-flag"' : ""}><strong>Overhang check:</strong> ${esc(R.checkText(ms))}${flagged ? ". Probable misread, or the rack width changes there." : ""}</p>`;
    }
    return html;
  },

  /** Read CSV text into rows of cells (handles quotes, commas, CRLF). */
  csvRows(text) {
    const rows = [];
    let row = [], cell = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') q = false;
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ",") { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows;
  },

  /** A CSV made by this app -> a survey. Throws a plain message for anything else. */
  fromCsv(text) {
    const R = NP.rack, rows = R.csvRows(String(text || "").replace(/^﻿/, "").trim());
    if (!rows.length || rows[0][0].trim() !== "Rack & Pinion Survey")
      throw "That isn't a NavPoint Rack & Pinion Survey CSV (the first line should read \"Rack & Pinion Survey\").";
    const head = {};
    let i = 1;
    for (; i < rows.length && rows[i][0] !== "Planned"; i++) if (rows[i][0]) head[rows[i][0]] = rows[i][1] ?? "";
    const cols = rows[i] || [];
    if (cols.join(",") !== "Planned,Angle,Mesh,Backlash In,Backlash Out,Root In,Root Out,Overhang In,Overhang Out,Note")
      throw "The readings table is missing or changed. Open the CSV exactly as NavPoint shared it (not re-saved from Excel).";
    const raw = (s) => {
      s = (s || "").trim();
      if (s === "" || s === "NR") return s;
      const v = Number(s);
      if (!Number.isFinite(v)) throw `Can't read the value "${s}".`;
      return (v < 0 ? "-" : "") + String(Math.round(Math.abs(v) * 1000)).padStart(3, "0");
    };
    const num = (s) => (s === "" || s == null ? null : Number(s));
    const pages = [];
    let meshes = 0;
    for (i++; i < rows.length; i++) {
      const r = rows[i];
      if (!r[0] && !r[1] && !r[2]) break;            // blank line before the summary
      const m = Number(r[2]);
      if (!(m >= 1 && m <= 4)) throw `Row ${i + 1}: mesh "${r[2]}" isn't 1–4.`;
      meshes = Math.max(meshes, m);
      if (m === 1 || !pages.length) {
        const parts = (r[9] || "").split("; ");
        pages.push({
          planned: num(r[0]), angle: num(r[1]), skip: parts.includes("Angle skipped"),
          note: parts.filter((p) => p !== "Angle skipped" && p !== "Added stop").join("; "), v: {},
        });
      }
      const p = pages[pages.length - 1];
      ["bl.in", "bl.out", "rt.in", "rt.out", "oh.in", "oh.out"].forEach((k, j) => {
        const v = raw(r[3 + j]);
        if (v !== "" && !p.skip) p.v[`${m}.${k}`] = v;
      });
    }
    if (!pages.length) throw "No readings found in that CSV.";
    const planned = pages.map((p) => p.planned).filter((a) => a != null);
    const rot = head["Rotation"] || "";
    return {
      setup: {
        equip: head["Equipment"] || "", date: head["Date"] || "", initials: head["Initials"] || "",
        zero: head["0° reference"] || "", dir: /^CCW/.test(rot) ? "CCW" : "CW",
        end: planned.length ? Math.max(...planned) : 0, step: planned.length > 1 ? planned[1] - planned[0] : 1,
        meshes: Number(head["Meshes"]) || meshes, mesh1: /^Outgo/.test(head["Mesh 1 at"] || "") ? "Outgo" : "Ingo",
        width: num(head["Pinion width (in)"]), pa: num(head["Pressure angle (deg)"]),
        blLo: "Backlash band low (in)" in head ? num(head["Backlash band low (in)"]) : undefined,
        blHi: "Backlash band high (in)" in head ? num(head["Backlash band high (in)"]) : undefined,
        cond: head["Condition"] || "", note: head["Note"] || "",
      },
      pages, cur: 0, started: true,
    };
  },

  /* ---------- Pictures (one self-contained SVG, so it can also become a PNG) ---------- */
  COLORS: { ingo: "#2d7d7d", outgo: "#b5651d", rack: "#bdbdbd", pinion: "#2d7d7d", past: "#c0392b", band: "#dcefd2", bandEdge: "#8fbf7a" },

  reportSvg(state) {
    const R = NP.rack, st = state.setup, esc = R.esc, C = R.COLORS, Wd = 360;
    const T = (x, y, s, o = {}) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family="Helvetica, Arial, sans-serif" font-size="${o.size || 11}" fill="${o.fill || "#333"}" text-anchor="${o.anchor || "middle"}"${o.bold ? ' font-weight="bold"' : ""}>${esc(s)}</text>`;
    let y = 0, body = "";
    // header
    body += T(Wd / 2, 24, "Rack & Pinion Survey", { size: 15, bold: true, fill: "#000" });
    body += T(Wd / 2, 42, [st.equip, st.date, st.initials].filter(Boolean).join(" · ") || "—", { size: 12 });
    body += T(Wd / 2, 58, `0° = ${st.zero || "(not given)"} · seen from the Ingo end, ${st.dir === "CCW" ? "counterclockwise" : "clockwise"}`, { size: 9.5 });
    if (st.cond) body += T(Wd / 2, 72, `Condition: ${st.cond}`, { size: 9.5 });
    y = st.cond ? 82 : 70;
    for (let m = 1; m <= st.meshes; m++) for (const fld of ["bl", "rt"]) { const r = R.ringSvg(state, m, y, T, fld); body += r.svg; y += r.h; }
    const fp = R.footprintSvg(state, y, T); body += fp.svg; y += fp.h;
    body += T(Wd / 2, y + 14, "Drawn by NavPoint Mobile from the survey readings.", { size: 8.5, fill: "#777" });
    body += T(Wd / 2, y + 26, "Rings: differences exaggerated, not to scale. Footprint: to scale.", { size: 8.5, fill: "#777" });
    y += 36;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Wd} ${y}" width="${Wd}" height="${y}"><rect width="${Wd}" height="${y}" fill="#fff"/>${body}</svg>`;
  },

  ringSvg(state, m, y0, T, field = "rt") {
    const R = NP.rack, st = state.setup, C = R.COLORS, isBl = field === "bl", band = isBl ? R.band(st) : null;
    const cx = 180, cy = y0 + 178, R0 = 86, rad = (a) => a * Math.PI / 180;
    // 0° at 9 o'clock; seen from the Ingo end, angles run the way the drum turns
    const pos = (a, r) => [cx - r * Math.cos(rad(a)), st.dir === "CCW" ? cy + r * Math.sin(rad(a)) : cy - r * Math.sin(rad(a))];
    const pts = state.pages.filter((p) => p.angle != null).map((p) => {
      const r = R.readings(p, m);
      return { a: p.angle, in: typeof r[field].in === "number" ? r[field].in : null, out: typeof r[field].out === "number" ? r[field].out : null };
    }).sort((p, q) => p.a - q.a);
    const vals = pts.flatMap((p) => [p.in, p.out]).filter((v) => v != null);
    let s = T(180, y0 + 24, `${isBl ? "Backlash" : "Root clearance"} around the ring · ${R.meshName(st, m)}`, { size: 12, bold: true, fill: "#000" });
    if (vals.length < 2) return { svg: s + T(180, y0 + 50, `Not enough ${isBl ? "backlash" : "root"} readings to draw.`, { size: 10 }), h: 70 };
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    let rOf;
    if (isBl) {   // backlash: radius set by the reading itself, on the same scale as the band
      const pad = band ? 0.3 * (band.hi - band.lo) : 0;   // room either side of the band for readings outside it
      const vLo = Math.min(...vals, band ? band.lo - pad : Infinity), vHi = Math.max(...vals, band ? band.hi + pad : -Infinity), span = vHi - vLo;
      rOf = (v) => (span > 0 ? R0 - 38 + 76 * (v - vLo) / span : R0);
    } else {      // root: difference from the average, exaggerated
      const maxDev = Math.max(...vals.map((v) => Math.abs(v - mean)));
      const k = maxDev > 0 ? 0.42 * R0 / maxDev : 0;
      rOf = (v) => R0 + k * (v - mean);
    }
    const P = (a, v) => pos(a, rOf(v));
    const f = (n) => n.toFixed(1);
    // unmeasured part of the circle greyed, measured part white
    const lo = pts[0].a, hi = pts[pts.length - 1].a, sweep = st.dir === "CCW" ? 0 : 1;
    s += `<circle cx="${cx}" cy="${f(cy)}" r="${R0}" fill="none" stroke="#e2e2e2" stroke-width="12"/>`;
    if (hi - lo > 0 && hi - lo < 360) {
      const [x1, y1] = pos(lo, R0), [x2, y2] = pos(hi, R0);
      s += `<path d="M${f(x1)} ${f(y1)} A${R0} ${R0} 0 ${hi - lo > 180 ? 1 : 0} ${sweep} ${f(x2)} ${f(y2)}" fill="none" stroke="#fff" stroke-width="13"/>`;
    } else if (hi - lo >= 360) s += `<circle cx="${cx}" cy="${f(cy)}" r="${R0}" fill="none" stroke="#fff" stroke-width="13"/>`;
    const arc = (r, attrs) => {
      if (hi - lo >= 360 || hi === lo) return `<circle cx="${cx}" cy="${f(cy)}" r="${f(r)}" fill="none" ${attrs}/>`;
      const [x1, y1] = pos(lo, r), [x2, y2] = pos(hi, r);
      return `<path d="M${f(x1)} ${f(y1)} A${f(r)} ${f(r)} 0 ${hi - lo > 180 ? 1 : 0} ${sweep} ${f(x2)} ${f(y2)}" fill="none" ${attrs}/>`;
    };
    if (band) {   // the user's backlash band, over the measured part of the ring
      const r1 = rOf(band.lo), r2 = rOf(band.hi);
      s += arc((r1 + r2) / 2, `stroke="${C.band}" stroke-width="${f(r2 - r1)}"`);
      s += arc(r1, `stroke="${C.bandEdge}" stroke-width="1"`) + arc(r2, `stroke="${C.bandEdge}" stroke-width="1"`);
    }
    if (360 - (hi - lo) >= 40) { const [x, y] = pos(hi + (360 - (hi - lo)) / 2, R0 + 14); const dx = x - cx; s += T(x, y + (y > cy ? 12 : -2), "not measured", { size: 9.5, fill: "#aaa", anchor: Math.abs(dx) < 30 ? "middle" : dx > 0 ? "start" : "end" }); }
    if (!isBl) s += `<circle cx="${cx}" cy="${f(cy)}" r="${R0}" fill="none" stroke="#555" stroke-width="1" stroke-dasharray="4 3"/>`;
    s += `<circle cx="${cx}" cy="${f(cy)}" r="${R0 - 50}" fill="#f2f2f2" stroke="#ccc"/>`;
    s += T(cx, cy - 4, "average", { size: 9.5 }) + T(cx, cy + 11, `${mean.toFixed(3)}″`, { size: 12, bold: true, fill: "#000" });
    const full = pts.some((q) => q.a === 0) && pts.some((q) => q.a === 360);   // 0° and 360° share a spot: one label
    for (const p of pts) {
      const [x1, y1] = pos(p.a, R0 - 50), [x2, y2] = pos(p.a, R0 + 46), [lx, ly] = pos(p.a, R0 + 57);
      s += `<path d="M${f(x1)} ${f(y1)} L${f(x2)} ${f(y2)}" stroke="#e6e6e6"/>` + (full && p.a === 360 ? "" : T(lx, ly + 4, full && p.a === 0 ? "0/360°" : `${p.a}°`, { size: 9.5, fill: "#555" }));
    }
    for (const [key, col] of [["in", C.ingo], ["out", C.outgo]]) {
      let d = "", pen = false;
      for (const p of pts) {
        if (p[key] == null) { pen = false; continue; }
        const [x, y] = P(p.a, p[key]);
        d += `${pen ? "L" : "M"}${f(x)} ${f(y)} `; pen = true;
        s += `<circle cx="${f(x)}" cy="${f(y)}" r="3.2" fill="${col}"/>`;
        if (band && (p[key] < band.lo - 1e-9 || p[key] > band.hi + 1e-9)) s += `<circle cx="${f(x)}" cy="${f(y)}" r="6" fill="none" stroke="${C.past}" stroke-width="1.5"/>`;
      }
      if (d) s += `<path d="${d}" fill="none" stroke="${col}" stroke-width="2"/>`;
    }
    const avgAt = pts.map((p) => ({ a: p.a, v: [p.in, p.out].filter((v) => v != null) })).filter((p) => p.v.length)
      .map((p) => ({ a: p.a, v: p.v.reduce((x, y) => x + y, 0) / p.v.length }));
    const tight = avgAt.reduce((a, b) => (b.v < a.v ? b : a)), loose = avgAt.reduce((a, b) => (b.v > a.v ? b : a));
    const yl = cy + R0 + 74;
    s += `<circle cx="70" cy="${f(yl - 4)}" r="4" fill="${C.ingo}"/>` + T(78, yl, "Ingo side", { anchor: "start", size: 10 });
    s += `<circle cx="160" cy="${f(yl - 4)}" r="4" fill="${C.outgo}"/>` + T(168, yl, "Outgo side", { anchor: "start", size: 10 });
    s += T(180, yl + 16, `${isBl ? "Least" : "Tightest"} ${tight.a}° (${tight.v.toFixed(3)}″) · ${isBl ? "most" : "loosest"} ${loose.a}° (${loose.v.toFixed(3)}″)`, { size: 10, fill: "#000" });
    if (!isBl) {
      s += T(180, yl + 30, "Outside the dashed ring = more clearance than average; inside = tighter.", { size: 8.5, fill: "#555" });
      return { svg: s, h: yl + 42 - y0 };
    }
    s += T(180, yl + 30, band ? `Green band = your range ${band.lo.toFixed(3)}–${band.hi.toFixed(3)}″; circled = outside it.` : "No backlash band set in Setup.", { size: 8.5, fill: "#555" });
    s += T(180, yl + 42, "Farther out = more backlash.", { size: 8.5, fill: "#555" });
    return { svg: s, h: yl + 54 - y0 };
  },

  footprintSvg(state, y0, T) {
    const R = NP.rack, st = state.setup, C = R.COLORS, W = st.width, f = (n) => n.toFixed(1);
    let s = T(180, y0 + 22, "Where the pinion sits on the rack", { size: 12, bold: true, fill: "#000" });
    s += T(180, y0 + 37, "rack face from the Ingo edge (left) to the Outgo edge (right)", { size: 9.5 });
    if (!(W > 0)) return { svg: s + T(180, y0 + 58, "Enter the pinion width in Setup to draw this.", { size: 10, fill: "#8a5a00" }), h: 72 };
    const rows = [];
    for (let m = 1; m <= st.meshes; m++) for (const p of state.pages) {
      const r = R.readings(p, m);
      rows.push({ m, a: p.angle, oi: typeof r.oh.in === "number" ? r.oh.in : null, oo: typeof r.oh.out === "number" ? r.oh.out : null });
    }
    const good = rows.filter((r) => r.oi != null && r.oo != null);
    if (!good.length) return { svg: s + T(180, y0 + 58, "No stations with both overhang readings.", { size: 10 }), h: 72 };
    const lo = Math.min(0, ...good.map((r) => r.oi)), hi = Math.max(...good.map((r) => Math.max(W + r.oi + r.oo, r.oi + W)));
    const sc = 200 / (hi - lo), X = (v) => 52 + (v - lo) * sc;
    let y = y0 + 50;
    for (let m = 1; m <= st.meshes; m++) {
      s += T(14, y + 12, R.meshName(st, m), { anchor: "start", size: 11, bold: true, fill: "#000" }); y += 18;
      for (const r of rows.filter((q) => q.m === m)) {
        s += T(44, y + 14, r.a == null ? "—" : `${r.a}°`, { anchor: "end", size: 9.5, fill: "#555" });
        if (r.oi == null || r.oo == null) { s += T(X(lo), y + 14, "no reading", { anchor: "start", size: 9.5, fill: "#999" }); y += 22; continue; }
        const rw = W + r.oi + r.oo;
        s += `<rect x="${f(X(0))}" y="${f(y + 2)}" width="${f(rw * sc)}" height="17" fill="${C.rack}" stroke="#000" stroke-width="0.8"/>`;
        s += `<rect x="${f(X(r.oi))}" y="${f(y + 6)}" width="${f(W * sc)}" height="9" fill="${C.pinion}"/>`;
        if (r.oi < 0) s += `<rect x="${f(X(r.oi))}" y="${f(y + 6)}" width="${f(-r.oi * sc)}" height="9" fill="${C.past}"/>`;
        if (r.oo < 0) s += `<rect x="${f(X(rw))}" y="${f(y + 6)}" width="${f(-r.oo * sc)}" height="9" fill="${C.past}"/>`;
        s += `<path d="M${f(X(rw / 2))} ${f(y)} V${f(y + 21)}" stroke="#555" stroke-dasharray="3 2"/>`;
        const sh = (r.oi - r.oo) / 2;
        s += T(262, y + 14, Math.abs(sh) < 0.0005 ? "centered" : `${Math.abs(sh).toFixed(3)}″ to ${sh > 0 ? "Outgo" : "Ingo"}`, { anchor: "start", size: 9.5 });
        y += 22;
      }
      y += 8;
    }
    s += `<rect x="40" y="${f(y)}" width="12" height="9" fill="${C.rack}" stroke="#000" stroke-width="0.6"/>` + T(56, y + 8, "rack", { anchor: "start", size: 9.5 });
    s += `<rect x="96" y="${f(y)}" width="12" height="9" fill="${C.pinion}"/>` + T(112, y + 8, "pinion", { anchor: "start", size: 9.5 });
    s += `<rect x="160" y="${f(y)}" width="12" height="9" fill="${C.past}"/>` + T(176, y + 8, "past the rack edge", { anchor: "start", size: 9.5 });
    s += T(180, y + 24, "Dashed line = rack center.", { size: 8.5, fill: "#555" });
    return { svg: s, h: y + 30 - y0 };
  },

  /** SVG text -> PNG blob (2× for sharp text). */
  async svgToPng(svgText, scale = 2) {
    const m = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svgText);
    const w = Number(m[1]), h = Number(m[2]);
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgText);
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return new Promise((res) => canvas.toBlob(res, "image/png"));
  },

  fileBase(state) {
    const st = state.setup, slug = (st.equip || "survey").replace(/[^A-Za-z0-9-]+/g, "-").replace(/^-|-$/g, "");
    return `rack-pinion_${slug}_${st.date || "undated"}`;
  },

  /** Share a file through the phone's share sheet; falls back to a download. Returns a message or "". */
  async shareFile(blob, name, type) {
    const file = typeof File === "function" ? new File([blob], name, { type }) : null;
    try {
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return ""; }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      return `Saved ${name}.`;
    } catch (err) {
      return err && err.name === "AbortError" ? "" : "Share didn't work here.";
    }
  },
});

/* ------------------------------------------------------------------ */
NP.tools["form-rack"] = function () {
  const R = NP.rack, $ = NP.$, view = $("view");
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  let state = null;
  try { state = JSON.parse(localStorage.getItem(R.STORE)); } catch {}
  const save = () => { try { localStorage.setItem(R.STORE, JSON.stringify(state)); } catch {} };
  const sections = { setup: $("rpSetup"), page: $("rpPage"), review: $("rpReview"), pics: $("rpPics") };
  const show = (name) => {
    Object.entries(sections).forEach(([k, el]) => (el.hidden = k !== name));
    $("rpBar").hidden = name !== "page";
    window.scrollTo(0, 0);
  };

  /* ---------- Setup ---------- */
  const S = (id) => $(id);
  const planIds = ["rpEnd", "rpStep", "rpMeshes", "rpMesh1"];
  function fillSetup() {
    const st = (state && state.setup) || {};
    S("rpEquip").value = st.equip || "";
    S("rpDate").value = st.date || new Date().toLocaleDateString("en-CA");  // YYYY-MM-DD
    S("rpInit").value = st.initials || "";
    S("rpZero").value = st.zero || "";
    S("rpDir").value = st.dir || "CW";
    S("rpEnd").value = st.end ?? "";
    S("rpStep").value = st.step ?? "";
    S("rpMeshes").value = String(st.meshes || 1);
    S("rpMesh1").value = st.mesh1 || "Ingo";
    S("rpWidth").value = st.width ?? "";
    S("rpPA").value = st.pa ?? "";
    const b = R.band(st), noBand = st.blLo === null && st.blHi === null;
    S("rpBlLo").value = b ? b.lo.toFixed(3) : noBand ? "" : R.BAND[0].toFixed(3);
    S("rpBlHi").value = b ? b.hi.toFixed(3) : noBand ? "" : R.BAND[1].toFixed(3);
    S("rpCond").value = st.cond || "";
    S("rpNote").value = st.note || "";
    const started = !!(state && state.started);
    planIds.forEach((id) => (S(id).disabled = started));
    S("rpPlanLocked").hidden = !started;
    S("rpBegin").textContent = started ? "Save setup" : "Start survey";
    S("rpSetupErr").textContent = "";
  }
  function readSetup() {
    const int = (id, name, min, max) => {
      const v = S(id).value.trim();
      if (!/^\d+$/.test(v)) throw `${name}: whole number, please.`;
      const n = Number(v);
      if (n < min || n > max) throw `${name} must be ${min} to ${max}.`;
      return n;
    };
    const opt = (id, name) => {
      if (!S(id).value.trim()) return null;
      const r = NP.evalExpr(S(id).value);
      if (!r.ok) throw `${name}: ${r.msg}`;
      if (r.val <= 0) throw `${name} must be more than 0.`;
      return r.val;
    };
    const inch = (id, name) => {
      if (!S(id).value.trim()) return null;
      const r = NP.evalExpr(S(id).value);
      if (!r.ok) throw `${name}: ${r.msg}`;
      if (r.val < 0 || r.val > 5) throw `${name} must be 0 to 5 in.`;
      return r.val;
    };
    const blLo = inch("rpBlLo", "Backlash band low"), blHi = inch("rpBlHi", "Backlash band high");
    if ((blLo == null) !== (blHi == null)) throw "Backlash band: enter both Low and High, or clear both.";
    if (blLo != null && blHi <= blLo) throw "Backlash band: High must be more than Low.";
    const end = int("rpEnd", "Range end", 0, 360);
    const step = end ? int("rpStep", "Increment", 1, end) : 1;
    if (R.plan(end, step).length > 120) throw "That's more than 120 stops. Use a bigger increment.";
    return {
      equip: S("rpEquip").value.trim(), date: S("rpDate").value, initials: S("rpInit").value.trim(),
      zero: S("rpZero").value.trim(), dir: S("rpDir").value, end, step,
      meshes: Number(S("rpMeshes").value), mesh1: S("rpMesh1").value,
      width: opt("rpWidth", "Pinion width"), pa: opt("rpPA", "Pressure angle"), blLo, blHi,
      cond: S("rpCond").value.trim(), note: S("rpNote").value.trim(),
    };
  }
  S("rpBegin").onclick = () => {
    try {
      const st = readSetup();
      if (state && state.started) {
        Object.assign(state.setup, { ...st, end: state.setup.end, step: state.setup.step, meshes: state.setup.meshes, mesh1: state.setup.mesh1 });
      } else {
        state = R.newSurvey(st);
      }
      save(); showPage(state.cur);
    } catch (msg) { S("rpSetupErr").textContent = String(msg); }
  };

  /* ---------- One angle page ---------- */
  const meshesEl = $("rpBody"), angleEl = $("rpAngle");
  function cellHtml(k, f, raw) {
    const nr = raw === "NR", neg = (raw || "").startsWith("-");
    const digits = nr ? "" : (raw || "").replace(/\D/g, "");
    const pm = f === "oh" ? `<button type="button" class="rp-mini rp-pm${neg ? " on" : ""}" data-pm="${k}" aria-label="Plus or minus">±</button>` : "";
    return `<div class="rp-cell"><div class="rp-in">${pm}<input data-k="${k}" inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="${digits}"${nr ? ' disabled placeholder="NR"' : ""} aria-label="${k}">` +
      `<button type="button" class="rp-mini rp-nr${nr ? " on" : ""}" data-nr="${k}">NR</button></div><small data-show="${k}"></small></div>`;
  }
  function shown(raw) {
    const v = R.value(raw);
    if (v === "NR") return "no reading";
    if (v == null) return "";
    return `= ${v < 0 ? "−" : ""}${Math.abs(v).toFixed(3)}″`;
  }
  function showPage(i) {
    state.cur = Math.max(0, Math.min(i, state.pages.length - 1));
    save();
    const p = state.pages[state.cur], st = state.setup;
    angleEl.value = p.angle ?? "";
    $("rpPageNo").textContent = `${state.cur + 1} / ${state.pages.length}`;
    let html = "";
    for (let m = 1; m <= st.meshes; m++) {
      html += `<div class="rp-mesh"><h3>${esc(R.meshName(st, m))}</h3><div class="rp-cols"><span></span><span>Ingo</span><span>Outgo</span></div>`;
      for (const [f, fname] of R.FIELDS) {
        html += `<div class="rp-row"><strong>${fname}</strong>`;
        for (const [s] of R.SIDES) html += cellHtml(R.key(m, f, s), f, p.v[R.key(m, f, s)]);
        html += "</div>";
      }
      html += "</div>";
    }
    meshesEl.innerHTML = html;
    meshesEl.querySelectorAll("[data-show]").forEach((el) => (el.textContent = shown(p.v[el.dataset.show])));
    meshesEl.classList.toggle("rp-skipped", p.skip);
    meshesEl.querySelectorAll("input,button").forEach((el) => { if (p.skip) el.disabled = true; });
    $("rpSkip").textContent = p.skip ? "Un-skip this angle" : "Skip this angle";
    $("rpSkipNote").hidden = !p.skip;
    $("rpPageNote").value = p.note || "";
    $("rpDelete").hidden = p.planned != null;
    updateAngleInfo();
    show("page");
  }
  function updateAngleInfo() {
    const p = state.pages[state.cur];
    const info = p.planned == null ? "added stop" : p.angle !== p.planned ? `planned ${p.planned}°` : "";
    $("rpPlanned").textContent = info;
    angleEl.classList.toggle("rp-edited", p.planned == null || p.angle !== p.planned);
    $("rpAngleWarn").textContent = R.angleWarnings(state.pages, state.cur).join(" ");
  }
  angleEl.addEventListener("input", () => {
    angleEl.value = angleEl.value.replace(/\D/g, "").slice(0, 3);
    state.pages[state.cur].angle = angleEl.value === "" ? null : Number(angleEl.value);
    save(); updateAngleInfo();
  });
  meshesEl.addEventListener("input", (e) => {
    const el = e.target.closest("input[data-k]");
    if (!el) return;
    el.value = el.value.replace(/\D/g, "").slice(0, 5);
    const p = state.pages[state.cur], k = el.dataset.k, neg = (p.v[k] || "").startsWith("-");
    p.v[k] = el.value ? (neg ? "-" : "") + el.value : (neg ? "-" : "");
    meshesEl.querySelector(`[data-show="${k}"]`).textContent = shown(p.v[k]);
    save();
  });
  meshesEl.addEventListener("click", (e) => {
    const p = state.pages[state.cur];
    const pm = e.target.closest("[data-pm]"), nr = e.target.closest("[data-nr]");
    if (pm) {
      const k = pm.dataset.pm, raw = p.v[k] || "";
      if (raw === "NR") return;
      p.v[k] = raw.startsWith("-") ? raw.slice(1) : "-" + raw;
      pm.classList.toggle("on", p.v[k].startsWith("-"));
      meshesEl.querySelector(`[data-show="${k}"]`).textContent = shown(p.v[k]);
      save();
      const input = meshesEl.querySelector(`input[data-k="${k}"]`);
      if (input) input.focus();
    }
    if (nr) {
      const k = nr.dataset.nr, input = meshesEl.querySelector(`input[data-k="${k}"]`), isNR = p.v[k] === "NR";
      p.v[k] = isNR ? "" : "NR";
      nr.classList.toggle("on", !isNR);
      input.disabled = !isNR; input.value = ""; input.placeholder = isNR ? "" : "NR";
      const pmb = meshesEl.querySelector(`[data-pm="${k}"]`);
      if (pmb) { pmb.classList.remove("on"); }
      meshesEl.querySelector(`[data-show="${k}"]`).textContent = shown(p.v[k]);
      save();
      if (!isNR) step(1, input); else input.focus();
    }
  });
  $("rpPageNote").addEventListener("input", (e) => { state.pages[state.cur].note = e.target.value; save(); });

  // NEXT / Prev walk the reading boxes in order, then the pages.
  // iOS blurs the box when a button is tapped, so remember the last box for a moment.
  let lastBox = null, blurAt = 0;
  meshesEl.addEventListener("focusin", (e) => { if (e.target.matches("input[data-k]")) lastBox = e.target; });
  meshesEl.addEventListener("focusout", (e) => { if (e.target.matches("input[data-k]")) blurAt = Date.now(); });
  const boxes = () => [...meshesEl.querySelectorAll("input[data-k]:not(:disabled)")];
  function focusBox(el) { el.focus(); el.scrollIntoView({ block: "center" }); }
  function step(dir, from) {
    const all = [...meshesEl.querySelectorAll("input[data-k]")];   // fixed order, NR boxes included
    const cur = from || (document.activeElement && document.activeElement.matches("input[data-k]") ? document.activeElement
      : (lastBox && Date.now() - blurAt < 1500 && meshesEl.contains(lastBox) ? lastBox : null));
    if (!cur && document.activeElement === angleEl && dir > 0) {
      const first = all.find((el) => !el.disabled);
      if (first) return focusBox(first);
    }
    if (cur) {   // the next box in order that isn't NR
      for (let j = all.indexOf(cur) + dir; j >= 0 && j < all.length; j += dir)
        if (!all[j].disabled) return focusBox(all[j]);
    }
    // past the ends of this page: change page
    const typing = !!cur;
    if (dir > 0 && state.cur === state.pages.length - 1) return showReview();
    if (dir < 0 && state.cur === 0) return;
    showPage(state.cur + dir);
    if (typing) { const l = boxes(); if (l.length) focusBox(l[dir > 0 ? 0 : l.length - 1]); }
  }
  $("rpNext").onclick = () => step(1);
  $("rpPrev").onclick = () => step(-1);

  $("rpSkip").onclick = () => { const p = state.pages[state.cur]; p.skip = !p.skip; save(); showPage(state.cur); };
  $("rpAdd").onclick = () => {
    const p = state.pages[state.cur];
    state.pages.splice(state.cur + 1, 0, { planned: null, angle: null, skip: false, note: "", v: {}, from: p.angle });
    showPage(state.cur + 1);
    angleEl.focus();
  };
  $("rpDelete").onclick = () => {
    if (!confirm("Delete this added stop and its readings?")) return;
    state.pages.splice(state.cur, 1);
    showPage(state.cur - 1);
  };
  $("rpToSetup").onclick = () => { fillSetup(); show("setup"); };
  $("rpToReview").onclick = () => showReview();

  // Keep the NEXT bar above the iPhone keyboard
  const vv = window.visualViewport, bar = $("rpBar");
  if (NP._rpViewport && vv) { vv.removeEventListener("resize", NP._rpViewport); vv.removeEventListener("scroll", NP._rpViewport); }
  NP._rpViewport = () => {
    if (!document.body.contains(bar)) return;
    const gap = vv ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0;
    bar.style.bottom = `${gap}px`;
  };
  if (vv) { vv.addEventListener("resize", NP._rpViewport); vv.addEventListener("scroll", NP._rpViewport); }

  /* ---------- Review & send ---------- */
  function showReview() {
    const html = R.summaryHtml(state);
    $("rpSummary").innerHTML = html;
    $("rpCsv").textContent = R.csv(state);
    $("rpSendMsg").textContent = "";
    show("review");
  }
  const fileName = () => {
    const st = state.setup, slug = (st.equip || "survey").replace(/[^A-Za-z0-9-]+/g, "-").replace(/^-|-$/g, "");
    return `rack-pinion_${slug}_${st.date || "undated"}.csv`;
  };
  $("rpCopy").onclick = async () => {
    const text = R.csv(state), msg = $("rpSendMsg");
    try { await navigator.clipboard.writeText(text); msg.textContent = "Copied. Paste into an email, Teams or Excel."; }
    catch {
      const ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch {}
      ta.remove();
      msg.textContent = ok ? "Copied. Paste into an email, Teams or Excel." : "Couldn't copy here. Use Share, or select the text below.";
    }
  };
  $("rpShare").onclick = async () => {
    const text = R.csv(state), msg = $("rpSendMsg"), name = fileName();
    const file = typeof File === "function" ? new File([text], name, { type: "text/csv" }) : null;
    try {
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: name });
      } else if (navigator.share) {
        await navigator.share({ title: name, text });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
        a.download = name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        msg.textContent = `Saved ${name}.`;
      }
    } catch (err) {
      if (err && err.name !== "AbortError") msg.textContent = "Share didn't work here. Use Copy instead.";
    }
  };
  $("rpBack").onclick = () => showPage(state.cur);
  $("rpPicsBtn").onclick = () => { $("rpPicsBox").innerHTML = R.reportSvg(state); $("rpPicsMsg").textContent = ""; show("pics"); };
  $("rpPicsBack").onclick = () => showReview();
  $("rpPicsShare").onclick = async () => {
    const msg = $("rpPicsMsg");
    msg.textContent = "Making the picture…";
    try {
      const png = await R.svgToPng(R.reportSvg(state));
      msg.textContent = await R.shareFile(png, R.fileBase(state) + ".png", "image/png");
    } catch { msg.textContent = "Couldn't make the picture here."; }
  };
  $("rpNew").onclick = () => {
    if (!confirm("Start a new form? This survey's readings will be cleared from the phone. Copy or Share it first if you need it.")) return;
    const keep = state && state.setup ? { ...state.setup, date: "" } : null;
    state = null;
    try { localStorage.removeItem(R.STORE); } catch {}
    fillSetup();
    if (keep) {   // carry the machine details over; readings and date start fresh
      S("rpEquip").value = keep.equip || ""; S("rpInit").value = keep.initials || ""; S("rpZero").value = keep.zero || "";
      S("rpDir").value = keep.dir; S("rpEnd").value = keep.end; S("rpStep").value = keep.step;
      S("rpMeshes").value = String(keep.meshes); S("rpMesh1").value = keep.mesh1;
      S("rpWidth").value = keep.width ?? ""; S("rpPA").value = keep.pa ?? "";
      S("rpBlLo").value = keep.blLo == null ? (keep.blLo === null ? "" : R.BAND[0].toFixed(3)) : keep.blLo.toFixed(3);
      S("rpBlHi").value = keep.blHi == null ? (keep.blHi === null ? "" : R.BAND[1].toFixed(3)) : keep.blHi.toFixed(3);
    }
    show("setup");
  };

  /* ---------- Start where the user left off ---------- */
  if (state && state.started) showPage(state.cur);
  else { fillSetup(); show("setup"); }
};

/* ------------------------------------------------------------------ */
/* Open a survey someone shared (a CSV made by NavPoint). Read-only view;
   it never touches the survey in progress unless the user asks.        */
NP.tools["form-rack-open"] = function () {
  const R = NP.rack, $ = NP.$;
  let opened = null;
  const errEl = $("roErr"), out = $("roOut");
  function open(text) {
    errEl.textContent = "";
    try { opened = R.fromCsv(text); }
    catch (msg) { opened = null; out.hidden = true; errEl.textContent = String(msg); return; }
    const st = opened.setup;
    $("roTitle").textContent = [st.equip || "Survey", st.date, st.initials].filter(Boolean).join(" · ");
    $("roPics").innerHTML = R.reportSvg(opened);
    $("roSummary").innerHTML = R.summaryHtml(opened);
    $("roMsg").textContent = "";
    out.hidden = false;
    $("roTitle").scrollIntoView({ block: "start" });
  }
  $("roOpen").onclick = () => open($("roPaste").value);
  $("roPasteBtn").onclick = async () => {
    try { $("roPaste").value = await navigator.clipboard.readText(); open($("roPaste").value); }
    catch { errEl.textContent = "Couldn't read the clipboard here. Long-press the box and Paste instead."; }
  };
  $("roFile").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 2e6) { errEl.textContent = "That file is too big to be a survey CSV."; return; }
    open(await file.text());
    e.target.value = "";
  });
  $("roShare").onclick = async () => {
    if (!opened) return;
    const msg = $("roMsg");
    msg.textContent = "Making the picture…";
    try { msg.textContent = await R.shareFile(await R.svgToPng(R.reportSvg(opened)), R.fileBase(opened) + ".png", "image/png"); }
    catch { msg.textContent = "Couldn't make the picture here."; }
  };
  $("roContinue").onclick = () => {
    if (!opened) return;
    let mine = null;
    try { mine = JSON.parse(localStorage.getItem(R.STORE)); } catch {}
    if (mine && mine.started && !confirm("This replaces the survey in progress on this phone. Copy or Share yours first if you need it. Continue?")) return;
    try { localStorage.setItem(R.STORE, JSON.stringify({ ...opened, cur: 0 })); } catch {}
    location.hash = "#form-rack";
  };
};
