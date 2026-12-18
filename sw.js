// Recomp service worker: shows push notifications (no offline caching)
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "Recomp", { body: d.body || "", tag: d.tag || undefined, data: { go: d.go || "" }, icon: "apple-touch-icon.png", badge: "favicon.png" }));
});
// tap → open the app at the right place (weigh-in → daily tiles, waist → monthly check, rest → workout)
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const go = (e.notification.data && e.notification.data.go) || "";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => {
    for (const c of cs) if ("focus" in c) { c.postMessage({ go }); return c.focus(); }
    return self.clients.openWindow("./" + (go ? "?go=" + go : ""));
  }));
});
