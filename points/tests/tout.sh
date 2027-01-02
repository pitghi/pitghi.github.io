#!/usr/bin/env bash
# Tous les tests du compteur, en deux lots pour ne pas étouffer la machine. Une minute et demie environ.
#   bash points/tests/tout.sh 1      calculs, Skull King, Uno, 6 qui prend, Flip 7, Vengeance, prénoms, corrections
#   bash points/tests/tout.sh 2      Skyjo, Nains, Trio, Mölkky, mises à jour, vitesse
#   bash points/tests/tout.sh        les deux, l'un après l'autre
# SITE=https://gabin-studio.fr/points/ devant la commande : les mêmes parties, jouées sur le vrai site.
# Seuls les échecs et le bilan s'affichent. Les captures d'écran des échecs sont dans le dossier indiqué à la fin.
set -uo pipefail
cd "$(dirname "$0")"; export SORTIE=${SORTIE:-$(mktemp -d)}
P1='Skull|Prénoms|Clavier|animations|Adresses|refuse'; P2='lkky|rebondit|arrive|avant la mise|Règles et scores|nouvelle version|Vitesse'
un() { "${@:2}" > "$SORTIE/$1.txt" 2>&1 || echo "$1" >> "$SORTIE/echecs"; }
rm -f "$SORTIE/echecs"
if [ "${1:-1}" = 1 ]; then
  un calculs node --test calcul.test.mjs & un parties-1a node parcours.mjs "$P1" & un parties-1b node parcours.mjs "^(?!.*($P1))" & wait
fi
if [ "${1:-2}" = 2 ]; then un parties-2a node parcours2.mjs "$P2" & un parties-2b node parcours2.mjs "^(?!.*($P2))" & wait; fi
for f in "$SORTIE"/parties-*.txt "$SORTIE"/calculs.txt; do [ -f "$f" ] || continue
  echo "== $(basename "$f" .txt) : $(grep -hE 'Tout passe|scénarios? raté|^# (pass|fail)' "$f" | tr '\n' ' ')"; grep -q "$(basename "$f" .txt)" "$SORTIE/echecs" 2>/dev/null && grep -vE '^(ok|✔|    ---|    \.\.\.|  ---|  \.\.\.|# Subtest)' "$f" | head -60; done
if [ -f "$SORTIE/echecs" ]; then echo "ÉCHEC. Détails et captures : $SORTIE"; exit 1; fi
echo "TOUT PASSE"
