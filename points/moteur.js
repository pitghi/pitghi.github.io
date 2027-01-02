// Compteur de points : le calcul, et rien d'autre.
// Aucun affichage ici, aucune dépendance : ce fichier peut passer tel quel dans une app.
//
// Une partie : { jeu, joueurs: [{ id, nom }], reglages, manches: [{ saisies: { [id]: saisie }, … }], sup, arretee }
// Une manche garde aussi, selon le jeu : `cartes` (Skull King), `gagnant` (qui a fini : Uno, Skyjo ; qui a gagné : Trio),
// `tuile` (la quête du Roi des Nains) ou `file` (l'ordre des lancers au Mölkky, où une manche est un tour de table).
// Une saisie garde ce qui a été touché (cartes, plis, têtes), jamais les points :
// tout est recalculé, donc corriger une vieille manche ou un réglage suffit.
// `force` est un score tapé à la main : il remplace le calcul.

const somme = (l) => l.reduce((a, b) => a + b, 0);

/* ---------- Skull King ---------- */

export const BONUS_SKULL = [
  { cle: 'c14', nom: '14', teintes: ['#E0A800', '#2E8B57', '#7A4FA3'], points: 10, max: 3, dit: '14 jaune, vert ou violet dans tes plis' },
  { cle: 'n14', nom: '14', teintes: ['#08232A'], points: 20, max: 1, dit: '14 noir dans tes plis' },
  { cle: 'sirene', nom: 'Sirène', points: 20, max: 2, dit: 'Sirène capturée par ton pirate' },
  { cle: 'pirate', nom: 'Pirate', points: 30, max: 6, dit: 'Pirate capturé par ton Skull King' },
  { cle: 'roi', nom: 'Skull King', points: 40, max: 1, dit: 'Skull King capturé par ta sirène' },
  { cle: 'butin', nom: 'Butin', points: 20, max: 2, exact: true, dit: 'Alliance du butin, si les deux paris sont tenus' },
  { cle: 'second', nom: 'Second', points: 30, max: 1, ext: true, dit: 'Second capturé par ton Skull King ou ta sirène' },
  { cle: 'monstre', nom: 'Monstre', points: 20, max: 3, ext: true, dit: 'Monstre marin envoyé au Casier de Davy Jones' },
  { cle: 'huit', nom: '8 ajouté', points: 5, max: 4, ext: true, exact: true, dit: '8 de l’extension dans tes plis' },
  { cle: 'sept', nom: '7 ajouté', points: -5, max: 4, ext: true, exact: true, dit: '7 de l’extension dans tes plis' },
];

export const FORMATS_SKULL = {
  classique: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  paires: [2, 2, 4, 4, 6, 6, 8, 8, 10, 10],
  courte: [6, 7, 8, 9, 10],
  eclair: [5, 5, 5, 5, 5],
  tourbillon: [9, 9, 7, 7, 5, 5, 3, 3, 1, 1],
  barrage: [10, 10, 10, 10, 10, 10, 10, 10, 10, 10],
};

const extension = (r) => r.version === 'extension';
export const bonusSkull = (r) => BONUS_SKULL.filter((b) => extension(r) || !b.ext)
  .map((b) => (b.cle === 'pirate' && extension(r) ? { ...b, max: 7 } : b));

// 70 cartes dans la boîte sans les cartes avancées ; 93 avec elles et l'extension.
// À 8 joueurs, les deux dernières manches se jouent donc à 8 cartes.
export const cartesMaxSkull = (r, nbJoueurs) => Math.min(10, Math.floor((extension(r) ? 93 : 70) / Math.max(1, nbJoueurs)));

export function cartesSkull(partie, index) {
  const f = FORMATS_SKULL[partie.reglages.format] || FORMATS_SKULL.classique;
  return Math.min(f[Math.min(index, f.length - 1)], cartesMaxSkull(partie.reglages, partie.joueurs.length));
}

export const nbManchesSkull = (partie) => (FORMATS_SKULL[partie.reglages.format] || FORMATS_SKULL.classique).length + (partie.sup || 0);

