// verzija-15
import { CORE, BONUS, SUPP, R, ACH, today, num, mask, picked, score, levelAt, str, lastClosed, DUEL, RANKS, rankOf } from './game.js';
import { makeGym } from './gym.js';
import { makeMere } from './mere.js';

// Program treninga je za sada sklonjen sa ekrana. Sve radi i upisi su sačuvani: true ga vraća na početnu.
const PROGRAM = false;

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (x) => '&#' + x.charCodeAt(0) + ';');
const OK = '<svg viewBox="0 0 8 8" fill="currentColor" aria-hidden="true"><path d="M0 4h1v1h1v1h1V5h1V4h1V3h1V2h1V1h1v2H7v1H6v1H5v1H4v1H3v1H2V7H1V6H0z"/></svg>';
// Male ikonice crtane tačku po tačku.
const GRID = {
  slatkisi: ['..rrrrrr....', '.r.ppPp.rr..', 'r.pPwwPp.rr.', 'rpPwppwPrr.r', 'rpPwpPprr.pr', 'rpPPwprrPppr', 'rppPprrpPpPr', 'r.pprrPwPp.r', 'r.prrwwPp.r.', '.rrrppp.br..', '..rrrrrrb...', '.........bb.'],
  kardio: ['............', '..rrr..rrr..', '.rwprrrrrrr.', '.rprrrrrrrr.', '.rrrrwrrrrr.', '.rrrrwrrrrr.', 'wwwrwrwrwwww', '..rrwrwwrr..', '...rrrwrr...', '....rrrr....', '.....rr.....', '............'],
};
// Kapsula za suplemente, svaki u svojoj boji.
const KAP = ['............', '.......ooo..', '......ooooo.', '.....owooooo', '....owoooooo', '...wwwoooooo', '..wwwwwoooo.', '.wwwwwwwoo..', '.wwwwwwww...', '.wwwwwww....', '..wwwww.....', '...www......'];
for (const [n, c] of [['omega', 'y'], ['cink', 'g'], ['magnezijum', 'v'], ['d3', 'n'], ['kreatin', 'l'], ['suplementi', 'r']]) GRID[n] = KAP.map((x) => x.replaceAll('o', c));
const INKS = { g: '#8fb4c9', v: '#a06be0', n: '#ff9a3c', l: '#4fa3ff', y: '#ffc73c', Y: '#ffe9a3', w: '#ffffff', b: '#8a5a3a', r: '#e5392c', p: '#ff9ac2', P: '#d9558e', s: '#f2bd94' };
const icon = (n) => (GRID[n] ? '<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">' + GRID[n].map((row, y) => [...row].map((ch, x) => (ch === '.' ? '' : '<path fill="' + INKS[ch] + '" d="M' + x + ' ' + y + 'h1v1h-1z"/>')).join('')).join('') + '</svg>' : '<img src="/art/' + n + '.png" alt="">');

/* ---------- podaci ---------- */
let code = '', S = null, V = null, Q = [], busy = false, tab = 'home', open = '', otv = '';
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('duel-' + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('duel-' + k, JSON.stringify(v)); } catch { /* privatni režim */ } };
let msgT, later = '', pause = 0;
function dlg(h, evil) { const d = $('#dlg'); d.innerHTML = h; d.className = evil ? 'evil' : ''; if (!d.open) d.showModal(); }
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
        if (e.status === 401 || e.status === 403) { gate(e.message, e.status); return; }
        if (!(e.status >= 400 && e.status < 500) || e.status === 429) return;
        Q.shift(); save('red', Q); say(e.message);
      }
    }
  } finally { busy = false; if (S) render(); }
}
async function sync() {
  if (!code) return;
  if (S) { gym.flush(); mere.flush(); }
  if (S && S.day !== today()) { S.day = today(); render(); }
  if (Q.length) return flush();
  try { const s = await api('state'); if (!Q.length) take(s); } catch (e) { if (e.status === 401 || e.status === 403 || !S) gate(e.message, e.status); }
}

