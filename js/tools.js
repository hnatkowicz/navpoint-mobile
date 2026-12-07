/* =====================================================================
   NavPoint Mobile — page logic
   NP.tools["<template id>"] runs each time that page is shown.
   Pages with no entry here are plain reference pages.
   ===================================================================== */

window.NP = window.NP || {};
NP.tools = {};

const { $, fmt, evalExpr, setRows, clearRows, onEnter } = NP;

/* ------------------------------------------------------------------ */
/* Steel Shapes: find by measurement + full table (data: js/shapes.js, from AISC) */
NP.shapeFit = function (row, m) {
  // m = { d, bf, tf, tw } in inches (tf, tw may be null). Relative error, thicknesses weighted lower.
  const dims = [[m.d, row[2], 1], [m.bf, row[3], 1], [m.tf, row[4], 0.6], [m.tw, row[5], 0.6]].filter((x) => x[0] != null);
  let sum = 0, wsum = 0, off = 0;
  for (const [meas, v, w] of dims) { sum += w * ((meas - v) / v) ** 2; wsum += w; off = Math.max(off, Math.abs(meas - v)); }
  return { score: Math.sqrt(sum / wsum), off };
};
NP.findShapes = function (kind, m, n = 8) {
  const pool = (kind === "channel" ? ["C", "MC"] : ["W", "S", "HP"]).flatMap((t) => NP.SHAPES[t]);
  return pool.map((r) => ({ r, ...NP.shapeFit(r, m) })).sort((a, b) => a.score - b.score).slice(0, n);
};

NP.tools["ref-wshapes"] = function () {
  const view = $("view"), MM = 25.4, KGM = 1.48816394;
  const metEl = $("shpMet"), impEl = $("shpImp");
  const met = () => metEl.checked;
  const nice = (label) => label.replace("X", "×");
  const len = (v) => (met() ? fmt(v * MM, 1) : v.toFixed(v < 10 ? 3 : 2).replace(/0$/, ""));
  const wt = (v) => fmt(met() ? v * KGM : v, 1);
  const cells = (r) => [nice(r[0]), wt(r[1]), len(r[2]), len(r[3]), len(r[4]), len(r[5])];

  /* ---- All shapes table ---- */
  const groupEl = $("shpGroup"), rowsEl = $("shpRows");
  const tabs = [...view.querySelectorAll("[data-tab]")];
  const groupOf = (label) => /^[A-Z]+\d+/.exec(label)[0];
  let tab = "W";
  function showTable() {
    const g = groupEl.value;
    setRows(rowsEl, NP.SHAPES[tab].filter((r) => !g || groupOf(r[0]) === g).map((r) => [...cells(r), len(r[6])]));
  }
  function showTab(name) {
    tab = name;
    tabs.forEach((t) => t.setAttribute("aria-selected", String(t.dataset.tab === name)));
    const groups = [...new Set(NP.SHAPES[name].map((r) => groupOf(r[0])))];
    groupEl.innerHTML = `<option value="">All ${name} (${NP.SHAPES[name].length})</option>` +
      groups.map((g) => `<option value="${g}">${g}</option>`).join("");
    try { localStorage.setItem("np_shapes_tab", name); } catch {}
    showTable();
  }
  tabs.forEach((t) => t.addEventListener("click", () => showTab(t.dataset.tab)));
  groupEl.addEventListener("change", showTable);

  /* ---- Find by measurement ---- */
  const kindEl = $("shpKind"), dEl = $("shpD"), bEl = $("shpB"), tfEl = $("shpTf"), twEl = $("shpTw");
  const errEl = $("shpErr"), findRows = $("shpFindRows");
  const inputs = [dEl, bEl, tfEl, twEl];
  function find() {
    errEl.textContent = "";
    try {
      const k = met() ? 1 / MM : 1;
      const get = (el, name, optional) => { const v = readNum(el, name, { optional }); return v == null ? null : v * k; };
      const m = { d: get(dEl, "Depth"), bf: get(bEl, "Flange width"), tf: get(tfEl, "Flange thickness", true), tw: get(twEl, "Web thickness", true) };
      setRows(findRows, NP.findShapes(kindEl.value, m).map((x) =>
        [...cells(x.r), met() ? `${fmt(x.off * MM, 1)} mm` : `${x.off.toFixed(3)}″`]));
    } catch (msg) { errEl.textContent = String(msg); clearRows(findRows, 7); }
  }
  $("shpFind").onclick = find;
  $("shpClear").onclick = () => { inputs.forEach((el) => (el.value = "")); errEl.textContent = ""; clearRows(findRows, 7); };
  onEnter(inputs, find);
  NP.remember(kindEl, "np_shapes_kind");

  /* ---- Units ---- */
  function relabel() {
    const u = met() ? "mm" : "in";
    $("shpDL").textContent = `Depth d (${u})`; $("shpBL").textContent = `Flange width bf (${u})`;
    $("shpTfL").textContent = `Flange thick. tf (${u})`; $("shpTwL").textContent = `Web thick. tw (${u})`;
    dEl.placeholder = met() ? "e.g., 351" : "e.g., 13+7/8"; bEl.placeholder = met() ? "e.g., 171" : "e.g., 6.75";
    $("shpFindWt").textContent = $("shpListWt").textContent = met() ? "kg/m" : "lb/ft";
  }
  [impEl, metEl].forEach((el) => el.addEventListener("change", () => {
    try { localStorage.setItem("np_shapes_units", met() ? "met" : "imp"); } catch {}
    // typed values were in the other units: start the search over
    inputs.forEach((i) => (i.value = "")); errEl.textContent = ""; clearRows(findRows, 7);
    relabel(); showTable();
  }));
  try { if (localStorage.getItem("np_shapes_units") === "met") metEl.checked = true; } catch {}
  relabel();
  let saved = null;
  try { saved = localStorage.getItem("np_shapes_tab"); } catch {}
  showTab(NP.SHAPES[saved] ? saved : "W");
};

/* ------------------------------------------------------------------ */
NP.tools["hyd-ruleofthumb"] = function () {
  setRows($("hpRuleRows"),
    NP.HP_RULE_ROWS.map((r) => [r.psi.toLocaleString(), String(r.gpm), (r.psi * r.gpm / 1714).toFixed(1)]));
};

/* ------------------------------------------------------------------ */
NP.tools["calc-24h"] = function () {
  const startEl = $("tStart"), endEl = $("tEnd"), rolloverEl = $("rollover");
  const betweenOut = $("betweenOut"), betweenErr = $("betweenErr");
  const t12El = $("t12"), ampmEl = $("ampm");
  const convertOut = $("convertOut"), convertErr = $("convertErr");
  const pad2 = (n) => String(n).padStart(2, "0");

  NP.remember(ampmEl, "np_ampm_last");

  // Accepts "H:MM", "HH:MM", "HMM", "HHMM"
  function parse24(s) {
    const raw = (s || "").trim();
    if (!raw) return { ok: false, msg: "Enter a time." };
    let m = /^(\d{1,2}):(\d{2})$/.exec(raw) || /^(\d{1,2})(\d{2})$/.exec(raw);
    if (!m) return { ok: false, msg: "Use HH:MM or HHMM." };
    const h = +m[1], min = +m[2];
    if (h > 23) return { ok: false, msg: "Hours must be 0–23." };
    if (min > 59) return { ok: false, msg: "Minutes must be 0–59." };
    return { ok: true, minutes: h * 60 + min, norm: `${pad2(h)}:${pad2(min)}` };
  }

  // Accepts "H", "HH", "H:MM", "HH:MM", "HMM", "HHMM"
  function parse12(s, ampm) {
    const raw = (s || "").trim();
    if (!raw) return { ok: false, msg: "Enter a time." };
    let m = /^(\d{1,2})$/.exec(raw);
    let h, min = 0;
    if (m) h = +m[1];
    else {
      m = /^(\d{1,2}):(\d{2})$/.exec(raw) || /^(\d{1,2})(\d{2})$/.exec(raw);
      if (!m) return { ok: false, msg: "Use H:MM or HHMM." };
      h = +m[1]; min = +m[2];
    }
    if (h < 1 || h > 12) return { ok: false, msg: "Hours must be 1–12." };
    if (min > 59) return { ok: false, msg: "Minutes must be 0–59." };
    const hh = (h % 12) + (ampm === "PM" ? 12 : 0);
    return { ok: true, norm24: `${pad2(hh)}:${pad2(min)}` };
  }

  function formatDuration(mins) {
    const sign = mins < 0 ? "−" : "";
    const abs = Math.abs(mins);
    return `${sign}${Math.floor(abs / 60)}h ${pad2(abs % 60)}m  (${sign}${(abs / 60).toFixed(2)} h)`;
  }

  function calcBetween() {
    betweenErr.textContent = "";
    const a = parse24(startEl.value), b = parse24(endEl.value);
    if (!a.ok) { betweenErr.textContent = `Start: ${a.msg}`; betweenOut.textContent = "Result: —"; return; }
    if (!b.ok) { betweenErr.textContent = `End: ${b.msg}`; betweenOut.textContent = "Result: —"; return; }
    startEl.value = a.norm; endEl.value = b.norm;
    let diff = b.minutes - a.minutes;
    if (rolloverEl.checked && diff < 0) diff += 24 * 60;
    betweenOut.textContent = `Result: ${formatDuration(diff)}`;
  }

  function doConvert() {
    convertErr.textContent = "";
    const r = parse12(t12El.value, ampmEl.value);
    if (!r.ok) { convertErr.textContent = r.msg; convertOut.textContent = "Converted: —"; return null; }
    convertOut.textContent = `Converted: ${r.norm24}`;
    return r.norm24;
  }

  function sendTo(el) {
    const t = doConvert();
    if (!t) return;
    el.value = t;
    if (startEl.value && endEl.value) calcBetween();
  }

  $("btnCalc").onclick = calcBetween;
  $("btnSwap").onclick = () => { [startEl.value, endEl.value] = [endEl.value, startEl.value]; calcBetween(); };
  $("btnClear").onclick = () => {
    startEl.value = endEl.value = "";
    betweenOut.textContent = "Result: —"; betweenErr.textContent = "";
  };
  $("btnConvert").onclick = doConvert;
  $("sendStart").onclick = () => sendTo(startEl);
  $("sendEnd").onclick = () => sendTo(endEl);
  onEnter([startEl, endEl], calcBetween);
  onEnter([t12El], doConvert);
};

