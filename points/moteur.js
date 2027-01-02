// Compteur de points : le calcul, et rien d'autre.
// Aucun affichage ici, aucune dépendance : ce fichier peut passer tel quel dans une app.
//
// Une partie : { jeu, joueurs: [{ id, nom }], reglages, manches: [{ cartes?, gagnant?, saisies: { [id]: saisie } }], sup, arretee }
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

export function scoreSkull(s, cartes, r) {
  const ecart = Math.abs(s.pari - s.plis), tenu = ecart === 0;
  // `exacts` : butin, 7 et 8 de l'extension, qui ne comptent qu'avec un pari exact, dans tous les modes.
  let captures = 0, exacts = 0;
  for (const b of bonusSkull(r)) {
    const n = Math.min(b.max, (s.bonus && s.bonus[b.cle]) || 0);
    if (b.exact) exacts += n * b.points; else captures += n * b.points;
  }
  // La mise de Rascal se gagne ou se perd avec le pari : ce n'est pas un bonus.
  const mise = tenu ? s.rascal || 0 : -(s.rascal || 0);
  let base, bonus;
  if (r.comptage === 'rascal') {
    // Décompte de Rascal : tout le monde joue 10 points par carte distribuée, quel que soit son pari.
    base = tenu ? 10 * cartes : ecart === 1 ? 5 * cartes : 0;
    bonus = tenu ? captures + exacts : ecart === 1 ? captures / 2 : 0;
  } else {
    base = s.pari === 0 ? (tenu ? 10 : -10) * cartes : tenu ? 20 * s.pari : -10 * ecart;
    bonus = tenu ? captures + exacts : r.bonusRates ? captures : 0;
  }
  const total = base + bonus + mise;
  return { tenu, ecart, base, bonus, mise, total: s.force ?? total, force: s.force != null };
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

/* ---------- Les cinq jeux ---------- */

const vide = {
  skull: () => ({ pari: null, plis: null, bonus: {}, rascal: 0, force: null }),
  uno: () => ({ pile: [], force: null }),
  six: () => ({ tetes: null }),
  flip: () => ({ n: [], m: [], saute: false, force: null }),
  veng: () => ({ n: [], m: [], saute: false, cible: null, force: null }),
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
};

// Le plus petit total gagne au 6 qui prend, et au Uno quand chacun garde ses points.
export const petitGagne = (p) => p.jeu === 'six' || (p.jeu === 'uno' && p.reglages.comptage === 'chacun');

// La saisie d'un joueur est-elle complète ?
export function estSaisi(p, manche, id) {
  const s = manche.saisies[id];
  if (p.jeu === 'uno') {
    // Un seul tas à compter si le gagnant marque tout, sinon celui de chaque perdant. Il reste toujours au moins une carte.
    if (manche.gagnant == null) return false;
    const aCompter = p.reglages.comptage === 'chacun' ? id !== manche.gagnant : id === manche.gagnant;
    return !aCompter || (!!s && (s.force != null || s.pile.length > 0));
  }
  if (!s) return false;
  if (p.jeu === 'skull') return s.force != null || (s.pari != null && s.plis != null);
  if (p.jeu === 'six') return s.tetes != null;
  return s.force != null || s.saute || s.n.length + s.m.length > 0; // une carte bonus seule suffit pour s'arrêter
}

// Points d'une manche, joueur par joueur. Un joueur arrivé en cours de route vaut null (compté 0).
export function pointsManche(p, manche) {
  const pts = {};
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
    else pts[id] = scoreVeng(s, p.reglages).total;
  }
  if (p.jeu === 'veng' && p.reglages.mode === 'sanspitie') {
    for (const { id } of p.joueurs) {
      const s = manche.saisies[id];
      if (s && s.force == null && s.cible in pts && scoreVeng(s, p.reglages).offert) pts[s.cible] = (pts[s.cible] || 0) - 15;
    }
  }
  return pts;
}

export function totaux(p, jusqua = p.manches.length) {
  const t = Object.fromEntries(p.joueurs.map((j) => [j.id, 0]));
  for (const m of p.manches.slice(0, jusqua)) {
    const pts = pointsManche(p, m);
    for (const id in t) t[id] += pts[id] || 0;
  }
  return t;
}

// Classement : rang partagé en cas d'égalité (1, 2, 2, 4), ordre de la table conservé.
export function classement(p) {
  const t = totaux(p), sens = petitGagne(p) ? 1 : -1;
  const derniere = p.manches.length ? pointsManche(p, p.manches[p.manches.length - 1]) : {};
  const l = p.joueurs.map((j, i) => ({ ...j, i, total: t[j.id], dernier: derniere[j.id] ?? null }))
    .sort((a, b) => sens * (a.total - b.total) || a.i - b.i);
  for (const [k, x] of l.entries()) x.rang = k && l[k - 1].total === x.total ? l[k - 1].rang : k + 1;
  return l;
}

// La partie est-elle finie, et qui gagne ?
export function etat(p) {
  const l = classement(p), nb = p.manches.length;
  const premiers = l.filter((x) => x.rang === 1);
  if (!nb) return { finie: false, gagnants: [], egalite: false };
  const egalite = premiers.length > 1;
  let finie;
  if (p.jeu === 'skull') finie = nb >= nbManchesSkull(p);
  else {
    finie = l.some((x) => x.total >= p.reglages.cible);
    // Flip 7 : à égalité en tête, on rejoue une manche pour départager.
    if ((p.jeu === 'flip' || p.jeu === 'veng') && finie && egalite) return { finie: !!p.arretee, gagnants: premiers, egalite, departage: !p.arretee };
  }
  return { finie: finie || !!p.arretee, gagnants: premiers, egalite };
}
