// Les règles, résumées pour être consultées en pleine partie. Elles suivent les réglages choisis.
// Un bloc : 'texte' | { n: [étapes] } | { t: [[quoi, combien]] } (points) | { c: [[nom, effet]] } (cartes)

const skull = (r) => {
  const ext = r.version === 'extension', rascal = r.comptage === 'rascal';
  const cartes = { classique: '1 carte chacun à la première manche, 2 à la deuxième, jusqu’à 10', courte: '6 cartes chacun à la première manche, puis 7, 8, 9 et 10', eclair: '5 cartes chacun à chaque manche', paires: '2, 2, 4, 4, 6, 6, 8, 8, 10, puis 10 cartes', tourbillon: '9, 9, 7, 7, 5, 5, 3, 3, 1, puis 1 carte', barrage: '10 cartes chacun à chaque manche' }[r.format];
  return [
    { titre: 'Le but', corps: ['Annonce combien de plis tu vas gagner, puis gagnes-en exactement ce nombre. Après la dernière manche, le plus gros total l’emporte.'] },
    { titre: 'Une manche', corps: [{ n: [
      `Distribue les cartes : ${cartes}.`,
      'Chacun regarde sa main. À « Yo, ho, ho ! », tout le monde montre son pari avec les doigts, en même temps.',
      'La personne à gauche du donneur pose la première carte. Les autres suivent, dans le sens des aiguilles d’une montre.',
      'Si tu as la couleur demandée, tu dois la jouer. Une carte spéciale se joue quand tu veux.',
      'Qui gagne le pli entame le suivant.',
    ] }] },
    { titre: 'Qui bat quoi', corps: [{ c: [
      ['Skull King', 'Bat tout, sauf la sirène.'],
      ['Pirate', 'Bat les sirènes et tous les numéros.'],
      ['Sirène', 'Bat tous les numéros, et capture le Skull King.'],
      ['Noir', 'C’est l’atout : il bat le jaune, le vert et le violet.'],
      ['Jaune, vert, violet', 'Le plus grand numéro de la couleur demandée gagne.'],
      ['Fuite', 'Perd contre tout.'],
      ['Tigresse', 'Pirate ou fuite : tu le dis en la posant.'],
    ] },
    'À force égale, la première carte posée gagne, même s’il n’y a que des fuites. Sirène, pirate et Skull King dans le même pli : la sirène gagne.',
    'Si le pli s’ouvre sur une fuite, la carte suivante fixe la couleur. S’il s’ouvre sur un pirate, une sirène ou le Skull King, il n’y a pas de couleur à suivre.'] },
    { titre: 'Les points', corps: rascal
      ? ['Décompte de Rascal : tout le monde joue 10 points par carte distribuée, quel que soit son pari.', { t: [['Pari exact', 'Tout'], ['Un pli d’écart', 'La moitié'], ['Deux plis d’écart ou plus', '0']] }]
      : [{ t: [['Pari tenu', '20 par pli'], ['Pari raté', '−10 par pli d’écart'], ['Pari zéro tenu', '10 par carte distribuée'], ['Pari zéro raté', '−10 par carte distribuée']] }] },
    { titre: 'Les bonus', corps: [
      rascal ? 'Ils comptent en entier si le pari est exact, et pour moitié à un pli d’écart.' : r.bonusRates ? 'Dans cette partie, ils comptent même si le pari est raté.' : 'Ils comptent seulement si ton pari est tenu.',
      { t: [
        ['14 jaune, vert ou violet', '+10'], ['14 noir', '+20'], ['Sirène capturée par ton pirate', '+20'], ['Pirate capturé par ton Skull King', '+30'], ['Skull King capturé par ta sirène', '+40'],
        ...(ext ? [['Second capturé par ton Skull King ou ta sirène', '+30'], ['Monstre marin envoyé au Casier', '+20'], ['8 de l’extension', '+5'], ['7 de l’extension', '−5']] : []),
      ] },
      'Un 14 compte pour la personne qui le ramasse, même s’il vient de sa main. La Tigresse jouée en pirate compte comme un pirate.'] },
    { titre: 'Cartes en option', corps: [{ c: [
      ['Butin', 'Se joue comme une fuite. Tu t’allies avec la personne qui gagne le pli : si vos deux paris sont tenus, 20 points chacun.'],
      ['Kraken', 'Détruit le pli, personne ne le gagne. La personne qui aurait gagné entame le suivant.'],
      ['Baleine blanche', 'Les cartes spéciales perdent leur effet. Le plus grand numéro gagne, quelle que soit sa couleur. S’il n’y a que des cartes spéciales, le pli est défaussé et la personne qui a posé la Baleine entame le suivant.'],
    ] }, ext ? 'Kraken, Baleine et Raie sont des monstres marins. Plusieurs dans le même pli : le dernier posé s’applique. Si l’un d’eux ouvre le pli, il n’y a pas de couleur à suivre.' : 'Kraken et Baleine dans le même pli : le second posé s’applique. Si l’un des deux ouvre le pli, il n’y a pas de couleur à suivre.'] },
    { titre: 'Pouvoirs des pirates', corps: ['En option aussi. Gagne un pli avec un pirate et sers-toi de son pouvoir tout de suite. Au dernier pli, seul Harry agit encore.', { c: [
      ['Rosie la Douce', 'Choisis qui entame le pli suivant, toi ou quelqu’un d’autre.'],
      ['Will le Bandit', 'Pioche 2 cartes, puis défausse-en 2.'],
      ['Rascal le Flambeur', 'Mise 0, 10 ou 20 points. Tu les gagnes si ton pari est tenu, tu les perds sinon.'],
      ['Juanita Jade', 'Regarde les cartes qui n’ont pas été distribuées.'],
      ['Harry le Géant', 'Change ton pari de 1, en plus ou en moins.'],
    ] }] },
    ...(ext ? [{ titre: 'L’extension', corps: ['Ajoute les 7, les 8, les 0/14, le 15 joker et Mary Thorne. Les autres cartes sont au choix.', { c: [
      ['7 et 8 ajoutés', 'Un de chaque par couleur. Dans tes plis, un 8 ajoute 5 points et un 7 en enlève 5, si ton pari est tenu.'],
      ['0/14', 'Un par couleur. Dis « 0 » ou « 14 » en le posant. En 14, il ne donne pas de bonus.'],
      ['15 joker', 'Un 15 jaune, vert ou violet, jamais noir. Il prend la couleur demandée. S’il n’y en a pas encore, choisis-la.'],
      ['Mary Thorne', 'Un pirate de plus. Son pouvoir : désigne une carte sans la voir, dans la main de quelqu’un ou dans la tienne. Elle doit être jouée au pli suivant.'],
      ['Second', 'Bat tous les pirates, perd contre les sirènes et le Skull King. Les pirates qu’il capture ne rapportent rien, mais tu te sers de leurs pouvoirs.'],
      ['Dernière salve', 'Attends que tout le monde ait joué, puis pose une autre carte. Il t’en manquera une : tu ne joues pas le dernier pli de la manche.'],
      ['Raie tachetée', 'Comme la Baleine, mais c’est le plus petit numéro qui gagne.'],
      ['Supplice de la planche', 'À la fin du pli, retire un pirate, celui que tu veux : il ne gagne pas et ne rapporte rien.'],
      ['Casier de Davy Jones', 'Détruit tous les monstres marins du pli, même posés après lui. 20 points par monstre pour la personne qui l’a posé.'],
    ] }, 'La Dernière salve, le Supplice et le Casier ne gagnent jamais le pli. S’ils l’ouvrent, la carte suivante fixe la couleur.', 'Sirène, pirate et Second dans le même pli : la sirène gagne.', 'À 2 joueurs, enlève le 15 joker, les 0/14 et le Supplice de la planche.'] }] : []),
    { titre: 'À 2 joueurs, à 8', corps: [
      'À 2, distribue une troisième main à un fantôme, Barbe Grise. On retourne sa carte du dessus en deuxième, ou en premier s’il a gagné le pli précédent. Il ne parie pas et ne marque rien.',
      ext ? 'Avec toutes les cartes de l’extension, vous pouvez jouer les dix manches jusqu’à 9 joueurs.' : 'À 8, il n’y a pas assez de cartes pour finir : les manches à 9 et 10 cartes se jouent à 8 cartes.'] },
    { titre: 'Égalité à la fin', corps: ['Le livret n’en parle pas. Jouez une manche de plus pour départager les premiers.'] },
  ];
};

