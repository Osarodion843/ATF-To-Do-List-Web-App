// Service worker: shows reminder notifications sent by the server, and opens
// the right list when one is tapped. It does not cache pages (no offline mode).

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const title = typeof data.title === "string" ? data.title : "To-Do reminder";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: typeof data.body === "string" ? data.body : "",
      icon: "/icon-192.png",
      badge: "/badge-96.png",
      // One notification per tag: a newer reminder replaces an older one.
      tag: typeof data.tag === "string" ? data.tag : "todo-reminder",
      data: { url: typeof data.url === "string" ? data.url : "/lists" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  // Only ever open pages of this app.
  const target = new URL(
    event.notification.data?.url || "/lists",
    self.location.origin,
  );
  if (target.origin !== self.location.origin) return;

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windows) => {
        for (const client of windows) {
          if (
            "focus" in client &&
            client.url.startsWith(self.location.origin)
          ) {
            return client
              .navigate(target.href)
              .then((c) => (c || client).focus());
          }
        }
        return self.clients.openWindow(target.href);
      }),
  );
});
