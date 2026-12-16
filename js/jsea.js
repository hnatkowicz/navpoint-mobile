/* =====================================================================
   Forms → JSEA (TEST)
   NP.jsea: the logic (data, CSV, PDF writer), no page access, so scripts/check.mjs can test it.
   NP.tools["form-jsea"]: the screen.
   Lists (prompts, starter steps, permits, departments) and the risk matrix are in js/data.js.
   Saved on this phone: JSEA content in localStorage (small); signature drawings in IndexedDB.
   ===================================================================== */
window.NP = window.NP || {};

NP.jsea = {
  STORE: "np_jsea_v1",
  LIB: "np_jsea_lib_v1",
  MAX_CREW: 10,

  uid: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
  today: () => new Date().toLocaleDateString("en-CA"),   // YYYY-MM-DD

  blank() {
    const J = NP.jsea;
    return {
      id: J.uid(), v: 1, status: "draft", created: Date.now(), updated: Date.now(),
      admin: J.blankAdmin(),
      prep: { name: "", at: null }, rev: { name: "", at: null },
      respIsPrep: true, resp: "",
      permits: [], permitOther: ["", "", ""],
      access: [], accessOther: ["", ""],   // site access & training
      setup: { muster: "", firstAid: "", contact: "", hospital: "", tools: "", barricades: "", barricadeNote: "", simops: "", simopsNote: "" },
      groups: [], prompts: [], pchk: [],   // pchk: prompts you've checked off as covered by a step (Review)
      steps: [],
      crew: [],
    };
  },
  /** Job fields. date = the day the JSEA was prepared; from/to = the work dates. */
  blankAdmin() { return { dept: "", customer: "", site: "", equip: "", equipId: "", jobNo: "", contact: "", from: "", to: "", date: NP.jsea.today(), task: "" }; },
  /** Older JSEAs: add job fields that didn't exist yet. */
  norm(j) {
    j.admin = { ...NP.jsea.blankAdmin(), date: "", ...j.admin };
    if (!j.access) j.access = [];
    if (!j.accessOther) j.accessOther = ["", ""];
    return j;
  },
  /** Signature strokes are stored delta-packed [x0, y0, dx, dy, …] in a 600 x 200 box. */
  strokePts(st) { const out = []; let x = 0, y = 0; for (let i = 0; i + 1 < st.length; i += 2) { x += st[i]; y += st[i + 1]; out.push([x, y]); } return out; },
  newStep(act) { return { id: NP.jsea.uid(), act: act || "", detail: "", hz: [], ctl: [], ri: null, rr: null }; },

  /* ---------- lookups ---------- */
  promptMap() {
    if (this._pm) return this._pm;
    const m = {};
    for (const [g, gname, items] of NP.JSEA.prompts) for (const [i, text] of items) m[`${g}.${i}`] = { group: g, gname, text };
    return (this._pm = m);
  },
  /** Hazard key -> words. Free-text hazards are stored as "x:the words". */
  hazText(k) { return k.startsWith("x:") ? k.slice(2) : (NP.jsea.promptMap()[k] || { text: k }).text; },
  hazKey(text) {
    text = String(text).replace(/\s+/g, " ");
    const m = NP.jsea.promptMap();
    for (const k in m) if (m[k].text.toLowerCase() === String(text).trim().toLowerCase()) return k;
    return "x:" + String(text).trim();
  },
  rating(r) {
    if (!r) return null;
    const R = NP.RISK, code = R.grid[r[0]][r[1]];
    return { code, word: R.words[code], text: `${code} (${R.prob[r[0]]} × ${R.cons[r[1]]})` };
  },
  parseRating(s) {
    const m = /^(.+?) x (.+?) = /.exec(String(s || ""));
    if (!m) return null;
    const p = NP.RISK.prob.indexOf(m[1].trim()), c = NP.RISK.cons.indexOf(m[2].trim());
    return p >= 0 && c >= 0 ? [p, c] : null;
  },
  sortCtl(ctl) {
    const T = NP.JSEA.tags, rank = (t) => (T.includes(t.tag) ? T.indexOf(t.tag) : T.length);
    return [...ctl].sort((a, b) => rank(a) - rank(b));
  },
  respName(j) { return j.respIsPrep ? j.prep.name : j.resp; },
  /** Same person? (names compared trimmed, any case; a blank name counts as the same) */
  samePerson(a, b) { a = String(a || "").trim().toLowerCase(); b = String(b || "").trim().toLowerCase(); return !a || !b || a === b; },
  /** An earlier signing, kept in p.prev: who and when. other = the next signer is someone else. */
  prevEntry(p, other) { const h = { ver: p.ver || 0, at: p.at, name: p.name || "" }; if (p.remote) h.remote = true; if (other) h.other = true; return h; },
  title(j) { const a = j.admin; return [a.customer || a.site, a.equip, a.task].filter(Boolean).join(" · ") || "Untitled JSEA"; },
  /** "2026-12-16 to 2026-12-18", or one day. */
  workDates(a) { return a.from && a.to && a.to !== a.from ? `${a.from} to ${a.to}` : a.from || a.to || ""; },
  fileBase(j) {
    const s = (t) => String(t || "").replace(/[^\w-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30);
    const v = NP.jsea.ver(j);
    return ["JSEA", s(j.admin.customer || j.admin.site), j.admin.from || j.admin.date, v ? "A" + v : ""].filter(Boolean).join("_");
  },

  /** What still has to be filled before the PDF. */
  missing(j, sigs = {}) {
    const out = [], a = j.admin;
    if (!a.dept) out.push("Department");
    if (!a.customer.trim()) out.push("Customer");
    if (!a.site.trim()) out.push("Site");
    if (!a.equip.trim()) out.push("Equipment");
    if (!a.from) out.push("Work starts (date)");
    if (!a.date) out.push("Date prepared");
    if (!a.task.trim()) out.push("Task / project / activity");
    if (!j.prep.name.trim()) out.push("Prepared by (name)");
    if (!j.respIsPrep && !j.resp.trim()) out.push("Responsible person");
    if (!j.steps.length) out.push("At least one job step");
    j.steps.forEach((s, i) => { if (!s.act.trim()) out.push(`Step ${i + 1}: activity`); });
    // a signature from before an amendment had its drawing removed at submission; that still counts
    if (!j.prep.at || (j.status !== "submitted" && (j.prep.ver || 0) === NP.jsea.ver(j) && !sigs.prep)) out.push("Prepared by: signature");
    return out;
  },
  /** Not required, but worth a look before sharing. */
  /** Names of people who signed before the JSEA's content last changed. */
  signedBefore(j) {
    const t = j.editedAt, v = NP.jsea.ver(j);
    const stale = NP.jsea.people(j).filter((p) => p.at && p.stale && (p.ver || 0) === v);   // signed by link before later changes
    const late = t ? NP.jsea.people(j).filter((p) => p.at && p.at < t && (p.ver || 0) === v && p.left == null && !p.stale) : [];
    return [...late, ...stale].map((p) => p.name || "(no name)");
  },

  /* ---------- amendments: changes after submission (the last-minute check on site) ---------- */
  /** 0 = the original; each amendment adds one. */
  ver(j) { return (j.amend || []).length; },
  vname(v) { return v ? `Amendment ${v}` : "the original"; },
  /** An amendment has been started and not yet submitted. */
  /** Submitted and not closed out: crew sign-on is still open. */
  crewOpen(j) { return j.status === "submitted" && !j.closedAt; },
  amending(j) { return j.status !== "submitted" && NP.jsea.ver(j) > 0; },
  people(j) { return [j.prep, j.rev, ...j.crew]; },
  /** Signed an earlier version, hasn't signed this one, and hasn't left the job. */
  toResign(j) {
    const v = NP.jsea.ver(j);
    return NP.jsea.people(j).filter((p) => p.at && (p.ver || 0) < v && p.left == null);
  },
  snapshot(j) {
    const c = JSON.parse(JSON.stringify(j));
    return { admin: c.admin, prep: { name: c.prep.name }, respIsPrep: c.respIsPrep, resp: c.resp, permits: c.permits, permitOther: c.permitOther, access: c.access || [], accessOther: c.accessOther || ["", ""], setup: c.setup, prompts: c.prompts, steps: c.steps };
  },
  startAmend(j, why, by) {
    j.amend = j.amend || [];
    j.amend.push({ n: j.amend.length + 1, at: Date.now(), by: String(by || "").trim(), why: String(why || "").trim(), base: NP.jsea.snapshot(j) });
    j.status = "draft"; j.editedAt = 0;
    return j;
  },
  /** What an amendment changed: live while it's open, frozen once it's submitted. */
  changes(j, a) { return a.base ? NP.jsea.diff(a.base, j) : { lines: a.changes || [], steps: a.steps || [] }; },
  closeAmend(j) {
    const a = (j.amend || [])[NP.jsea.ver(j) - 1];
    if (a && a.base) { const d = NP.jsea.diff(a.base, j); a.changes = d.lines; a.steps = d.steps; delete a.base; }
  },
  /** Back out an amendment that changed nothing and that no one has signed. */
  canCancel(j) {
    const J = NP.jsea, v = J.ver(j), a = (j.amend || [])[v - 1];
    return !!(J.amending(j) && a.base && !J.diff(a.base, j).lines.length && !J.people(j).some((p) => p.at && (p.ver || 0) === v));
  },
  cancelAmend(j) {
    j.amend.pop(); j.status = "submitted"; j.crew = j.crew.filter((c) => c.at);
    for (const p of [j.prep, j.rev]) {   // a different preparer/reviewer who hadn't signed yet: back to the one before
      const h = (p.prev || []).slice(-1)[0];
      if (!p.at && h && h.other) { p.prev.pop(); p.name = h.name; p.at = h.at; p.ver = h.ver; if (h.remote) p.remote = true; if (!p.prev.length) delete p.prev; }
    }
    return j;
  },
  /** Plain-words list of what changed from a to b, one line per item or step; and the ids of changed steps. */
  diff(a, b) {
    const J = NP.jsea, D = NP.JSEA, out = [], steps = [];
    const blank = (t) => (String(t ?? "").trim() ? t : "(blank)");
    const lbl = { dept: "Department", customer: "Customer", site: "Site", equip: "Equipment", equipId: "Equipment ID / serial", jobNo: "Job / work order no.", contact: "Customer contact on site", from: "Work starts", to: "Work ends", date: "Date prepared", task: "Task" };
    for (const k in lbl) if ((a.admin[k] || "") !== (b.admin[k] || "")) out.push(`${lbl[k]}: ${blank(b.admin[k])}`);
    if (J.respName(a) !== J.respName(b)) out.push(`Responsible person: ${blank(J.respName(b))}`);
    const both = (label, x, y) => {
      const add = y.filter((t) => !x.includes(t)), rm = x.filter((t) => !y.includes(t));
      if (add.length) out.push(`${label} added: ${add.join("; ")}`);
      if (rm.length) out.push(`${label} removed: ${rm.join("; ")}`);
    };
    const pn = (j) => [...D.permits.filter(([k]) => j.permits.includes(k)).map(([, t]) => t), ...j.permitOther.map((x) => x.trim()).filter(Boolean)];
    both("Permits", pn(a), pn(b));
    const an = (j) => [...D.access.filter(([k]) => (j.access || []).includes(k)).map(([, t]) => t), ...(j.accessOther || []).map((x) => x.trim()).filter(Boolean)];
    both("Site access", an(a), an(b));
    const sl = { muster: "Muster point", firstAid: "Nearest first aid", contact: "Emergency contact / radio channel", hospital: "Nearest hospital", tools: "Tools required", barricades: "Barricades", barricadeNote: "Barricade note", simops: "Simultaneous work", simopsNote: "Simultaneous work note" };
    const yn = (v) => (v === "yes" ? "Yes" : v === "no" ? "No" : v);
    for (const k in sl) if ((a.setup[k] || "") !== (b.setup[k] || "")) out.push(`${sl[k]}: ${blank(yn(b.setup[k]))}`);
    both("Hazard prompts", a.prompts.map(J.hazText), b.prompts.map(J.hazText));
    const rc = (r) => (J.rating(r) || { code: "unrated" }).code, lc = (c) => c.t.toLowerCase();
    const old = new Map(a.steps.map((st) => [st.id, st]));
    b.steps.forEach((st, i) => {
      const o = old.get(st.id), name = `Step ${i + 1} (${st.act || "no activity"})`;
      if (!o) { out.push(`${name}: new step`); steps.push(st.id); return; }
      const p = [];
      if (o.act !== st.act) p.push(`was "${o.act}"`);
      if ((o.detail || "") !== (st.detail || "")) p.push(`detail: ${blank(st.detail)}`);
      st.hz.filter((h) => !o.hz.includes(h)).forEach((h) => p.push(`added hazard: ${J.hazText(h)}`));
      o.hz.filter((h) => !st.hz.includes(h)).forEach((h) => p.push(`removed hazard: ${J.hazText(h)}`));
      const om = new Map(o.ctl.map((c) => [lc(c), c])), nm = new Set(st.ctl.map(lc));
      st.ctl.forEach((c) => {
        const x = om.get(lc(c));
        if (!x) p.push(`added control: ${c.t}${c.tag ? ` [${c.tag}]` : ""}`);
        else if ((x.tag || "") !== (c.tag || "")) p.push(`control ${c.t} now [${c.tag || "no type"}]`);
      });
      o.ctl.forEach((c) => { if (!nm.has(lc(c))) p.push(`removed control: ${c.t}`); });
      if (rc(o.ri) !== rc(st.ri)) p.push(`initial risk ${rc(o.ri)} → ${rc(st.ri)}`);
      if (rc(o.rr) !== rc(st.rr)) p.push(`residual risk ${rc(o.rr)} → ${rc(st.rr)}`);
      if (p.length) { out.push(`${name}: ${p.join("; ")}`); steps.push(st.id); }
    });
    const ids = new Set(b.steps.map((st) => st.id));
    a.steps.filter((st) => !ids.has(st.id)).forEach((st) => out.push(`Step removed: ${st.act || "no activity"}`));
    const was = a.steps.map((st) => st.id).filter((id) => ids.has(id)), now = b.steps.map((st) => st.id).filter((id) => old.has(id));
    if (was.join() !== now.join()) out.push("Steps put in a new order");
    return { lines: out, steps };
  },
  /** Ticked prompts not yet covered: not on any step and not checked off on the Review page. */
  uncovered(j) {
    const onSteps = new Set(j.steps.flatMap((s) => s.hz)), done = new Set(j.pchk || []);
    return j.prompts.filter((k) => !onSteps.has(k) && !done.has(k));
  },
  /** "" when the reviewer has signed the current version; otherwise a plain note (a reminder, never a block). */
  reviewNote(j) {
    const J = NP.jsea, r = j.rev, v = J.ver(j);
    if (r.at && (r.ver || 0) >= v) return "";
    if (r.at) return r.left != null ? `No reviewer signature for Amendment ${v} (${r.name || "the reviewer"} marked as left the job).` : `${r.name || "The reviewer"} hasn't signed Amendment ${v} yet.`;
    if (r.note) return `${r.noteBy || r.name || "The reviewer"} sent comments and hasn't signed.`;
    return "Not reviewed yet: no reviewer signature.";
  },
  warnings(j) {
    const out = [], a = j.admin;
    if (a.from && a.to && a.to < a.from) out.push("Work ends before it starts (check the work dates)");
    const u = NP.jsea.uncovered(j);
    if (u.length) out.push(`${u.length} hazard prompt${u.length > 1 ? "s" : ""} not on a step yet (see Your hazard prompts)`);
    j.steps.forEach((s, i) => {
      if (!s.hz.length) out.push(`Step ${i + 1}: no hazards picked`);
      if (!s.ctl.length) out.push(`Step ${i + 1}: no controls`);
      if (!s.ri) out.push(`Step ${i + 1}: initial risk not rated`);
      if (!s.rr) out.push(`Step ${i + 1}: residual risk not rated`);
    });
    const r = NP.jsea.toResign(j);
    if (r.length) out.push(`Still to sign ${NP.jsea.vname(NP.jsea.ver(j))}: ${r.map((p) => p.name || "(no name)").join(", ")} (or mark them as left the job)`);
    if (!j.crew.length) out.push("No one has signed on yet");
    j.crew.forEach((c, i) => { if (!c.at) out.push(`Crew ${i + 1}${c.name ? ` (${c.name})` : ""}: not signed`); });
    return out;
  },

  /** Start a new draft from an old JSEA: same site, task, prompts and steps; new date, no signatures, no crew. */
  copyOf(old) {
    const J = NP.jsea, j = J.blank(), src = JSON.parse(JSON.stringify(old));
    Object.assign(j, {
      admin: { ...src.admin, date: J.today() },
      prep: { name: src.prep.name, at: null }, rev: { name: "", at: null },
      respIsPrep: src.respIsPrep, resp: src.resp,
      permits: src.permits, permitOther: src.permitOther, access: src.access || [], accessOther: src.accessOther || ["", ""], setup: src.setup,
      groups: src.groups, prompts: src.prompts,
      steps: src.steps.map((s) => ({ ...s, id: J.uid() })),
    });
    return j;
  },

  /** A built-in starter step by name (as typed on the step), or null. */
  builtIn(name) {
    const k = String(name || "").trim().toLowerCase();
    for (const [, list] of NP.JSEA.stepLib) for (const st of list) if (st.n.toLowerCase() === k) return st;
    return null;
  },
  /** Your saved steps: [{n, hz:[keys], ctl:[{t,tag}]}]. Older versions kept names only (lib.steps). */
  mine(lib) {
    if (!lib.mine) lib.mine = (lib.steps || []).map((n) => ({ n, hz: [], ctl: [] }));
    delete lib.steps;
    return lib.mine;
  },
  findMine(lib, name) { const k = String(name || "").trim().toLowerCase(); return NP.jsea.mine(lib).find((m) => m.n.toLowerCase() === k) || null; },
  /** Save a step's activity, hazards and controls (never its detail or ratings) under its name. */
  saveMine(lib, step) {
    const n = String(step.act || "").trim();
    if (!n) return lib;
    const entry = { n, hz: [...step.hz], ctl: step.ctl.map((c) => ({ t: c.t, tag: c.tag || "" })) };
    const list = NP.jsea.mine(lib), i = list.findIndex((m) => m.n.toLowerCase() === n.toLowerCase());
    if (i >= 0) list[i] = entry; else list.push(entry);
    return lib;
  },
  /** A typed step name is remembered (empty) so it shows under "Yours" next time. */
  learnStep(lib, act) {
    const a = String(act || "").trim();
    if (a && !NP.jsea.builtIn(a) && !NP.jsea.findMine(lib, a)) NP.jsea.mine(lib).push({ n: a, hz: [], ctl: [] });
    lib.mine = lib.mine.slice(-60);
    return lib;
  },
  /** A new step: from your saved step if you tapped one, otherwise empty with the starter suggestions. */
  stepFrom(lib, name, useMine) {
    const st = NP.jsea.newStep(name), m = useMine && NP.jsea.findMine(lib, name);
    if (m) { st.act = m.n; st.hz = [...m.hz]; st.ctl = m.ctl.map((c) => ({ ...c })); }
    return st;
  },
  /** Everything a starter step offers, for the card (ticked or not). */
  starterAll(step) {
    const b = NP.jsea.builtIn(step.act);
    return b ? { eg: b.eg, hz: b.hz.map(NP.jsea.hazKey), ctl: b.ctl.map(([t, tag]) => ({ t, tag })) } : { eg: "", hz: [], ctl: [] };
  },
  /** Built-in suggestions for a step that it doesn't have yet. */
  starter(step) {
    const b = NP.jsea.builtIn(step.act);
    if (!b) return { hz: [], ctl: [], eg: "" };
    const have = new Set(step.ctl.map((c) => c.t.toLowerCase()));
    return {
      eg: b.eg,
      hz: b.hz.map(NP.jsea.hazKey).filter((k) => !step.hz.includes(k)),
      ctl: b.ctl.filter(([t]) => !have.has(t.toLowerCase())).map(([t, tag]) => ({ t, tag })),
    };
  },

  /* ---------- CSV (reuse file: no signatures) ---------- */
  csv(j) {
    const J = NP.jsea, R = NP.RISK;
    const q = (x) => { const s = String(x ?? ""); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const line = (...c) => c.map(q).join(",");
    const rate = (r) => (r ? `${R.prob[r[0]]} x ${R.cons[r[1]]} = ${R.grid[r[0]][r[1]]}` : "");
    const yn = (v) => (v === "yes" ? "Yes" : v === "no" ? "No" : "");
    const s = j.setup, permits = NP.JSEA.permits.filter(([k]) => j.permits.includes(k)).map(([, t]) => t);
    const L = [
      "JSEA (NavPoint TEST)",
      line("Template", NP.JSEA.TEMPLATE),
      line("Department", j.admin.dept), line("Customer", j.admin.customer), line("Site", j.admin.site),
      line("Equipment", j.admin.equip), line("Equipment ID", j.admin.equipId), line("Job number", j.admin.jobNo), line("Site contact", j.admin.contact),
      line("Work starts", j.admin.from), line("Work ends", j.admin.to), line("Date", j.admin.date), line("Task", j.admin.task),
      line("Prepared by", j.prep.name), line("Prepared signed", j.prep.at ? new Date(j.prep.at).toISOString() : ""),
      line("Reviewed by", j.rev.name), line("Reviewed signed", j.rev.at ? new Date(j.rev.at).toISOString() : ""),
      line("Responsible person", J.respName(j)), line("Responsible is preparer", j.respIsPrep ? "Yes" : "No"),
      line("Permits", permits.join("\n")), line("Other permits", j.permitOther.filter((x) => x.trim()).join("\n")),
      line("Site access", NP.JSEA.access.filter(([k]) => j.access.includes(k)).map(([, t]) => t).join("\n")), line("Other site access", j.accessOther.filter((x) => x.trim()).join("\n")),
      line("Muster point", s.muster), line("First aid", s.firstAid), line("Emergency contact", s.contact), line("Hospital", s.hospital),
      line("Tools", s.tools), line("Barricades", yn(s.barricades)), line("Barricade note", s.barricadeNote),
      line("Simultaneous work", yn(s.simops)), line("Simultaneous note", s.simopsNote),
      line("Hazard prompts", j.prompts.map(J.hazText).join("\n")),
      "",
      line("Step", "Activity", "Detail", "Hazards", "Initial risk", "Controls", "Residual risk"),
    ];
    j.steps.forEach((st, i) => L.push(line(i + 1, st.act, st.detail, st.hz.map(J.hazText).join("\n"), rate(st.ri),
      J.sortCtl(st.ctl).map((c) => (c.tag ? `${c.t} [${c.tag}]` : c.t)).join("\n"), rate(st.rr))));
    L.push("", line("Crew", "Name", "Signed"));
    j.crew.forEach((c, i) => L.push(line(i + 1, c.name, c.at ? new Date(c.at).toISOString() : "")));
    return L.join("\r\n") + "\r\n";
  },

  /** Read a NavPoint JSEA CSV back as a NEW draft (no signatures, today's date, no crew). */
  fromCsv(text) {
    const J = NP.jsea, rows = NP.rack.csvRows(String(text || "").replace(/^﻿/, "").trim());
    if (!rows.length || rows[0][0].trim() !== "JSEA (NavPoint TEST)") throw "That isn't a NavPoint JSEA CSV (the first line should read \"JSEA (NavPoint TEST)\").";
    const head = {};
    let i = 1;
    for (; i < rows.length && rows[i][0] !== "Step"; i++) if (rows[i][0]) head[rows[i][0]] = rows[i][1] ?? "";
    if ((rows[i] || []).join(",") !== "Step,Activity,Detail,Hazards,Initial risk,Controls,Residual risk")
      throw "The steps table is missing or changed. Open the CSV exactly as NavPoint shared it.";
    const j = J.blank(), split = (s) => String(s || "").split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
    const yn = (s) => (s === "Yes" ? "yes" : s === "No" ? "no" : "");
    const day = (t) => (/^\d{4}-\d{2}-\d{2}$/.test(t || "") ? t : "");
    Object.assign(j.admin, {
      dept: NP.JSEA.depts.includes(head["Department"]) ? head["Department"] : "", customer: head["Customer"] || "", site: head["Site"] || "",
      equip: head["Equipment"] || "", equipId: head["Equipment ID"] || "", jobNo: head["Job number"] || "", contact: head["Site contact"] || "",
      from: day(head["Work starts"]), to: day(head["Work ends"]), task: head["Task"] || "",
    });
    j.prep.name = head["Prepared by"] || "";
    j.respIsPrep = head["Responsible is preparer"] !== "No";
    if (!j.respIsPrep) j.resp = head["Responsible person"] || "";
    const pm = split(head["Permits"]);
    j.permits = NP.JSEA.permits.filter(([, t]) => pm.includes(t)).map(([k]) => k);
    const po = split(head["Other permits"]);
    j.permitOther = [0, 1, 2].map((n) => po[n] || "");
    const ac = split(head["Site access"]), ao = split(head["Other site access"]);
    j.access = NP.JSEA.access.filter(([, t]) => ac.includes(t)).map(([k]) => k);
    j.accessOther = [0, 1].map((n) => ao[n] || "");
    Object.assign(j.setup, {
      muster: head["Muster point"] || "", firstAid: head["First aid"] || "", contact: head["Emergency contact"] || "", hospital: head["Hospital"] || "",
      tools: head["Tools"] || "", barricades: yn(head["Barricades"]), barricadeNote: head["Barricade note"] || "",
      simops: yn(head["Simultaneous work"]), simopsNote: head["Simultaneous note"] || "",
    });
    j.prompts = split(head["Hazard prompts"]).map(J.hazKey).filter((k) => !k.startsWith("x:"));
    j.groups = [...new Set(j.prompts.map((k) => k.split(".")[0]))];
    for (i++; i < rows.length; i++) {
      const r = rows[i];
      if (!r[0] && !r[1]) break;
      const st = J.newStep(r[1] || "");
      st.detail = r[2] || "";
      st.hz = split(r[3]).map(J.hazKey);
      st.ri = J.parseRating(r[4]); st.rr = J.parseRating(r[6]);
      st.ctl = split(r[5]).map((c) => {
        const m = /^(.*) \[(\w+)\]$/.exec(c);
        return m && NP.JSEA.tags.includes(m[2]) ? { t: m[1], tag: m[2] } : { t: c, tag: "" };
      });
      j.steps.push(st);
    }
    return j;
  },

  /* ---------- PDF (US Letter, built on the phone) ---------- */
  /** Characters the PDF's built-in fonts (WinAnsi) can't show are swapped for plain ones. */
  pdfText(s) {
    const W = { "€": 128, "‚": 130, "„": 132, "…": 133, "•": 149, "–": 150, "—": 151, "‘": 145, "’": 146, "“": 147, "”": 148, "™": 153 };
    const swap = { "″": '"', "′": "'", "≥": ">=", "≤": "<=", "→": "->", "←": "<-", "✓": "v", "−": "-", "×": "x" };
    let out = "";
    for (const ch of String(s ?? "").normalize("NFC")) {
      const c = ch.codePointAt(0);
      if (swap[ch]) out += swap[ch];
      else if (W[ch]) out += String.fromCharCode(W[ch]);
      else if (Object.values(W).includes(c)) out += ch;   // already converted (safe to run twice)
      else if (c === 9 || c === 10) out += " ";
      else if ((c >= 32 && c < 127) || (c >= 160 && c <= 255)) out += ch === "×" ? "x" : ch;
      else if (c >= 0x1F000) out += "";
      else out += "?";
    }
    return out;
  },

  pdf(j, sigs = {}, opt = {}) {
    const J = NP.jsea, R = NP.RISK, PW = 612, PH = 792, M = 36, CW = PW - 2 * M, TOP = 92, BOT = 750;
    const measure = opt.measure || ((t, size, bold) => t.length * size * (bold ? 0.56 : 0.5));
    const pages = [];
    let ops = [], y = TOP;
    const images = [];   // {name, bytes, w, h}
    const fmt = (n) => (Math.round(n * 100) / 100).toString();
    const esc = (t) => J.pdfText(t).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const rgb = (hex) => [1, 3, 5].map((i) => fmt(parseInt(hex.slice(i, i + 2), 16) / 255)).join(" ");
    const text = (x, yy, t, size = 9, bold = false, color = "#000000") => {
      ops.push(`BT /${bold ? "F2" : "F1"} ${size} Tf ${rgb(color)} rg ${fmt(x)} ${fmt(PH - yy)} Td (${esc(t)}) Tj ET`);
    };
    const rect = (x, yy, w, h, fill, stroke) => {
      if (fill) ops.push(`${rgb(fill)} rg ${fmt(x)} ${fmt(PH - yy - h)} ${fmt(w)} ${fmt(h)} re f`);
      if (stroke) ops.push(`0.6 w ${rgb(stroke)} RG ${fmt(x)} ${fmt(PH - yy - h)} ${fmt(w)} ${fmt(h)} re S`);
    };
    const wrap = (t, width, size, bold) => {
      const out = [];
      for (const para of String(t ?? "").split("\n")) {
        let cur = "";
        for (let word of J.pdfText(para).split(" ")) {
          while (measure(word, size, bold) > width && word.length > 1) {   // very long word: break it
            let k = word.length;
            while (k > 1 && measure(word.slice(0, k), size, bold) > width) k--;
            if (cur) { out.push(cur); cur = ""; }
            out.push(word.slice(0, k)); word = word.slice(k);
          }
          const tryLine = cur ? cur + " " + word : word;
          if (measure(tryLine, size, bold) <= width) cur = tryLine;
          else { if (cur) out.push(cur); cur = word; }
        }
        out.push(cur);
      }
      return out;
    };
    const image = (key, x, yy, maxW, maxH) => {
      const s = sigs[key];
      if (s && s.strokes && s.strokes.length) {   // vector: crisp and small
        const sc = Math.min(maxW / 600, maxH / 200), P = (q) => `${fmt(x + q[0] * sc)} ${fmt(PH - yy - q[1] * sc)}`;
        const out = ["q 0 0 0 RG 1.1 w 1 J 1 j"];
        for (const st of s.strokes) {
          const pts = J.strokePts(st);
          if (!pts.length) continue;
          out.push(`${P(pts[0])} m`, ...pts.slice(1).map((q) => `${P(q)} l`), "S");
        }
        ops.push(out.concat("Q").join("\n"));
        return true;
      }
      if (!s || !s.img) return false;
      let im = images.find((i) => i.key === key);
      if (!im) {
        const b64 = s.img.split(",")[1] || "";
        const bin = typeof atob === "function" ? atob(b64) : Buffer.from(b64, "base64").toString("binary");
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        images.push((im = { key, name: `Im${images.length + 1}`, bytes, w: s.w, h: s.h }));
      }
      const sc = Math.min(maxW / im.w, maxH / im.h), w = im.w * sc, h = im.h * sc;
      ops.push(`q ${fmt(w)} 0 0 ${fmt(h)} ${fmt(x)} ${fmt(PH - yy - h)} cm /${im.name} Do Q`);
      return true;
    };
    const newPage = () => { pages.push(ops); ops = []; y = TOP; };
    const need = (h) => { if (y + h > BOT) newPage(); };
    const when = (t) => (t ? new Date(t).toLocaleString("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }) : "");
    const section = (t) => { need(40); y += 6; rect(M, y, CW, 15, "#e4e4e4"); text(M + 5, y + 11, t, 10, true); y += 21; };
    const kv = (x, w, label, value) => {   // label above, value wrapped below; returns height
      text(x, y + 7, label, 7, true, "#555555");
      const lines = wrap(value || "—", w, 9, false);
      lines.forEach((l, i) => text(x, y + 18 + i * 11, l, 9));
      return 12 + lines.length * 11;
    };
    const row = (cells) => {   // [[label, value, widthFraction], ...] side by side
      const hs = [];
      let x = M;
      const heights = cells.map(([, v, f]) => 12 + wrap(v || "—", CW * f - 8, 9, false).length * 11);
      need(Math.max(...heights) + 4);
      for (const [l, v, f] of cells) { hs.push(kv(x, CW * f - 8, l, v)); x += CW * f; }
      y += Math.max(...hs) + 4;
    };
    const box = (x, yy, on) => {
      rect(x, yy, 8, 8, null, "#000000");
      if (on) ops.push(`0.9 w 0 0 0 RG ${fmt(x + 1.5)} ${fmt(PH - yy - 1.5)} m ${fmt(x + 6.5)} ${fmt(PH - yy - 6.5)} l S ${fmt(x + 6.5)} ${fmt(PH - yy - 1.5)} m ${fmt(x + 1.5)} ${fmt(PH - yy - 6.5)} l S`);
    };
    const yn = (v) => (v === "yes" ? "Yes" : v === "no" ? "No" : "—");
    const V = J.ver(j), amends = (j.amend || []).map((a) => ({ ...a, d: J.changes(j, a) }));
    const mark = {};   // step id -> latest amendment that changed it
    amends.forEach((a) => a.d.steps.forEach((id) => (mark[id] = a.n)));
    const vshort = (v) => (v ? "A" + v : "original");
    const signedLine = (p, width) => {   // "Signed A1" / "Signed original", and earlier signings
      // one earlier signing per entry, wrapped to the column, so it never overflows however many amendments
      const prev = (p.prev || []).flatMap((h, i) => wrap(`${i ? "" : "Before: "}${vshort(h.ver)}${h.name && (h.other || !J.samePerson(h.name, p.name)) ? ` ${h.name}` : ""} ${when(h.at)}`, width || 150, 6.5, false));
      return { label: (V && p.at ? `Signed ${vshort(p.ver || 0)}` : "Signed") + (p.at && p.remote ? " (remote)" : ""), prev };
    };
    const status = (p, drew) => {   // the words in place of a drawing
      if (drew) return "";
      if (p.at && (p.ver || 0) < V) return p.left != null ? `Left the job before Amendment ${p.left}` : `Not yet signed Amendment ${V}`;
      return p.at ? opt.noDrawing || "Signed (drawing no longer on the phone)" : "Not signed";
    };
    const riskColor = { LOW: "#90ee90", MED: "#ffffe0", HIGH: "#ffd580", EXT: "#ffcccb" };

    // ---- Admin
    section("1. Job");
    const A = j.admin;
    row([["Customer", A.customer, 0.45], ["Site", A.site, 0.3], ["Department", A.dept, 0.25]]);
    row([["Equipment", A.equip, 0.45], ["Equipment ID / serial", A.equipId, 0.3], ["Job / work order no.", A.jobNo, 0.25]]);
    row([["Work dates", J.workDates(A), 0.45], ["Customer contact on site", A.contact, 0.3], ["Date prepared", A.date, 0.25]]);
    row([["Task / project / activity", A.task, 1]]);
    // ---- Parties
    section("2. Parties");
    const party = (label, p, key) => {
      const pv = signedLine(p, CW - 382).prev, h = Math.max(44, 37 + pv.length * 8);
      need(h + 2);
      text(M, y + 7, label, 7, true, "#555555");
      text(M, y + 20, p.name || "—", 10);
      const drew = p.at ? image(key, M + 200, y, 150, 36) : false, sl = signedLine(p, CW - 382);
      if (!drew) text(M + 200, y + 20, status(p, drew), 8, false, "#555555");
      text(M + 380, y + 7, sl.label, 7, true, "#555555");
      text(M + 380, y + 20, when(p.at) || "—", 9);
      sl.prev.forEach((l, i) => text(M + 380, y + 31 + i * 8, l, 6.5, false, "#555555"));
      ops.push(`0.4 w 0.7 0.7 0.7 RG ${M} ${fmt(PH - y - (h - 4))} m ${M + CW} ${fmt(PH - y - (h - 4))} l S`);
      y += h;
    };
    party("Prepared by", j.prep, "prep");
    party("Reviewed by", j.rev, "rev");
    if (j.rev.note) row([[j.rev.noteBy && !J.samePerson(j.rev.noteBy, j.rev.name) ? `Comments from ${j.rev.noteBy}` : "Reviewer's comments", j.rev.note, 1]]);
    row([["Responsible person", J.respName(j), 1]]);
    // ---- Permits
    section("3. Permits & site access");
    const boxes = (label, pl) => {
      need(28); text(M, y + 8, label, 8.5, true); y += 13;
      for (let i = 0; i < pl.length; i += 2) {
        need(14);
        for (let c = 0; c < 2 && i + c < pl.length; c++) {
          const x = M + c * (CW / 2);
          box(x, y, pl[i + c][1]); text(x + 13, y + 7.5, pl[i + c][0], 9);
        }
        y += 14;
      }
      y += 3;
    };
    boxes("Required permits", [...NP.JSEA.permits.map(([k, t]) => [t, j.permits.includes(k)]), ...j.permitOther.filter((x) => x.trim()).map((t) => [t, true])]);
    boxes("Site access & training", [...NP.JSEA.access.map(([k, t]) => [t, (j.access || []).includes(k)]), ...(j.accessOther || []).filter((x) => x.trim()).map((t) => [t, true])]);
    // ---- Job setup
    section("4. Job setup");
    row([["Muster point", j.setup.muster, 0.5], ["Nearest first aid", j.setup.firstAid, 0.5]]);
    row([["Emergency contact / radio channel", j.setup.contact, 0.5], ["Nearest hospital", j.setup.hospital, 0.5]]);
    row([["Tools required", j.setup.tools, 1]]);
    row([["Barricades", `${yn(j.setup.barricades)}${j.setup.barricadeNote ? ": " + j.setup.barricadeNote : ""}`, 0.5],
         ["Simultaneous work nearby", `${yn(j.setup.simops)}${j.setup.simopsNote ? ": " + j.setup.simopsNote : ""}`, 0.5]]);
    // ---- Hazard prompts
    section("5. Hazard prompts considered");
    const byGroup = NP.JSEA.prompts.map(([g, gname, items]) => [gname, items.filter(([i]) => j.prompts.includes(`${g}.${i}`)).map(([, t]) => t)]).filter(([, t]) => t.length);
    if (!byGroup.length) { need(14); text(M, y + 9, "None ticked.", 9); y += 14; }
    for (const [gname, items] of byGroup) {
      const lines = wrap(items.join("; "), CW - 150, 8.5, false);
      need(lines.length * 10.5 + 4);
      text(M, y + 8, gname, 8.5, true);
      lines.forEach((l, i) => text(M + 150, y + 8 + i * 10.5, l, 8.5));
      y += lines.length * 10.5 + 4;
    }
    // ---- Steps table
    section("6. Job steps");
    const cols = [["#", 18], ["Key activity", 104], ["Hazards", 124], ["Initial risk", 60], ["Control measures", 174], ["Residual risk", 60]];
    const head = () => {
      let x = M;
      rect(M, y, CW, 14, "#d0d0d0", "#000000");
      for (const [t, w] of cols) { text(x + 3, y + 10, t, 7.5, true); x += w; }
      y += 14;
    };
    if (!j.steps.length) { need(14); text(M, y + 9, "No steps.", 9); y += 14; } else { need(40); head(); }
    j.steps.forEach((s, n) => {
      const cells = [
        mark[s.id] ? [String(n + 1), "A" + mark[s.id]] : [String(n + 1)],
        wrap(s.act + (s.detail ? ` — ${s.detail}` : ""), cols[1][1] - 6, 8, false),
        s.hz.flatMap((h) => wrap("• " + J.hazText(h), cols[2][1] - 6, 8, false)),
        null,
        J.sortCtl(s.ctl).flatMap((c) => wrap("• " + c.t + (c.tag ? ` [${c.tag}]` : ""), cols[4][1] - 6, 8, false)),
        null,
      ];
      const h = Math.max(1, ...cells.map((c) => (c ? c.length : 0))) * 10 + 6;
      if (y + h > BOT) { newPage(); head(); }
      let x = M;
      cols.forEach(([, w], ci) => {
        const r = ci === 3 ? s.ri : ci === 5 ? s.rr : undefined;
        if (r !== undefined) {
          const rt = J.rating(r);
          rect(x, y, w, h, rt ? riskColor[rt.code] : null, "#000000");
          if (rt) {
            text(x + 3, y + 10, rt.word, 8, true);
          } else text(x + 3, y + 10, "—", 8);
        } else {
          rect(x, y, w, h, null, "#000000");
          (cells[ci] || []).forEach((l, i) => text(x + 3, y + 10 + i * 10, l, 8));
        }
        x += w;
      });
      y += h;
    });
    // ---- Amendments (changes after submission)
    let sn = 7;
    if (amends.length) {
      section(`${sn++}. Amendments`);
      for (const a of amends) {
        const head = `Amendment ${a.n} · ${when(a.at)}${a.by ? " · by " + a.by : ""}`;
        const why = wrap("Why: " + (a.why || "—"), CW, 9, false);
        const lines = (a.d.lines.length ? a.d.lines : ["No changes recorded."]).map((l) => wrap("• " + l, CW - 18, 8.5, false));
        need(14 + why.length * 11 + Math.min(3, lines[0].length) * 10.5);
        text(M, y + 10, head, 9.5, true); y += 14;
        why.forEach((l) => { text(M, y + 9, l, 9); y += 11; });
        for (const ls of lines) {
          need(ls.length * 10.5);
          ls.forEach((l, i) => text(M + (i ? 16 : 6), y + 9 + i * 10.5, l, 8.5));   // each wrapped line on its own line
          y += ls.length * 10.5;
        }
        y += 6;
      }
      need(14);
      text(M, y + 8, "A1, A2 … beside a step number: that step changed in that amendment.", 7.5, false, "#555555"); y += 14;
    }
    // ---- Sign-on
    const st = wrap(NP.JSEA.statement, CW, 9, false);
    need(40 + st.length * 11 + 6 + 44);   // keep the heading, statement and first name together
    section(`${sn}. Crew sign-on`);
    st.forEach((l, i) => text(M, y + 9 + i * 11, l, 9, false, "#333333"));
    y += st.length * 11 + 6;
    if (!j.crew.length) { need(14); text(M, y + 9, "No one has signed on.", 9); y += 14; }
    j.crew.forEach((c, i) => {
      const pv = signedLine(c, CW - 404).prev, h = Math.max(40, 33 + pv.length * 8);
      need(h + 4);
      rect(M, y, CW, h, null, "#999999");
      text(M + 5, y + 14, `${i + 1}. ${c.name || "—"}`, 10);
      const drew = c.at ? image("crew_" + c.k, M + 210, y + 2, 170, 36) : false, sl = signedLine(c, CW - 404);
      if (!drew) text(M + 210, y + 22, status(c, drew), 8, false, "#555555");
      text(M + 400, y + 12, sl.label, 7, true, "#555555");
      text(M + 400, y + 24, when(c.at) || "—", 9);
      sl.prev.forEach((l, i) => text(M + 400, y + 34 + i * 8, l, 6.5, false, "#555555"));
      y += h + 2;
    });
    pages.push(ops);

    // ---- page frame (title, TEST band, footer) with page numbers
    const now = when(opt.now || Date.now()), N = pages.length;
    const framed = pages.map((p, i) => {
      ops = [];
      text(M, 44, "Job Safety & Environmental Analysis (JSEA)", 14, true);
      if (V) { const at = `Amendment ${V} · ${when(j.amend[V - 1].at)}`; text(M + CW - measure(at, 9, true), 44, at, 9, true, "#c0392b"); }
      text(M, 58, J.title(j), 9, false, "#333333");
      rect(M, 66, CW, 16, "#c0392b");
      text(M + 6, 77.5, NP.JSEA.TEST_BANNER, 9.5, true, "#ffffff");
      text(M, 770, `${NP.JSEA.TEMPLATE} · generated ${now}${opt.footNote ? " · " + opt.footNote : ""}`, 7.5, false, "#555555");
      const pg = `Page ${i + 1} of ${N}`;
      text(M + CW - measure(pg, 7.5, false), 770, pg, 7.5, false, "#555555");
      return ops.concat(p).join("\n");
    });

    // ---- write the file
    const enc = (s) => { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; };
    const parts = [], offsets = [];
    let len = 0;
    const put = (x) => { const b = typeof x === "string" ? enc(x) : x; parts.push(b); len += b.length; };
    const obj = (n, body) => { offsets[n] = len; put(`${n} 0 obj\n`); (Array.isArray(body) ? body : [body]).forEach(put); put("\nendobj\n"); };
    put("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
    const imgBase = 5, pageBase = imgBase + images.length;
    const xobj = images.length ? `/XObject << ${images.map((im, i) => `/${im.name} ${imgBase + i} 0 R`).join(" ")} >>` : "";
    const res = `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> ${xobj} >>`;
    obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
    obj(2, `<< /Type /Pages /Count ${N} /Kids [${framed.map((_, i) => `${pageBase + i * 2} 0 R`).join(" ")}] >>`);
    obj(3, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    obj(4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
    images.forEach((im, i) => obj(imgBase + i, [`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>\nstream\n`, im.bytes, "\nendstream"]));
    framed.forEach((content, i) => {
      obj(pageBase + i * 2, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] ${res} /Contents ${pageBase + i * 2 + 1} 0 R >>`);
      obj(pageBase + i * 2 + 1, [`<< /Length ${content.length} >>\nstream\n`, content, "\nendstream"]);
    });
    const count = pageBase + N * 2, xref = len;
    let x = `xref\n0 ${count}\n0000000000 65535 f \n`;
    for (let n = 1; n < count; n++) x += String(offsets[n]).padStart(10, "0") + " 00000 n \n";
    put(x + `trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    const out = new Uint8Array(len);
    let o = 0;
    for (const b of parts) { out.set(b, o); o += b.length; }
    return out;
  },
};

/* ---------- link test: will a long link survive the user's email? (before building remote review) ---------- */
NP.linkTest = {
  SIZES: [[4000, "4 KB"], [12000, "12 KB"], [24000, "24 KB"]],
  data(n) {   // made-up characters that look like packed data (same every time for a size)
    const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    let x = n >>> 0, s = "";
    for (let i = 0; i < n; i++) { x = (Math.imul(x ^ (x >>> 15), 2246822507) + 0x9e3779b9) >>> 0; s += A[x & 63]; }
    return s;
  },
  sum(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h.toString(16).padStart(8, "0"); },
  url(base, n) { const d = NP.linkTest.data(n); return `${base}#lt/${n}/${NP.linkTest.sum(d)}/${d}`; },
  /** Read "lt/<size>/<sum>/<data>" (the part after #). */
  check(hash) {
    const m = /^lt\/(\d+)\/([0-9a-f]{8})\/(.*)$/s.exec(hash);
    if (!m) return { ok: false, n: 0, got: 0, why: "The link is cut short or changed before the data." };
    const n = +m[1], d = m[3];
    if (d.length !== n) return { ok: false, n, got: d.length, why: `It arrived with ${d.length.toLocaleString()} of ${n.toLocaleString()} characters.` };
    if (NP.linkTest.sum(d) !== m[2]) return { ok: false, n, got: d.length, why: "All the characters arrived, but some were changed." };
    return { ok: true, n, got: d.length };
  },
  page(view, hash) {
    const r = NP.linkTest.check(hash), size = (NP.linkTest.SIZES.find(([n]) => n === r.n) || [0, `${Math.round(r.n / 1000)} KB`])[1];
    view.innerHTML = `<section class="card"><h1>Link test</h1>
      ${r.ok ? `<p class="js-ok">✓ The ${size} link arrived intact.</p><p>Remote review links of this size will work by this route.</p>`
        : `<div class="error"><strong>✗ The ${r.n ? size + " " : ""}link was damaged.</strong> ${r.why}</div><p>Remote review would need the attached-file route for links this long, by this route.</p>`}
      <p class="note">Note which sizes passed and how you opened them (Outlook on a computer, phone mail app, text).</p>
      <p><button type="button" class="btn" data-nav="linktest">Back to Link test</button></p></section>`;
  },
};
NP.tools.linktest = function () {
  const base = location.href.split("#")[0];
  const text = "NavPoint link test. Tap each link; NavPoint says whether it arrived intact.\n\n" +
    NP.linkTest.SIZES.map(([n, label]) => `${label}:\n${NP.linkTest.url(base, n)}`).join("\n\n") + "\n";
  const msg = NP.$("ltMsg"), box = NP.$("ltText");
  NP.$("ltShare").onclick = async () => {
    msg.textContent = "";
    if (!navigator.share) { msg.textContent = "This browser can't share. Use Copy them, then paste into an email."; return; }
    try { await navigator.share({ title: "NavPoint link test", text }); } catch (e) { if (e && e.name !== "AbortError") msg.textContent = "Couldn't share: " + e.message; }
  };
  NP.$("ltCopy").onclick = async () => {
    box.hidden = false; box.value = text;
    try { await navigator.clipboard.writeText(text); msg.textContent = "Copied. Paste into an email to yourself."; }
    catch { box.select(); msg.textContent = "Select all in the box below and copy it."; }
  };
};

/* ---------- signature store (IndexedDB; falls back to memory if the browser blocks it) ---------- */
NP.jseaSigs = (() => {
  const mem = {};
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((ok) => {
    try {
      const r = indexedDB.open("navpoint", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("jsea_sigs", { keyPath: "id" });
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ok(null);
    } catch { ok(null); }
  }));
  const tx = async (mode, fn) => {
    const d = await db();
    if (!d) return fn(null);
    return new Promise((ok) => {
      const t = d.transaction("jsea_sigs", mode), st = t.objectStore("jsea_sigs");
      const r = fn(st);
      t.oncomplete = () => ok(r && "result" in r ? r.result : undefined);
      t.onerror = () => ok(undefined);
    });
  };
  return {
    async get(id) { const r = await tx("readonly", (st) => (st ? st.get(id) : null)); return (r && r.sigs) || mem[id] || {}; },
    async put(id, sigs) { mem[id] = sigs; await tx("readwrite", (st) => st && st.put({ id, sigs })); },
    async del(id) { delete mem[id]; await tx("readwrite", (st) => st && st.delete(id)); },
  };
})();

/* ------------------------------------------------------------------ */
NP.tools["form-jsea"] = function () {
  const J = NP.jsea, D = NP.JSEA, R = NP.RISK, $ = NP.$;
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
  let all = load(J.STORE, { list: [] }).list.map(J.norm);
  let lib = load(J.LIB, {});
  if (lib.controls) { delete lib.controls; try { localStorage.setItem(J.LIB, JSON.stringify(lib)); } catch {} }   // "From your list" was removed in 3.24.0
  let cur = null, sigs = {}, panel = "admin";
  const PANELS = [["admin", "Job"], ["permits", "Permits"], ["prompts", "Prompts"], ["steps", "Steps"], ["review", "Review"], ["sign", "Sign"], ["share", "Share"]];
  const CONTENT = ["admin", "permits", "prompts", "steps"];   // edits here after someone signed are flagged

  const saveAll = () => { try { localStorage.setItem(J.STORE, JSON.stringify({ list: all })); } catch {} };
  const saveLib = () => { try { localStorage.setItem(J.LIB, JSON.stringify(lib)); } catch {} };
  let tmr = null;
  const flush = () => { clearTimeout(tmr); if (cur) saveAll(); };   // save now: changing pages, or the app going to the background
  NP.jseaFlush = flush;
  if (!NP.jseaFlushHooked) {
    NP.jseaFlushHooked = true;
    addEventListener("pagehide", () => NP.jseaFlush && NP.jseaFlush());
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && NP.jseaFlush) NP.jseaFlush(); });
  }
  const touch = () => { if (!cur) return; cur.updated = Date.now(); if (CONTENT.includes(panel)) cur.editedAt = cur.updated; clearTimeout(tmr); tmr = setTimeout(saveAll, 300); };
  const show = (which) => { $("jsList").hidden = which !== "list"; $("jsEdit").hidden = which !== "edit"; };

  /* ---------- list ---------- */
  function renderList() {
    show("list");
    const box = $("jsItems");
    all.sort((a, b) => b.updated - a.updated);
    if (!all.length) { box.innerHTML = '<p class="note">No JSEAs on this phone yet.</p>'; return; }
    box.innerHTML = all.map((j) => `
      <div class="js-item" data-id="${j.id}">
        <div class="js-item-t">${esc(J.title(j))}</div>
        <div class="js-item-s">${esc(J.workDates(j.admin) || j.admin.date || "")} · ${esc(j.admin.dept || "—")} · <span class="js-st js-st-${j.status}">${J.amending(j) ? `Amendment ${J.ver(j)}` : j.status === "submitted" ? `${j.closedAt ? "Closed" : "Submitted"}${J.ver(j) ? ` · A${J.ver(j)}` : ""}` : j.prep.at ? "Signed" : "Draft"}</span></div>
        <div class="row">
          <button type="button" class="btn" data-act="open">Open</button>
          <button type="button" class="btn" data-act="copy">Copy</button>
          <button type="button" class="btn" data-act="del">Delete</button>
        </div>
      </div>`).join("");
  }
  $("jsItems").onclick = async (e) => {
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    const j = all.find((x) => x.id === b.closest(".js-item").dataset.id);
    if (b.dataset.act === "open") open(j, j.status === "submitted" ? "share" : "admin");
    if (b.dataset.act === "copy") { const c = J.copyOf(j); all.push(c); saveAll(); open(c, "admin"); }
    if (b.dataset.act === "del" && confirm(`Delete "${J.title(j)}" from this phone? This can't be undone.`)) {
      all = all.filter((x) => x !== j); saveAll(); await NP.jseaSigs.del(j.id); renderList();
    }
  };
  /* a reviewer's reply, pasted (on an iPhone a tapped link can't reach the home-screen app) */
  const useReply = (t) => {
    const r = NP.jseaLink.findReply(t);
    if (r && r.data) { location.hash = "#rs/" + r.data; return true; }
    $("jsPasteBox").hidden = false;
    $("jsPasteErr").textContent = r && r.request ? "That's the review link you sent. Paste the link the reviewer sent back." : t.trim() ? "No reviewer's reply found in that. Copy the whole link from their email and try again." : "";
    return false;
  };
  $("jsPasteReply").onclick = async () => {
    $("jsPasteErr").textContent = "";
    let t = "";
    try { t = await navigator.clipboard.readText(); } catch {}
    if (useReply(t)) return;
    $("jsPasteBox").hidden = false; $("jsPasteText").focus();
  };
  $("jsPasteGo").onclick = () => useReply($("jsPasteText").value);
  $("jsNew").onclick = () => { const j = J.blank(); all.push(j); saveAll(); open(j, "admin"); };
  $("jsImport").onchange = async () => {
    const f = $("jsImport").files[0];
    $("jsListErr").textContent = "";
    if (!f) return;
    try {
      if (f.size > 1e6) throw "That file is too big to be a JSEA.";
      const j = J.fromCsv(await f.text()); all.push(j); saveAll(); open(j, "admin");
    } catch (msg) { $("jsListErr").textContent = String(msg); }
    $("jsImport").value = "";
  };

  /* ---------- my saved steps and controls ---------- */
  function renderLib() {
    const mine = J.mine(lib);
    $("jsLibBody").innerHTML = `
      <p class="note">Steps you save (Save as my step) come back filled in under "Yours". Remove them here.</p>
      <h3>Steps (${mine.length})</h3>
      ${mine.map((m, i) => `<div class="js-ctl" data-li="${i}"><span><strong>${esc(m.n)}</strong><br><small>${m.hz.length} hazard${m.hz.length === 1 ? "" : "s"} · ${m.ctl.length} control${m.ctl.length === 1 ? "" : "s"}</small></span>
        <button type="button" class="js-ic" data-lop="delstep" aria-label="Delete saved step">✕</button></div>`).join("") || '<p class="note">None yet.</p>'}`;
  }
  $("jsLibBox").addEventListener("toggle", () => { if ($("jsLibBox").open) renderLib(); });
  $("jsLibBody").addEventListener("click", (e) => {
    const el = e.target.closest("[data-lop]");
    if (!el) return;
    const i = +el.closest("[data-li]").dataset.li, op = el.dataset.lop;
    if (op === "delstep") { const m = J.mine(lib)[i]; if (confirm(`Delete your saved step "${m.n}"? JSEAs that already use it keep it.`)) lib.mine.splice(i, 1); }
    saveLib(); renderLib();
  });

  async function open(j, p) {
    cur = j; sigs = await NP.jseaSigs.get(j.id); panel = p;
    show("edit"); renderPanel();
  }

  /* ---------- editor ---------- */
  function renderNav() {
    const ro = cur.status === "submitted", open = (k) => k === "review" || k === "share" || (k === "sign" && J.crewOpen(cur));
    $("jsNav").innerHTML = PANELS.map(([k, t], i) => `<button type="button" data-p="${k}" class="${k === panel ? "on" : ""}" ${ro && !open(k) ? "disabled" : ""}>${i + 1}. ${t}</button>`).join("");
    $("jsHead").textContent = J.title(cur);
    const i = PANELS.findIndex(([k]) => k === panel);
    $("jsPrev").disabled = i === 0 || (ro && !open(PANELS[i - 1][0]));
    $("jsNext").textContent = i === PANELS.length - 1 ? "Done" : `Next: ${PANELS[i + 1][1]}`;
  }
  $("jsNav").onclick = (e) => { const b = e.target.closest("button[data-p]"); if (b) { panel = b.dataset.p; renderPanel(); } };
  $("jsPrev").onclick = () => { const i = PANELS.findIndex(([k]) => k === panel); if (i > 0) { panel = PANELS[i - 1][0]; renderPanel(); } };
  $("jsNext").onclick = () => {
    const i = PANELS.findIndex(([k]) => k === panel);
    if (i < PANELS.length - 1) { panel = PANELS[i + 1][0]; renderPanel(); } else { saveAll(); renderList(); }
  };
  $("jsBack").onclick = () => { saveAll(); renderList(); };

  const field = (label, path, opts = {}) => {
    const v = path.split(".").reduce((o, k) => o[k], cur);
    if (opts.select) return `<label class="field"><span>${label}</span><select data-f="${path}"><option value="">Choose…</option>${opts.select.map((o) => `<option${o === v ? " selected" : ""}>${esc(o)}</option>`).join("")}</select></label>`;
    if (opts.area) return `<label class="field"><span>${label}</span><textarea data-f="${path}" rows="${opts.area}" placeholder="${esc(opts.ph || "")}">${esc(v)}</textarea></label>`;
    return `<label class="field"><span>${label}</span><input data-f="${path}" type="${opts.type || "text"}" autocomplete="off" value="${esc(v)}" placeholder="${esc(opts.ph || "")}"></label>`;
  };
  const yesNo = (label, path) => {
    const v = path.split(".").reduce((o, k) => o[k], cur);
    return `<div class="row"><strong class="lbl">${label}</strong>${["yes", "no"].map((o) => `<label class="check"><input type="radio" name="${path}" data-f="${path}" value="${o}"${v === o ? " checked" : ""}> ${o === "yes" ? "Yes" : "No"}</label>`).join("")}</div>`;
  };
  const setPath = (path, val) => { const ks = path.split("."); let o = cur; ks.slice(0, -1).forEach((k) => (o = o[k])); o[ks[ks.length - 1]] = val; };
  $("jsBody").addEventListener("input", (e) => {
    const el = e.target.closest("[data-f]");
    if (!el) return;
    setPath(el.dataset.f, el.type === "checkbox" ? el.checked : el.value);
    if (/^admin\.(customer|site|equip|task)$/.test(el.dataset.f)) $("jsHead").textContent = J.title(cur);
    if (el.dataset.f === "respIsPrep") renderPanel();
    touch();
  });
  $("jsBody").addEventListener("change", (e) => {   // radios and selects
    const el = e.target.closest("[data-f]");
    if (el && (el.type === "radio" || el.tagName === "SELECT")) { setPath(el.dataset.f, el.value); touch(); }
  });

  function renderPanel() {
    flush();
    renderNav();
    const b = $("jsBody");
    window.scrollTo(0, 0);
    if (panel === "admin") {
      b.innerHTML = `<h2>Job</h2>
        ${field("Department", "admin.dept", { select: D.depts })}
        ${field("Customer", "admin.customer", { ph: "Company name" })}
        ${field("Site", "admin.site", { ph: "e.g., city, state, or plant name" })}
        ${field("Equipment", "admin.equip", { ph: "e.g., apron feeder" })}
        ${field("Equipment ID / serial", "admin.equipId", { ph: "optional" })}
        ${field("Job / work order no.", "admin.jobNo", { ph: "optional" })}
        ${field("Customer contact on site", "admin.contact", { ph: "optional: name, phone or radio" })}
        <div class="js-dates">${field("Work starts", "admin.from", { type: "date" })}${field("Work ends", "admin.to", { type: "date" })}</div>
        ${field("Date prepared", "admin.date", { type: "date" })}
        ${field("Task / project / activity", "admin.task", { ph: "e.g., Replace drive pinion" })}
        <h2>People</h2>
        ${field("Prepared by", "prep.name", { ph: "Your name" })}
        <label class="check"><input type="checkbox" data-f="respIsPrep"${cur.respIsPrep ? " checked" : ""}> Responsible person is the preparer</label>
        ${cur.respIsPrep ? "" : field("Responsible person", "resp", { ph: "Name" })}
        <p class="note">Signatures are on the Sign page. The reviewer signs there too.</p>`;
    }
    if (panel === "permits") {
      b.innerHTML = `<h2>Required permits</h2>
        <div class="js-checks">${D.permits.map(([k, t]) => `<label class="check"><input type="checkbox" data-permit="${k}"${cur.permits.includes(k) ? " checked" : ""}> ${esc(t)}</label>`).join("")}</div>
        ${[0, 1, 2].map((i) => field(`Other permit ${i + 1}`, `permitOther.${i}`, { ph: "optional" })).join("")}
        <h2>Site access &amp; training</h2>
        <p class="note">What this site needs at the gate. Check before you travel.</p>
        <div class="js-checks">${D.access.map(([k, t]) => `<label class="check"><input type="checkbox" data-access="${k}"${cur.access.includes(k) ? " checked" : ""}> ${esc(t)}</label>`).join("")}</div>
        ${[0, 1].map((i) => field(`Other ${i + 1}`, `accessOther.${i}`, { ph: "optional, e.g., fit test" })).join("")}
        <h2>Job setup</h2>
        <h3>Emergency</h3>
        ${field("Muster point", "setup.muster")}
        ${field("Nearest first aid", "setup.firstAid")}
        ${field("Emergency contact / radio channel", "setup.contact")}
        ${field("Nearest hospital", "setup.hospital")}
        ${field("Tools required", "setup.tools", { area: 3, ph: "e.g., 3/4 in torque wrench, 2 t chain hoist, mag drill" })}
        ${yesNo("Barricades:", "setup.barricades")}
        ${field("Barricade note", "setup.barricadeNote", { ph: "optional: where, what type" })}
        ${yesNo("Simultaneous work:", "setup.simops")}
        ${field("Who and where", "setup.simopsNote", { ph: "optional" })}`;
      b.querySelectorAll("[data-access]").forEach((el) => (el.onchange = () => {
        cur.access = el.checked ? [...new Set([...cur.access, el.dataset.access])] : cur.access.filter((k) => k !== el.dataset.access);
        touch();
      }));
      b.querySelectorAll("[data-permit]").forEach((el) => (el.onchange = () => {
        cur.permits = el.checked ? [...new Set([...cur.permits, el.dataset.permit])] : cur.permits.filter((k) => k !== el.dataset.permit);
        touch();
      }));
    }
    if (panel === "prompts") renderPrompts();
    if (panel === "steps") renderSteps();
    if (CONTENT.includes(panel) && J.amending(cur)) b.insertAdjacentHTML("afterbegin", `<p class="rp-flag">Amendment ${J.ver(cur)}: what you change here is listed on the PDF.</p>`);
    if (panel === "sign") renderSign();
    if (panel === "review") renderReview();
    if (panel === "share") renderShare();
  }

  /* ---------- prompts ---------- */
  function renderPrompts() {
    const b = $("jsBody");
    b.innerHTML = `<h2>Hazard prompts</h2><p class="note">Tick a group to see its items, then tick what applies to this job. You'll check them off against your steps on the Review page.</p>` +
      D.prompts.map(([g, gname, items]) => {
        const openG = cur.groups.includes(g), n = items.filter(([i]) => cur.prompts.includes(`${g}.${i}`)).length;
        return `<div class="js-group${openG ? " open" : ""}">
          <label class="check js-gname"><input type="checkbox" data-g="${g}"${openG ? " checked" : ""}> ${esc(gname)}${n ? ` <span class="js-n">${n}</span>` : ""}</label>
          ${openG ? `<div class="js-items">${items.map(([i, t]) => `<label class="check"><input type="checkbox" data-k="${g}.${i}"${cur.prompts.includes(`${g}.${i}`) ? " checked" : ""}> ${esc(t)}</label>`).join("")}</div>` : ""}
        </div>`;
      }).join("") + `<div class="row"><button type="button" class="btn primary" id="jsToSteps">Next: build the steps</button></div>`;
    b.querySelectorAll("[data-g]").forEach((el) => (el.onchange = () => {
      const g = el.dataset.g;
      if (el.checked) cur.groups.push(g);
      else {
        const ticked = cur.prompts.filter((k) => k.startsWith(g + "."));
        if (ticked.length && !confirm("Close this group and untick its items?")) { el.checked = true; return; }
        cur.groups = cur.groups.filter((x) => x !== g); cur.prompts = cur.prompts.filter((k) => !k.startsWith(g + "."));
      }
      touch(); renderPrompts();
    }));
    b.querySelectorAll("[data-k]").forEach((el) => (el.onchange = () => {
      const k = el.dataset.k;
      cur.prompts = el.checked ? [...cur.prompts, k] : cur.prompts.filter((x) => x !== k);
      touch(); renderPrompts();
    }));
    $("jsToSteps").onclick = () => { panel = "steps"; renderPanel(); };
  }

  /* ---------- steps ---------- */
  const riskChip = (r) => { const t = J.rating(r); return t ? `<span class="js-risk r-${t.code.toLowerCase()}">${t.code}</span>` : "Rate"; };
  function renderSteps() {
    const b = $("jsBody");
    const chips = (list, mine) => list.map((a) => `<button type="button" class="js-chip${mine ? " js-mine" : ""}" data-add="${esc(a)}"${mine ? " data-mine=\"1\"" : ""}>${esc(a)}</button>`).join("");
    const mine = J.mine(lib);
    b.innerHTML = `<h2>Add steps</h2><p class="note">Tap tasks in the order they'll happen. Each tap adds a step below with suggested hazards and controls to pick from.</p>
      ${mine.length ? `<div class="js-phase"><strong>Yours</strong> <small class="note">(comes filled in)</small><div class="js-chips">${chips(mine.map((m) => m.n), true)}</div></div>` : ""}
      ${D.stepLib.map(([ph, list]) => `<div class="js-phase"><strong>${esc(ph)}</strong><div class="js-chips">${chips(list.map((x) => x.n))}</div></div>`).join("")}
      <div class="js-add"><input id="jsCustom" autocomplete="off" placeholder="Custom step"><button type="button" class="btn" id="jsCustomAdd">Add</button></div>
      <h2>Steps (${cur.steps.length})</h2>
      <div id="jsSteps">${cur.steps.map(stepCard).join("") || '<p class="note">No steps yet.</p>'}</div>`;
    b.querySelectorAll("[data-add]").forEach((el) => (el.onclick = () => addStep(el.dataset.add, !!el.dataset.mine)));
    $("jsCustomAdd").onclick = () => { const v = $("jsCustom").value.trim(); if (v) { J.learnStep(lib, v); saveLib(); addStep(v); } };
    NP.onEnter([$("jsCustom")], () => $("jsCustomAdd").click());
  }
  let openStep = null;   // one step card open at a time; the rest fold to one line
  function addStep(act, useMine) {
    const st = J.stepFrom(lib, act, useMine);
    cur.steps.push(st); openStep = st.id; touch(); renderSteps();
    const cards = $("jsSteps").querySelectorAll(".js-card");
    cards[cards.length - 1].scrollIntoView({ block: "start", behavior: "smooth" });
  }
  function stepCard(s, n) {
    if (s.id !== openStep) {
      const bits = [s.hz.length ? `${s.hz.length} hazard${s.hz.length > 1 ? "s" : ""}` : '<span class="js-miss">no hazards</span>',
        s.ctl.length ? `${s.ctl.length} control${s.ctl.length > 1 ? "s" : ""}` : '<span class="js-miss">no controls</span>'];
      const rk = (r) => { const t = J.rating(r); return t ? `<span class="js-risk r-${t.code.toLowerCase()}">${t.code}</span>` : '<span class="js-risk">?</span>'; };
      return `<div class="js-card js-fold" data-s="${s.id}"><button type="button" class="js-fold-b" data-op="open" aria-label="Open step ${n + 1}">
        <span class="js-num">${n + 1}</span><span class="js-fold-t"><strong>${esc(s.act || "(no activity)")}</strong><small>${bits.join(" · ")}</small></span>
        <span class="js-fold-r">${rk(s.ri)}→${rk(s.rr)}</span></button></div>`;
    }
    const st = J.starterAll(s);
    const hzList = [...new Set([...st.hz, ...s.hz])];   // the step's own hazards first, then any you added
    const has = (t) => s.ctl.find((c) => c.t.toLowerCase() === t.toLowerCase());
    const ctlRows = [...st.ctl.map((c) => has(c.t) || { ...c, off: true }), ...s.ctl.filter((c) => !st.ctl.some((b) => b.t.toLowerCase() === c.t.toLowerCase()))];
    const tagSel = (v, attr, help) => `<select ${attr} aria-label="Control type"><option value="">${help ? "Type (strongest first)…" : "Type…"}</option>${D.tags.map((t) => `<option value="${t}"${t === v ? " selected" : ""}>${help ? `${t}: ${D.tagHelp[t]}` : t}</option>`).join("")}</select>`;
    return `<div class="js-card" data-s="${s.id}">
      <div class="js-card-h"><span class="js-num">${n + 1}</span><input data-sf="act" value="${esc(s.act)}" autocomplete="off" aria-label="Activity">
        <button type="button" class="js-ic" data-op="up" aria-label="Move up"${n === 0 ? " disabled" : ""}>↑</button>
        <button type="button" class="js-ic" data-op="down" aria-label="Move down"${n === cur.steps.length - 1 ? " disabled" : ""}>↓</button>
        <button type="button" class="js-ic" data-op="del" aria-label="Delete step">✕</button></div>
      <input data-sf="detail" value="${esc(s.detail)}" autocomplete="off" placeholder="${esc(st.eg ? `Detail, e.g.: ${st.eg}` : "Detail (optional): which part, where")}">
      <div class="js-lbl">Hazards</div>
      ${hzList.length ? '<div class="js-sub">Tap the ones that apply</div>' : ""}
      <div class="js-chips">${hzList.map((k) => `<button type="button" class="js-chip${s.hz.includes(k) ? " on" : ""}" data-hz="${esc(k)}" aria-pressed="${s.hz.includes(k)}">${s.hz.includes(k) ? "✓ " : ""}${esc(J.hazText(k))}</button>`).join("") || '<span class="note">Add the hazards for this step below.</span>'}</div>
      <div class="js-add"><input data-new="hz" autocomplete="off" placeholder="Other hazard"><button type="button" class="btn" data-op="addhz">Add</button></div>
      <div class="js-rate"><span class="js-lbl">Initial risk</span><button type="button" class="btn js-rbtn" data-rate="ri">${riskChip(s.ri)}</button></div>
      <div class="js-lbl">Controls</div>
      ${ctlRows.length ? '<div class="js-sub">Tap the ones you\'ll use</div>' : ""}
      ${ctlRows.map((c) => `<div class="js-ctl${c.off ? " off" : ""}" data-c="${esc(c.t)}">
        <button type="button" class="js-tick" data-op="togctl" data-t="${esc(c.t)}" data-tag="${esc(c.tag)}" aria-pressed="${!c.off}" aria-label="${c.off ? "Use" : "Don't use"}: ${esc(c.t)}">${c.off ? "" : "✓"}</button>
        <span data-op="togctl" data-t="${esc(c.t)}" data-tag="${esc(c.tag)}">${esc(c.t)}</span>
        ${c.off ? `<small class="js-tagw">${esc(c.tag)}</small>` : tagSel(c.tag, 'data-ctag')}</div>`).join("")}
      <div class="js-add js-add2"><input data-new="ctl" autocomplete="off" placeholder="New control">${tagSel("", 'data-newtag', true)}<button type="button" class="btn" data-op="addctl">Add</button></div>
      <div class="js-rate"><span class="js-lbl">Residual risk</span><button type="button" class="btn js-rbtn" data-rate="rr">${riskChip(s.rr)}</button></div>
      <div class="row"><button type="button" class="btn" data-op="savemine">${J.findMine(lib, s.act) ? "Update my saved step" : "Save as my step"}</button><button type="button" class="btn primary js-done" data-op="fold">Done with this step</button></div>
    </div>`;
  }
  const stepOf = (el) => { const c = el.closest(".js-card"); return c && cur.steps.find((s) => s.id === c.dataset.s); };
  $("jsBody").addEventListener("input", (e) => {
    const el = e.target.closest("[data-sf]");
    if (!el) return;
    stepOf(el)[el.dataset.sf] = el.value; touch();
  });
  $("jsBody").addEventListener("change", (e) => {
    const el = e.target.closest("[data-ctag]");
    if (!el) return;
    const s = stepOf(el), c = s.ctl.find((x) => x.t === el.closest(".js-ctl").dataset.c);
    if (c) { c.tag = el.value; touch(); rerenderCard(s); }
  });
  $("jsBody").addEventListener("click", (e) => {
    const el = e.target.closest("button, [data-op]");
    if (!el || !el.closest(".js-card")) return;
    const s = stepOf(el), i = cur.steps.indexOf(s), card = el.closest(".js-card");
    const op = el.dataset.op;
    if (op === "open" || op === "fold") {
      openStep = op === "open" ? s.id : null; renderSteps();
      const c = $("jsSteps").querySelector(`.js-card[data-s="${s.id}"]`);
      if (c) c.scrollIntoView({ block: op === "open" ? "start" : "center" });
      return;
    }
    if (op === "up" || op === "down") {
      const k = op === "up" ? i - 1 : i + 1;
      [cur.steps[i], cur.steps[k]] = [cur.steps[k], cur.steps[i]]; touch(); renderSteps();
      $("jsSteps").querySelectorAll(".js-card")[k].scrollIntoView({ block: "center" });
      return;
    }
    if (op === "del") { if (confirm(`Delete step ${i + 1}?`)) { cur.steps.splice(i, 1); touch(); renderSteps(); } return; }
    if (el.dataset.hz) { const k = el.dataset.hz; s.hz = s.hz.includes(k) ? s.hz.filter((x) => x !== k) : [...s.hz, k]; touch(); rerenderCard(s); return; }
    if (op === "addhz") {
      const v = card.querySelector('[data-new="hz"]').value.trim();
      if (v) { const k = J.hazKey(v); if (!s.hz.includes(k)) s.hz.push(k); touch(); rerenderCard(s); }
      return;
    }
    if (el.dataset.ctl) {
      const c = { t: el.dataset.ctl, tag: el.dataset.tag || "" };
      s.ctl.push(c); touch(); rerenderCard(s); return;
    }
    if (op === "savemine") {
      if (!s.act.trim()) { alert("Give the step a name first."); return; }
      const had = J.findMine(lib, s.act);
      if (had && !confirm(`Replace your saved step "${had.n}" with this one?`)) return;
      J.saveMine(lib, s); saveLib(); rerenderCard(s);
      const b = $("jsSteps").querySelector(`.js-card[data-s="${s.id}"] [data-op="savemine"]`);
      if (b) { b.textContent = "Saved ✓"; setTimeout(() => (b.textContent = "Update my saved step"), 1500); }
      return;
    }
    if (op === "addctl") {
      const v = card.querySelector('[data-new="ctl"]').value.trim(), tag = card.querySelector("[data-newtag]").value;
      if (v && !s.ctl.some((c) => c.t.toLowerCase() === v.toLowerCase())) { s.ctl.push({ t: v, tag }); touch(); rerenderCard(s); }
      return;
    }
    if (op === "delctl") { s.ctl = s.ctl.filter((c) => c.t !== el.closest(".js-ctl").dataset.c); touch(); rerenderCard(s); return; }
    if (op === "togctl") {
      const t = el.dataset.t, k = t.toLowerCase();
      if (s.ctl.some((c) => c.t.toLowerCase() === k)) s.ctl = s.ctl.filter((c) => c.t.toLowerCase() !== k);
      else s.ctl.push({ t, tag: el.dataset.tag || "" });
      touch(); rerenderCard(s); return;
    }
    if (el.dataset.rate) openMatrix(s, el.dataset.rate);
  });
  $("jsBody").addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const n = e.target.closest("[data-new]");
    if (n) { e.preventDefault(); n.parentElement.querySelector("button").click(); }
  });
  function rerenderCard(s) {
    const old = $("jsSteps") && $("jsSteps").querySelector(`.js-card[data-s="${s.id}"]`);
    if (!old) return;
    const tmp = document.createElement("div");
    tmp.innerHTML = stepCard(s, cur.steps.indexOf(s));
    old.replaceWith(tmp.firstElementChild);
  }

  /* ---------- the risk matrix sheet ---------- */
  const shy = (c) => ({ Insignificant: "Insig&shy;nificant", Moderate: "Mod&shy;erate", Catastrophic: "Catas&shy;trophic" })[c] || esc(c);   // break long words with a hyphen on small phones
  function openMatrix(s, which) {
    const sheet = $("jsSheet"), sel = s[which], other = which === "rr" ? s.ri : null;
    const order = [4, 3, 2, 1, 0];
    $("jsSheetT").textContent = `${which === "ri" ? "Initial" : "Residual"} risk · step ${cur.steps.indexOf(s) + 1}: ${s.act || ""}`;
    $("jsMatrix").innerHTML = `<table class="js-mx"><thead><tr><th></th>${R.cons.map((c) => `<th>${shy(c)}</th>`).join("")}</tr></thead><tbody>${order.map((p) => `<tr><th>${esc(R.prob[p])}</th>${R.cons.map((_, c) => {
      const code = R.grid[p][c], isSel = sel && sel[0] === p && sel[1] === c, isOther = other && other[0] === p && other[1] === c;
      return `<td><button type="button" class="r-${code.toLowerCase()}${isSel ? " sel" : ""}${isOther ? " was" : ""}" data-pc="${p},${c}" aria-label="${esc(R.prob[p])} × ${esc(R.cons[c])}: ${code}">${code}</button></td>`;
    }).join("")}</tr>`).join("")}</tbody></table>
      ${other ? '<p class="note">Dashed outline = the initial risk.</p>' : ""}`;
    $("jsDefs").innerHTML = `<h3>Probability</h3><table class="np-table compact"><tbody>${order.map((p) => `<tr><th>${esc(R.prob[p])}</th><td>${esc(R.probDef[p])}</td></tr>`).join("")}</tbody></table>
      <h3>Consequence</h3><table class="np-table compact"><thead><tr><th></th><th>Personnel</th><th>Environmental</th></tr></thead><tbody>${R.cons.map((c, i) => `<tr><th>${esc(c)}</th><td>${esc(R.consPeople[i])}</td><td>${esc(R.consEnv[i])}</td></tr>`).join("")}</tbody></table>`;
    sheet.hidden = false;
    $("jsMatrix").onclick = (e) => {
      const b = e.target.closest("button[data-pc]");
      if (!b) return;
      s[which] = b.dataset.pc.split(",").map(Number); touch();
      sheet.hidden = true; rerenderCard(s);
      const card = $("jsSteps").querySelector(`.js-card[data-s="${s.id}"]`);
      if (card) card.querySelector(`[data-rate="${which}"]`).scrollIntoView({ block: "center" });
    };
    $("jsSheetClear").onclick = () => { s[which] = null; touch(); sheet.hidden = true; rerenderCard(s); };
  }
  $("jsSheetClose").onclick = () => ($("jsSheet").hidden = true);

  /* ---------- signatures ---------- */
  function renderSign() {
    const b = $("jsBody"), v = J.ver(cur);
    const time = (t) => esc(new Date(t).toLocaleString());
    const hist = (p) => (p.prev || []).map((h) => `<div class="js-when">${h.name && (h.other || !J.samePerson(h.name, p.name)) ? `${esc(h.name)} signed` : "Signed"} ${J.vname(h.ver)}${h.remote ? " (remote)" : ""}: ${time(h.at)}</div>`).join("");
    const other = (key) => (key === "prep" ? "A different preparer" : key === "rev" ? "A different reviewer" : "");
    const sub = cur.status === "submitted";
    const sigRow = (label, key, p, nameHtml) => {
      if (sub && !key.startsWith("crew_")) return `<div class="js-sig" data-key="${key}">   <!-- submitted: preparer and reviewer are fixed -->
        <div class="js-lbl">${label}</div><div class="js-name">${esc(p.name || "(no name)")}</div>${hist(p)}
        <div class="js-when">${p.at ? `${v ? `Signed ${J.vname(p.ver || 0)}` : "Signed"}${p.remote ? " (remote)" : ""}: ${time(p.at)}` : "Not signed"}</div></div>`;
      const old = p.at && (p.ver || 0) < v;   // signed an earlier version
      if (old) return `<div class="js-sig" data-key="${key}">
        <div class="js-lbl">${label}</div><div class="js-name">${esc(p.name || "(no name)")}</div>${hist(p)}
        <div class="js-when">Signed ${J.vname(p.ver || 0)}: ${time(p.at)}</div>
        ${p.left != null ? `<p>Left the job before Amendment ${p.left}. <button type="button" class="js-link" data-back="${key}">Undo</button></p>`
          : `<p class="js-need">Needs to sign Amendment ${v}</p><div class="row"><button type="button" class="btn primary" data-sign="${key}">Sign Amendment ${v}</button>${other(key) ? `<button type="button" class="btn" data-other="${key}">${other(key)}</button>` : ""}<button type="button" class="btn" data-left="${key}">Left the job</button></div>`}
      </div>`;
      return `<div class="js-sig" data-key="${key}">
      <div class="js-lbl">${label}</div>${(p.prev || []).length && p.at ? `<div class="js-name">${esc(p.name || "(no name)")}</div>` : nameHtml}${hist(p)}
      <div class="js-sig-row">${p.at && sigs[key] ? `<img src="${sigs[key].img}" alt="Signature">` : p.at ? '<span class="note">Signed (drawing removed)</span>' : '<span class="note">Not signed</span>'}
        <span class="js-when">${p.at ? `${v ? `${J.vname(p.ver || 0)}: ` : ""}${time(p.at)}` : ""}</span></div>
      <div class="row"><button type="button" class="btn" data-sign="${key}">${p.at && sigs[key] ? "Sign again" : v ? `Sign Amendment ${v}` : "Sign"}</button>${p.at && sigs[key] ? `<button type="button" class="btn" data-unsign="${key}">Clear</button>` : ""}</div>
      ${!p.at && (p.prev || []).slice(-1)[0]?.other ? `<p class="note">Taking over from ${esc(p.prev.slice(-1)[0].name || "the earlier signer")}; they stay in the history. <button type="button" class="js-link" data-undoother="${key}">Undo</button></p>` : ""}
    </div>`;
    };
    const kept = (c) => (c.prev || []).length || (c.at && (c.ver || 0) < v);   // part of the record: mark as left instead of removing
    b.innerHTML = `${sub ? `<p class="rp-flag"><strong>Submitted.</strong> Crew sign-on stays open: add people and have them sign at the pre-start. Everything else is locked. After the job, Close out on the Share page.</p>` : ""}${amendNote()}${changedNote()}<h2>Prepared and reviewed</h2>
      ${sigRow("Prepared by", "prep", cur.prep, (cur.prep.prev || []).length ? field("Name", "prep.name", { ph: "New preparer's name" }) : `<div class="js-name">${esc(cur.prep.name || "(enter your name on the Job page)")}</div>`)}
      ${sigRow("Reviewed by", "rev", cur.rev, field("Name", "rev.name", { ph: (cur.rev.prev || []).length ? "New reviewer's name" : "Reviewer's name (optional)" }))}
      ${sub ? "" : remoteBox()}
      <h2>Crew sign-on (${cur.crew.length} of ${J.MAX_CREW})</h2>
      <p class="js-statement">${esc(D.statement)}</p>
      ${cur.crew.map((c, i) => sigRow(`Person ${i + 1}`, "crew_" + c.k, c, `<div class="js-add"><input data-crew="${c.k}" value="${esc(c.name)}" autocomplete="off" placeholder="Name">${kept(c) ? "" : `<button type="button" class="js-ic" data-rmcrew="${c.k}" aria-label="Remove person">✕</button>`}</div>`)).join("")}
      ${cur.crew.length < J.MAX_CREW ? '<div class="row"><button type="button" class="btn primary" id="jsAddCrew">Add person</button></div>' : ""}`;
    if ($("jsSendRev")) $("jsSendRev").onclick = sendForReview;
    b.querySelectorAll("[data-left]").forEach((el) => (el.onclick = () => { partyOf(el.dataset.left).left = v; touch(); saveAll(); renderSign(); }));
    b.querySelectorAll("[data-other]").forEach((el) => (el.onclick = () => {   // someone else takes over; the earlier signer stays in the history
      const p = partyOf(el.dataset.other);
      (p.prev = p.prev || []).push(J.prevEntry(p, true));
      p.name = ""; p.at = null; p.ver = v;
      for (const k of ["left", "remote", "stale", "note", "noteAt", "noteBy"]) delete p[k];
      touch(); saveAll(); renderSign();
      const inp = b.querySelector(`[data-key="${el.dataset.other}"] input[data-f]`); if (inp) inp.focus();
    }));
    b.querySelectorAll("[data-undoother]").forEach((el) => (el.onclick = () => {
      const p = partyOf(el.dataset.undoother), h = p.prev.pop();
      p.name = h.name; p.at = h.at; p.ver = h.ver; if (h.remote) p.remote = true;
      if (!p.prev.length) delete p.prev;
      touch(); saveAll(); renderSign();
    }));
    b.querySelectorAll("[data-back]").forEach((el) => (el.onclick = () => { delete partyOf(el.dataset.back).left; touch(); saveAll(); renderSign(); }));
    b.querySelectorAll("[data-sign]").forEach((el) => (el.onclick = () => {
      const key = el.dataset.sign;
      if (key === "prep" && !cur.prep.name.trim()) { alert((cur.prep.prev || []).length ? "Enter the new preparer's name first." : "Enter the preparer's name on the Job page first."); return; }
      if (key === "rev" && !cur.rev.name.trim() && (cur.rev.prev || []).length) { alert("Enter the new reviewer's name first."); return; }
      if (key.startsWith("crew_")) { const c = cur.crew.find((x) => "crew_" + x.k === key); if (!c.name.trim()) { alert("Enter the name first."); return; } }
      openPad(key);
    }));
    b.querySelectorAll("[data-unsign]").forEach((el) => (el.onclick = async () => {
      const key = el.dataset.unsign;
      const p = partyOf(key), last = (p.prev || []).slice(-1)[0];
      if (last && !last.other) {   // back to this person's earlier signing
        const h = p.prev.pop(); p.at = h.at; p.ver = h.ver; if (h.remote) p.remote = true; else delete p.remote;
      } else { p.at = null; delete p.remote; }   // first signing, or taking over from someone else: back to not signed
      delete sigs[key]; touch(); saveAll(); await NP.jseaSigs.put(cur.id, sigs); renderSign();
    }));
    b.querySelectorAll("[data-crew]").forEach((el) => (el.oninput = () => { cur.crew.find((c) => c.k === el.dataset.crew).name = el.value; touch(); }));
    b.querySelectorAll("[data-rmcrew]").forEach((el) => (el.onclick = async () => {
      const c = cur.crew.find((x) => x.k === el.dataset.rmcrew);
      if (!confirm(`Remove ${c.name || "this person"}${c.at ? " and their signature" : ""}?`)) return;
      cur.crew = cur.crew.filter((x) => x !== c); delete sigs["crew_" + c.k]; touch(); await NP.jseaSigs.put(cur.id, sigs); renderSign();
    }));
    if ($("jsAddCrew")) $("jsAddCrew").onclick = () => {
      cur.crew.push({ k: J.uid(), name: "", at: null }); touch(); renderSign();
      const ins = b.querySelectorAll("[data-crew]"); ins[ins.length - 1].focus();
    };
  }
  /* ---------- remote review (js/jsea-review.js does the links) ---------- */
  function remoteBox() {
    const r = cur.rev, s = cur.sent, back = r.remote && s && r.at >= s.at;
    return `<div class="js-remote">
      ${r.note ? `<p class="rp-flag"><strong>Reviewer's comments:</strong> ${esc(r.note)}</p>` : ""}
      ${r.at && r.remote ? `<p class="js-when">Signed remotely, on their own device.</p>` : ""}
      ${s ? `<p class="js-when">Sent for review ${esc(new Date(s.at).toLocaleString())}${back ? "" : " · waiting for the reply link"}</p>` : ""}
      <div class="row"><button type="button" class="btn" id="jsSendRev">${s ? "Send for review again" : "Send for review"}</button></div>
      <p class="note">Reviewer not here? Send a link by email or text. They open it in a browser (nothing to install), sign, and send a link back; tap it to add their signature here.</p>
      <p class="error" id="jsSendMsg"></p><textarea id="jsSendText" rows="4" readonly hidden style="width:100%;box-sizing:border-box"></textarea>
    </div>`;
  }
  async function sendForReview() {
    const miss = J.missing(cur, sigs), msg = $("jsSendMsg"), box = $("jsSendText");
    if (miss.length) { alert("Finish these before sending it for review:\n• " + miss.join("\n• ")); return; }
    const p = NP.jseaLink.request(cur, sigs);
    const link = `${location.href.split("#")[0]}#r/${await NP.jseaLink.pack(p)}`;
    cur.sent = { at: p.sentAt, fp: p.fp, ver: p.ver, base: J.snapshot(cur) }; touch(); saveAll();
    const text = `${cur.prep.name || "I"} sent you a JSEA to review: ${J.title(cur)}.\nTap the link to read and sign it in NavPoint. It opens in your browser; nothing to install.\n\n${link}\n`;
    msg.textContent = "";
    let shared = false;
    if (navigator.share) { try { await navigator.share({ title: "JSEA for review", text }); shared = true; } catch (e) { if (e && e.name === "AbortError") return; } }
    if (!shared) {
      box.hidden = false; box.value = text;
      try { await navigator.clipboard.writeText(text); msg.textContent = "Copied. Paste it into an email or text to the reviewer."; }
      catch { box.select(); msg.textContent = "Select all in the box and copy it into an email to the reviewer."; }
    }
    const keep = { hidden: box.hidden, value: box.value, msg: msg.textContent };
    renderSign();
    Object.assign($("jsSendText"), { hidden: keep.hidden, value: keep.value }); $("jsSendMsg").textContent = keep.msg;
  }
  const partyOf = (key) => (key === "prep" ? cur.prep : key === "rev" ? cur.rev : cur.crew.find((c) => "crew_" + c.k === key));

  function openPad(key) {
    const pad = $("jsPad"), cv = $("jsPadCanvas"), p = partyOf(key);
    $("jsPadT").textContent = `Sign: ${p.name || (key === "rev" ? "Reviewer" : "")}`;
    pad.querySelector(".js-statement").textContent = D.statement;
    pad.hidden = false;
    const sp = NP.sigPad(cv);
    $("jsPadClear").onclick = () => sp.clear();
    $("jsPadCancel").onclick = () => (pad.hidden = true);
    $("jsPadSave").onclick = async () => {
      if (!sp.inked()) { alert("Sign in the box first."); return; }
      sigs[key] = sp.result();
      const v = J.ver(cur);
      if (p.at && (p.ver || 0) < v) (p.prev = p.prev || []).push(J.prevEntry(p));   // keep the earlier signing
      p.at = Date.now(); p.ver = v; delete p.left; delete p.remote; delete p.stale;
      touch(); saveAll(); await NP.jseaSigs.put(cur.id, sigs);
      pad.hidden = true; renderSign();
    };
  }

  /* ---------- review and share ---------- */
  const amendNote = () => {
    if (!J.amending(cur)) return "";
    const v = J.ver(cur), a = cur.amend[v - 1], r = J.toResign(cur);
    return `<p class="rp-flag"><strong>Amendment ${v}</strong>${a.why ? `: ${esc(a.why)}` : ""}<br>${r.length ? `Still to sign it: ${r.map((p) => esc(p.name || "(no name)")).join(", ")}. Mark anyone who has left the job on the Sign page.` : "Everyone still on the job has signed it."}</p>`;
  };
  const changedNote = () => {
    const who = cur.status === "submitted" ? [] : J.signedBefore(cur);
    return who.length ? `<p class="rp-flag">The JSEA changed after ${who.length === 1 ? `${esc(who[0])} signed` : `${who.length} people signed (${who.map(esc).join(", ")})`}. Check the changes with them, or have them sign again.</p>` : "";
  };
  const amendChanges = () => {
    if (!J.amending(cur)) return "";
    const v = J.ver(cur), d = J.changes(cur, cur.amend[v - 1]);
    return `<h3>What Amendment ${v} changed</h3>${d.lines.length ? `<ul>${d.lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>` : '<p class="note">Nothing yet. Change the Job, Permits, Prompts or Steps; the changes are listed here and on the PDF.</p>'}
      ${J.canCancel(cur) ? `<div class="row"><button type="button" class="btn" id="jsCancelAmend">Cancel Amendment ${v}</button></div>` : ""}`;
  };
  const wireCancel = () => {
    if ($("jsCancelAmend")) $("jsCancelAmend").onclick = () => {
      if (!confirm(`Cancel Amendment ${J.ver(cur)}? Nothing was changed; the JSEA goes back to submitted.`)) return;
      J.cancelAmend(cur); touch(); saveAll(); panel = "share"; renderPanel();
    };
  };
  function renderReview() {
    const b = $("jsBody"), ro = cur.status === "submitted";
    const miss = J.missing(cur, sigs).filter((m) => !m.endsWith("signature")), warn = J.warnings(cur).filter((w) => !/sign/.test(w));
    const stepName = (i) => `${i + 1}. ${cur.steps[i].act || "(no activity)"}`;
    const prow = (k) => {
      const on = cur.steps.map((st, i) => (st.hz.includes(k) ? i : -1)).filter((i) => i >= 0);
      const name = `<span class="js-pr-t">${esc(J.hazText(k))}</span>`;
      if (on.length) return `<div class="js-pr done">${name}<span class="js-pr-s">✓ On ${on.map((i) => `<button type="button" class="js-link" data-goto="${i}">step ${i + 1}</button>`).join(", ")}</span></div>`;
      if ((cur.pchk || []).includes(k)) return `<div class="js-pr done">${name}<span class="js-pr-s">✓ No step needed ${ro ? "" : `<button type="button" class="js-link" data-unchk="${esc(k)}">Undo</button>`}</span></div>`;
      if (ro) return `<div class="js-pr">${name}<span class="js-pr-s">Not on a step</span></div>`;
      return `<div class="js-pr">${name}<div class="js-add">
        <select data-addto="${esc(k)}" aria-label="Add to a step"><option value="">Add to step…</option>${cur.steps.map((_, i) => `<option value="${i}">${esc(stepName(i))}</option>`).join("")}</select>
        <button type="button" class="btn" data-nostep="${esc(k)}">No step needed</button></div></div>`;
    };
    b.innerHTML = `<h2>Review</h2>
      ${ro ? '<p class="rp-flag">Submitted: read only. Use Copy on the list to reuse this JSEA.</p>' : ""}
      ${amendNote()}${changedNote()}${amendChanges()}
      ${miss.length ? `<div class="error"><strong>Still needed:</strong><ul>${miss.map((m) => `<li>${esc(m)}</li>`).join("")}</ul></div>` : '<p class="js-ok">The job, steps and people are filled in.</p>'}
      ${warn.length ? `<details class="rd-words" open><summary>Worth a look (${warn.length})</summary><ul>${warn.map((m) => `<li>${esc(m)}</li>`).join("")}</ul></details>` : ""}
      <p>${cur.steps.length} steps · ${cur.prompts.length} hazard prompts ticked</p>
      ${cur.prompts.length ? `<h3>Your hazard prompts</h3>
        <p class="note">Put each prompt on the step it belongs to (then add a control on that step), or mark it as needing no step.</p>
        ${cur.prompts.map(prow).join("")}` : ""}
      <p class="note">Next: Sign. Sign once the review is done, so everyone signs the final version.</p>`;
    b.querySelectorAll("[data-goto]").forEach((el) => (el.onclick = () => { openStep = cur.steps[+el.dataset.goto].id; panel = "steps"; renderPanel(); scrollToOpen(); }));
    b.querySelectorAll("[data-addto]").forEach((el) => (el.onchange = () => {
      if (el.value === "") return;
      const st = cur.steps[+el.value], k = el.dataset.addto;
      if (!st.hz.includes(k)) st.hz.push(k);
      cur.editedAt = Date.now(); touch(); saveAll();
      openStep = st.id; panel = "steps"; renderPanel(); scrollToOpen();
    }));
    b.querySelectorAll("[data-nostep]").forEach((el) => (el.onclick = () => { cur.pchk = [...new Set([...(cur.pchk || []), el.dataset.nostep])]; touch(); saveAll(); renderReview(); }));
    b.querySelectorAll("[data-unchk]").forEach((el) => (el.onclick = () => { cur.pchk = (cur.pchk || []).filter((x) => x !== el.dataset.unchk); touch(); saveAll(); renderReview(); }));
    wireCancel();
  }
  const scrollToOpen = () => { const c = $("jsSteps") && $("jsSteps").querySelector(`.js-card[data-s="${openStep}"]`); if (c) c.scrollIntoView({ block: "start" }); };

  function renderShare() {
    const b = $("jsBody"), miss = J.missing(cur, sigs), ro = cur.status === "submitted";
    const signed = [cur.prep, cur.rev, ...cur.crew].filter((p) => p.at).length;
    b.innerHTML = `<h2>Share</h2>
      ${ro ? (cur.closedAt
        ? `<p class="rp-flag">Closed out ${esc(new Date(cur.closedAt).toLocaleString())}${J.ver(cur) ? ` with Amendment ${J.ver(cur)}` : ""}. Signature drawings were removed from this phone; the PDF shows who signed and when. Use Copy on the list to reuse this JSEA.</p>`
        : `<p class="rp-flag">Submitted${J.ver(cur) ? ` with Amendment ${J.ver(cur)}` : ""}. Crew can still sign on (Sign page); share the PDF again after the pre-start.</p>`) : ""}
      ${amendNote()}${changedNote()}
      ${miss.length ? `<div class="error"><strong>Needed before the PDF:</strong><ul>${miss.map((m) => `<li>${esc(m)}</li>`).join("")}</ul></div>` : '<p class="js-ok">Ready to share.</p>'}
      ${!ro && J.reviewNote(cur) ? `<p class="rp-flag" id="jsRevNote">${esc(J.reviewNote(cur))}</p>` : ""}
      <p>${cur.steps.length} steps · ${signed} signature${signed === 1 ? "" : "s"} · ${cur.crew.filter((c) => c.at).length} of ${cur.crew.length} crew signed</p>
      <div class="row"><button type="button" class="btn primary" id="jsPdf"${miss.length && !ro ? " disabled" : ""}>Share as PDF</button><button type="button" class="btn" id="jsCsv">Share CSV</button></div>
      <p class="note">The PDF is the record: share it to email or Files and submit it the usual way. The CSV is for reuse: open it on another phone (Forms → JSEA → Open a shared JSEA). It carries no signatures.</p>
      <div class="error" id="jsMsg"></div>
      ${ro && cur.closedAt ? "" : ro ? `<h2>Changes at the last-minute check?</h2>
      <p class="note">Amend this JSEA. The submitted version is kept; what you change is listed on the PDF, changed steps are marked, and the people still on the job sign the amendment.</p>
      <label class="field"><span>What changed, and why?</span><textarea id="jsWhy" rows="2" placeholder="e.g., Rain overnight, ground soft; crane moved to the east pad"></textarea></label>
      <label class="field"><span>Your name</span><input id="jsBy" autocomplete="off" value="${esc(cur.prep.name)}"></label>
      <div class="row"><button type="button" class="btn primary" id="jsAmend">Start Amendment ${J.ver(cur) + 1}</button></div>
      <h2>After the job</h2><div class="row"><button type="button" class="btn" id="jsClose">Close out</button></div>
      <p class="note">Share the final PDF first. Close out removes the signature drawings from this phone (the names and times stay), drops anyone who didn't sign on, and locks this JSEA for good.</p>`
      : `<h2>After you've submitted it</h2><div class="row"><button type="button" class="btn" id="jsSubmitted">Mark ${J.amending(cur) ? `Amendment ${J.ver(cur)} ` : ""}as submitted</button></div>
      <p class="note">Locks this JSEA except crew sign-on, which stays open for the pre-start. Signature drawings stay on this phone until you Close out after the job. ${J.amending(cur) ? "You can amend it again later." : "If something changes at the last-minute check, open it and Amend."}</p>${amendChanges()}`}`;
    if ($("jsAmend")) $("jsAmend").onclick = () => {
      const why = $("jsWhy").value.trim();
      if (!why) { alert("Say what changed first (a few words)."); $("jsWhy").focus(); return; }
      J.startAmend(cur, why, $("jsBy").value); touch(); saveAll();
      panel = "steps"; renderPanel();
    };
    wireCancel();
    $("jsPdf").onclick = async () => {
      $("jsMsg").textContent = "";
      try {
        const bytes = J.pdf(cur, sigs, { measure: measureText });
        $("jsMsg").textContent = await NP.rack.shareFile(new Blob([bytes], { type: "application/pdf" }), J.fileBase(cur) + ".pdf", "application/pdf");
      } catch (err) { $("jsMsg").textContent = "Couldn't make the PDF: " + (err && err.message ? err.message : err); }
    };
    $("jsCsv").onclick = async () => {
      $("jsMsg").textContent = await NP.rack.shareFile(new Blob([J.csv(cur)], { type: "text/csv" }), J.fileBase(cur) + ".csv", "text/csv");
    };
    if ($("jsSubmitted")) $("jsSubmitted").onclick = async () => {
      const r = J.toResign(cur);
      if (r.length && !confirm(`${r.map((p) => p.name || "(no name)").join(", ")} ${r.length === 1 ? "hasn't" : "haven't"} signed Amendment ${J.ver(cur)} or been marked as left the job. Submit anyway?`)) return;
      if (!confirm(`${J.reviewNote(cur) ? J.reviewNote(cur) + "\n\n" : ""}Mark as submitted? Everything but crew sign-on will be locked.`)) return;
      J.closeAmend(cur); cur.status = "submitted"; touch(); saveAll(); renderPanel();
    };
    if ($("jsClose")) $("jsClose").onclick = async () => {
      const un = cur.crew.filter((c) => !c.at);
      if (!confirm(`Close out this JSEA?${un.length ? `\n\n${un.map((c) => c.name || "(no name)").join(", ")} didn't sign on and will be removed.` : ""}\n\nShare the final PDF first: the signature drawings will be removed from this phone, and the JSEA is locked for good.`)) return;
      cur.crew = cur.crew.filter((c) => c.at); cur.closedAt = Date.now();
      sigs = {}; await NP.jseaSigs.del(cur.id); touch(); saveAll(); renderPanel();
    };
  }
  let mctx = null;
  const measureText = (t, size, bold) => {   // Arial has the same widths as the PDF's Helvetica
    if (!mctx) mctx = document.createElement("canvas").getContext("2d");
    mctx.font = `${bold ? "bold " : ""}100px Arial, Helvetica, sans-serif`;
    return (mctx.measureText(t).width / 100) * size;
  };

  renderList();
  const want = (() => { try { return JSON.parse(sessionStorage.getItem("np_jsea_open")); } catch { return null; } })();
  if (want) {
    sessionStorage.removeItem("np_jsea_open");
    const j = all.find((x) => x.id === want.id);
    if (j) open(j, want.panel || "sign");
  }
};