// Harry le Géant, un pouvoir en option : qui gagne un pli avec lui peut changer son pari de 1. On garde le pari annoncé à côté.
export const pariFinal = (s) => (s.pari == null ? null : s.pari + (s.harry || 0));
// Ce que donne chaque toucher sur « Harry » : d'abord le sens qui rapproche des plis gagnés, puis l'autre, puis plus rien.
export const toursHarry = (s, cartes) => (s.plis ? [0, ...(s.plis < s.pari ? [-1, 1] : [1, -1]).filter((n) => s.pari + n >= 0 && s.pari + n <= cartes)] : [0]);

export function scoreSkull(s, cartes, r) {
  const pari = pariFinal(s), ecart = Math.abs(pari - s.plis), tenu = ecart === 0;
  // `exacts` : butin, 7 et 8 de l'extension, qui ne comptent qu'avec un pari exact, dans tous les modes.
  let captures = 0, exacts = 0;
  for (const b of bonusSkull(r)) {
    const n = Math.min(b.max, (s.bonus && s.bonus[b.cle]) || 0);
    if (b.exact) exacts += n * b.points; else captures += n * b.points;
  }
  // La mise de Rascal se gagne ou se perd avec le pari : ce n'est pas un bonus.
  const mise = tenu ? s.rascal || 0 : -(s.rascal || 0);
  let base, bonus, demi = false;
  if (r.comptage === 'rascal') {
    // Décompte de Rascal : tout le monde joue 10 points par carte distribuée, quel que soit son pari.
    // Au boulet de canon, une option du livret, c'est 15 par carte ou rien : plus de moitié à un pli d'écart.
    demi = ecart === 1 && !s.boulet;
    base = tenu ? (s.boulet ? 15 : 10) * cartes : demi ? 5 * cartes : 0;
    bonus = tenu ? captures + exacts : demi ? captures / 2 : 0;
  } else {
    base = pari === 0 ? (tenu ? 10 : -10) * cartes : tenu ? 20 * pari : -10 * ecart;
    bonus = tenu ? captures + exacts : r.bonusRates ? captures : 0;
  }
  const total = base + bonus + mise;
  return { tenu, demi, base, bonus, mise, total: s.force ?? total, force: s.force != null };
}

/* ---------- Uno ---------- */

export const CARTES_UNO = {
  0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8, 9: 9,
  plus2: 20, inversion: 20, passe: 20, joker: 50, plus4: 50,
  special: 50, // les autres Jokers : Changement de main, Joker personnalisable
};

export function scoreUno(s) {
  const pile = (s && s.pile) || [];
  const famille = (f) => somme(pile.filter((c) => f.includes(c)).map((c) => CARTES_UNO[c]));
  const chiffres = somme(pile.filter((c) => !isNaN(c)).map((c) => CARTES_UNO[c]));
  const actions = famille(['plus2', 'inversion', 'passe']), jokers = famille(['joker', 'plus4', 'special']);
  const force = s && s.force != null;
  return { chiffres, actions, jokers, nb: pile.length, total: force ? s.force : chiffres + actions + jokers, force };
}

/* ---------- 6 qui prend ---------- */

export const tetesDe = (carte) => (carte === 55 ? 7 : carte % 11 === 0 ? 5 : carte % 10 === 0 ? 3 : carte % 5 === 0 ? 2 : 1);
export const TETES_MAX = 171; // toutes les têtes des 104 cartes

/* ---------- Flip 7 ---------- */

export const MODIFS_FLIP = ['×2', '+2', '+4', '+6', '+8', '+10'];

export function scoreFlip(s) {
  const nums = s.n.map(Number), total7 = nums.length === 7;
  const numeros = somme(nums), double = s.m.includes('×2');
  const plus = somme(s.m.filter((v) => v[0] === '+').map((v) => +v.slice(1)));
  const calcule = s.saute ? 0 : numeros * (double ? 2 : 1) + plus + (total7 ? 15 : 0);
  return { numeros, double, plus, flip7: total7 && !s.saute, saute: !!s.saute, total: s.force ?? calcule, force: s.force != null };
}

/* ---------- Flip 7 Vengeance ---------- */