/* ------------------------------------------------------------------ */
NP.tools["calc-dates"] = function () {
  const DAY = 86400000;

  // "YYYY-MM-DD" from <input type=date>  ->  UTC midnight (avoids DST problems)
  function parseDate(v) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((v || "").trim());
    if (!m) return null;
    const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    const d = new Date(t);
    return d.getUTCDate() === +m[3] ? t : null;
  }
  const show = (t) => {
    const d = new Date(t);
    const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getUTCDay()];
    return `${wd} ${String(d.getUTCMonth() + 1).padStart(2, "0")}/${String(d.getUTCDate()).padStart(2, "0")}/${d.getUTCFullYear()}`;
  };
  // Weeks as text with up to 4 decimals, so days -> weeks -> days comes back exact
  const weeksText = (days) => String(+(days / 7).toFixed(4));

  const dwStart = $("dwStart"), dwEnd = $("dwEnd"), dwOut = $("dwOut"), dwErr = $("dwErr");
  const awStart = $("awStart"), awWeeks = $("awWeeks"), awOut = $("awOut"), awErr = $("awErr");
  let lastSpan = null; // { start, days }

  function calcDiff() {
    dwErr.textContent = ""; dwOut.textContent = "Result: —"; lastSpan = null;
    const a = parseDate(dwStart.value), b = parseDate(dwEnd.value);
    if (a === null) { dwErr.textContent = "Pick a start date."; return; }
    if (b === null) { dwErr.textContent = "Pick an end date."; return; }
    const start = Math.min(a, b), end = Math.max(a, b);
    const days = Math.round((end - start) / DAY) + 1; // inclusive
    const whole = Math.floor(days / 7), rem = days % 7;
    lastSpan = { start, days };
    dwOut.textContent = `${days} days = ${(days / 7).toFixed(1)} weeks (${whole} wk ${rem} d)`;
  }

  function calcAdd() {
    awErr.textContent = ""; awOut.textContent = "Result: —";
    const s = parseDate(awStart.value);
    if (s === null) { awErr.textContent = "Pick a start date."; return; }
    const w = evalExpr(awWeeks.value);
    if (!w.ok) { awErr.textContent = `Weeks: ${w.msg}`; return; }
    if (w.val <= 0) { awErr.textContent = "Weeks must be more than 0."; return; }
    const days = Math.round(w.val * 7);
    if (days < 1) { awErr.textContent = "That's less than one day."; return; }
    awOut.innerHTML = "";
    awOut.append(
      `Last day: ${show(s + (days - 1) * DAY)}`, document.createElement("br"),
      `Same day later: ${show(s + days * DAY)}`, document.createElement("br"),
      `(${days} days)`
    );
  }

  $("dwCalc").onclick = calcDiff;
  $("dwClear").onclick = () => { dwStart.value = dwEnd.value = ""; dwErr.textContent = ""; dwOut.textContent = "Result: —"; lastSpan = null; };
  $("awCalc").onclick = calcAdd;
  $("awClear").onclick = () => { awStart.value = awWeeks.value = ""; awErr.textContent = ""; awOut.textContent = "Result: —"; };
  $("awUseWeeks").onclick = () => {
    if (!lastSpan) { awErr.textContent = "Run the calculator above first."; return; }
    awWeeks.value = weeksText(lastSpan.days);
    if (!awStart.value) awStart.value = new Date(lastSpan.start).toISOString().slice(0, 10);
    calcAdd();
  };
  onEnter([dwStart, dwEnd], calcDiff);
  onEnter([awStart, awWeeks], calcAdd);
};

/* ------------------------------------------------------------------ */
/* Weight Estimate
   Imperial: H and W in INCHES, L in FEET.
   Metric:   H and W in MILLIMETERS, L in METERS.                        */
NP.tools["calc-weight"] = function () {
  const hEl = $("wtH"), wEl = $("wtW"), lEl = $("wtL");
  const impEl = $("wtImp"), metEl = $("wtMet"), matEl = $("wtMat");
  const pctEl = $("wtPct"), pctLabel = $("wtPctLabel");
  const outEl = $("wtOut"), errEl = $("wtErr"), noteEl = $("wtNote");

  const IN_TO_M = 0.0254, FT_TO_M = 0.3048, KG_TO_LB = 2.20462262185;

  function updateLabels() {
    const imp = impEl.checked;
    $("wtHLabel").textContent = imp ? "H (in)" : "H (mm)";
    $("wtWLabel").textContent = imp ? "W (in)" : "W (mm)";
    $("wtLLabel").textContent = imp ? "L (ft)" : "L (m)";
    pctLabel.textContent = `${pctEl.value}%`;
  }

  function calc() {
    errEl.textContent = ""; noteEl.textContent = "";
    const fields = [["H", hEl], ["W", wEl], ["L", lEl]];
    const vals = [];
    for (const [name, el] of fields) {
      const r = evalExpr(el.value);
      if (!r.ok) { errEl.textContent = `${name}: ${r.msg}`; outEl.textContent = "Result: —"; return; }
      if (r.val <= 0) { errEl.textContent = `${name} must be more than 0.`; outEl.textContent = "Result: —"; return; }
      vals.push(r.val);
    }
    const [H, W, L] = vals;
    const imp = impEl.checked;
    const m3 = imp ? (H * IN_TO_M) * (W * IN_TO_M) * (L * FT_TO_M)
                   : (H / 1000) * (W / 1000) * L;
    const rho = NP.DENSITY_KG_M3[matEl.value];
    const kg = m3 * rho * (Number(pctEl.value) / 100);
    const lb = kg * KG_TO_LB;

    outEl.textContent = imp ? `Result: ${fmt(lb, 0)} lb  (${fmt(kg, 1)} kg)`
                            : `Result: ${fmt(kg, 1)} kg  (${fmt(lb, 0)} lb)`;
    const dims = imp ? `${H} in × ${W} in × ${L} ft` : `${H} mm × ${W} mm × ${L} m`;
    noteEl.textContent = `${dims} at ${pctEl.value}% · ${matEl.options[matEl.selectedIndex].text} ≈ ${rho} kg/m³`;
  }

  impEl.addEventListener("change", updateLabels);
  metEl.addEventListener("change", updateLabels);
  pctEl.addEventListener("input", updateLabels);
  $("wtCalc").onclick = calc;
  $("wtClear").onclick = () => {
    hEl.value = wEl.value = lEl.value = "";
    pctEl.value = "100"; matEl.value = "steel"; impEl.checked = true;
    outEl.textContent = "Result: —"; errEl.textContent = ""; noteEl.textContent = "";
    updateLabels();
  };
  onEnter([hEl, wEl, lEl], calc);
  updateLabels();
};

/* ------------------------------------------------------------------ */
/* Generic "value + unit -> table of every unit" converter.
   factors: how many BASE units are in one of each unit.                 */
function unitConverter({ valId, unitId, rowsId, errId, convertId, clearId, defaultUnit, factors, labels, decimals }) {
  const valEl = $(valId), unitEl = $(unitId), rowsEl = $(rowsId), errEl = $(errId);
  function convert() {
    errEl.textContent = "";
    const r = evalExpr(valEl.value);
    if (!r.ok) { errEl.textContent = r.msg; clearRows(rowsEl); return; }
    const base = r.val * factors[unitEl.value];
    setRows(rowsEl, Object.keys(labels).map((u) => [labels[u][0], base / factors[u], labels[u][1]]), decimals);
  }
  $(convertId).onclick = convert;
  $(clearId).onclick = () => { valEl.value = ""; unitEl.value = defaultUnit; errEl.textContent = ""; clearRows(rowsEl); valEl.focus(); };
  unitEl.addEventListener("change", () => { if (valEl.value.trim()) convert(); });
  onEnter([valEl], convert);
}

