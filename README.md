# Zecistt klijenti

Beleške sa treninga za dva ili tri klijenta u isto vreme, na jednom ekranu. Radi i bez interneta.

Instalacija na iPhone: otvori https://zecist.github.io/zecistt-klijenti/ u Safariju, pa Share → Add to Home Screen.

Beleške se čuvaju samo u telefonu i nikad ne stižu u ovaj projekat.

Izmene: menja se `izvor/src.html`, zatim se u folderu `izvor` pokrene `python3 build.py`.

## Kviz za trening

`kviz/` je upitnik koji klijent popunjava pre programa: https://zecist.github.io/zecistt-klijenti/kviz/ Odgovori ostaju u njegovom telefonu dok ih sam ne pošalje treneru.

- Pitanja, vežbe i broj za WhatsApp menjaju se u `kviz/pitanja.js`.
- Slike su u `kviz/slike/`, po 6 sličica pokreta u svakom fajlu. Napravljene su od 3D tela (MakeHuman, CC0) iz aplikacije za trening, a poze novih vežbi su u `izvor/kviz/nove-vezbe.js`.
