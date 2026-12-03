/* =====================================================================
   NavPoint Mobile — shared helpers used by every calculator
   ===================================================================== */

window.NP = window.NP || {};

/** Shorthand for document.getElementById */
NP.$ = (id) => document.getElementById(id);

/** Format a number with up to `decimals` decimal places (locale separators). */
NP.fmt = function (n, decimals = 2) {
  if (!Number.isFinite(n)) return "—";
  // Very small but non-zero values would otherwise show as "0"
  if (n !== 0 && Math.abs(n) < Math.pow(10, -decimals)) return n.toPrecision(3);
  return n.toLocaleString(undefined, { maximumFractionDigits: decimals, minimumFractionDigits: 0 });
};

/**
 * Evaluate simple arithmetic typed by the user: numbers, + - * / and ( ).
 * e.g. "12+3/8", "(10-1)/2", "-4.5".  Returns { ok, val } or { ok:false, msg }.
 * This is a tiny parser, NOT eval(), so nothing typed can run as code.
 */
NP.evalExpr = function (input) {
  const s = String(input || "").replace(/\s+/g, "");
  if (!s) return { ok: false, msg: "Enter a value." };
  if (!/^[0-9+\-*/().]+$/.test(s)) return { ok: false, msg: "Only numbers and + − × ÷ ( ) are allowed." };

  let i = 0;
  const peek = () => s[i];
  const fail = () => { throw new Error("bad"); };

  function number() {
    const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
    if (!m) fail();
    i += m[0].length;
    return parseFloat(m[0]);
  }
  function factor() {
    if (peek() === "-") { i++; return -factor(); }
    if (peek() === "+") { i++; return factor(); }
    if (peek() === "(") {
      i++;
      const v = expr();
      if (peek() !== ")") fail();
      i++;
      return v;
    }
    return number();
  }
  function term() {
    let v = factor();
    while (peek() === "*" || peek() === "/") {
      const op = s[i++];
      const r = factor();
      v = op === "*" ? v * r : v / r;
    }
    return v;
  }
  function expr() {
    let v = term();
    while (peek() === "+" || peek() === "-") {
      const op = s[i++];
      const r = term();
      v = op === "+" ? v + r : v - r;
    }
    return v;
  }

  try {
    const v = expr();
    if (i !== s.length) fail();
    if (!Number.isFinite(v)) return { ok: false, msg: "Result is not a finite number (divide by zero?)." };
    return { ok: true, val: v };
  } catch {
    return { ok: false, msg: "Can't read that arithmetic." };
  }
};

/** Fill a <tbody> with rows: [[label, value, unit], ...]. Numbers get formatted. */
NP.setRows = function (tbody, rows, decimals = 2) {
  tbody.replaceChildren(...rows.map((cells) => {
    const tr = document.createElement("tr");
    cells.forEach((c) => {
      const td = document.createElement("td");
      td.textContent = typeof c === "number" ? NP.fmt(c, decimals) : c;
      tr.appendChild(td);
    });
    return tr;
  }));
};

/** Reset a results table to a single "—" row. */
NP.clearRows = function (tbody, cols = 3) {
  tbody.innerHTML = `<tr><td colspan="${cols}">—</td></tr>`;
};

/** Run fn when Enter is pressed in any of the given inputs. */
NP.onEnter = function (els, fn) {
  els.forEach((el) => el && el.addEventListener("keydown", (e) => { if (e.key === "Enter") fn(); }));
};

/** Remember a form value on this device between visits. */
NP.remember = function (el, key) {
  try {
    const saved = localStorage.getItem(key);
    if (saved !== null) el.value = saved;
  } catch {}
  el.addEventListener("change", () => { try { localStorage.setItem(key, el.value); } catch {} });
};
