// PauseCheck minimal offline service worker.
// It only ever touches this app's own files on the same origin.
//
// Every path below is resolved against the service worker script's own URL,
// so the app keeps working when it is served from a sub-path - for example a
// GitHub Pages project site at https://<user>.github.io/<repo>/ - where the
// app root is the directory that holds this file.
const CACHE = "pausecheck-v2";

// The app root, e.g. https://<user>.github.io/<repo>/
const BASE = new URL("./", self.location.href);

// The app shell. The navigation fallback serves this exact URL.
const APP_SHELL = new URL("index.html", BASE).href;

// The small set of files that are worth precaching. The hashed JS and CSS
// bundles are not listed here because their names change on every build;
// they are cached on first use by the fetch handler below.
const CORE = [
  BASE.href,
  APP_SHELL,
  new URL("favicon.svg", BASE).href,
  new URL("manifest.webmanifest", BASE).href,
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(CORE))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(APP_SHELL, copy)).catch(() => undefined);
          return response;
        })
        .catch(() =>
          caches
            .match(APP_SHELL)
            .then((cached) => cached ?? new Response("PauseCheck is offline and has no cached copy.", { status: 503 })),
        ),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => undefined);
          return response;
        })
        .catch(() => new Response("", { status: 504, statusText: "Offline" }));
    }),
  );
});
