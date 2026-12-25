// غيّر رقم الإصدار عند كل تحديث للمحتوى ليتجدد الكاش عند المستخدمين
const CACHE_NAME = 'nibras-v44';
importScripts('./fajr-queue.js');
// يرفع تسجيلات الفجر عند عودة الإنترنت ولو كان التطبيق مغلقاً
self.addEventListener('sync', (e) => { if (e.tag === 'fajr') e.waitUntil(fqFlush()); });
// مواقع الخطوط والأيقونات نحفظها أيضاً لتعمل بلا إنترنت
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdnjs.cloudflare.com'];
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
  './icon.png',
  './extra.css',
  './extra.js',
  './rihla.js',
  './cloud.js',
  './fajr-queue.js',
  './fajr.js',
  './shamail.js',
  './videos.js',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/webfonts/fa-solid-900.woff2',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/webfonts/fa-brands-400.woff2'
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
        const url = new URL(e.request.url);
        const keep = url.origin === self.location.origin || FONT_HOSTS.includes(url.hostname);
        if (res && keep && (res.ok || res.type === 'opaque')) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
