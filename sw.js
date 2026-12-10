// MoneyPilot service worker: offline app shell + runtime caching.
// Bump CACHE_VERSION whenever you deploy changed files.
const CACHE_VERSION = "v4";
const SHELL_CACHE = "moneypilot-shell-" + CACHE_VERSION;
const RUNTIME_CACHE = "moneypilot-runtime-" + CACHE_VERSION;

const SHELL_FILES = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./auth.js",
  "./ai.js",
  "./pwa.js",
  "./public/favicon.svg",
  "./pwa-icon-192.png",
  "./pwa-icon-512.png"
];

// Third-party static assets that are safe to cache.
const CACHEABLE_HOSTS = [
  "cdn.jsdelivr.net",
  "fonts.googleapis.com",
  "fonts.gstatic.com",
  "www.gstatic.com"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => Promise.allSettled(SHELL_FILES.map((f) => cache.add(new Request(f, { cache: "reload" })))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => ![SHELL_CACHE, RUNTIME_CACHE].includes(k)).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  // Always load the manifest and the service worker itself fresh from the network.
  if (sameOrigin && (url.pathname.endsWith("/manifest.webmanifest") || url.pathname.endsWith("/sw.js"))) return;

  // Never touch Firebase / Auth / Firestore / API traffic.
  if (!sameOrigin && !CACHEABLE_HOSTS.includes(url.hostname)) return;
  if (url.hostname === "www.gstatic.com" && !url.pathname.includes("firebasejs")) return;

  // Pages: network first, fall back to cached shell when offline.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(SHELL_CACHE).then((c) => c.put("./index.html", copy));
          return res;
        })
        .catch(() => caches.match("./index.html").then((r) => r || caches.match("./")))
    );
    return;
  }

  // Own app files: network first (always fresh), cache only as offline fallback.
  if (sameOrigin) {
    event.respondWith(
      fetch(new Request(req, { cache: "no-store" }))
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(RUNTIME_CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Third-party static assets: stale-while-revalidate.
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && (res.status === 200 || res.type === "opaque")) {
            const copy = res.clone();
            caches.open(RUNTIME_CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
