// Service worker de la racine du site : il sert seulement aux notifications de la console éditeur (/console).
// Avant la v4.39, l'application des bars était servie ici ; elle vit désormais sous /app/ avec son propre
// service worker (/app/sw.js). Celui-ci ne met plus rien en cache (la page de présentation reste toujours à jour)
// et efface les anciens caches de l'application.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("gesco-shell-")).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: "GesCo Bar", body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => {
    if (cs.some(c => c.focused && c.visibilityState === "visible")) return;
    return self.registration.showNotification(d.title || "GesCo Bar", { body: d.body || "", tag: d.tag || undefined, renotify: !!d.tag, icon: "/console-192.png", badge: "/console-192.png",
      vibrate: [180, 80, 180], data: { url: d.url || "/console" } });
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close(); const url = new URL((e.notification.data && e.notification.data.url) || "/console", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => x.url.startsWith(new URL("/console", self.registration.scope).href));
    if (c) return c.focus().then(w => (w || c).navigate ? (w || c).navigate(url) : null).catch(() => self.clients.openWindow(url));
    return self.clients.openWindow(url);
  }));
});
