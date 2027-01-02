#!/usr/bin/env bash
# Après une publication : attend que le site serve la nouvelle version, puis compare chaque fichier servi avec main.
#   bash points/tests/en-ligne.sh
# Le reste du site (accueil du studio, liens de partage de Maurice, Ravito) doit être intact lui aussi, et les tests introuvables.
set -uo pipefail
cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)" && git fetch -q origin main
SITE=https://gabin-studio.fr; VERSION=$(git show origin/main:points/sw.js | grep -o "VERSION = '[^']*'")
for i in $(seq 1 16); do curl -s -m 10 "$SITE/points/sw.js" | grep -qF "$VERSION" && break; [ "$i" != 16 ] || { echo "ÉCART : après 90 s, le site sert toujours une autre version que $VERSION"; exit 1; }; sleep 5; done
un() { # $1 : le fichier du dépôt ; $2 : son adresse
  code=$(curl -s -m 20 -o "$T/$(echo "$1" | tr / _)" -w '%{http_code}' "$SITE/$2?v=$Q")
  if [ "$code" = 200 ] && git show "origin/main:$1" | cmp -s - "$T/$(echo "$1" | tr / _)"; then echo "ok $1"; else echo "ÉCART $1 ($code)"; fi; }
export -f un; export SITE; export Q=$(date +%s) T=$(mktemp -d)
L=$( { git ls-tree -r --name-only origin/main points | sed -E 's#^(points/)index\.html$#\1index.html \1#; /index\.html /!s#^(.*)$#\1 \1#'
  printf '%s\n' 'index.html ./' 'ouvrir/index.html ouvrir/' 'ravito/plan/index.html ravito/plan/' '.well-known/apple-app-site-association .well-known/apple-app-site-association'
  } | xargs -P 8 -L 1 bash -c 'un "$1" "${2:-}"' _ )
rm -rf "$T"; echo "$L" | grep ÉCART; ATTENDUS=$(git ls-tree -r --name-only origin/main points | wc -l); BONS=$(echo "$L" | grep -c '^ok points/')
[ "$BONS" -gt 0 ] && [ "$BONS" = "$ATTENDUS" ] || { echo "ÉCART : $BONS fichiers du compteur vérifiés sur $ATTENDUS"; exit 1; }
echo "$BONS fichiers du compteur et $(echo "$L" | grep -vc '^ok points/\|ÉCART') pages du reste du site, identiques à main, $VERSION"
TESTS=$(curl -s -m 20 -o /dev/null -w '%{http_code}' "$SITE/points/tests/outils.mjs?v=$Q"); [ "$TESTS" = 404 ] && echo "tests introuvables sur le site : bien" || echo "ÉCART : les tests sont publics ($TESTS)"
! echo "$L" | grep -q ÉCART && [ "$TESTS" = 404 ]
