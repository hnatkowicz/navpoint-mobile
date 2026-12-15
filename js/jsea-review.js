/* =====================================================================
   NavPoint Mobile — JSEA remote review (send a link, sign, send a link back)
   - The JSEA travels inside the link, after the # (browsers never send that
     part to the web server). Nothing is stored online.
   - NP.sigPad: the finger signature box; keeps pen strokes so a signature
     is small enough to travel in a link.
   - NP.jseaLink: pack/unpack links, build a review request, apply a reply.
   - NP.jseaReview: the two pages a link opens (#r/… reviewer, #rs/… preparer).
   ===================================================================== */

/* ---------- signature pad (strokes + a JPEG for the screen) ---------- */
NP.sigPad = function (cv) {
  const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  cv.width = w * dpr; cv.height = h * dpr;
  const ctx = cv.getContext("2d");
  ctx.scale(dpr, dpr); ctx.lineWidth = 2.4; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#000";
  let drawing = false, last = null, strokes = [];
  const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.onpointerdown = (e) => { drawing = true; last = at(e); strokes.push([last]); cv.setPointerCapture(e.pointerId); e.preventDefault(); };
  cv.onpointermove = (e) => {
    if (!drawing) return;
    const pt = at(e);
    ctx.beginPath(); ctx.moveTo(...last); ctx.lineTo(...pt); ctx.stroke();
    last = pt; strokes[strokes.length - 1].push(pt); e.preventDefault();
  };
  cv.onpointerup = cv.onpointercancel = () => (drawing = false);
  return {
    inked: () => strokes.some((s) => s.length > 1),
    clear() { ctx.clearRect(0, 0, w, h); strokes = []; },
    /** { img, w, h, strokes } with strokes in a 600 x 200 box, delta-packed */
    result() {
      const sx = 600 / w, sy = 200 / h;
      const packed = strokes.filter((s) => s.length > 1).map((s) => {
        const out = [];
        let px = null, py = null;
        for (const [x0, y0] of s) {
          const x = Math.round(x0 * sx), y = Math.round(y0 * sy);
          if (px !== null && Math.abs(x - px) + Math.abs(y - py) < 3) continue;   // drop points that add nothing
          out.push(px === null ? x : x - px, py === null ? y : y - py);
          px = x; py = y;
        }
        return out;
      }).filter((s) => s.length >= 4);
      return { img: NP.sigPad.draw(packed), w: 600, h: 200, strokes: packed };
    },
  };
};
/** Strokes -> JPEG data URL (for showing a signature that arrived by link). */
NP.sigPad.draw = function (strokes) {
  const c = document.createElement("canvas"); c.width = 600; c.height = 200;
  const o = c.getContext("2d");
  o.fillStyle = "#fff"; o.fillRect(0, 0, 600, 200);
  o.lineWidth = 4.5; o.lineCap = "round"; o.lineJoin = "round"; o.strokeStyle = "#000";
  for (const st of strokes || []) {
    const p = NP.jsea.strokePts(st);
    o.beginPath(); o.moveTo(...p[0]); p.slice(1).forEach((q) => o.lineTo(...q)); o.stroke();
  }
  return c.toDataURL("image/jpeg", 0.7);
};

