/**
 * sw.js — Service Worker for the NoorHack 3D portal
 * Network first: every visit gets what is deployed now, and the cache is only
 * the fallback for when there is no network. It used to be cache first under a
 * name that never changed, so a returning visitor kept the first copy it ever
 * loaded, removed links included.
 */

const CACHE_NAME = 'noorhack-portal-v2';
const SHELL_ASSETS = [
  './',
  './index.html',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(SHELL_ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Only handle same-origin GETs; let CDN/library requests pass through
  if (url.origin !== self.location.origin || event.request.method !== 'GET') return;

  event.respondWith(
    // 'no-cache' asks the server again instead of trusting the HTTP cache.
    fetch(event.request, { cache: 'no-cache' })
      .then((response) => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || Response.error()))
  );
});
