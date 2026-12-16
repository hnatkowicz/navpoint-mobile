/* =====================================================================
   NavPoint Mobile — service worker (offline copy + updates)

   TO RELEASE AN UPDATE:
     1. Change VERSION below (must match the top entry in js/data.js).
     2. If you added a NEW file, add it to FILES.
     3. Push to GitHub. Phones pick it up next time they open with signal.
   ===================================================================== */

const VERSION = "3.28.0";
const CACHE = `navpoint-${VERSION}`;

const FILES = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/app.css",
  "js/data.js",
  "js/shapes.js",
  "js/lib.js",
  "js/tools.js",
  "js/forms.js",
  "js/threads.js",
  "js/machining.js",
  "js/jsea.js",
  "js/jsea-review.js",
  "js/app.js",
  "icons/favicon.png",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
];

// Download everything into a fresh, versioned cache.
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      // cache: "reload" skips the browser's HTTP cache so we never save stale files
      cache.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))
    )
  );
  // Don't take over yet; the page shows an "Update now" bar instead.
});

// The page sends this when the user taps "Update now".
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

// Delete caches from older versions.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("navpoint-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Serve from the saved copy first (instant, works with no signal).
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return; // outside links: normal network

  if (req.mode === "navigate") {
    // Any page load inside the app -> the saved index.html
    event.respondWith(caches.match("index.html", { cacheName: CACHE }).then((r) => r || fetch(req)));
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req))
  );
});
