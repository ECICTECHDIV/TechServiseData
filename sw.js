// sw.js — offline cache + "加入主畫面" support for the GitHub Pages build.
//
// This tool is a single self-contained index.html (all data/logic inlined,
// password-locked), so the cache list is intentionally short: the page
// itself plus the small PWA chrome files. Strategy is stale-while-
// revalidate — serve instantly from cache, then re-fetch in the
// background so the NEXT load picks up any update.
//
// Bump CACHE_NAME (v1 -> v2 ...) whenever index.html is redeployed with
// new data, so stale entries from the old cache get swept in activate().
const CACHE_NAME = 'txtl-report-db-v2';

const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
  './icons/favicon-16.png',
  './icons/favicon.ico',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const network = fetch(event.request).then((resp) => {
        if (resp && resp.status === 200) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return resp;
      }).catch(() => cached);

      return cached || network;
    })
  );
});
