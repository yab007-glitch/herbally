const CACHE_NAME = "herbally-public-v12";
const API_CACHE = "herbally-public-api-v5";

// Lightweight offline shell precache — avoids firing 13+ concurrent HTML
// origin requests on every first visit while still guaranteeing offline fallback.
const STATIC_URLS = ["/offline.html", "/manifest.webmanifest", "/icon.svg"];

// Strictly public catalog API endpoints safe for offline fallback.
const PUBLIC_API_ALLOWLIST = new Set(["/api/herbs/search"]);

const PRIVATE_PATH_RE =
  /^\/(auth|admin|profile|account|garden|herbalist|login|register|forgot-password|reset-password)(\/|$)/;

const PUBLIC_ASSET_PREFIXES = [
  "/_next/static/",
  "/media/",
  "/icon-",
  "/apple-icon.png",
  "/apple-touch-icon.png",
  "/favicon.ico",
  "/offline.html",
];

// Match only static image files under /herbs/ so /herbs/<slug> HTML pages keep
// their network-first strategy and never serve stale deployment chunks.
const HERB_IMAGE_ASSET_RE = /^\/herbs\/[^/]+\.(?:jpg|jpeg|png|webp|avif|svg)$/i;

const PUBLIC_PAGE_RE =
  /^(\/|\/(herbs|symptoms|medications|guides|compare|interactions|herb-drug-interactions|calculator|npn-checker|surgery-planner|widgets|about|faq|methodology|editorial-policy|privacy|terms|trust|open-data|clinical-review|disclaimer|sponsors|contact)(\/.*)?)$/;

function stripLocalePrefix(pathname) {
  if (pathname === "/en" || pathname === "/fr") return "/";
  if (pathname.startsWith("/en/")) return pathname.slice(3);
  if (pathname.startsWith("/fr/")) return pathname.slice(3);
  return pathname;
}

function isPrivatePath(pathname) {
  if (pathname.startsWith("/auth/") || pathname.startsWith("/api/")) {
    return true;
  }
  return PRIVATE_PATH_RE.test(stripLocalePrefix(pathname));
}

function isPublicAsset(pathname) {
  return (
    PUBLIC_ASSET_PREFIXES.some((prefix) => pathname.startsWith(prefix)) ||
    HERB_IMAGE_ASSET_RE.test(pathname)
  );
}

function isAllowlistedPublicPage(pathname) {
  if (isPrivatePath(pathname)) return false;
  return PUBLIC_PAGE_RE.test(stripLocalePrefix(pathname));
}

function isCacheablePublicResponse(response) {
  if (!response || response.status !== 200) return false;
  if (response.type !== "basic" && response.type !== "default") return false;
  if (response.headers.has("Set-Cookie")) return false;
  const cacheControl = (
    response.headers.get("Cache-Control") || ""
  ).toLowerCase();
  if (
    cacheControl.includes("private") ||
    cacheControl.includes("no-store") ||
    cacheControl.includes("no-cache")
  ) {
    return false;
  }
  return true;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(STATIC_URLS).catch(() => {});
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((name) => name !== CACHE_NAME && name !== API_CACHE)
            .map((name) => caches.delete(name))
        )
      )
  );
  self.clients.claim();
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "CLEAR_CACHES") {
    const work = caches
      .keys()
      .then((names) => Promise.all(names.map((name) => caches.delete(name))))
      .then((results) => {
        const ok = results.every(Boolean);
        if (event.ports && event.ports[0]) {
          event.ports[0].postMessage({ ok });
        }
      })
      .catch(() => {
        if (event.ports && event.ports[0]) {
          event.ports[0].postMessage({ ok: false });
        }
      });
    if (typeof event.waitUntil === "function") {
      event.waitUntil(work);
    }
  }
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  if (event.request.headers && event.request.headers.get("Authorization")) {
    return;
  }

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Allowlisted public API endpoints only — private/auth/garden/admin/chat APIs
  // pass straight through to the network without interception or caching.
  if (url.pathname.startsWith("/api/")) {
    if (!PUBLIC_API_ALLOWLIST.has(url.pathname)) return;

    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (isCacheablePublicResponse(response)) {
            const clone = response.clone();
            caches.open(API_CACHE).then((cache) => {
              cache.put(event.request, clone);
            });
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(event.request);
          if (cached) return cached;
          return new Response(
            JSON.stringify({
              error: "Offline: data unavailable.",
              offline: true,
              unavailable: true,
            }),
            {
              status: 503,
              headers: {
                "Content-Type": "application/json",
                "Cache-Control": "no-store",
              },
            }
          );
        })
    );
    return;
  }

  // Never intercept or cache private, auth, account, garden, or admin routes.
  if (isPrivatePath(url.pathname)) return;

  const isAsset = isPublicAsset(url.pathname);
  const isPublicPage = isAllowlistedPublicPage(url.pathname);
  if (!isAsset && !isPublicPage) return;

  // Content-hashed Next.js static bundles and icons are safe cache-first with
  // network fallback for instant offline/repeat loads.
  if (isAsset) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (isCacheablePublicResponse(response)) {
            const clone = response.clone();
            caches
              .open(CACHE_NAME)
              .then((cache) => cache.put(event.request, clone));
          }
          return response;
        });
      })
    );
    return;
  }

  // Public pages (including /herbs/[slug]): network-first with cache fallback
  // so deployments never serve stale HTML or mismatched React hydration chunks.
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (isCacheablePublicResponse(response)) {
          const clone = response.clone();
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(event.request);
        if (cached) return cached;
        if (event.request.mode === "navigate") {
          const offline = await caches.match("/offline.html");
          if (offline) return offline;
        }
        return new Response("Offline", {
          status: 503,
          headers: { "Cache-Control": "no-store" },
        });
      })
  );
});
