// غيّر رقم الإصدار عند كل تحديث للمحتوى ليتجدد الكاش عند المستخدمين
const CACHE_NAME = 'nibras-v79';
importScripts('./fajr-queue.js');
// يرفع تسجيلات الفجر عند عودة الإنترنت ولو كان التطبيق مغلقاً
self.addEventListener('sync', (e) => { if (e.tag === 'fajr') e.waitUntil(fqFlush()); });
// إشعارات المالك: يصل تنبيه فارغ، فنقرأ الرسالة الأحدث ونعرضها
async function showNews() {
  const store = await caches.open('nibras-news'), saved = await store.match('last');
  const last = saved ? Number(await saved.text()) : 0;
  let rows = [];
  try { rows = (await fqRpc('nib_msgs', { p_have: [] })).rows || []; } catch (e) {}
  const show = (title, options) => self.registration.showNotification(title,
    Object.assign({ icon: 'icon-192.png', badge: 'icon-192.png', dir: 'rtl', lang: 'ar' }, options));
  if (!rows.length) return show('نِبراسُ الفتى المُسلم', { body: 'لديك إشعار جديد', tag: 'msg' });
  const fresh = rows.filter(m => m.id > last).slice(0, last ? 3 : 1);
  for (const m of (fresh.length ? fresh : rows.slice(0, 1)).reverse()) {
    const options = { body: m.body || (m.v ? '🎬 فيديو جديد' : '📷 صورة جديدة'), tag: 'msg-' + m.id, timestamp: m.at };
    if (m.img) options.image = m.img;
    await show('نِبراسُ الفتى المُسلم', options);
  }
  await store.put('last', new Response(String(rows[0].id)));
}
// ينزّل آخر إصدار للتطبيق ولو كان مغلقاً
const checkUpdate = () => self.registration.update().catch(() => {});
self.addEventListener('sync', (e) => { if (e.tag === 'update') e.waitUntil(checkUpdate()); });
self.addEventListener('periodicsync', (e) => { if (e.tag === 'update') e.waitUntil(checkUpdate()); });
self.addEventListener('push', (e) => e.waitUntil(Promise.all([showNews(), checkUpdate()])));
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    if (!list.length) return self.clients.openWindow('./#inbox');
    list[0].postMessage('nib-inbox');
    return list[0].focus();
  }));
});
// مواقع الخطوط والأيقونات نحفظها أيضاً لتعمل بلا إنترنت
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdnjs.cloudflare.com'];
const ASSETS = [
  './',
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
  './icon-192.png',
  './extra.css',
  './extra.js',
  './rihla.js',
  './cloud.js',
  './podium.js',
  './fajr-queue.js',
  './fajr.js',
  './home.js',
  './messages.js',
  './ic-lessons.webp',
  './ic-challenge.webp',
  './ic-fajr.svg',
  './ic-video.webp', './ic-pd1.webp', './ic-pd2.webp', './ic-pd3.webp',
  './podium.js',
  './flame.js',
  './flame.mp3',
  './shamail.js',
  './videos.js',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/webfonts/fa-solid-900.woff2',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/webfonts/fa-brands-400.woff2'
];

// أصوات الأحاديث: تُنزّل مرة واحدة وتبقى بين الإصدارات (إن تغيّر صوت فغيّر اسم ملفه)
const AUDIO_CACHE = 'nibras-audio';
const AUDIO = ['./hadith-arkan.mp3', './hadith-2.mp3', './hadith-3.mp3', './hadith-4.mp3',
  './hadith-5.mp3', './hadith-6.mp3', './hadith-7.mp3', './hadith-8.mp3', './hadith-9.mp3', './hadith-10.mp3', './hadith-11.mp3', './hadith-12.mp3',
  './hadith-13.mp3', './hadith-14.mp3', './hadith-15.mp3', './hadith-16.mp3', './hadith-17.mp3', './hadith-18.mp3', './hadith-19.mp3', './hadith-20.mp3', './hadith-21.mp3',
  './hadith-22.mp3', './hadith-23.mp3', './hadith-24.mp3', './hadith-25.mp3', './hadith-26.mp3', './hadith-27.mp3', './hadith-28.mp3', './hadith-29.mp3', './hadith-30.mp3', './hadith-31.mp3'];
const audioPaths = AUDIO.map((url) => new URL(url, self.location).pathname);
async function saveAudio() {
  const cache = await caches.open(AUDIO_CACHE);
  for (const url of AUDIO) {
    try {
      if (await cache.match(url)) continue;
      const res = await fetch(url, { cache: 'reload' });
      if (res.status === 200) await cache.put(url, res);
    } catch (e) {}
  }
}

// الخادم قد يعيد توجيه index.html إلى / والمتصفح يرفض فتح رد معاد توجيهه، فنحفظه نسخة نظيفة
const clean = (res) => res.redirected ? new Response(res.body, { status: res.status, statusText: res.statusText, headers: res.headers }) : res;

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(saveAudio());
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      // cache: 'reload' حتى نأخذ النسخة الجديدة من الخادم
      Promise.all(ASSETS.map((url) => fetch(new Request(url, { cache: 'reload' })).then((res) => {
        if (!res.ok && res.type !== 'opaque') throw new Error(url);
        return cache.put(url, clean(res));
      }).catch(() =>
        // إذا تعذر التحميل ننقل النسخة القديمة حتى لا يتعطل التطبيق بلا إنترنت
        caches.match(url).then((old) => old && cache.put(url, old))
      )))
    )
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.map((key) => (key !== CACHE_NAME && key !== 'nibras-news' && key !== AUDIO_CACHE ? caches.delete(key) : null)))
    )
  );
  self.clients.claim();
});

// المحفوظ أولاً ليفتح التطبيق فوراً حتى مع نت ضعيف، ونجدده في الخلفية للمرة القادمة
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin && !FONT_HOSTS.includes(url.hostname)) return;
  if (url.origin === self.location.origin && audioPaths.includes(url.pathname)) {
    e.respondWith(caches.open(AUDIO_CACHE).then(async (cache) => {
      let res = await cache.match(url.pathname);
      if (!res) {
        res = await fetch(url.href);
        if (res.status === 200) await cache.put(url.pathname, res.clone());
      }
      // المشغّل يطلب أجزاء من الملف عند التقديم والتأخير
      const range = /bytes=(\d+)-(\d*)/.exec(e.request.headers.get('range') || '');
      if (!range || res.status !== 200) return res;
      const whole = await res.blob(), from = Number(range[1]);
      const to = range[2] ? Math.min(Number(range[2]), whole.size - 1) : whole.size - 1;
      return new Response(whole.slice(from, to + 1), { status: 206, headers: {
        'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Content-Length': String(to - from + 1),
        'Content-Range': 'bytes ' + from + '-' + to + '/' + whole.size } });
    }));
    return;
  }
  e.respondWith(caches.open(CACHE_NAME).then(async (cache) => {
    const nav = e.request.mode === 'navigate';
    const saved = await cache.match(e.request, { ignoreSearch: nav }) || (nav ? await cache.match('./') : undefined);
    const fresh = fetch(e.request).then((res) => {
      if (res && res.status !== 206 && (res.ok || res.type === 'opaque')) cache.put(e.request, clean(res.clone()));
      return e.request.mode === 'navigate' ? clean(res) : res;
    });
    if (!saved) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    return saved;
  }));
});
