#!/usr/bin/env bash
# Tous les tests du compteur, en deux lots pour ne pas étouffer la machine. Une minute et demie environ.
#   bash points/tests/tout.sh 1      calculs, Skull King, Uno, 6 qui prend, Flip 7, Vengeance, prénoms, corrections
#   bash points/tests/tout.sh 2      Skyjo, Nains, Trio, Mölkky, mises à jour, vitesse
#   bash points/tests/tout.sh        les deux, l'un après l'autre
# SITE=https://gabin-studio.fr/points/ devant la commande : les mêmes parties, jouées sur le vrai site.
# Seuls les échecs et le bilan s'affichent. Les captures d'écran des échecs sont dans le dossier indiqué à la fin.
set -uo pipefail
cd "$(dirname "$0")"; export SORTIE=${SORTIE:-$(mktemp -d)}; mkdir -p "$SORTIE" && [ -w "$SORTIE" ] || { echo "ÉCHEC : impossible d'écrire dans « $SORTIE »"; exit 1; }
P1='Skull|Prénoms|Clavier|animations|Adresses|refuse'; P2='lkky|rebondit|arrive|avant la mise|Règles et scores|nouvelle version|Vitesse'; LOTS=()
un() { "${@:2}" > "$SORTIE/$1.txt" 2>&1 || echo "arrêté sur une erreur" >> "$SORTIE/$1.txt"; }
if [ "${1:-1}" = 1 ]; then LOTS+=(calculs parties-1a parties-1b)
  un calculs node --test calcul.test.mjs & un parties-1a node parcours.mjs "$P1" & un parties-1b node parcours.mjs "^(?!.*($P1))" & wait
fi
if [ "${1:-2}" = 2 ]; then LOTS+=(parties-2a parties-2b); un parties-2a node parcours2.mjs "$P2" & un parties-2b node parcours2.mjs "^(?!.*($P2))" & wait; fi
[ ${#LOTS[@]} -gt 0 ] || { echo "ÉCHEC : lot inconnu, c'est 1, 2 ou rien"; exit 1; }
RATE=0
for l in "${LOTS[@]}"; do f="$SORTIE/$l.txt"
  echo "== $l : $(grep -hE 'Tout passe|raté\(s\)|^# (pass|fail)' "$f" | tr '\n' ' ')"
  # Un lot muet est un lot raté : il n'est bon que s'il dit ce qu'il a joué.
  if ! grep -qE '^(Tout passe :|# pass) [1-9]' "$f" || grep -qE '^(arrêté sur une erreur|# fail [1-9])' "$f"; then RATE=1; grep -vE '^(ok|✔|    ---|    \.\.\.|  ---|  \.\.\.|# Subtest)' "$f" | head -60; fi
done
[ $RATE = 0 ] || { echo "ÉCHEC. Détails et captures : $SORTIE"; exit 1; }
echo "TOUT PASSE"
