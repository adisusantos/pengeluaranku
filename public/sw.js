// Minimal PWA Service Worker for static caching
const CACHE_NAME = 'my-budget-cache-v4'; // Increment version lagi
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/vite.svg',
  // Add common static asset patterns that Vite might generate
  '/assets/*',
];

self.addEventListener('install', (event) => {
  console.log('SW: Installing v4 - Cache static assets');
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('SW: Activating v4 - Clear all old caches');
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.map((k) => k !== CACHE_NAME && caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  
  // Cache-first strategy for static assets
  if (req.destination === 'image' || req.destination === 'font' || req.destination === 'style' || req.destination === 'script' || url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(req).then((cachedResp) => {
        return cachedResp || fetch(req).then((networkResp) => {
          // Cache the network response for future use
          caches.open(CACHE_NAME).then((cache) => cache.put(req, networkResp.clone()));
          return networkResp;
        });
      }).catch(() => caches.match(req))
    );
  } 
  // Network-first for HTML to ensure fresh content
  else if (req.destination === 'document' || req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then((networkRes) => {
        // Update cache with fresh response
        const copy = networkRes.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        return networkRes;
      }).catch(() => caches.match(req))
    );
  } 
  // For API calls and other requests, try network first then cache
  else {
    event.respondWith(
      fetch(req).then((networkRes) => {
        // Update cache with fresh response
        const copy = networkRes.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        return networkRes;
      }).catch(() => caches.match(req))
    );
  }
});
