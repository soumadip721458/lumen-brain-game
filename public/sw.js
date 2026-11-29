/*
 * Lumen PWA Service Worker — Network-First Update Strategy
 * Ensures returning players always receive the latest deployed HTML/JS/CSS immediately
 * without stale cache traps, supports full PWA installability and cached icon/shell fallback,
 * while leaving third-party ad networks completely untouched.
 */
const CACHE_PREFIX = 'lumen-runtime-';
const CACHE_NAME = `${CACHE_PREFIX}v3`;

const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_ASSETS.map((url) =>
            fetch(url, { cache: 'no-cache' })
              .then((res) => (res.ok ? cache.put(url, res) : undefined))
              .catch(() => undefined)
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((staleKey) => caches.delete(staleKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Only handle same-origin GET requests; never intercept POSTs or third-party ad scripts
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Skip Vite dev/HMR internals and service worker self-requests
  if (
    url.pathname === '/sw.js' ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/node_modules/')
  ) {
    return;
  }

  const isHtmlNavigation =
    request.mode === 'navigate' ||
    (request.headers.get('accept') || '').includes('text/html');

  const isStaticMedia =
    request.destination === 'image' ||
    request.destination === 'font' ||
    /\.(?:png|jpg|jpeg|svg|ico|webp|woff2?)$/i.test(url.pathname);

  const isCoreAsset =
    isHtmlNavigation ||
    request.destination === 'script' ||
    request.destination === 'style' ||
    request.destination === 'manifest' ||
    /\.(?:html|js|mjs|css|json)$/i.test(url.pathname);

  if (isStaticMedia) {
    // Stale-While-Revalidate for local PWA icons, images, and fonts
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((res) => {
            if (res && res.ok && res.type === 'basic') {
              cache.put(request, res.clone()).catch(() => {});
            }
            return res;
          })
          .catch(() => null);

        if (cached) return cached;
        const fresh = await networkPromise;
        if (fresh) return fresh;
        throw new Error('Asset unavailable offline');
      })()
    );
    return;
  }

  if (!isCoreAsset) return;

  // Network-First strategy for HTML/JS/CSS/manifest: always fetch fresh version first, fall back to cache if offline
  event.respondWith(
    (async () => {
      try {
        const networkResponse = await fetch(
          isHtmlNavigation ? new Request(request, { cache: 'no-cache' }) : request
        );

        if (networkResponse && networkResponse.ok && networkResponse.type === 'basic') {
          const responseClone = networkResponse.clone();
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(request, responseClone))
            .catch(() => {
              // Ignore quota errors
            });
        }

        return networkResponse;
      } catch {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (isHtmlNavigation) {
          const cachedRoot = await caches.match('/');
          if (cachedRoot) return cachedRoot;
        }
        throw new Error('Network unavailable and asset not cached');
      }
    })()
  );
});
