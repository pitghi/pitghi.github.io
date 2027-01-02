// node --test points/tests/calcul.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import * as M from '../moteur.js';
import * as P from '../partie.js';

const SK = M.JEUX.skull.defaut, EXT = { ...SK, version: 'extension' }, RAS = { ...SK, comptage: 'rascal' };
const sk = (pari, plis, cartes, bonus = {}, r = SK, rascal = 0) => M.scoreSkull({ pari, plis, bonus, rascal, force: null }, cartes, r).total;
const fl = (n, m = [], saute = false) => M.scoreFlip({ n: n.map(String), m, saute, force: null }).total;
const ve = (n, m = [], o = {}, r = M.JEUX.veng.defaut) => M.scoreVeng({ n: n.map(String), m, saute: false, cible: null, force: null, ...o }, r).total;
const table = (...noms) => noms.map((nom, i) => ({ id: 'abcdefghijklmnopqr'[i], nom }));

test('Skull King : pari tenu, 20 points par pli', () => {
  assert.equal(sk(3, 3, 7), 60);
  assert.equal(sk(1, 1, 1), 20);
  assert.equal(sk(10, 10, 10), 200);
});
test('Skull King : pari raté, −10 par pli d’écart, dans les deux sens', () => {
  assert.equal(sk(3, 1, 7), -20);
  assert.equal(sk(1, 4, 7), -30);
  assert.equal(sk(2, 0, 5), -20);
});
test('Skull King : pari zéro, 10 points par carte distribuée, gagnés ou perdus', () => {
  assert.equal(sk(0, 0, 7), 70);
  assert.equal(sk(0, 0, 1), 10);
  assert.equal(sk(0, 1, 9), -90);
  assert.equal(sk(0, 4, 9), -90, 'le nombre de plis ramassés ne change rien');
  assert.equal(sk(0, 0, 8), 80, 'à 8 joueurs, la manche 10 se joue à 8 cartes');
});
test('Skull King : bonus, seulement si le pari est tenu', () => {
  assert.equal(sk(2, 2, 6, { c14: 2, n14: 1 }), 40 + 20 + 20);
  assert.equal(sk(1, 1, 6, { sirene: 1 }), 40);
  assert.equal(sk(1, 1, 6, { pirate: 2 }), 80);
  assert.equal(sk(1, 1, 6, { roi: 1 }), 60);
  assert.equal(sk(0, 0, 4, { butin: 1 }), 60);
  assert.equal(sk(2, 1, 6, { c14: 2, roi: 1, pirate: 3, butin: 1 }), -10);
  assert.equal(sk(1, 1, 6, { c14: 9 }), 50, 'jamais plus de trois 14 de couleur');
});
test('Skull King : les bonus gardés malgré un pari raté, en option, sauf l’alliance', () => {
  const r = { ...SK, bonusRates: true };
  assert.equal(sk(2, 1, 6, { c14: 1, pirate: 1 }, r), -10 + 40);
  assert.equal(sk(2, 1, 6, { butin: 1 }, r), -10);
  assert.equal(sk(2, 2, 6, { butin: 1 }, r), 60);
});
test('Skull King : la mise de Rascal se gagne ou se perd', () => {
  assert.equal(sk(2, 2, 6, {}, SK, 20), 60);
  assert.equal(sk(2, 3, 6, {}, SK, 20), -30);
  assert.equal(sk(2, 3, 6, {}, SK, 10), -20);
});
test('Skull King : Harry le Géant change le pari de 1', () => {
  const ha = (pari, harry, plis, cartes, r = SK, o = {}) => M.scoreSkull({ pari, plis, bonus: {}, rascal: 0, force: null, harry, ...o }, cartes, r);
  assert.equal(ha(2, 1, 3, 7).total, 60); assert.equal(ha(3, -1, 2, 7).total, 40);
  assert.equal(ha(0, 1, 1, 7).total, 20, 'un pari zéro sauvé rapporte ses plis, pas 10 par carte');
  assert.equal(ha(1, -1, 1, 7).total, -70, 'ramené à zéro, avec un pli en main');
  assert.equal(ha(3, 1, 3, 7).total, -10, 'Harry peut aussi faire perdre un pari');
  assert.equal(ha(2, 1, 3, 7, SK, { bonus: { pirate: 1 }, rascal: 20 }).total, 60 + 30 + 20, 'les bonus et la mise suivent le pari changé');
  assert.equal(ha(2, 1, 4, 7, RAS).total, 35); assert.equal(ha(2, 0, 3, 7).total, -10); assert.equal(ha(2, undefined, 2, 7).total, 40);
  assert.equal(M.pariFinal({ pari: null }), null);
  // Le premier toucher rapproche des plis gagnés. Jamais sous zéro, ni plus de plis que de cartes, ni sans avoir gagné un pli.
  for (const [pari, plis, cartes, tours] of [[2, 3, 7, [0, 1, -1]], [3, 2, 7, [0, -1, 1]], [2, 2, 7, [0, 1, -1]], [0, 1, 7, [0, 1]], [1, 1, 1, [0, -1]], [7, 6, 7, [0, -1]], [3, 0, 7, [0]], [0, 0, 1, [0]]]) assert.deepEqual(M.toursHarry({ pari, plis }, cartes), tours, `${pari}, ${plis} sur ${cartes}`);
});
test('Skull King, extension : Second, monstres, 7 et 8', () => {
  assert.equal(sk(3, 3, 7, { c14: 1, second: 1, monstre: 2 }, EXT), 60 + 10 + 30 + 40);
  assert.equal(sk(1, 1, 7, { huit: 1 }, EXT), 25);
  assert.equal(sk(1, 1, 7, { sept: 2 }, EXT), 10);
  assert.equal(sk(1, 2, 7, { huit: 4, sept: 1, second: 1 }, EXT), -10, 'rien si le pari est raté');
  assert.equal(sk(1, 1, 7, { second: 1, huit: 1 }, SK), 20, 'sans l’extension, ces cartes n’existent pas');
  assert.equal(sk(1, 1, 10, { pirate: 7 }, EXT), 230, 'Mary Throne fait un septième pirate');
  assert.equal(sk(1, 1, 10, { pirate: 7 }, SK), 200);
});
test('Skull King, décompte de Rascal', () => {
  assert.equal(sk(3, 3, 7, {}, RAS), 70);
  assert.equal(sk(0, 0, 7, {}, RAS), 70);
  assert.equal(sk(3, 2, 7, {}, RAS), 35);
  assert.equal(sk(3, 5, 7, {}, RAS), 0);
  assert.equal(sk(3, 4, 7, { pirate: 1, c14: 1 }, RAS), 35 + 20);
  assert.equal(sk(3, 3, 7, { pirate: 1, c14: 1 }, RAS), 70 + 40);
  assert.equal(sk(3, 5, 7, { pirate: 1 }, RAS), 0);
  assert.equal(sk(3, 4, 7, { butin: 1 }, RAS), 35, 'une alliance demande deux paris exacts');
  assert.equal(sk(3, 4, 7, {}, RAS, 20), 15);
});
test('Skull King, décompte de Rascal : le boulet de canon', () => {
  const tir = (pari, plis, cartes, bonus = {}, rascal = 0, harry = 0, r = RAS) => M.scoreSkull({ pari, plis, bonus, rascal, harry, boulet: true, force: null }, cartes, r).total;
  // L'exemple du livret français 2022, page 20 : 6 cartes, un pari de 3, à la chevrotine puis au boulet.
  assert.deepEqual([sk(3, 3, 6, {}, RAS), sk(3, 2, 6, {}, RAS), tir(3, 3, 6), tir(3, 2, 6), tir(3, 4, 6)], [60, 30, 90, 0, 0]);
  assert.equal(tir(0, 0, 7), 105); assert.equal(tir(3, 5, 7), 0);
  assert.equal(tir(3, 3, 6, { pirate: 1, c14: 1, butin: 1 }), 90 + 60, 'les bonus comptent en entier');
  assert.equal(tir(3, 4, 6, { pirate: 1, c14: 1 }), 0, 'à un pli d’écart, les bonus sont perdus aussi');
  assert.deepEqual([tir(3, 3, 6, {}, 20), tir(3, 4, 6, {}, 20)], [110, -20], 'la mise du pirate Rascal suit toujours le pari');
  assert.equal(tir(3, 4, 6, {}, 0, 1), 90, 'Harry peut sauver le tir');
  assert.equal(tir(3, 3, 6, {}, 0, 0, SK), 60, 'sans le décompte de Rascal, le boulet n’existe pas');
});
test('Skull King : cartes distribuées selon les joueurs et le format', () => {
  const p = (n, r) => ({ jeu: 'skull', joueurs: Array(n).fill(0), reglages: { ...SK, ...r } });
  const suite = (n, r) => Array.from({ length: M.nbManchesSkull(p(n, r)) }, (_, i) => M.cartesSkull(p(n, r), i)).join(' ');
  assert.equal(suite(4), '1 2 3 4 5 6 7 8 9 10');
  assert.equal(suite(7), '1 2 3 4 5 6 7 8 9 10');
  assert.equal(suite(8), '1 2 3 4 5 6 7 8 8 8');
  assert.equal(suite(9, { version: 'extension' }), '1 2 3 4 5 6 7 8 9 10');
  assert.equal(suite(4, { format: 'paires' }), '2 2 4 4 6 6 8 8 10 10');
  assert.equal(suite(4, { format: 'courte' }), '6 7 8 9 10');
  assert.equal(suite(4, { format: 'eclair' }), '5 5 5 5 5');
  assert.equal(suite(4, { format: 'tourbillon' }), '9 9 7 7 5 5 3 3 1 1');
  assert.equal(suite(4, { format: 'barrage' }), '10 10 10 10 10 10 10 10 10 10');
  assert.equal(suite(8, { format: 'barrage' }), '8 8 8 8 8 8 8 8 8 8');
  assert.equal(suite(4, { format: 'inconnu' }), '1 2 3 4 5 6 7 8 9 10', 'un réglage inconnu ne bloque pas la partie');
});

