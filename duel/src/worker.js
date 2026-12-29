import { sendPush, vapidPublic, pushHostOk } from './push.js';
import { TASKS, ALL_BONUS, WIN_XP, STREAK_MIN, dayXp, muscle, level, form, today, shift, simulate } from './game.js';

const SAFE = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex' };
const json = (o, status = 200) => Response.json(o, { status, headers: { ...SAFE, 'Cache-Control': 'no-store' } });
const file = (body, type) => new Response(body, { headers: { ...SAFE, 'Content-Type': type, 'Cache-Control': 'no-cache' } });
const CODE = /^[A-Z0-9]{4}-?[A-Z0-9]{4}$/;
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

async function whoIs(req, env) {
  const code = (req.headers.get('Authorization') || '').replace(/^Bearer /, '').toUpperCase();
  if (!CODE.test(code)) return null;
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code.replace('-', '')));
  const hash = [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return env.DB.prepare('SELECT id, name FROM players WHERE code_hash = ?').bind(hash).first();
}

async function players(env, day) {
  const [ps, days, totals, wins] = await env.DB.batch([
    env.DB.prepare('SELECT id, name, look, ready FROM players ORDER BY id'),
    env.DB.prepare('SELECT player, day, done, xp FROM days WHERE day >= ?').bind(shift(day, -90)),
    env.DB.prepare('SELECT player, SUM(xp) AS xp FROM days GROUP BY player'),
    env.DB.prepare('SELECT winner, COUNT(*) AS n FROM fights GROUP BY winner'),
  ]);
  return ps.results.map((p) => {
    const mine = new Map(days.results.filter((d) => d.player === p.id).map((d) => [d.day, d]));
    const at = (n) => mine.get(shift(day, -n))?.xp || 0;
    const sum = (n) => Array.from({ length: n }, (_, i) => at(i)).reduce((a, b) => a + b, 0);
    const won = wins.results.find((w) => w.winner === p.id)?.n || 0;
    const xp = (totals.results.find((t) => t.player === p.id)?.xp || 0) + won * WIN_XP;
    let streak = 0;
    for (let i = at(0) >= STREAK_MIN ? 0 : 1; i <= 90 && at(i) >= STREAK_MIN; i++) streak++;
    return { id: p.id, name: p.name, look: JSON.parse(p.look), ready: !!p.ready, xp, wins: won, streak, m: muscle(xp), level: level(xp), form: form(sum(3)), week: sum(7), today: at(0), done: mine.get(day)?.done || 0 };
  });
}

const fightOut = (f) => f && { day: f.day, starter: f.starter, winner: f.winner, ...JSON.parse(f.data) };

