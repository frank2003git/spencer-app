/* Spencer service worker: offline app shell + libraries, and notifications from the Cloudflare Worker. */
const VERSION = "spencer-202612310159";            // bump on every release so phones update
const SHELL = ["./", "index.html", "hog3d.bin", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png"];
const FIXED = ["lib/mqtt-5.10.1.min.js", "lib/three-r128.min.js", "fonts/caveat-latin-400-normal.woff2", "fonts/caveat-latin-ext-400-normal.woff2", "fonts/caveat-cyrillic-400-normal.woff2", "fonts/fredoka-latin-wght-normal.woff2", "fonts/fredoka-latin-ext-wght-normal.woff2", "fonts/nunito-latin-wght-normal.woff2", "fonts/nunito-latin-ext-wght-normal.woff2", "fonts/nunito-cyrillic-wght-normal.woff2"];   // never change (a new version gets a new name): an update takes them from the old cache
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(SHELL);
    for (const u of FIXED) { const had = await caches.match(u); if (had) await c.put(u, had); else await c.add(u); }
    self.skipWaiting();
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k); await self.clients.claim(); })());
});
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.protocol.startsWith("ws")) return;
  const isPage = r.mode === "navigate" || (u.origin === location.origin && /\/(index\.html)?$/.test(u.pathname));
  if (isPage) {                                        // network first for the page itself, cache when offline
    // v0.5: cache "no-cache" = always ask GitHub whether the page changed (it allows browsers to keep it 10 minutes otherwise,
    // which is why a phone could open the old app right after an update)
    e.respondWith(fetch(r, {cache: "no-cache"}).then(res => { const cp = res.clone(); caches.open(VERSION).then(c => c.put("index.html", cp)); return res; })
      .catch(() => caches.match("index.html")));
    return;
  }
  if (u.origin === location.origin) {   // cache first, refresh behind (the fixed files: cache only)
    e.respondWith(caches.match(r).then(hit => {
      if (hit && /\/(lib|fonts)\//.test(u.pathname)) return hit;
      const net = fetch(r).then(res => { if (res.ok || res.type === "opaque") { const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp)); } return res; }).catch(() => hit);
      return hit || net;
    }));
  }
});
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (err) { d = {title: "Spencer", body: e.data ? e.data.text() : ""}; }
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({type: "window", includeUncontrolled: true});
    if (wins.some(w => w.visibilityState === "visible") && d.tag !== "ride") return;     // app open: it shows its own toast
    await self.registration.showNotification(d.title || "Spencer", {body: d.body || "", tag: d.tag || "spencer", renotify: true,
      icon: "icons/icon-192.png", badge: "icons/badge-96.png", data: {tag: d.tag, who: d.from || ""}, actions: ["boop", "hug", "heartbeat"].includes(d.tag) ? [{action: "boop", title: "Boop back"}] : [],   // v0.8.7 (Android; an iPhone leaves it out)
      vibrate: d.tag === "heartbeat" ? [90, 120, 90] : [60, 40, 60]});
  })());
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const data = e.notification.data || {};
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({type: "window", includeUncontrolled: true});
    if (e.action === "boop" && !wins[0]) return self.clients.openWindow("./?do=boop");
    const w = wins[0] || await self.clients.openWindow("./");
    if (w && e.action === "boop") { try { await w.focus(); } catch (err) {} return w.postMessage({type: "do", what: "boop"}); }
    if (w) { try { await w.focus(); } catch (err) {} w.postMessage({type: "open", tag: data.tag, who: data.who}); }
  })());
});
