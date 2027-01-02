// verzija-15
// Ekran "Program treninga". Nacrt treninga se pamti na telefonu posle svakog unosa.
import { PLAN, MAX, key, progress, summary } from './trening.js';
import { today } from './game.js';

const OKV = '<svg viewBox="0 0 8 8" fill="currentColor" aria-hidden="true"><path d="M0 4h1v1h1v1h1V5h1V4h1V3h1V2h1V1h1v2H7v1H6v1H5v1H4v1H3v1H2V7H1V6H0z"/></svg>';
const dec = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
const val = (s) => (s === '' || s == null ? NaN : Number(String(s).replace(',', '.')));
const full = ([kg, r]) => val(kg) >= 0 && val(kg) <= MAX.kg && Number.isInteger(val(r)) && val(r) >= 1 && val(r) <= MAX.reps;
const show = ([kg, r]) => (kg ? dec(kg) + ' kg' : 'bez tega') + ' × ' + r;
const ser = (n) => n + (n % 10 === 1 && n % 100 !== 11 ? ' serija' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? ' serije' : ' serija');
const date = (d) => +d.slice(8) + '. ' + +d.slice(5, 7) + '.';

// o: { $, esc, html, load, save, say, dlg, api, names(), trained(day) }
export function makeGym(o) {
  const { $, esc, html, load, save, say, dlg, api } = o, el = $('#t-gym');
  let G = load('gym', null), D = load('gym-nacrt', null), wait = load('gym-red', {}), pick = null, edit = null, busy = false;
  const plan = () => G?.plan || PLAN;
  // Upisi koji još čekaju internet važe odmah.
  const logs = () => [...(G?.logs || []).filter((l) => !(l.day in wait)), ...Object.entries(wait).filter((w) => w[1].x.length).map(([day, l]) => ({ day, ...l }))].sort((a, b) => (a.day < b.day ? -1 : 1));
  const keep = () => save('gym-nacrt', D);
  // Na redu je dan posle poslednjeg urađenog.
  const next = () => (plan().findIndex((d) => d.n === logs().at(-1)?.n) + 1) % plan().length;

  async function load1() { try { G = await api('gym'); save('gym', G); draw(); } catch (e) { if (!G) say(e.message); } }
  async function flush() {
    if (busy) return; busy = true;
    try {
      for (const day of Object.keys(wait)) {
        const sent = wait[day];
        try { G = await api('gym', { day, ...sent }); save('gym', G); } catch (e) { if (!(e.status === 413 || e.status === 422)) return; say(e.message); }
        if (wait[day] === sent) { delete wait[day]; save('gym-red', wait); }
        if (!$('#t-gym').hidden) draw();
      }
    } finally { busy = false; }
  }
  const start = (day, n, list, x) => { D = { day, n, list, x: list.map((e, i) => x?.[i] || Array.from({ length: e[1] }, () => ['', ''])) }; keep(); };

  function scale(L) {
    const mine = summary(L, today()), foe = G?.foe || { snaga: 100, total: 0, month: 0 }, N = o.names(), max = Math.max(110, mine.snaga, foe.snaga);
    const line = (c, n, s) => '<div class="sn ' + c + '"><b>' + esc(n) + '</b><em>' + dec(s.snaga) + '</em><div class="bar"><i style="transform:scaleX(' + Math.max(0.04, (s.snaga - 95) / (max - 95)) + ')"></i></div><small>Treninga ovog meseca: ' + s.month + '</small></div>', d = Math.round((mine.snaga - foe.snaga) * 10) / 10;
    return '<section class="pan"><h2>Snaga</h2>' + line('me', N[0], mine) + line('foe', N[1], foe) + '<p>' + (d ? (d > 0 ? 'Vodiš za ' : esc(N[1]) + ' vodi za ') + dec(Math.abs(d)) + '.' : 'Izjednačeni ste.') + '</p><small>Obojica krećete od 100. Snaga 110 znači da u proseku dižeš 10% više nego na prvom treningu. ' + esc(N[1]) + ' vidi samo ovaj broj i broj treninga, tvoje kilaže ne.</small></section>';
  }
  function form(L) {
    const P = progress(L.filter((l) => l.day !== D.day)).ex;
    return '<section class="pan"><h2>' + esc(D.n) + '</h2><p>' + (D.day === today() ? 'Danas' : 'Trening od ' + date(D.day)) + '. Upiši kilažu i ponavljanja, ili dodirni kvadratić za isto kao prošli put.</p><div class="list">' + D.list.map(([name, , reps], i) => {
      const last = P.find((p) => p.key === key(name))?.log.at(-1)?.sets;
      return '<div class="vz"><b>' + esc(name) + '</b><small>' + (last ? 'Prošli put: ' + last.map(show).join(', ') : 'Cilj: ' + D.list[i][1] + ' × ' + reps + '. Bez tega upiši 0 kg.') + '</small>' + D.x[i].map((s, j) => {
        const was = last?.[j] || last?.at(-1);
        return '<div class="ser"><span>' + (j + 1) + '.</span><input data-k="kg' + i + '-' + j + '" data-i="' + i + '" data-j="' + j + '" data-f="0" inputmode="decimal" maxlength="6" autocomplete="off" aria-label="' + esc(name) + ', serija ' + (j + 1) + ', kilaža" placeholder="' + (was ? dec(was[0]) : 'kg') + '" value="' + esc(s[0]) + '"><input data-k="r' + i + '-' + j + '" data-i="' + i + '" data-j="' + j + '" data-f="1" inputmode="numeric" maxlength="3" autocomplete="off" aria-label="' + esc(name) + ', serija ' + (j + 1) + ', ponavljanja" placeholder="' + (was ? was[1] : reps) + '" value="' + esc(s[1]) + '"><button class="ck' + (full(s) ? ' on' : '') + '" data-set="' + i + '-' + j + '" aria-label="Serija ' + (j + 1) + ' urađena" aria-pressed="' + full(s) + '">' + OKV + '</button></div>';
      }).join('') + (D.x[i].length < MAX.sets ? '<button class="jos" data-more="' + i + '">+ serija</button>' : '') + '</div>';
    }).join('') + '</div><button class="btn gold" data-go="save">Završi trening</button><button class="btn" data-go="drop">' + (L.some((l) => l.day === D.day) ? 'Odustani od izmene' : 'Odbaci trening') + '</button></section>';
  }
  function choose(L) {
    const has = L.find((l) => l.day === today()), i = pick ?? next(), d = plan()[i] || plan()[0];
    if (has) return '<section class="pan"><h2>Današnji trening</h2><p>Upisano: ' + esc(has.n) + '. Svaka čast!</p><button class="btn" data-log="' + has.day + '">Izmeni</button></section>';
    return '<section class="pan"><h2>Današnji trening</h2><div class="dani" role="group" aria-label="Dan programa">' + plan().map((p, n) => '<button data-day="' + n + '" aria-pressed="' + (n === i) + '">' + esc(p.n) + '</button>').join('') + '</div><div class="sum">' + d.x.map((e) => '<div><span>' + esc(e[0]) + '</span><span>' + e[1] + ' × ' + e[2] + '</span></div>').join('') + '</div>' + (d.x.length ? '<button class="btn gold" data-go="start">Počni trening</button>' : '<p>Ovaj dan nema vežbe. Dodaj ih dole.</p>') + '</section>';
  }
  function editor() {
    if (!edit) return '<section class="pan"><h2>Moj program</h2><p>Dani i vežbe mogu da se menjaju. Svako ima svoj program.</p><button class="btn" data-go="edit">Izmeni program</button></section>';
    return '<section class="pan"><h2>Izmena programa</h2>' + edit.map((d, i) => '<div class="vz"><label for="dan' + i + '">Dan ' + (i + 1) + '</label><input id="dan' + i + '" data-dn="' + i + '" maxlength="' + MAX.name + '" autocomplete="off" value="' + esc(d.n) + '">' + d.x.map((e, j) => '<div class="red"><span>' + esc(e[0]) + '<small>' + e[1] + ' × ' + e[2] + '</small></span><button data-del="' + i + '-' + j + '" aria-label="Izbaci ' + esc(e[0]) + '">Izbaci</button></div>').join('') +
      (d.x.length < MAX.ex ? '<form class="nova" data-add="' + i + '"><input name="n" maxlength="' + MAX.name + '" autocomplete="off" placeholder="Nova vežba" aria-label="Nova vežba" required><input name="s" inputmode="numeric" maxlength="2" value="3" aria-label="Broj serija"><span>×</span><input name="r" inputmode="numeric" maxlength="3" value="10" aria-label="Ponavljanja"><button>Dodaj</button></form>' : '') + (edit.length > 1 ? '<button class="jos" data-delday="' + i + '">Izbaci ceo dan</button>' : '') + '</div>').join('') +
      (edit.length < MAX.days ? '<button class="btn" data-go="addday">Dodaj dan</button>' : '') + '<button class="btn gold" data-go="keep">Sačuvaj program</button><button class="btn" data-go="cancel">Odustani</button></section>';
  }
  function draw() {
    const L = logs(), P = progress(L);
    html(el, (D ? form(L) + scale(L) : scale(L) + choose(L)) +
      (P.ex.length ? '<section class="pan"><h2>Moj napredak</h2><div class="list">' + P.ex.map((e) => '<div class="nap"><b>' + esc(e.name) + '</b><em' + (e.pct > 0.05 ? ' class="up"' : '') + '>' + (e.times > 1 ? '+' + dec(e.pct) + '%' : 'početak') + '</em><small>' + (e.times > 1 ? 'Prvi put ' + show(e.first) + ', najbolje ' + show(e.best) : show(e.first)) + '</small></div>').join('') + '</div></section>' : '') +
      (L.length ? '<section class="pan"><h2>Prethodni treninzi</h2><div class="list">' + L.slice(-12).reverse().map((l) => '<div class="red"><span>' + date(l.day) + ' ' + esc(l.n) + '<small>' + ser(l.x.reduce((n, e) => n + e[1].length, 0)) + (l.day in wait ? ', šalje se' : '') + '</small></span><button data-log="' + l.day + '">Otvori</button></div>').join('') + '</div></section>' : '') + (D ? '' : editor()));
  }
  function store(day, n, x) { wait[day] = { n, x }; save('gym-red', wait); flush(); }
  function finish() {
    const half = D.x.flat().some((s) => !full(s) && (s[0] !== '' || s[1] !== ''));
    if (half) return say('Jedna serija nije dobro upisana. Treba kilaža i broj ponavljanja.');
    const x = D.list.map((e, i) => [e[0], D.x[i].filter(full).map((s) => s.map(val))]).filter((e) => e[1].length);
    if (!x.length) return say('Upiši bar jednu seriju.');
    const old = progress(logs().filter((l) => l.day !== D.day)), day = D.day, n = D.n;
    D = null; keep(); pick = null; store(day, n, x);
    const now = progress(logs()), rec = now.ex.filter((e) => { const b = old.ex.find((q) => q.key === e.key); return b && e.pct > b.pct + 0.05; });
    const xp = o.trained(day), kg = x.reduce((t, e) => t + e[1].reduce((q, s) => q + s[0] * s[1], 0), 0);
    draw(); scrollTo(0, 0);
    dlg('<img src="/art/orden.png" alt=""><h2>Trening upisan</h2><p>' + ser(x.reduce((t, e) => t + e[1].length, 0)) + (kg ? ', ukupno ' + String(Math.round(kg)).replace(/\B(?=(\d{3})+$)/g, '.') + ' kg' : '') + '. Snaga ' + dec(now.snaga) + '.</p>' + (rec.length ? '<p>Novi rekord: ' + rec.map((e) => esc(e.name) + ' ' + show(e.best)).join(', ') + '</p>' : '') + (xp ? '<p>' + xp + '</p>' : '') + '<button class="btn gold" data-x>Idemo dalje</button>');
  }
  const GO = {
    start() { const d = plan()[pick ?? next()] || plan()[0]; start(today(), d.n, d.x.map((e) => [...e])); draw(); scrollTo(0, 0); },
    save: finish,
    drop() { if (D.x.flat().some((s) => s[0] !== '' || s[1] !== '') && !confirm('Uneti brojevi se brišu. Nastavi?')) return; D = null; keep(); draw(); },
    edit() { edit = structuredClone(plan()); draw(); },
    cancel() { edit = null; draw(); },
    addday() { edit.push({ n: 'Dan ' + (edit.length + 1), x: [] }); draw(); },
    async keep() {
      if (edit.some((d) => !d.n.trim())) return say('Svaki dan mora da ima ime.');
      try { G = await api('plan', { plan: edit }); save('gym', G); edit = null; pick = null; draw(); say('Program je sačuvan.'); } catch (e) { say(e.message); }
    },
  };
  el.addEventListener('input', (e) => {
    const t = e.target.dataset;
    if (t.dn) edit[t.dn].n = e.target.value;
    if (!t.f) return;
    const s = D.x[t.i][t.j]; s[t.f] = e.target.value.trim(); keep();
    const c = $('[data-set="' + t.i + '-' + t.j + '"]', el), on = full(s); c.classList.toggle('on', on); c.setAttribute('aria-pressed', on);
  });
  el.addEventListener('submit', (e) => {
    e.preventDefault(); const f = e.target, i = +f.dataset.add, n = f.n.value.replace(/\s+/g, ' ').trim(), s = val(f.s.value), r = val(f.r.value);
    if (!key(n)) return say('Upiši ime vežbe.');
    if (!(Number.isInteger(s) && s >= 1 && s <= MAX.sets && Number.isInteger(r) && r >= 1 && r <= MAX.reps)) return say('Serija može biti do ' + MAX.sets + ', a ponavljanja do ' + MAX.reps + '.');
    if (edit[i].x.some((q) => key(q[0]) === key(n))) return say('Ta vežba je već u ovom danu.');
    edit[i].x.push([n, s, r]); draw();
  });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const t = b.dataset;
    if (t.go) GO[t.go]();
    else if (t.day) { pick = +t.day; draw(); }
    else if (t.more) { D.x[t.more].push(['', '']); keep(); draw(); }
    else if (t.del) { const [i, j] = t.del.split('-'); edit[i].x.splice(j, 1); draw(); }
    else if (t.delday) { edit.splice(t.delday, 1); draw(); }
    else if (t.log) {
      if (D && !confirm('Imaš započet trening koji nije završen. Odbaci ga?')) return;
      const l = logs().find((q) => q.day === t.log); edit = null;
      start(l.day, l.n, l.x.map((q) => [q[0], q[1].length, q[1][0][1]]), l.x.map((q) => q[1].map((s) => [dec2(s[0]), String(s[1])]))); draw(); $('.vz', el).scrollIntoView({ block: 'center' });
    } else if (t.set) {
      const [i, j] = t.set.split('-').map(Number), s = D.x[i][j], kg = $('[data-k="kg' + i + '-' + j + '"]', el), r = $('[data-k="r' + i + '-' + j + '"]', el);
      if (full(s)) s[0] = s[1] = '';
      else {
        // Prazno polje se puni iz prethodne serije ili sa prošlog treninga.
        const up = j && full(D.x[i][j - 1]) ? D.x[i][j - 1] : null, was = Number.isFinite(val(kg.placeholder)) ? [kg.placeholder, r.placeholder] : up;
        if (!was && s[0] === '') return kg.focus();
        if (s[0] === '') s[0] = was[0]; if (s[1] === '') s[1] = was ? was[1] : r.placeholder;
      }
      kg.value = s[0]; r.value = s[1]; keep(); b.classList.toggle('on', full(s)); b.setAttribute('aria-pressed', full(s));
    }
  });
  const reset = () => { G = D = pick = edit = null; wait = {}; save('gym', G); save('gym-red', wait); keep(); };
  return { reset, open() { draw(); flush().then(load1); }, flush, next: () => (D ? D.n + ', u toku' : logs().some((l) => l.day === today()) ? 'Današnji je upisan' : 'Na redu: ' + (plan()[next()] || plan()[0]).n) };
}
const dec2 = (n) => String(n).replace('.', ',');