async function state(env, me) {
  const day = today();
  const [ps, fight, past, subs] = await Promise.all([
    players(env, day),
    env.DB.prepare('SELECT * FROM fights WHERE day = ?').bind(day).first(),
    env.DB.prepare('SELECT day, winner FROM fights ORDER BY day DESC LIMIT 14').all(),
    env.DB.prepare('SELECT COUNT(*) AS n FROM subs WHERE player = ?').bind(me.id).first(),
  ]);
  return { day, me: me.id, tasks: TASKS, bonus: ALL_BONUS, winXp: WIN_XP, players: ps, fight: fightOut(fight), past: past.results, push: subs.n > 0, vapid: vapidPublic(JSON.parse(env.VAPID_JWK)) };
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

async function startFight(env, ctx, origin, me) {
  const day = today();
  const [a, b] = await players(env, day);
  if (!a?.ready || !b?.ready) return json({ error: 'Protivnik još nije ušao u igru.' }, 409);
  const r = simulate({ m: a.m, f: a.form }, { m: b.m, f: b.form });
  const snap = (p) => ({ id: p.id, name: p.name, look: p.look, m: p.m, level: p.level });
  const winner = r.winner ? b : a, loser = r.winner ? a : b;
  // Jedna borba dnevno: ako oboje pritisnu u istom trenutku, važi prva.
  const ins = await env.DB.prepare('INSERT OR IGNORE INTO fights (day, starter, winner, data) VALUES (?, ?, ?, ?)')
    .bind(day, me.id, winner.id, JSON.stringify({ p: [snap(a), snap(b)], max: r.max, moves: r.moves })).run();
  if (ins.meta.changes) {
    const msg = (p) => (p === winner
      ? { title: 'Pobeda! 🏆', body: loser.name + ' je na podu. +' + WIN_XP + ' XP za tebe.' }
      : { title: 'Poraz 🥊', body: winner.name + ' odnosi pobedu. Sutra je revanš.' });
    const other = me.id === a.id ? b : a, self = me.id === a.id ? a : b;
    ctx.waitUntil(notify(env, origin, other.id, msg(other)));
    // Ko je pokrenuo borbu upravo je gleda, pa njemu rezultat stiže tek posle.
    ctx.waitUntil(new Promise((ok) => setTimeout(ok, 16000)).then(() => notify(env, origin, self.id, msg(self))));
  }
  return json(await state(env, me));
}

async function check(env, me, b) {
  const day = today();
  const task = TASKS.find((t) => t.bit === b.bit);
  // Jučerašnji dan se prima zbog upisa napravljenih bez interneta.
  if (!task || (b.day !== day && b.day !== shift(day, -1))) return json({ error: 'Taj dan je već zaključen.' }, 422);
  const bit = 1 << task.bit;
  const sql = b.on
    ? 'INSERT INTO days (player, day, done) VALUES (?1, ?2, ?3) ON CONFLICT DO UPDATE SET done = done | ?3 RETURNING done'
    : 'UPDATE days SET done = done & ~?3 WHERE player = ?1 AND day = ?2 RETURNING done';
  const row = await env.DB.prepare(sql).bind(me.id, b.day, bit).first();
  if (row) await env.DB.prepare('UPDATE days SET xp = ? WHERE player = ? AND day = ? AND done = ?').bind(dayXp(row.done), me.id, b.day, row.done).run();
  return json(await state(env, me));
}

async function profile(env, me, b) {
  const name = String(b.name || '').replace(/\s+/g, ' ').trim().slice(0, 14);
  if (!name) return json({ error: 'Upiši ime.' }, 422);
  const pick = (k, n) => (Number.isInteger(b.look?.[k]) && b.look[k] >= 0 && b.look[k] < n ? b.look[k] : 0);
  const look = { skin: pick('skin', 4), hair: pick('hair', 5), color: pick('color', 5), beard: pick('beard', 3) };
  await env.DB.prepare('UPDATE players SET name = ?, look = ?, ready = 1 WHERE id = ?').bind(name, JSON.stringify(look), me.id).run();
  return json(await state(env, me));
}

async function subscribe(env, ctx, origin, me, b) {
  const ok = pushHostOk(b.endpoint) && /^[\w-]{80,100}=*$/.test(b.keys?.p256dh) && /^[\w-]{20,30}=*$/.test(b.keys?.auth);
  if (!ok) return json({ error: 'Telefon nije dao ispravnu adresu za notifikacije.' }, 422);
  await env.DB.prepare('INSERT OR REPLACE INTO subs (endpoint, player, p256dh, auth) VALUES (?, ?, ?, ?)').bind(b.endpoint, me.id, b.keys.p256dh, b.keys.auth).run();
  ctx.waitUntil(notify(env, origin, me.id, { title: 'Notifikacije rade 🥊', body: 'Javljamo ti čim se borba završi.' }));
  return json(await state(env, me));
}

async function api(req, env, ctx, url) {
  const me = await whoIs(req, env);
  if (!me) return json({ error: 'Kod nije ispravan.' }, 401);
  const path = url.pathname.slice(5);
  if (req.method === 'GET' && path === 'state') return json(await state(env, me));
  if (req.method === 'GET' && path === 'fight') {
    const f = await env.DB.prepare('SELECT * FROM fights WHERE day = ?').bind(url.searchParams.get('day') || '').first();
    return f ? json(fightOut(f)) : json({ error: 'Nema te borbe.' }, 404);
  }
  if (req.method !== 'POST') return json({ error: 'Ne postoji.' }, 404);
  if (Number(req.headers.get('Content-Length') || 0) > 4096) return json({ error: 'Preveliko.' }, 413);
  const b = (await req.json().catch(() => null)) || {};
  if (path === 'check') return check(env, me, b);
  if (path === 'profile') return profile(env, me, b);
  if (path === 'fight') return startFight(env, ctx, url.origin, me);
  if (path === 'push') return subscribe(env, ctx, url.origin, me, b);
  return json({ error: 'Ne postoji.' }, 404);
}

export default {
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
          name: 'Kum Duel', short_name: 'Kum Duel', lang: 'sr-Latn', id: '/', start_url: '/' + q, scope: '/', display: 'standalone', orientation: 'portrait',
          background_color: '#141a2e', theme_color: '#141a2e',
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
