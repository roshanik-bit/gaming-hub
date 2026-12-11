// Mayur Cash service worker — app shell cache (mobile + desktop PWA)
const CACHE = 'mayur-cash-v51';
const SHELL = [
  './',
  './index.html',
  './coin-catch.html',
  './download.html',
  './manifest.webmanifest',
  './MayurCash-Install.html',
  './icon-192.png',
  './mayur-cash-logo.png',
  './poster-free-bonus.jpg',
  './poster-300-coins.jpg',
  './feature-whatsapp.jpg',
  './feature-backup-email.jpg',
  './icon-512.png',
  './dp1.jpg', './dp2.jpg', './dp3.jpg', './dp4.jpg',
  './dp5.jpg', './dp6.jpg', './dp7.jpg', './dp8.jpg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // API / backend calls: network only, kabhi cache nahi (balance/claims hamesha fresh)
  if (url.origin !== self.location.origin) return;

  // Page navigation: network-first taaki naya version turant mile, offline par cached shell
  if (req.mode === 'navigate') {
    const isIndex = url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
    e.respondWith(
      fetch(req)
        .then((res) => {
          // Sirf index/root navigation ko app shell cache karo — admin.html
          // navigation pehle './index.html' cache ko overwrite kar deti thi,
          // jisse offline par index ki jagah admin khul sakta tha.
          if (isIndex && res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match(isIndex ? './index.html' : req)
            .then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  // HTML/manifest kabhi cache-first nahi — naya version turant mile,
  // offline par cached copy. (Pehle manifest cache-first tha, isliye
  // install naam/icon purana atka reh sakta tha.)
  if (/\.(?:html|webmanifest)$/.test(url.pathname)) {
    e.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok) { const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }

  // Static assets (icons, dp logos): cache-first, background refresh
  e.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