test('Les exemples chiffrés imprimés dans les livrets officiels', () => {
  // Skull King, livret français 2022, pages 14 à 19
  assert.equal(sk(3, 3, 5), 60, 'Félix mise 3 et remporte 3 plis');
  assert.equal(sk(2, 4, 6), -20, 'Pauline mise 2 mais remporte 4 plis');
  assert.equal(sk(0, 0, 7), 70, 'Suzie mise zéro à la 7e manche');
  assert.equal(sk(0, 2, 9), -90, 'Félix mise zéro à la 9e manche et remporte 2 plis');
  assert.equal(sk(1, 1, 4, { c14: 1, roi: 1 }), 20 + 10 + 40, 'Pippa prend le 14 jaune et capture Skull King avec sa sirène');
  for (const mise of [0, 3, 1, 5]) assert.equal(sk(mise, mise, 5, {}, RAS), 50, 'Rascal : 5 cartes valent 50 points, quelle que soit la mise');
  for (const mise of [0, 1, 2]) assert.equal(sk(mise, mise, 3, {}, RAS), 30, 'Rascal, exemple A');
  assert.deepEqual([sk(1, 1, 4, {}, RAS), sk(0, 1, 4, {}, RAS), sk(4, 2, 4, {}, RAS)], [40, 20, 0], 'Rascal, exemple B');
  // Flip 7, livret français 2.0 (juin 2026), et un bonus seul : livret américain 3.1
  const c = [3, 11, 5, 7, 10];
  assert.deepEqual([fl(c), fl(c, ['×2']), fl(c, ['+10']), fl([...c, 9, 4])], [36, 72, 46, 64]);
  assert.deepEqual([fl([11, 5, 12], ['+4']), fl([], ['+4']), fl([], ['×2'])], [32, 4, 0]);
  // Flip 7 Vengeance, livrets français et américain (2026)
  const v = [4, 5, 7, 10, 11];
  assert.deepEqual([ve(v), ve(v, ['÷2']), ve(v, ['−4']), ve([3, ...v, 9])], [37, 18, 33, 64]);
  assert.equal(ve([1, 2, 4, 7, 9, 12, 13], ['÷2', '−4']), 35, '48, puis 24, puis 20, puis 35');
});

test('Uno : valeur des cartes', () => {
  const u = (...pile) => M.scoreUno({ pile, force: null });
  assert.equal(u('7', '3', 'plus2', 'joker').total, 80);
  assert.equal(u('inversion', 'passe', 'plus2').total, 60);
  assert.equal(u('joker', 'plus4').total, 100);
  assert.equal(u('special').total, 50, 'Changement de main et Joker personnalisable valent autant que les autres Jokers');
  assert.equal(u('0').total, 0);
  assert.equal(u(...'0123456789').total, 45);
  assert.deepEqual([u('9', '8', 'passe', 'inversion', 'plus4')].map((x) => [x.chiffres, x.actions, x.jokers, x.nb]), [[17, 40, 50, 5]]);
  assert.equal(M.scoreUno({ pile: ['9'], force: 12 }).total, 12);
  assert.equal(M.scoreUno(undefined).total, 0);
});

test('6 qui prend : têtes de bœuf de chaque carte', () => {
  const t = Array.from({ length: 104 }, (_, i) => M.tetesDe(i + 1));
  assert.equal(t.reduce((a, b) => a + b), 171);
  assert.equal(M.TETES_MAX, 171);
  assert.deepEqual([1, 5, 10, 11, 55, 100, 99, 104, 95].map(M.tetesDe), [1, 2, 3, 5, 7, 3, 5, 1, 2]);
  const nb = (v) => t.filter((x) => x === v).length;
  assert.deepEqual([1, 2, 3, 5, 7].map(nb), [76, 9, 10, 8, 1]);
});