/* ---------- prikaz ---------- */
// Slike likova: /art/lik-<igrač>-<broj>.webp, od najmanjih do najvećih mišića. SLIKE = koliko ih ima po igraču.
const SLIKE = 4;
const pic = (id, ups, dark) => '/art/lik-' + id + '-' + Math.round((ups / CORE.length) * (SLIKE - 1)) + (dark ? '-d' : '') + '.webp';
const rank = (l) => RANKS[rankOf(l)][1];
const MES = ['januar', 'februar', 'mart', 'april', 'maj', 'jun', 'jul', 'avgust', 'septembar', 'oktobar', 'novembar', 'decembar'];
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
  // Dok duel nije otvoren, ni nivo ni skor ne smeju da odaju ko je pobedio.
  const day = str(closed), wait = load('fajt', '') < day && V.weeks.some((w) => w.days.some((d) => d.live && d.day === day));
  if (wait) V = score(S.rows, S.day, closed - 1);
  V.wait = wait;
  const [a, b] = [S.me - 1, 2 - S.me].map((i) => ({ ...V.players[i], ...S.players[i], done: S.rows.find((r) => r[0] === S.players[i].id && r[1] === S.day)?.[2] || 0 }));
  V.me = a; V.foe = b;
  if (!$('#gate').hidden) { $('#gate').hidden = true; $('#msg').hidden = true; }
  $('#app').hidden = false; document.body.classList.toggle('flip', S.me === 2);
  document.querySelectorAll('.tab').forEach((x) => { x.hidden = x.id !== 't-' + tab; });
  document.querySelectorAll('nav button').forEach((x) => (x.dataset.tab === (tab === 'gym' ? 'all' : tab) ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')));
  $('#top').hidden = tab === 'home';
  S.players.forEach((q, i) => { // Željko je uvek levo, kao na slici
    const p = V.players[i], c = '.p' + p.id, el = $('.who' + c), n = $('b', el), im = $('#man' + p.id), src = pic(p.id, p.today.ups, q.dark);
    if (im.getAttribute('src') !== src) im.src = src;
    im.alt = q.name + ', mišići danas ' + p.today.ups + ' od 5';
    $('.side' + c).hidden = !q.dark;
    n.textContent = q.name; n.classList.toggle('long', q.name.length > 9); $('span', el).textContent = 'LV. ' + p.level;
    $('.lvl i', el).style.transform = 'scaleX(' + (p.xp - levelAt(p.level)) / (levelAt(p.level + 1) - levelAt(p.level)) + ')';
    $('.xp' + c).textContent = fmt(p.xp) + ' XP';
  });
  home(a, shut);
  $('.gymgo').hidden = !PROGRAM; $('#gymnext').textContent = gym.next();
  finale(closed);
  duelBox(closed);
  document.body.classList.toggle('shut', shut);
  const t = a.today, diff = t.own - b.today.own, left = CORE.length - t.ups;
  html($('#lead'), '<h2>Mišići danas ' + t.ups + '/5</h2><p>' + (shut ? 'Dan je zaključen. Novi kreće u ponoć.' : !picked(CORE[0], a.done) ? 'Prvo upiši san: on određuje ko dan kreće jači.' : diff > 0 ? 'Vodiš danas za ' + diff + ' XP.' : diff < 0 ? esc(b.name) + ' danas vodi za ' + -diff + ' XP.' : 'Danas je nerešeno.') + '</p>');
  html($('#core'), CORE.map((x) => item(x, a, b)).join(''));
  html($('#bonus'), BONUS.map((x) => item(x, a, b)).join(''));
  html($('#supp'), '<h2>Suplementi ' + t.supp + '/' + SUPP.length + '</h2><p>' + (t.supp === SUPP.length ? 'Svih ' + SUPP.length + ' popijeno. Bonus je tvoj: +' + R.SUPP + ' XP' : 'Obavezno svaki dan. Za svih ' + SUPP.length + ' još +' + R.SUPP + ' XP.') + '</p><div class="list">' + SUPP.map((x) => item(x, a, b)).join('') + '</div>');
  html($('#chest'), '<img src="/art/kovceg.png" alt="" width="198" height="126"><div><h2>Nagrada dana</h2><p>' + (left ? 'Još ' + left + ' do 5/5 i kovčega: +' + R.CHEST + ' XP' : 'Kovčeg je tvoj! +' + R.CHEST + ' XP') + '</p>' + bar(t.ups / 5) + '</div>');
  html($('#sum'), [['Upisano danas', t.base], ['Kovčeg', t.chest], [a.streak ? 'Niz: ' + a.streak + '. dan' : 'Niz', t.streak], ['Danas ukupno', t.total]].map((x) => '<div><span>' + x[0] + '</span><span>' + (x[1] ? '+' : '') + x[1] + '</span></div>').join(''));

  const last = V.weeks.filter((w) => w.done).pop(), ch = $('#champ'), show = last && last.champ && load('sampion', '') < last.mon;
  ch.hidden = !show;
  if (show) html(ch, '<h2>Šampion nedelje: ' + esc(S.players[last.champ - 1].name) + '</h2><p>Konačno ' + last.pts[last.champ - 1] + ' : ' + last.pts[2 - last.champ] + '. Pobedniku +' + R.CHAMP + ' XP, a novi duel je već počeo.</p><button class="btn" data-champ="' + last.mon + '">Idemo dalje</button>');
  if (tab === 'rank') ranking(a, b);
  if (tab === 'prof') profile(a);
  if (tab === 'ach') html($('#t-ach'), '<section class="pan"><h2>Dostignuća</h2><p>Otključano: ti ' + a.ach.filter((x) => x.ok).length + ', ' + esc(b.name) + ' ' + b.ach.filter((x) => x.ok).length + ', od ' + ACH.length + '.</p><div class="list">' + ACH.map((x, i) => {
    const m = a.ach[i]; return '<div class="a' + (m.ok ? ' ok' : '') + '"><img src="/art/orden.png" alt=""><b>' + x.name + '</b><em>+' + x.xp + ' XP</em><small>' + x.text + (m.ok ? '. Otključano' : ': ' + m.have + '/' + x.need) + (b.ach[i].ok ? '. ' + esc(b.name) + ' ima' : '') + '</small>' + (m.ok ? '' : bar(m.have / x.need)) + '</div>'; }).join('') + '</div></section>');
  if (tab === 'set') settings();
  tip();
  // Novi rang dobija prozor, običan nivo samo poruku.
  const top = load('nivo', null);
  if (top !== null && a.level > top) {
    if (rankOf(a.level) > rankOf(top)) setTimeout(dlg, pause, '<img src="/art/orden.png" alt=""><h2>' + rank(a.level) + '</h2><p>Novi rang! Stigao si do nivoa ' + a.level + '.' + (RANKS[rankOf(a.level) + 1] ? ' Sledeći je ' + RANKS[rankOf(a.level) + 1][1] + ' na nivou ' + RANKS[rankOf(a.level) + 1][0] + '.' : '') + '</p><button class="btn gold" data-x>Idemo dalje</button>');
    else later = 'LEVEL ' + a.level + '!';
  }
  // Ko tek počinje (ili kreće ispočetka) nema ranijih dana, pa se pamti i manji nivo.
  if (top === null || a.level > top || (a.level < top && !S.rows.some((r) => r[0] === a.id && r[2] && r[1] < S.day))) save('nivo', a.level);

  const got = a.ach.filter((x) => x.ok).map((x) => x.id), old = load('dost', null), n = old && got.find((x) => !old.includes(x));
  if (n) { const x = ACH.find((y) => y.id === n); say('Dostignuće: ' + x.name + ', +' + x.xp + ' XP'); }
  if (!old || got.join() !== old.join()) save('dost', got);
}
// Dnevni izazovi na početnoj. Trening se štiklira jednim dodirom, ostali otvaraju izbor.
const all = [...CORE, ...BONUS, ...SUPP], by = (id) => all.find((x) => x.id === id), MEALS = ['dorucak', 'rucak', 'vecera'];
const most = (l) => l.reduce((n, it) => n + Math.max(...it.opts.map((o) => o.xp)), 0);
const opt = (it, o, a, label) => '<button data-k="h' + o.bit + '" data-bit="' + o.bit + '" data-item="' + it.id + '" aria-pressed="' + (picked(it, a.done) === o) + '">' + (label || o.label) + '<small>+' + o.xp + ' XP</small></button>';
function home(a, shut) {
  const g = (id) => picked(by(id), a.done), meals = MEALS.filter(g).length, tr = g('trening'), sup = a.today.supp;
  const rows = [
    ['trening', 'Trening', tr && !tr.rest, tr && 'Odmor', 40],
    ['obrok', '3 proteinska obroka', meals === 3, meals && meals + '/3', 45, () => MEALS.map((m) => opt(by(m), by(m).opts[0], a, by(m).name)).join('')],
    ['voda', 'Voda (3L)', g('voda')?.label === '3L', g('voda') && parseInt(g('voda').label) + '/3', 15],
    ['san', 'San (7–8h)', !!g('san')?.up, g('san')?.label, 20],
    ['koraci', 'Koraci (10.000)', g('koraci')?.xp >= 15, g('koraci')?.label, 15],
    ['suplementi', '5 suplemenata', sup === SUPP.length, sup && sup + '/' + SUPP.length, most(SUPP) + R.SUPP, () => SUPP.map((m) => opt(m, m.opts[0], a, m.name)).join('')],
  ];
  html($('#rows'), rows.map(([id, name, ok, part, xp, pick]) => {
    const single = id === 'trening', on = open === id && !shut;
    return '<div class="h"><button class="hr" data-k="r' + id + '" ' + (single ? 'data-bit="' + CORE.at(-1).opts[0].bit + '" data-item="trening" aria-pressed="' + !!ok + '"' : 'data-open="' + id + '" aria-expanded="' + on + '"') + '>' + icon(id) + '<span>' + name + '</span>' +
      (ok ? '<img src="/art/ok.png" alt="urađeno">' : part ? '<span class="pill">' + esc(part) + '</span>' : '<em>+' + xp + ' XP</em>') + '</button>' +
      (on ? '<div class="seg" role="group" aria-label="' + name + '">' + (pick ? pick() : by(id).opts.map((o) => opt(by(id), o, a)).join('')) + '</div>' : '') + '</div>';
  }).join(''));
}
// Kraj duela preko celog ekrana. SCENE su pobednici za koje postoji slika lik-<igrač>-win.webp.
const SCENE = [1, 2];
function finale(closed) {
  const day = str(closed), now = day === S.day, d = !V.wait && V.weeks.flatMap((w) => w.days).find((x) => x.day === day && x.live), w = d && d.win;
  const on = SCENE.includes(w) && load('kraj', '') < day && (now || otv === day);
  $('#t-home').classList.toggle('kraj', on); $('#fin').hidden = !on;
  if (!on) return;
  const long = (n) => (n.length > 7 ? ' class="long"' : ''), N = S.players[w - 1].name;
  const card = (q, i) => '<p class="kar' + (i ? ' d' : '') + (w === q.id ? ' ok' : '') + '"><img src="/art/lik-' + q.id + '-p.webp" alt="" width="80" height="78"><span><b' + long(q.name) + '>' + esc(q.name) + '</b><small>' + d.own[i] + ' XP</small></span>' + (w === q.id ? '<img class="kr" src="/art/kruna.png" alt="">' : '') + '</p>';
  html($('#fin'), '<div class="scena"><img src="/art/lik-' + w + '-win.webp" alt="Duel završen" width="1024" height="912"><button data-tab="set" aria-label="Podešavanja"></button><button data-tab="set" aria-label="Obaveštenja"></button><div class="tabla w' + w + '">Pobednik:<b' + long(N) + '>' + esc(N) + '</b></div></div>' +
    '<div class="duo">' + card(S.players[0], 0) + '<b class="rez">' + (w === 1 ? '1 - 0' : '0 - 1') + '</b>' + card(S.players[1], 1) + '</div>' +
    '<section class="frame"><div class="nag"><img src="/art/lovor.png" alt=""><b>+' + R.WIN + ' XP</b><img src="/art/lovor.png" alt=""></div><small>Ukupno u duelima ' + V.players.map((p) => p.dayWins).join(' : ') + '</small><div class="dva"><button class="btn" data-tab="rank">Detalji duela</button><button class="btn gold" data-kraj="' + day + '">Novi dan' + (now ? ' (00:00)' : '') + '</button></div></section>');
}
// Duel za poslednji zaključen dan. Rezultat se vidi tek kad se klikne.
function duelBox(closed) {
  const day = str(closed), d = V.weeks.flatMap((w) => w.days).find((x) => x.day === day && x.live), now = day === S.day, wait = V.wait;
  const N = S.players.map((p) => esc(p.name)), res = d && (d.win ? N[d.win - 1] + ' ' + (d.win === 1 ? '1 : 0' : '0 : 1') : 'Nerešeno'), T = V.players.map((p) => p.today.own), W = V.players.map((p) => p.dayWins), total = 'Ukupno u duelima ' + W.join(' : ');
  const box = (h, b, s) => '<img src="/art/zastave.png" alt="" width="250" height="166"><span><h2>' + h + '</h2><b>' + b + '</b><small>' + s + '</small></span>';
  html($('#duel'), wait ? '<button class="duel" data-k="go" data-fight="' + day + '">' + box('Duel', '<i>Otključan!</i>', (now ? 'Klikni i vidi ko je danas pobedio.' : 'Sinoćni duel te čeka. Klikni i vidi ko je pobedio.')) + '</button>'
    : now && d && SCENE.includes(d.win) ? '<button class="duel re" data-k="go" data-fight="' + day + '">' + box('Pobednik', '<i>' + res + '</i>', total + '<br>Pogledaj ponovo') + '</button>'
    : '<div class="duel">' + (now && d ? box(d.win ? 'Pobednik' : 'Duel', '<i>' + res + '</i>', 'XP dana ' + d.own.join(' : ') + '. Pobedniku +' + R.WIN + ' XP.<br>' + total)
      : now ? box('Duel', 'Danas bez duela', 'Kreće kad obojica nešto upišete.')
        : box('Duel', 'Otključava se u <i>' + DUEL + '</i>', T[0] + T[1] || !d ? (T[0] + T[1] ? 'Danas: ' + N[0] + ' ' + T[0] + ', ' + N[1] + ' ' + T[1] + ' XP' : 'Poređenje XP dana i proglašenje pobednika.') : 'Sinoć: ' + res) + (W[0] + W[1] ? '<br>' + total : '')) + '</div>');
}
function ranking(a, b) {
  const i = S.me - 1, j = 1 - i, w = V.week, left = w ? num(w.mon) + 6 - num(S.day) : 0;
  const th = '<tr><th></th><th class="me">' + esc(a.name) + '</th><th class="foe">' + esc(b.name) + '</th></tr>', win = (id) => (id === a.id ? 'w me' : 'w foe');
  const mo = V.month, big = (x) => '<div class="vs"><b class="me">' + x[0] + '</b><span>' + x[2] + '</span><b class="foe">' + x[1] + '</b></div>';
  let h = '<section class="pan"><h2>Ukupan skor</h2>' + big([a.dayWins, b.dayWins, 'dobijenih duela']) + '<table>' + th + (mo ? '<tr><td>' + MES[+mo.key.slice(5) - 1][0].toUpperCase() + MES[+mo.key.slice(5) - 1].slice(1) + '</td><td>' + mo.pts[i] + '</td><td>' + mo.pts[j] + '</td></tr>' : '') + (w ? '<tr><td>Ova nedelja</td><td>' + w.pts[i] + '</td><td>' + w.pts[j] + '</td></tr>' : '') + '</table><small>Dobijen duel nosi +' + R.WIN + ' XP, nedelja +' + R.CHAMP + ' XP, a mesec +' + R.MONTH + ' XP.</small></section>' +
    '<section class="pan"><h2>Rangovi</h2><p>Ti: nivo ' + a.level + ', ' + rank(a.level) + '. ' + esc(b.name) + ': nivo ' + b.level + ', ' + rank(b.level) + '.</p><div class="list">' + RANKS.map((r, n) => {
      const here = [a, b].filter((p) => rankOf(p.level) === n).map((p) => '<span class="' + (p === a ? 'me' : 'foe') + '">' + esc(p.name) + '</span>').join(', ');
      return '<div class="rk' + (a.level >= r[0] ? ' ok' : '') + '"><em>LV ' + r[0] + '</em><b>' + r[1] + '</b><span>' + fmt(levelAt(r[0])) + ' XP</span>' + (here ? '<small>' + here + '</small>' : a.level < r[0] && r[2] ? '<small>' + (/^(preko|skoro)/.test(r[2]) ? '' : 'oko ') + r[2] + ' redovne igre</small>' : '') + '</div>';
    }).join('') + '</div></section><section class="pan"><h2>Duel nedelje</h2>';
  if (!w) h += '<p>Počinje čim obojica nešto upišete.</p>';
  else {
    h += '<div class="vs"><b class="me">' + w.pts[i] + '</b><span>' + (left ? 'Još ' + left + (left === 1 ? ' dan' : ' dana') : 'Poslednji dan') + '<br>Šampion dobija +' + R.CHAMP + ' XP</span><b class="foe">' + w.pts[j] + '</b></div><table>' + th +
      w.days.map((d, n) => '<tr class="' + (d.day === S.day ? 'now' : '') + '"><td>' + WD[n] + (d.day === S.day ? ', danas' : '') + '</td><td class="' + (d.win === a.id ? win(a.id) : '') + '">' + (d.live ? d.own[i] : '') + '</td><td class="' + (d.win === b.id ? win(b.id) : '') + '">' + (d.live ? d.own[j] : '') + '</td></tr>').join('') + '</table><small>Ko ima više XP u danu, dobija bod. Današnji dan se broji u ' + DUEL + '.</small>';
  }
  h += '</section><section class="pan"><h2>Cilj nedelje</h2><p>' + (a.weekTrain >= R.TRAIN_GOAL ? 'Ispunjeno! +' + R.TRAIN_XP + ' XP' : R.TRAIN_GOAL + ' treninga za +' + R.TRAIN_XP + ' XP') + '. Ti ' + a.weekTrain + ', ' + esc(b.name) + ' ' + b.weekTrain + '.</p>' + bar(a.weekTrain / R.TRAIN_GOAL) + '</section>';
  const row = (n, k) => '<tr><td>' + n + '</td><td class="' + (a[k] > b[k] ? win(a.id) : '') + '">' + fmt(a[k]) + '</td><td class="' + (b[k] > a[k] ? win(b.id) : '') + '">' + fmt(b[k]) + '</td></tr>';
  h += '<section class="pan"><h2>Poređenje</h2><table>' + th + '<tr><td>Titula</td><td>' + rank(a.level) + '</td><td>' + rank(b.level) + '</td></tr>' + row('Nivo', 'level') + row('Ukupno XP', 'xp') + row('Osvojeni meseci', 'moons') + row('Osvojene nedelje', 'titles') + row('Dobijeni dani', 'dayWins') + row('Dana u nizu', 'streak') + row('Najduži niz', 'best') + row('Treninzi', 'train') + '</table></section>';
  const past = V.weeks.filter((x) => x.done).slice(-8).reverse();
  if (past.length) h += '<section class="pan"><h2>Prošle nedelje</h2><table>' + th + past.map((x) => '<tr><td>' + nice(x.mon) + '</td><td class="' + (x.champ === a.id ? win(a.id) : '') + '">' + x.pts[i] + '</td><td class="' + (x.champ === b.id ? win(b.id) : '') + '">' + x.pts[j] + '</td></tr>').join('') + '</table></section>';
  html($('#t-rank'), h);
}
function profile(a) {
  const next = levelAt(a.level + 1) - a.xp;
  html($('#t-prof'), '<section class="pan"><h2>' + esc(a.name) + '</h2><p>' + rank(a.level) + ', nivo ' + a.level + '. Još ' + next + ' XP do sledećeg.</p>' + bar(1 - next / (levelAt(a.level + 1) - levelAt(a.level))) +
    '<div class="sum">' + [['Ukupno XP', a.xp], ['Dobijeni dueli', a.dayWins], ['Osvojeni meseci', a.moons], ['Osvojene nedelje', a.titles], ['Treninzi', a.train], ['Obroci', a.meals], ['Dana u nizu', a.streak]].map((x) => '<div><span>' + x[0] + '</span><span>' + fmt(x[1]) + '</span></div>').join('') + '</div></section>' +
    '<section class="pan"><form id="rename"><label for="name">Ime u igri</label><input id="name" maxlength="14" autocomplete="off" required value="' + esc(a.name) + '"><button class="btn">Sačuvaj ime</button></form></section>');
}
function settings() {
  const pts = (it) => { const x = it.opts.filter((o) => !o.rest).map((o) => o.xp), lo = Math.min(...x), hi = Math.max(...x); return (lo < hi ? lo + ' do ' : '') + hi; };
  const all = most(CORE) + R.CHEST + most(BONUS) + most(SUPP) + R.SUPP;
  const tab2 = (h, rows, foot) => '<section class="pan"><h2>' + h + '</h2><table class="pts">' + rows.map((r) => '<tr' + (r[2] ? ' class="uk"' : '') + '><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>').join('') + '</table><small>' + foot + '</small></section>';
  html($('#set'), tab2('Bodovi za dan', [...CORE.map((x) => [x.name, pts(x)]), ['Dan odmora umesto treninga', CORE.at(-1).opts.find((o) => o.rest).xp], ['Svih 5 mišića: kovčeg', '+' + R.CHEST], ...BONUS.map((x) => [x.name, pts(x)]), ['Suplementi, svaki od ' + SUPP.length, pts(SUPP[0])], ['Svih ' + SUPP.length + ' suplemenata', '+' + R.SUPP], ['Najviše u jednom danu', all, 1]], 'Prvih 5 stavki diže mišiće, ostalo je bonus. San diže mišiće samo ako je 7 ili 8 sati. Dan odmora važi do ' + R.REST_MAX + ' puta nedeljno.') +
    '<section class="pan"><h2>Koliko je dovoljno</h2><table class="pts"><tr><td>Dan ulazi u niz</td><td>' + R.STREAK_MIN + '</td></tr><tr><td>Dobar dan</td><td>130</td></tr><tr><td>Obično dosta za pobedu</td><td>160+</td></tr></table><small>Svaki sledeći dan u nizu nosi +' + R.STREAK_STEP + ' XP više, do +' + R.STREAK_CAP + ' dnevno. Niz ne ulazi u duel.</small></section>' +
    tab2('Nagrade', [['Dobijen duel', '+' + R.WIN], ['Šampion nedelje', '+' + R.CHAMP], ['Šampion meseca', '+' + R.MONTH], [R.TRAIN_GOAL + ' treninga u nedelji', '+' + R.TRAIN_XP]], 'Duel u ' + DUEL + ' dobija ko tog dana ima više XP. Ako je isto, nerešeno je. Nedelju i mesec dobija ko ima više dobijenih duela, a ako je isto, ko ima više XP. Sav XP diže nivo, a nivo i rang se nikad ne gube. Dark Side menja samo izgled.') +
    '<section class="pan"><button class="btn" id="out">Odjavi se sa ovog telefona</button></section>');
}
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent), APP = navigator.standalone || matchMedia('(display-mode:standalone)').matches;
function tip() {
  const can = 'PushManager' in window && 'Notification' in window, on = can && Notification.permission === 'granted' && S.push && load('push', 0);
  let txt = 'Ovaj telefon ne podržava obaveštenja.', btn = false;
  if (on) txt = 'Uključena su. Javljamo kad ' + V.foe.name + ' stigne do 5/5 i kad se otključa duel.';
  else if (IOS && !APP) txt = 'Prvo dodaj igru na početni ekran: Share, pa Add to Home Screen. Otvori je odatle i ovde uključi obaveštenja.';
  else if (can && Notification.permission === 'denied') txt = 'Isključena su u podešavanjima telefona.';
  else if (can) { txt = 'Javićemo ti kad ' + V.foe.name + ' stigne do 5/5 i kad se otključa duel.'; btn = true; }
  $('#tip').textContent = txt; $('#pushon').hidden = !btn; $('#bell i').hidden = !!on;
}

