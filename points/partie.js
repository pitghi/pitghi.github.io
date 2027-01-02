// Compteur de points : le déroulé d'une partie (joueurs, manches, corrections) et la sauvegarde.
// Pas d'affichage ici non plus.
import { JEUX, saisieVide, cartesSkull, estSaisi, etat } from './moteur.js';

export const CLE = 'gabin.points.1';
export const NOM_MAX = 16;

export const initial = () => ({ v: 1, table: [], noms: [], reglages: {}, parties: {} });

// Une sauvegarde illisible ou d'un autre format ne doit jamais bloquer l'app : on repart de zéro.
export function lire(texte) {
  try {
    const s = JSON.parse(texte);
    if (!s || s.v !== 1 || !Array.isArray(s.table) || !Array.isArray(s.noms)) return initial();
    const parties = {};
    for (const [jeu, p] of Object.entries(s.parties || {})) {
      if (JEUX[jeu] && p && Array.isArray(p.joueurs) && Array.isArray(p.manches) && p.joueurs.length) parties[jeu] = { ...p, reglages: { ...JEUX[jeu].defaut, ...p.reglages } };
    }
    return { ...initial(), ...s, reglages: s.reglages || {}, parties };
  } catch { return initial(); }
}

/* ---------- Prénoms ---------- */

let compteur = 0;
const nouvelId = () => 'j' + Date.now().toString(36) + (compteur++).toString(36);

export const netNom = (t) => Array.from(String(t).replace(/\s+/g, ' ').trim()).slice(0, NOM_MAX).join('').trim();
// « Léo », « leo » et « LÉO » sont le même prénom.
export const cleNom = (t) => netNom(t).normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('fr');

// Ajoute un prénom, ou plusieurs séparés par des virgules. Renvoie ce qui a été refusé et pourquoi.
// `anciens` : joueurs déjà partis de cette partie, pour leur rendre leurs points s'ils reviennent.
export function ajouter(joueurs, texte, max, anciens = []) {
  const refus = [], ajoutes = [];
  for (const nom of String(texte).split(/[,;\n]+/).map(netNom).filter(Boolean)) {
    const k = cleNom(nom);
    if (joueurs.some((j) => cleNom(j.nom) === k)) { refus.push({ nom, raison: 'double' }); continue; }
    if (joueurs.length >= max) { refus.push({ nom, raison: 'complet' }); continue; }
    const revenu = anciens.find((j) => cleNom(j.nom) === k);
    const j = { id: revenu ? revenu.id : nouvelId(), nom };
    joueurs.push(j); ajoutes.push(j);
  }
  return { refus, ajoutes };
}

// Renomme si le nouveau prénom est valable et libre ; sinon ne change rien et renvoie la raison.
export function renommer(joueurs, id, texte) {
  const nom = netNom(texte), j = joueurs.find((x) => x.id === id);
  if (!j || !nom) return 'vide';
  if (joueurs.some((x) => x.id !== id && cleNom(x.nom) === cleNom(nom))) return 'double';
  j.nom = nom;
  return null;
}

// Mémoire des prénoms, du plus récent au plus ancien.
export function retenir(noms, joueurs) {
  const neufs = joueurs.map((j) => j.nom), cles = new Set(neufs.map(cleNom));
  return [...neufs, ...noms.filter((n) => !cles.has(cleNom(n)))].slice(0, 30);
}

/* ---------- Partie ---------- */

export function creer(jeu, joueurs, reglages) {
  const p = {
    jeu, debut: Date.now(), joueurs: joueurs.map((j) => ({ ...j })), partis: [],
    reglages: { ...JEUX[jeu].defaut, ...reglages }, manches: [], sup: 0, arretee: false,
  };
  p.brouillon = brouillonNeuf(p);
  return p;
}

export function brouillonNeuf(p) {
  const b = { actif: p.joueurs[0].id, saisies: {} };
  for (const j of p.joueurs) b.saisies[j.id] = saisieVide(p.jeu);
  if (p.jeu === 'skull') { b.phase = 'paris'; b.cartes = cartesSkull(p, p.manches.length); }
  if (p.jeu === 'uno') b.gagnant = null;
  return b;
}

