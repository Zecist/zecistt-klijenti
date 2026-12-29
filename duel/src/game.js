// Pravila igre: zadaci, XP, mišići i borba.
// "bit" je stalno mesto zadatka u bazi: postojećem zadatku ga ne menjaj, novom daj sledeći slobodan.
export const TASKS = [
  { bit: 0, name: 'Proteinski obrok 1', xp: 10 },
  { bit: 1, name: 'Proteinski obrok 2', xp: 10 },
  { bit: 2, name: 'Proteinski obrok 3', xp: 10 },
  { bit: 3, name: 'Proteinski obrok 4', xp: 10 },
  { bit: 4, name: 'Trening', xp: 40 },
  { bit: 5, name: 'San 8 sati', xp: 25 },
  { bit: 6, name: '10.000 koraka', xp: 20 },
  { bit: 7, name: 'Voda 3 litra', xp: 15 },
  { bit: 8, name: 'Bez slatkiša i alkohola', xp: 15 },
  { bit: 9, name: 'Istezanje 10 minuta', xp: 10 },
];
export const ALL_BONUS = 35, WIN_XP = 20, STREAK_MIN = 100;
const DAY_MAX = TASKS.reduce((n, t) => n + t.xp, ALL_BONUS);

export const dayXp = (done) => {
  const hit = TASKS.filter((t) => done & (1 << t.bit));
  return hit.reduce((n, t) => n + t.xp, 0) + (hit.length === TASKS.length ? ALL_BONUS : 0);
};
export const muscle = (xp) => 1 - Math.exp(-xp / 5000);
// Nivo L počinje na 50 * L * (L - 1) XP.
export const level = (xp) => Math.floor((1 + Math.sqrt(1 + xp / 12.5)) / 2);
export const form = (xp3) => Math.min(1, xp3 / (DAY_MAX * 3));

export const today = (now = Date.now()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Belgrade', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
export const shift = (day, n) => new Date(Date.parse(day + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);

const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;

// a, b: { m: mišići 0..1, f: forma 0..1 }. Potez: [ko udara 0|1, vrsta, šteta, hp0, hp1]
export function simulate(a, b, rand = rnd) {
  const s = [a, b].map((p) => ({ atk: 13 + 9 * p.m + 7 * p.f, dodge: 0.07 + 0.08 * p.f }));
  const max = [a, b].map((p) => Math.round(100 + 40 * p.m));
  const hp = [...max], moves = [];
  let who = rand() < 0.5 ? 0 : 1;
  while (hp[0] > 0 && hp[1] > 0) {
    const foe = 1 - who;
    if (rand() < s[foe].dodge) moves.push([who, 'miss', 0, hp[0], hp[1]]);
    else {
      const crit = rand() < 0.12;
      const dmg = Math.round(s[who].atk * (0.6 + 0.8 * rand()) * (crit ? 1.8 : 1));
      hp[foe] = Math.max(0, hp[foe] - dmg);
      moves.push([who, crit ? 'crit' : rand() < 0.3 ? 'kick' : 'punch', dmg, hp[0], hp[1]]);
    }
    who = foe;
  }
  return { max, moves, winner: hp[0] > 0 ? 0 : 1 };
}