export const MODIFS_VENG = ['÷2', '−2', '−4', '−6', '−8', '−10'];
export const valeurVeng = (c) => (c === '13b' ? 13 : Number(c)); // le second 13, permis par le Porte-bonheur

export function scoreVeng(s, r) {
  const sansPitie = r.mode === 'sanspitie';
  const numeros = somme(s.n.map(valeurVeng)), flip7 = s.n.length === 7 && !s.saute;
  const moitie = s.m.includes('÷2'), moins = somme(s.m.filter((v) => v[0] === '−').map((v) => +v.slice(1)));
  const zero = s.n.includes('0') && !flip7 && !s.saute;
  const offert = flip7 && sansPitie && s.cible != null; // les 15 points sont retirés à quelqu'un d'autre
  let t;
  if (s.saute) t = sansPitie ? -moins : 0;
  else if (zero) t = 0;
  else {
    t = (moitie ? Math.floor(numeros / 2) : numeros) - moins;
    if (!sansPitie) t = Math.max(0, t);
    if (flip7 && !offert) t += 15;
  }
  t = t || 0; // pas de « −0 »
  return { numeros, moitie, moins, flip7, zero, offert, saute: !!s.saute, total: s.force ?? t, force: s.force != null };
}

/* ---------- Skyjo ---------- */

const suite = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String(a + i));
export const cartesSkyjo = (r) => (extension(r) ? ['-4', ...suite(-2, 13), 'etoile'] : suite(-2, 12));
export const valeurSkyjo = (c) => (c === 'etoile' ? 20 : +c); // une Étoile encore devant soi coûte 20 points
export const GRILLE_SKYJO = 12;

export function scoreSkyjo(s) {
  const cartes = somme(s.c.map(valeurSkyjo));
  return { cartes, nb: s.c.length, total: s.force ?? cartes, force: s.force != null };
}

// Qui termine la manche sans avoir, seul, le plus petit score double ses points, sauf s'ils sont nuls ou négatifs.
export function doubleSkyjo(p, m) {
  const de = (id) => (estSaisi(p, m, id) ? scoreSkyjo(m.saisies[id]).total : null), fini = de(m.gagnant);
  return fini > 0 && p.joueurs.some(({ id }) => id !== m.gagnant && de(id) != null && de(id) <= fini);
}

/* ---------- Le Roi des Nains ---------- */

// Cartes en main, donc plis par donne : 13 à trois joueurs, 10 à quatre, 8 à cinq.
export const plisNains = (n) => Math.floor(40 / Math.max(3, n));

// Ce que les tuiles Quête font compter. `points` : la valeur la plus courante. `max` : ce qu'un joueur peut en avoir.
// `en` : combien il y en a dans une donne, pour repérer un oubli. La carte spéciale peut en ajouter un par couleur.
const couleur = { points: 1, max: () => 14, plus: 1 };
export const OBJETS_NAINS = {
  chevalier: { ...couleur, nom: 'Chevaliers', un: 'Chevalier', en: () => 13 },
  nain: { ...couleur, nom: 'Nains', un: 'Nain', en: (n) => (n === 3 ? 12 : 13) }, // à trois, le 2 Nain reste dans la boîte
  gobelin: { ...couleur, nom: 'Gobelins', un: 'Gobelin', en: () => 13 },
  roi: { nom: 'Rois', un: 'Roi', points: 3, max: () => 3, en: () => 3 },
  dame: { nom: 'Dames', un: 'Dame', points: 3, max: () => 3, en: () => 3 },
  troisquatre: { nom: '3 et 4', un: '3 ou 4', points: 4, max: () => 6, en: () => 6 },
  sixsept: { nom: '6 et 7', un: '6 ou 7', points: 4, max: () => 6, en: () => 6 },
  carte: { nom: 'Autres cartes', court: 'Autres', un: 'carte de la quête', points: 1, max: () => 13 },
  pli: { nom: 'Plis', un: 'pli', points: 1, max: plisNains, en: plisNains },
  fin: { nom: '4 derniers plis', un: 'pli parmi les 4 derniers', points: 2, max: () => 4, en: () => 4 },
  serie: { nom: 'Plis d’affilée', un: 'pli de ta plus longue série', points: 2, max: plisNains },
  voisin: { nom: 'Plis du voisin', un: 'pli de ton voisin', points: 1, max: plisNains, en: plisNains },
  objectif: { nom: 'Objectif', un: 'objectif réussi', points: 5, max: () => 1 },
};
export const LIGNES_TUILE = 2;