const uno = (r) => {
  const chacun = r.comptage === 'chacun';
  return [
    { titre: 'Le but', corps: [chacun ? `Vide ta main avant les autres. Chacun garde les points des cartes qui lui restent. Quand quelqu’un atteint ${r.cible}, le plus petit total gagne.` : `Vide ta main avant les autres. Tu marques les points des cartes qui leur restent. Premier à ${r.cible}.`] },
    { titre: 'Une manche', corps: [{ n: [
      'Distribue 7 cartes à chacun et retourne la première carte de la pioche. Si c’est une carte action, retourne la suivante.',
      'À ton tour, pose une carte de la même couleur, du même chiffre ou du même symbole. Un Joker va sur tout.',
      'Rien à poser ? Pioche une carte. Si elle convient, tu peux la jouer tout de suite.',
      'Il te reste une seule carte ? Dis « Uno ! ». Si on te surprend à l’oublier, pioche 2 cartes.',
      'La manche s’arrête dès que quelqu’un pose sa dernière carte.',
    ] }] },
    { titre: 'Les cartes', corps: [{ c: [
      ['+2', 'La personne suivante pioche 2 cartes et passe son tour.'],
      ['Inversion', 'Le sens du jeu s’inverse. À deux, c’est comme passer le tour de l’autre.'],
      ['Passe ton tour', 'La personne suivante ne joue pas.'],
      ['Joker', 'Choisis la couleur.'],
      ['Joker +4', 'Choisis la couleur, la personne suivante pioche 4 cartes et passe son tour. Permis seulement si tu n’as aucune carte de la couleur demandée.'],
      ['Changement de main', 'Rassemble et mélange toutes les mains, puis redistribue tout, en commençant par ta gauche. Choisis la couleur.'],
      ['Joker personnalisable', 'Applique la règle que vous avez écrite dessus. Choisis la couleur.'],
    ] }, 'Tu doutes du +4 posé contre toi ? Demande à voir la main de la personne. Si elle avait la couleur, c’est elle qui pioche 4 cartes. Sinon, tu en pioches 6.', 'Dans la règle officielle, les +2 et les +4 ne s’additionnent pas.'] },
    { titre: 'Les points', corps: [
      chacun ? 'Chacun compte les cartes qui lui restent en main.' : 'La personne qui a fini marque toutes les cartes restées chez les autres.',
      { t: [['Chiffres', 'Leur valeur'], ['+2, Inversion, Passe ton tour', '20'], ['Tous les Jokers', '50']] },
      'La dernière carte posée est un +2 ou un +4 ? La personne suivante pioche quand même, et ces cartes comptent.'] },
  ];
};

