const CACHE_NAME = "vocal-daisy-v4";
const SHARE_CACHE_NAME = "vocal-daisy-share-temp";
const SHARE_KEY = "./shared-book-file";

const ASSETS_TO_CACHE = [
  "./",
  "./index.html",
  "./manifest.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key !== SHARE_CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // Interception du partage de fichier (Share Target)
  if (event.request.method === "POST" && url.pathname.endsWith("/share-target.html")) {
    event.respondWith(
      (async () => {
        try {
          const formData = await event.request.formData();
          const fichier = formData.get("livre");

          if (fichier && typeof fichier !== "string") {
            const shareCache = await caches.open(SHARE_CACHE_NAME);
            const headers = new Headers({
              "Content-Type": fichier.type || "application/zip",
              "X-File-Name": encodeURIComponent(fichier.name || "livre-eole.zip")
            });
            await shareCache.put(SHARE_KEY, new Response(fichier, { headers }));
            return Response.redirect("./index.html?partage=1", 303);
          }
        } catch (err) {
          return Response.redirect("./index.html?partage=erreur", 303);
        }
        return Response.redirect("./index.html", 303);
      })()
    );
    return;
  }

  // Stratégie classique : réseau d'abord, puis cache si hors ligne
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
