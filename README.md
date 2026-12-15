# NavPoint Mobile

Offline field reference and calculators. Installs to your phone's home screen,
works with no signal, and updates itself the next time it has signal.

## Install on a phone

1. Open the site link once **with signal**.
2. **iPhone:** Safari → Share → **Add to Home Screen**.
   **Android:** Chrome → ⋮ menu → **Install app** (or "Add to Home screen").
3. Open it from the home screen icon. About shows "Saved for offline use ✔" once it's ready.

## Put it on GitHub Pages

1. Create a repo and upload everything in this folder (keep the folder structure).
2. Repo → **Settings → Pages** → Source: *Deploy from a branch* → Branch: `main`, folder `/ (root)` → Save.
3. After a minute it's live at `https://<your-username>.github.io/<repo-name>/`.

## Release an update

1. Make your changes.
2. Add a line at the **top** of `NP.CHANGELOG` in `js/data.js` with the new version.
3. Change `VERSION` in `sw.js` to the **same** number.
4. If you added a **new file**, add it to `FILES` in `sw.js`.
5. Optional: run `node scripts/check.mjs` (GitHub also runs it automatically: a ✔ or ✖ appears next to your commit).
6. Upload or push. Phones show **"A new version is ready — Update now"** the next time they open the app with signal.

> If you change files but forget to change `VERSION`, phones keep the old copy. That's what the check catches.

## Where things live

| File | What's in it |
|---|---|
| `index.html` | Every page (one `<template>` each), plus the icon library at the bottom |
| `js/forms.js` | Forms (Rack & Pinion Survey): screen plus the logic `scripts/check.mjs` tests. Readings are kept on the phone (localStorage) until Copy/Share. Also Pictures (backlash ring with the user's band, root ring, footprint SVG, shared as PNG) and Open a Shared Survey (reads a NavPoint survey CSV back in, view-only until "Continue") |
| `js/jsea-review.js` | JSEA remote review: the finger signature pad (pen strokes), review links out and back (the JSEA rides after the #, never sent to a server), the reviewer's page (#r/…) and the add-the-signature page (#rs/…). |
| `js/jsea.js` | Forms → JSEA (test): screen, PDF writer (Letter, built on the phone), CSV, and the logic `scripts/check.mjs` tests. Lists and the risk matrix are in `js/data.js` (`NP.JSEA`, `NP.RISK`). JSEAs are kept in localStorage, signature drawings in IndexedDB |
| `js/machining.js` | Machining pages (Tap & Clearance Drills, Drill Sizes, Bolt Thread ID): screens plus the logic `scripts/check.mjs` tests |
| `js/threads.js` | Drill gauges and thread series. **Don't edit by hand:** save the reference pages listed at the top of `scripts/machining-data.py`, then run `python3 scripts/machining-data.py <folder> > js/threads.js` (it stops if the two sources disagree) |
| `js/shapes.js` | Steel shapes (W, S, HP, C, MC). **Don't edit by hand:** download the AISC Shapes Database and run `python3 scripts/aisc-shapes.py <file>.xlsx > js/shapes.js` |
| `js/data.js` | **Edit me:** release notes, PSI–HP rows, densities, concrete mixes, bolting, wire rope, critical lift criteria, extra search words |
| `js/tools.js` | Calculator logic, one block per page |
| `js/lib.js` | Shared helpers (arithmetic input, number formatting) |
| `js/app.js` | Page switching, offline badge, update banner |
| `css/app.css` | All styling. Colors are at the top. |
| `sw.js` | The offline copy and update check |
| `manifest.webmanifest`, `icons/` | App name and home-screen icon |
| `VERIFY.md` | Checklist of numbers still to confirm against a source |
| `scripts/` | Release check, plus the scripts that draw the wire rope, hand signal, rail, motor/cylinder and steel shape figures, the AISC converter, and the drill/thread data builder |

## Add a page

1. In `index.html`, copy an existing `<template>` and give it a new `id` and `data-title`.
2. Add a button on a menu page: `<button type="button" data-nav="your-id">…</button>`.
3. If it calculates something, add `NP.tools["your-id"] = function () { … }` in `js/tools.js`.
4. Bump the version (see above).
5. Search finds the new page automatically. If people would search for it by a word that isn't on the page, add that word in `NP.SEARCH_WORDS` in `js/data.js`.

## Test on your computer

Double-clicking `index.html` works for checking pages, but offline mode needs a web server:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.