NP.tools["conv-hp-kw"] = () => unitConverter({
  valId: "hpVal", unitId: "hpUnit", rowsId: "hpRows", errId: "hpErr",
  convertId: "hpConvert", clearId: "hpClear", defaultUnit: "hp_mech", decimals: 2,
  factors: { kw: 1000, hp_mech: 745.699872, hp_metric: 735.49875, w: 1 },          // watts
  labels:  { kw: ["kW", "kW"], hp_mech: ["hp (mech.)", "hp"], hp_metric: ["hp (metric)", "hp"], w: ["W", "W"] },
});

NP.tools["conv-length"] = () => unitConverter({
  valId: "lenVal", unitId: "lenUnit", rowsId: "lenRows", errId: "lenErr",
  convertId: "lenConvert", clearId: "lenClear", defaultUnit: "mm", decimals: 4,
  factors: { in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344, mm: 0.001, m: 1, km: 1000 }, // meters
  labels:  { in: ["inch", "in"], ft: ["foot", "ft"], yd: ["yard", "yd"], mi: ["mile", "mi"],
             mm: ["millimeter", "mm"], m: ["meter", "m"], km: ["kilometer", "km"] },
});

NP.tools["hyd-pressure"] = () => unitConverter({
  valId: "presVal", unitId: "presUnit", rowsId: "presRows", errId: "presErr",
  convertId: "presConvert", clearId: "presClear", defaultUnit: "psi", decimals: 4,
  factors: { psi: 6894.757, bar: 100000, kpa: 1000, mpa: 1e6, atm: 101325, mmhg: 133.322, pa: 1 }, // pascals
  labels:  { psi: ["psi", "psi"], bar: ["bar", "bar"], kpa: ["kPa", "kPa"], mpa: ["MPa", "MPa"],
             atm: ["atm", "atm"], mmhg: ["mmHg", "mmHg"], pa: ["Pa", "Pa"] },
});

/* ------------------------------------------------------------------ */
/* Concrete: all dimensions in inches OR all in mm */
NP.tools["calc-concrete"] = function () {
  const rowsEl = $("concRows"), errEl = $("concErr");
  const metEl = $("concMet"), impEl = $("concImp"), rectEl = $("concRect"), cylEl = $("concCyl"), mixEl = $("concMix");
  const inputs = ["concL", "concW", "concH", "concD", "concCH"].map($);

  function showShape() {
    $("concRectBox").hidden = cylEl.checked;
    $("concCylBox").hidden = !cylEl.checked;
    errEl.textContent = ""; clearRows(rowsEl);
  }

  function read(id, name) {
    const r = evalExpr($(id).value);
    if (!r.ok) throw `${name}: ${r.msg}`;
    if (r.val <= 0) throw `${name} must be more than 0.`;
    return r.val;
  }

  function calc() {
    errEl.textContent = "";
    let vol; // in input units cubed
    try {
      if (cylEl.checked) {
        const d = read("concD", "Diameter"), h = read("concCH", "Height");
        vol = Math.PI * (d / 2) ** 2 * h;
      } else {
        vol = read("concL", "L") * read("concW", "W") * read("concH", "H");
      }
    } catch (msg) { errEl.textContent = msg; clearRows(rowsEl); return; }

    const m3 = metEl.checked ? vol * 1e-9 : vol * 1.6387064e-5;
    const mix = NP.CONCRETE_MIX[mixEl.value] || NP.CONCRETE_MIX.normal;
    const kg = m3 * mix.pcf * 16.01846337;
    const ft3 = m3 * 35.314666721;
    setRows(rowsEl, [
      ["Mix", mix.label, `${mix.pcf} lb/ft³`],
      ["Volume", ft3, "ft³"],
      ["Volume", ft3 / 27, "yd³"],
      ["Volume", m3, "m³"],
      ["Weight", kg * 2.20462262185, "lb"],
      ["Weight", kg, "kg"],
    ], 2);
  }

  rectEl.addEventListener("change", showShape);
  cylEl.addEventListener("change", showShape);
  $("concCalc").onclick = calc;
  $("concClear").onclick = () => {
    inputs.forEach((el) => (el.value = ""));
    impEl.checked = true; rectEl.checked = true; mixEl.value = "normal";
    showShape();
  };
  onEnter(inputs, calc);
  showShape();
};

/* ------------------------------------------------------------------ */
/* Load Angles / Sling Tension
   Angle is from HORIZONTAL. Factor = 1 / sin(angle) = L / H.
   Tension per leg = (load / legs) × factor  (load centered).              */
NP.tools["rig-angles"] = function () {
  const loadEl = $("laLoad"), unitEl = $("laUnit"), legsEl = $("laLegs");
  const modeDeg = $("laModeDeg"), modeLH = $("laModeLH");
  const degEl = $("laDeg"), lEl = $("laL"), hEl = $("laH");
  const rowsEl = $("laRows"), errEl = $("laErr"), warnEl = $("laWarn");
  const RAD = Math.PI / 180;
  const MIN_ANGLE = 30; // below this, tension climbs steeply

  // Reference table
  setRows($("laFactorRows"), [90, 75, 60, 50, 45, 40, 30].map((a) => {
    const f = 1 / Math.sin(a * RAD);
    return [`${a}°`, f.toFixed(3), `${Math.round(500 * f).toLocaleString()} lb`];
  }));

  function showMode() {
    const oneLeg = legsEl.value === "1";
    $("laAngleBlock").hidden = oneLeg;
    $("laDegBox").hidden = modeLH.checked;
    $("laLHBox").hidden = !modeLH.checked;
    $("laLHNote").hidden = !modeLH.checked;
  }

  function fail(msg) {
    errEl.textContent = msg; warnEl.hidden = true; clearRows(rowsEl);
  }

  function calc() {
    errEl.textContent = ""; warnEl.hidden = true;
    const load = evalExpr(loadEl.value);
    if (!load.ok) return fail(`Load: ${load.msg}`);
    if (load.val <= 0) return fail("Load must be more than 0.");
    const legs = Number(legsEl.value);
    const u = unitEl.options[unitEl.selectedIndex].text;

    let angle = 90;
    if (legs > 1) {
      if (modeDeg.checked) {
        const d = evalExpr(degEl.value);
        if (!d.ok) return fail(`Angle: ${d.msg}`);
        if (d.val <= 0 || d.val > 90) return fail("Angle must be between 0° and 90° (from horizontal).");
        angle = d.val;
      } else {
        const L = evalExpr(lEl.value), H = evalExpr(hEl.value);
        if (!L.ok) return fail(`L: ${L.msg}`);
        if (!H.ok) return fail(`H: ${H.msg}`);
        if (L.val <= 0 || H.val <= 0) return fail("L and H must be more than 0.");
        if (H.val > L.val) return fail("H can't be longer than L. Check your measurements.");
        angle = Math.asin(H.val / L.val) / RAD;
      }
    }

    const factor = 1 / Math.sin(angle * RAD);
    const share = load.val / legs;
    const tension = share * factor;
    const rows = [
      ["Angle from horizontal", `${angle.toFixed(1)}°`, ""],
      ["Angle factor", factor.toFixed(3), "×"],
      ["Tension per leg", tension, u],
    ];
    if (legs >= 3) rows.push(["Per leg if only 2 legs carry it", (load.val / 2) * factor, u]);
    if (legs > 1) rows.push(["Sideways pull at each pick point", tension * Math.cos(angle * RAD), u]);
    setRows(rowsEl, rows, 0);

    const warnings = [];
    if (legs > 1 && angle < MIN_ANGLE)
      warnings.push(`<strong>Angle is below ${MIN_ANGLE}°.</strong> Sling tension rises steeply. Don't rig below 30° unless a qualified person approves it.`);
    if (legs >= 3)
      warnings.push(`With ${legs} legs, uneven sling lengths often leave only 2 legs carrying the load. Many riggers size each leg for the "only 2 legs" figure.`);
    if (warnings.length) { warnEl.innerHTML = warnings.join("<br><br>"); warnEl.hidden = false; }
  }

  [modeDeg, modeLH].forEach((el) => el.addEventListener("change", showMode));
  legsEl.addEventListener("change", () => { showMode(); if (loadEl.value.trim()) calc(); });
  unitEl.addEventListener("change", () => { if (loadEl.value.trim()) calc(); });
  $("laCalc").onclick = calc;
  $("laClear").onclick = () => {
    loadEl.value = degEl.value = lEl.value = hEl.value = "";
    legsEl.value = "2"; modeDeg.checked = true;
    errEl.textContent = ""; warnEl.hidden = true; clearRows(rowsEl); showMode();
  };
  onEnter([loadEl, degEl, lEl, hEl], calc);
  showMode();
};

