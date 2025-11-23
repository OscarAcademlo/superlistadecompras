const CACHE_NAME = "superlista-cache-v3";

const FILES_TO_CACHE = [
  "/superlistadecompras/",
  "/superlistadecompras/index.html",
  "/superlistadecompras/manifest.json",
  "/superlistadecompras/app.js",
  "/superlistadecompras/icons/icon-192.png",
  "/superlistadecompras/icons/icon-512.png",
  "/superlistadecompras/icons/icon-1024.png"
];

// INSTALAR
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(FILES_TO_CACHE))
  );
  self.skipWaiting();
});

// ACTIVAR
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// FETCH
self.addEventListener("fetch", (event) => {

  // Ignorar chrome-extension, plugins, o externos
  if (!event.request.url.startsWith(self.location.origin)) {
    return;
  }

  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      return (
        cached ||
        fetch(event.request).catch(() => {
          // Si falla la red y es navegación → devolver index
          if (event.request.mode === "navigate") {
            return caches.match("/superlistadecompras/index.html");
          }
        })
      );
    })
  );
});
