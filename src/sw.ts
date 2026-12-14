/// <reference lib="webworker" />

import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from "workbox-precaching";
import { NavigationRoute, registerRoute } from "workbox-routing";

interface PushPayload {
  title?: string;
  body?: string;
  roomId?: string;
}

interface NotificationData {
  roomId?: string;
}

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
};

const manifest = self.__WB_MANIFEST;

precacheAndRoute(manifest);
cleanupOutdatedCaches();

registerRoute(
  new NavigationRoute(createHandlerBoundToURL("/index.html"), {
    denylist: [/^\/_matrix/, /^\/_synapse/, /^\/icons\//, /^\/assets\//],
  }),
);

self.addEventListener("message", (event) => {
  const data = event.data as { type?: string } | undefined;
  if (data?.type === "SKIP_WAITING") {
    void self.skipWaiting();
  }
});

self.addEventListener("push", (event) => {
  let payload: PushPayload = {
    title: "OpenMessage",
    body: "New message",
  };

  try {
    payload = { ...payload, ...(event.data?.json() as PushPayload) };
  } catch {
    // Keep the generic payload when a provider sends an unexpected shape.
  }

  event.waitUntil(
    self.registration.showNotification(payload.title ?? "OpenMessage", {
      body: payload.body ?? "New message",
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: payload.roomId ?? "openmessage",
      data: { roomId: payload.roomId } satisfies NotificationData,
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const roomId = (event.notification.data as NotificationData | undefined)?.roomId;
  const target = roomId ? `/chat/${roomId}` : "/chats";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        for (const client of clients) {
          if ("focus" in client) {
            void client.navigate(target);
            return client.focus();
          }
        }
        return self.clients.openWindow(target);
      }),
  );
});
