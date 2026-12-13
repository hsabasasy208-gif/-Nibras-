const CACHE_NAME = 'nibras-v-all-updates-final';
const ASSETS = [
  './',
  './index.html',
  './data.js',
  './sahaba.js',
  './tajweed.js',
  './hadith.js', // تم التأكد من إضافة ملف الأحاديث هنا
  './manifest.json',
  './1797007105138.jpg' // تأكد من أن هذا هو اسم صورة الأيقونة لديك
];

// تثبيت التطبيق وتخزين الملفات الأساسية
self.addEventListener('install', (e) => {
  self.skipWaiting(); // إجبار المتصفح على تثبيت النسخة الجديدة فوراً
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.all(
        ASSETS.map(url => cache.add(url).catch(() => console.log('لم يتم العثور على الملف: ' + url)))
      );
    })
  );
});

// تفعيل التحديثات وحذف الكاش القديم
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keyList) => {
      return Promise.all(keyList.map((key) => {
        if (key !== CACHE_NAME) {
          return caches.delete(key); // حذف أي نسخة قديمة
        }
      }));
    })
  );
  self.clients.claim();
});

// جلب البيانات (استراتيجية: الشبكة أولاً، ثم الكاش إذا انقطع الإنترنت)
self.addEventListener('fetch', (e) => {
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const resClone = res.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(e.request, resClone);
        });
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
