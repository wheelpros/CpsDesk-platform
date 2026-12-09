/*
 * The service worker for push notifications from Messages and Notifications.
 * It only shows what the API pushed (title, words, the page's address) and
 * opens that page on a click, in a portal tab already open when there is one.
 */
/* global self, clients, URL */

self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : {};
  event.waitUntil(
    self.registration.showNotification(data.title || "", {
      body: data.body,
      tag: data.tag,
      renotify: Boolean(data.tag),
      data: { url: data.url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data.url, self.location.origin).href;
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((tabs) => {
      const tab = tabs.find((each) => each.url.startsWith(self.location.origin));
      if (!tab) return clients.openWindow(url);
      return tab.navigate(url).then((opened) => (opened || tab).focus());
    }),
  );
});
