# Kumašin Rivalry

Igra za dvojicu. Mišići rastu 5 puta dnevno (san, doručak, ručak, večera, trening), ostalo je bonus XP, a 5 obaveznih suplemenata ima svoj odeljak (`SUPP`). Duel se igra svake večeri u 23:30, a pobede se sabiraju po nedelji i mesecu. XP diže nivo i rang zauvek.

- `public/game.js` su sva pravila: stavke, XP, nivoi, niz, nedeljni duel, dostignuća. Koriste ih i server i telefoni.
- `public/app.js` je ekran. Likovi su statične slike `public/art/lik-<igrač>-<broj>.webp`, a `SLIKE` u `app.js` kaže koliko ih ima po igraču. Slike nisu u projektu jer je javan: pre objave se skinu sa žive adrese.
- `public/trening.js` su pravila za program treninga i skalu Snaga, `public/gym.js` je njegov ekran. Kilaže vidi samo vlasnik, a protivnik dobija samo zbir (`/api/gym`).
  Za sada je sklonjen sa ekrana: `PROGRAM = true` u `app.js` ga vraća.
- `public/mere.js` je kartica Mere (težina i obimi). Svako vidi samo svoje.
- `players.sifra` je šifra iz fore koju igrač ukuca samo prvi put. Posle toga je prazna.
- U 23:30 (Beograd) dan se zaključuje, otključava se duel i stiže notifikacija (raspored u `wrangler.jsonc`).
- `src/worker.js` je server, `src/push.js` šalje notifikacije. Baza je u `schema.sql`.
- Radi na Cloudflare Workers i D1, u besplatnom paketu. Adresa: https://kum-duel.zecistt.workers.dev
- Kodovi igrača su u bazi samo kao SHA-256, a ključ za notifikacije je tajna `VAPID_JWK`. Projekat je javan, pa ni kodovi, ni ključ, ni fotografije ne smeju ovde.
- Stara animirana borba je u istoriji, u prvom commitu ovog foldera.
- Pre svake objave pokreni `./verzija.sh`: telefoni primaju novu verziju samo kad isti broj stoji u svim fajlovima.

Kraj duela je scena `lik-<pobednik>-win.webp`, a `SCENE` u `app.js` kaže za kog pobednika postoji. `lik-<igrač>-p.webp` je portret.

Pečat na početnoj uključuje Dark Side (`players.dark` je datum prelaska). Menja samo sliku, `lik-<igrač>-<broj>-d.webp`.
