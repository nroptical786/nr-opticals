const CACHE_NAME = "nr-optical-brand-20261127";
const STATIC_ASSETS = [
  "/",
  "/manifest.json?v=nr-complete-20261127",
  "/icon-192.png?v=nr-complete-20261127",
  "/icon-512.png?v=nr-complete-20261127",
  "/icon-maskable-192.png?v=nr-complete-20261127",
  "/icon-maskable-512.png?v=nr-complete-20261127",
  "/apple-touch-icon.png?v=nr-complete-20261127",
  "/favicon.png?v=nr-complete-20261127",
];

// Install: Cache core static assets resiliently
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(async (cache) => {
        for (const asset of STATIC_ASSETS) {
          try {
            await cache.add(asset);
          } catch (err) {
            console.debug("Service Worker: could not pre-cache asset", asset, err);
          }
        }
      })
      .then(() => self.skipWaiting()),
  );
});

// Activate: Clean up old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => {
        return Promise.all(
          keys.map((key) => {
            if (key !== CACHE_NAME) {
              return caches.delete(key);
            }
          }),
        );
      })
      .then(() => self.clients.claim()),
  );
});

// Fetch: Network first with cache fallback for navigation and static assets
// CRITICAL: NEVER cache sensitive API endpoints, auth tokens, or private customer health records.
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Skip non-GET requests and cross-origin external API requests
  if (request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }

  // Do not cache sensitive endpoints or supabase queries
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/~oauth") ||
    url.pathname.includes("/auth/") ||
    url.pathname.includes("/supabase/")
  ) {
    return;
  }

  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        // Cache static files (images, css, js)
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          (url.pathname.match(/\.(png|jpg|jpeg|svg|ico|webp|woff2|css|js)$/) ||
            url.pathname === "/")
        ) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(async () => {
        // Offline fallback
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
          return cachedResponse;
        }
        // If navigating to an HTML page while offline, return cached root
        if (request.mode === "navigate") {
          return caches.match("/");
        }
      }),
  );
});
