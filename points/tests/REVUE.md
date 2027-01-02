# La revue de la semaine

Chaque semaine, une session Claude reprend les neuf jeux du compteur de points
(https://gabin-studio.fr/points/) avec une seule question : tout ce qui peut
arriver dans une vraie partie se note-t-il, et vite ?

Paul l'a demandé le 2 janvier 2027 : « tester les scénarios des jeux, vérifier
qu'on n'a oublié aucun scénario de jeu et rajouter les scénarios qu'on aurait
éventuellement oubliés ou des scénarios où la saisie n'est pas optimale […]
qu'on vérifie que les mécanismes mis en place dans chaque jeu correspondent bien
à la réalité et que toutes les saisies de score sont bien possibles en fonction
de tous les cas possibles. On rajoute aussi les tests. »

Trois fois déjà, tout était testé et juste, et une vraie partie a montré un
trou. Les tests disent que l'app fait ce qu'on a prévu. La revue cherche ce
qu'on n'a pas prévu.

## 1. Préparer

Les tests et cette méthode ne sont que sur la branche
`claude/magical-pascal-b1jas7` de `pitghi/pitghi.github.io` : tout ce qui est
sur `main` est servi au public.

La tâche planifiée clone elle-même les deux dépôts. S'ils ne sont pas là, c'est
qu'ils manquent dans ses réglages : le dire à Paul et s'arrêter, car rien ne
pourrait être enregistré. Depuis le clone du site :

```
git rev-parse --is-shallow-repository        # « true » : git fetch --unshallow origin main, avant toute fusion
git fetch origin main claude/magical-pascal-b1jas7:refs/remotes/origin/claude/magical-pascal-b1jas7
git checkout -B claude/magical-pascal-b1jas7 origin/claude/magical-pascal-b1jas7
git merge --no-edit origin/main
```

L'historique complet ne pèse que 2 Mo. Rien à installer ni à construire : Node,
Playwright et Chromium sont là.

Lire `SITUATIONS.md` en entier, puis les dernières entrées sur le compteur de
points dans `JOURNAL.md` du dépôt `pitghi/Gabin` : elles disent ce que Paul a
déjà tranché.

## 2. Rejouer tous les tests

```
bash points/tests/tout.sh 1
bash points/tests/tout.sh 2
bash points/tests/en-ligne.sh
```

Chaque lot prend moins d'une minute. `en-ligne.sh` compare le site servi avec
`main`. Un échec passe avant tout le reste : trouver la cause, ne jamais
retirer ni assouplir un test pour qu'il passe.

## 3. Passer les neuf jeux en revue

Tous les jeux, chaque semaine, en commençant par la date la plus ancienne dans
`SITUATIONS.md`. Aller plus loin sur les deux ou trois plus anciens : livret
relu en entier, recherche sur le web, partie jouée écran par écran.

Pour chaque jeu :

1. **Relire le livret** (adresses en bas) et vérifier que chaque règle qui
   change un score a sa ligne dans `SITUATIONS.md`.
2. **Se raconter une vraie partie** : on distribue, on joue, une personne note
   pour tout le monde, on se trompe, quelqu'un s'en va. À deux, à quatre, au
   maximum. Avec des enfants. Dehors pour le Mölkky.
3. **Poser ces questions** à chaque événement :
   - Peut-il arriver plusieurs fois, à plusieurs personnes, ou pas du tout ?
     Zéro carte, zéro pli, zéro quille se valident-ils ?
   - L'app demande-t-elle un nombre que la personne doit calculer de tête, alors
     qu'elle pourrait toucher ce qui s'est passé ?
   - La règle se trouve-t-elle sous le nom du livret, à l'endroit où on la
     cherche ? Ou faut-il un détour que personne ne devine ?
   - Un écran laisse-t-il croire que quelque chose est déjà choisi ?
   - Si on s'est trompé, combien de touchers pour réparer, selon le moment où on
     s'en rend compte ?
   - Peut-on gagner un toucher sur ce qu'on fait à chaque manche ?
4. **Le jouer et regarder les écrans**, pas seulement les lire dans le code :
   `node points/tests/ecrans.mjs voir 390x664 '^flip' /tmp/vues`, puis ouvrir
   `/tmp/vues/planche.png`. Les écrans sont décrits dans `etats.mjs` : en ajouter
   pour une situation nouvelle.
5. **Chercher ce que disent les joueurs** (WebSearch) : questions de règles,
   variantes courantes, avis sur les autres compteurs de points, feuilles de
   score vendues avec le jeu. Une règle maison fréquente compte autant qu'une
   ligne du livret.

Écrire ce qu'on trouve dans `SITUATIONS.md` : une ligne dans le tableau si ça
marche, un point « À traiter » sinon. Mettre la date de revue à jour.

## 4. Corriger

- D'abord ce qui est impossible à noter, puis ce qui demande un détour, puis ce
  qui est lent. Cinq changements au plus par semaine, bien finis.
- Un changement, un test. Le test échoue sans le changement : le vérifier.
- Ne rien changer pour changer. Une semaine sans rien à corriger est une bonne
  semaine.
- Une règle incertaine ou une affaire de goût : ne pas trancher, poser la
  question à Paul dans le compte rendu.
- Les parties déjà commencées continuent : un nouveau champ de la sauvegarde est
  toujours facultatif (`P2 avant la mise à jour`).
- Si une règle manque sur l'écran « Règles », l'ajouter dans `regles.js`.

### Ce qui fait une bonne saisie ici

- Rien ne se distingue tant qu'on n'a rien touché.
- On touche ce qui s'est passé, le bouton montre le résultat, on valide.
- Un toucher par information, et le suivant arrive tout seul quand c'est sûr.
- Ce qui est rare ne ralentit pas ce qui est courant : un lien, un réglage.
- L'app prévient quand un compte ne tombe pas juste, mais laisse continuer.
- « Taper le score » reste un secours, jamais la seule façon de noter une règle
  du livret.
- Des mots de joueurs, sans jargon, en tutoyant. Les mots exacts du livret pour
  les cartes.
- Chaque jeu garde son univers : couleurs, lettres, formes.

## 5. Contrôler avant de rendre

```
python3 points/tests/insecables.py points/saisie.js      # chaque fichier de textes modifié, jamais sw.js
node points/tests/version.mjs                            # sans lui, les téléphones gardent l'ancienne version
bash points/tests/tout.sh 1
bash points/tests/tout.sh 2
node points/tests/ecrans.mjs controler 320x568,390x664,430x932 '^flip'      # le jeu modifié ; tous si app.css a changé
```

`ecrans.mjs controler` doit finir à zéro remarque. Regarder aussi les images de
chaque écran modifié, aux trois tailles. `P2 Vitesse` compte les touchers : si un
nombre monte, le justifier dans le compte rendu.

Enregistrer et pousser sur la branche `claude/magical-pascal-b1jas7`, un commit
par changement, le pourquoi dans le message. Si la branche a avancé entre-temps :
`git fetch`, `git merge`, tout rejouer, pousser. Jamais de `--force`.

## 6. Mettre en ligne

**Seulement si Paul l'a demandé**, pour cette fois ou pour toutes : le message de
la tâche planifiée le dit.

```
bash points/tests/publier.sh message.txt --essai     # montre ce qui partirait
bash points/tests/publier.sh message.txt
bash points/tests/en-ligne.sh
SITE=https://gabin-studio.fr/points/ bash points/tests/tout.sh 1
SITE=https://gabin-studio.fr/points/ bash points/tests/tout.sh 2
```

`publier.sh` n'envoie que `points/`, sans les tests, et s'arrête au moindre
doute. Ne pas publier à la main. Le reste du site ne se touche pas : accueil du
studio, `/ouvrir/` et `.well-known/` (liens de partage de Maurice),
`/ravito/plan/`, `CNAME`, `.nojekyll`.

## 7. Rendre compte

Si quelque chose a changé, une entrée en haut de `JOURNAL.md` dans
`pitghi/Gabin`, selon les règles écrites au début de ce fichier : ce qui a été
trouvé, pourquoi, ce qui a été décidé, sans nom de joueur.

À Paul, en français, en le tutoyant, quinze lignes au plus, sans jargon :

- ce qui ne pouvait pas se noter et qui se note maintenant ;
- ce qui est plus rapide, en touchers ;
- ce qui attend sa décision, une question à la fois ;
- si c'est en ligne ou non. Sinon finir par : « Réponds « publie » et je mets en
  ligne. »

Rien trouvé : le dire en deux lignes, avec ce qui a été vérifié.

## Livrets

Les lire avec `curl` dans un dossier à part, puis `pdftotext -layout`.

| Jeu | Adresse |
|---|---|
| Skull King, français 2022 | https://cdn.1j1ju.com/medias/eb/6c/1c-skull-king-regle-2022.pdf |
| Skull King, décompte de Rascal | https://cdn.shopify.com/s/files/1/0565/3230/4053/files/Skull_King_Rascal_Scoring.pdf |
| Skull King, anglais | https://cdn.shopify.com/s/files/1/0565/3230/4053/files/sk_rulebook_optimized.pdf?v=1652992950 |
| Skull King, extension | https://cdn.shopify.com/s/files/1/0565/3230/4053/files/Skull_King_Expansion_Rulebook_Web.pdf?v=1753214318 |
| Skull King, cartes de l'extension | https://cdn.shopify.com/s/files/1/0565/3230/4053/files/SKEP_Rule_cards_web.pdf?v=1760970363 |
| Uno, le français est dans le même fichier | https://service.mattel.com/instruction-sheets/files/W2087%20UNO%5BEnglish-French-German-Italian-Dutch-Spanish-Portuguese-Swedish-Finish-Danish-Norwegian-Polish-Czech-Slovak-Hungarian-Russian-Greek-Turkish-Arabic%5D%5B19A%5D.PDF.pdf |
| 6 qui prend | https://cdn.1j1ju.com/medias/e6/4b/d2-6-qui-prend-regle.pdf |
| Flip 7, français | https://flip-7.com/wp-content/uploads/2026/06/flip7_regles_fr_2.0.pdf |
| Flip 7, anglais | https://cdn.shopify.com/s/files/1/0611/3958/3198/files/25_FLIP_7_TB_RULES_C_Rev_9_2_25_ND.pdf?v=1756935535 |
| Vengeance, français | https://flip-7.com/wp-content/uploads/2026/10/flip7_vengeance_regles_fr.pdf |
| Vengeance, anglais | https://cdn.shopify.com/s/files/1/0611/3958/3198/files/26_FLIP_7_VENGEANCE_RULES_C.pdf?v=1770853610 |
| Skyjo | https://cdn.shopify.com/s/files/1/0354/4137/7413/files/skyjo-regle-du-jeu.pdf |
| Skyjo, extension | https://www.play-in.com/fr/produit/676111/skyjo-extension |
| Le Roi des Nains, 2021 | https://media.play-in.com/pdf/rules_games/le_roi_des_nains_-_Edition_2021_regles_fr.pdf |
| Le Roi des Nains, anglais | https://iellogames.com/wp-content/uploads/2022/04/Le-Roi-des-Nains-2021_Rulebook_EN.pdf |
| Le Roi des Nains, 2011 | https://cdn.1j1ju.com/medias/35/da/fb-the-dwarf-king-rulebook.pdf |
| Trio | https://www.cocktailgames.com/wp-content/uploads/2022/11/trio_regles_BD.pdf |
| Trio, questions fréquentes | https://www.cocktailgames.com/wp-content/uploads/2022/11/FAQ-Trio-5.pdf |
| Mölkky | https://molkky.world/download/regles-du-molkky |
| Mölkky, page de règles | https://www.molkky.world/fr/regles-du-molkky |

Ces sites sont les seuls que le réseau de l'environnement laisse lire, en plus
des dépôts de code et de paquets. La recherche web, elle, va partout.

play-in.com refuse souvent la lecture automatique (erreur 403) : ne pas insister
ni contourner. Le livret anglais du Roi des Nains dit la même chose, et pour
l'extension de Skyjo la recherche web suffit.
