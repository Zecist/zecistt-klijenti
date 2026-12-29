const C = 'duel-1';
addEventListener('install', (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(['/', '/ikonica.png'])).then(() => skipWaiting())));
addEventListener('activate', (e) => e.waitUntil(clients.claim()));
// Uvek najnovija verzija kad ima interneta, sačuvana kad nema ili kad je spor.
addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname !== '/') return;
  const net = fetch(e.request).then(async (r) => { if (r.ok) await (await caches.open(C)).put('/', r.clone()); return r; });
  const slow = new Promise((ok) => setTimeout(ok, 3000)).then(() => caches.match('/'));
  e.respondWith(Promise.race([net.catch(() => caches.match('/')), slow]).then((r) => r || net));
  e.waitUntil(net.catch(() => {}));
});
addEventListener('push', (e) => {
  const d = e.data ? e.data.json() : { title: 'Kum Duel', body: '' };
  e.waitUntil(registration.showNotification(d.title, { body: d.body, icon: '/ikonica.png', tag: 'duel' }));
});
addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window' }).then((w) => (w[0] ? w[0].focus() : clients.openWindow('/'))));
});
