/*
 * Lumen Service Worker — Network-First Update Strategy
 * Ensures returning players always receive the latest deployed HTML/JS/CSS immediately
 * without stale cache traps, while leaving third-party ad networks untouched.
 */
const CACHE_PREFIX = 'lumen-runtime-';
const CACHE_NAME = `${CACHE_PREFIX}v1`;

self.addEventListener('install', (event) => {
  // Activate newly deployed service worker immediately without waiting for old tabs to close
  event.waitUntil(self.skipWaiting());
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

  const isCoreAsset =
    isHtmlNavigation ||
    request.destination === 'script' ||
    request.destination === 'style' ||
    /\.(?:html|js|mjs|css|json)$/i.test(url.pathname);

  if (!isCoreAsset) return;

  // Network-First strategy for HTML/JS/CSS: always fetch fresh version first, fall back to cache if offline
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
