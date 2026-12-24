// Cache the app shell so it opens offline; always try the network first so updates arrive. The feed is cached by the app itself.
const C = "desk-v5", FILES = ["./", "index.html", "app.js?v=5", "lab.js?v=5", "content.js?v=5", "manifest.json", "icon-180.png", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(FILES))) });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => { const c = r.clone(); caches.open(C).then(x => x.put(e.request, c)); return r }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
