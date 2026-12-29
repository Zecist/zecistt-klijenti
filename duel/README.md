# Kum Duel

Igra za dvojicu: dnevni zadaci donose XP, XP pravi mišiće, a jednom dnevno je borba. Rezultat stiže obojici kao notifikacija.

- `public/` je ekran aplikacije, `src/game.js` su pravila (zadaci, XP, borba), `src/worker.js` je server, `src/push.js` šalje notifikacije.
- Radi na Cloudflare Workers i D1, u besplatnom paketu. Adresa: https://kum-duel.zecistt.workers.dev
- Kodovi igrača su u bazi samo kao SHA-256, a ključ za notifikacije je tajna `VAPID_JWK`. Projekat je javan, pa ništa od toga ne sme ovde.
- Novi zadatak: dodaj red u `TASKS` u `src/game.js` sa sledećim slobodnim `bit`.
