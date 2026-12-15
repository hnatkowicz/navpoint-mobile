/* =====================================================================
   NavPoint Mobile — app shell: page router, offline badge, updates
   You shouldn't need to edit this file to add pages or data.
   ===================================================================== */

(function () {
  const view = document.getElementById("view");
  const APP_NAME = "NavPoint Mobile";

  /* ---------------- Back button: goes "up" to the menu that links to this page ----------------
     Built automatically from the menus, so new pages get a working Back button for free. */
  const parentOf = {};
  document.querySelectorAll("template").forEach((tpl) => {
    tpl.content.querySelectorAll("[data-nav]").forEach((el) => {
      const child = el.dataset.nav;
      if (child !== tpl.id && child !== "home" && !(child in parentOf)) parentOf[child] = tpl.id;
    });
  });
  NP.parentOf = parentOf;
  const backBtn = document.getElementById("backBtn");
  backBtn.addEventListener("click", () => {
    const id = (location.hash || "#home").slice(1);
    location.hash = "#" + (parentOf[id] || "home");
  });

  /* ---------------- Router: #page-id in the URL picks a <template> ---------------- */
  function render() {
    const id = (location.hash || "#home").slice(1);
    backBtn.hidden = id === "home";
    if (NP.jseaFlush) { NP.jseaFlush(); NP.jseaFlush = null; }   // leaving the JSEA page: save now
    if (/^rs?\//.test(id) && NP.jseaReview) { NP.jseaReview.route(view, id); document.title = `JSEA review – ${APP_NAME}`; window.scrollTo(0, 0); return; }   // a review link arriving
    if (id.startsWith("lt/") && NP.linkTest) { NP.linkTest.page(view, id); document.title = `Link test – ${APP_NAME}`; window.scrollTo(0, 0); return; }   // a test link arriving
    const tpl = document.getElementById(id);
    if ((!tpl || tpl.tagName !== "TEMPLATE") && id.includes("/")) {   // a link made by a newer NavPoint
      view.innerHTML = `<section class="card"><h1>Updating NavPoint…</h1><p>This link needs a newer version of NavPoint. If an <strong>Update now</strong> bar appears at the top, tap it; the link opens after the update. With no signal, try again once you have one.</p></section>`;
      return;
    }
    if (!tpl || tpl.tagName !== "TEMPLATE") {
      view.innerHTML = `<section class="card"><h1>Page not found</h1><p><button class="btn" data-nav="home">Go home</button></p></section>`;
      document.title = APP_NAME;
      return;
    }
    view.replaceChildren(tpl.content.cloneNode(true));
    // Number boxes use the normal keyboard (so + - * / ( ) work); stop iOS "fixing" what you type
    view.querySelectorAll("input:not([type]), input[type=text]").forEach((el) => {
      el.setAttribute("autocorrect", "off");
      el.setAttribute("autocapitalize", "off");
      el.spellcheck = false;
    });
    const title = tpl.dataset.title || id;
    document.title = id === "home" ? APP_NAME : `${title} – ${APP_NAME}`;
    const tool = NP.tools[id];
    if (tool) {
      try { tool(); } catch (err) { console.error(`Page "${id}" failed to start:`, err); }
    }
    window.scrollTo(0, 0);
    const h = view.querySelector("h1");
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } // screen readers announce the new page
    // Jump to one block on the page (search hit): open its folded section, scroll to it, flash it
    const fid = NP.focusAfterRender;
    NP.focusAfterRender = null;
    const spot = fid && document.getElementById(fid);
    if (spot && view.contains(spot)) {
      for (let d = spot.closest("details"); d; d = d.parentElement && d.parentElement.closest("details")) d.open = true;
      spot.scrollIntoView({ block: "start" });
      spot.classList.add("rd-flash");
    }
  }

  addEventListener("hashchange", render);
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-nav]");
    if (!el) return;
    const target = "#" + el.dataset.nav;
    NP.focusAfterRender = el.dataset.focus || null;   // e.g. a search hit on one defect
    if (location.hash === target) render(); else location.hash = target;
  });

  /* ---------------- Offline badge ---------------- */
  const badge = document.getElementById("offlineBadge");
  const updateBadge = () => { badge.hidden = navigator.onLine; };
  addEventListener("online", updateBadge);
  addEventListener("offline", updateBadge);
  updateBadge();

  /* ---------------- Service worker: offline copy + update check ----------------
     1. First visit: sw.js saves every file on the phone.
     2. Every launch with signal: the browser checks for a changed sw.js.
     3. If there is one, it downloads the new files in the background and we
        show the "new version" bar. Tapping it switches over and reloads.      */
  const bar = document.getElementById("updateBar");
  let reg = null;
  let waiting = null;

  // Opened from a review or test link: take a waiting update straight away (in the first moments only,
  // so nobody loses a half-signed page), so the link opens in a version that can read it.
  const viaLink = /^#(rs?|lt)\//.test(location.hash), loadedAt = Date.now();
  function offerUpdate(worker) {
    waiting = worker;
    if (viaLink && Date.now() - loadedAt < 20000) { userAskedForUpdate = true; worker.postMessage("SKIP_WAITING"); return; }
    bar.hidden = false;
  }

  let userAskedForUpdate = false;
  document.getElementById("updateBtn").onclick = () => {
    if (!waiting) return;
    userAskedForUpdate = true;
    waiting.postMessage("SKIP_WAITING");
  };

  NP.swStatus = function () {
    if (!("serviceWorker" in navigator)) return "Offline mode isn't supported in this browser.";
    if (location.protocol === "file:") return "Opened as a local file: offline mode and updates only work from the website.";
    if (waiting) return "A new version is downloaded — tap Update now at the top.";
    return navigator.serviceWorker.controller ? "Saved for offline use ✔" : "Saving for offline use…";
  };

  NP.checkForUpdate = async function () {
    if (!reg) return NP.swStatus();
    if (!navigator.onLine) return "No signal — can't check right now. Your saved copy still works.";
    try {
      await reg.update();
      // give the browser a moment to start installing if something changed
      await new Promise((r) => setTimeout(r, 1500));
      if (waiting || reg.waiting || reg.installing) return "Update found — tap Update now at the top.";
      return `You have the latest version (v${NP.CHANGELOG[0].v}).`;
    } catch {
      return "Couldn't reach the server. Your saved copy still works.";
    }
  };

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    let reloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (reloading || !userAskedForUpdate) return; // first install: no reload needed
      reloading = true;
      location.reload();
    });

    navigator.serviceWorker.register("sw.js").then((r) => {
      reg = r;
      if (r.waiting && navigator.serviceWorker.controller) offerUpdate(r.waiting);
      r.addEventListener("updatefound", () => {
        const nw = r.installing;
        nw.addEventListener("statechange", () => {
          // Only offer an update if an older version is already running
          if (nw.state === "installed" && navigator.serviceWorker.controller) offerUpdate(nw);
        });
      });
      // Re-check when the app comes back to the foreground (phones rarely "reload")
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible" && navigator.onLine) r.update().catch(() => {});
      });
    }).catch((err) => console.warn("Service worker registration failed:", err));
  }

  /* Draw the first page last, so everything above is ready (e.g. opening straight to #about) */
  render();
})();
