// verzija-14
// Pravila za program treninga. Koriste ih i server i telefon.

// Početni program. Svako svoj može da menja. Vežba: [ime, broj serija, ponavljanja].
export const PLAN = [
  { n: 'Grudi i triceps', x: [['Bench press', 4, 8], ['Kosi potisak bučicama', 3, 10], ['Razvlačenje na sajli', 3, 12], ['Triceps na sajli', 3, 12]] },
  { n: 'Leđa i biceps', x: [['Povlačenje na lat mašini', 4, 10], ['Veslanje šipkom', 3, 10], ['Veslanje na sajli', 3, 12], ['Biceps šipkom', 3, 10]] },
  { n: 'Noge', x: [['Čučanj', 4, 8], ['Rumunsko mrtvo dizanje', 3, 10], ['Nožna presa', 3, 12], ['Listovi', 3, 15]] },
  { n: 'Ramena i ruke', x: [['Potisak iznad glave', 4, 8], ['Bočno podizanje', 3, 15], ['Zadnje rame na sajli', 3, 15], ['Biceps bučicama', 3, 12], ['Triceps iza glave', 3, 12]] },
];
export const MAX = { days: 6, ex: 10, sets: 10, kg: 500, reps: 100, name: 32, log: 14 };

const text = (s) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, MAX.name) : '');
const int = (n, max) => Number.isInteger(n) && n >= 1 && n <= max;
// Isto ime je ista vežba, bez obzira na kvačice i velika slova.
export const key = (name) => name.toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/[^\p{L}\d]/gu, '');

// Vraćaju čist podatak ili null ako nešto ne valja.
export function cleanPlan(p) {
  if (!Array.isArray(p) || !p.length || p.length > MAX.days) return null;
  const out = p.map((d) => ({ n: text(d?.n), x: Array.isArray(d?.x) ? d.x.map((e) => [text(e?.[0]), e?.[1], e?.[2]]) : [] }));
  return out.every((d) => d.n && d.x.length <= MAX.ex && new Set(d.x.map((e) => key(e[0]))).size === d.x.length && d.x.every((e) => key(e[0]) && int(e[1], MAX.sets) && int(e[2], MAX.reps))) ? out : null;
}
export function cleanLog(x) {
  if (!Array.isArray(x) || x.length > MAX.log) return null;
  const out = x.map((e) => [text(e?.[0]), Array.isArray(e?.[1]) ? e[1].map((s) => [s?.[0], s?.[1]]) : []]);
  return out.every((e) => key(e[0]) && e[1].length && e[1].length <= MAX.sets && e[1].every(([kg, r]) => Number.isFinite(kg) && kg >= 0 && kg <= MAX.kg && int(r, MAX.reps))) ? out : null;
}

// Koliko serija vredi: procena najveće težine za jedno ponavljanje.
// Vežba sa sopstvenom težinom (0 kg) računa se kao da je telo 70 kg, jednako za obojicu.
const worth = ([kg, r], body) => (kg + (body ? 70 : 0)) * (1 + Math.min(r, 20) / 30);

// logs: [{ day, n, x: [[vežba, [[kg, ponavljanja], ...]], ...] }]
// Snaga: obojica kreću od 100. Svaka vežba se poredi sa prvim treningom na kom je rađena, pa se uzme prosek.
export function progress(logs) {
  const by = new Map();
  for (const l of [...logs].sort((a, b) => (a.day < b.day ? -1 : 1))) for (const [name, sets] of l.x) {
    const k = key(name);
    if (!by.has(k)) by.set(k, { key: k, name, log: [] });
    Object.assign(by.get(k), { name }).log.push({ day: l.day, sets });
  }
  const ex = [...by.values()].map((e) => {
    const body = e.log.some((l) => l.sets.some((s) => !s[0])), top = e.log.map((l) => l.sets.reduce((a, s) => (worth(s, body) > worth(a, body) ? s : a)));
    const best = top.reduce((a, s) => (worth(s, body) > worth(a, body) ? s : a));
    return { ...e, first: top[0], best, times: e.log.length, pct: (worth(best, body) / worth(top[0], body) - 1) * 100 };
  });
  const c = ex.filter((e) => e.times > 1);
  return { ex, snaga: Math.round((100 + (c.length ? c.reduce((n, e) => n + e.pct, 0) / c.length : 0)) * 10) / 10 };
}
// Ovo je jedino što protivnik vidi.
export const summary = (logs, day) => ({ snaga: progress(logs).snaga, total: logs.length, month: logs.filter((l) => l.day.slice(0, 7) === day.slice(0, 7)).length });
