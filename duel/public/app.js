import { CORE, BONUS, R, ACH, today, num, mask, picked, score, levelAt, str, lastClosed } from './game.js';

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
let code = '', S = null, V = null, Q = [], busy = false, tab = 'home';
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
// Slike likova: /art/lik-<igrač>-<broj>.webp, od najmanjih do najvećih mišića. SLIKE = koliko ih ima po igraču.
const SLIKE = 1;
const pic = (id, ups) => '/art/lik-' + id + '-' + Math.round((ups / CORE.length) * (SLIKE - 1)) + '.webp';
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
  const closed = lastClosed(), shut = num(S.day) <= closed;
  V = score(S.rows, S.day, closed);
  const [a, b] = [S.me - 1, 2 - S.me].map((i) => ({ ...V.players[i], ...S.players[i], done: S.rows.find((r) => r[0] === S.players[i].id && r[1] === S.day)?.[2] || 0 }));
  V.me = a; V.foe = b;
  if (!$('#gate').hidden) { $('#gate').hidden = true; $('#msg').hidden = true; }
  $('#app').hidden = false; document.body.classList.toggle('flip', S.me === 2);
  document.querySelectorAll('.tab').forEach((x) => { x.hidden = x.id !== 't-' + tab; });
  document.querySelectorAll('nav button').forEach((x) => (x.dataset.tab === tab ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')));
  [[a, 'me'], [b, 'foe']].forEach(([p, c]) => {
    const el = $('.chip.' + c), n = $('b', el), t = p.today;
    n.textContent = p.name; n.classList.toggle('long', p.name.length > 9); 
    const im = $('.man.' + c + ' img'), src = pic(p.id, t.ups), turn = (p.id === 1) !== (c === 'me'), f = $('.face', el); // prvi je nacrtan da gleda desno, drugi levo
    if (im.getAttribute('src') !== src) im.src = src;
    im.alt = p.name + ', mišići ' + t.ups + ' od 5'; im.style.transform = (turn ? 'scaleX(-1) ' : '') + 'scale(' + (SLIKE > 1 ? 1 : 1 + t.ups * 0.02) + ')';
    f.style.backgroundImage = 'url(' + pic(p.id, 0) + ')'; f.classList.toggle('flipx', turn);
    $('span', el).textContent = 'LV. ' + p.level;
    $('.bar i', el).style.transform = 'scaleX(' + (p.xp - levelAt(p.level)) / (levelAt(p.level + 1) - levelAt(p.level)) + ')';
    html($('.plate.' + c), '<div class="pips" role="img" aria-label="Mišići danas: ' + t.ups + ' od 5">' + CORE.map((_, i) => '<i class="' + (i < t.ups ? 'on' : '') + '"></i>').join('') + '</div>' + t.own + ' XP');
  });

  fight(a, b, closed);
  $('#today').classList.toggle('shut', shut);
  const t = a.today, diff = t.own - b.today.own, left = CORE.length - t.ups;
  html($('#lead'), '<h2>Mišići danas ' + t.ups + '/5</h2><p>' + (shut ? 'Dan je zaključen. Novi kreće u ponoć.' : !picked(CORE[0], a.done) ? 'Prvo upiši san: on određuje ko dan kreće jači.' : diff > 0 ? 'Vodiš danas za ' + diff + ' XP.' : diff < 0 ? esc(b.name) + ' danas vodi za ' + -diff + ' XP.' : 'Danas je nerešeno.') + '</p>');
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
// Fajt za poslednji zaključen dan. Rezultat se vidi tek kad se klikne.
function fight(a, b, closed) {
  const day = str(closed), d = V.weeks.flatMap((w) => w.days).find((x) => x.day === day && x.live), now = day === S.day, seen = load('fajt', '') >= day;
  const i = S.me - 1, w = V.week, el = $('#fight'), who = d && d.win ? (d.win === a.id ? a : b) : null, res = d && [+(who === a), +(who === b)];
  $('#tally').textContent = w ? w.pts[i] + ' : ' + w.pts[1 - i] : '';
  if (d && !seen) $('#tally').textContent = '';
  $('.man.me').classList.toggle('lost', !!(now && seen && who === b)); $('.man.foe').classList.toggle('lost', !!(now && seen && who === a));
  if (d && !seen) html(el, '<button class="go" data-k="go" data-fight="' + day + '">FIGHT<small>' + (now ? 'Otključano! Ko je danas jači?' : 'Sinoćni fajt te čeka') + '</small></button>');
  else if (d && now) html(el, '<div class="res"><h2>' + (who ? 'Pobednik: ' + esc(who.name) : 'Nerešeno') + '</h2><b>' + res.join(' : ') + '</b><small>' + d.own[i] + ' XP protiv ' + d.own[1 - i] + ' XP</small></div>');
  else html(el, '<button class="go" disabled>FIGHT<small>' + (now ? 'Kreće kad obojica nešto upišete' : 'Otključava se u 23:00') + '</small></button>' + (d ? '<small>Sinoć: ' + (who ? esc(who.name) + ' 1 : 0' : 'nerešeno') + '</small>' : ''));
}
function duel(a, b) {
  const i = S.me - 1, j = 1 - i, w = V.week, left = w ? num(w.mon) + 6 - num(S.day) : 0;
  const th = '<tr><th></th><th class="me">' + esc(a.name) + '</th><th class="foe">' + esc(b.name) + '</th></tr>', win = (id) => (id === a.id ? 'w me' : 'w foe');
  let h = '<section class="pan"><h2>Duel nedelje</h2>';
  if (!w) h += '<p>Počinje čim obojica nešto upišete.</p>';
  else {
    h += '<div class="vs"><b class="me">' + w.pts[i] + '</b><span>' + (left ? 'Još ' + left + (left === 1 ? ' dan' : ' dana') : 'Poslednji dan') + '<br>Šampion dobija +' + R.CHAMP + ' XP</span><b class="foe">' + w.pts[j] + '</b></div><table>' + th +
      w.days.map((d, n) => '<tr class="' + (d.day === S.day ? 'now' : '') + '"><td>' + WD[n] + (d.day === S.day ? ', danas' : '') + '</td><td class="' + (d.win === a.id ? win(a.id) : '') + '">' + (d.live ? d.own[i] : '') + '</td><td class="' + (d.win === b.id ? win(b.id) : '') + '">' + (d.live ? d.own[j] : '') + '</td></tr>').join('') + '</table><small>Ko ima više XP u danu, dobija bod. Današnji dan se broji u 23h.</small>';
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
    '<section class="pan"><h2>Kako se boduje</h2><ul>' + ['Mišići rastu 5 puta dnevno: san, doručak, ručak, večera i trening. Sutra se kreće ispočetka.', 'San od 7 ili 8 sati diže mišiće odmah ujutru.', 'U 23h se dan zaključuje i otključava se FIGHT. Ko ima više XP tog dana, pobeđuje 1 : 0.', 'Dan odmora važi umesto treninga, do ' + R.REST_MAX + ' puta nedeljno.', 'Voda, koraci i ostalo su bonus XP, bez mišića.', 'Svih 5 stepeni otvara kovčeg: +' + R.CHEST + ' XP.', 'Dan sa bar ' + R.STREAK_MIN + ' XP ide u niz. Svaki sledeći dan niza nosi +5 XP više, do +' + R.STREAK_CAP + ' dnevno.', R.TRAIN_GOAL + ' treninga u nedelji: +' + R.TRAIN_XP + ' XP.', 'Ko skupi više pobeda do nedelje uveče je šampion: +' + R.CHAMP + ' XP.', 'Ukupan XP diže nivo i titulu.'].map((x) => '<li>' + x + '</li>').join('') + '</ul></section>' +
    '<section class="pan"><button class="btn" id="out">Odjavi se sa ovog telefona</button></section>');
}
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent), APP = navigator.standalone || matchMedia('(display-mode:standalone)').matches;
function tip() {
  const can = 'PushManager' in window && 'Notification' in window, on = can && Notification.permission === 'granted' && S.push && load('push', 0);
  let txt = '', btn = false;
  if (IOS && !APP) txt = 'Za pravu aplikaciju: Share, pa Add to Home Screen. Notifikacije rade tek kad je otvoriš sa početnog ekrana.';
  else if (can && Notification.permission === 'denied') txt = 'Notifikacije su isključene u podešavanjima telefona.';
  else if (can && !on) { txt = 'Uključi notifikacije, da znaš kad ' + V.foe.name + ' stigne do 5/5 i kad se otključa fajt.'; btn = true; }
  $('#tip').hidden = !txt; $('#tip p').textContent = txt; $('#pushon').hidden = !btn;
}

/* ---------- klikovi ---------- */
$('nav').onclick = (e) => { const b = e.target.closest('button'); if (b) { tab = b.dataset.tab; render(); scrollTo(0, 0); } };
$('#today').onclick = (e) => {
  const el = e.target.closest('[data-bit]'); if (!el || el.disabled) return;
  if (S.day !== today()) return sync();
  if (num(S.day) <= lastClosed()) return say('Dan je zaključen u 23h. Novi kreće u ponoć.');
  const it = [...CORE, ...BONUS].find((x) => x.id === el.dataset.item), bit = 1 << +el.dataset.bit, on = picked(it, V.me.done)?.bit !== +el.dataset.bit;
  const was = V.me.today, q = { day: S.day, on: on ? bit : 0, off: on ? mask(it) & ~bit : mask(it) };
  Q.push(q); save('red', Q); put(q); render();
  const is = V.me.today;
  if (is.chest && !was.chest) say('5/5! Kovčeg otvoren, +' + (is.own - was.own) + ' XP');
  else if (is.ups > was.ups) say('Level up mišića: ' + is.ups + '/5, +' + (is.own - was.own) + ' XP');
  flush();
};
$('#fight').onclick = (e) => { const b = e.target.closest('[data-fight]'); if (b) { save('fajt', b.dataset.fight); render(); } };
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

/* ---------- ulaz ---------- */
function gate(why) { S = null; $('#app').hidden = true; $('#gate').hidden = false; $('#code').value = code; if (why) say(why); }
async function enter(c) {
  c = c.toUpperCase().replace(/[^A-Z0-9]/g, ''); code = c.slice(0, 4) + '-' + c.slice(4);
  const s = await api('state');
  if (load('kod', '') !== code) { Q = []; save('red', Q); }
  save('kod', code); take(s);
}
$('#login').onsubmit = (e) => { e.preventDefault(); enter($('#code').value).catch((x) => say(x.message)); };

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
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
