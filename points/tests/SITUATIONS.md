# Ce qui arrive à la table, jeu par jeu

Pour chaque jeu : ce qui peut se passer en vrai dans une manche, comment on le
note dans l'app, et le test qui le garde. La revue de la semaine repart d'ici
(méthode : `REVUE.md`). Une situation qui n'est pas dans ces tableaux n'a jamais
été essayée.

Les tests cités : `C` = `calcul.test.mjs`, `P1` = `parcours.mjs`,
`P2` = `parcours2.mjs`, suivis de quelques mots du nom du scénario.

| Jeu | Dernière revue | Touchers d'une manche à 4 |
|---|---|---|
| Skull King, base et extension | 2027-01-02 | 14 |
| Uno | 2027-01-02 | 11 |
| 6 qui prend | 2027-01-02 | 9 |
| Flip 7 | 2027-01-02 | 17 |
| Flip 7 Vengeance | 2027-01-02 | 17 |
| Skyjo, base et extension | 2027-01-02 | 13 |
| Le Roi des Nains | 2027-01-02 | 15 |
| Trio | 2027-01-02 | 2 |
| Mölkky | 2027-01-02 | 8 par tour |

Ces nombres de touchers sont vérifiés par `P2 Vitesse`.

## Retours de vraies parties

Ce sont les meilleurs scénarios : ils ont tous échappé aux tests. Chacun dit
quel genre d'oubli chercher ailleurs.

| Retour | Ce qu'on avait raté | À chercher dans les autres jeux |
|---|---|---|
| Skull King : le pari était entouré avant qu'on touche, on le croyait déjà choisi | un écran juste, mais qui se lit de travers | tout ce qui se distingue avant le premier toucher |
| Mölkky : une seule quille possible, alors qu'on en fait tomber plusieurs | le calcul était juste, mais on demandait à la personne de compter elle-même | chaque fois que l'app demande un nombre au lieu de ce qui s'est passé |
| Skull King : Harry le Géant était introuvable, il fallait revenir aux paris | une règle possible, mais par un détour que personne ne devine | toute règle qu'on ne peut noter qu'en corrigeant ou en tapant le score |
| Harry était en ligne, mais pas sur le téléphone de Paul | une page ouverte gardait l'ancienne version | (réglé : elle se met à jour toute seule) |

## Partout

| Ce qui arrive | Comment on le note | Testé par |
|---|---|---|
| On ajoute, renomme, retire des joueurs, deux prénoms pareils, plusieurs d'un coup | panneau « Qui joue ? », une virgule sépare les prénoms | P1 Prénoms, P1 Clavier, C Prénoms |
| Quelqu'un arrive, part, ou revient en cours de partie | même panneau ; en revenant, on retrouve ses points | P1 un joueur part, P2 un autre arrive, C arrive, part et revient |
| On s'est trompé dans une manche déjà validée | Scores, toucher la manche, puis corriger ou « Supprimer cette manche » | P1 Corriger et supprimer, P1 Une correction, C Corriger |
| On s'arrête avant la fin, puis on reprend | Scores, « Terminer la partie ici », puis « Reprendre cette partie » | P1 Terminer, C Arrêter |
| On change l'objectif ou le décompte en route | Réglages : tout est recompté | P1 Corriger et supprimer |
| Le téléphone se verrouille, la page se ferme, se recharge ou se met à jour | rien à faire, tout est gardé à chaque toucher | P1 Recharger, P2 nouvelle version, P2 avant la mise à jour |
| On cherche une règle ou le classement au milieu d'une saisie | « Règles » et « Scores », puis retour au même point | P1 Règles et classement, P2 Règles et scores |
| On connaît déjà le total de quelqu'un, ou la table a une règle maison | « Taper le score », ou toucher le gros nombre | C Score tapé, P1 score tapé |
| Un doigt qui rebondit, ou qui va très vite | compté une fois, rien n'est sauté | P1 Touchers très rapides, P2 rebondit |
| Égalité à la fin | victoire partagée, ou manche en plus si la règle la demande | C et P1/P2 de chaque jeu |