// tuile : [[objet, points], …], ce qui est écrit sur la face choisie. `carte` : l'effet de la carte spéciale.
export function scoreNains(s, tuile) {
  const lignes = (tuile || []).map(([o, points]) => (s.n[o] || 0) * points);
  return { lignes, carte: s.carte || 0, total: s.force ?? somme(lignes) + (s.carte || 0), force: s.force != null };
}

/* ---------- Trio ---------- */

export const NUMEROS_TRIO = suite(1, 12).map(Number);
// Deux trios sont liés quand leur somme ou leur différence fait 7.
export const liesTrio = (a) => NUMEROS_TRIO.filter((b) => a !== b && (a + b === 7 || Math.abs(a - b) === 7));
export const gagneTrio = (t, r) => t.includes(7) || (r.mode === 'picante' ? t.some((a) => liesTrio(a).some((b) => t.includes(b))) : t.length >= 3);

// Par équipes de deux, à 4 ou à 6 : on joue avec la personne assise en face. Sinon, une équipe par personne.
export function equipesTrio(p) {
  const l = p.joueurs, moitie = l.length / 2;
  return p.reglages.equipes && (moitie === 2 || moitie === 3) ? l.slice(0, moitie).map((j, i) => [j, l[i + moitie]]) : l.map((j) => [j]);
}
export const triosDe = (equipe, m) => equipe.flatMap(({ id }) => (m.saisies[id] ? m.saisies[id].t : []));

// L'équipe qui gagne la manche : désignée à la main, ou déduite de ses trios. null tant que personne n'a gagné.
export function vainqueurTrio(p, m) {
  const l = equipesTrio(p);
  return (m.gagnant != null ? l.find((q) => q.some((j) => j.id === m.gagnant)) : l.find((q) => gagneTrio(triosDe(q, m), p.reglages))) || null;
}

/* ---------- Mölkky ---------- */

// On rejoue tous les lancers dans l'ordre, tour en cours compris. 50 pile gagne, au-delà on retombe à 25,
// trois lancers ratés de suite éliminent (ou remettent à zéro, en option). Quand il ne reste qu'une personne, elle gagne.
// Les lancers notés après la fin ne comptent pas : corriger un vieux lancer peut donc terminer la partie plus tôt.
// Une seule quille tombée : son numéro. Plusieurs : leur nombre. Aucune : zéro, c'est un raté.
export const pointsMolkky = (q) => (q.length === 1 ? q[0] : q.length);

export function deroule(p) {
  const etats = Object.fromEntries(p.joueurs.map((j) => [j.id, { score: 0, rates: 0, elimine: false, trop: false, dernier: null }])), lus = [];
  let gagnant = null;
  for (const m of p.brouillon ? [...p.manches, p.brouillon] : p.manches) {
    const tour = {}; lus.push(tour);
    for (const id of m.file) {
      const x = etats[id], n = m.saisies[id] && m.saisies[id].n;
      if (gagnant || !x || x.elimine || n == null) continue;
      tour[id] = x.dernier = n;
      x.trop = x.score + n > p.reglages.cible; // le dernier lancer a dépassé
      if (n) { x.rates = 0; x.score = x.trop ? p.reglages.cible / 2 : x.score + n; }
      else if (++x.rates === 3) { if (p.reglages.rates === 'zero') { x.score = 0; x.rates = 0; } else x.elimine = true; }
      if (x.score === p.reglages.cible) gagnant = id;
      const debout = p.joueurs.filter((j) => !etats[j.id].elimine);
      if (!gagnant && debout.length === 1 && p.joueurs.length > 1) gagnant = debout[0].id;
    }
  }
  return { etats, gagnant, lus };
}

/* ---------- Les jeux ---------- */

