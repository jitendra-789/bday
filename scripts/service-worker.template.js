/* Generated with a content-hashed, same-origin asset list on every build. */
const CACHE = "__CACHE_NAME__";
const FILES = __PRECACHE_FILES__;
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("nocturne-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const req = event.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // Serve fresh HTML when online so deploys take effect on reopen; fall back to cache offline.
    if (req.mode === "navigate") {
      try {
        const res = await fetch(req);
        if (res.ok) return res;
      } catch {}
      return (await cache.match("/index.html")) || Response.error();
    }
    const cached = await cache.match(url.pathname);
    if (!cached) return fetch(req);
    const range = req.headers.get("range");
    if (!range) return cached;
    // Safari asks for byte ranges, including a tiny probe for local MP3s.
    const blob = await cached.blob(), size = blob.size;
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!match) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    const start = match[1] ? Number(match[1]) : Math.max(0, size-Number(match[2]));
    const end = match[1] && match[2] ? Math.min(size-1, Number(match[2])) : size-1;
    if (start > end || start >= size || (!match[1]&&!match[2])) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    return new Response(blob.slice(start, end+1), { status: 206, headers: {
      "Content-Type": cached.headers.get("Content-Type") || "application/octet-stream",
      "Content-Length": String(end-start+1), "Content-Range": `bytes ${start}-${end}/${size}`, "Accept-Ranges": "bytes",
    } });
  })());
});