/* ------------------------------------------------------------------ */
/* Bolting helpers (shared by Bolt Torque and Turn-of-Nut)            */
NP.bolt = {
  // Tensile stress area. Inch: in², from diameter (in) and threads/inch.
  areaInch: (d, tpi) => 0.7854 * Math.pow(d - 0.9743 / tpi, 2),
  // Metric: mm², from diameter (mm) and pitch (mm).
  areaMetric: (d, p) => 0.7854 * Math.pow(d - 0.9382 * p, 2),
  // Strength (ksi or MPa) for a grade at a diameter
  stress: (g, d) => (g.stress.find((s) => d <= s.maxD + 1e-9) || g.stress[g.stress.length - 1]).v,
  // RCSC minimum pretension (kips) from the published table; null if not a structural size
  rcscPretension: (gradeKey, d) => {
    const row = NP.BOLT.rcscPretension[d];
    return row ? row[gradeKey === "a490" ? 1 : 0] : null;
  },
  isStructuralSize: (d) => d in NP.BOLT.rcscPretension,
};

NP.tools["calc-torque"] = function () {
  const B = NP.BOLT, bolt = NP.bolt;
  const gradeEl = $("tqGrade"), sizeEl = $("tqSize"), threadEl = $("tqThread");
  const finishEl = $("tqFinish"), lubeEl = $("tqLube"), condEl = $("tqCond");
  const pctEl = $("tqPct"), kEl = $("tqK");
  const rowsEl = $("tqRows"), errEl = $("tqErr"), warnEl = $("tqWarn");
  const N_PER_LB = 4.4482216, NM_PER_FTLB = 1.3558179;

  const opt = (value, text, selected) => { const o = new Option(text, value); o.selected = !!selected; return o; };

  // Grade list, grouped
  const groups = {};
  for (const [key, g] of Object.entries(B.grades)) (groups[g.group] = groups[g.group] || []).push([key, g]);
  for (const [name, items] of Object.entries(groups)) {
    const og = document.createElement("optgroup"); og.label = name;
    items.forEach(([key, g]) => og.appendChild(opt(key, g.label, key === B.defaultGrade)));
    gradeEl.appendChild(og);
  }
  for (const [k, v] of Object.entries(B.finishes)) finishEl.appendChild(opt(k, v, k === B.defaultFinish));
  for (const [k, v] of Object.entries(B.lubes)) lubeEl.appendChild(opt(k, v, k === B.defaultLube));
  pctEl.value = B.defaultTargetPct;

  // K reference table
  $("tqKHead").innerHTML = "<tr><th>Finish</th>" + Object.values(B.lubes).map((l) => `<th>${l}</th>`).join("") + "</tr>";
  setRows($("tqKRows"), Object.entries(B.finishes).map(([fk, fl]) =>
    [fl, ...Object.keys(B.lubes).map((lk) => B.K[fk][lk].toFixed(2))]));

  const grade = () => B.grades[gradeEl.value];
  const sizes = () => grade().sys === "metric" ? B.metricSizes
    : grade().structural ? B.inchSizes.filter((s) => bolt.isStructuralSize(s.d)) : B.inchSizes;

  function fillSizes() {
    const prev = sizeEl.value;
    const list = sizes();
    sizeEl.replaceChildren(...list.map((s, i) => opt(i, s.label)));
    const keep = list.findIndex((s) => s.label === prev);
    const def = list.findIndex((s) => s.label === (grade().sys === "metric" ? "M20" : '3/4"'));
    sizeEl.value = String(keep >= 0 ? keep : Math.max(def, 0));
    fillThreads();
  }

  function fillThreads() {
    const g = grade(), s = sizes()[sizeEl.value], prev = threadEl.value;
    let choices;
    if (g.sys === "metric") choices = [["coarse", `Coarse (${s.coarse} mm)`], ["fine", `Fine (${s.fine} mm)`]];
    else if (g.structural) choices = [["unc", `UNC (${s.unc} TPI)`]];
    else {
      choices = [["unc", `UNC (${s.unc} TPI)`], ["unf", `UNF (${s.unf} TPI)`]];
      if (s.un8) choices.push(["un8", `8-UN (8 TPI)`]);
    }
    threadEl.replaceChildren(...choices.map(([v, t]) => opt(v, t)));
    threadEl.value = choices.some(([v]) => v === prev) ? prev : choices[0][0];
    threadEl.disabled = choices.length === 1;
  }

  function calc() {
    errEl.textContent = ""; warnEl.hidden = true;
    const g = grade(), s = sizes()[sizeEl.value], th = threadEl.value;
    $("tqPctLabel").textContent = `Target (% of ${g.basis})`;

    const pct = evalExpr(pctEl.value);
    if (!pct.ok) { errEl.textContent = `Target: ${pct.msg}`; return clearRows(rowsEl); }
    if (pct.val <= 0 || pct.val > 100) { errEl.textContent = "Target must be between 0 and 100%."; return clearRows(rowsEl); }

    let K = B.K[finishEl.value][lubeEl.value], kCustom = false;
    if (kEl.value.trim()) {
      const k = evalExpr(kEl.value);
      if (!k.ok || k.val <= 0 || k.val > 0.5) { errEl.textContent = "Custom K should be a number like 0.15 (between 0 and 0.5)."; return clearRows(rowsEl); }
      K = k.val; kCustom = true;
    }

    const strength = bolt.stress(g, s.d);
    const rows = [];
    let ftlb, clampLb;
    if (g.sys === "metric") {
      const P = s[th];
      const As = bolt.areaMetric(s.d, P);                       // mm²
      const F = (pct.val / 100) * strength * As;                // N
      const Nm = K * (s.d / 1000) * F;
      ftlb = Nm / NM_PER_FTLB; clampLb = F / N_PER_LB;
      rows.push(
        ["Stress area", As.toFixed(1), "mm²"],
        [`${g.basis === "yield" ? "Yield" : "Proof"} strength`, String(strength), "MPa"],
        ["Target clamp load", (F / 1000).toFixed(1), "kN"],
        ["", Math.round(clampLb).toLocaleString(), "lb"],
        ["Nut factor K", K.toFixed(3) + (kCustom ? " (custom)" : ""), ""],
        ["Torque", Math.round(Nm).toLocaleString(), "N·m"],
        ["", Math.round(ftlb).toLocaleString(), "ft-lb"],
      );
    } else {
      const tpi = s[th];
      const As = bolt.areaInch(s.d, tpi);                       // in²
      const F = (pct.val / 100) * strength * 1000 * As;         // lb
      const inlb = K * s.d * F;
      ftlb = inlb / 12; clampLb = F;
      rows.push(
        ["Stress area", As.toFixed(4), "in²"],
        [`${g.basis === "yield" ? "Yield" : "Proof"} strength`, String(strength), "ksi"],
        ["Target clamp load", Math.round(F).toLocaleString(), "lb"],
        ["", (F * N_PER_LB / 1000).toFixed(1), "kN"],
        ["Nut factor K", K.toFixed(3) + (kCustom ? " (custom)" : ""), ""],
        ["Torque", Math.round(ftlb).toLocaleString(), "ft-lb"],
        ["", Math.round(ftlb * NM_PER_FTLB).toLocaleString(), "N·m"],
      );
      if (ftlb < 30) rows.push(["", Math.round(inlb).toLocaleString(), "in-lb"]);
    }
    setRows(rowsEl, rows);

    const w = [];
    if (g.structural) {
      const pre = bolt.rcscPretension(gradeEl.value, s.d) * 1000;
      const short = clampLb < pre;
      w.push(`<strong>Structural bolt:</strong> pretensioned joints are normally tightened by <strong>turn-of-nut</strong> or a calibrated wrench, not table torque. ` +
        `RCSC minimum pretension for this bolt is <strong>${Math.round(pre / 1000)} kips</strong>` +
        (short ? `, which is <strong>more than this target</strong> (${(clampLb / 1000).toFixed(1)} kips).` : "."));
    }
    if (g.basis === "yield")
      w.push("A193 B7 has no proof load; the target is a % of minimum yield (105 ksi). For gasketed flanges, follow ASME PCC-1 and the gasket maker's values.");
    if (finishEl.value === "hdg" && lubeEl.value === "dry")
      w.push("Dry galvanized threads can gall and seize. Galvanized nuts are normally supplied lubricated.");
    if (condEl.value === "rusty")
      w.push("<strong>Rusty, dirty, or damaged threads make torque unreliable.</strong> Clean and lubricate, or replace the fastener.");
    if (condEl.value === "reused" && (gradeEl.value === "a490" || (gradeEl.value === "a325" && finishEl.value === "hdg")))
      w.push("<strong>Don't reuse</strong> A490 or galvanized A325 bolts in pretensioned joints.");
    if (w.length) { warnEl.innerHTML = w.join("<br><br>"); warnEl.hidden = false; }
  }

  gradeEl.addEventListener("change", () => { fillSizes(); calc(); });
  sizeEl.addEventListener("change", () => { fillThreads(); calc(); });
  [threadEl, finishEl, lubeEl, condEl].forEach((el) => el.addEventListener("change", calc));
  [pctEl, kEl].forEach((el) => el.addEventListener("input", calc));
  fillSizes();
  calc();
};

