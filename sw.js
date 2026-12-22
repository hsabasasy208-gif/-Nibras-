// غيّر رقم الإصدار عند كل تحديث للمحتوى ليتجدد الكاش عند المستخدمين
const CACHE_NAME = 'nibras-v12-glossy-3d-20261222';
const ASSETS = [
  './',
  './index.html',
  './nibras-skin.css',
  './sunan.js',
  './fiqh.js',
  './data.js',
  './sahaba.js',
  './tajweed.js',
  './tajweed_quiz.js',
  './hadith.js',
  './quran_words.js',
  './seerah.js',
  './manifest.json',
  './1797007105138.jpg',
  './assets/videos.png',
  './assets/shamail.png',
  './assets/aqeedah.png',
  './assets/sahaba.png',
  './assets/fiqh.png',
  './assets/seerah.png',
  './assets/sunan.png',
  './assets/hadith.png',
  './assets/tajweed.png',
  './assets/quran.png'
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(ASSETS.map((url) => cache.add(url).catch(() => {})))
    )
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.map((key) => (key !== CACHE_NAME ? caches.delete(key) : null)))
    )
  );
  self.clients.claim();
});

// الشبكة أولاً، ونحفظ نسخة جديدة في الكاش، وعند انقطاع الإنترنت نعرض المحفوظ
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res && res.ok && new URL(e.request.url).origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