/* ---------- links ---------- */
NP.jseaLink = (() => {
  const b64u = (bytes) => {
    let s = "";
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  };
  const unb64u = (t) => {
    t = String(t).replace(/-/g, "+").replace(/_/g, "/");
    while (t.length % 4) t += "=";
    const bin = atob(t), out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  };
  const MAX = 2e6;   // refuse anything that unpacks bigger than this
  const L = {
    /** Object -> "z…" (deflated) or "j…" (plain, if the browser can't compress) */
    async pack(obj) {
      const raw = new TextEncoder().encode(JSON.stringify(obj));
      if (typeof CompressionStream === "function") {
        try {
          const z = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer());
          return "z" + b64u(z);
        } catch {}
      }
      return "j" + b64u(raw);
    },
    async unpack(s) {
      try { return await L.unpackRaw(s); }
      catch (e) { throw new Error(/^(Not a NavPoint|The link is too big|This browser)/.test(e.message) ? e.message : "Part of the link is missing or changed."); }
    },
    async unpackRaw(s) {
      const kind = String(s)[0];
      let raw = unb64u(String(s).slice(1));
      if (kind === "z") {
        if (typeof DecompressionStream !== "function") throw new Error("This browser is too old to open the link. Try another browser.");
        const rd = new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
        const parts = [];
        let n = 0;
        for (;;) {
          const { done, value } = await rd.read();
          if (done) break;
          n += value.length;
          if (n > MAX) throw new Error("The link is too big to be a JSEA.");
          parts.push(value);
        }
        raw = new Uint8Array(n);
        let o = 0;
        for (const p of parts) { raw.set(p, o); o += p.length; }
      } else if (kind !== "j") throw new Error("Not a NavPoint link.");
      return JSON.parse(new TextDecoder().decode(raw));
    },
    /** Find a reply ("#rs/…") in pasted text: the bare link, the whole email, or a link Outlook (Safe Links) or Gmail rewrote. */
    findReply(text) {
      let t = String(text || "");
      for (let i = 0; i < 3; i++) { try { const d = decodeURIComponent(t); if (d === t) break; t = d; } catch { break; } }
      const m = /#rs\/([A-Za-z0-9_-]{20,})/.exec(t);
      if (m) return { data: m[1] };
      if (/#r\/[A-Za-z0-9_-]{20,}/.test(t)) return { request: true };   // the review request, not the reply
      return null;
    },
    /** Fingerprint of what the reviewer reads: job, permits, setup, prompts, steps. */
    fp(j) {
      const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === "object" ? Object.keys(v).sort().reduce((o, k) => ((o[k] = canon(v[k])), o), {}) : v ?? null);
      return NP.linkTest.sum(JSON.stringify(canon(NP.jsea.snapshot(j))));
    },
    /** What goes in a review link: the JSEA (no crew), and the preparer's signature strokes. */
    request(j, sigs) {
      const J = NP.jsea, c = J.snapshot(j);
      return {
        k: "jsea-review", v: 1, id: j.id, ver: J.ver(j), fp: L.fp(j), sentAt: Date.now(),
        j: {
          ...c, groups: j.groups,
          prep: { name: j.prep.name, at: j.prep.at, ver: j.prep.ver || 0 }, rev: { name: j.rev.name || "" },
          amend: (j.amend || []).map((a) => { const d = J.changes(j, a); return { n: a.n, at: a.at, by: a.by, why: a.why, changes: d.lines, steps: d.steps }; }),
        },
        sig: sigs && sigs.prep && sigs.prep.strokes ? sigs.prep.strokes : null,
      };
    },
    /** A review request -> a read-only JSEA object for the reviewer's page and PDF. */
    fromRequest(p) {
      const J = NP.jsea, x = p.j || {}, arr = (a) => (Array.isArray(a) ? a : []);
      const j = J.norm({ ...J.blank(), ...x, id: p.id, status: "review", crew: [] });
      j.prep = { name: String(x.prep?.name || ""), at: x.prep?.at || null, ver: x.prep?.ver || 0 };
      j.rev = { name: String(x.rev?.name || ""), at: null };
      j.steps = arr(x.steps).map((s) => ({ id: String(s.id), act: String(s.act || ""), detail: String(s.detail || ""), hz: arr(s.hz).map(String), ctl: arr(s.ctl).map((c) => ({ t: String(c.t || ""), tag: String(c.tag || "") })), ri: s.ri || null, rr: s.rr || null }));
      j.amend = arr(x.amend).map((a) => ({ n: a.n, at: a.at, by: String(a.by || ""), why: String(a.why || ""), changes: arr(a.changes).map(String), steps: arr(a.steps).map(String) }));
      for (const k of ["permits", "permitOther", "access", "accessOther", "groups", "prompts"]) j[k] = arr(j[k]).map(String);
      return j;
    },
    /** The reviewer's answer: signed (with strokes) or comments only. */
    reply(p, name, note, strokes) {
      return { k: "jsea-signed", v: 1, id: p.id, fp: p.fp, ver: p.ver, sentAt: p.sentAt, name: String(name).trim(), note: String(note || "").trim(), at: Date.now(), s: strokes || null };
    },
    /** What a reply means for the JSEA on this phone. */
    judge(j, r) {
      const J = NP.jsea;
      if (!j) return { state: "missing" };
      if (r.s && j.rev.remote && j.rev.at === r.at) return { state: "done" };
      if (r.ver < J.ver(j)) return { state: "older" };
      if (L.fp(j) === r.fp) return { state: "match" };
      const sent = j.sent && j.sent.fp === r.fp ? j.sent : null;
      return { state: "changed", lines: sent ? J.diff(sent.base, j).lines : null };
    },
    /** Put a reply into the JSEA. Returns the signature to store (or null for comments only). */
    apply(j, r) {
      const J = NP.jsea, p = j.rev, v = r.ver;
      const someoneElse = p.at && !J.samePerson(p.name, r.name);   // a different reviewer from the one who signed before
      if (r.note || r.s) { p.note = r.note || ""; p.noteAt = r.at; p.noteBy = r.name || ""; }   // a new reply replaces earlier comments
      if (!r.s) { if (!p.at) p.name = r.name || p.name; return null; }   // comments only: a signed name stays with its signature
      if (p.at && ((p.ver || 0) < v || someoneElse)) (p.prev = p.prev || []).push(J.prevEntry(p, someoneElse));
      p.name = r.name || p.name;
      p.at = r.at; p.ver = v; p.remote = true; delete p.left;
      if (v === NP.jsea.ver(j) && L.fp(j) !== r.fp) p.stale = true; else delete p.stale;
      j.updated = Date.now();
      return r.s;
    },
  };
  return L;
})();

