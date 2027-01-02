import { sendPush, vapidPublic, pushHostOk } from './push.js';
import { ALL_BITS, CORE, dayBase, today, num, clock, lastClosed, DUEL } from '../public/game.js';
import { PLAN, cleanPlan, cleanLog, summary } from '../public/trening.js';
import { cleanMere } from '../public/mere.js';

const SAFE = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex' };
const json = (o, status = 200) => Response.json(o, { status, headers: { ...SAFE, 'Cache-Control': 'no-store' } });
const file = (body, type) => new Response(body, { headers: { ...SAFE, 'Content-Type': type, 'Cache-Control': 'no-cache' } });
const CODE = /^[A-Z0-9]{4}-?[A-Z0-9]{4}$/;
const SITE = 'https://kum-duel.zecistt.workers.dev';
const CSP = "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

async function whoIs(req, env) {
  const code = (req.headers.get('Authorization') || '').replace(/^Bearer /, '').toUpperCase();
  if (!CODE.test(code)) return null;
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code.replace('-', '')));
  const hash = [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return env.DB.prepare('SELECT id, name, dark, sifra, plan FROM players WHERE code_hash = ?').bind(hash).first();
}

async function state(env, me) {
  const [ps, rows, subs] = await env.DB.batch([
    env.DB.prepare('SELECT id, name, dark FROM players ORDER BY id'),
    env.DB.prepare('SELECT player, day, done FROM days ORDER BY day'),
    env.DB.prepare('SELECT COUNT(*) AS n FROM subs WHERE player = ?').bind(me.id),
  ]);
  return { day: today(), me: me.id, players: ps.results, rows: rows.results.map((r) => [r.player, r.day, r.done]), push: subs.results[0].n > 0, vapid: vapidPublic(JSON.parse(env.VAPID_JWK)) };
}

async function notify(env, origin, player, message) {
  const { results } = await env.DB.prepare('SELECT * FROM subs WHERE player = ?').bind(player).all();
  await Promise.all(results.map(async (s) => {
    try {
      const status = await sendPush(s, message, JSON.parse(env.VAPID_JWK), origin);
      console.log(JSON.stringify({ event: 'push', player, host: new URL(s.endpoint).hostname, status }));
      if (status === 404 || status === 410) await env.DB.prepare('DELETE FROM subs WHERE endpoint = ?').bind(s.endpoint).run();
    } catch (e) { console.error(JSON.stringify({ event: 'push_failed', player, error: String(e) })); }
  }));
}

// b: { day, on, off } gde su on i off maske bitova koje se pale i gase.
async function check(env, ctx, origin, me, b) {
  const day = today(), ok = (m) => Number.isInteger(m) && m >= 0 && !(m & ~ALL_BITS);
  if (!ok(b.on) || !ok(b.off)) return json({ error: 'Ta stavka ne postoji.' }, 422);
  // Posle 23:30 rezultat više ne sme da se promeni.
  if (b.day !== day || num(day) <= lastClosed()) return json({ error: 'Dan je zaključen u 23:30, upis nije prošao.' }, 422);
  const [old, now] = await env.DB.batch([
    env.DB.prepare('SELECT done FROM days WHERE player = ? AND day = ?').bind(me.id, b.day),
    env.DB.prepare('INSERT INTO days (player, day, done) VALUES (?1, ?2, ?3) ON CONFLICT DO UPDATE SET done = (done & ~?4) | ?3 RETURNING done').bind(me.id, b.day, b.on, b.off),
  ]);
  const ups = (r) => dayBase(r.results[0]?.done || 0).ups;
  if (ups(now) === CORE.length && ups(old) < CORE.length) {
    ctx.waitUntil(notify(env, origin, 3 - me.id, { title: me.name + ' je na 5/5 💪', body: 'Svi stepeni mišića za danas. Imaš vremena do 23:30.' }));
  }
  return json(await state(env, me));
}

async function rename(env, me, b) {
  const name = String(b.name || '').replace(/\s+/g, ' ').trim().slice(0, 14);
  if (!name) return json({ error: 'Upiši ime.' }, 422);
  await env.DB.prepare('UPDATE players SET name = ? WHERE id = ?').bind(name, me.id).run();
  return json(await state(env, me));
}

