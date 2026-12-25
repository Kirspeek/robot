// network first, the saved copy when offline: the chat always loads its newest version,
// and opens without the internet too (for «Связь»)
const C = 'bratchat-v14';
const FILES = ['./', 'index.html', 'pet.js', 'groups.js', 'world.js', 'chan.js', 'react.js', 'robot.png', 'live.js', 'games.js', 'near.js', 'vendor/mqtt.min.js', 'vendor/qrcode.js', 'vendor/jsQR.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if(e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request, {ignoreSearch:true})));
});
// a tap on a notification: bring the chat forward and open that conversation (or start the app with it)
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const id = (e.notification.data && e.notification.data.id) || '';
  e.waitUntil(self.clients.matchAll({type:'window', includeUncontrolled:true}).then(cs => {
    for(const c of cs){ if(id) c.postMessage({t:'open', id}); if('focus' in c) return c.focus(); }
    return self.clients.openWindow('./' + (id ? '?open=' + encodeURIComponent(id) : ''));
  }));
});