/* ---------- klikovi ---------- */
$('#app').onclick = (e) => { const b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; render(); if (tab === 'gym') gym.open(); if (tab === 'mere') mere.open(); scrollTo(0, 0); } };
$('#rows').onclick = $('#t-all').onclick = (e) => {
  const el = e.target.closest('[data-bit],[data-open]'); if (!el || el.disabled) return;
  if (S.day !== today()) return sync();
  if (num(S.day) <= lastClosed()) return say('Dan je zaključen u ' + DUEL + '. Novi kreće u ponoć.');
  if (el.dataset.open) { open = open === el.dataset.open ? '' : el.dataset.open; return render(); }
  const it = by(el.dataset.item), bit = 1 << +el.dataset.bit, on = picked(it, V.me.done)?.bit !== +el.dataset.bit;
  const was = V.me.today, q = { day: S.day, on: on ? bit : 0, off: on ? mask(it) & ~bit : mask(it) };
  if (on && it.opts.length > 1) open = '';
  Q.push(q); save('red', Q); put(q); render();
  const is = V.me.today;
  const gain = is.own - was.own, lv = later ? ' ' + later : '';
  later = '';
  if (gain > 0) say(is.chest && !was.chest ? '+' + gain + ' XP. Mišići 5/5, kovčeg je otvoren!' : '+' + gain + ' XP' + (is.ups > was.ups ? '. Mišići ' + is.ups + '/5' : is.supp > was.supp ? '. Suplementi ' + is.supp + '/' + SUPP.length : '') + (navigator.onLine ? '' : '. Šalje se čim bude interneta.') + (lv ? (is.chest && !was.chest ? '' : '.') + lv : ''));
  flush();
};
$('#duel').onclick = (e) => { const b = e.target.closest('[data-fight]'); if (b) { otv = b.dataset.fight; save('fajt', otv); save('kraj', ''); pause = 4000; render(); pause = 0; if (!$('#fin').hidden) scrollTo(0, 0); } };
$('#seal').onclick = () => {
  const me = S.players[S.me - 1], foe = esc(V.foe.name), im = '<img src="/art/pecat.png" alt="">';
  if (me.dark) dlg(im + '<h2>Dark Side</h2><p>Ovo ti je ' + (num(S.day) - num(me.dark) + 1) + '. dan na mračnoj strani.</p><button class="btn gold" data-dark="0">Vrati se na svetlu stranu</button><button class="btn" data-x>Ostajem ovde</button>', true);
  else dlg(im + '<h2>Krenula hemija?</h2><p>Pečat se budi. Prelaziš u demonsku formu, a ' + foe + ' odmah dobija obaveštenje.</p><p><small>XP i dueli ostaju isti. Mišići se i dalje zarađuju.</small></p><button class="btn evil" data-dark="1">Pređi na Dark Side</button><button class="btn" data-x>Ostajem na svetloj strani</button>', true);
};
$('#dlg').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.dark) { b.disabled = true; api('dark', { on: b.dataset.dark === '1' }).then((s) => { take(s); say(s.players[s.me - 1].dark ? 'Dobro došao na Dark Side.' : 'Nazad na svetloj strani.'); }, (x) => say(x.message)).finally(() => $('#dlg').close()); } else $('#dlg').close();
};
$('#fin').onclick = (e) => { const b = e.target.closest('[data-kraj]'); if (b) { save('kraj', b.dataset.kraj); render(); scrollTo(0, 0); } };
$('#champ').onclick = (e) => { const b = e.target.closest('button'); if (b) { save('sampion', b.dataset.champ); render(); } };
$('#t-set').onclick = (e) => { if (e.target.id === 'out') { Object.keys(localStorage).filter((k) => k.startsWith('duel-')).forEach((k) => localStorage.removeItem(k)); location.replace('/'); } };
$('#t-prof').onsubmit = (e) => { e.preventDefault(); api('name', { name: $('#name').value }).then((s) => { take(s); say('Sačuvano.'); }, (x) => say(x.message)); };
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

