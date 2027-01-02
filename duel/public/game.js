// verzija-15
// Pravila igre. Isti fajl koriste server i oba telefona, pa svi računaju isto.
// XP se uvek računa iz upisanog po danima. Promena pravila zato važi i unazad, jednako za oba igrača.

// "bit" je stalno mesto u bazi: postojećem ga ne menjaj, novom daj sledeći slobodan.
// up: mišići rastu za jedan stepen.
export const CORE = [
  { id: 'san', name: 'San prošle noći', icon: 'san', opts: [{ bit: 20, label: '<5h', xp: 0 }, { bit: 0, label: '5h', xp: 5 }, { bit: 1, label: '6h', xp: 10 }, { bit: 2, label: '7h', xp: 20, up: 1 }, { bit: 3, label: '8h', xp: 20, up: 1 }, { bit: 21, label: '9h+', xp: 0 }] },
  { id: 'dorucak', name: 'Doručak', icon: 'obrok', opts: [{ bit: 4, xp: 15, up: 1 }] },
  { id: 'rucak', name: 'Ručak', icon: 'obrok', opts: [{ bit: 5, xp: 15, up: 1 }] },
  { id: 'vecera', name: 'Večera', icon: 'obrok', opts: [{ bit: 6, xp: 15, up: 1 }] },
  { id: 'trening', name: 'Trening', icon: 'trening', opts: [{ bit: 7, label: 'Trening', xp: 40, up: 1 }, { bit: 8, label: 'Dan odmora', xp: 20, up: 1, rest: 1 }] },
];
export const BONUS = [
  { id: 'voda', name: 'Voda', icon: 'voda', opts: [{ bit: 9, label: '1L', xp: 5 }, { bit: 10, label: '2L', xp: 10 }, { bit: 11, label: '3L', xp: 15 }] },
  { id: 'koraci', name: 'Koraci', icon: 'koraci', opts: [{ bit: 12, label: '5.000', xp: 5 }, { bit: 13, label: '8.000', xp: 10 }, { bit: 14, label: '10.000', xp: 15 }, { bit: 15, label: '15.000', xp: 25 }, { bit: 19, label: '20.000+', xp: 30 }] },
  { id: 'uzina', name: 'Proteinska užina', icon: 'obrok', opts: [{ bit: 16, xp: 10 }] },
  { id: 'cisto', name: 'Bez slatkiša i alkohola', icon: 'slatkisi', opts: [{ bit: 17, xp: 15 }] },
  { id: 'kardio', name: 'Kardio', icon: 'kardio', opts: [{ bit: 18, xp: 10 }] },
];
// Obavezni suplementi. Svaki nosi po malo, a svih 5 u danu još R.SUPP.
export const SUPP = [
  { id: 'omega', name: 'Omega-3', icon: 'omega', opts: [{ bit: 22, xp: 3 }] },
  { id: 'cink', name: 'Cink', icon: 'cink', opts: [{ bit: 23, xp: 3 }] },
  { id: 'magnezijum', name: 'Magnezijum', icon: 'magnezijum', opts: [{ bit: 24, xp: 3 }] },
  { id: 'd3', name: 'D3', icon: 'd3', opts: [{ bit: 25, xp: 3 }] },
  { id: 'kreatin', name: 'Kreatin', icon: 'kreatin', opts: [{ bit: 26, xp: 3 }] },
];
export const ITEMS = [...CORE, ...BONUS, ...SUPP];
export const ALL_BITS = ITEMS.flatMap((i) => i.opts).reduce((n, o) => n | (1 << o.bit), 0);
export const mask = (item) => item.opts.reduce((n, o) => n | (1 << o.bit), 0);
export const R = {
  REST_MAX: 2,       // dana odmora nedeljno
  CHEST: 35,         // svih 5 stepeni mišića u danu: kovčeg
  SUPP: 5,           // svih 5 suplemenata u danu
  STREAK_MIN: 100,   // XP u danu da bi dan ušao u niz
  STREAK_STEP: 5,    // +5 za drugi dan u nizu, +10 za treći...
  STREAK_CAP: 35,    // ...najviše +35 dnevno
  TRAIN_GOAL: 4, TRAIN_XP: 50, // nedeljni cilj treninga
  WIN: 50,           // dobijen dnevni duel
  CHAMP: 150,        // šampion nedelje
  MONTH: 400,        // šampion meseca
};
export const ACH = [
  { id: 'prvi', name: 'Prvi znoj', text: 'Prvi trening', key: 'train', need: 1, xp: 20 },
  { id: 't10', name: 'Zagrejan', text: '10 treninga', key: 'train', need: 10, xp: 50 },
  { id: 't50', name: 'Domaći u teretani', text: '50 treninga', key: 'train', need: 50, xp: 150 },
  { id: 't100', name: 'Gvozdeni', text: '100 treninga', key: 'train', need: 100, xp: 300 },
  { id: 'm100', name: 'Proteinska mašina', text: '100 obroka', key: 'meals', need: 100, xp: 100 },
  { id: 's30', name: 'Spavač', text: '30 noći sa 7 ili 8 sati sna', key: 'sleep', need: 30, xp: 75 },
  { id: 'sup30', name: 'Hodajuća apoteka', text: '30 dana sa svih 5 suplemenata', key: 'supps', need: 30, xp: 75 },
  { id: 'c1', name: 'Pun kovčeg', text: 'Svih 5 stepeni mišića u jednom danu', key: 'chests', need: 1, xp: 30 },
  { id: 'c10', name: 'Lovac na blago', text: '10 otvorenih kovčega', key: 'chests', need: 10, xp: 100 },
  { id: 'n7', name: 'Nedelja bez greške', text: '7 dana u nizu', key: 'best', need: 7, xp: 50 },
  { id: 'n30', name: 'Mesec discipline', text: '30 dana u nizu', key: 'best', need: 30, xp: 200 },
  { id: 'd10', name: 'Dnevni gazda', text: '10 dobijenih dana', key: 'dayWins', need: 10, xp: 75 },
  { id: 'd50', name: 'Strah kumova', text: '50 dobijenih dana', key: 'dayWins', need: 50, xp: 200 },
  { id: 'k1', name: 'Šampion', text: 'Osvojena nedelja', key: 'titles', need: 1, xp: 50 },
  { id: 'k5', name: 'Dinastija', text: '5 osvojenih nedelja', key: 'titles', need: 5, xp: 200 },
];

