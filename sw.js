/* Les Charmes de Saint Léo — réception des notifications (bandeau + pastille) */
const BADGE_CACHE = "charmes-badge";
const BADGE_KEY = new URL("badge-count", self.registration.scope).href;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

// Une à la fois, pour que deux notifications simultanées comptent bien pour deux.
let badgeQueue = Promise.resolve();
async function bumpBadge() {
  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  if (windows.some((c) => c.visibilityState === "visible")) return; // appli déjà sous les yeux
  const cache = await caches.open(BADGE_CACHE);
  const old = await cache.match(BADGE_KEY);
  const count = (old ? Number(await old.text()) || 0 : 0) + 1;
  await cache.put(BADGE_KEY, new Response(String(count)));
  if (self.navigator.setAppBadge) await self.navigator.setAppBadge(count);
}

self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) {}
  event.waitUntil(Promise.all([
    self.registration.showNotification(data.title || "Les Charmes de Saint Léo", {
      body: data.body || "Il y a du nouveau dans le planning.",
      icon: "icon-v2.png",
      lang: "fr",
    }),
    (badgeQueue = badgeQueue.then(bumpBadge).catch(() => {})),
  ]));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const open = windows.find((c) => c.url.startsWith(self.registration.scope));
    if (open) return open.focus();
    return self.clients.openWindow(self.registration.scope);
  })());
});