const six = (r) => [
  { titre: 'Le but', corps: ['Ramasse le moins de têtes de bœuf possible.'] },
  { titre: 'Une manche', corps: [{ n: [
    'Distribue 10 cartes à chacun. Pose 4 cartes visibles au milieu : elles ouvrent les 4 rangées.',
    'Chacun choisit une carte en secret, puis tout le monde la retourne en même temps.',
    'On place les cartes de la plus petite à la plus grande. Chacune va au bout de la rangée qui finit par le numéro plus petit le plus proche.',
    'Ta carte est la sixième de la rangée ? Ramasse les cinq autres : la tienne recommence la rangée.',
    'Ta carte est plus petite que toutes les fins de rangée ? Ramasse la rangée de ton choix, ta carte la remplace.',
    'Après dix tours, chacun compte les têtes de bœuf qu’il a ramassées. Les cartes ramassées ne retournent jamais en main.',
  ] }] },
  { titre: 'Les têtes de bœuf', corps: [{ t: [['Le 55', '7 têtes'], ['Doubles : 11, 22, 33, 44, 66, 77, 88, 99', '5 têtes'], ['Finit par 0 : 10, 20, 30…', '3 têtes'], ['Finit par 5 : 5, 15, 25…', '2 têtes'], ['Toutes les autres', '1 tête']] }] },
  { titre: 'La fin', corps: [`La partie s’arrête à la fin de la manche où quelqu’un atteint ${r.cible} têtes. Le plus petit total gagne.`, ...(r.cible === 67 ? [] : [r.cible === 66 ? 'Ta boîte dit « plus de 66 », comme les anciennes ? Règle la fin à 67.' : 'Dans la règle officielle, c’est 66.'])] },
  { titre: 'Une variante', corps: ['Ne garde que 10 cartes par personne, plus 4, en partant du 1 : de 1 à 34 à trois, de 1 à 44 à quatre. Tout le monde sait alors quelles cartes sont en jeu.'] },
];