## Skull King, base et extension

Chacun annonce son pari, un toucher par personne. Après la manche : les plis
gagnés, puis les bonus, qui ne s'affichent que s'ils rapportent.

| Ce qui arrive | Comment on le note | Testé par |
|---|---|---|
| Pari tenu, raté, ou pari zéro | toucher les plis gagnés | C pari tenu, pari raté, pari zéro ; P1 dix manches |
| On change d'avis avant de jouer, ou on a mal noté un pari | retoucher la personne, ou « Paris » en haut | P1 rien n'est choisi d'avance |
| 14 de couleur, 14 noir, Sirène, Pirate, Skull King capturés | un jeton par carte, à toucher autant de fois qu'il y en a | C bonus, P1 dix manches |
| Alliance avec le Butin | jeton « Butin », pour les deux alliés, s'ils ont tous deux tenu leur pari | C bonus |
| Mise de Rascal | jeton « Rascal » : 10, 20, rien | C mise de Rascal |
| Harry le Géant | jeton « Harry » : pari +1, −1, inchangé | C Harry, P1 Harry |
| Kraken ou Baleine : un pli que personne ne gagne | les plis ne tombent pas juste, l'app prévient et laisse continuer | P1 plis en trop ou manquants |
| Extension : Second, monstres, 7 et 8 | jetons en plus quand la boîte d'extension est choisie | C extension |
| 8 joueurs et plus : pas assez de cartes aux dernières manches | le nombre de cartes se règle tout seul, et se change à la main | P1 à 8 joueurs, C cartes distribuées |
| À deux, avec Barbe Grise, le fantôme | ses plis ne sont à personne : pas d'alerte | P1 Skull King à deux |
| Manches plus courtes | réglage « Manches » : les formats du livret | C cartes distribuées |
| Décompte de Rascal | réglage « Décompte » | C décompte de Rascal |
| Égalité après la dernière manche | une manche de départage est proposée | C manche de départage |
| La table garde les bonus d'un pari raté | réglage « Bonus quand le pari est raté » | C bonus gardés |

À traiter :

1. **Décompte de Rascal, boulet de canon.** Le livret 2022 (p. 17 et 18) laisse
   chacun choisir à chaque manche : chevrotine, main ouverte (ce que l'app
   compte), ou boulet de canon, poing fermé : 15 points par carte si le pari est
   exact, zéro sinon. Impossible à noter aujourd'hui.
2. **Nombre impair de Butins.** Une alliance paie deux personnes, donc le total
   des Butins comptés est pair quand les deux paris sont tenus. L'app ne dit rien
   si une seule des deux l'a noté. À vérifier avec le cas où l'allié a raté son
   pari avant d'ajouter une alerte.

À vérifier : les bonus des vieilles éditions, que des tables ont encore.

## Uno

On touche qui a fini, puis les cartes qui restent aux autres, une par une.

| Ce qui arrive | Comment on le note | Testé par |
|---|---|---|
| Une personne pose sa dernière carte | son prénom, puis les cartes des autres ; 20 par action, 50 par Joker | C valeur des cartes, P1 partie en 500 |
| Plusieurs fois la même carte | la toucher plusieurs fois, le compte s'affiche dessus | P1 partie en 500 |
| Les autres piochent à cause de la dernière carte (+2, +4) | leurs cartes piochées comptent aussi : on les touche | rien de particulier à tester |
| On s'est trompé de gagnant | « Changer », avant de compter les cartes | P1 partie en 500 |
| Une carte de trop | « Annuler » | P1 partie en 500 |
| Chacun garde ses points, le plus petit total gagne | réglage « Qui marque ? » | C chacun garde, P1 Uno au hasard |
| Autre objectif que 500 | réglage, ou un nombre tapé | P1 Uno au hasard |