// Dark Side menja samo izgled. XP i dueli ostaju isti.
async function darkSide(env, ctx, origin, me, b) {
  if (typeof b.on !== 'boolean') return json({ error: 'Probaj ponovo.' }, 422);
  if (b.on !== !!me.dark) {
    await env.DB.prepare('UPDATE players SET dark = ? WHERE id = ?').bind(b.on ? today() : null, me.id).run();
    if (b.on) ctx.waitUntil(notify(env, origin, 3 - me.id, { title: me.name + ' je na Dark Side 😈', body: 'Pečat se probudio. Uđi i vidi demonsku formu.' }));
  }
  return json(await state(env, me));
}

async function subscribe(env, ctx, origin, me, b) {
  const ok = pushHostOk(b.endpoint) && /^[\w-]{80,100}=*$/.test(b.keys?.p256dh) && /^[\w-]{20,30}=*$/.test(b.keys?.auth);
  if (!ok) return json({ error: 'Telefon nije dao ispravnu adresu za notifikacije.' }, 422);
  await env.DB.prepare('INSERT OR REPLACE INTO subs (endpoint, player, p256dh, auth) VALUES (?, ?, ?, ?)').bind(b.endpoint, me.id, b.keys.p256dh, b.keys.auth).run();
  ctx.waitUntil(notify(env, origin, me.id, { title: 'Notifikacije rade 🥊', body: 'Javljamo ti kad protivnik stigne do 5/5 i kad se otključa duel.' }));
  return json(await state(env, me));
}

// Program treninga. Kilaže vidi samo vlasnik, protivnik dobija samo zbir.
async function gym(env, me) {
  const { results } = await env.DB.prepare('SELECT player, day, name, data FROM gym ORDER BY day').all();
  const of = (id) => results.filter((r) => r.player === id).map((r) => ({ day: r.day, n: r.name, x: JSON.parse(r.data) }));
  return { plan: me.plan ? JSON.parse(me.plan) : PLAN, logs: of(me.id), foe: summary(of(3 - me.id), today()) };
}
async function saveGym(env, me, b) {
  const x = cleanLog(b.x), name = String(b.n || '').trim().slice(0, 32), now = num(today());
  if (!/^\d{4}-\d\d-\d\d$/.test(b.day) || !(num(b.day) <= now && num(b.day) > now - 400) || !x || !name) return json({ error: 'Trening nije dobro upisan.' }, 422);
  await env.DB.prepare('INSERT INTO gym (player, day, name, data) VALUES (?, ?, ?, ?) ON CONFLICT DO UPDATE SET name = excluded.name, data = excluded.data').bind(me.id, b.day, name, JSON.stringify(x)).run();
  return json(await gym(env, me));
}
async function savePlan(env, me, b) {
  const plan = cleanPlan(b.plan);
  if (!plan) return json({ error: 'Program nije dobro upisan.' }, 422);
  me.plan = JSON.stringify(plan);
  await env.DB.prepare('UPDATE players SET plan = ? WHERE id = ?').bind(me.plan, me.id).run();
  return json(await gym(env, me));
}

// Telesne mere dobija samo vlasnik.
async function mere(env, me) {
  const { results } = await env.DB.prepare('SELECT day, data FROM mere WHERE player = ? ORDER BY day').bind(me.id).all();
  return { logs: results.map((r) => [r.day, JSON.parse(r.data)]) };
}
async function saveMere(env, me, b) {
  const v = cleanMere(b.v), now = num(today());
  if (!/^\d{4}-\d\d-\d\d$/.test(b.day) || !(num(b.day) <= now && num(b.day) > now - 400) || !v) return json({ error: 'Mere nisu dobro upisane.' }, 422);
  await (Object.keys(v).length ? env.DB.prepare('INSERT INTO mere (player, day, data) VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET data = excluded.data').bind(me.id, b.day, JSON.stringify(v))
    : env.DB.prepare('DELETE FROM mere WHERE player = ? AND day = ?').bind(me.id, b.day)).run();
  return json(await mere(env, me));
}