test('Flip 7 : bonus, ×2, Flip 7 et doublon', () => {
  assert.equal(fl([7, 11], ['×2', '+8']), 44, 'exemple de l’éditeur : (7 + 11) × 2 + 8');
  assert.equal(fl([3, 5, 8, 9, 11, 12], ['+4']), 52);
  assert.equal(fl([6, 7, 8, 9, 10, 11, 12]), 63 + 15);
  assert.equal(fl([6, 7, 8, 9, 10, 11, 12], ['×2', '+2', '+4', '+6', '+8', '+10']), 126 + 30 + 15, 'le meilleur score possible : 171');
  assert.equal(fl([6, 7], ['+10'], true), 0);
  assert.equal(fl([0]), 0);
  assert.equal(fl([0], ['+10']), 10);
  assert.equal(fl([0, 1, 2, 3, 4, 5, 6]), 21 + 15);
});

test('Flip 7 Vengeance : ÷2 arrondi en dessous, puis malus, puis +15, jamais sous zéro', () => {
  assert.equal(ve([4, 6, 9, 12, 13, '13b'], ['÷2', '−4']), 24);
  assert.equal(ve([5, 6], ['÷2']), 5);
  assert.equal(ve([12, 10]), 22);
  assert.equal(ve([3, 2], ['−10']), 0);
  assert.equal(ve([7, 8, 9, 10, 11, 12, 13]), 70 + 15);
  assert.equal(ve([7, 8, 9, 10, 11, 13, '13b'], ['÷2', '−2']), 35 - 2 + 15, 'les deux 13 comptent pour le Flip 7');
  assert.equal(ve([5], [], { saute: true }), 0);
  assert.equal(ve([1, 2, 3, 4, 5, 6, '0'], ['÷2', '−10', '−8']), 15, 'le plancher passe avant les 15 points');
});
test('Flip 7 Vengeance : le Zéro', () => {
  assert.equal(ve([0, 5, 12]), 0);
  assert.equal(ve([0, 5, 12, 1, 2, 3, 4]), 27 + 15);
});
test('Flip 7 Vengeance : mode Sans pitié', () => {
  const r = { cible: 200, mode: 'sanspitie' };
  assert.equal(ve([3, 2], ['−10'], {}, r), -5);
  assert.equal(ve([9], ['−6'], { saute: true }, r), -6, 'un malus reçu après avoir sauté');
  assert.equal(ve([9], ['−6'], { saute: true }), 0);
  assert.equal(Object.is(ve([9], [], { saute: true }, r), 0), true);
  const p = { jeu: 'veng', joueurs: table('A', 'B', 'C'), reglages: r, manches: [], sup: 0 };
  const s = (n, o = {}) => ({ n: n.map(String), m: [], saute: false, cible: null, force: null, ...o });
  assert.deepEqual(M.pointsManche(p, { saisies: { a: s([1, 2, 3, 4, 5, 6, 7], { cible: 'b' }), b: s([10]), c: s([12]) } }), { a: 28, b: -5, c: 12 });
  assert.deepEqual(M.pointsManche(p, { saisies: { a: s([1, 2, 3, 4, 5, 6, 7]), b: s([10]), c: s([12]) } }), { a: 43, b: 10, c: 12 });
  // hors mode Sans pitié, une cible oubliée n'a aucun effet
  assert.deepEqual(M.pointsManche({ ...p, reglages: M.JEUX.veng.defaut }, { saisies: { a: s([1, 2, 3, 4, 5, 6, 7], { cible: 'b' }), b: s([10]), c: s([12]) } }), { a: 43, b: 10, c: 12 });
});

test('Score tapé à la main : il remplace le calcul partout', () => {
  assert.equal(M.scoreSkull({ pari: 3, plis: 1, bonus: {}, rascal: 0, force: 85 }, 7, SK).total, 85);
  assert.equal(M.scoreFlip({ n: [], m: [], saute: false, force: 0 }).total, 0);
  assert.equal(M.scoreVeng({ n: [], m: [], saute: false, cible: null, force: -12 }, M.JEUX.veng.defaut).total, -12);
});

/* ---------- Classement et fin de partie ---------- */

const jouer = (jeu, noms, reglages, manches) => {
  const p = P.creer(jeu, table(...noms), reglages);
  for (const m of manches) { Object.assign(p.brouillon, m); P.valider(p); }
  return p;
};
const six = (...t) => ({ saisies: Object.fromEntries(t.map((n, i) => ['abcdefghij'[i], { tetes: n }])) });
const flip = (...t) => ({ saisies: Object.fromEntries(t.map((n, i) => ['abcdefghij'[i], { n: [], m: [], saute: false, force: n }])) });

