/* نِبراس الفتى المسلم — Service Worker */
/* غيّر رقم الإصدار عند كل تحديث حتى يحصل المستخدم على النسخة الجديدة. */
const CACHE_NAME = 'nibras-v15-no-splash-classic-home-20261222';
const APP_ASSETS = [
  './',
  './index.html',
  './nibras-skin.css',
  './data.js',
  './sahaba.js',
  './tajweed.js',
  './tajweed_quiz.js',
  './hadith.js',
  './quran_words.js',
  './seerah.js',
  './sunan.js',
  './fiqh.js',
  './manifest.json',
  './icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(APP_ASSETS.map(async (asset) => {
      try {
        await cache.add(new Request(asset, { cache: 'reload' }));
      } catch (error) {
        // لا نفشل تثبيت التطبيق كله بسبب ملف اختياري أو عطل شبكة عابر.
        console.warn('تعذّر تخزين الملف مؤقتاً:', asset, error);
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => {
      // نحذف إصدارات نبراس القديمة فقط، ولا نمسح كاش تطبيقات أخرى على النطاق نفسه.
      if (key.startsWith('nibras-') && key !== CACHE_NAME) {
        return caches.delete(key);
      }
      return Promise.resolve(false);
    }));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const requestUrl = new URL(request.url);
  // نترك الخطوط والمكتبات الخارجية للمتصفح، وندير ملفات التطبيق المحلية فقط.
  if (requestUrl.origin !== self.location.origin) return;

  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response && response.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      const cached = await caches.match(request);
      if (cached) return cached;
      if (request.mode === 'navigate') {
        const home = await caches.match('./index.html');
        if (home) return home;
      }
      return Response.error();
    }
  })());
});
