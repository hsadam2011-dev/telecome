/* Sadam service worker: network-first, cached fallback (so the site still opens offline). */
const CACHE = "sadam-v3";
const CORE = [
  "index.html",
  "style.css",
  "theme.js",
  "data.js",
  "layout.js",
  "ui.js",
  "app.js",
  "auth.js",
  "account-core.js",
  "assistant-engine.js",
  "assistant.js",
  "features.js",
  "manifest.webmanifest",
  "icon-192.png",
];
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(CORE))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) =>
        Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (e) => {
  const r = e.request,
    u = new URL(r.url);
  if (
    r.method !== "GET" ||
    u.origin !== location.origin ||
    u.pathname.startsWith("/api/") ||
    r.headers.has("range")
  )
    return;
  e.respondWith(
    fetch(r)
      .then((res) => {
        if (res.ok) {
          const c = res.clone();
          caches.open(CACHE).then((x) => x.put(r, c));
        }
        return res;
      })
      .catch(() =>
        caches.match(r).then((m) => m || caches.match("index.html")),
      ),
  );
});
