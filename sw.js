// Offline app shell: every file the app needs is cached on install,
// so the scanner opens with no Wi-Fi and no 4G.
const CACHE = "pig-qr-scan-v1.2.0";
const FILES = [
  "./",
  "index.html",
  "style.css",
  "app.js",
  "core.js",
  "i18n.js",
  "db.js",
  "qr-worker.js",
  "vendor/jsQR.js",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
    ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return; // sync POSTs go straight to network
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(
      (hit) => hit || fetch(req),
    ),
  );
});
