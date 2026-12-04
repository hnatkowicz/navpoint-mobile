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
      const cols = {}, diff = { bl: [], rt: [] }, shift = [], shiftAt = [], sums = [];
      for (const [f] of R.FIELDS) for (const [s] of R.SIDES) cols[`${f}.${s}`] = [];
      for (const p of state.pages) {
        const r = R.readings(p, m);
        for (const [f] of R.FIELDS) for (const [s] of R.SIDES) {
          const v = r[f][s];
          if (typeof v === "number") cols[`${f}.${s}`].push(v);
          else if (v == null) blank++;
        }
        const num = (v) => typeof v === "number";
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
      out.push({
        mesh: m, columns,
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
      L.push(line(ms.mesh, "Pinion position", "", "", "", R.positionText(ms.shift)));
      L.push(line(ms.mesh, "Pinion position range", "", "", "", R.rangeText(ms)));
      L.push(line(ms.mesh, "Tilt consistency", "", "", "", R.tiltText(ms)));
      L.push(line(ms.mesh, "Overhang check", "", "", "", R.checkText(ms)));
    }
    if (sum.blank) L.push("", line("Blank readings", sum.blank));
    return L.join("\r\n") + "\r\n";
  },

  /** How far the pinion position moves as the drum turns. Shift + = toward Outgo. */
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

/* ------------------------------------------------------------------ */
NP.tools["form-rack"] = function () {
  const R = NP.rack, $ = NP.$, view = $("view");
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  let state = null;
  try { state = JSON.parse(localStorage.getItem(R.STORE)); } catch {}
  const save = () => { try { localStorage.setItem(R.STORE, JSON.stringify(state)); } catch {} };
  const sections = { setup: $("rpSetup"), page: $("rpPage"), review: $("rpReview") };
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
    const end = int("rpEnd", "Range end", 0, 360);
    const step = end ? int("rpStep", "Increment", 1, end) : 1;
    if (R.plan(end, step).length > 120) throw "That's more than 120 stops. Use a bigger increment.";
    return {
      equip: S("rpEquip").value.trim(), date: S("rpDate").value, initials: S("rpInit").value.trim(),
      zero: S("rpZero").value.trim(), dir: S("rpDir").value, end, step,
      meshes: Number(S("rpMeshes").value), mesh1: S("rpMesh1").value,
      width: opt("rpWidth", "Pinion width"), pa: opt("rpPA", "Pressure angle"),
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
  function statCells(s) {
    return s && s.n ? `<td>${s.n}</td><td>${s.min.toFixed(3)}</td><td>${s.max.toFixed(3)}</td><td>${s.avg.toFixed(3)}</td>` : `<td>0</td><td></td><td></td><td></td>`;
  }
  function showReview() {
    const sum = R.summary(state), st = state.setup;
    let html = sum.blank ? `<p class="error">${sum.blank} reading${sum.blank > 1 ? "s are" : " is"} still blank (not NR).</p>` : "";
    for (const ms of sum.meshes) {
      html += `<h3>${esc(R.meshName(st, ms.mesh))}</h3><div class="table-wrap"><table class="np-table compact"><thead><tr><th></th><th>n</th><th>Min</th><th>Max</th><th>Avg</th></tr></thead><tbody>`;
      for (const c of ms.columns) html += `<tr><td>${c.label}</td>${statCells(c)}</tr>`;
      html += `<tr><td>Backlash In − Out</td>${statCells(ms.blDiff)}</tr><tr><td>Root In − Out</td>${statCells(ms.rtDiff)}</tr></tbody></table></div>`;
      html += `<p><strong>Pinion position:</strong> ${esc(R.positionText(ms.shift))}.</p>`;
      html += `<p><strong>Position range:</strong> ${esc(R.rangeText(ms))}.</p>`;
      html += `<p><strong>Tilt consistency:</strong> ${esc(R.tiltText(ms))}.</p>`;
      const flagged = ms.check && ms.check.flagged.length;
      html += `<p${flagged ? ' class="rp-flag"' : ""}><strong>Overhang check:</strong> ${esc(R.checkText(ms))}${flagged ? ". Probable misread, or the rack width changes there." : ""}</p>`;
    }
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
    }
    show("setup");
  };

  /* ---------- Start where the user left off ---------- */
  if (state && state.started) showPage(state.cur);
  else { fillSetup(); show("setup"); }
};
