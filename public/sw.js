// CampusOS service worker.
//
// Scope is deliberately narrow: only static build assets, icons, and the
// offline page are cached. HTML and API responses always go to the network so
// signed-in users never see another account's data from a cache, and Supabase
// auth traffic is never intercepted.
//
// Bump VERSION when the precache list or strategy changes. Old caches are
// removed on activate.

const VERSION = "v2";
const CACHE_PREFIX = "campusos-";
const STATIC_CACHE = `${CACHE_PREFIX}static-${VERSION}`;
const OFFLINE_URL = "/offline";
const PRECACHE = [
  OFFLINE_URL,
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      await cache.addAll(PRECACHE).catch(() => {
        // A single missing asset must not block installation.
      });
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== STATIC_CACHE)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

// ---------------------------------------------------------------------------
// Web Push
//
// The payload is JSON written by /api/notifications/test. Every notification
// must be user-visible; clicking it focuses an existing CampusOS window and
// navigates to the linked page, or opens a new one.
// ---------------------------------------------------------------------------

self.addEventListener("push", (event) => {
  let payload = {
    title: "CampusOS",
    body: "You have a new update.",
    href: "/",
    tag: "campusos",
  };

  if (event.data) {
    try {
      const data = event.data.json();
      if (data && typeof data === "object") payload = { ...payload, ...data };
    } catch {
      const text = event.data.text();
      if (text) payload.body = text;
    }
  }

  event.waitUntil(
    self.registration.showNotification(String(payload.title || "CampusOS"), {
      body: String(payload.body || ""),
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: String(payload.tag || "campusos"),
      renotify: true,
      data: { href: String(payload.href || "/") },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  let target = "/";
  try {
    target = new URL(event.notification.data?.href || "/", self.location.origin).href;
  } catch {
    target = self.location.origin;
  }

  event.waitUntil(
    (async () => {
      const clients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      for (const client of clients) {
        if ("focus" in client) {
          await client.focus();
          if (client.url !== target && "navigate" in client) {
            await client.navigate(target).catch(() => undefined);
          }
          return;
        }
      }
      await self.clients.openWindow(target);
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          return await fetch(request);
        } catch {
          const offline = await caches.match(OFFLINE_URL);
          return offline ?? Response.error();
        }
      })(),
    );
    return;
  }

  const isStaticAsset =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.webmanifest";

  if (!isStaticAsset) return;

  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) {
        const cache = await caches.open(STATIC_CACHE);
        cache.put(request, response.clone());
      }
      return response;
    })(),
  );
});
