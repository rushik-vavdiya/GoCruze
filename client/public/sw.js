// Runs in the background, also when the website is closed. It only shows push notifications, it does not save pages.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

const tabs = () => self.clients.matchAll({ type: "window", includeUncontrolled: true });

// A push came in from our server
self.addEventListener("push", (event) => {
  let note = {};
  try { note = event.data.json(); } catch { /* show the general text */ }
  event.waitUntil(Promise.all([
    self.registration.showNotification(note.title || "GoCruze", {
      body: note.text || "You have a new notification",
      icon: "/icon-192.png",
      badge: "/badge-96.png", // the small white picture in the bar of an Android phone
      tag: note.id,
      data: { link: note.link || "/" },
    }),
    tabs().then((list) => list.forEach((tab) => tab.postMessage({ kind: "new-notification" }))), // open tabs update their bell
  ]));
});

// A click opens the right page: in a tab that is already open, or in a new one
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  let link = new URL(event.notification.data?.link || "/", self.location.origin);
  if (link.origin !== self.location.origin) link = new URL("/", self.location.origin);
  event.waitUntil(tabs().then((list) => {
    const tab = list.find((t) => t.visibilityState === "visible") || list[0];
    if (!tab) return self.clients.openWindow(link.href);
    tab.postMessage({ kind: "open-page", link: link.pathname + link.search });
    return tab.focus();
  }));
});
