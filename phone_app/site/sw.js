// Keeps a copy of the whole app on the phone so it opens with no connection.
// The two lines below are written by phone_app/stamp.py. Run it after changing any file in site/.
const VERSION = "smear-check-11f5b5b4278f";
const FILES = ["./", "app.css", "app.js", "checks.js", "fonts/montserrat-latin-500-normal.woff2", "fonts/montserrat-latin-600-normal.woff2", "fonts/poppins-latin-600-normal.woff2", "fonts/poppins-latin-700-normal.woff2", "fonts/questrial-latin-400-normal.woff2", "icons/icon-192.png", "icons/icon-512.png", "index.html", "manifest.webmanifest", "model/model.json", "model.js", "photo.js"];

self.addEventListener("install", (e) => {
  const fresh = FILES.map((f) => new Request(f, { cache: "reload" }));
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(fresh)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  const old = (keys) => Promise.all(keys.filter((k) => k.startsWith("smear-check-") && k !== VERSION).map((k) => caches.delete(k)));
  e.waitUntil(caches.keys().then(old).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request)));
});
