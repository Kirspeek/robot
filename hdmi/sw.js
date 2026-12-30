// HDMI Монитор: opens without internet too. Its own worker, so that the game's one (../sw.js) leaves this page alone
const C = 'hdmi-v1';
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => { if(e.request.method === 'GET') e.respondWith(fetch(e.request).then(r => { if(r.ok){ const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.open(C).then(c => c.match(e.request, {ignoreSearch:true})))); });