const fin7 = (r) => ({ titre: 'La fin', corps: [`Dès que quelqu’un a ${r.cible} points ou plus à la fin d’une manche, le plus haut total gagne. Égalité en tête ? Tout le monde rejoue une manche.`] });

const combien7 = { titre: 'Combien de joueurs', corps: ['À partir de 3. Au-delà de 18, ajoutez un second paquet.'] };

const flip = (r) => [
  { titre: 'Le but', corps: ['Retourne des numéros tous différents, et arrête-toi avant de tomber sur un doublon.'] },
  { titre: 'Une manche', corps: [{ n: [
    'À ton tour, demande une carte ou dis stop.',
    'Stop : tes points sont à l’abri, tu attends la fin de la manche.',
    'Un numéro que tu as déjà ? Tu sautes, et tu marques 0.',
    'Sept numéros différents, c’est le Flip 7 : 15 points de plus, et la manche s’arrête pour tout le monde.',
    'Sinon, la manche finit quand plus personne n’est en jeu.',
  ] }] },
  { titre: 'Les points', corps: [{ n: ['Additionne tes numéros.', 'Tu as le ×2 ? Double cette somme.', 'Ajoute les bonus, de +2 à +10.', 'Flip 7 ? Ajoute 15.'] }, 'Exemple : 7 et 11, avec ×2 et +8, donnent 44.'] },
  { titre: 'Les cartes', corps: [{ c: [
    ['Numéros', 'De 0 à 12. Il y a douze 12, onze 11, dix 10, et ainsi de suite. Un seul 0.'],
    ['Bonus', 'Ils s’ajoutent à tes points et ne font jamais sauter. Le ×2 ne double ni les autres bonus ni les 15 points du Flip 7.'],
    ['Stop', 'Donne-la à une personne encore en jeu, ou garde-la : elle s’arrête et marque ses points.'],
    ['Trois à la suite', 'Donne-la à une personne encore en jeu, ou garde-la : elle reçoit les trois cartes suivantes, une par une. On s’arrête si elle saute ou réussit un Flip 7. Un Stop ou un Trois à la suite tiré entre-temps s’applique après.'],
    ['Seconde Chance', 'Annule un doublon : défausse les deux. Tu en reçois une deuxième ? Donne-la à quelqu’un qui n’en a pas. Elle ne se garde pas d’une manche à l’autre.'],
  ] }, 'Il ne reste que toi en jeu ? Le Stop et le Trois à la suite sont pour toi.'] },
  fin7(r),
  combien7,
];