/* ------------------------------------------------------------------ */
NP.tools["calc-turnofnut"] = function () {
  const T = NP.TURN_OF_NUT, B = NP.BOLT;
  const diaEl = $("tnDia"), lenEl = $("tnLen"), facesEl = $("tnFaces"), outEl = $("tnOut"), errEl = $("tnErr");
  const sizes = B.inchSizes.filter((s) => NP.bolt.isStructuralSize(s.d));

  diaEl.replaceChildren(...sizes.map((s, i) => new Option(s.label, i, false, s.d === 0.75)));
  facesEl.replaceChildren(...T.faces.map((f, i) => new Option(f, i)));

  setRows($("tnRows"), T.rows.map((r) => [r.label, ...r.turns.map((t) => `${t} turn`)]));
  const pre = (g, s) => String(NP.bolt.rcscPretension(g, s.d));
  setRows($("tnPreRows"), sizes.map((s) => [s.label, pre("a325", s), pre("a490", s)]));

  const DEG = { "1/3": 120, "1/2": 180, "2/3": 240, "5/6": 300, "1": 360 };

  function calc() {
    errEl.textContent = "";
    if (!lenEl.value.trim()) { outEl.textContent = "Rotation: —"; return; }
    const L = evalExpr(lenEl.value);
    if (!L.ok) { errEl.textContent = `Length: ${L.msg}`; outEl.textContent = "Rotation: —"; return; }
    if (L.val <= 0) { errEl.textContent = "Length must be more than 0."; outEl.textContent = "Rotation: —"; return; }
    const d = sizes[diaEl.value].d, ratio = L.val / d;
    const row = T.rows.find((r) => ratio <= r.maxLd + 1e-9);
    if (!row) {
      outEl.textContent = `L = ${ratio.toFixed(1)}d — over 12d: rotation must be set by testing.`;
      return;
    }
    const turn = row.turns[facesEl.value], deg = DEG[turn];
    const tol = deg <= 180 ? 30 : 45;
    outEl.textContent = `Rotation: ${turn} turn (${deg}° ± ${tol}°)  ·  L = ${ratio.toFixed(1)}d`;
  }

  [diaEl, facesEl].forEach((el) => el.addEventListener("change", calc));
  lenEl.addEventListener("input", calc);
  calc();
};

/* ------------------------------------------------------------------ */
NP.tools["rig-wirerope"] = function () {
  setRows($("wrRows"), NP.WIRE_ROPE.map((r) => [r.d, r.lbft.toFixed(2), String(r.mbf)]));
};

/* ------------------------------------------------------------------ */
/* Critical Lift Check: criteria live in NP.CRITICAL_LIFT (data.js)    */
NP.tools["rig-critical"] = function () {
  const C = NP.CRITICAL_LIFT;
  const loadEl = $("clLoad"), unitEl = $("clUnit"), rigEl = $("clRig"), capEl = $("clCap");
  const errEl = $("clErr"), autoEl = $("clAuto"), checksEl = $("clChecks"), resultEl = $("clResult");
  const TO_TONS = { lb: 1 / 2000, ton: 1, kg: 1 / 907.18474 };
  const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));

  checksEl.innerHTML = C.checks.map((c) =>
    `<label id="clL-${c.id}"><input type="checkbox" id="clC-${c.id}"> <span>${esc(c.text)}</span>` +
    (c.link ? `<a href="#${c.link}">${esc(c.linkText || "More →")}</a>` : "") + `</label>`).join("");

  let summary = "";

  function num(el, name, required) {
    if (!el.value.trim()) return required ? { err: null, val: null } : { val: 0 };
    const r = evalExpr(el.value);
    if (!r.ok) return { err: `${name}: ${r.msg}` };
    if (r.val < 0 || (required && r.val === 0)) return { err: `${name} must be more than 0.` };
    return { val: r.val };
  }

  function update() {
    errEl.textContent = "";
    const u = unitEl.value, uText = unitEl.options[unitEl.selectedIndex].text;
    const load = num(loadEl, "Load", true), rig = num(rigEl, "Rigging", false), cap = num(capEl, "Crane capacity", true);
    const bad = [load, rig, cap].find((x) => x.err);
    if (bad) errEl.textContent = bad.err;

    const reasons = [];
    let overCapacity = false;
    const lines = [];
    const sumLines = [];
    const haveLoad = !bad && load.val !== null;
    if (haveLoad) {
      const total = load.val + rig.val;
      const tons = total * TO_TONS[u];
      const overTons = tons > C.tonsLimit;
      const tonsNote = u === "ton" ? "" : ` (${fmt(tons, 1)} US tons)`;
      const dec = u === "ton" ? 1 : 0;
      lines.push(`<div class="cl-line${overTons ? " hit" : ""}"><span>Total weight</span><span>${fmt(total, dec)} ${esc(uText)}${tonsNote}</span></div>`);
      sumLines.push(`Load ${fmt(load.val, dec)} ${uText}` + (rig.val ? ` + rigging ${fmt(rig.val, dec)} = ${fmt(total, dec)} ${uText}` : "") + tonsNote);
      if (overTons) reasons.push(`Total weight over ${C.tonsLimit} tons`);
      if (cap.val) {
        const pct = (total / cap.val) * 100;
        const overPct = pct > C.pctLimit;
        lines.push(`<div class="cl-line${overPct ? " hit" : ""}"><span>Of crane's rated capacity</span><span>${pct.toFixed(0)}%${pct > 100 ? " ⛔ OVER CAPACITY" : ""}</span></div>`);
        sumLines.push(`Crane capacity at radius ${fmt(cap.val, u === "ton" ? 1 : 0)} ${uText}: ${pct.toFixed(0)}% of rated capacity`);
        if (pct > 100) overCapacity = true;
        if (overPct) reasons.push(pct > 100 ? `OVER crane capacity (${pct.toFixed(0)}%)` : `Over ${C.pctLimit}% of rated capacity (${pct.toFixed(0)}%)`);
      } else {
        lines.push(`<div class="cl-line"><span>Of crane's rated capacity</span><span>enter capacity</span></div>`);
      }
    }
    autoEl.innerHTML = lines.join("");

    C.checks.forEach((c) => {
      const on = $(`clC-${c.id}`).checked;
      $(`clL-${c.id}`).classList.toggle("hit", on);
      if (on) reasons.push(c.text);
    });

    const stamp = new Date();
    const mon = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"][stamp.getMonth()];
    const when = `${String(stamp.getDate()).padStart(2, "0")} ${mon} ${stamp.getFullYear()} ${String(stamp.getHours()).padStart(2, "0")}:${String(stamp.getMinutes()).padStart(2, "0")}`;

    if (reasons.length) {
      resultEl.className = "cl-result critical";
      resultEl.innerHTML = (overCapacity ? `<h3>⛔ DO NOT LIFT: over crane capacity</h3>` : `<h3>⛔ CRITICAL LIFT</h3>`) + `<ul>${reasons.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>` +
        `<strong>Stop.</strong> Before lifting, send this summary to any or all of: ${C.sendTo.map(esc).join(", ")}.`;
      summary = [`NavPoint lift check, ${when}`, ...sumLines, overCapacity ? "DO NOT LIFT (over crane capacity). CRITICAL LIFT:" : "CRITICAL LIFT:", ...reasons.map((r) => `- ${r}`)].join("\n");
    } else if (haveLoad && cap.val) {
      resultEl.className = "cl-result standard";
      resultEl.innerHTML = `<h3>Standard lift</h3>No critical criteria met. Still run <a href="#rig-basics">Before the Lift</a>.`;
      summary = [`NavPoint lift check, ${when}`, ...sumLines, "Standard lift: no critical criteria met."].join("\n");
    } else {
      resultEl.className = "cl-result";
      resultEl.innerHTML = `<span class="note">Enter the load and crane capacity, and tick anything that applies.</span>`;
      summary = "";
    }
    $("clCopied").textContent = "";
  }

  async function copy() {
    const out = $("clCopied");
    if (!summary) { out.textContent = "Nothing to copy yet."; return; }
    try {
      await navigator.clipboard.writeText(summary);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = summary; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch {}
      ta.remove();
    }
    out.textContent = "Copied. Paste it into a text, email, or your report.";
  }

  [loadEl, rigEl, capEl].forEach((el) => el.addEventListener("input", update));
  unitEl.addEventListener("change", update);
  checksEl.addEventListener("change", update);
  $("clCopy").onclick = copy;
  $("clClear").onclick = () => {
    loadEl.value = rigEl.value = capEl.value = "";
    checksEl.querySelectorAll("input").forEach((i) => (i.checked = false));
    update();
  };
  update();
};