const vide = {
  skull: () => ({ pari: null, plis: null, bonus: {}, rascal: 0, force: null }),
  uno: () => ({ pile: [], force: null }),
  six: () => ({ tetes: null }),
  flip: () => ({ n: [], m: [], saute: false, force: null }),
  veng: () => ({ n: [], m: [], saute: false, cible: null, force: null }),
  skyjo: () => ({ c: [], force: null }),
  nains: () => ({ n: {}, carte: 0, force: null }),
  trio: () => ({ t: [] }),
  molkky: () => ({ n: null }),
};
export const saisieVide = (jeu) => vide[jeu]();

export const JEUX = {
  skull: {
    nom: 'Skull King', min: 2, max: (r) => (extension(r) ? 9 : 8),
    defaut: { version: 'base', format: 'classique', comptage: 'classique', bonusRates: false },
  },
  uno: { nom: 'Uno', min: 2, max: () => 10, defaut: { cible: 500, comptage: 'gagnant' } },
  six: { nom: '6 qui prend', min: 2, max: () => 10, defaut: { cible: 66 } },
  flip: { nom: 'Flip 7', min: 2, max: () => 18, defaut: { cible: 200 } },
  veng: { nom: 'Flip 7 Vengeance', min: 2, max: () => 18, defaut: { cible: 200, mode: 'normal' } },
  skyjo: { nom: 'Skyjo', min: 2, max: () => 8, defaut: { version: 'base', cible: 100 } },
  nains: { nom: 'Le Roi des Nains', min: 3, max: () => 5, defaut: { cible: 7 } }, // la cible est un nombre de donnes
  trio: { nom: 'Trio', min: 3, max: () => 6, defaut: { mode: 'simple', equipes: false, cible: 0 } }, // en manches gagnées ; 0 : sans limite
  molkky: { nom: 'Mölkky', min: 2, max: () => 12, defaut: { cible: 50, rates: 'elimine' } },
};

// Le plus petit total gagne au 6 qui prend, au Skyjo, et au Uno quand chacun garde ses points.
export const petitGagne = (p) => p.jeu === 'six' || p.jeu === 'skyjo' || (p.jeu === 'uno' && p.reglages.comptage === 'chacun');

// La saisie d'un joueur est-elle complète ?
export function estSaisi(p, manche, id) {
  const s = manche.saisies[id];
  if (p.jeu === 'uno') {
    // Un seul tas à compter si le gagnant marque tout, sinon celui de chaque perdant. Il reste toujours au moins une carte.
    if (manche.gagnant == null) return false;
    const aCompter = p.reglages.comptage === 'chacun' ? id !== manche.gagnant : id === manche.gagnant;
    return !aCompter || (!!s && (s.force != null || s.pile.length > 0));
  }
  if (p.jeu === 'trio') return vainqueurTrio(p, manche) != null; // la manche se gagne d'un coup, pour tout le monde
  if (!s) return false;
  if (p.jeu === 'skull') return s.force != null || (s.pari != null && s.plis != null);
  if (p.jeu === 'six') return s.tetes != null;
  if (p.jeu === 'skyjo') return manche.gagnant != null && (s.force != null || s.c.length > 0);
  if (p.jeu === 'nains') return s.force != null || (manche.tuile.length > 0 && manche.tuile.every(([o]) => s.n[o] != null));
  if (p.jeu === 'molkky') return s.n != null;
  return s.force != null || s.saute || s.n.length + s.m.length > 0; // une carte bonus seule suffit pour s'arrêter
}

