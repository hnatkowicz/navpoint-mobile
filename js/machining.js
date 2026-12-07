/* =====================================================================
   Machining: Tap Drills, Drill Sizes, Bolt Thread ID.
   NP.mach holds the logic (no page access), so scripts/check.mjs can test it.
   Data (drill gauges, thread series) is in js/threads.js, generated from published tables.
   ===================================================================== */
window.NP = window.NP || {};

NP.mach = {
  /** Thread depth used for "% thread" on tap drill charts: 3/4 of H = 0.6495 x pitch, both sides. */
  DEPTH2: 2 * 0.75 * 0.8660254,
  TARGET: 75,

  /** "1-11/32" style name for n/64 in. */
  fracName(n64) {
    const whole = Math.floor(n64 / 64);
    let num = n64 % 64, den = 64;
    while (num && num % 2 === 0) { num /= 2; den /= 2; }
    if (!num) return String(whole);
    return (whole ? whole + "-" : "") + `${num}/${den}`;
  },

  /** Every inch drill: fractional 1/64 to 1-3/4 in, number #1-#80, letter A-Z. Sorted small to large. */
  inchDrills() {
    if (this._inch) return this._inch;
    const list = NP.DRILL_GAUGE.map(([name, d]) => ({ name, in: d, kind: /^#/.test(name) ? "number" : "letter" }));
    for (let n = 1; n <= 112; n++) {
      const same = list.find((d) => Math.abs(d.in - n / 64) < 1e-9);   // e.g. 1/4 = E: one entry
      if (same) { same.name = `${this.fracName(n)} · ${same.name}`; same.kind = "fraction"; same.also = same.also || "letter"; }
      else list.push({ name: this.fracName(n), in: n / 64, kind: "fraction" });
    }
    return (this._inch = list.sort((a, b) => a.in - b.in));
  },

  /** Metric drills as stocked in common sets: 0.1 mm steps to 13 mm, 0.5 mm steps to 38 mm. */
  metricDrills() {
    if (this._mm) return this._mm;
    const list = [];
    for (let t = 10; t <= 130; t++) list.push(t / 10);
    for (let t = 27; t <= 76; t++) list.push(t / 2);
    return (this._mm = list.map((mm) => ({ name: `${mm} mm`, mm, in: mm / 25.4, kind: "metric" })));
  },

  /** Percent thread for a drill (in) in a thread with major dia maj (in) and pitch p (in). */
  pct(maj, p, d) { return ((maj - d) / (this.DEPTH2 * p)) * 100; },

  /** All threads in one series: UNC, UNF, UN8, M, MF. */
  series(kind) {
    const out = [];
    if (kind === "UNC" || kind === "UNF") {
      for (const [size, maj, unc, unf] of NP.UN_SIZES) {
        const tpi = kind === "UNC" ? unc : unf;
        out.push({ series: kind, size, label: `${size}-${tpi} ${kind}`, maj, tpi, p: 1 / tpi, metric: false });
      }
    } else if (kind === "UN8") {
      for (const [size, maj, unc] of NP.UN_SIZES) if (NP.UN8_SIZES.includes(size))
        out.push({ series: kind, size, label: `${size}-8 UN${unc === 8 ? " (= UNC)" : ""}`, maj, tpi: 8, p: 1 / 8, metric: false });
    } else {
      for (const [d, coarse, fine] of NP.M_SIZES) for (const pm of kind === "M" ? [coarse] : fine)
        out.push({ series: kind, size: `M${d}`, label: `M${d} × ${pm}`, maj: d / 25.4, majMm: d, pm, p: pm / 25.4, tpi: 25.4 / pm, metric: true });
    }
    return out;
  },
  allThreads() { return ["UNC", "UNF", "UN8", "M", "MF"].flatMap((k) => this.series(k)); },

  /**
   * Tap drill for a thread, with the next drill tighter and looser.
   * Inch: the drill closest to 75% thread. Metric: nominal minus pitch (the ISO rule).
   */
  tap(th) {
    const M = this, at = (d) => ({ ...d, pct: M.pct(th.maj, th.p, d.in) });
    if (th.metric) {
      const mm = Math.round((th.majMm - th.pm) * 100) / 100;
      const list = M.metricDrills();
      const below = [...list].reverse().find((d) => d.mm < mm - 1e-9), above = list.find((d) => d.mm > mm + 1e-9);
      return M.useful({ drill: at({ name: `${mm} mm`, mm, in: mm / 25.4, kind: "metric" }), tighter: below && at(below), looser: above && at(above), rule: "nominal − pitch" });
    }
    const list = M.inchDrills();
    let i = 0;
    list.forEach((d, j) => { if (Math.abs(M.pct(th.maj, th.p, d.in) - M.TARGET) < Math.abs(M.pct(th.maj, th.p, list[i].in) - M.TARGET)) i = j; });
    const next = (j, dir) => { for (let k = j + dir; k >= 0 && k < list.length; k += dir) if (list[k].in !== list[j].in) return list[k]; };
    return M.useful({ drill: at(list[i]), tighter: next(i, -1) && at(next(i, -1)), looser: next(i, 1) && at(next(i, 1)), rule: "closest to 75%" });
  },
  /** Drop a neighbouring drill that would give a useless thread (over 95% or under 50%). */
  useful(t) {
    if (t.tighter && t.tighter.pct > 95) t.tighter = null;
    if (t.looser && t.looser.pct < 50) t.looser = null;
    return t;
  },

  /**
   * Close and free (ASME "normal") clearance holes for a thread's nominal size, or null if
   * the size isn't in ASME B18.2.8. Fine-pitch threads use the same holes as coarse.
   */
  clearance(th) {
    const M = this;
    if (th.metric) {
      const r = NP.CLEAR_MM.find((c) => c[0] === th.majMm);
      return r && { close: { name: `${r[1]} mm`, mm: r[1], in: r[1] / 25.4, kind: "metric" }, free: { name: `${r[2]} mm`, mm: r[2], in: r[2] / 25.4, kind: "metric" } };
    }
    const r = NP.CLEAR_IN.find((c) => c[0] === th.size);
    if (!r) return null;
    const drill = (name) => M.inchDrills().find((d) => d.name.split(" · ").includes(name));
    return { close: drill(r[1]), free: drill(r[3]) };
  },

  /** Drills closest to a measured size (in), any kind. */
  nearestDrills(inch, kinds, n = 6) {
    const all = [...this.inchDrills(), ...this.metricDrills()].filter((d) => kinds.includes(d.kind) || kinds.includes(d.also));
    return all.map((d) => ({ ...d, off: d.in - inch })).sort((a, b) => Math.abs(a.off) - Math.abs(b.off)).slice(0, n);
  },

  /**
   * Bolt Thread ID. what: "bolt" (measured outside diameter) or "hole" (measured inside of a tapped hole).
   * dia in inches; pitch in inches or null. Returns candidates, best first.
   */
  identify({ what, dia, pitch }) {
    const M = this;
    const rows = M.allThreads().filter((t) => !t.label.includes("= UNC")).map((t) => {   // 1-8 is listed once
      // a bolt's crests run a little under nominal; a tapped hole's bore is about the tap drill
      const expect = what === "hole" ? M.tap(t).drill.in : t.maj * 0.99;
      const dOff = (dia - expect) / t.maj;
      const pOff = pitch ? Math.abs(pitch - t.p) / t.p : 0;
      return { ...t, expect, dOff, pOff, score: Math.abs(dOff) + (pitch ? pOff * 2 : 0) };
    });
    return rows.filter((r) => Math.abs(r.dOff) < 0.06 && (!pitch || r.pOff < 0.04)).sort((a, b) => a.score - b.score).slice(0, 6);
  },
};

/* ---------- Tap Drills page ---------- */
NP.tools["mach-tap"] = function () {
  const M = NP.mach, $ = NP.$, f4 = (v) => v.toFixed(4), mm2 = (v) => (v * 25.4).toFixed(2);
  let kind = "UNC";
  const sizeEl = $("tapSize");
  try { kind = localStorage.getItem("np_tap_series") || "UNC"; } catch {}
  const drillLine = (d) => d.kind === "metric" ? `${d.name} (${f4(d.in)}″)` : `${d.name} (${f4(d.in)}″ · ${mm2(d.in)} mm)`;
  function show() {
    const th = M.series(kind)[Number(sizeEl.value) || 0];
    const t = M.tap(th);
    $("tapTitle").textContent = th.label;
    $("tapDrill").textContent = drillLine(t.drill);
    $("tapPct").textContent = `${Math.round(t.drill.pct)}% thread · ${t.rule}`;
    const nb = [t.tighter && `Tighter: ${drillLine(t.tighter)} · ${Math.round(t.tighter.pct)}%`, t.looser && `Looser: ${drillLine(t.looser)} · ${Math.round(t.looser.pct)}%`].filter(Boolean);
    $("tapNear").replaceChildren(...nb.map((s) => Object.assign(document.createElement("li"), { textContent: s })));
    const c = M.clearance(th);
    $("clrClose").textContent = c ? drillLine(c.close) : "—";
    $("clrFree").textContent = c ? drillLine(c.free) : "—";
    $("clrNone").hidden = !!c;
    try { localStorage.setItem("np_tap_series", kind); localStorage.setItem("np_tap_size_" + kind, sizeEl.value); } catch {}
    [...$("tapRows").children].forEach((tr, i) => tr.classList.toggle("hit", i === Number(sizeEl.value)));
  }
  function fill() {
    document.querySelectorAll("#tapTabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === kind)));
    const list = M.series(kind);
    sizeEl.replaceChildren(...list.map((th, i) => new Option(th.label, i)));
    let keep = 0; try { keep = Number(localStorage.getItem("np_tap_size_" + kind)) || 0; } catch {}
    sizeEl.value = String(keep < list.length ? keep : 0);
    $("tapRows").replaceChildren(...list.map((th, i) => {
      const t = M.tap(th), c = M.clearance(th), tr = document.createElement("tr");
      const short = (d) => d.name.split(" · ")[0].replace(" mm", "");
      [th.label.replace(/ (UNC|UNF|UN)( \(= UNC\))?$/, ""), short(t.drill), `${Math.round(t.drill.pct)}%`, c ? short(c.close) : "—", c ? short(c.free) : "—"].forEach((c) => tr.appendChild(Object.assign(document.createElement("td"), { textContent: c })));
      tr.onclick = () => { sizeEl.value = String(i); show(); $("tapAnswer").scrollIntoView({ block: "nearest", behavior: "smooth" }); };
      return tr;
    }));
    show();
  }
  document.querySelectorAll("#tapTabs button").forEach((b) => (b.onclick = () => { kind = b.dataset.tab; fill(); }));
  sizeEl.onchange = show;
  fill();
};

/* ---------- Drill Sizes page ---------- */
NP.tools["mach-drills"] = function () {
  const M = NP.mach, $ = NP.$;
  const kinds = () => ["fraction", "number", "letter", "metric"].filter((k) => $("dr_" + k).checked);
  const row = (d, cls) => {
    const tr = document.createElement("tr");
    if (cls) tr.className = cls;
    [d.name, d.in.toFixed(4), (d.in * 25.4).toFixed(2)].forEach((c) => tr.appendChild(Object.assign(document.createElement("td"), { textContent: c })));
    return tr;
  };
  function table() {
    const ks = kinds();
    const all = [...M.inchDrills(), ...M.metricDrills()].filter((d) => ks.includes(d.kind) || ks.includes(d.also)).sort((a, b) => a.in - b.in);
    $("drRows").replaceChildren(...all.map((d) => row(d, d.kind)));
    $("drCount").textContent = `${all.length} drills`;
    try { localStorage.setItem("np_drill_kinds", ks.join(",")); } catch {}
  }
  function find() {
    $("drErr").textContent = "";
    try {
      const r = NP.evalExpr($("drSize").value);
      if (!$("drSize").value.trim()) throw "Enter a size.";
      if (!r.ok) throw r.msg;
      if (r.val <= 0) throw "Size must be more than 0.";
      const inch = $("drMet").checked ? r.val / 25.4 : r.val;
      const ks = kinds();
      if (!ks.length) throw "Tick at least one drill type.";
      $("drFindRows").replaceChildren(...M.nearestDrills(inch, ks).map((d) => {
        const tr = row(d);
        const off = $("drMet").checked ? `${d.off >= 0 ? "+" : "−"}${Math.abs(d.off * 25.4).toFixed(2)} mm` : `${d.off >= 0 ? "+" : "−"}${Math.abs(d.off).toFixed(4)}″`;
        tr.appendChild(Object.assign(document.createElement("td"), { textContent: off }));
        return tr;
      }));
    } catch (msg) { $("drErr").textContent = String(msg); NP.clearRows($("drFindRows"), 4); }
  }
  try {
    const saved = localStorage.getItem("np_drill_kinds");
    if (saved != null) ["fraction", "number", "letter", "metric"].forEach((k) => ($("dr_" + k).checked = saved.split(",").includes(k)));
  } catch {}
  ["fraction", "number", "letter", "metric"].forEach((k) => $("dr_" + k).addEventListener("change", () => { table(); if ($("drSize").value.trim()) find(); }));
  $("drFind").onclick = find;
  $("drClear").onclick = () => { $("drSize").value = ""; $("drErr").textContent = ""; NP.clearRows($("drFindRows"), 4); };
  NP.onEnter([$("drSize")], find);
  const relabel = () => { $("drSizeL").textContent = $("drMet").checked ? "Measured size (mm)" : "Measured size (in)"; $("drSize").placeholder = $("drMet").checked ? "e.g., 6.8" : "e.g., 0.201"; };
  [$("drImp"), $("drMet")].forEach((el) => el.addEventListener("change", () => { relabel(); if ($("drSize").value.trim()) find(); }));
  relabel(); table();
};

/* ---------- Bolt Thread ID page ---------- */
NP.tools["mach-threadid"] = function () {
  const M = NP.mach, $ = NP.$;
  const relabel = () => {
    const met = $("tiMet").checked, hole = $("tiHole").checked;
    $("tiDiaL").textContent = `${hole ? "Hole inside diameter" : "Bolt outside diameter"} (${met ? "mm" : "in"})`;
    $("tiDia").placeholder = met ? (hole ? "e.g., 10.2" : "e.g., 11.8") : (hole ? "e.g., 0.42" : "e.g., 0.494");
    const pk = $("tiPitchKind").value;
    $("tiPitchBox").hidden = pk === "none";
    $("tiPitchL").textContent = pk === "tpi" ? "Threads per inch" : "Pitch (mm, crest to crest)";
    $("tiPitch").placeholder = pk === "tpi" ? "e.g., 13" : "e.g., 1.75";
  };
  function find() {
    $("tiErr").textContent = "";
    try {
      const r = NP.evalExpr($("tiDia").value);
      if (!$("tiDia").value.trim()) throw "Enter the measured diameter.";
      if (!r.ok) throw r.msg;
      if (r.val <= 0) throw "Diameter must be more than 0.";
      const dia = $("tiMet").checked ? r.val / 25.4 : r.val;
      let pitch = null;
      const pk = $("tiPitchKind").value;
      if (pk !== "none" && $("tiPitch").value.trim()) {
        const p = NP.evalExpr($("tiPitch").value);
        if (!p.ok) throw `Pitch: ${p.msg}`;
        if (p.val <= 0) throw "Pitch must be more than 0.";
        pitch = pk === "tpi" ? 1 / p.val : p.val / 25.4;
      }
      const hits = M.identify({ what: $("tiHole").checked ? "hole" : "bolt", dia, pitch });
      if (!hits.length) throw "No standard UNC, UNF, 8-UN or ISO metric thread is close. Check the reading, or it may be another thread (pipe, Acme, BSW).";
      $("tiRows").replaceChildren(...hits.map((h) => {
        const tr = document.createElement("tr");
        const diaTxt = `${h.maj.toFixed(3)}″ · ${(h.maj * 25.4).toFixed(1)} mm`;
        const pTxt = `${(+h.tpi.toFixed(1))} TPI · ${(h.p * 25.4).toFixed(2)} mm`;
        [h.label, diaTxt, pTxt].forEach((c) => tr.appendChild(Object.assign(document.createElement("td"), { textContent: c })));
        return tr;
      }));
      const close = !pitch && hits.length > 1 && hits.some((h) => h.metric) && hits.some((h) => !h.metric);
      $("tiTip").hidden = !close;
    } catch (msg) { $("tiErr").textContent = String(msg); NP.clearRows($("tiRows")); $("tiTip").hidden = true; }
  }
  ["tiImp", "tiMet", "tiBolt", "tiHole"].forEach((id) => $(id).addEventListener("change", () => { relabel(); if ($("tiDia").value.trim()) find(); }));
  $("tiPitchKind").addEventListener("change", () => { relabel(); if ($("tiDia").value.trim()) find(); });
  $("tiFind").onclick = find;
  $("tiClear").onclick = () => { $("tiDia").value = ""; $("tiPitch").value = ""; $("tiErr").textContent = ""; NP.clearRows($("tiRows")); $("tiTip").hidden = true; };
  NP.onEnter([$("tiDia"), $("tiPitch")], find);
  relabel();
};
