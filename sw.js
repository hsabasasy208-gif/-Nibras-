// غيّر رقم الإصدار عند كل تحديث للمحتوى ليتجدد الكاش عند المستخدمين
const CACHE_NAME = 'nibras-v46';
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
  './flame.js',
  './flame.mp3',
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
      // cache: 'reload' حتى نأخذ النسخة الجديدة من الخادم
      Promise.all(ASSETS.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() =>
        // إذا تعذر التحميل ننقل النسخة القديمة حتى لا يتعطل التطبيق بلا إنترنت
        caches.match(url).then((old) => old && cache.put(url, old))
      )))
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

// المحفوظ أولاً ليفتح التطبيق فوراً حتى مع نت ضعيف، ونجدده في الخلفية للمرة القادمة
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin && !FONT_HOSTS.includes(url.hostname)) return;
  e.respondWith(caches.open(CACHE_NAME).then(async (cache) => {
    const saved = await cache.match(e.request);
    const fresh = fetch(e.request).then((res) => {
      if (res && (res.ok || res.type === 'opaque')) cache.put(e.request, res.clone());
      return res;
    });
    if (!saved) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    return saved;
  }));
});
