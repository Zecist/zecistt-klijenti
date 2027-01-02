// Broj verzije stoji u svim fajlovima iz CODE i ovde. Pri svakoj izmeni ga menja ../verzija.sh.
const V = 'verzija-15', C = 'duel-' + V;
const CODE = ['/', '/style.css', '/app.js', '/game.js', '/gym.js', '/trening.js', '/mere.js'];
const ART = ['logo', 'kovceg', 'kuca', 'rang', 'mac', 'orden', 'profil', 'mere', 'trening', 'obrok', 'voda', 'san', 'koraci', 'ok', 'zastave', 'pecat', 'kruna', 'lovor'].map((n) => '/art/' + n + '.png')
  .concat(...['okvir', 'red', 'okvir-duel', 'okvir-nav', 'okvir-zel', 'lik-1-win', 'lik-2-win', 'lik-1-p', 'lik-2-p'].map((n) => '/art/' + n + '.webp'), '/art/bar-latin.woff2', '/art/bar-latin-ext.woff2', ...[1, 2].flatMap((p) => ['0', '1', '2', '3', '0-d', '1-d', '2-d', '3-d'].map((n) => '/art/lik-' + p + '-' + n + '.webp')), '/art/pix-latin.woff2', '/art/pix-latin-ext.woff2', '/ikonica.png');
// Nova verzija se prima samo cela. Ako je server još usred objave, ostaje stara i pokušava se ponovo.
addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(C), get = (p) => fetch(p, { cache: 'reload' }).then((r) => { if (!r.ok) throw new Error(p); return r; });
  await Promise.all(CODE.map(async (p) => {
    const r = await get(p);
    if (!(await r.clone().text()).includes(V)) throw new Error('Druga verzija: ' + p);
    await c.put(p, r);
  }));
  await Promise.all(ART.map(async (p) => c.put(p, await get(p))));
  await skipWaiting();
})()));
addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== C).map((x) => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (![...ART, ...CODE].includes(u.pathname)) return;
  e.respondWith(caches.open(C).then((c) => c.match(u.pathname)).then((r) => r || fetch(e.request)));
});
addEventListener('push', (e) => {
  const d = e.data ? e.data.json() : { title: 'Kumašin Rivalry', body: '' };
  e.waitUntil(registration.showNotification(d.title, { body: d.body, icon: '/ikonica.png', tag: 'duel' }));
});
addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window' }).then((w) => (w[0] ? w[0].focus() : clients.openWindow('/'))));
});