/* ---------- pages a link opens ---------- */
NP.jseaReview = (() => {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const time = (t) => (t ? new Date(t).toLocaleString() : "");
  const base = () => location.href.split("#")[0];
  const damaged = (view, why) => {
    view.innerHTML = `<section class="card"><h1>JSEA link</h1><div class="error"><strong>This link can't be opened.</strong> ${esc(why)}</div>
      <p>Ask for it to be sent again. If it came by email, tap the link itself rather than copying part of it.</p></section>`;
  };
  async function share(text, title, msg, box) {
    msg.textContent = "";
    if (navigator.share) {
      try { await navigator.share({ title, text }); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    box.hidden = false; box.value = text;
    try { await navigator.clipboard.writeText(text); msg.textContent = "Copied. Paste it into a reply."; }
    catch { box.select(); msg.textContent = "Select all in the box and copy it into a reply."; }
  }

  /** Read-only JSEA, laid out for reading on a phone. */
  function summary(j) {
    const J = NP.jsea, D = NP.JSEA, a = j.admin;
    const kv = (l, v) => (String(v || "").trim() ? `<div><dt>${esc(l)}</dt><dd>${esc(v)}</dd></div>` : "");
    const ticked = (list, keys, other) => [...list.filter(([k]) => keys.includes(k)).map(([, t]) => t), ...other.filter((x) => x.trim())];
    const permits = ticked(D.permits, j.permits, j.permitOther), access = ticked(D.access, j.access, j.accessOther);
    const S = j.setup, yn = (v) => (v === "yes" ? "Yes" : v === "no" ? "No" : "");
    const groups = D.prompts.map(([g, gname, items]) => [gname, items.filter(([i]) => j.prompts.includes(`${g}.${i}`)).map(([, t]) => t)]).filter(([, t]) => t.length);
    const mark = {};
    j.amend.forEach((am) => am.steps.forEach((id) => (mark[id] = am.n)));
    const risk = (r) => { const t = J.rating(r); return t ? `<span class="js-risk r-${t.code.toLowerCase()}">${t.code}</span>` : "unrated"; };
    return `
      <h2>${esc(J.title(j))}</h2>
      <dl class="js-rv-kv">${kv("Customer", a.customer)}${kv("Site", a.site)}${kv("Equipment", [a.equip, a.equipId].filter(Boolean).join(", "))}${kv("Job / work order no.", a.jobNo)}
        ${kv("Work dates", J.workDates(a))}${kv("Department", a.dept)}${kv("Customer contact on site", a.contact)}${kv("Task", a.task)}
        ${kv("Prepared by", j.prep.name + (j.prep.at ? ` (signed ${time(j.prep.at)})` : " (not signed)"))}${kv("Responsible person", J.respName(j))}${kv("Date prepared", a.date)}</dl>
      ${j.amend.length ? `<h3>Amendments</h3>${j.amend.map((am) => `<p><strong>Amendment ${am.n}</strong> · ${esc(time(am.at))}${am.by ? ` · by ${esc(am.by)}` : ""}<br>Why: ${esc(am.why || "—")}</p>
        <ul>${(am.changes.length ? am.changes : ["No changes recorded."]).map((l) => `<li>${esc(l)}</li>`).join("")}</ul>`).join("")}` : ""}
      <h3>Permits</h3><p>${permits.length ? permits.map(esc).join(" · ") : "None ticked."}</p>
      <h3>Site access &amp; training</h3><p>${access.length ? access.map(esc).join(" · ") : "None ticked."}</p>
      <h3>Job setup</h3>
      <dl class="js-rv-kv">${kv("Muster point", S.muster)}${kv("Nearest first aid", S.firstAid)}${kv("Emergency contact / radio", S.contact)}${kv("Nearest hospital", S.hospital)}
        ${kv("Tools required", S.tools)}${kv("Barricades", [yn(S.barricades), S.barricadeNote].filter(Boolean).join(": "))}${kv("Simultaneous work", [yn(S.simops), S.simopsNote].filter(Boolean).join(": "))}</dl>
      <h3>Hazard prompts considered</h3>
      ${groups.length ? `<dl class="js-rv-kv">${groups.map(([g, t]) => kv(g, t.join("; "))).join("")}</dl>` : "<p>None ticked.</p>"}
      <h3>Job steps (${j.steps.length})</h3>
      ${j.steps.map((s, n) => `<div class="js-rv-step">
        <div class="js-rv-h"><span class="js-fold-n">${n + 1}</span><strong>${esc(s.act || "(no activity)")}</strong>${mark[s.id] ? ` <span class="js-rv-a">A${mark[s.id]}</span>` : ""}</div>
        ${s.detail ? `<p class="note">${esc(s.detail)}</p>` : ""}
        <p><strong>Hazards:</strong> ${s.hz.length ? s.hz.map((h) => esc(J.hazText(h))).join("; ") : "none listed"}</p>
        <p><strong>Controls:</strong></p><ul>${J.sortCtl(s.ctl).map((c) => `<li>${esc(c.t)}${c.tag ? ` <small>[${esc(c.tag)}]</small>` : ""}</li>`).join("") || "<li>none listed</li>"}</ul>
        <p><strong>Risk:</strong> ${risk(s.ri)} → ${risk(s.rr)}</p></div>`).join("")}`;
  }

  /* ----- #r/…  the reviewer's page ----- */
  async function reviewer(view, data) {
    let p, j;
    try {
      p = await NP.jseaLink.unpack(data);
      if (!p || p.k !== "jsea-review") throw new Error("It isn't a JSEA review link.");
      j = NP.jseaLink.fromRequest(p);
    } catch (e) { damaged(view, e.message || String(e)); return; }
    const from = j.prep.name || "Someone";
    const sigs = p.sig ? { prep: { strokes: p.sig } } : {};
    let sent = null;   // the reviewer's reply, once made
    view.innerHTML = `
      <section class="card">
        <h1>JSEA review</h1>
        <p class="rp-flag">${esc(NP.JSEA.TEST_BANNER)}. Use it alongside the approved JSEA process.</p>
        <p><strong>${esc(from)}</strong> sent you this JSEA to review${p.sentAt ? ` (${esc(time(p.sentAt))})` : ""}. Read it, then sign at the bottom and send your signature back.</p>
        ${p.sig ? `<p class="note">Prepared by ${esc(from)}:</p><img class="js-rv-sig" src="${NP.sigPad.draw(p.sig)}" alt="Preparer's signature">` : ""}
        ${summary(j)}
      </section>
      <section class="card" id="rvBox">
        <h2>Your review</h2>
        <label class="field"><span>Your name</span><input id="rvName" autocomplete="name" value="${esc(j.rev.name)}" placeholder="Reviewer's name"></label>
        <label class="field"><span>Comments for ${esc(from)} (optional)</span><textarea id="rvNote" rows="3" placeholder="e.g., Approved. Add a spotter for the crane lift."></textarea></label>
        <p class="js-lbl">Sign here (finger or mouse); the date and time are added for you</p>
        <canvas id="rvPad" class="js-canvas" aria-label="Signature box"></canvas>
        <div class="row"><button type="button" class="btn" id="rvClear">Clear</button></div>
        <div class="row"><button type="button" class="btn primary" id="rvSign">Sign and send back</button><button type="button" class="btn" id="rvNoteOnly">Send comments, don't sign</button></div>
        <p class="error" id="rvMsg"></p>
        <textarea id="rvText" rows="4" readonly hidden style="width:100%;box-sizing:border-box"></textarea>
        <div class="row"><button type="button" class="btn" id="rvPdf">Save a PDF copy</button></div>
        <p class="note">The PDF is for your records (it includes your signature once you've signed). Nothing is stored on this device and the app sends nothing: you choose where the link and the PDF go.</p>
      </section>`;
    const pad = NP.sigPad(NP.$("rvPad")), msg = NP.$("rvMsg"), box = NP.$("rvText");
    NP.$("rvClear").onclick = () => pad.clear();
    const send = async (signed) => {
      const name = NP.$("rvName").value.trim(), note = NP.$("rvNote").value;
      if (!name) { alert("Enter your name first."); NP.$("rvName").focus(); return; }
      if (signed && !pad.inked()) { alert("Sign in the box first."); return; }
      if (!signed && !note.trim()) { alert("Write your comments first."); NP.$("rvNote").focus(); return; }
      const sig = signed ? pad.result() : null;
      sent = NP.jseaLink.reply(p, name, note, sig && sig.strokes);
      if (sig) sigs.rev = { strokes: sig.strokes };
      const link = `${base()}#rs/${await NP.jseaLink.pack(sent)}`;
      const what = signed ? `${name} signed the JSEA you sent` : `${name} sent comments on the JSEA (not signed)`;
      const text = `${what}: ${NP.jsea.title(j)}.${note.trim() ? `\n\n"${note.trim()}"` : ""}\n\nTo add it to your JSEA: touch and hold the link, Copy link, then in NavPoint go to Forms → JSEA → Paste reviewer's reply.\n\n${link}\n`;
      await share(text, "JSEA review", msg, box);
      if (!msg.textContent) msg.textContent = signed ? `Signed ${time(sent.at)}. If the link didn't go, tap Sign and send back again.` : "Comments sent.";
    };
    NP.$("rvSign").onclick = () => send(true);
    NP.$("rvNoteOnly").onclick = () => send(false);
    NP.$("rvPdf").onclick = async () => {
      const k = { ...j, rev: { ...j.rev } };
      if (sent && sent.s) { k.rev.name = sent.name; k.rev.at = sent.at; k.rev.ver = sent.ver; k.rev.remote = true; }
      if (sent && sent.note) k.rev.note = sent.note;
      const bytes = NP.jsea.pdf(k, sigs, { measure: measureText, footNote: "Review copy", noDrawing: "Signed (drawing on the preparer's phone)" });
      msg.textContent = await NP.rack.shareFile(new Blob([bytes], { type: "application/pdf" }), NP.jsea.fileBase(k) + "_review.pdf", "application/pdf");
    };
  }

  /* ----- #rs/…  back on the preparer's phone ----- */
  async function returned(view, data) {
    let r;
    try {
      r = await NP.jseaLink.unpack(data);
      if (!r || r.k !== "jsea-signed") throw new Error("It isn't a JSEA review reply.");
    } catch (e) { damaged(view, e.message || String(e)); return; }
    if (NP.jseaFlush) { NP.jseaFlush(); NP.jseaFlush = null; }   // anything still being saved, first
    const J = NP.jsea, list = (() => { try { return JSON.parse(localStorage.getItem(J.STORE)).list || []; } catch { return []; } })();
    const raw = list.find((x) => x.id === r.id), j = raw && J.norm(raw);
    const v = NP.jseaLink.judge(j, r);
    const what = r.s ? `<strong>${esc(r.name)}</strong> signed as reviewer: ${esc(time(r.at))}.` : `<strong>${esc(r.name)}</strong> sent comments and did not sign.`;
    const was = j && j.rev.at && !J.samePerson(j.rev.name, r.name) && v.state !== "done"
      ? `<p class="note">${esc(j.rev.name)} reviewed ${esc(J.vname(j.rev.ver || 0))}. ${r.s ? `Adding this makes ${esc(r.name)} the reviewer; ${esc(j.rev.name)} stays in the signing history.` : "Their signature stays as it is; these comments are added."}</p>` : "";
    const verdict = {
      missing: `<div class="rp-flag"><strong>That JSEA isn't in this copy of NavPoint.</strong> Email apps open links in their own browser, and NavPoint on your home screen keeps its JSEAs separately.</div>
        <ol><li>Tap <strong>Copy reply</strong>.</li><li>Open NavPoint from your home screen.</li><li>Forms → JSEA → <strong>Paste reviewer's reply</strong>.</li></ol>
        <div class="row"><button type="button" class="btn primary" id="rsCopy">Copy reply</button></div><p class="error" id="rsMsg"></p>
        <p class="note">If it still says this in the app, the JSEA is on another phone (the one it was sent from).</p>`,
      done: '<p class="js-ok">✓ Already added.</p>',
      match: '<p class="js-ok">✓ They reviewed the JSEA exactly as you have it now.</p>',
      older: `<p class="rp-flag">They reviewed the version before Amendment ${j ? J.ver(j) : ""}. The signature is added to that version; they'll show as needing to sign the amendment.</p>`,
      changed: `<p class="rp-flag">Your JSEA changed after you sent it. ${v.lines ? `Changes since:</p><ul>${v.lines.map((l) => `<li>${esc(l)}</li>`).join("") || "<li>(none found)</li>"}</ul><p class="note">` : ""}You can add the signature (shown as signed before the changes) and send it for review again.</p>`,
    }[v.state];
    view.innerHTML = `<section class="card"><h1>JSEA review</h1>
      <p>${what}</p>
      ${r.note ? `<p class="rp-flag"><strong>Comments:</strong> ${esc(r.note)}</p>` : ""}
      ${r.s ? `<img class="js-rv-sig" src="${NP.sigPad.draw(r.s)}" alt="Reviewer's signature">` : ""}
      ${j ? `<p class="note">${esc(J.title(j))}</p>` : ""}
      ${verdict}${was}
      ${j && v.state !== "done" ? `<div class="row"><button type="button" class="btn primary" id="rsAdd">${r.s ? "Add the signature" : "Add the comments"}</button><button type="button" class="btn" data-nav="form-jsea">Not now</button></div>` : `<p><button type="button" class="btn" data-nav="form-jsea">Go to JSEAs</button></p>`}
    </section>`;
    if (NP.$("rsCopy")) NP.$("rsCopy").onclick = async () => {
      try { await navigator.clipboard.writeText(location.href); NP.$("rsMsg").textContent = "Copied. Now open NavPoint from your home screen."; }
      catch { NP.$("rsMsg").textContent = "Couldn't copy here. Go back to the email, touch and hold the link, and choose Copy link."; }
    };
    if (NP.$("rsAdd")) NP.$("rsAdd").onclick = async () => {
      const strokes = NP.jseaLink.apply(j, r);
      Object.assign(raw, j);
      localStorage.setItem(J.STORE, JSON.stringify({ list }));
      if (strokes) {
        const sigs = await NP.jseaSigs.get(j.id);
        sigs.rev = { img: NP.sigPad.draw(strokes), w: 600, h: 200, strokes };
        await NP.jseaSigs.put(j.id, sigs);
      }
      sessionStorage.setItem("np_jsea_open", JSON.stringify({ id: j.id, panel: "sign" }));
      location.hash = "#form-jsea";
    };
  }

  let mctx = null;
  const measureText = (t, size, bold) => {
    if (!mctx) mctx = document.createElement("canvas").getContext("2d");
    mctx.font = `${bold ? "bold " : ""}100px Arial, Helvetica, sans-serif`;
    return (mctx.measureText(t).width / 100) * size;
  };

  return {
    summary,
    /** Called by the router for #r/… and #rs/… */
    route(view, id) {
      view.innerHTML = '<section class="card"><h1>JSEA review</h1><p>Opening…</p></section>';
      const data = id.slice(id.indexOf("/") + 1);
      (id.startsWith("rs/") ? returned : reviewer)(view, data).catch((e) => damaged(view, e.message || String(e)));
    },
  };
})();