// Quelque chose a-t-il été saisi dans la manche en cours ?
export function entamee(p) {
  const b = p.brouillon;
  if (!b) return false;
  if (b.gagnant != null) return true;
  return Object.values(b.saisies).some((s) => JSON.stringify(s) !== JSON.stringify(saisieVide(p.jeu)));
}

export function statut(p) {
  if (!p) return 'aucune';
  if (etat(p).finie) return 'finie';
  return p.manches.length || entamee(p) ? 'encours' : 'aucune';
}

// Le prochain joueur à saisir après `id`, en faisant le tour de la table ; null si tout le monde y est.
export function prochain(p, m, id, fait = (j) => estSaisi(p, m, j.id)) {
  const l = p.joueurs, i = Math.max(0, l.findIndex((j) => j.id === id));
  for (let k = 1; k <= l.length; k++) {
    const j = l[(i + k) % l.length];
    if (!fait(j) && j.id !== id) return j;
  }
  return null;
}

const garder = (p, b) => {
  const m = { saisies: {} };
  for (const j of p.joueurs) if (b.saisies[j.id]) m.saisies[j.id] = b.saisies[j.id];
  if (p.jeu === 'skull') m.cartes = b.cartes;
  if (p.jeu === 'uno') m.gagnant = b.gagnant;
  return m;
};

export function valider(p) {
  p.manches.push(garder(p, p.brouillon));
  p.brouillon = etat(p).finie ? null : brouillonNeuf(p);
}

export function corriger(p, index) {
  const m = structuredClone(p.manches[index]);
  // Un joueur arrivé après cette manche n'y a rien : on lui ouvre une saisie vide, facultative.
  for (const j of p.joueurs) if (!m.saisies[j.id]) m.saisies[j.id] = saisieVide(p.jeu);
  p.correction = { ...m, index, actif: p.joueurs[0].id, phase: 'plis' };
}

const remettre = (p) => {
  const finie = etat(p).finie;
  if (finie) { if (!entamee(p)) p.brouillon = null; } else if (!p.brouillon) p.brouillon = brouillonNeuf(p);
  // La manche en cours n'a pas commencé : son numéro a pu changer, donc ses cartes aussi.
  if (p.brouillon && !entamee(p)) p.brouillon = brouillonNeuf(p);
};

export function enregistrerCorrection(p) {
  const c = p.correction, m = garder(p, c);
  for (const id in m.saisies) if (!estSaisi(p, c, id) && !p.manches[c.index].saisies[id]) delete m.saisies[id];
  p.manches[c.index] = m;
  p.correction = null;
  remettre(p);
}

export function supprimerManche(p, index) {
  p.manches.splice(index, 1);
  p.correction = null;
  remettre(p);
}

// Après un changement de joueurs ou de réglages en cours de partie.
export function accorder(p) {
  for (const b of [p.brouillon, p.correction]) {
    if (!b) continue;
    for (const j of p.joueurs) b.saisies[j.id] ||= saisieVide(p.jeu);
    for (const id in b.saisies) if (!p.joueurs.some((j) => j.id === id)) delete b.saisies[id];
    // Le joueur attendu est parti : la main passe au prochain qui n'a rien saisi.
    if (!p.joueurs.some((j) => j.id === b.actif)) b.actif = (p.joueurs.find((j) => (b.phase === 'paris' ? b.saisies[j.id].pari == null : !estSaisi(p, b, j.id))) || p.joueurs[0]).id;
    if (b.gagnant != null && !p.joueurs.some((j) => j.id === b.gagnant)) b.gagnant = null;
    for (const s of Object.values(b.saisies)) if (s.cible && !p.joueurs.some((j) => j.id === s.cible)) s.cible = null;
  }
  remettre(p);
}

export function retirer(p, id) {
  const j = p.joueurs.find((x) => x.id === id);
  p.joueurs = p.joueurs.filter((x) => x.id !== id);
  if (j) p.partis = [...(p.partis || []).filter((x) => x.id !== id), j];
}
