/*
 * سرویس‌ورکر نوروپیتال: فقط فایل‌های ثابت ظاهر برنامه و صفحه «آفلاین» نگه داشته می‌شوند.
 * پاسخ‌های /api و خود صفحه‌ها هرگز ذخیره نمی‌شوند تا اطلاعات بیماران روی دستگاه نماند.
 */
const CACHE = 'neuropital-static-v2';
const SHELL = ['/offline.html', '/brand/mark-dark.webp', '/brand/icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k.startsWith('neuropital-')).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    e.respondWith(fetch(request).catch(() => caches.match('/offline.html')));
    return;
  }
  // فایل‌های بیلد نام یکتا دارند و تغییر نمی‌کنند
  if (url.pathname.startsWith('/_next/static/')) {
    e.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              e.waitUntil(caches.open(CACHE).then((c) => c.put(request, copy)));
            }
            return res;
          }),
      ),
    );
    return;
  }
  // آیکون و لوگو: نسخه تازه از شبکه، در قطعی از حافظه
  if (/^\/(art|brand)\//.test(url.pathname)) {
    e.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            e.waitUntil(caches.open(CACHE).then((c) => c.put(request, copy)));
          }
          return res;
        })
        .catch(() => caches.match(request).then((hit) => hit || Response.error())),
    );
  }
});