// Points d'une manche, joueur par joueur. Un joueur arrivé en cours de route vaut null (compté 0).
export function pointsManche(p, manche) {
  const pts = {};
  if (p.jeu === 'trio') {
    const gagne = vainqueurTrio(p, manche) || [];
    for (const j of p.joueurs) pts[j.id] = manche.saisies[j.id] ? +gagne.includes(j) : null;
    return pts;
  }
  for (const { id } of p.joueurs) {
    const s = manche.saisies[id];
    if (p.jeu === 'uno') {
      const gagne = manche.gagnant === id;
      if (p.reglages.comptage === 'chacun') pts[id] = gagne ? 0 : s ? scoreUno(s).total : null;
      else pts[id] = gagne ? scoreUno(s).total : 0;
    } else if (!s) pts[id] = null;
    else if (p.jeu === 'six') pts[id] = s.tetes ?? null;
    else if (!estSaisi(p, manche, id)) pts[id] = null;
    else if (p.jeu === 'skull') pts[id] = scoreSkull(s, manche.cartes, p.reglages).total;
    else if (p.jeu === 'flip') pts[id] = scoreFlip(s).total;
    else if (p.jeu === 'veng') pts[id] = scoreVeng(s, p.reglages).total;
    else if (p.jeu === 'skyjo') pts[id] = scoreSkyjo(s).total;
    else if (p.jeu === 'nains') pts[id] = scoreNains(s, manche.tuile).total;
    else pts[id] = s.n; // Mölkky : les quilles du lancer. Le score, lui, sort de `deroule`.
  }
  if (p.jeu === 'skyjo' && doubleSkyjo(p, manche)) pts[manche.gagnant] *= 2;
  if (p.jeu === 'veng' && p.reglages.mode === 'sanspitie') {
    for (const { id } of p.joueurs) {
      const s = manche.saisies[id];
      if (s && s.force == null && s.cible in pts && scoreVeng(s, p.reglages).offert) pts[s.cible] = (pts[s.cible] || 0) - 15;
    }
  }
  return pts;
}

export function totaux(p, jusqua = p.manches.length) {
  if (p.jeu === 'molkky') { const { etats } = deroule(p); return Object.fromEntries(p.joueurs.map((j) => [j.id, etats[j.id].score])); }
  const t = Object.fromEntries(p.joueurs.map((j) => [j.id, 0]));
  for (const m of p.manches.slice(0, jusqua)) {
    const pts = pointsManche(p, m);
    for (const id in t) t[id] += pts[id] || 0;
  }
  return t;
}

// Classement : rang partagé en cas d'égalité (1, 2, 2, 4), ordre de la table conservé. Au Mölkky, les éliminés passent derrière.
export function classement(p) {
  const t = totaux(p), sens = petitGagne(p) ? 1 : -1, sortis = p.jeu === 'molkky' ? deroule(p).etats : {};
  const derniere = p.manches.length ? pointsManche(p, p.manches[p.manches.length - 1]) : {};
  const l = p.joueurs.map((j, i) => ({ ...j, i, total: t[j.id], dernier: (sortis[j.id] ? sortis[j.id].dernier : derniere[j.id]) ?? null, elimine: !!(sortis[j.id] && sortis[j.id].elimine) }))
    .sort((a, b) => a.elimine - b.elimine || sens * (a.total - b.total) || a.i - b.i);
  for (const [k, x] of l.entries()) x.rang = k && l[k - 1].total === x.total && l[k - 1].elimine === x.elimine ? l[k - 1].rang : k + 1;
  return l;
}

// La partie est-elle finie, et qui gagne ?
export function etat(p) {
  const l = classement(p), nb = p.manches.length;
  const premiers = l.filter((x) => x.rang === 1);
  if (p.jeu === 'molkky') {
    const { gagnant } = deroule(p), seul = l.filter((x) => x.id === gagnant);
    return { finie: gagnant != null || !!p.arretee, gagnants: gagnant != null ? seul : premiers, egalite: gagnant == null && premiers.length > 1 };
  }
  if (!nb) return { finie: false, gagnants: [], egalite: false };
  const egalite = premiers.length > 1;
  let finie;
  if (p.jeu === 'skull') finie = nb >= nbManchesSkull(p);
  else if (p.jeu === 'trio') finie = p.reglages.cible > 0 && l.some((x) => x.total >= p.reglages.cible);
  else {
    finie = p.jeu === 'nains' ? nb >= p.reglages.cible : l.some((x) => x.total >= p.reglages.cible);
    // Flip 7 et Roi des Nains : à égalité en tête, on joue une manche de plus, jusqu'à ce qu'il n'y ait qu'un vainqueur.
    if (['flip', 'veng', 'nains'].includes(p.jeu) && finie && egalite) return { finie: !!p.arretee, gagnants: premiers, egalite, departage: !p.arretee };
  }
  return { finie: finie || !!p.arretee, gagnants: premiers, egalite };
}
