// Cache the app shell only; the feed is always fetched live.
const C = "desk-v1", FILES = ["./", "index.html", "manifest.json", "icon.svg"];
self.addEventListener("install", e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES))));
self.addEventListener("fetch", e => {
  if (new URL(e.request.url).origin === location.origin) e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});