test('6 qui prend : la partie s’arrête à 66 pile, le plus petit score gagne', () => {
  let p = jouer('six', ['Ana', 'Bob', 'Cléo'], {}, [six(10, 30, 20), six(5, 35, 20)]);
  assert.deepEqual(M.totaux(p), { a: 15, b: 65, c: 40 });
  assert.equal(M.etat(p).finie, false);
  assert.ok(p.brouillon);
  p.brouillon.saisies = six(0, 1, 30).saisies; P.valider(p);
  assert.equal(M.etat(p).finie, true);
  assert.equal(p.brouillon, null);
  assert.deepEqual(M.etat(p).gagnants.map((x) => x.nom), ['Ana']);
  assert.deepEqual(M.classement(p).map((x) => [x.nom, x.total, x.rang, x.dernier]), [['Ana', 15, 1, 0], ['Bob', 66, 2, 1], ['Cléo', 70, 3, 30]]);
});
test('6 qui prend : victoire partagée', () => {
  const p = jouer('six', ['Ana', 'Bob', 'Cléo'], {}, [six(10, 70, 10)]);
  assert.deepEqual(M.etat(p).gagnants.map((x) => x.nom), ['Ana', 'Cléo']);
  assert.deepEqual(M.classement(p).map((x) => x.rang), [1, 1, 3]);
  assert.equal(M.etat(p).egalite, true);
});
test('Flip 7 : 200 atteints, le plus haut gagne ; à égalité en tête on rejoue', () => {
  let p = jouer('flip', ['Ana', 'Bob', 'Cléo'], {}, [flip(199, 150, 10)]);
  assert.equal(M.etat(p).finie, false);
  p = jouer('flip', ['Ana', 'Bob', 'Cléo'], {}, [flip(200, 210, 10)]);
  assert.equal(M.etat(p).finie, true);
  assert.deepEqual(M.etat(p).gagnants.map((x) => x.nom), ['Bob']);
  p = jouer('flip', ['Ana', 'Bob', 'Cléo'], {}, [flip(205, 205, 10)]);
  assert.equal(M.etat(p).finie, false); assert.equal(M.etat(p).departage, true); assert.ok(p.brouillon);
  p.brouillon.saisies = flip(10, 20, 30).saisies; P.valider(p);
  assert.deepEqual([M.etat(p).finie, M.etat(p).gagnants[0].nom], [true, 'Bob']);
});
test('Uno : le gagnant ramasse tout, premier à 500', () => {
  const p = jouer('uno', ['Ana', 'Bob'], {}, [
    { gagnant: 'a', saisies: { a: { pile: [], force: 480 }, b: { pile: [], force: null } } },
    { gagnant: 'b', saisies: { a: { pile: [], force: null }, b: { pile: ['plus4', '9'], force: null } } },
  ]);
  assert.deepEqual(M.totaux(p), { a: 480, b: 59 });
  assert.equal(M.etat(p).finie, false);
  Object.assign(p.brouillon, { gagnant: 'a', saisies: { a: { pile: ['plus2'], force: null }, b: { pile: [], force: null } } }); P.valider(p);
  assert.equal(M.etat(p).finie, true); assert.equal(M.etat(p).gagnants[0].nom, 'Ana');
});
test('Uno, chacun garde ses points : le plus petit gagne quand quelqu’un atteint 500', () => {
  const s = (...t) => Object.fromEntries(t.map((f, i) => ['abc'[i], { pile: [], force: f }]));
  const p = jouer('uno', ['Ana', 'Bob', 'Cléo'], { comptage: 'chacun' }, [{ gagnant: 'a', saisies: s(null, 300, 40) }, { gagnant: 'c', saisies: s(90, 200, null) }]);
  assert.deepEqual(M.totaux(p), { a: 90, b: 500, c: 40 });
  assert.equal(M.etat(p).finie, true); assert.equal(M.etat(p).gagnants[0].nom, 'Cléo');
  assert.deepEqual(M.classement(p).map((x) => x.nom), ['Cléo', 'Ana', 'Bob']);
});
test('Skull King : finie après dix manches, et manche de départage', () => {
  const m = (a, b) => ({ saisies: { a: { pari: 1, plis: a, bonus: {}, rascal: 0, force: null }, b: { pari: 1, plis: b, bonus: {}, rascal: 0, force: null } } });
  const p = jouer('skull', ['Ana', 'Bob'], {}, Array(9).fill(0).map(() => m(1, 1)));
  assert.equal(M.etat(p).finie, false); assert.equal(p.brouillon.cartes, 10);
  Object.assign(p.brouillon, m(1, 1)); P.valider(p);
  assert.deepEqual([M.etat(p).finie, M.etat(p).egalite], [true, true]);
  p.sup = 1; P.accorder(p);
  assert.equal(M.etat(p).finie, false); assert.equal(p.brouillon.cartes, 10);
  Object.assign(p.brouillon, m(1, 2)); P.valider(p);
  assert.deepEqual([M.etat(p).finie, M.etat(p).egalite, M.etat(p).gagnants[0].nom], [true, false, 'Ana']);
});
test('Arrêter la partie avant la fin donne le meneur gagnant', () => {
  const p = jouer('flip', ['Ana', 'Bob'], {}, [flip(20, 50)]);
  p.arretee = true;
  assert.deepEqual([M.etat(p).finie, M.etat(p).gagnants[0].nom], [true, 'Bob']);
});

/* ---------- Joueurs, corrections, sauvegarde ---------- */

test('Prénoms : espaces, virgules, doublons sans casse ni accents, longueur, limite', () => {
  const l = [];
  assert.deepEqual(P.ajouter(l, '  Léo  ', 8).refus, []);
  assert.deepEqual(P.ajouter(l, 'leo', 8).refus, [{ nom: 'leo', raison: 'double' }]);
  P.ajouter(l, 'Inès, Hugo ;Zoé\nMarie   Lou,,', 8);
  assert.deepEqual(l.map((j) => j.nom), ['Léo', 'Inès', 'Hugo', 'Zoé', 'Marie Lou']);
  assert.equal(new Set(l.map((j) => j.id)).size, 5);
  assert.deepEqual(P.ajouter(l, 'A, B, C, D', 8).refus, [{ nom: 'D', raison: 'complet' }]);
  assert.equal(P.ajouter([], '   ', 8).ajoutes.length, 0);
  assert.equal(P.netNom('Maximilien-Alexandre'), 'Maximilien-Alexa');
  assert.equal(P.netNom('👩‍🚀'.repeat(3) + 'x').length > 0, true);
  assert.equal(P.renommer(l, l[0].id, 'HUGO'), 'double');
  assert.equal(P.renommer(l, l[0].id, '  '), 'vide');
  assert.equal(P.renommer(l, l[0].id, 'LÉO'), null);
  assert.equal(l[0].nom, 'LÉO');
  assert.deepEqual(P.retenir(['Hugo', 'Paul'], [{ nom: 'hugo' }, { nom: 'Ana' }]), ['hugo', 'Ana', 'Paul']);
});
test('Corriger une vieille manche recalcule tout, et peut rouvrir ou finir la partie', () => {
  const p = jouer('six', ['Ana', 'Bob'], {}, [six(10, 30), six(5, 40)]);
  assert.equal(M.etat(p).finie, true); assert.equal(p.brouillon, null);
  P.corriger(p, 1); p.correction.saisies.b.tetes = 4;
  assert.equal(M.totaux(p).b, 70, 'rien ne bouge avant d’enregistrer');
  P.enregistrerCorrection(p);
  assert.equal(M.totaux(p).b, 34); assert.equal(M.etat(p).finie, false); assert.ok(p.brouillon);
  P.corriger(p, 0); p.correction.saisies.a.tetes = 66; P.enregistrerCorrection(p);
  assert.equal(M.etat(p).finie, true); assert.equal(p.brouillon, null);
  P.supprimerManche(p, 0);
  assert.deepEqual(M.totaux(p), { a: 5, b: 4 }); assert.ok(p.brouillon);
});
test('Un joueur arrive, part et revient sans perdre ses points', () => {
  const p = jouer('six', ['Ana', 'Bob', 'Cléo'], {}, [six(10, 3, 7)]);
  P.ajouter(p.joueurs, 'Dan', 10, p.partis); P.accorder(p);
  assert.equal(M.totaux(p)[p.joueurs[3].id], 0);
  assert.equal(M.classement(p)[0].nom, 'Dan'); assert.equal(M.classement(p)[0].dernier, null);
  P.retirer(p, 'b'); P.accorder(p);
  assert.deepEqual(M.classement(p).map((x) => x.nom), ['Dan', 'Cléo', 'Ana']);
  assert.equal('b' in p.brouillon.saisies, false);
  P.ajouter(p.joueurs, 'bob', 10, p.partis); P.accorder(p);
  assert.equal(M.totaux(p).b, 3);
  // corriger la manche 1 sans rien saisir pour Dan ne lui invente pas un score
  P.corriger(p, 0); P.enregistrerCorrection(p);
  assert.equal(M.pointsManche(p, p.manches[0])[p.joueurs[2].id], null);
});
test('Le tour de table saute les joueurs déjà saisis', () => {
  const p = P.creer('six', table('Ana', 'Bob', 'Cléo'), {});
  const b = p.brouillon;
  assert.equal(P.prochain(p, b, 'a').id, 'b');
  b.saisies.b.tetes = 0;
  assert.equal(P.prochain(p, b, 'a').id, 'c');
  b.saisies.c.tetes = 4;
  assert.equal(P.prochain(p, b, 'a'), null, 'il ne reste que le joueur affiché');
  assert.equal(P.prochain(p, b, 'c').id, 'a');
  b.saisies.a.tetes = 2;
  assert.equal(P.prochain(p, b, 'c'), null);
});
test('Sauvegarde : aller-retour exact, et fichiers abîmés sans plantage', () => {
  const s = P.initial(); P.ajouter(s.table, 'Ana, Bob', 8);
  s.parties.six = P.creer('six', s.table, {}); Object.assign(s.parties.six.brouillon.saisies[s.table[0].id], { tetes: 12 });
  assert.deepEqual(P.lire(JSON.stringify(s)), s);
  for (const t of [null, '', '{', '[]', '"x"', '{"v":2}', '{"v":1,"table":3}', '{"v":1,"table":[],"noms":[],"parties":{"six":null,"echecs":{"joueurs":[1],"manches":[]}}}']) {
    const r = P.lire(t); assert.deepEqual(r.parties, {}); assert.deepEqual(r.table, []);
  }
  assert.equal(P.statut(undefined), 'aucune'); assert.equal(P.statut(s.parties.six), 'encours');
  assert.equal(P.statut(P.creer('uno', s.table, {})), 'aucune');
});

