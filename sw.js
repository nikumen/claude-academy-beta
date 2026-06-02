/* Claude Academy — service worker (офлайн + установка). Бамп CACHE при каждом деплое. */
const CACHE = 'ca-beta-1';
const ASSETS = ['./', './index.html', './manifest.json', './icon.svg'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS).catch(() => {}))); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request; const u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('content.json')) return;
  e.respondWith(caches.match(r).then((c) => c || fetch(r).then((resp) => { const cp = resp.clone(); caches.open(CACHE).then((ch) => ch.put(r, cp)).catch(()=>{}); return resp; }).catch(() => caches.match('./index.html'))));
});