// Upisan trening u programu štiklira i dnevni izazov "Trening".
const gym = makeGym({ $, esc, html, load, save, say, dlg, api, names: () => [V.me.name, V.foe.name], trained(day) {
  const it = by('trening'), o = it.opts[0], was = picked(it, V.me.done);
  if (day !== today() || day !== S.day || was === o) return '';
  if (num(day) <= lastClosed()) return 'Dan je zaključen u ' + DUEL + ', pa XP za trening više ne ide.';
  const q = { day, on: 1 << o.bit, off: mask(it) & ~(1 << o.bit) };
  Q.push(q); save('red', Q); put(q); render(); later = ''; flush();
  return 'Dnevni izazov Trening je štikliran: +' + (o.xp - (was?.xp || 0)) + ' XP.';
} });

const mere = makeMere({ $, esc, html, load, save, say, api });

/* ---------- ulaz ---------- */
function gate(why, st) {
  const fora = st === 403; // šifra iz fore, traži se samo prvi put
  $('#fora').hidden = !fora; $('#login').hidden = fora; if (fora) why = '';
  S = null; $('#app').hidden = true; $('#gate').hidden = false; $('#code').value = code; if (why) say(why); }
async function enter(c) {
  c = c.toUpperCase().replace(/[^A-Z0-9]/g, ''); code = c.slice(0, 4) + '-' + c.slice(4);
  const s = await api('state');
  if (load('kod', '') !== code) { Q = []; save('red', Q); gym.reset(); mere.reset(); }
  save('kod', code); take(s);
}
$('#fora').onsubmit = (e) => { e.preventDefault(); api('sifra', { t: $('#sifra').value }).then((s) => { save('kod', code); take(s); say('Znali smo. Dobro došao u ring!'); }, (x) => say(x.message)); };
$('#login').onsubmit = (e) => { e.preventDefault(); enter($('#code').value).catch((x) => (x.status === 403 ? gate('', 403) : say(x.message))); };

let reg = null;
if ('serviceWorker' in navigator) {
  const old = navigator.serviceWorker.controller;
  navigator.serviceWorker.register('/sw.js').then((r) => { reg = r; }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (old) location.reload(); }); // stigla je nova verzija
}
const link = new URLSearchParams(location.search).get('k'), had = load('kod', '');
Q = load('red', []);
if (link && link.toUpperCase().replace('-', '') !== had.replace('-', '')) enter(link).catch((x) => { code = link; gate(x.message, x.status); });
else if (had) {
  code = had; const s = load('stanje', null);
  if (s?.rows && s.players[0].name) { S = s; Q.forEach(put); render(); }
  sync();
} else gate();
const tick = () => { if (!document.hidden && code) sync(); };
setInterval(tick, 20000); document.addEventListener('visibilitychange', () => { tick(); if (!document.hidden) reg?.update().catch(() => {}); }); addEventListener('online', tick);
