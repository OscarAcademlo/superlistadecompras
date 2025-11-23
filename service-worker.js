const CACHE_NAME = "superlista-cache-v5";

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
  console.log("SW: instalando…");
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("SW: cacheando archivos…");
      return cache.addAll(FILES_TO_CACHE);
    })
  );
  self.skipWaiting();
});

// ACTIVAR
self.addEventListener("activate", (event) => {
  console.log("SW: activado");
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
  // ignorar chrome-extension y externos
  if (!event.request.url.startsWith(self.location.origin)) return;

  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      return (
        cached ||
        fetch(event.request).catch(() => {
          // fallback si es navegación
          if (event.request.mode === "navigate") {
            return caches.match("/superlistadecompras/index.html");
          }
        })
      );
    })
  );
});
