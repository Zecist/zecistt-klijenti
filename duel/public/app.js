import { CORE, BONUS, R, ACH, today, num, mask, picked, score, levelAt } from './game.js';
import { Hero, CALM } from './hero.js';
import { backdrop, pixelate } from './scene.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (x) => '&#' + x.charCodeAt(0) + ';');
const OK = '<svg viewBox="0 0 8 8" fill="currentColor" aria-hidden="true"><path d="M0 4h1v1h1v1h1V5h1V4h1V3h1V2h1V1h1v2H7v1H6v1H5v1H4v1H3v1H2V7H1V6H0z"/></svg>';
// Male ikonice crtane tačku po tačku.
const GRID = {
  san: ['....yyyy....', '..yyYYy.....', '.yYYy.......', '.yYy......w.', 'yYYy........', 'yYYy...w....', 'yYYy........', 'yYYYy.....y.', '.yYYYy...yy.', '.yYYYYyyyY..', '..yyYYYYyy..', '....yyyy....'],
  slatkisi: ['..rrrrrr....', '.r.ppPp.rr..', 'r.pPwwPp.rr.', 'rpPwppwPrr.r', 'rpPwpPprr.pr', 'rpPPwprrPppr', 'rppPprrpPpPr', 'r.pprrPwPp.r', 'r.prrwwPp.r.', '.rrrppp.br..', '..rrrrrrb...', '.........bb.'],
  istezanje: ['.......ss...', '......ssss..', '......ssss..', '.s.....ss...', '..ss..rr....', '....srrr....', '.....rrrs...', '....bbb..s..', '...bb.bb..s.', '.sss...sb...', 's.......ss..', '.........sss'],
};
const INKS = { y: '#ffc73c', Y: '#ffe9a3', w: '#ffffff', b: '#8a5a3a', r: '#e5392c', p: '#ff9ac2', P: '#d9558e', s: '#f2bd94' };
const icon = (n) => (GRID[n] ? '<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">' + GRID[n].map((row, y) => [...row].map((ch, x) => (ch === '.' ? '' : '<path fill="' + INKS[ch] + '" d="M' + x + ' ' + y + 'h1v1h-1z"/>')).join('')).join('') + '</svg>' : '<img src="/art/' + n + '.png" alt="">');

/* ---------- podaci ---------- */
let code = '', S = null, V = null, Q = [], busy = false, tab = 'home', heroes = null, floats = [];
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('duel-' + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('duel-' + k, JSON.stringify(v)); } catch { /* privatni režim */ } };
let msgT;
function say(t) { const m = $('#msg'); m.textContent = t; m.hidden = false; clearTimeout(msgT); msgT = setTimeout(() => { m.hidden = true; }, 4200); }

async function api(path, body) {
  let r;
  try { r = await fetch('/api/' + path, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + code, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }); } catch { throw new Error('Nema interneta.'); }
  const j = await r.json().catch(() => ({}));
  if (r.ok) return j;
  throw Object.assign(new Error(j.error || 'Server ne odgovara. Probaj ponovo.'), { status: r.status });
}
function put(q) {
  let row = S.rows.find((r) => r[0] === S.me && r[1] === q.day);
  if (!row) S.rows.push(row = [S.me, q.day, 0]);
  row[2] = (row[2] & ~q.off) | q.on;
}
function take(s) { S = s; save('stanje', s); Q.forEach(put); render(); }
async function flush() {
  if (busy) return;
  busy = true;
  try {
    while (Q.length) {
      try { const s = await api('check', Q[0]); Q.shift(); save('red', Q); take(s); } catch (e) {
        if (e.status === 401) { gate(e.message); return; }
        if (!(e.status >= 400 && e.status < 500) || e.status === 429) return;
        Q.shift(); save('red', Q); say(e.message);
      }
    }
  } finally { busy = false; if (S) render(); }
}
async function sync() {
  if (!code) return;
  if (S && S.day !== today()) { S.day = today(); render(); }
  if (Q.length) return flush();
  try { const s = await api('state'); if (!Q.length) take(s); } catch (e) { if (e.status === 401 || !S) gate(e.message); }
}

