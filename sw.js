// sw.js — offline cache + "加入主畫面" support for the GitHub Pages build.
//
// index.html is now a small UI shell; the report data lives in separate
// encrypted chunk files under data/ (a frozen historical chunk plus one
// small, growing chunk for the current year) so that adding new reports
// only means re-encrypting the small current-year chunk, never touching
// index.html or the historical chunk. Strategy is stale-while-revalidate —
// serve instantly from cache, then re-fetch in the background so the NEXT
// load picks up any update (new reports in a data chunk included).
//
// Bump CACHE_NAME (v1 -> v2 ...) whenever index.html OR any data/*.json
// file is redeployed, so stale entries from the old cache get swept in
// activate().
const CACHE_NAME = 'txtl-report-db-v22';
// 同一個網域（ecictechdiv.github.io）底下的工具共用同一個快取空間，
// 清舊快取時只能清「自己的」（txtl-report-db-v 開頭），不能動到工具箱存好的 PDF 或其他工具的離線檔。
// ⚠️ 重新打包資料庫時請保留這個寫法，不要改回 k !== CACHE_NAME。
const CACHE_PREFIX = 'txtl-report-db-v';

const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png',
  './apple-touch-icon.png',
  './favicon-32.png',
  './favicon-16.png',
  './favicon.ico',
  './data/chunks.json',
  './data/data_1998-2025.enc.json',
  './data/data_2026.enc.json',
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
        keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map((k) => caches.delete(k))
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
