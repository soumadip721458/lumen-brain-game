/*
 * Lumen PWA Service Worker — Full Offline Playability & Native TWA Cache Strategy
 * Precaches core shell, Vite production JS/CSS bundles (all 9 Brain Games + Competitive
 * Exam Arena generators), app icons, backdrop art, and Google Fonts so Lumen runs
 * seamlessly offline while leaving third-party ad networks and WebRTC signaling untouched.
 */
const CACHE_PREFIX = 'lumen-runtime-';
const CACHE_NAME = `${CACHE_PREFIX}v5`;
const FONT_CACHE_NAME = 'lumen-fonts-v1';

const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/privacy.html',
  '/manifest.json',
  '/icon.svg',
  '/icon-512.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/src/assets/images/lumen_neural_backdrop_1795888928730.jpg',
];

/**
 * Extracts same-origin JS/CSS bundle URLs referenced in index.html so the entire
 * offline game engine (9 brain games + Exam Arena generators) is cached immediately on install.
 */
function extractBundleUrlsFromHtml(htmlText) {
  const urls = new Set();
  const attrRegex = /(?:src|href)=["']([^"']+)["']/gi;
  let match;
  while ((match = attrRegex.exec(htmlText)) !== null) {
    const raw = match[1];
    if (!raw || raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('data:')) {
      continue;
    }
    if (
      raw.startsWith('/assets/') ||
      /\.(?:js|mjs|css|png|jpg|jpeg|svg|webp|woff2?)$/i.test(raw)
    ) {
      urls.add(raw.startsWith('/') ? raw : `/${raw}`);
    }
  }
  return Array.from(urls);
}

async function precacheShellAndBundles() {
  const cache = await caches.open(CACHE_NAME);

  // 1. Fetch & cache index.html first so we can discover hashed Vite JS/CSS chunks
  let discoveredBundles = [];
  try {
    const htmlRes = await fetch('/index.html', { cache: 'no-cache' });
    if (htmlRes && htmlRes.ok) {
      const htmlClone = htmlRes.clone();
      const htmlText = await htmlRes.text();
      discoveredBundles = extractBundleUrlsFromHtml(htmlText);
      await cache.put('/index.html', htmlClone.clone());
      await cache.put('/', htmlClone);
    }
  } catch {
    // Ignore transient network errors during install
  }

  // 2. Precache static shell assets + all discovered JS/CSS bundles
  const allUrls = Array.from(new Set([...PRECACHE_ASSETS, ...discoveredBundles]));
  await Promise.allSettled(
    allUrls.map(async (url) => {
      try {
        const res = await fetch(url, { cache: url.startsWith('/assets/') ? 'default' : 'no-cache' });
        if (res && res.ok) {
          await cache.put(url, res);
        }
      } catch {
        // Skip individual missing/dev-only assets without failing SW installation
      }
    })
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheShellAndBundles().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                (key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME) ||
                (key.startsWith('lumen-fonts-') && key !== FONT_CACHE_NAME)
            )
            .map((staleKey) => caches.delete(staleKey))
        )
      )
      .then(() => self.clients.claim())
      .then(async () => {
        const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        for (const client of clients) {
          client.postMessage({ type: 'LUMEN_OFFLINE_READY', cacheName: CACHE_NAME });
        }
      })
  );
});

self.addEventListener('message', (event) => {
  if (!event.data || typeof event.data !== 'object') return;
  if (event.data.type === 'LUMEN_PING_OFFLINE_READY') {
    caches
      .has(CACHE_NAME)
      .then((ready) => {
        if (event.source && 'postMessage' in event.source) {
          event.source.postMessage({
            type: 'LUMEN_OFFLINE_READY',
            ready,
            cacheName: CACHE_NAME,
          });
        }
      })
      .catch(() => {});
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Only handle GET requests; never intercept POSTs, WebSockets, or signaling
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Cache Google Fonts (English & Bengali typography) for clean offline rendering
  if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') {
    event.respondWith(
      (async () => {
        const fontCache = await caches.open(FONT_CACHE_NAME);
        const cached = await fontCache.match(request);
        if (cached) return cached;
        try {
          const fresh = await fetch(request);
          if (fresh && (fresh.ok || fresh.type === 'opaque')) {
            fontCache.put(request, fresh.clone()).catch(() => {});
          }
          return fresh;
        } catch {
          return new Response('', { status: 504, statusText: 'Offline' });
        }
      })()
    );
    return;
  }

  // Never touch third-party ad networks, analytics, or external APIs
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

  const isImmutableBundle =
    url.pathname.startsWith('/assets/') && /\.(?:js|mjs|css|woff2?|png|jpg|jpeg|svg|webp)$/i.test(url.pathname);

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

  // 1. Cache-First for immutable Vite hashed production bundles (/assets/*) — instant offline launch
  if (isImmutableBundle) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(request);
        if (cached) return cached;
        const fresh = await fetch(request);
        if (fresh && fresh.ok && fresh.type === 'basic') {
          cache.put(request, fresh.clone()).catch(() => {});
        }
        return fresh;
      })()
    );
    return;
  }

  // 2. Stale-While-Revalidate for local PWA icons, images, and fonts
  if (isStaticMedia) {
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
        return new Response('', { status: 404, statusText: 'Offline Asset Unavailable' });
      })()
    );
    return;
  }

  if (!isCoreAsset) return;

  // 3. Network-First with full cached fallback for HTML navigations, manifest, and non-hashed scripts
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
            .then((cache) => {
              cache.put(request, responseClone).catch(() => {});
              if (isHtmlNavigation && (url.pathname === '/' || url.pathname === '/index.html')) {
                cache.put('/index.html', networkResponse.clone()).catch(() => {});
              }
            })
            .catch(() => {});
        }

        return networkResponse;
      } catch {
        const cache = await caches.open(CACHE_NAME);
        const cached = (await cache.match(request)) || (await caches.match(request));
        if (cached) return cached;
        if (isHtmlNavigation) {
          const cachedIndex =
            (await cache.match('/index.html')) ||
            (await cache.match('/')) ||
            (await caches.match('/index.html')) ||
            (await caches.match('/'));
          if (cachedIndex) return cachedIndex;
        }
        throw new Error('Network unavailable and asset not cached');
      }
    })()
  );
});
