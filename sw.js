// Service worker Kasir Bang Jack: simpan tampilan aplikasi supaya tetap bisa dibuka saat sinyal lemah.
const CACHE = "bangjack-v5";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return; // data Firebase tidak disentuh
  e.respondWith(
    fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; })
      .catch(() => caches.match(req).then(r => r || caches.match("index.html")))
  );
});
// Ketuk notifikasi: buka (atau munculkan) aplikasi kasir.
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if ("focus" in c) return c.focus(); }
    return self.clients.openWindow("./");
  }));
});
// Notifikasi push dari pengirim (Cloudflare Worker): tampil walau aplikasi tertutup.
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : "" }; }
  // QRIS masuk (15 Des 2026): beri tahu juga halaman aplikasi yang sedang terbuka supaya popup & tanda "cocok" muncul.
  const qris = d.jenis === "qris";
  const kabari = qris ? self.clients.matchAll({ type: "window", includeUncontrolled: true })
    .then(cs => cs.forEach(c => c.postMessage({ jenis: "qris", qris: d.qris }))) : Promise.resolve();
  e.waitUntil(Promise.all([kabari, self.registration.showNotification(d.title || "Dimsum Bang Jack", {
    body: d.body || "", icon: "icon-192.png", badge: "badge-96.png",
    tag: qris ? "qris-" + ((d.qris && d.qris.id) || Date.now()) : "bj-" + Date.now(),
    renotify: true, vibrate: qris ? [300, 120, 300, 120, 300] : [150, 80, 150]
  })]));
});
