#!/bin/sh
# Podiže broj verzije u svim fajlovima aplikacije.
cd "$(dirname "$0")/public" || exit 1
n=$(sed -n "s/.*V = 'verzija-\([0-9]*\)'.*/\1/p" sw.js)
sed -i "s/verzija-$n\b/verzija-$((n + 1))/" sw.js index.html style.css app.js game.js gym.js trening.js mere.js && grep -c "verzija-$((n + 1))" sw.js index.html style.css app.js game.js gym.js trening.js mere.js
