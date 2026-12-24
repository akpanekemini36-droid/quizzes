// BeyondClass offline helper: keeps this game on the device so it plays without internet.
const PREFIX = "bcq-inequality-block-quest-";
const CACHE = PREFIX + "v3";
const ASSETS = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});
// Show the saved copy straight away (fast, works offline), then quietly fetch a fresh copy for next time.
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  const isPage = req.mode === "navigate";
  e.respondWith(caches.open(CACHE).then(async cache => {
    const cached = (await cache.match(req, { ignoreSearch: true })) || (isPage ? await cache.match("index.html") : undefined);
    const fresh = fetch(req, { cache: "no-cache" }).then(res => {
      if (res && res.ok) { cache.put(isPage ? "index.html" : req, res.clone()); if (isPage) cache.put("./", res.clone()); }
      return res;
    }).catch(() => undefined);
    if (cached) { e.waitUntil(fresh); return cached; }
    return (await fresh) || new Response("You're offline. Open this game once with internet first.", { status: 503, headers: { "Content-Type": "text/plain" } });
  }));
});