À traiter :

1. **Juste compter les manches gagnées.** Le livret dit que les points sont
   facultatifs, et beaucoup de familles ne comptent que les victoires. L'app
   oblige à compter les cartes. Trio sait déjà le faire : même idée, un toucher
   sur la personne qui a fini.
2. **Mauvais gagnant, remarqué trop tard.** « Changer » disparaît dès la première
   carte comptée. Il faut alors tout annuler, carte par carte, alors que l'app
   sait déjà passer le tas à la bonne personne.

## 6 qui prend

Le total de têtes de chacun, tapé, ou carte par carte avec les cinq symboles.

| Ce qui arrive | Comment on le note | Testé par |
|---|---|---|
| On a ramassé des cartes | +1, +2, +3, +5, +7, ou le nombre au clavier | C têtes de bœuf, P1 partie en 66 |
| On n'a rien ramassé | « Rien » | P1 partie en 66 |
| Le total dépasse les 171 têtes du jeu | l'app prévient | P1 6 qui prend au hasard |
| Quelqu'un atteint 66 | la partie s'arrête, le plus petit total gagne | C 66 pile |
| Deux personnes à égalité | victoire partagée | C victoire partagée |
| Jusqu'à 10 joueurs | oui | P1 6 qui prend au hasard |

À traiter :

1. **Nombre de manches fixé d'avance.** Le livret le permet. Aujourd'hui il faut
   penser à terminer la partie à la main.

À vérifier : la partie s'arrête à 66 ou au-dessus de 66 selon les éditions.

## Flip 7

On touche les cartes qu'on a devant soi à la fin de la manche.

| Ce qui arrive | Comment on le note | Testé par |
|---|---|---|
| On s'arrête avec des cartes | les numéros, puis les bonus et le ×2 | C bonus, ×2, P1 partie en 200 |
| On tire un numéro qu'on a déjà | « Doublon », même sans toucher ses cartes | C doublon, P1 partie en 200 |
| Sept numéros différents | les 15 points s'ajoutent tout seuls | C Flip 7, P1 partie en 200 |
| Gelé, trois cartes d'un coup, seconde chance | rien de plus : on compte ce qui reste devant soi | rien de particulier à tester |
| Que des cartes bonus, aucun numéro | les bonus seuls suffisent | P1 partie en 200 |
| Égalité au-dessus de 200 | on rejoue une manche | C à égalité en tête, P1 égalité au-dessus |

À traiter :

1. **Finir sans aucune carte.** Un Stop reçu d'entrée, par exemple. Le bouton
   reste éteint tant qu'on n'a rien touché : il faut ruser avec le « 0 »,
   « Doublon » ou « Taper le score ». Il faudrait un « Aucune carte », comme
   « Plus une seule » à Skyjo.

## Flip 7 Vengeance

Comme Flip 7, avec les malus des autres devant soi.

| Ce qui arrive | Comment on le note | Testé par |
|---|---|---|
| ÷2, puis les malus, jamais sous zéro | toucher les malus | C ÷2 arrondi, P1 manches calculées |
| Les deux 13 | deux touches « 13 » | P1 manches calculées |
| Le Zéro : tout est perdu, sauf avec un Flip 7 | toucher le 0 | C le Zéro |
| Cartes volées, échangées, défaussées | rien de plus : on compte ce qui reste devant soi | rien de particulier à tester |
| Sans pitié : scores négatifs, 15 points retirés à quelqu'un | réglage « Mode », puis « Tes 15 points » | C Sans pitié, P1 sans pitié |
| On s'est trompé partout | « Tout effacer » | P1 manches calculées |

À traiter :

1. **Finir sans aucune carte.** Plus fréquent qu'à Flip 7, puisqu'on peut se
   faire voler ou défausser sa dernière carte. Même correction.

## Skyjo, base et extension

Qui a fini, puis les cartes visibles de chacun : touchées, ou leur somme.

