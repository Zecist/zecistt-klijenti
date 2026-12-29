const C = 'duel-4';
const CODE = ['/', '/style.css', '/app.js', '/game.js'];
const ART = ['logo', 'kovceg', 'kuca', 'rang', 'mac', 'orden', 'profil', 'trening', 'obrok', 'voda', 'san', 'koraci', 'ok', 'zastave'].map((n) => '/art/' + n + '.png')
  .concat(...['okvir', 'red', 'okvir-duel', 'okvir-nav'].map((n) => '/art/' + n + '.webp'), '/art/bar-latin.woff2', '/art/bar-latin-ext.woff2', '/art/lik-1-0.webp', '/art/lik-2-0.webp', '/art/pix-latin.woff2', '/art/pix-latin-ext.woff2', '/ikonica.png');
addEventListener('install', (e) => e.waitUntil(caches.open(C).then((c) => c.addAll([...CODE, ...ART])).then(() => skipWaiting())));
addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== C).map((x) => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (ART.includes(u.pathname)) { e.respondWith(caches.match(u.pathname).then((r) => r || fetch(e.request))); return; }
  if (!CODE.includes(u.pathname)) return;
  // Uvek najnovija verzija kad ima interneta, sačuvana kad nema ili kad je spor.
  const net = fetch(e.request).then(async (r) => { if (r.ok) await (await caches.open(C)).put(u.pathname, r.clone()); return r; });
  const slow = new Promise((ok) => setTimeout(ok, 1500)).then(() => caches.match(u.pathname));
  e.respondWith(Promise.race([net.catch(() => caches.match(u.pathname)), slow]).then((r) => r || net));
  e.waitUntil(net.catch(() => {}));
});
addEventListener('push', (e) => {
  const d = e.data ? e.data.json() : { title: 'Kumašin Rivalry', body: '' };
  e.waitUntil(registration.showNotification(d.title, { body: d.body, icon: '/ikonica.png', tag: 'duel' }));
});
addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window' }).then((w) => (w[0] ? w[0].focus() : clients.openWindow('/'))));
});
