// Replaced at build time with the exact files and revision of this release.
const CACHE = "__CACHE_NAME__";
const ASSETS = __PRECACHE_ASSETS__;
const paths = new Set(ASSETS);

self.addEventListener("install", (event) => {
  // Activation means the complete game is cached, including its hashed JS/CSS.
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("shade-shift-") && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin)
    return;
  if (
    event.request.mode === "navigate" &&
    [
      "/",
      "/valencia",
      "/shade",
      "/sun",
      "/notes",
      "/nine-suns",
      "/ole",
    ].includes(url.pathname.replace(/\/$/, "") || "/")
  ) {
    event.respondWith(
      caches
        .open(CACHE)
        .then(
          async (cache) =>
            (await cache.match("/", { ignoreVary: true })) ||
            fetch(event.request),
        ),
    );
  } else if (paths.has(url.pathname)) {
    // These are public, immutable-in-this-release game assets. Vite's Origin
    // header variation must not make a cached module or font disappear offline.
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        return (
          (await cache.match(url.pathname, { ignoreVary: true })) ||
          fetch(event.request)
        );
      }),
    );
  }
});