| Ce qui arrive | Comment on le note | Testé par |
|---|---|---|
| La personne qui a fini n'est pas seule à avoir le moins | son score double tout seul, s'il est positif | C qui finit, P2 partie en 100 |
| On connaît déjà sa somme | « Taper la somme », et l'app s'en souvient | P2 mauvaise personne |
| On n'a plus une seule carte | « Plus une seule » | P2 plus une seule carte |
| On s'est trompé de personne | « Changer » | P2 mauvaise personne |
| Un nombre de cartes impossible | l'app prévient | P2 carte en trop |
| Extension : 13, −4, Étoiles | réglage « Cartes » | C extension comprise, P2 l'extension |
| Deux plus petits scores | victoire partagée | P2 Skyjo en 50 |

À vérifier : l'égalité à l'extension, et la valeur de deux Étoiles.

## Le Roi des Nains

On recopie la quête, puis chacun compte ce qu'elle demande.

| Ce qui arrive | Comment on le note | Testé par |
|---|---|---|
| Une quête à une ou deux lignes | toucher ce qui compte, régler la valeur | C exemples des livrets, P2 sept donnes |
| Une quête trop spéciale | « Taper les points » | P2 sept donnes |
| On s'est trompé de quête | « Changer la quête » | P2 compte faux signalé |
| Carte spéciale qui donne ou retire des points | « Carte spéciale », + et − | P2 sept donnes |
| Le compte ne tombe pas juste | l'app prévient | P2 compte faux signalé |
| Égalité après la dernière donne | on en rejoue une | C sept donnes, P2 égalité |
| Trois, quatre ou cinq joueurs | le nombre de cartes suit | C plis par donne |

À vérifier : la liste complète des vingt tuiles, jamais vue en entier. Chaque
tuile retrouvée se compare à l'écran « Que dit la quête ? ».

## Trio

Le prénom de qui gagne la manche, ou les trios au fur et à mesure.

| Ce qui arrive | Comment on le note | Testé par |
|---|---|---|
| Trois trios, ou le trio de 7 | le prénom, ou chaque trio avec son numéro | C Trio, P2 trio par trio |
| Mode Picante : deux trios liés | réglage ; l'app dit lesquels viser | C deux trios liés |
| Par équipes de deux | réglage, à 4 ou 6 | C par équipes, P2 par équipes |
| Un trio donné à la mauvaise personne | le toucher pour l'enlever | P2 trio par trio |
| On joue jusqu'à tant de manches, ou sans fin | réglage « La partie s'arrête » | P2 premier à 3, P2 juste le gagnant |

Rien à traiter.

## Mölkky

Les quilles tombées, touchées sur l'écran comme elles sont sur l'herbe.

| Ce qui arrive | Comment on le note | Testé par |
|---|---|---|
| Une quille, ou plusieurs | toucher chaque quille tombée, puis « Valider » | C une quille vaut, P2 toutes les quilles |
| Lancer raté, ligne mordue | « Raté » | P2 partie calculée |
| Trois ratés de suite | éliminé, ou retour à zéro selon le réglage | C trois ratés |
| On dépasse 50 | retour à 25, annoncé avant de valider | C 50 pile, P2 partie calculée |
| On s'est trompé de lancer | « Annuler », même après la fin | P2 annuler un lancer |
| Quelqu'un passe son tour, ou lance avant son tour | toucher son prénom en haut | P2 laisser passer, C passer son tour |
| On joue par équipes | une équipe est un joueur : « Les Rouges » | note dans « Qui joue ? » |

À traiter :

1. **Match en plusieurs parties.** Un match officiel se gagne en deux parties,
   et la troisième commence par l'équipe qui a le plus de points sur les deux
   premières. L'app ne garde qu'une partie à la fois.

À vérifier : continuer pour la deuxième place quand quelqu'un a fait 50, et le
classement d'une personne éliminée.