// Rang se dobija po nivou i nikad se ne gubi. Procena je za nekoga ko igra redovno.
export const RANKS = [
  [1, 'Kost i koža', ''],
  [5, 'Početnik', '2 dana'],
  [10, 'Teretanac', 'nedelju dana'],
  [15, 'Mrcina', '2 nedelje'],
  [20, 'Zver', 'mesec dana'],
  [30, 'Betonac', '2 meseca'],
  [40, 'Gladijator', 'preko 3 meseca'],
  [50, 'Titan', '5 meseci'],
  [70, 'Legenda', '10 meseci'],
  [100, 'Besmrtni', 'skoro 2 godine'],
];
export const rankOf = (l) => RANKS.findLastIndex((r) => l >= r[0]);

export const num = (day) => Math.round(Date.parse(day + 'T00:00:00Z') / 864e5);
export const str = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
export const monday = (n) => n - ((n + 3) % 7);
export const today = (now = Date.now()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Belgrade', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);

// U 23:30 se dan zaključuje i otključava se duel. Vraća broj poslednjeg zaključenog dana.
export const DUEL = '23:30';
export const clock = (now = Date.now()) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Belgrade', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
export const lastClosed = (now = Date.now()) => num(today(now)) - (clock(now) >= DUEL ? 0 : 1);

// Nivo L počinje na 12 * L * (L - 1) XP.
export const level = (xp) => Math.floor((1 + Math.sqrt(1 + xp / 3)) / 2);
export const levelAt = (l) => 12 * l * (l - 1);

// Izabrana opcija jedne stavke: važi najviši upisani bit.
export const picked = (item, done) => item.opts.findLast((o) => done & (1 << o.bit));
export function dayBase(done, restOk = true) {
  const d = { base: 0, ups: 0, rest: false, train: false };
  for (const item of ITEMS) {
    const o = picked(item, done);
    if (!o || (o.rest && !restOk)) continue;
    d.base += o.xp; d.ups += o.up || 0;
    if (item.id === 'trening') d[o.rest ? 'rest' : 'train'] = true;
  }
  d.supp = SUPP.filter((i) => picked(i, done)).length;
  if (d.supp === SUPP.length) d.base += R.SUPP;
  d.chest = d.ups === CORE.length ? R.CHEST : 0;
  d.own = d.base + d.chest; // o dobijenom danu odlučuje samo ovo
  return d;
}

const champ = (w) => { const d = w.pts[0] - w.pts[1] || w.xp[0] - w.xp[1]; return d > 0 ? 1 : d < 0 ? 2 : 0; };
const lastOf = (key) => { const [y, m] = key.split('-').map(Number); return num(str(Date.UTC(y, m, 0) / 864e5)); };

// rows: [igrač, dan, upisano][]
export function score(rows, day, closed = num(day) - 1) {
  const now = num(day), ids = [1, 2];
  const by = ids.map((id) => new Map(rows.filter((r) => r[0] === id && r[2]).map((r) => [num(r[1]), r[2]])));
  const firsts = by.map((m) => Math.min(...m.keys(), Infinity));
  const P = ids.map((id) => ({ id, xp: 0, days: new Map(), train: 0, meals: 0, sleep: 0, supps: 0, chests: 0, best: 0, dayWins: 0, titles: 0, moons: 0, weekTrain: 0, restLeft: R.REST_MAX }));

  P.forEach((p, i) => {
    let run = 0, rests = 0, trains = 0;
    for (let n = firsts[i]; n <= now; n++) {
      if (monday(n) === n) rests = trains = 0;
      const done = by[i].get(n) || 0, d = dayBase(done, rests < R.REST_MAX);
      if (d.rest) rests++;
      run = d.own >= R.STREAK_MIN ? run + 1 : 0;
      d.run = run; d.streak = Math.min(R.STREAK_CAP, Math.max(0, run - 1) * R.STREAK_STEP); d.total = d.own + d.streak;
      if (d.train) { p.train++; if (++trains === R.TRAIN_GOAL) p.xp += R.TRAIN_XP; }
      p.meals += [4, 5, 6, 16].filter((b) => done & (1 << b)).length;
      if (picked(CORE[0], done)?.up) p.sleep++;
      if (d.supp === SUPP.length) p.supps++;
      if (d.chest) p.chests++;
      p.best = Math.max(p.best, run); p.xp += d.total;
      p.days.set(n, d);
      if (n === now) { p.weekTrain = trains; p.restLeft = R.REST_MAX - rests; }
    }
    p.today = p.days.get(now) || { ...dayBase(0), run: 0, streak: 0, total: 0 };
    p.streak = p.today.run || p.days.get(now - 1)?.run || 0;
  });

  // Duel nedelje: bod za svaki dobijen dan. Počinje kad obojica krenu.
  const start = Math.max(...firsts), weeks = [], months = [];
  if (start !== Infinity) {
    for (let mon = monday(start); mon <= now; mon += 7) {
      const w = { mon: str(mon), done: mon + 6 <= closed, pts: [0, 0], xp: [0, 0], days: [], champ: 0 };
      for (let n = mon; n < mon + 7; n++) {
        const own = P.map((p) => p.days.get(n)?.own || 0), live = n >= start && n <= now;
        const win = n >= start && n <= closed && own[0] !== own[1] ? (own[0] > own[1] ? 1 : 2) : 0;
        if (win) { w.pts[win - 1]++; P[win - 1].dayWins++; P[win - 1].xp += R.WIN; }
        if (live) {
          const key = str(n).slice(0, 7);
          let mo = months.at(-1);
          if (mo?.key !== key) months.push(mo = { key, done: lastOf(key) <= closed, pts: [0, 0], xp: [0, 0], champ: 0 });
          if (win) mo.pts[win - 1]++;
          mo.xp[0] += own[0]; mo.xp[1] += own[1];
        }
        if (live) { w.xp[0] += own[0]; w.xp[1] += own[1]; }
        w.days.push({ day: str(n), own, win, live });
      }
      if (w.done) {
        w.champ = champ(w);
        if (w.champ) { P[w.champ - 1].titles++; P[w.champ - 1].xp += R.CHAMP; }
      }
      weeks.push(w);
    }
  }

  // Duel meseca: isto pravilo, pobede pa XP.
  for (const mo of months) {
    if (mo.done) mo.champ = champ(mo);
    if (mo.champ) { P[mo.champ - 1].moons++; P[mo.champ - 1].xp += R.MONTH; }
  }

  for (const p of P) {
    p.ach = ACH.map((a) => ({ id: a.id, have: Math.min(a.need, p[a.key]), ok: p[a.key] >= a.need }));
    p.xp += ACH.reduce((n, a, i) => n + (p.ach[i].ok ? a.xp : 0), 0);
    p.level = level(p.xp);
  }
  return { players: P, weeks, week: weeks.at(-1) || null, months, month: months.at(-1) || null };
}