const veng = (r) => {
  const sp = r.mode === 'sanspitie';
  return [
    { titre: 'Le but', corps: ['Retourne des numéros tous différents, arrête-toi avant le doublon, et gâche la manche des autres.'] },
    { titre: 'Une manche', corps: [{ n: [
      'À ton tour, demande une carte ou dis stop.',
      'Stop ne protège plus : jusqu’à la fin de la manche, les autres peuvent encore toucher à tes cartes.',
      'Un numéro que tu as déjà ? Tu sautes.',
      'Sept numéros différents, c’est le Flip 7 : 15 points de plus, et la manche s’arrête pour tout le monde.',
    ] }] },
    { titre: 'Les points', corps: [{ n: ['Additionne tes numéros.', 'Tu as le ÷2 ? Divise par deux, arrondi en dessous.', sp ? 'Enlève tes malus. Tu peux passer sous zéro.' : 'Enlève tes malus, sans passer sous zéro.', sp ? 'Flip 7 ? Ajoute 15, ou fais perdre 15 points à quelqu’un.' : 'Flip 7 ? Ajoute 15.'] }, 'Exemple : 4, 6, 9, 12, 13 et 13 font 57. Avec ÷2 et −4, il reste 24.'] },
    { titre: 'Numéros spéciaux', corps: [{ c: [
      ['Zéro', 'Tu marques 0, sauf si tu réussis un Flip 7. Tant qu’il est devant toi, tu ne peux pas t’arrêter.'],
      ['7 Porte-malheur', 'Défausse tes autres numéros et tes malus, et garde ce 7. Tu ne sautes pas, même si tu avais déjà un 7.'],
      ['13 Porte-bonheur', 'Tu as droit à deux 13. Les deux rapportent et comptent pour le Flip 7. Au troisième, tu sautes.'],
    ] }] },
    { titre: 'Les malus', corps: [sp ? 'De −2 à −10, et ÷2. Donne-les à qui tu veux, même à quelqu’un qui s’est arrêté ou qui a sauté.' : 'De −2 à −10, et ÷2. Donne-les à qui tu veux, même à quelqu’un qui s’est arrêté, mais pas à quelqu’un qui a sauté. S’il ne reste que toi, ils sont pour toi.', 'Le ÷2 ne touche ni les autres malus ni les 15 points du Flip 7.'] },
    { titre: 'Les actions', corps: ['Elles s’appliquent dès qu’elles sortent, à qui tu veux, toi compris, sauf à quelqu’un qui a sauté. Une personne arrêtée peut donc sauter, mais elle ne revient pas en jeu.', { c: [
      ['Juste une dernière !', 'La personne visée prend une dernière carte, puis s’arrête.'],
      ['Quatre à la suite', 'La personne visée retourne quatre cartes, une par une. On s’arrête si elle saute ou réussit un Flip 7. Les actions et les malus tirés s’appliquent après, si elle n’a pas sauté.'],
      ['Échange', 'Échange deux cartes visibles : une à toi contre une autre, ou celles de deux autres personnes.'],
      ['Vol', 'Prends une carte visible devant quelqu’un et pose-la devant toi.'],
      ['Défausse', 'Choisis une carte devant quelqu’un : elle part à la défausse.'],
    ] }, 'Aucune carte à viser ? Ignore l’Échange, le Vol ou la Défausse.'] },
    fin7(r),
    combien7,
    ...(sp ? [] : [{ titre: 'Mode Sans pitié', corps: ['Un score de manche peut être négatif, les malus visent aussi les personnes qui ont sauté, et un Flip 7 peut retirer 15 points à quelqu’un au lieu de t’en donner. À choisir avant de lancer la partie.'] }]),
  ];
};

const TEXTES = { skull, uno, six, flip, veng };
export const regles = (jeu, reglages) => TEXTES[jeu](reglages);
