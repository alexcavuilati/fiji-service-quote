const CACHE_NAME = "fiji-service-quote-v3";

async function precacheAppShell() {
  const scope = self.registration.scope;
  const indexUrl = new URL("index.html", scope);
  const response = await fetch(indexUrl);
  if (!response.ok) throw new Error("Unable to load the app shell for offline caching.");

  const html = await response.text();
  const assets = [...html.matchAll(/(?:src|href)=["']([^"']+\.(?:js|css)(?:\?[^"']*)?)["']/gi)]
    .map((match) => new URL(match[1], scope).href)
    .filter((url) => new URL(url).origin === self.location.origin);
  const appShell = [
    new URL("./", scope).href,
    indexUrl.href,
    new URL("manifest.webmanifest", scope).href,
    new URL("icon.svg", scope).href,
    ...assets,
  ];

  const cache = await caches.open(CACHE_NAME);
  await cache.addAll(appShell);
}

self.addEventListener("install", (event) => {
  event.waitUntil(precacheAppShell().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;

  const isNavigation = event.request.mode === "navigate";
  const isStaticFile = /\.(?:js|css|svg|webmanifest|png|ico|woff2?)$/i.test(new URL(event.request.url).pathname);
  if (!isNavigation && !isStaticFile) return;

  event.respondWith(
    caches.match(event.request, { ignoreVary: true }).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)));
        }
        return response;
      }).catch(() => {
        if (isNavigation) return caches.match("./index.html");
        throw new Error("The requested resource is not available offline.");
      });
    }),
  );
});