/* ---------- prikaz ---------- */
const RANK = [[50, 'Legenda'], [35, 'Betonac'], [25, 'Zver'], [17, 'Mrcina'], [10, 'Teretanac'], [5, 'Početnik'], [1, 'Kost i koža']];
const rank = (l) => RANK.find((r) => l >= r[0])[1];
const fmt = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
const nice = (d) => +d.slice(8) + '. ' + +d.slice(5, 7) + '.';
const WD = ['Pon', 'Uto', 'Sre', 'Čet', 'Pet', 'Sub', 'Ned'];
const bar = (k) => '<div class="bar"><i style="transform:scaleX(' + Math.min(1, k) + ')"></i></div>';
function html(el, h) {
  if (el.last === h) return;
  const a = document.activeElement, k = el.contains(a) && a.dataset.k;
  el.innerHTML = el.last = h;
  if (k) $('[data-k="' + k + '"]', el)?.focus({ preventScroll: true });
}
function item(it, a, b) {
  const mine = picked(it, a.done), his = picked(it, b.done), many = it.opts.length > 1;
  const foe = '<small class="foe' + (his ? ' has' : '') + '">' + esc(b.name) + ': ' + (his ? esc(his.label || 'jeste') : 'još nije') + '</small>';
  const head = icon(it.icon) + '<span><b>' + it.name + '</b>' + foe + '</span>';
  const xp = '<em>+' + (mine ? mine.xp : it.opts.reduce((n, o) => Math.max(n, o.xp), 0)) + '</em>';
  if (!many) return '<button class="r" data-k="b' + it.opts[0].bit + '" data-bit="' + it.opts[0].bit + '" data-item="' + it.id + '" aria-pressed="' + !!mine + '">' + head + xp + '<i class="ck' + (mine ? ' on' : '') + '">' + OK + '</i></button>';
  return '<div class="r">' + head + xp + '<i class="ck' + (mine && mine.xp ? ' on' : '') + '">' + OK + '</i><div class="seg" role="group" aria-label="' + it.name + '">' + it.opts.map((o) => {
    const on = mine === o, off = o.rest && !on && a.restLeft < 1;
    return '<button data-k="b' + o.bit + '" data-bit="' + o.bit + '" data-item="' + it.id + '" aria-pressed="' + on + '"' + (off ? ' disabled' : '') + '>' + o.label + (o.rest ? '<small>' + (off ? 'potrošeno' : 'još ' + a.restLeft + ' ove nedelje') + '</small>' : '') + '</button>';
  }).join('') + '</div></div>';
}
function render() {
  V = score(S.rows, S.day);
  const [a, b] = [S.me - 1, 2 - S.me].map((i) => ({ ...V.players[i], ...S.players[i], done: S.rows.find((r) => r[0] === S.players[i].id && r[1] === S.day)?.[2] || 0 }));
  V.me = a; V.foe = b;
  if (!$('#gate').hidden) { $('#gate').hidden = true; $('#msg').hidden = true; }
  $('#app').hidden = false; document.body.classList.toggle('flip', S.me === 2);
  document.querySelectorAll('.tab').forEach((x) => { x.hidden = x.id !== 't-' + tab; });
  document.querySelectorAll('nav button').forEach((x) => (x.dataset.tab === tab ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')));
  heroes ??= [new Hero(a.id, 1), new Hero(b.id, -1)];
  heroes[0].to = a.m; heroes[1].to = b.m;
  [[a, 'me'], [b, 'foe']].forEach(([p, c]) => {
    const el = $('.chip.' + c), n = $('b', el), t = p.today;
    n.textContent = p.name; n.classList.toggle('long', p.name.length > 9); face($('canvas', el), p.id);
    $('span', el).textContent = 'LV. ' + p.level;
    $('.bar i', el).style.transform = 'scaleX(' + (p.xp - levelAt(p.level)) / (levelAt(p.level + 1) - levelAt(p.level)) + ')';
    html($('.plate.' + c), '<div class="pips" role="img" aria-label="Mišići danas: ' + t.ups + ' od 5">' + CORE.map((_, i) => '<i class="' + (i < t.ups ? 'on' : '') + '"></i>').join('') + '</div>' + t.own + ' XP');
  });

  const t = a.today, diff = t.own - b.today.own, left = CORE.length - t.ups;
  html($('#lead'), '<h2>Mišići danas ' + t.ups + '/5</h2><p>' + (!picked(CORE[0], a.done) ? 'Prvo upiši san: on određuje ko dan kreće jači.' : diff > 0 ? 'Vodiš danas za ' + diff + ' XP.' : diff < 0 ? esc(b.name) + ' danas vodi za ' + -diff + ' XP.' : 'Danas je nerešeno.') + '</p>');
  html($('#core'), CORE.map((x) => item(x, a, b)).join(''));
  html($('#bonus'), BONUS.map((x) => item(x, a, b)).join(''));
  $('#queued').textContent = Q.length ? 'Sačuvano u telefonu. Šalje se čim bude interneta.' : ''; $('#queued').hidden = !Q.length;
  html($('#chest'), '<img src="/art/kovceg.png" alt="" width="198" height="126"><div><h2>Nagrada dana</h2><p>' + (left ? 'Još ' + left + ' do 5/5 i kovčega: +' + R.CHEST + ' XP' : 'Kovčeg je tvoj! +' + R.CHEST + ' XP') + '</p>' + bar(t.ups / 5) + '</div>');
  html($('#sum'), [['Upisano danas', t.base], ['Kovčeg', t.chest], [a.streak ? 'Niz: ' + a.streak + '. dan' : 'Niz', t.streak], ['Danas ukupno', t.total]].map((x) => '<div><span>' + x[0] + '</span><span>' + (x[1] ? '+' : '') + x[1] + '</span></div>').join(''));

  const last = V.weeks.filter((w) => w.done).pop(), ch = $('#champ'), show = last && last.champ && load('sampion', '') < last.mon;
  ch.hidden = !show;
  if (show) html(ch, '<h2>Šampion nedelje: ' + esc(S.players[last.champ - 1].name) + '</h2><p>Konačno ' + last.pts[last.champ - 1] + ' : ' + last.pts[2 - last.champ] + '. Pobedniku +' + R.CHAMP + ' XP, a novi duel je već počeo.</p><button class="btn" data-champ="' + last.mon + '">Idemo dalje</button>');
  if (tab === 'duel') duel(a, b);
  if (tab === 'ach') html($('#t-ach'), '<section class="pan"><h2>Dostignuća</h2><p>Otključano: ti ' + a.ach.filter((x) => x.ok).length + ', ' + esc(b.name) + ' ' + b.ach.filter((x) => x.ok).length + ', od ' + ACH.length + '.</p><div class="list">' + ACH.map((x, i) => {
    const m = a.ach[i]; return '<div class="a' + (m.ok ? ' ok' : '') + '"><img src="/art/orden.png" alt=""><b>' + x.name + '</b><em>+' + x.xp + ' XP</em><small>' + x.text + (m.ok ? '. Otključano' : ': ' + m.have + '/' + x.need) + (b.ach[i].ok ? '. ' + esc(b.name) + ' ima' : '') + '</small>' + (m.ok ? '' : bar(m.have / x.need)) + '</div>'; }).join('') + '</div></section>');
  if (tab === 'set') settings(a);
  tip();

  const got = a.ach.filter((x) => x.ok).map((x) => x.id), old = load('dost', null), n = old && got.find((x) => !old.includes(x));
  if (n) { const x = ACH.find((y) => y.id === n); say('Dostignuće: ' + x.name + ', +' + x.xp + ' XP'); }
  if (!old || got.join() !== old.join()) save('dost', got);
}
function duel(a, b) {
  const i = S.me - 1, j = 1 - i, w = V.week, left = w ? num(w.mon) + 6 - num(S.day) : 0;
  const th = '<tr><th></th><th class="me">' + esc(a.name) + '</th><th class="foe">' + esc(b.name) + '</th></tr>', win = (id) => (id === a.id ? 'w me' : 'w foe');
  let h = '<section class="pan"><h2>Duel nedelje</h2>';
  if (!w) h += '<p>Počinje čim obojica nešto upišete.</p>';
  else {
    h += '<div class="vs"><b class="me">' + w.pts[i] + '</b><span>' + (left ? 'Još ' + left + (left === 1 ? ' dan' : ' dana') : 'Poslednji dan') + '<br>Šampion dobija +' + R.CHAMP + ' XP</span><b class="foe">' + w.pts[j] + '</b></div><table>' + th +
      w.days.map((d, n) => '<tr class="' + (d.day === S.day ? 'now' : '') + '"><td>' + WD[n] + (d.day === S.day ? ', danas' : '') + '</td><td class="' + (d.win === a.id ? win(a.id) : '') + '">' + (d.live ? d.own[i] : '') + '</td><td class="' + (d.win === b.id ? win(b.id) : '') + '">' + (d.live ? d.own[j] : '') + '</td></tr>').join('') + '</table><small>Ko ima više XP u danu, dobija bod. Današnji dan se broji u ponoć.</small>';
  }
  h += '</section><section class="pan"><h2>Cilj nedelje</h2><p>' + (a.weekTrain >= R.TRAIN_GOAL ? 'Ispunjeno! +' + R.TRAIN_XP + ' XP' : R.TRAIN_GOAL + ' treninga za +' + R.TRAIN_XP + ' XP') + '. Ti ' + a.weekTrain + ', ' + esc(b.name) + ' ' + b.weekTrain + '.</p>' + bar(a.weekTrain / R.TRAIN_GOAL) + '</section>';
  const row = (n, k) => '<tr><td>' + n + '</td><td class="' + (a[k] > b[k] ? win(a.id) : '') + '">' + fmt(a[k]) + '</td><td class="' + (b[k] > a[k] ? win(b.id) : '') + '">' + fmt(b[k]) + '</td></tr>';
  h += '<section class="pan"><h2>Rang</h2><table>' + th + '<tr><td>Titula</td><td>' + rank(a.level) + '</td><td>' + rank(b.level) + '</td></tr>' + row('Nivo', 'level') + row('Ukupno XP', 'xp') + row('Osvojene nedelje', 'titles') + row('Dobijeni dani', 'dayWins') + row('Dana u nizu', 'streak') + row('Najduži niz', 'best') + row('Treninzi', 'train') + '</table></section>';
  const past = V.weeks.filter((x) => x.done).slice(-8).reverse();
  if (past.length) h += '<section class="pan"><h2>Prošle nedelje</h2><table>' + th + past.map((x) => '<tr><td>' + nice(x.mon) + '</td><td class="' + (x.champ === a.id ? win(a.id) : '') + '">' + x.pts[i] + '</td><td class="' + (x.champ === b.id ? win(b.id) : '') + '">' + x.pts[j] + '</td></tr>').join('') + '</table></section>';
  html($('#t-duel'), h);
}
function settings(a) {
  html($('#t-set'), '<section class="pan"><form id="rename"><label for="name">Ime u igri</label><input id="name" maxlength="14" autocomplete="off" required value="' + esc(a.name) + '"><button class="btn">Sačuvaj ime</button></form></section>' +
    '<section class="pan"><h2>Kako se boduje</h2><ul>' + ['Mišići rastu 5 puta dnevno: san, doručak, ručak, večera i trening. Sutra se kreće ispočetka.', 'San od 7 ili 8 sati diže mišiće. Ko spava duže, dan kreće jači.', 'Dan odmora važi umesto treninga, do ' + R.REST_MAX + ' puta nedeljno.', 'Voda, koraci i ostalo su bonus XP, bez mišića.', 'Svih 5 stepeni otvara kovčeg: +' + R.CHEST + ' XP.', 'Dan sa bar ' + R.STREAK_MIN + ' XP ide u niz. Svaki sledeći dan niza nosi +5 XP više, do +' + R.STREAK_CAP + ' dnevno.', R.TRAIN_GOAL + ' treninga u nedelji: +' + R.TRAIN_XP + ' XP.', 'Ko ima više XP u danu, dobija bod. Ko skupi više bodova do nedelje uveče je šampion: +' + R.CHAMP + ' XP.', 'Ukupan XP diže nivo i telo ostaje malo jače i narednih dana.'].map((x) => '<li>' + x + '</li>').join('') + '</ul></section>' +
    '<section class="pan"><button class="btn" id="out">Odjavi se sa ovog telefona</button></section>');
}
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent), APP = navigator.standalone || matchMedia('(display-mode:standalone)').matches;
function tip() {
  const can = 'PushManager' in window && 'Notification' in window, on = can && Notification.permission === 'granted' && S.push && load('push', 0);
  let txt = '', btn = false;
  if (IOS && !APP) txt = 'Za pravu aplikaciju: Share, pa Add to Home Screen. Notifikacije rade tek kad je otvoriš sa početnog ekrana.';
  else if (can && Notification.permission === 'denied') txt = 'Notifikacije su isključene u podešavanjima telefona.';
  else if (can && !on) { txt = 'Uključi notifikacije, da znaš kad ' + V.foe.name + ' stigne do 5/5.'; btn = true; }
  $('#tip').hidden = !txt; $('#tip p').textContent = txt; $('#pushon').hidden = !btn;
}

/* ---------- klikovi ---------- */
$('nav').onclick = (e) => { const b = e.target.closest('button'); if (b) { tab = b.dataset.tab; render(); scrollTo(0, 0); } };
$('#today').onclick = (e) => {
  const el = e.target.closest('[data-bit]'); if (!el || el.disabled) return;
  if (S.day !== today()) return sync();
  const it = [...CORE, ...BONUS].find((x) => x.id === el.dataset.item), bit = 1 << +el.dataset.bit, on = picked(it, V.me.done)?.bit !== +el.dataset.bit;
  const was = V.me.today, now = performance.now(), q = { day: S.day, on: on ? bit : 0, off: on ? mask(it) & ~bit : mask(it) };
  Q.push(q); save('red', Q); put(q); render();
  const is = V.me.today;
  if (is.own > was.own) {
    floats.push({ x: 86, y: -26, s: 46, t: now, txt: '+' + (is.own - was.own) + ' XP' });
    if (is.ups > was.ups) { floats.push({ x: 86, y: 14, s: 42, t: now, txt: 'LEVEL UP', col: '#fff6e6' }); heroes[0].pop = now + 1600; }
    if (is.chest && !was.chest) say('5/5! Kovčeg otvoren, +' + R.CHEST + ' XP');
    else if (is.ups > was.ups && $('#arena').getBoundingClientRect().bottom < 60) say('Level up mišića: ' + is.ups + '/5');
  }
  flush();
};
$('#champ').onclick = (e) => { const b = e.target.closest('button'); if (b) { save('sampion', b.dataset.champ); render(); } };
$('#t-set').onclick = (e) => { if (e.target.id === 'out') { Object.keys(localStorage).filter((k) => k.startsWith('duel-')).forEach((k) => localStorage.removeItem(k)); location.replace('/'); } };
$('#t-set').onsubmit = (e) => { e.preventDefault(); api('name', { name: $('#name').value }).then((s) => { take(s); say('Sačuvano.'); }, (x) => say(x.message)); };
$('#pushon').onclick = async () => {
  const b = $('#pushon'); b.disabled = true;
  try {
    if (await Notification.requestPermission() !== 'granted') throw new Error('Notifikacije nisu dozvoljene.');
    const reg = await navigator.serviceWorker.ready, raw = atob(S.vapid.replace(/-/g, '+').replace(/_/g, '/'));
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(raw, (x) => x.charCodeAt(0)) });
    const s = await api('push', sub.toJSON()); save('push', 1); take(s); say('Uključeno. Probna notifikacija stiže za koji trenutak.');
  } catch (e) { say(e.message); tip(); }
  b.disabled = false;
};