/* ------------------------------------------------------------------ */
/* Crane hand signals: Mobile / Overhead tabs (last choice remembered) */
NP.tools["rig-signals"] = function () {
  const view = document.getElementById("view");
  const tabs = [...view.querySelectorAll("[data-tab]")];
  const show = (name) => {
    tabs.forEach((t) => t.setAttribute("aria-selected", String(t.dataset.tab === name)));
    view.querySelectorAll("[data-panel]").forEach((el) => { el.hidden = el.dataset.panel !== name; });
    try { localStorage.setItem("np_signals_tab", name); } catch {}
  };
  tabs.forEach((t) => t.addEventListener("click", () => show(t.dataset.tab)));
  let saved = null;
  try { saved = localStorage.getItem("np_signals_tab"); } catch {}
  show(tabs.some((t) => t.dataset.tab === saved) ? saved : "mobile");
};

/* ------------------------------------------------------------------ */
/* Mechanical math (cylinder, motors, pulleys, gears, spindle).
   Pure functions, so scripts/check.mjs can test them with known answers. */
NP.mech = {
  circleArea: (d) => Math.PI * d * d / 4,
  /** Cylinder: diameters and pressure in matching units (in & psi -> lbf). */
  cylinder(bore, rod, p) {
    const aBore = NP.mech.circleArea(bore), aAnn = rod ? aBore - NP.mech.circleArea(rod) : null;
    return { aBore, aAnn, push: p * aBore, pull: rod ? p * aAnn : null };
  },
  syncRpm: (hz, poles) => 120 * hz / poles,
  /** Running torque from power. */
  lbftFromHp: (hp, rpm) => hp * 33000 / (2 * Math.PI * rpm),
  nmFromKw: (kw, rpm) => kw * 60000 / (2 * Math.PI * rpm),
  /** Open-belt pitch length and wrap angle on the small pulley (degrees). */
  beltLength: (d1, d2, c) => 2 * c + Math.PI * (d1 + d2) / 2 + (d2 - d1) ** 2 / (4 * c),
  wrapDeg: (d1, d2, c) => 180 - 2 * Math.asin(Math.abs(d2 - d1) / (2 * c)) * 180 / Math.PI,
  /** Spindle: imperial uses inches and SFM; metric uses mm and m/min. */
  /** Feed (per min) = rpm x teeth x chip load; per-rev cutters use teeth = 1. */
  feedRate: (rpm, teeth, chip) => rpm * teeth * chip,
  chipLoad: (feed, rpm, teeth) => feed / (rpm * teeth),
  rpmFromSpeed: (v, d, metric) => metric ? 1000 * v / (Math.PI * d) : 12 * v / (Math.PI * d),
  speedFromRpm: (rpm, d, metric) => metric ? Math.PI * d * rpm / 1000 : Math.PI * d * rpm / 12,
};

const LBF_PER_N = 0.224808943, NM_PER_LBFT = 1.3558179483, W_PER_HP = 745.699872;

/** Read an input as a number. opt.optional: blank gives null. Throws a message for the error line. */
function readNum(el, name, opt = {}) {
  if (opt.optional && !el.value.trim()) return null;
  const r = evalExpr(el.value);
  if (!r.ok) throw `${name}: ${r.msg}`;
  if (r.val <= 0) throw `${name} must be more than 0.`;
  if (opt.max != null && r.val > opt.max) throw `${name} can't be more than ${opt.max}.`;
  return r.val;
}

/** Shared wiring for the small calculators: run calc(), show any thrown message. */
function wireCalc({ calcId, clearId, errId, rowsId, inputs, calc, reset }) {
  const errEl = $(errId), rowsEl = $(rowsId);
  const run = () => {
    errEl.textContent = "";
    try { setRows(rowsEl, calc(), 2); }
    catch (msg) { errEl.textContent = String(msg); clearRows(rowsEl); }
  };
  $(calcId).onclick = run;
  $(clearId).onclick = () => {
    inputs.forEach((el) => (el.value = ""));
    if (reset) reset();
    errEl.textContent = ""; clearRows(rowsEl);
  };
  onEnter(inputs, run);
  return run;
}

/** Imperial/Metric radio pair: relabel fields, and re-run if there are results. */
function unitToggle(impId, metId, relabel, rowsId, run) {
  const imp = $(impId), met = $(metId);
  const update = () => {
    relabel(met.checked);
    if (!$(rowsId).querySelector("td[colspan]")) run();
  };
  imp.addEventListener("change", update);
  met.addEventListener("change", update);
  relabel(met.checked);
  return () => met.checked;
}

/* Cylinder Force -------------------------------------------------- */
NP.tools["hyd-cyl"] = function () {
  const boreEl = $("cylBore"), rodEl = $("cylRod"), presEl = $("cylPres");
  let isMetric = () => false;
  const run = wireCalc({
    calcId: "cylCalc", clearId: "cylClear", errId: "cylErr", rowsId: "cylRows",
    inputs: [boreEl, rodEl, presEl],
    calc() {
      const bore = readNum(boreEl, "Bore"), rod = readNum(rodEl, "Rod", { optional: true }), p = readNum(presEl, "Pressure");
      if (rod != null && rod >= bore) throw "Rod must be smaller than the bore.";
      const met = isMetric();
      // metric: mm and bar -> area in mm², force in N (1 bar = 0.1 N/mm²)
      const c = NP.mech.cylinder(bore, rod, met ? p * 0.1 : p);
      const forceRows = (name, F) => {
        const lbf = met ? F * LBF_PER_N : F, kN = met ? F / 1000 : F / LBF_PER_N / 1000;
        return met
          ? [[name, kN, "kN"], ["", kN / 9.80665, "t (metric)"], ["", lbf, "lbf"]]
          : [[name, lbf, "lbf"], ["", lbf / 2000, "US ton"], ["", kN, "kN"]];
      };
      const rows = [["Bore area", met ? c.aBore / 100 : c.aBore, met ? "cm²" : "in²"]];
      if (c.aAnn != null) rows.push(["Rod-side area", met ? c.aAnn / 100 : c.aAnn, met ? "cm²" : "in²"]);
      rows.push(...forceRows("Push (extend)", c.push));
      if (c.pull != null) rows.push(...forceRows("Pull (retract)", c.pull));
      return rows;
    },
  });
  isMetric = unitToggle("cylImp", "cylMet", (met) => {
    $("cylBoreL").textContent = met ? "Bore (mm)" : "Bore (in)";
    $("cylRodL").textContent = met ? "Rod (mm)" : "Rod (in)";
    $("cylPresL").textContent = met ? "Pressure (bar)" : "Pressure (psi)";
    boreEl.placeholder = met ? "e.g., 100" : "e.g., 4";
    presEl.placeholder = met ? "e.g., 170" : "e.g., 2500";
  }, "cylRows", run);
};

/* Motor Speed & Torque -------------------------------------------- */
NP.tools["mot-speed"] = function () {
  const hzEl = $("msHz"), polesEl = $("msPoles"), rpmEl = $("msRpm");
  const run = wireCalc({
    calcId: "msCalc", clearId: "msClear", errId: "msErr", rowsId: "msRows",
    inputs: [rpmEl],
    reset: () => { hzEl.value = "60"; polesEl.value = "auto"; },
    calc() {
      const hz = Number(hzEl.value);
      const rpm = readNum(rpmEl, "Nameplate rpm", { optional: polesEl.value !== "auto" });
      let poles = Number(polesEl.value);
      if (polesEl.value === "auto") {
        // the synchronous speed just above the nameplate rpm
        poles = [2, 4, 6, 8, 10, 12].find((n) => NP.mech.syncRpm(hz, n + 2) <= rpm) || 12;
        if (rpm >= NP.mech.syncRpm(hz, 2)) throw `At ${hz} Hz, no induction motor runs at ${fmt(rpm, 0)} rpm or more (2-pole is ${NP.mech.syncRpm(hz, 2)}). Check the supply.`;
      }
      const sync = NP.mech.syncRpm(hz, poles);
      const rows = [["Poles", String(poles), ""], ["Synchronous speed", sync, "rpm"]];
      if (rpm != null) {
        if (rpm >= sync) throw `Nameplate rpm should be below synchronous speed (${fmt(sync, 0)}).`;
        const slip = (sync - rpm) / sync * 100;
        // induction motors slip a few percent; a big number means the wrong supply or poles
        if (slip > 10) throw `${fmt(rpm, 0)} rpm would be ${fmt(slip, 0)}% slip on a ${poles}-pole ${hz} Hz motor. Check the supply frequency and poles.`;
        rows.push(["Slip", sync - rpm, "rpm"], ["Slip", slip, "%"]);
      }
      return rows;
    },
  });
  [hzEl, polesEl].forEach((el) => el.addEventListener("change", () => { if (!$("msRows").querySelector("td[colspan]")) run(); }));

  const powEl = $("mtPow"), unitEl = $("mtUnit"), tRpmEl = $("mtRpm");
  const runT = wireCalc({
    calcId: "mtCalc", clearId: "mtClear", errId: "mtErr", rowsId: "mtRows",
    inputs: [powEl, tRpmEl],
    reset: () => { unitEl.value = "hp"; },
    calc() {
      const pow = readNum(powEl, "Power"), rpm = readNum(tRpmEl, "Shaft rpm");
      const kw = unitEl.value === "kw" ? pow : pow * W_PER_HP / 1000;
      const nm = NP.mech.nmFromKw(kw, rpm), lbft = nm / NM_PER_LBFT;
      return [["Torque", lbft, "lb-ft"], ["", lbft * 12, "lb-in"], ["", nm, "N·m"]];
    },
  });
  unitEl.addEventListener("change", () => { if (!$("mtRows").querySelector("td[colspan]")) runT(); });
};