// Šifra iz fore: traži se samo prvi put i posle se briše. Pravi ključ je i dalje kod iz linka.
const CYR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'dj', е: 'e', ж: 'z', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'c', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'c', џ: 'dz', ш: 's' };
const plain = (s) => String(s || '').slice(0, 80).toLowerCase().replace(/[а-џ]/g, (c) => CYR[c] || c).normalize('NFD').replace(/[^a-z]/g, '');
async function password(env, ctx, origin, me, b) {
  if (plain(b.t) !== me.sifra) return json({ error: 'Nije to. Dobro razmisli ko je bolji.' }, 422);
  const r = await env.DB.prepare('UPDATE players SET sifra = NULL WHERE id = ? AND sifra IS NOT NULL').bind(me.id).run();
  if (r.meta.changes) ctx.waitUntil(notify(env, origin, 3 - me.id, { title: me.name + ' je u ringu 🥊', body: 'Ukucao je šifru i priznao ko je bolji.' }));
  return json(await state(env, me));
}

async function api(req, env, ctx, url) {
  const me = await whoIs(req, env);
  if (!me) return json({ error: 'Kod nije ispravan.' }, 401);
  const path = url.pathname.slice(5);
  if (me.sifra && path !== 'sifra') return json({ error: 'Prvo ukucaj šifru.' }, 403);
  if (req.method === 'GET' && path === 'state') return json(await state(env, me));
  if (req.method === 'GET' && path === 'gym') return json(await gym(env, me));
  if (req.method === 'GET' && path === 'mere') return json(await mere(env, me));
  if (req.method !== 'POST') return json({ error: 'Ne postoji.' }, 404);
  if (Number(req.headers.get('Content-Length') || 0) > 8192) return json({ error: 'Preveliko.' }, 413);
  const b = (await req.json().catch(() => null)) || {};
  if (path === 'sifra') return me.sifra ? password(env, ctx, url.origin, me, b) : json(await state(env, me));
  if (path === 'gym') return saveGym(env, me, b);
  if (path === 'mere') return saveMere(env, me, b);
  if (path === 'plan') return savePlan(env, me, b);
  if (path === 'check') return check(env, ctx, url.origin, me, b);
  if (path === 'name') return rename(env, me, b);
  if (path === 'dark') return darkSide(env, ctx, url.origin, me, b);
  if (path === 'push') return subscribe(env, ctx, url.origin, me, b);
  return json({ error: 'Ne postoji.' }, 404);
}

export default {
  // Raspored radi po UTC, pa se pokreće dvaput, a šalje samo kad je u Beogradu 23:30.
  async scheduled(event, env) {
    if (clock(event.scheduledTime) !== DUEL) return;
    const { results } = await env.DB.prepare('SELECT 1 FROM days WHERE day = ? AND done > 0 LIMIT 1').bind(today(event.scheduledTime)).all();
    if (results.length) await Promise.all([1, 2].map((id) => notify(env, SITE, id, { title: 'Duel je otključan 🥊', body: 'Uđi i vidi ko je danas jači.' })));
  },
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    try {
      if (url.pathname.startsWith('/api/')) return await api(req, env, ctx, url);
      const k = (url.searchParams.get('k') || '').toUpperCase();
      const q = CODE.test(k) ? '?k=' + k : '';
      if (url.pathname === '/') {
        // Kod prelazi u manifest, da aplikacija sa početnog ekrana odmah zna ko je ko.
        const html = await (await env.ASSETS.fetch(new Request(url.origin + '/'))).text();
        const r = file(html.replace('/manifest.webmanifest', '/manifest.webmanifest' + q), 'text/html; charset=utf-8');
        r.headers.set('Content-Security-Policy', CSP);
        return r;
      }
      if (url.pathname === '/manifest.webmanifest') {
        return file(JSON.stringify({
          name: 'Kumašin Rivalry', short_name: 'Kumašin', lang: 'sr-Latn', id: '/', start_url: '/' + q, scope: '/', display: 'standalone', orientation: 'portrait',
          background_color: '#0c0d18', theme_color: '#0c0d18',
          icons: [{ src: '/ikonica.png', sizes: '512x512', type: 'image/png', purpose: 'any' }],
        }), 'application/manifest+json');
      }
      return new Response('Nema te strane.', { status: 404, headers: SAFE });
    } catch (e) {
      console.error(JSON.stringify({ event: 'error', path: url.pathname, error: String(e?.stack || e) }));
      return json({ error: 'Greška na serveru. Probaj ponovo.' }, 500);
    }
  },
};