/* ---------- arena ---------- */
let last = 0, bg = null, key = '';
const fg = document.createElement('canvas');
function face(cv, id) {
  if (cv.dataset.id === String(id)) return;
  cv.dataset.id = id; cv.width = cv.height = 76;
  const c = cv.getContext('2d'), h = new Hero(id, id === S.me ? 1 : -1); h.to = 0.5; h.still = true;
  h.draw(c, 38, 72, 0.74, 0, 16); pixelate(c, 76, 76);
}
function frame(now) {
  requestAnimationFrame(frame);
  if (now - last < 40 || !heroes || document.hidden || tab !== 'home' || $('#app').hidden) return; // oko 24 slike u sekundi, kao nekad
  const el = $('#cv'), r = el.getBoundingClientRect(), dt = Math.min(90, now - last);
  if (r.bottom < 0) return;
  last = now;
  const d = devicePixelRatio || 1, k = Math.max(1, Math.round((r.width * d) / 292)), W = Math.round((r.width * d) / k), H = Math.round((r.height * d) / k), s = W / 360;
  if (key !== W + 'x' + H) { key = W + 'x' + H; el.width = fg.width = W; el.height = fg.height = H; bg = backdrop(W, H, H + 9); }
  const f = fg.getContext('2d', { willReadFrequently: true });
  f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, W, H); f.setTransform(s, 0, 0, s, 0, 0);
  heroes[1].draw(f, 274, 122, 1.06, now, dt); heroes[0].draw(f, 86, 122, 1.06, now, dt);
  floats = floats.filter((o) => now < o.t + 1300);
  floats.forEach((o) => {
    const p = (now - o.t) / 1300, y = 190 - o.y - (CALM ? 0 : 30 * (1 - (1 - p) ** 3));
    f.textAlign = 'center'; f.font = o.s + 'px Pix, monospace'; f.lineJoin = 'miter'; f.lineWidth = 8; f.strokeStyle = '#160e1c'; f.strokeText(o.txt, o.x, y); f.fillStyle = o.col || '#ffc73c'; f.fillText(o.txt, o.x, y);
  });
  pixelate(f, W, H);
  const c = el.getContext('2d'); c.drawImage(bg, 0, 0); c.drawImage(fg, 0, 0);
}