/** Torque rows (lb-ft and N·m) from power in kW at a given rpm. */
const torqueRows = (name, kw, rpm) => {
  const nm = NP.mech.nmFromKw(kw, rpm);
  return [[name, nm / NM_PER_LBFT, "lb-ft"], ["", nm, "N·m"]];
};

/* Pulleys & Belts ------------------------------------------------- */
NP.tools["mot-pulley"] = function () {
  const d1El = $("puD1"), d2El = $("puD2"), rpmEl = $("puRpm"), cEl = $("puC"), powEl = $("puPow"), effEl = $("puEff");
  let isMetric = () => false;
  const run = wireCalc({
    calcId: "puCalc", clearId: "puClear", errId: "puErr", rowsId: "puRows",
    inputs: [d1El, d2El, rpmEl, cEl, powEl, effEl],
    calc() {
      const met = isMetric();
      const d1 = readNum(d1El, "D1"), d2 = readNum(d2El, "D2"), rpm = readNum(rpmEl, "Driver rpm");
      const c = readNum(cEl, "Center distance", { optional: true });
      const pow = readNum(powEl, "Power", { optional: true });
      const eff = (readNum(effEl, "Efficiency", { optional: true, max: 100 }) ?? 100) / 100;
      const ratio = d2 / d1, rpm2 = rpm / ratio;
      const d1in = met ? d1 / 25.4 : d1;
      const fpm = NP.mech.speedFromRpm(rpm, d1in, false);
      const rows = [
        ["Ratio", `${fmt(ratio, 3)} : 1`, ratio >= 1 ? "speed down" : "speed up"],
        ["Driven speed", rpm2, "rpm"],
        ["Belt speed", fpm, "ft/min"],
        ["", fpm * 0.00508, "m/s"],
      ];
      if (c != null) {
        if (c <= Math.abs(d2 - d1) / 2) throw "Center distance is too short for those pulleys.";
        const L = NP.mech.beltLength(d1, d2, c);
        rows.push(met ? ["Belt length", L, "mm"] : ["Belt length", L, "in"]);
        rows.push(["Wrap, small pulley", NP.mech.wrapDeg(d1, d2, c), "°"]);
      }
      if (pow != null) {
        const kw = met ? pow : pow * W_PER_HP / 1000;
        rows.push(...torqueRows("Torque at driver", kw, rpm), ...torqueRows("Torque at driven", kw * eff, rpm2));
        rows.push(met ? ["Power out", kw * eff, "kW"] : ["Power out", pow * eff, "hp"]);
      }
      return rows;
    },
  });
  isMetric = unitToggle("puImp", "puMet", (met) => {
    const u = met ? "mm" : "in";
    $("puD1L").textContent = `Driver D1 (${u})`; $("puD2L").textContent = `Driven D2 (${u})`;
    $("puCL").textContent = `Center C (${u})`; $("puPowL").textContent = met ? "Power (kW)" : "Power (hp)";
    d1El.placeholder = met ? "e.g., 125" : "e.g., 5"; d2El.placeholder = met ? "e.g., 250" : "e.g., 10";
  }, "puRows", run);
};

/* Gears & Sprockets ----------------------------------------------- */
NP.tools["mot-gears"] = function () {
  const stagesEl = $("gStages"), rpmEl = $("gRpm"), powEl = $("gPow"), unitEl = $("gUnit"), effEl = $("gEff");
  const teeth = [1, 2, 3].map((n) => [$("gA" + n), $("gB" + n)]);
  const showStages = () => [1, 2, 3].forEach((n) => ($("gStage" + n).hidden = n > Number(stagesEl.value)));
  const run = wireCalc({
    calcId: "gCalc", clearId: "gClear", errId: "gErr", rowsId: "gRows",
    inputs: [...teeth.flat(), rpmEl, powEl, effEl],
    reset: () => { stagesEl.value = "1"; unitEl.value = "hp"; showStages(); },
    calc() {
      const n = Number(stagesEl.value), rows = [];
      let ratio = 1;
      for (let i = 0; i < n; i++) {
        const a = readNum(teeth[i][0], `Stage ${i + 1} driver`), b = readNum(teeth[i][1], `Stage ${i + 1} driven`);
        ratio *= b / a;
        if (n > 1) rows.push([`Stage ${i + 1} ratio`, `${fmt(b / a, 3)} : 1`, ""]);
      }
      const rpm = readNum(rpmEl, "Input rpm");
      const pow = readNum(powEl, "Input power", { optional: true });
      const eff = (readNum(effEl, "Efficiency", { optional: true, max: 100 }) ?? 100) / 100;
      const out = rpm / ratio;
      rows.push(["Overall ratio", `${fmt(ratio, 3)} : 1`, ratio >= 1 ? "speed down" : "speed up"], ["Output speed", out, "rpm"]);
      if (pow != null) {
        const kw = unitEl.value === "kw" ? pow : pow * W_PER_HP / 1000, effAll = eff ** n;
        rows.push(...torqueRows("Input torque", kw, rpm), ...torqueRows("Output torque", kw * effAll, out));
        rows.push(["Power out", unitEl.value === "kw" ? kw * effAll : pow * effAll, unitEl.value === "kw" ? "kW" : "hp"]);
        if (n > 1 && eff < 1) rows.push(["Overall efficiency", effAll * 100, "%"]);
      }
      return rows;
    },
  });
  stagesEl.addEventListener("change", showStages);
  unitEl.addEventListener("change", () => { if (!$("gRows").querySelector("td[colspan]")) run(); });
  showStages();
};

