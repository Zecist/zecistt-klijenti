// verzija-15
// Telesne mere. Svako vidi samo svoje. Pravila koriste i server i telefon.
import { today } from './game.js';

// [oznaka u bazi, ime, jedinica, najmanje, najviše]
export const MERE = [['t', 'Težina', 'kg', 30, 300], ['b', 'Obim bicepsa', 'cm', 15, 80], ['s', 'Obim stomaka', 'cm', 40, 220], ['n', 'Obim butine', 'cm', 25, 120], ['l', 'Obim listova', 'cm', 15, 80]];
const good = (v, m) => Number.isFinite(v) && v >= m[3] && v <= m[4];
// Vraća čist zapis ili null ako nešto ne valja. Prazan zapis znači da se dan briše.
export function cleanMere(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const out = {};
  for (const m of MERE) if (v[m[0]] != null) { if (!good(v[m[0]], m)) return null; out[m[0]] = Math.round(v[m[0]] * 10) / 10; }
  return out;
}

const dec = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
const date = (d) => +d.slice(8) + '. ' + +d.slice(5, 7) + '. ' + d.slice(0, 4) + '.';

// o: { $, esc, html, load, save, say, api }
export function makeMere(o) {
  const { $, esc, html, load, save, say, api } = o, el = $('#t-mere');
  let M = load('mere', null), wait = load('mere-red', {}), day = '', F = {}, busy = false;
  // logs: [[dan, { t, b, s, n, l }]]. Upisi koji čekaju internet važe odmah.
  const logs = () => [...(M?.logs || []).filter((l) => !(l[0] in wait)), ...Object.entries(wait).filter((w) => Object.keys(w[1]).length)].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const fill = (d) => { day = d; const v = logs().find((l) => l[0] === d)?.[1] || {}; F = Object.fromEntries(MERE.map(([k]) => [k, v[k] == null ? '' : dec(v[k])])); };
  async function flush() {
    if (busy) return; busy = true;
    try {
      for (const d of Object.keys(wait)) {
        const sent = wait[d];
        try { M = await api('mere', { day: d, v: sent }); save('mere', M); } catch (e) { if (e.status !== 422) return; say(e.message); }
        if (wait[d] === sent) { delete wait[d]; save('mere-red', wait); }
        if (!el.hidden) draw();
      }
    } finally { busy = false; }
  }
  function draw() {
    const L = logs(), old = L.some((l) => l[0] === day), before = L.filter((l) => l[0] < day);
    const rows = MERE.map(([k, name, unit]) => {
      const a = L.filter((l) => l[1][k] != null), now = a.at(-1), first = a[0]; if (!now) return '';
      const diff = Math.round((now[1][k] - first[1][k]) * 10) / 10;
      return '<div class="nap"><b>' + name + '</b><em class="mv">' + dec(now[1][k]) + ' ' + unit + '</em><small>' + (a.length < 2 ? 'Prvo merenje ' + date(now[0]) : (diff ? (diff > 0 ? '+' : '−') + dec(Math.abs(diff)) + ' ' + unit : 'Isto') + ' od ' + date(first[0])) + '</small></div>';
    }).join('');
    html(el, '<section class="pan"><h2>Mere</h2><p>' + (day === today() ? 'Danas' : 'Izmena za ' + date(day)) + '. Upiši šta si izmerio, ne mora sve.</p><form id="mereform">' + MERE.map(([k, name, unit]) => {
      const last = before.findLast((l) => l[1][k] != null)?.[1][k];
      return '<div class="mr"><label for="m-' + k + '">' + name + '</label><input id="m-' + k + '" data-k="m' + k + '" data-m="' + k + '" inputmode="decimal" maxlength="6" autocomplete="off" placeholder="' + (last == null ? '' : dec(last)) + '" value="' + esc(F[k]) + '"><span>' + unit + '</span></div>';
    }).join('') + '<button class="btn gold">' + (old ? 'Sačuvaj izmenu' : 'Sačuvaj') + '</button>' + (day === today() ? '' : '<button type="button" class="btn" data-day="">Odustani</button>') + '</form><small>Ovo vidiš samo ti.</small></section>' +
      (rows ? '<section class="pan"><h2>Promena</h2><div class="list">' + rows + '</div></section>' : '') +
      (L.length ? '<section class="pan"><h2>Sva merenja</h2><div class="list">' + L.slice(-60).reverse().map(([d, v]) => '<div class="red"><span>' + date(d) + '<small>' + MERE.filter((m) => v[m[0]] != null).map((m) => m[1].replace('Obim ', '') + ' ' + dec(v[m[0]])).join(', ') + (d in wait ? ', šalje se' : '') + '</small></span><button data-day="' + d + '">Izmeni</button></div>').join('') + '</div></section>' : ''));
  }
  el.addEventListener('input', (e) => { if (e.target.dataset.m) F[e.target.dataset.m] = e.target.value; });
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-day]'); if (b) { fill(b.dataset.day || today()); draw(); scrollTo(0, 0); } });
  el.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = {}, had = logs().some((l) => l[0] === day);
    for (const m of MERE) {
      const s = F[m[0]].trim(); if (!s) continue;
      const n = Number(s.replace(',', '.'));
      if (!good(n, m)) return say(m[1] + ': upiši broj od ' + m[3] + ' do ' + m[4] + ' ' + m[2] + '.');
      v[m[0]] = Math.round(n * 10) / 10;
    }
    if (!Object.keys(v).length && !had) return say('Upiši bar jednu meru.');
    if (!Object.keys(v).length && !confirm('Sva polja su prazna. Obrisati ovo merenje?')) return;
    wait[day] = v; save('mere-red', wait); document.activeElement?.blur();
    fill(today()); draw(); scrollTo(0, 0);
    say((Object.keys(v).length ? 'Sačuvano.' : 'Obrisano.') + (navigator.onLine ? '' : ' Šalje se čim bude interneta.')); flush();
  });
  return {
    flush, reset() { M = null; wait = {}; F = {}; day = ''; save('mere', M); save('mere-red', wait); },
    async open() {
      fill(today()); draw(); await flush(); const was = JSON.stringify(F);
      try { M = await api('mere'); save('mere', M); } catch (e) { if (!M) say(e.message); return; }
      const d = day, mine = F; fill(d); if (JSON.stringify(mine) !== was) F = mine; // ne diraj ono što se već kuca
      draw();
    },
  };
}