/* ---------- Skyjo ---------- */

const gs = (c, force = null) => ({ c: c.map(String), force });
const skyjo = (gagnant, ...l) => ({ gagnant, saisies: Object.fromEntries(l.map((x, i) => ['abcdefgh'[i], Array.isArray(x) ? gs(x) : gs([], x)])) });

test('Skyjo : total des cartes restantes, extension comprise', () => {
  const t = (...c) => M.scoreSkyjo(gs(c)).total;
  assert.equal(t(-2, -1, 0, 5, 12), 14);
  assert.equal(t(-2, -2, -1), -5);
  assert.equal(t(13, 'etoile', -4), 13 + 20 - 4);
  assert.equal(M.scoreSkyjo(gs([9, 9], 3)).total, 3, 'un total tapé à la main remplace les cartes');
  assert.deepEqual(M.cartesSkyjo({ version: 'base' }).map(Number), [-2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.deepEqual(M.cartesSkyjo({ version: 'extension' }).filter((c) => !M.cartesSkyjo({}).includes(c)), ['-4', '13', 'etoile']);
});
test('Skyjo : qui finit sans avoir seul le plus petit score double ses points, s’ils sont positifs', () => {
  const p = { jeu: 'skyjo', joueurs: table('A', 'B', 'C'), reglages: M.JEUX.skyjo.defaut, manches: [], sup: 0 };
  const pts = (...a) => Object.values(M.pointsManche(p, skyjo(...a)));
  assert.deepEqual(pts('a', 10, 24, 10), [20, 24, 10], 'l’exemple du livret, figure 3');
  assert.deepEqual(pts('a', 9, 24, 10), [9, 24, 10], 'seul plus petit : rien ne change');
  assert.deepEqual(pts('b', 10, 24, 10), [10, 48, 10]);
  assert.deepEqual(pts('a', -3, -5, 10), [-3, -5, 10], 'un score négatif ne double pas');
  assert.deepEqual(pts('a', 0, -5, 10), [0, -5, 10]);
  assert.deepEqual(pts('a', [5, 5], [1, 1], [12]), [20, 2, 12]);
  assert.equal(M.doubleSkyjo(p, skyjo('a', 10, 24, 10)), true);
  assert.equal(M.doubleSkyjo(p, skyjo(null, 10, 24, 10)), false);
});
test('Skyjo : la partie s’arrête à 100 atteints ou dépassés, le plus petit total gagne', () => {
  let p = jouer('skyjo', ['Ana', 'Bob', 'Cléo'], {}, [skyjo('a', 10, 60, 30), skyjo('c', 25, 39, 12)]);
  assert.deepEqual(M.totaux(p), { a: 35, b: 99, c: 42 }); assert.equal(M.etat(p).finie, false); assert.equal(p.brouillon.gagnant, null);
  Object.assign(p.brouillon, skyjo('a', 1, 1, 40)); P.valider(p);
  assert.deepEqual(M.totaux(p), { a: 37, b: 100, c: 82 }, 'Ana finit à égalité de points avec Bob : son point double');
  assert.deepEqual([M.etat(p).finie, M.etat(p).gagnants.map((x) => x.nom)], [true, ['Ana']]);
  assert.deepEqual(M.classement(p).map((x) => x.nom), ['Ana', 'Cléo', 'Bob']);
  p = jouer('skyjo', ['Ana', 'Bob'], {}, [skyjo('b', -7, 3)]);
  assert.deepEqual(M.totaux(p), { a: -7, b: 6 }, 'un total de partie peut être négatif');
});
test('Skyjo : une saisie n’est complète qu’avec la personne qui a fini et au moins une carte', () => {
  const p = P.creer('skyjo', table('Ana', 'Bob'), {}), b = p.brouillon;
  b.saisies.a.c = ['5']; assert.equal(M.estSaisi(p, b, 'a'), false);
  b.gagnant = 'b'; assert.equal(M.estSaisi(p, b, 'a'), true); assert.equal(M.estSaisi(p, b, 'b'), false);
  b.saisies.b.force = 0; assert.equal(M.estSaisi(p, b, 'b'), true, 'toutes les colonnes parties : zéro, tapé à la main');
});

/* ---------- Le Roi des Nains ---------- */

const donne = (tuile, ...l) => ({ tuile, saisies: Object.fromEntries(l.map((x, i) => ['abcde'[i], typeof x === 'number' ? { n: {}, carte: 0, force: x } : { carte: 0, force: null, ...x }])) });

test('Le Roi des Nains : les exemples des livrets 2011 et 2021', () => {
  const n = (tuile, o, carte = 0) => M.scoreNains({ n: o, carte, force: null }, tuile).total;
  const sansNain = [['chevalier', 1], ['nain', -1]];
  assert.deepEqual([n(sansNain, { chevalier: 0, nain: 6 }), n(sansNain, { chevalier: 5, nain: 1 }), n(sansNain, { chevalier: 8, nain: 6 })], [-6, 4, 2], 'Catie, Bruno et Pierre (2011)');
  assert.equal(n([['roi', 3], ['dame', -3]], { roi: 2, dame: 1 }, 3), 6, 'deux rois, une dame et le Porte-étendard (2021)');
  assert.equal(n([['troisquatre', 4]], { troisquatre: 3 }), 12, 'De trois quarts : +4 par 3 et par 4');
  assert.equal(n([['fin', -2]], { fin: 3 }), -6, 'Sacrifiez l’arrière-garde : −2 par pli parmi les quatre derniers');
  assert.equal(n([['serie', 2]], { serie: 5 }), 10, 'La loi des séries : +2 par pli d’affilée');
  assert.equal(n([['objectif', 10]], { objectif: 1 }), 10); assert.equal(n([['objectif', 10]], { objectif: 0 }), 0);
  assert.equal(M.scoreNains({ n: { roi: 2 }, carte: 1, force: -4 }, [['roi', 3]]).total, -4);
});
test('Le Roi des Nains : sept donnes, puis une de plus tant qu’il y a égalité en tête', () => {
  const t = [['chevalier', 1]], d = (...l) => donne(t, ...l);
  let p = jouer('nains', ['Ana', 'Bob', 'Cléo'], {}, Array(6).fill(0).map(() => d(-1, -2, -3)));
  assert.equal(M.etat(p).finie, false); assert.deepEqual([p.brouillon.phase, p.brouillon.tuile], ['tuile', []]);
  Object.assign(p.brouillon, d(-1, 5, 0)); P.valider(p);
  assert.deepEqual(M.totaux(p), { a: -7, b: -7, c: -18 });
  assert.deepEqual([M.etat(p).finie, M.etat(p).departage], [false, true]); assert.ok(p.brouillon);
  Object.assign(p.brouillon, d(2, 2, 9)); P.valider(p); assert.equal(M.etat(p).finie, false, 'encore à égalité : une neuvième donne');
  Object.assign(p.brouillon, d(1, 3, 0)); P.valider(p);
  assert.deepEqual([M.etat(p).finie, M.etat(p).gagnants.map((x) => x.nom), M.totaux(p)], [true, ['Bob'], { a: -4, b: -2, c: -9 }], 'on peut gagner avec un total négatif');
});
test('Le Roi des Nains : plis par donne, et saisie complète quand chaque ligne de la tuile est comptée', () => {
  assert.deepEqual([3, 4, 5].map(M.plisNains), [13, 10, 8]);
  const p = P.creer('nains', table('Ana', 'Bob', 'Cléo'), {}), b = p.brouillon;
  assert.equal(M.estSaisi(p, b, 'a'), false, 'pas de tuile, pas de points'); assert.equal(P.entamee(p), false);
  b.tuile = [['roi', 3], ['dame', -3]]; assert.equal(P.entamee(p), true);
  b.saisies.a.n = { roi: 0 }; assert.equal(M.estSaisi(p, b, 'a'), false);
  b.saisies.a.n.dame = 0; assert.equal(M.estSaisi(p, b, 'a'), true);
});

/* ---------- Trio ---------- */

const trio = (...l) => ({ gagnant: null, saisies: Object.fromEntries(l.map((t, i) => ['abcdef'[i], { t }])) });

test('Trio : trois trios, deux trios liés, ou le trio de 7', () => {
  const simple = M.JEUX.trio.defaut, picante = { ...simple, mode: 'picante' };
  assert.equal(M.gagneTrio([1, 2], simple), false); assert.equal(M.gagneTrio([1, 2, 3], simple), true); assert.equal(M.gagneTrio([7], simple), true); assert.equal(M.gagneTrio([], simple), false);
  assert.equal(M.gagneTrio([2, 5], picante), true, 'exemple du livret'); assert.equal(M.gagneTrio([2, 9], picante), true, 'exemple du livret');
  assert.equal(M.gagneTrio([1, 2, 3], picante), false); assert.equal(M.gagneTrio([7], picante), true); assert.equal(M.gagneTrio([10, 6, 3], picante), true);
  for (let a = 1; a <= 12; a++) for (let b = 1; b <= 12; b++) if (a !== b && a !== 7 && b !== 7) assert.equal(M.gagneTrio([a, b], picante), a + b === 7 || a - b === 7 || b - a === 7, `${a} et ${b}`);
});
test('Trio : une manche gagnée vaut un point, la soirée s’arrête quand on veut ou à la cible', () => {
  let p = jouer('trio', ['Ana', 'Bob', 'Cléo'], {}, [trio([1, 2, 3], [4], []), trio([], [7], [1, 2]), trio([5, 6, 8], [], [])]);
  assert.deepEqual(M.totaux(p), { a: 2, b: 1, c: 0 }); assert.equal(M.etat(p).finie, false, 'sans limite');
  P.arreter(p); assert.deepEqual([M.etat(p).finie, M.etat(p).gagnants[0].nom, p.brouillon], [true, 'Ana', null]);
  P.reprendre(p); assert.equal(M.etat(p).finie, false); assert.ok(p.brouillon);
  p = jouer('trio', ['Ana', 'Bob', 'Cléo'], { cible: 2 }, [trio([7], [], []), { ...trio([], [], []), gagnant: 'a' }]);
  assert.deepEqual([M.etat(p).finie, M.etat(p).gagnants[0].nom, p.brouillon], [true, 'Ana', null], 'le gagnant peut aussi être désigné directement');
});
test('Trio par équipes : on joue avec la personne d’en face, et les trios se mettent en commun', () => {
  const noms = (p) => M.equipesTrio(p).map((q) => q.map((j) => j.nom).join('+'));
  const r = { equipes: true };
  assert.deepEqual(noms(P.creer('trio', table('A', 'B', 'C', 'D'), r)), ['A+C', 'B+D']);
  assert.deepEqual(noms(P.creer('trio', table('A', 'B', 'C', 'D', 'E', 'F'), r)), ['A+D', 'B+E', 'C+F']);
  assert.deepEqual(noms(P.creer('trio', table('A', 'B', 'C', 'D', 'E'), r)), ['A', 'B', 'C', 'D', 'E'], 'à cinq, pas d’équipes');
  assert.deepEqual(noms(P.creer('trio', table('A', 'B', 'C', 'D'), {})), ['A', 'B', 'C', 'D']);
  const p = jouer('trio', ['A', 'B', 'C', 'D'], r, [trio([1, 2], [3], [4], [])]);
  assert.deepEqual(M.totaux(p), { a: 1, b: 0, c: 1, d: 0 });
});

/* ---------- Mölkky ---------- */

const lancer = (p, n) => P.lancer(p, n ? [n] : []); // une seule quille, ou aucune
const molkky = (noms, lancers, r = {}) => { const p = P.creer('molkky', table(...noms), r); for (const n of lancers) lancer(p, n); return p; };
const scores = (p) => Object.values(M.totaux(p));

test('Mölkky : une quille vaut son numéro, plusieurs valent leur nombre', () => {
  for (let n = 1; n <= 12; n++) assert.equal(M.pointsMolkky([n]), n);
  for (const [q, pts] of [[[], 0], [[12, 11], 2], [[1, 2], 2], [[7, 9, 8], 3], [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 12]]) assert.equal(M.pointsMolkky(q), pts, String(q));
  const p = P.creer('molkky', table('Ana', 'Bob'), {}); assert.deepEqual(p.brouillon.q, []);
  p.brouillon.q = [5, 9]; P.lancer(p, [5, 9]); assert.deepEqual([scores(p), p.brouillon.q, p.brouillon.saisies.a], [[2, 0], [], { n: 2, q: [5, 9] }], 'le lancer noté garde ses quilles, le suivant repart sans');
  P.lancer(p, []); assert.deepEqual([p.manches[0].q, p.manches[0].saisies.b], [undefined, { n: 0, q: [] }]);
  p.brouillon.q = [4]; P.annulerLancer(p); assert.deepEqual([P.lanceur(p).nom, p.brouillon.q, p.brouillon.saisies.b], ['Bob', [], { n: null }], 'rien ne reste choisi après une annulation');
});
test('Mölkky : 50 pile gagne, au-delà on retombe à 25', () => {
  let p = molkky(['Ana', 'Bob'], [12, 1, 12, 1, 12, 1, 12, 1]);
  assert.deepEqual(scores(p), [48, 4]); assert.equal(M.etat(p).finie, false); assert.equal(P.lanceur(p).nom, 'Ana');
  lancer(p, 3); assert.deepEqual(scores(p), [25, 4], '48 + 3 : retour à 25'); assert.equal(M.deroule(p).etats.a.trop, true); assert.equal(M.classement(p)[0].dernier, 3);
  P.annulerLancer(p); assert.deepEqual(scores(p), [48, 4]); assert.equal(P.lanceur(p).nom, 'Ana');
  lancer(p, 2);
  assert.deepEqual([scores(p), M.etat(p).finie, M.etat(p).gagnants[0].nom, p.brouillon, P.lanceur(p)], [[50, 4], true, 'Ana', null, null], 'la partie s’arrête sans attendre la fin du tour');
  P.annulerLancer(p); assert.deepEqual([scores(p), M.etat(p).finie, P.lanceur(p).nom], [[48, 4], false, 'Ana'], 'un dernier lancer mal tapé se rattrape');
});
test('Mölkky : trois ratés de suite éliminent, la dernière personne debout gagne', () => {
  const p = molkky(['Ana', 'Bob', 'Cléo'], [0, 5, 7, 0, 0, 0, 0, 0, 3]);
  assert.deepEqual(M.deroule(p).etats.a, { score: 0, rates: 3, elimine: true, trop: false, dernier: 0 });
  assert.equal(M.classement(p)[2].nom, 'Ana'); assert.equal(M.classement(p)[2].dernier, 0);
  assert.equal(M.deroule(p).etats.b.rates, 2); assert.equal(P.lanceur(p).nom, 'Bob', 'Ana ne lance plus');
  lancer(p, 4); assert.equal(M.deroule(p).etats.b.rates, 0, 'un lancer réussi efface les ratés');
  assert.equal(P.lanceur(p).nom, 'Cléo'); lancer(p, 0); assert.equal(P.lanceur(p).nom, 'Bob', 'tour bouclé à deux');
  lancer(p, 0); lancer(p, 0); lancer(p, 0); lancer(p, 0);
  assert.deepEqual([M.etat(p).finie, M.etat(p).gagnants.map((x) => x.nom), scores(p)], [true, ['Bob'], [0, 9, 10]], 'Cléo a plus de points, mais elle est éliminée');
  assert.deepEqual(M.classement(p).map((x) => [x.nom, x.rang, x.elimine]), [['Bob', 1, false], ['Cléo', 2, true], ['Ana', 3, true]]);
});
test('Mölkky : en option, trois ratés remettent à zéro', () => {
  const p = molkky(['Ana', 'Bob'], [9, 1, 0, 1, 0, 1, 0, 1, 6], { rates: 'zero' });
  assert.deepEqual(M.deroule(p).etats.a, { score: 6, rates: 0, elimine: false, trop: false, dernier: 6 });
});
test('Mölkky : passer son tour, arriver, partir, revenir', () => {
  const p = molkky(['Ana', 'Bob', 'Cléo'], [1]);
  p.brouillon.actif = 'c'; lancer(p, 3); // Bob est parti chercher à boire
  assert.equal(P.lanceur(p).nom, 'Bob'); assert.equal(p.manches.length, 0);
  lancer(p, 2); assert.deepEqual([p.manches.length, p.manches[0].file, P.lanceur(p).nom], [1, ['a', 'c', 'b'], 'Ana']);
  P.annulerLancer(p); assert.deepEqual([p.manches.length, P.lanceur(p).nom, scores(p)], [0, 'Bob', [1, 0, 3]]); lancer(p, 2);
  lancer(p, 10); P.retirer(p, 'b'); P.accorder(p); assert.equal(P.lanceur(p).nom, 'Cléo'); lancer(p, 4);
  assert.deepEqual([p.manches.length, P.lanceur(p).nom, M.totaux(p)], [2, 'Ana', { a: 11, c: 7 }]);
  P.ajouter(p.joueurs, 'bob', 12, p.partis); P.accorder(p); assert.deepEqual(M.totaux(p), { a: 11, c: 7, b: 2 });
  P.retirer(p, 'b'); P.accorder(p); P.annulerLancer(p); assert.deepEqual([P.lanceur(p).nom, M.totaux(p)], ['Cléo', { a: 11, c: 3 }]);
});
test('Mölkky : corriger un vieux lancer peut finir la partie, ou la rouvrir', () => {
  const p = molkky(['Ana', 'Bob'], [12, 1, 12, 1, 12, 1, 11, 1, 1, 1]); assert.deepEqual(scores(p), [48, 5]);
  P.corriger(p, 0); p.correction.saisies.a.n = 2; P.enregistrerCorrection(p); assert.deepEqual(scores(p), [38, 5]); assert.equal(P.lanceur(p).nom, 'Ana');
  lancer(p, 12); assert.equal(M.etat(p).finie, true); assert.equal(p.brouillon, null);
  P.corriger(p, 0); p.correction.saisies.a.n = 3; P.enregistrerCorrection(p);
  assert.deepEqual([scores(p), M.etat(p).finie, P.lanceur(p).nom], [[25, 5], false, 'Ana'], '51 : retour à 25, la partie continue');
  const q = molkky(['Ana', 'Bob'], [12, 1, 12, 1, 12, 1, 12, 1, 1, 1, 0, 5]);
  P.corriger(q, 3); q.correction.saisies.b.n = 9; P.enregistrerCorrection(q); assert.deepEqual(scores(q), [49, 18]);
  P.corriger(q, 4); q.correction.saisies.a.n = 2; P.enregistrerCorrection(q);
  assert.deepEqual([M.etat(q).finie, scores(q), q.brouillon], [true, [50, 12], null], 'ce qui suit la victoire ne compte plus');
});
test('Mölkky : finir plus tôt garde les lancers du tour en cours, et les rend si on reprend', () => {
  const p = molkky(['Ana', 'Bob', 'Cléo'], [5, 6, 7, 8]);
  P.arreter(p); assert.deepEqual([M.etat(p).finie, M.etat(p).gagnants[0].nom, scores(p), p.manches.length], [true, 'Ana', [13, 6, 7], 2]);
  P.reprendre(p); assert.deepEqual([M.etat(p).finie, P.lanceur(p).nom, p.manches.length, scores(p)], [false, 'Bob', 1, [13, 6, 7]]);
});

test('Corriger une manche pendant l’absence d’un joueur ne lui retire pas ses points', () => {
  const p = jouer('six', ['Ana', 'Bob', 'Cléo'], {}, [six(10, 3, 7)]);
  P.retirer(p, 'b'); P.accorder(p);
  P.corriger(p, 0); p.correction.saisies.a.tetes = 12; P.enregistrerCorrection(p);
  P.ajouter(p.joueurs, 'Bob', 10, p.partis); P.accorder(p);
  assert.deepEqual(M.totaux(p), { a: 12, c: 7, b: 3 });
});

/* ---------- Seconde implémentation, pour recouper ---------- */

test('Recoupement : 20 000 manches au hasard par jeu, calculées autrement', () => {
  let g = 42; const h = (n) => { g = (g * 1103515245 + 12345) % 2147483648; return Math.floor((g / 2147483648) * n); };
  const VAL = { c14: 10, n14: 20, sirene: 20, pirate: 30, roi: 40, second: 30, monstre: 20, huit: 5, sept: -5, butin: 20 };
  for (let k = 0; k < 20000; k++) {
    // Skull King : on accumule pli par pli au lieu de multiplier
    const cartes = 1 + h(10), pari = h(cartes + 1), plis = h(cartes + 1), ext = h(2) === 1, bonus = {}; let attendu = 0;
    for (const b of M.bonusSkull(ext ? EXT : SK)) bonus[b.cle] = h(b.max + 1);
    if (pari === plis) { for (let i = 0; i < pari; i++) attendu += 20; if (!pari) for (let i = 0; i < cartes; i++) attendu += 10; for (const c in bonus) for (let i = 0; i < bonus[c]; i++) attendu += VAL[c]; }
    else if (!pari) for (let i = 0; i < cartes; i++) attendu -= 10;
    else for (let i = Math.min(pari, plis); i < Math.max(pari, plis); i++) attendu -= 10;
    assert.equal(sk(pari, plis, cartes, bonus, ext ? EXT : SK), attendu);
    // Flip 7 et Vengeance : tirage sans remise
    const sac = [...Array(13).keys()], n = []; for (let i = 1 + h(7); i; i--) n.push(sac.splice(h(sac.length), 1)[0]);
    const m = M.MODIFS_FLIP.filter(() => h(3) === 0); let t = 0;
    for (const v of n) t += v; if (m.includes('×2')) t += t; for (const v of [2, 4, 6, 8, 10]) if (m.includes('+' + v)) t += v; if (n.length > 6) t += 15;
    assert.equal(fl(n, m), t);
    const sac2 = [...Array(14).keys(), '13b'], n2 = []; for (let i = 1 + h(7); i; i--) n2.push(sac2.splice(h(sac2.length), 1)[0]);
    const m2 = M.MODIFS_VENG.filter(() => h(3) === 0); let u = 0;
    for (const v of n2) u += v === '13b' ? 13 : v; if (m2.includes('÷2')) u = (u - (u % 2)) / 2; for (const v of [2, 4, 6, 8, 10]) if (m2.includes('−' + v)) u -= v;
    if (u < 0) u = 0; if (n2.length === 7) u += 15; else if (n2.includes(0)) u = 0;
    assert.equal(ve(n2, m2), u);
  }
});

test('Recoupement : 20 000 manches de Skyjo et du Roi des Nains, 3 000 parties de Mölkky, calculées autrement', () => {
  let g = 7; const h = (n) => { g = (g * 1103515245 + 12345) % 2147483648; return Math.floor((g / 2147483648) * n); };
  const ids = 'abcdefgh';
  for (let k = 0; k < 20000; k++) {
    // Skyjo : on trie les scores pour savoir si celui qui a fini est seul premier
    const nb = 2 + h(7), c = M.cartesSkyjo({ version: k % 2 ? 'extension' : 'base' }), qui = h(nb), joueurs = table(...Array(nb).fill('x'));
    const mains = Array.from({ length: nb }, () => Array.from({ length: 1 + h(12) }, () => c[h(c.length)]));
    const brut = mains.map((m) => { let t = 0; for (const v of m) t += v === 'etoile' ? 20 : parseInt(v, 10); return t; });
    const tri = [...brut].sort((a, b) => a - b), seul = brut[qui] === tri[0] && tri[1] !== tri[0];
    const attendu = brut.map((v, i) => (i === qui && !seul && v > 0 ? v + v : v));
    assert.deepEqual(Object.values(M.pointsManche({ jeu: 'skyjo', joueurs, reglages: {}, manches: [] }, skyjo(ids[qui], ...mains))), attendu);
    // Le Roi des Nains : on additionne carte par carte
    const o = Object.keys(M.OBJETS_NAINS), a = o[h(13)], b = o[h(13)], va = h(21) - 10, vb = h(21) - 10, na = h(9), n2 = h(9), sp = h(7) - 3; let t = sp;
    for (let i = 0; i < na; i++) t += va; if (b !== a) for (let i = 0; i < n2; i++) t += vb;
    assert.equal(M.scoreNains({ n: b === a ? { [a]: na } : { [a]: na, [b]: n2 }, carte: sp, force: null }, b === a ? [[a, va]] : [[a, va], [b, vb]]).total, t);
  }
  for (let k = 0; k < 3000; k++) {
    // Mölkky : chaque joueur tient sa propre ligne, comme sur une feuille de papier
    const nb = 2 + h(4), noms = Array.from({ length: nb }, (_, i) => 'N' + i), p = P.creer('molkky', table(...noms), k % 3 ? {} : { rates: 'zero' });
    const sc = Array(nb).fill(0), rt = Array(nb).fill(0), out = Array(nb).fill(false); let i = 0, gagne = -1, garde = 0;
    while (gagne < 0 && garde++ < 600) {
      while (out[i]) i = (i + 1) % nb;
      assert.equal(P.lanceur(p).id, ids[i]);
      const q = []; if (h(3)) for (let m = h(2) ? 1 : 2 + h(11); m; m--) { let c; do c = 1 + h(12); while (q.includes(c)); q.push(c); }
      let n = 0, seule; for (seule of q) n++; if (n === 1) n = seule; P.lancer(p, q);
      if (n === 0) { rt[i]++; if (rt[i] === 3) { rt[i] = 0; if (k % 3) out[i] = true; else sc[i] = 0; } } else { rt[i] = 0; sc[i] = sc[i] + n > 50 ? 25 : sc[i] + n; }
      if (sc[i] === 50) gagne = i; else if (out.filter((x) => !x).length === 1) gagne = out.indexOf(false);
      assert.deepEqual(scores(p), sc); assert.equal(M.etat(p).finie, gagne >= 0);
      i = (i + 1) % nb;
    }
    if (gagne >= 0) assert.deepEqual(M.etat(p).gagnants.map((x) => x.id), [ids[gagne]]);
    // tout annuler ramène au premier lancer, sans rien laisser
    if (k % 50 === 0) { for (let n = 0; n < garde; n++) P.annulerLancer(p); assert.deepEqual([scores(p), P.lanceur(p).id, p.manches.length], [Array(nb).fill(0), 'a', 0]); }
  }
});

test('La page annonce chaque module, pour que la première ouverture ne les charge pas en cascade', () => {
  const D = new URL('..', import.meta.url), dits = [...readFileSync(new URL('index.html', D), 'utf8').matchAll(/rel="modulepreload" href="([^"]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(dits, readdirSync(D).filter((f) => f.endsWith('.js') && f !== 'app.js' && f !== 'sw.js').sort());
});
