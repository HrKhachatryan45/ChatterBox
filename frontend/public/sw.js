self.addEventListener("install", (event) => {
  self.skipWaiting(); // force activate immediately
});

self.addEventListener("activate", (event) => {
  event.waitUntil(clients.claim()); // take control of open pages
});
self.addEventListener("push", (event) => {
  let payload = { title: "No title", body: "No body", url: "/" };

  if (event.data) {
    try {
      const data = event.data.json(); // parse JSON
      payload = {
        title: data.data?.title || data.title || "No title",
        body: data.data?.body || data.body || "No body",
        url: data.data?.url || data.url || "/",  // make sure URL is here
      };
    } catch (err) {
      payload.body = event.data.text();
    }
  }

  console.log("Push received:", payload);

  // IMPORTANT: attach url under `data` property
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "/images/icon.svg",
      data: { url: payload.url }, // <- must be here
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const urlToOpen = event.notification.data?.url || "/"; // <- safely access URL

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url === urlToOpen && "focus" in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});