/* ---------- ulaz ---------- */
function gate(why) { S = null; $('#app').hidden = true; $('#gate').hidden = false; $('#code').value = code; if (why) say(why); }
async function enter(c) {
  c = c.toUpperCase().replace(/[^A-Z0-9]/g, ''); code = c.slice(0, 4) + '-' + c.slice(4);
  const s = await api('state');
  if (load('kod', '') !== code) { Q = []; save('red', Q); heroes = null; }
  save('kod', code); take(s);
}
$('#login').onsubmit = (e) => { e.preventDefault(); enter($('#code').value).catch((x) => say(x.message)); };

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
document.fonts.load('30px Pix').catch(() => {});
requestAnimationFrame(frame);
const link = new URLSearchParams(location.search).get('k'), had = load('kod', '');
Q = load('red', []);
if (link && link.toUpperCase().replace('-', '') !== had.replace('-', '')) enter(link).catch((x) => { code = link; gate(x.message); });
else if (had) {
  code = had; const s = load('stanje', null);
  if (s?.rows && s.players[0].name) { S = s; Q.forEach(put); render(); }
  sync();
} else gate();
const tick = () => { if (!document.hidden && code) sync(); };
setInterval(tick, 20000); document.addEventListener('visibilitychange', tick); addEventListener('online', tick);
