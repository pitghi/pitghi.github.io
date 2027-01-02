#!/usr/bin/env bash
# Met en ligne le dossier points/ de la branche, sans ses tests : tout ce qui est sur main est servi par gabin-studio.fr.
#   bash points/tests/publier.sh message.txt           (message.txt : le message de commit ; --essai en plus : tout, sauf pousser)
# S'arrête sans rien publier si autre chose que points/ changerait, ou si un test arrivait sur main.
set -euo pipefail
arret() { echo "ARRÊT, rien n'est publié : $1" >&2; exit 1; }
pousser() { for i in 2 4 8 16 0; do git push -q "$@" && return 0; [ $i = 0 ] || sleep $i; done; return 1; }

MSG=$(realpath "${1:?donne le fichier du message de commit}"); ESSAI=${2:-}
cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
BRANCHE=$(git branch --show-current)
[ -s "$MSG" ] || arret "le message de commit est vide"
[ -n "$BRANCHE" ] && [ "$BRANCHE" != main ] || arret "pars de la branche de travail, pas de main"
[ -z "$(git status --porcelain)" ] || arret "des changements ne sont pas enregistrés sur la branche"
[ "$(git rev-parse --is-shallow-repository)" = false ] || arret "historique incomplet, lance d'abord : git fetch --unshallow origin main"
node points/tests/version.mjs --verifier || arret "lance node points/tests/version.mjs, puis enregistre"
git fetch -q origin main
git merge-base --is-ancestor origin/main HEAD || arret "main a avancé : git merge origin/main, rejoue les tests, puis recommence"

D=$(mktemp -d); trap 'git worktree remove --force "$D/main" 2>/dev/null || true; rm -rf "$D"' EXIT
git worktree add -q --detach "$D/main" origin/main
( cd "$D/main"
  git rm -rq points
  git checkout -q "$BRANCHE" -- points ':!points/tests'
  ! git diff --cached --quiet || arret "rien de nouveau à publier"
  [ -z "$(git diff --cached --name-only | grep -v '^points/' || true)" ] || arret "autre chose que points/ changerait"
  [ -z "$(git ls-files points/tests)" ] || arret "des tests arriveraient sur main"
  git commit -q -F "$MSG"
  git show --stat --format='%h %s' HEAD
  if [ "$ESSAI" = --essai ]; then echo "Essai : rien n'a été poussé."; else pousser origin HEAD:main || arret "main n'a pas pu être poussé"; fi )
[ "$ESSAI" != --essai ] || exit 0

git fetch -q origin main && git merge -q --no-edit origin/main
node points/tests/version.mjs --verifier && pousser -u origin "$BRANCHE"
echo "Publié : $(git rev-parse --short origin/main). Maintenant : bash points/tests/en-ligne.sh"