/* Spindle Speed --------------------------------------------------- */
NP.tools["mot-spindle"] = function () {
  const dEl = $("spD"), vEl = $("spV"), findRpm = $("spFindRpm"), findSpeed = $("spFindSpeed");
  let isMetric = () => false;
  const relabel = () => {
    const met = isMetric();
    $("spDL").textContent = met ? "Diameter (mm)" : "Diameter (in)";
    $("spVL").textContent = findRpm.checked ? (met ? "Surface speed (m/min)" : "Surface speed (SFM)") : "rpm";
    dEl.placeholder = met ? "e.g., 12" : "e.g., 1/2";
    vEl.placeholder = findRpm.checked ? (met ? "e.g., 25" : "e.g., 80") : "e.g., 600";
  };
  const run = wireCalc({
    calcId: "spCalc", clearId: "spClear", errId: "spErr", rowsId: "spRows",
    inputs: [dEl, vEl],
    calc() {
      const met = isMetric(), d = readNum(dEl, "Diameter");
      const v = readNum(vEl, findRpm.checked ? "Surface speed" : "rpm");
      const rpm = findRpm.checked ? NP.mech.rpmFromSpeed(v, d, met) : v;
      const sfm = NP.mech.speedFromRpm(rpm, met ? d / 25.4 : d, false);
      return [["Spindle speed", rpm, "rpm"], ["Surface speed", sfm, "SFM (ft/min)"], ["", sfm * 0.3048, "m/min"], ["", sfm * 0.00508, "m/s"]];
    },
  });
  isMetric = unitToggle("spImp", "spMet", relabel, "spRows", run);
  [findRpm, findSpeed].forEach((el) => el.addEventListener("change", () => {
    vEl.value = ""; relabel(); $("spErr").textContent = ""; clearRows($("spRows"));
  }));
  relabel();

  /* Feed rate: per tooth (mills, annular cutters) or per revolution (boring bars, facers) */
  const fdRpm = $("fdRpm"), fdTeeth = $("fdTeeth"), fdV = $("fdV"), perTooth = $("fdTooth"), findFeed = $("fdFindFeed");
  const fdRelabel = () => {
    const met = isMetric(), u = met ? "mm" : "in", tooth = perTooth.checked;
    $("fdTeethBox").hidden = !tooth;
    $("fdModeNote").textContent = tooth ? "Mills, face mills, annular cutters: each tooth or insert takes a chip."
      : "Line boring bars, flange facers, lathes: a single point, fed a set distance each turn.";
    $("fdFindChipL").textContent = tooth ? "Chip load" : "Feed per rev";
    $("fdVL").textContent = findFeed.checked ? (tooth ? `Chip load (${u}/tooth)` : `Feed per rev (${u}/rev)`) : `Feed rate (${u}/min)`;
    fdV.placeholder = findFeed.checked ? (met ? (tooth ? "e.g., 0.1" : "e.g., 0.2") : (tooth ? "e.g., 0.004" : "e.g., 0.008")) : (met ? "e.g., 150" : "e.g., 6");
  };
  const fdRun = wireCalc({
    calcId: "fdCalc", clearId: "fdClear", errId: "fdErr", rowsId: "fdRows",
    inputs: [fdRpm, fdTeeth, fdV],
    calc() {
      const met = isMetric(), u = met ? "mm" : "in", tooth = perTooth.checked;
      const rpm = readNum(fdRpm, "Spindle speed");
      let teeth = 1;
      if (tooth) {
        teeth = readNum(fdTeeth, "Teeth or inserts", { max: 200 });
        if (!Number.isInteger(teeth)) throw "Teeth or inserts: whole number, please.";
      }
      const v = readNum(fdV, findFeed.checked ? (tooth ? "Chip load" : "Feed per rev") : "Feed rate");
      const feed = findFeed.checked ? NP.mech.feedRate(rpm, teeth, v) : v;
      const chip = findFeed.checked ? v : NP.mech.chipLoad(v, rpm, teeth);
      const other = met ? feed / 25.4 : feed * 25.4, otherU = met ? "in/min" : "mm/min";
      const rows = [["Feed rate", feed, `${u}/min`], ["", other, otherU]];
      if (tooth) rows.push(["Chip load", chip, `${u}/tooth`], ["Feed per rev", chip * teeth, `${u}/rev`]);
      else rows.push(["Feed per rev", chip, `${u}/rev`]);
      return rows.map((r) => (typeof r[1] === "number" && r[1] < 1 ? [r[0], r[1].toFixed(met ? 3 : 4), r[2]] : r));
    },
  });
  [perTooth, $("fdRev"), findFeed, $("fdFindChip")].forEach((el) => el.addEventListener("change", () => {
    fdV.value = ""; fdRelabel(); $("fdErr").textContent = ""; clearRows($("fdRows"));
  }));
  [$("spImp"), $("spMet")].forEach((el) => el.addEventListener("change", () => {
    fdV.value = ""; fdRelabel(); $("fdErr").textContent = ""; clearRows($("fdRows"));
  }));
  // carry the spindle rpm down when the speed calculator gives one
  $("spCalc").addEventListener("click", () => {
    const first = $("spRows").querySelector("tr td:nth-child(2)");
    if (first && /^[\d.,]+$/.test(first.textContent.trim())) fdRpm.value = String(Math.round(Number(first.textContent.replace(/,/g, ""))));
  });
  NP.onEnter([fdRpm, fdTeeth, fdV], fdRun);
  fdRelabel();
};

/* ------------------------------------------------------------------ */
/* Home: search every page (titles, headings, captions, tables, and    */
/* the extra words in NP.SEARCH_WORDS). Works offline.                 */
NP.searchIndex = null;
NP.buildSearchIndex = function () {
  const norm = (t) => String(t).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[–—‐]/g, "-").replace(/\s+/g, " ").trim();
  const pages = [];
  document.querySelectorAll("template[id]").forEach((tpl) => {
    if (tpl.id === "home") return;
    const frag = tpl.content;
    const title = tpl.dataset.title || tpl.id;
    // small text pieces we can show as "found in", and the id of the block each sits in (for jumping to it)
    const bitEls = [...frag.querySelectorAll("h2,h3,.aka,figcaption strong,th,td,li,label > span,p,button span,summary")]
      .map((el) => ({ t: el.textContent.replace(/\s+/g, " ").trim(), a: el.closest("[id]") ? el.closest("[id]").id : "", h: el.matches("h2,h3,.aka,figcaption strong") }))
      .filter((b) => b.t && b.t.length < 200);
    const bits = bitEls.map((b) => b.t), anchors = bitEls.map((b) => b.a), heads = bitEls.map((b) => b.h);
    let extra = (NP.SEARCH_WORDS && NP.SEARCH_WORDS[tpl.id]) || "";
    if (tpl.id === "ref-wshapes" && NP.SHAPES) extra += " " + Object.values(NP.SHAPES).flat().map((r) => r[0]).join(" ");
    if (tpl.id === "rig-wirerope" && NP.WIRE_ROPE) extra += " " + NP.WIRE_ROPE.map((r) => r.d).join(" ");
    pages.push({
      id: tpl.id, title,
      t: norm(title), k: norm(extra),
      h: norm([...frag.querySelectorAll("h1,h2,h3,figcaption strong")].map((e) => e.textContent).join(" | ")),
      b: norm(frag.textContent), bits, anchors, heads, nbits: bits.map(norm),
    });
  });
  NP.searchIndex = { pages, norm };
  return NP.searchIndex;
};

NP.search = function (query) {
  const { pages, norm } = NP.searchIndex || NP.buildSearchIndex();
  const q = norm(query);
  if (!q) return [];
  // "clips" finds "clip"; "480v" finds "480 V"
  const words = q.replace(/(\d)\s*(v|kv|psi|ft|in|mm)\b/g, "$1 $2").split(" ")
    .map((w) => (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w)).filter(Boolean);
  const out = [];
  for (const p of pages) {
    let score = 0;
    let all = true;
    for (const w of words) {
      const s = (p.t.includes(w) ? 20 : 0) + (p.k.includes(w) ? 8 : 0) + (p.h.includes(w) ? 5 : 0) + (p.b.includes(w) ? 1 : 0);
      if (!s) { all = false; break; }
      score += s;
    }
    if (!all) continue;
    if (p.t.startsWith(words[0])) score += 10;
    // best "found in" line: one that holds the most query words; a heading or name wins a tie
    let snip = "", best = 0, focus = "";
    p.nbits.forEach((nb, i) => {
      const hits = words.filter((w) => nb.includes(w)).length;
      const n = hits ? hits + (p.heads[i] ? 0.5 : 0) : 0;
      if (n > best && norm(p.bits[i]) !== p.t) { best = n; snip = p.bits[i]; focus = p.anchors[i]; }
    });
    out.push({ id: p.id, title: p.title, score, snip, focus });
  }
  // Drop a menu page (e.g. "Rigging") when the page it links to is already in the results
  const ids = new Set(out.map((r) => r.id));
  const kept = out.filter((r) => !Object.keys(NP.parentOf || {}).some((child) => NP.parentOf[child] === r.id && ids.has(child)));
  return kept.sort((a, b) => b.score - a.score).slice(0, 12).map((r) => ({ ...r, words }));
};

NP.tools["home"] = function () {
  const box = $("searchBox"), resEl = $("searchResults"), menu = $("homeMenu");
  const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const mark = (text, words) => {
    let h = esc(text);
    for (const w of words) if (w.length > 1) h = h.replace(new RegExp(`(${esc(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi"), "<mark>$1</mark>");
    return h;
  };
  const crumb = (id) => {
    const path = [];
    for (let p = NP.parentOf && NP.parentOf[id]; p && p !== "home"; p = NP.parentOf[p]) {
      const t = document.getElementById(p);
      path.unshift(t ? t.dataset.title : p);
    }
    return path.join(" › ");
  };
  const show = () => {
    const q = box.value.trim();
    menu.hidden = !!q;
    resEl.hidden = !q;
    if (!q) { resEl.replaceChildren(); return; }
    const results = NP.search(q);
    if (!results.length) {
      resEl.innerHTML = `<p class="note">Nothing found for “${esc(q)}”. Try fewer or shorter words.</p>`;
      return;
    }
    resEl.innerHTML = `<div class="results">` + results.map((r) =>
      `<button type="button" data-nav="${esc(r.id)}"${r.focus ? ` data-focus="${esc(r.focus)}"` : ""}><b>${mark(r.title, r.words)}</b>` +
      (crumb(r.id) ? `<small>${esc(crumb(r.id))}</small>` : "") +
      (r.snip ? `<span>${mark(r.snip.length > 90 ? r.snip.slice(0, 88) + "…" : r.snip, r.words)}</span>` : "") +
      `</button>`).join("") + `</div>`;
  };
  box.addEventListener("input", show);
  box.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { const first = resEl.querySelector("[data-nav]"); if (first) first.click(); }
    if (e.key === "Escape") { box.value = ""; show(); }
  });
};

/* ------------------------------------------------------------------ */
NP.tools["about"] = function () {
  $("aboutVersion").textContent = `v${NP.CHANGELOG[0].v}`;
  setRows($("changelogRows"), NP.CHANGELOG.map((c) => [c.v, c.date, c.notes]));
  const status = $("aboutStatus");
  status.textContent = NP.swStatus();
  $("checkUpdate").onclick = async () => {
    status.textContent = "Checking…";
    status.textContent = await NP.checkForUpdate();
  };
};
