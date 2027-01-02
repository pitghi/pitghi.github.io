// Parties complètes, jouées au doigt, des quatre jeux ajoutés ensuite : Skyjo, Le Roi des Nains, Trio et Mölkky.
// node points/tests/parcours2.mjs [filtre]
import assert from 'node:assert/strict';
import { jouerTout, servir, lireNb, skyjoAttendu, nainsAttendu, trioGagne, molkkyAttendu, hasard } from './outils.mjs';

const Q = ['Camille', 'Hugo', 'Inès', 'Léo'], T = Q.slice(0, 3), tests = [];
const test = (nom, f, o = {}) => tests.push({ nom, f, o });
const somme = (a, b) => a.map((x, i) => x + b[i]);
const objet = (noms, l) => Object.fromEntries(noms.map((n, i) => [n, l[i]]));
const rangs = (l, sens) => l.map((x) => 1 + l.filter((y) => sens * (y - x) > 0).length);
const lu = async (t, sel) => (await t.p.locator(sel).innerText()).replace(/\s+/g, ' ').trim();
const bande = (t, nom) => t.p.locator('.bande button', { hasText: nom });
// Le classement affiché, comparé aux totaux attendus : scores, rangs et ordre.
async function verifier(t, N, tot, sens, quoi) {
  const l = await t.scores(), r = rangs(tot, sens), fin = await t.existe('.fini'), montres = N.map((_, i) => i).filter((i) => !fin || r[i] > 1);
  assert.deepEqual(l.map((x) => x.rang), montres.map((i) => r[i]).sort((a, b) => a - b), `rangs, ${quoi}`);
  for (const x of l) { const i = N.indexOf(x.nom); assert.deepEqual([x.total, x.rang], [tot[i], r[i]], `${x.nom}, ${quoi}`); }
  assert.equal(l.length, montres.length);
}

/* ================= Skyjo ================= */

test('Skyjo : partie en 100 calculée à la main, avec l’exemple du livret', async (t) => {
  await t.aller(); await t.ouvrir('skyjo'); await t.joueurs(T); assert.match(await lu(t, '.reglages'), /fin à 100 points/); await t.partir();
  assert.equal(await t.titre(), 'Qui a fini en premier ?');
  // Livret : A finit avec 10, B a 24, C a 10. A double.
  await t.toucher(t.p.locator('.vainqueur button', { hasText: 'Camille' })); await t.prisesSkyjo({ c: ['−2', '5', '7'] }); assert.equal(await lu(t, '.pied .total'), '10'); assert.equal(await lu(t, '.rappel span'), 'Camille a fini en premier'); await t.suite();
  await t.prisesSkyjo({ c: ['12', '9', '3'] }); assert.equal(await lu(t, '.pied .total'), '24'); assert.equal(await lu(t, '.rappel span'), 'Camille a fini en premier'); await t.suite();
  await t.prisesSkyjo({ c: ['10', '0', '0'] }); assert.equal(await lu(t, '.rappel span'), 'Camille double : 10 devient 20'); await t.valider();
  await verifier(t, T, [20, 24, 10], -1, 'manche 1'); assert.deepEqual((await t.tableau())[0], [20, 24, 10]); await t.suite();
  // Un total négatif ne double pas, même battu ; et il fait baisser le score.
  await t.mancheSkyjo(T, 1, [{ somme: 12 }, { c: ['−2', '−1', '0'] }, { somme: -5 }]); await verifier(t, T, [32, 21, 5], -1, 'manche 2'); await t.suite();
  // Zéro partout : rien à doubler.
  await t.mancheSkyjo(T, 2, [{ somme: 0 }, { somme: 30 }, { c: [] }]); await verifier(t, T, [32, 51, 5], -1, 'manche 3'); assert.ok(await t.existe('.encours')); await t.suite();
  // Strictement le plus petit : pas doublé. Et 100 pile arrête la partie.
  await t.mancheSkyjo(T, 1, [{ somme: 50 }, { c: ['12', '12', '11', '10', '4', '0'] }, { somme: 60 }]); assert.equal(await t.titre(), 'Inès s’envole !'); assert.equal(await lu(t, '.podium b'), '65');
  assert.deepEqual(await t.scores(), [{ rang: 2, nom: 'Camille', total: 82 }, { rang: 3, nom: 'Hugo', total: 100 }]); assert.deepEqual(await t.tableau(), [[50, 49, 60], [0, 30, 0], [12, -3, -5], [20, 24, 10]]);
  await t.toucher(t.bouton('Revanche')); assert.equal(await t.titre(), 'Qui a fini en premier ?'); assert.equal(await lu(t, '.ou'), 'Manche 1');
});

const VALEURS = ['−2', '−1', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
for (const [nom, graine, n, ext] of [['8 joueurs', 61, 8, false], ['2 joueurs', 62, 2, false], ['extension, 4 joueurs', 63, 4, true]]) test(`Skyjo au hasard : ${nom}`, async (t) => {
  const h = hasard(graine), N = ['Ana', 'Bob', 'Chloé', 'David', 'Élise', 'Farid', 'Gaëlle', 'Hélène'].slice(0, n); let tot = N.map(() => 0);
  await t.aller('skyjo'); await t.joueurs([N.join(',')]); if (ext) await t.toucher(t.p.locator('.choix button', { hasText: 'extension' })); await t.partir();
  for (let m = 0; m < 30; m++) {
    let etoiles = 3, moins4 = 1; const fini = h.entre(0, n - 1);
    const l = N.map(() => (h.x() < 0.3 ? { somme: h.entre(-6, 60) } : { c: Array.from({ length: 3 * h.un([0, 1, 1, 2, 2, 3, 4]) }, () => { if (ext && h.x() < 0.12 && etoiles) { etoiles--; return 'Étoile'; } if (ext && h.x() < 0.08 && moins4) { moins4--; return '−4'; } return ext && h.x() < 0.1 ? '13' : h.un(VALEURS); }) }));
    await t.mancheSkyjo(N, fini, l); const pts = skyjoAttendu(l, fini); tot = somme(tot, pts); assert.deepEqual((await t.tableau())[0], pts, JSON.stringify([fini, l]));
    await verifier(t, N, tot, -1, `manche ${m + 1}`); const fin = tot.some((x) => x >= 100); assert.equal(await t.existe('.fini'), fin);
    if (fin) { assert.equal(lireNb(await lu(t, '.podium b')), Math.min(...tot)); return; } await t.suite();
  }
  assert.fail('partie sans fin');
});

test('Skyjo : l’extension ajoute ses trois cartes, et rien d’autre ne change', async (t) => {
  const cartes = () => t.p.locator('.tuiles button').evaluateAll((l) => l.map((b) => b.getAttribute('aria-label')));
  await t.aller('skyjo'); await t.joueurs(Q); await t.partir(); await t.toucher(t.p.locator('.vainqueur button').first()); assert.deepEqual(await cartes(), VALEURS);
  await t.toucher(t.bouton('Retour')); await t.toucher(t.p.locator('.choix button', { hasText: 'extension' })); await t.toucher(t.bouton('Reprendre')); assert.deepEqual(await cartes(), ['−4', ...VALEURS, '13', 'Étoile']);
  await t.prisesSkyjo({ c: ['−4', '13', 'Étoile'] }); assert.equal(await lu(t, '.pied .total'), '29');
  await t.toucher(t.bouton('Règles')); assert.match(await lu(t, '.livret'), /L’extension Mélange ses 14 cartes/);
});

test('Skyjo : mauvaise personne, carte en trop, façon de compter, correction', async (t) => {
  await t.aller('skyjo'); await t.joueurs(Q); await t.partir(); await t.toucher(t.p.locator('.vainqueur button', { hasText: 'Hugo' })); assert.match(await t.p.locator('main h1').textContent(), /^Hugo/);
  await t.toucher(t.bouton('Changer')); assert.equal(await t.p.locator('.vainqueur [aria-pressed=true]').innerText(), 'Hugo'); await t.toucher(t.p.locator('.vainqueur button', { hasText: 'Camille' })); assert.match(await t.p.locator('main h1').textContent(), /^Camille/);
  assert.ok(await t.p.locator('.cta.suite').isDisabled(), 'rien de noté'); await t.prisesSkyjo({ c: Array(12).fill('1') }); assert.equal(await lu(t, '.pied .total'), '12'); assert.ok(await t.p.locator('.tuiles button').first().isDisabled(), 'pas de treizième carte');
  await t.toucher(t.bouton('Annuler la dernière carte')); assert.equal(await lu(t, '.pied .total'), '11'); assert.match(await lu(t, '.pied .mots'), /11 cartes/); await t.suite();
  // Taper la somme efface les cartes touchées, et le choix est retenu pour la suite.
  await t.prisesSkyjo({ c: ['5', '5'] }); await t.facon('Taper la somme'); assert.equal(await lu(t, '.pied .total'), '·'); assert.ok(await t.p.locator('.cta.suite').isDisabled()); await t.pave(40); await t.toucher(t.bouton('Effacer')); assert.equal(await lu(t, '.pied .total'), '4'); await t.toucher(t.bouton('Effacer')); assert.equal(await lu(t, '.pied .total'), '·'); await t.pave(2); assert.equal(await lu(t, '.pied .total'), '2'); await t.toucher('.plan .signe'); assert.equal(await lu(t, '.pied .total'), '−2'); await t.suite();
  assert.ok(await t.existe('.plan .pave'), 'la façon de compter est retenue'); await t.pave(7); await t.suite(); await t.pave(9); await t.suite();
  assert.equal(await t.alerte(), '11 cartes pour Camille ?'); await t.toucher(t.bouton('Vérifier')); await t.toucher(bande(t, 'Camille')); assert.equal(await lu(t, '.pied .total'), '22', 'Camille double : Hugo a −2'); await t.toucher('.tuiles button[aria-label="4"]'); await t.valider();
  await verifier(t, Q, [30, -2, 7, 9], -1, 'avant correction');
  // C'est Léo qui avait fini : le double change de camp.
  await t.toucher(t.bouton('Corriger la manche 1')); await t.toucher(t.bouton('Changer')); await t.toucher(t.p.locator('.vainqueur button', { hasText: 'Léo' })); await t.suite(); await verifier(t, Q, [15, -2, 7, 18], -1, 'après correction');
  await t.toucher(t.bouton('Corriger la manche 1')); await t.toucher(t.bouton('Supprimer cette manche')); await t.toucher(t.bouton('Supprimer')); assert.equal(await t.titre(), 'Tout le monde à zéro');
});

test('Skyjo : plus une seule carte, puis on se ravise', async (t) => {
  await t.aller('skyjo'); await t.joueurs(T); await t.partir(); await t.toucher(t.p.locator('.vainqueur button').first()); await t.toucher(t.bouton('Plus une seule'));
  assert.ok(await t.existe('.tuiles'), 'on reste sur les cartes'); assert.match(await lu(t, '.pied .mots'), /Plus une carte/); assert.equal(await lu(t, '.pied .total'), '0'); assert.ok(!(await t.p.locator('.cta.suite').isDisabled()));
  await t.toucher(t.bouton('Annuler')); assert.equal(await lu(t, '.pied .total'), '·'); await t.toucher(t.bouton('Plus une seule')); await t.toucher('.tuiles button[aria-label="8"]'); assert.equal(await lu(t, '.pied .total'), '8'); assert.match(await lu(t, '.pied .mots'), /1 carte/);
});

test('Skyjo en 50 : deux plus petits scores partagent la victoire', async (t) => {
  await t.aller('skyjo'); await t.joueurs(T); await t.regler('50'); await t.partir(); await t.mancheSkyjo(T, 0, [{ somme: 5 }, { somme: 50 }, { somme: 10 }]); assert.ok(await t.existe('.fini')); assert.equal(await t.titre(), 'Camille s’envole !');
  await t.toucher(t.bouton('Revanche')); await t.mancheSkyjo(T, 1, [{ somme: 8 }, { somme: 30 }, { somme: 8 }]); assert.equal(await t.titre(), 'Camille et Inès s’envolent !'); assert.deepEqual(await t.scores(), [{ rang: 3, nom: 'Hugo', total: 60 }]);
});

/* ================= Le Roi des Nains ================= */

test('Le Roi des Nains : sept donnes calculées à la main, avec les exemples des livrets', async (t) => {
  await t.aller(); await t.ouvrir('nains'); await t.joueurs(Q); await t.partir(); assert.equal(await t.titre(), 'Que dit la quête ?'); assert.equal(await lu(t, '.ou'), 'Donne 1 sur 7');
  // Livret 2021 : deux Rois, une Dame et le Porte-étendard font 6 points.
  await t.quete([['Rois', 3], ['Dames', -3]]); await t.prisesNains({ n: [2, 1], carte: 3 }); assert.equal(await lu(t, '.pied .total'), '+6'); assert.match(await lu(t, '.pied .mots'), /2 × 3 − 1 × 3 \+ 3/); await t.suite();
  await t.prisesNains({ n: [1, 0] }); await t.suite(); await t.prisesNains({ n: [0, 2] }); assert.ok(!(await t.existe('.compteur em'))); await t.suite(); assert.deepEqual((await t.p.locator('.compteur em').allInnerTexts()).map((x) => x.replace(/\s+/g, ' ')), ['il en reste 0', 'il en reste 0']); await t.prisesNains({ n: [0, 0] }); await t.valider();
  const tot = [[6, 3, -6, 0]]; const ajoute = async (pts, quoi) => { tot.unshift(pts); const s = tot.reduce(somme); assert.deepEqual((await t.tableau())[0], pts, quoi); await verifier(t, Q, s, 1, quoi); await t.suite(); };
  await verifier(t, Q, tot[0], 1, 'donne 1'); await t.suite();
  // Livret 2011 : 5 Chevaliers et 1 Nain font 4, 8 et 6 font 2, 6 Nains font −6.
  await t.donne([['Chevaliers', 1], ['Nains', -1]], [{ n: [0, 6] }, { n: [5, 1] }, { n: [8, 6] }, { n: [0, 0] }]); await ajoute([-6, 4, 2, 0], 'Chevaliers et Nains');
  await t.donne([['3 et 4', 4]], [{ n: [2] }, { n: [1] }, { n: [3] }, { n: [0] }]); await ajoute([8, 4, 12, 0], 'De trois quarts');
  await t.donne([['4 derniers plis', -2]], [{ n: [1] }, { n: [1] }, { n: [2] }, { n: [0] }]); await ajoute([-2, -2, -4, 0], 'Sacrifiez l’arrière-garde');
  await t.donne([['Plis d’affilée', 2]], [{ n: [3] }, { n: [2] }, { n: [2] }, { n: [0] }]); await ajoute([6, 4, 4, 0], 'La loi des séries');
  await t.donne([['Objectif', 5]], [{ n: [0] }, { n: [1] }, { n: [0] }, { n: [0] }]); await ajoute([0, 5, 0, 0], 'Quatre plis, ni plus ni moins');
  await t.donne([], [{ points: 10 }, { points: 0 }, { points: -3 }, { points: 2 }]); assert.equal(await t.titre(), 'Camille monte sur le trône !'); assert.equal(await lu(t, '.podium b'), '22');
  assert.deepEqual(await t.scores(), [{ rang: 2, nom: 'Hugo', total: 18 }, { rang: 3, nom: 'Inès', total: 5 }, { rang: 4, nom: 'Léo', total: 2 }]);
});

// Ce qu'une quête peut faire compter, et combien il y en a dans une donne de n joueurs.
const PLIS = { 3: 13, 4: 10, 5: 8 }, OBJETS = { Chevaliers: () => 13, Nains: (n) => (n === 3 ? 12 : 13), Gobelins: () => 13, Rois: () => 3, Dames: () => 3, '3 et 4': () => 6, '6 et 7': () => 6, Plis: (n) => PLIS[n], '4 derniers plis': () => 4, 'Plis du voisin': (n) => PLIS[n] };
for (const [graine, n] of [[71, 3], [72, 4], [73, 5]]) test(`Le Roi des Nains au hasard : ${n} joueurs`, async (t) => {
  const h = hasard(graine), N = ['Ana', 'Bob', 'Chloé', 'David', 'Élise'].slice(0, n); let tot = N.map(() => 0); await t.aller('nains'); await t.joueurs([N.join(',')]); await t.partir();
  for (let d = 0; d < 12; d++) {
    const lignes = h.x() < 0.15 ? [] : h.tirer(Object.keys(OBJETS), h.entre(1, 2)).map((o) => [o, h.un([-4, -3, -2, -1, 1, 2, 3, 5])]), special = h.x() < 0.5 ? h.entre(0, n - 1) : -1, valeur = h.un([3, -3, 2, 5]);
    const partage = (q) => { const l = N.map(() => 0); for (let i = 0; i < q; i++) l[h.entre(0, n - 1)]++; return l; }, colonnes = lignes.map(([o]) => partage(OBJETS[o](n)));
    const l = N.map((_, i) => (lignes.length ? { n: colonnes.map((c) => c[i]), carte: i === special ? valeur : 0 } : { points: h.entre(-20, 20) }));
    await t.donne(lignes, l); const pts = l.map((x) => nainsAttendu(lignes, x)); tot = somme(tot, pts); assert.deepEqual((await t.tableau())[0], pts, JSON.stringify([lignes, l])); await verifier(t, N, tot, 1, `donne ${d + 1}`);
    const haut = Math.max(...tot), fin = d >= 6 && tot.filter((x) => x === haut).length === 1; assert.equal(await t.existe('.fini'), fin); if (fin) { assert.equal(lireNb(await lu(t, '.podium b')), haut); return; } await t.suite();
  }
  assert.fail('partie sans fin');
});

test('Le Roi des Nains : égalité après la dernière donne, on en rejoue une', async (t) => {
  await t.aller('nains'); await t.joueurs(T); await t.toucher('.reglages'); await t.toucher(t.bouton('Autre')); await t.toucher(t.p.locator('dialog .pave button', { hasText: /^1$/ })); await t.toucher(t.p.locator('dialog .cta', { hasText: 'Valider' })); await t.toucher('.ok'); assert.match(await lu(t, '.reglages'), /une donne/); await t.partir();
  await t.donne([['Rois', 3]], [{ n: [1] }, { n: [1] }, { n: [1] }]); assert.equal(await t.titre(), 'Égalité en tête, on rejoue !'); await t.suite(); assert.equal(await lu(t, '.ou'), 'Donne 2');
  await t.donne([['Rois', 3]], [{ n: [1] }, { n: [1] }, { n: [1] }]); assert.ok(await t.existe('.encours')); await t.suite(); await t.donne([['Dames', -3]], [{ n: [1] }, { n: [2] }, { n: [0] }]); assert.equal(await t.titre(), 'Inès monte sur le trône !'); assert.equal(await lu(t, '.podium b'), '6');
});

test('Le Roi des Nains : compte faux signalé, quête changée, points tapés, correction', async (t) => {
  await t.aller('nains'); await t.joueurs(T); await t.partir(); assert.ok(await t.p.locator('.cta.suite').isDisabled(), 'pas de donne sans quête');
  // Deux lignes au maximum. La seconde prend le signe opposé. Retoucher une puce l'enlève.
  await t.toucher(t.p.locator('.rayon button', { hasText: 'Chevaliers' })); await t.toucher(t.p.locator('.rayon button', { hasText: 'Gobelins' })); assert.deepEqual(await t.p.locator('.tuile .valeur').allInnerTexts(), ['+1', '−1']); assert.ok(await t.p.locator('.rayon button', { hasText: 'Rois' }).isDisabled());
  await t.toucher(t.p.locator('.rayon button', { hasText: 'Gobelins' })); assert.equal(await t.p.locator('.tuile .ligne-quete').count(), 1); await t.toucher(t.bouton('Un de moins')); assert.equal(await lu(t, '.tuile .valeur'), '−1', 'jamais zéro'); await t.toucher('.tuile .valeur'); assert.equal(await lu(t, '.tuile .valeur'), '+1'); await t.suite();
  for (const [i, n] of [5, 4, 3].entries()) { await t.prisesNains({ n: [n] }); if (i < 2) await t.suite(); } await t.suite(); assert.equal(await t.alerte(), 'Il en manque 1'); assert.match(await lu(t, 'dialog p'), /Chevaliers : vous en avez compté 12 à vous tous, il y en a 13/); await t.toucher(t.bouton('Vérifier'));
  // On s'est trompé de quête : ce qui a déjà été compté reste.
  await t.toucher(t.bouton('Changer la quête')); await t.toucher('.tuile .valeur'); await t.suite(); assert.equal(await lu(t, '.pied .total'), '−3'); await t.prisesNains({ n: [4] }); await t.valider(); await verifier(t, T, [-5, -4, -4], 1, 'donne 1'); assert.equal(await t.titre(), 'Hugo et Inès à égalité'); await t.suite();
  // Une quête trop spéciale : on tape les points, puis on se ravise.
  await t.quete([]); await t.prisesNains({ points: -12 }); assert.equal(await lu(t, '.pied .total'), '−12'); await t.toucher(t.bouton('Choisir la quête')); await t.quete([['Plis', 2]]); await t.taper(9); assert.match(await lu(t, '.pied .mots'), /Score tapé/); await t.toucher(t.bouton('Revenir au calcul')); await t.prisesNains({ n: [6] }); assert.equal(await lu(t, '.pied .total'), '+12'); await t.suite(); await t.prisesNains({ n: [7] }); await t.suite(); await t.prisesNains({ n: [0] }); await t.valider();
  await verifier(t, T, [7, 10, -4], 1, 'donne 2');
  await t.toucher(t.bouton('Corriger la donne 2')); await t.toucher(t.bouton('Changer la quête')); assert.equal(await t.texteSuite(), 'Revoir les comptes'); await t.toucher('.tuile .valeur'); await t.suite(); await t.suite(); await verifier(t, T, [-17, -18, -4], 1, 'quête corrigée');
});

/* ================= Trio ================= */

test('Trio : juste le gagnant, autant de manches qu’on veut', async (t) => {
  await t.aller(); await t.ouvrir('trio'); await t.joueurs(T); await t.partir(); assert.equal(await t.titre(), 'Qui gagne la manche ?'); assert.ok(await t.p.locator('.cta.suite').isDisabled());
  const gagne = async (nom) => { await t.toucher(t.p.locator('.fanions button', { hasText: nom })); assert.equal(await lu(t, '.annonce'), `${nom} gagne la manche !`); assert.deepEqual(await t.p.locator('.fanions [aria-pressed=true]').allInnerTexts(), [nom]); await t.valider(); };
  await t.toucher(t.p.locator('.fanions button', { hasText: 'Inès' })); await gagne('Camille'); await verifier(t, T, [1, 0, 0], 1, 'manche 1'); await t.suite(); await gagne('Hugo'); await t.suite(); await gagne('Camille'); await verifier(t, T, [2, 1, 0], 1, 'manche 3');
  assert.deepEqual(await t.p.locator('.manches tbody tr').evaluateAll((l) => l.map((tr) => [...tr.querySelectorAll('td')].findIndex((td) => td.querySelector('.gagnee')))), [0, 1, 0]);
  await t.toucher(t.bouton('On s’arrête là')); await t.toucher(t.bouton('Terminer')); assert.equal(await t.titre(), 'Camille met le feu !'); assert.equal(await lu(t, '.fini > .annonce'), '2 manches gagnées');
  await t.toucher(t.bouton('Reprendre cette partie')); await gagne('Hugo'); assert.equal(await t.titre(), 'Camille et Hugo à égalité');
  await t.toucher(t.bouton('Corriger la manche 4')); await t.toucher(t.p.locator('.fanions button', { hasText: 'Inès' })); await t.suite(); await verifier(t, T, [2, 1, 1], 1, 'correction');
});

test('Trio : premier à 3 manches', async (t) => {
  await t.aller('trio'); await t.joueurs(T); await t.regler('À 3 manches'); assert.match(await lu(t, '.reglages'), /premier à 3 manches/); await t.partir();
  for (const [i, nom] of ['Léa', 'Hugo', 'Inès', 'Hugo', 'Hugo'].entries()) { if (!i) continue; await t.toucher(t.p.locator('.fanions button', { hasText: nom })); await t.valider(); if (i < 4) { assert.ok(await t.existe('.encours')); await t.suite(); } }
  assert.equal(await t.titre(), 'Hugo met le feu !'); assert.deepEqual(await t.scores(), [{ rang: 2, nom: 'Inès', total: 1 }, { rang: 3, nom: 'Camille', total: 0 }]);
});

test('Trio suivi trio par trio : trois trios, ou le 7', async (t) => {
  await t.aller('trio'); await t.joueurs(Q); await t.partir(); await t.facon('Suivre les trios'); const aide = async (i) => (await t.p.locator('.equipes li').nth(i).locator('span').innerText()).replace(/\s+/g, ' ');
  await t.trio(0, 4); assert.equal(await aide(0), 'Encore 2 trios, ou le 7'); await t.trio(0, 9); assert.equal(await aide(0), 'Encore 1 trio, ou le 7'); await t.trio(1, 12); assert.ok(await t.p.locator('.douze button', { hasText: /^12$/ }).isDisabled(), 'le 12 est déjà pris'); assert.ok(await t.p.locator('.cta.suite').isDisabled());
  await t.trio(0, 1); assert.equal(await aide(0), 'C’est gagné !'); assert.equal(await lu(t, '.annonce'), 'Camille gagne la manche !'); assert.ok(await t.p.locator('.douze button', { hasText: /^2$/ }).isDisabled(), 'la manche est finie');
  await t.toucher(t.bouton('Enlever le trio de 9')); assert.ok(await t.p.locator('.cta.suite').isDisabled()); await t.trio(3, 7); assert.equal(await lu(t, '.annonce'), 'Léo gagne la manche !'); await t.valider(); await verifier(t, Q, [0, 0, 0, 1], 1, 'le 7 suffit'); await t.suite();
  // La façon de noter est retenue. « Juste le gagnant » efface les trios notés.
  assert.ok(await t.existe('.equipes')); await t.trio(1, 2); await t.facon('Juste le gagnant'); assert.ok(await t.p.locator('.cta.suite').isDisabled()); await t.toucher(t.p.locator('.fanions button', { hasText: 'Inès' })); await t.valider(); await verifier(t, Q, [0, 0, 1, 1], 1, 'manche 2');
});

for (const [graine, n, picante] of [[81, 6, true], [82, 4, true], [83, 5, false]]) test(`Trio au hasard, ${picante ? 'Picante' : 'Simple'} : ${n} joueurs`, async (t) => {
  const h = hasard(graine), N = ['Ana', 'Bob', 'Chloé', 'David', 'Élise', 'Farid'].slice(0, n), tot = N.map(() => 0); await t.aller('trio'); await t.joueurs([N.join(',')]); if (picante) await t.toucher(t.p.locator('.choix button', { hasText: 'Picante' })); await t.partir(); await t.facon('Suivre les trios');
  for (let m = 0; m < 6; m++) {
    const t3 = N.map(() => []);
    for (const num of h.tirer([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 12)) {
      const i = h.entre(0, n - 1); await t.trio(i, num); t3[i].push(num); const g = t3.findIndex((x) => trioGagne(x, picante)); assert.equal(await t.p.locator('.cta.suite').isDisabled(), g < 0, JSON.stringify(t3));
      if (g >= 0) { assert.equal(await lu(t, '.annonce'), `${N[g]} gagne la manche !`); tot[g]++; break; }
      if (picante) { const pris = t3.flat(), vise = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((x) => !pris.includes(x) && trioGagne([...t3[i], x], true)); assert.deepEqual((await t.p.locator('.equipes li').nth(i).locator('span').innerText()).match(/\d+/g).map(Number), vise, `${N[i]} ${t3[i]}`); }
    }
    await t.valider(); await verifier(t, N, tot, 1, `manche ${m + 1}`); await t.suite();
  }
});

test('Trio par équipes : on joue avec la personne d’en face', async (t) => {
  await t.aller('trio'); await t.joueurs(Q); await t.regler('Par équipes', 'À 3 manches'); await t.toucher('.qui'); assert.match(await lu(t, 'dialog'), /Chacun joue avec la personne assise en face : Camille et Inès, Hugo et Léo\./); await t.toucher('.ok'); await t.partir();
  assert.deepEqual(await t.p.locator('.fanions button').allInnerTexts(), ['Camille et Inès', 'Hugo et Léo']); await t.toucher(t.p.locator('.fanions button').nth(1)); assert.equal(await lu(t, '.annonce'), 'Hugo et Léo gagnent la manche !'); await t.valider(); await verifier(t, Q, [0, 1, 0, 1], 1, 'les deux marquent'); await t.suite();
  await t.facon('Suivre les trios'); for (const n of [1, 2, 3]) await t.trio(0, n); await t.valider(); await verifier(t, Q, [1, 1, 1, 1], 1, 'égalité'); await t.suite();
  for (const [x, n] of [[1, 7], [1, 7]]) { await t.trio(x, n); await t.valider(); if (await t.existe('.encours')) await t.suite(); } assert.equal(await t.titre(), 'Hugo et Léo mettent le feu !'); assert.deepEqual((await t.scores()).map((x) => [x.rang, x.total]), [[3, 1], [3, 1]]);
  // À six : 1 et 4, 2 et 5, 3 et 6. À cinq, chacun pour soi.
  await t.aller('trio'); await t.toucher('.qui'); await t.p.fill('.ajout input', 'Zoé'); await t.toucher('.ajout button'); assert.match(await lu(t, 'dialog'), /Les équipes se jouent à 4 ou à 6/); await t.p.fill('.ajout input', 'Tom'); await t.toucher('.ok'); await t.partir(); assert.deepEqual(await t.p.locator('.equipes b').allInnerTexts(), ['Camille et Léo', 'Hugo et Zoé', 'Inès et Tom']);
});

/* ================= Mölkky ================= */

test('Mölkky : partie calculée à la main', async (t) => {
  await t.aller(); await t.ouvrir('molkky'); await t.joueurs(T); await t.partir(); assert.equal(await t.titre(), 'Camille, à toi !'); assert.equal(await lu(t, '.viseur b'), '0 sur 50'); const dit = () => lu(t, '.rappel span');
  await t.lancer(12); assert.equal(await dit(), 'Camille marque 12, et passe à 12'); await t.lancer(0); assert.equal(await dit(), 'Hugo rate'); await t.lancer(7); assert.equal(await lu(t, '.ou'), 'Tour 2', 'les tours s’enchaînent sans quitter l’écran');
  await t.lancer(12); assert.match(await lu(t, '.viseur p'), /Une quille/); await t.lancer(0); assert.equal(await dit(), 'Hugo rate encore : dernière chance'); await t.lancer(12); await t.lancer(12); assert.equal(await lu(t, '.viseur p'), 'Encore un raté, et c’est l’élimination.');
  await t.lancer(0); assert.equal(await dit(), 'Hugo rate, et sort du jeu'); await t.lancer(12); await t.lancer(12); assert.equal(await t.titre(), 'Inès, à toi !', 'Hugo ne lance plus'); await t.lancer(12);
  assert.equal(await lu(t, '.viseur p'), 'Il te faut 2, pile.'); assert.deepEqual(await t.tombees(), []); assert.equal(await t.p.evaluate(() => new Set([...document.querySelectorAll('.quilles svg')].map((x) => x.innerHTML.match(/r="28"[^>]*fill="([^"]+)"|fill="([^"]+)"[^>]*r="28"/)[0])).size), 1, 'celle qui ferait gagner ne se distingue pas');
  await t.quilles([12, 2, 7]); assert.equal(await lu(t, '.cta.valider'), 'Retombe à 25'); await t.toucher('.cta.valider'); assert.equal(await dit(), 'Camille dépasse 50 : retour à 25');
  await t.toucher(t.bouton('Scores')); assert.deepEqual(await t.scores(), [{ rang: 1, nom: 'Inès', total: 43 }, { rang: 2, nom: 'Camille', total: 25 }, { rang: 3, nom: 'Hugo', total: 'éliminé' }]); assert.equal(await t.texteSuite(), 'Au tour d’Inès'); await t.suite(); await t.p.waitForSelector('.manche');
  await t.quilles([1, 2, 3, 4, 5, 6, 12]); assert.equal(await lu(t, '.cta.valider'), '50 pile !'); await t.toucher('.cta.valider'); await t.p.waitForSelector('.fini'); assert.equal(await t.titre(), 'Inès 50 pile !'); assert.deepEqual(await t.scores(), [{ rang: 2, nom: 'Camille', total: 25 }, { rang: 3, nom: 'Hugo', total: 'éliminé' }]);
});

test('Mölkky : on touche toutes les quilles tombées, puis on valide', async (t) => {
  await t.aller('molkky'); await t.joueurs(Q); await t.partir(); const bouton = () => lu(t, '.cta.valider'), dit = () => lu(t, '.rappel span'), tour = () => lu(t, '.viseur p');
  assert.deepEqual(await t.tombees(), [], 'rien n’est choisi d’avance'); assert.ok(await t.p.locator('.cta.valider').isDisabled()); assert.equal(await bouton(), 'Valider'); assert.equal(await dit(), 'Touche les quilles tombées.');
  await t.quilles(9); assert.equal(await bouton(), '+9 points'); await t.quilles(12); assert.equal(await bouton(), '+2 points'); await t.quilles([1, 5]); assert.equal(await bouton(), '+4 points');
  await t.quilles([9, 12, 5]); assert.equal(await bouton(), '+1 point', 'une quille touchée par erreur se relève'); await t.quilles(1); assert.ok(await t.p.locator('.cta.valider').isDisabled());
  // Un coup d'œil aux règles ou une page rechargée ne relève pas les quilles, et changer de lanceur non plus.
  await t.quilles([3, 10, 4]); await t.toucher(t.bouton('Règles')); await t.p.waitForSelector('.livret'); await t.toucher(t.bouton('Retour')); await t.p.waitForSelector('.manche'); assert.deepEqual(await t.tombees(), [3, 4, 10]); await t.p.reload(); assert.deepEqual(await t.tombees(), [3, 4, 10]);
  await t.toucher(bande(t, 'Inès')); assert.equal(await t.titre(), 'Inès, à toi !'); assert.deepEqual(await t.tombees(), [3, 4, 10]); await t.toucher('.cta.valider'); assert.equal(await dit(), 'Inès marque 3, et passe à 3'); assert.equal(await t.titre(), 'Léo, à toi !'); assert.deepEqual(await t.tombees(), []); assert.ok(await t.p.locator('.cta.valider').isDisabled(), 'un second toucher ne note rien à Léo');
  // « Raté » l'emporte sur une quille touchée par erreur. Annuler rend la main, sans rien de choisi.
  await t.quilles(6); await t.toucher('.cta.rate'); assert.equal(await dit(), 'Léo rate'); assert.deepEqual(await t.tombees(), []); await t.quilles(8); await t.toucher(t.bouton('Annuler')); assert.equal(await t.titre(), 'Léo, à toi !'); assert.deepEqual(await t.tombees(), []);
  await t.lancer([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]); assert.equal(await dit(), 'Léo marque 12, et passe à 12'); await t.lancer(11); await t.lancer([7, 8]); assert.equal(await lu(t, '.ou'), 'Tour 2'); await t.toucher(t.bouton('Scores')); assert.deepEqual(await t.totaux(), { Léo: 12, Camille: 11, Inès: 3, Hugo: 2 });
  // En corrigeant, on retrouve les quilles de chaque lancer.
  await t.toucher(t.bouton('Corriger le tour 1')); assert.deepEqual(await t.tombees(), [11]); assert.equal(await tour(), '11 points à ce tour.'); await t.toucher(bande(t, 'Hugo')); assert.deepEqual(await t.tombees(), [7, 8]); await t.quilles(9); assert.equal(await tour(), '3 points à ce tour.');
  await t.quilles([7, 8, 9]); assert.equal(await tour(), 'Lancer raté.'); await t.toucher(t.bouton('Pas lancé')); assert.equal(await tour(), 'Aucun lancer noté.'); await t.quilles([5, 6]); assert.equal(await tour(), '2 points à ce tour.'); await t.toucher(t.bouton('Raté')); assert.equal(await tour(), 'Lancer raté.'); assert.deepEqual(await t.tombees(), []); await t.quilles(6); assert.equal(await tour(), '6 points à ce tour.');
  await t.suite(); assert.deepEqual(await t.totaux(), { Léo: 12, Camille: 11, Hugo: 6, Inès: 3 });
});

for (const [graine, n, zero] of [[91, 2, false], [92, 5, false], [93, 4, true], [94, 12, false]]) test(`Mölkky au hasard : ${n} joueurs${zero ? ', retour à zéro' : ''}`, async (t) => {
  const h = hasard(graine), N = ['Ana', 'Bob', 'Chloé', 'David', 'Élise', 'Farid', 'Gaëlle', 'Hélène', 'Ivo', 'Jade', 'Karim', 'Lou'].slice(0, n); await t.aller('molkky'); await t.joueurs([N.join(',')]); if (zero) await t.regler('Retour à zéro'); await t.partir();
  const lancers = (x) => (50 - x.score <= 12 && h.x() < 0.35 ? 50 - x.score : h.x() < (zero ? 0.5 : 0.28) ? 0 : h.entre(1, 12)); let d;
  for (d of molkkyAttendu(N, lancers, { zero })) {
    const ou = `tour ${d.tour}, ${N[d.i]}`; assert.equal(await t.titre(), `${N[d.i]}, à toi !`, ou); assert.equal(await lu(t, '.viseur b'), `${d.avant[d.i].score} sur 50`, ou); assert.equal(await lu(t, '.ou'), `Tour ${d.tour}`);
    assert.deepEqual(await t.p.locator('.bande button').evaluateAll((l) => l.map((b) => [+b.querySelector('b').textContent, b.classList.contains('sorti')])), d.avant.map((x) => [x.score, x.sorti]), ou);
    if (!d.n) { await t.lancer(0); continue; }
    await t.quilles(d.n > 1 && h.x() < 0.35 ? h.tirer([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], d.n) : d.n); const vers = d.avant[d.i].score + d.n; assert.equal(await lu(t, '.cta.valider'), vers > 50 ? 'Retombe à 25' : vers === 50 ? '50 pile !' : `+${d.n} point${d.n > 1 ? 's' : ''}`, ou); await t.toucher('.cta.valider');
  }
  await t.p.waitForSelector('.fini'); const g = d.apres[d.gagnant]; assert.equal(await t.titre(), `${N[d.gagnant]} ${g.score === 50 ? '50 pile' : 'reste debout'} !`); const fin = d.apres.map((x) => (x.sorti ? 'éliminé' : x.score));
  for (const x of await t.scores()) assert.equal(x.total, fin[N.indexOf(x.nom)], x.nom); assert.equal((await t.scores()).length, n - 1);
});

test('Mölkky : annuler un lancer, même celui qui finit le tour ou la partie', async (t) => {
  await t.aller('molkky'); await t.joueurs(['Ana', 'Bob']); await t.partir(); for (const n of [12, 5, 12]) await t.lancer(n); assert.equal(await lu(t, '.ou'), 'Tour 2'); await t.toucher(t.bouton('Annuler')); assert.equal(await t.titre(), 'Ana, à toi !'); await t.toucher(t.bouton('Annuler')); assert.equal(await lu(t, '.ou'), 'Tour 1'); assert.equal(await t.titre(), 'Bob, à toi !'); assert.equal(await lu(t, '.viseur b'), '0 sur 50');
  for (const n of [6, 12, 6, 12, 6, 12, 6, 2]) await t.lancer(n); assert.equal(await t.titre(), 'Ana 50 pile !'); await t.toucher(t.bouton('Annuler le dernier lancer')); assert.equal(await t.titre(), 'Ana, à toi !'); assert.equal(await lu(t, '.viseur b'), '48 sur 50'); await t.lancer(0); assert.equal(await t.titre(), 'Bob, à toi !'); assert.equal(await lu(t, '.viseur b'), '24 sur 50');
  // Revanche : on repart de zéro avec les mêmes personnes.
  for (const n of [10, 2]) await t.lancer(n); assert.ok(await t.existe('.fini')); await t.toucher(t.bouton('Revanche')); assert.equal(await lu(t, '.viseur b'), '0 sur 50'); assert.ok(!(await t.existe('.rappel .lien')), 'rien à annuler');
});

test('Mölkky : laisser passer quelqu’un, corriger un tour, recharger la page', async (t) => {
  await t.aller('molkky'); await t.joueurs(Q); await t.partir(); await t.toucher(bande(t, 'Inès')); assert.equal(await t.titre(), 'Inès, à toi !'); await t.lancer(4); assert.equal(await t.titre(), 'Léo, à toi !'); assert.ok(await bande(t, 'Inès').isDisabled(), 'Inès a déjà lancé'); await t.lancer(5); assert.equal(await t.titre(), 'Camille, à toi !'); await t.p.reload(); assert.equal(await t.titre(), 'Camille, à toi !'); await t.lancer(0);
  await t.lancer(11); assert.equal(await lu(t, '.ou'), 'Tour 2'); for (const n of [0, 12, 3, 3, 0]) await t.lancer(n); await t.toucher(t.bouton('Scores')); assert.deepEqual(await t.totaux(), { Hugo: 23, Léo: 8, Inès: 7, Camille: 'éliminé' });
  // Camille avait touché une quille au premier tour : elle revient dans la partie.
  await t.toucher(t.bouton('Corriger le tour 1')); assert.equal(await lu(t, '.viseur p'), 'Lancer raté.'); await t.quilles(9); assert.equal(await lu(t, '.viseur p'), '9 points à ce tour.'); await t.toucher(bande(t, 'Léo')); await t.toucher(t.bouton('Pas lancé')); assert.equal(await lu(t, '.viseur p'), 'Aucun lancer noté.'); await t.suite();
  assert.deepEqual(await t.totaux(), { Hugo: 23, Camille: 9, Inès: 7, Léo: 3 }); assert.equal(await t.texteSuite(), 'Au tour de Hugo'); await t.suite(); await t.lancer(12); await t.toucher(t.bouton('Scores')); assert.equal((await t.totaux()).Hugo, 35);
});

test('Mölkky, avec la vraie horloge : un doigt qui rebondit ne compte qu’une fois', async (t) => {
  await t.aller('molkky'); await t.joueurs(Q); await t.partir(); await t.p.waitForTimeout(310); await t.p.evaluate(() => { for (let i = 0; i < 3; i++) document.querySelector('.quilles button').click(); }); assert.deepEqual(await t.tombees(), [7], 'la quille ne se relève pas aussitôt');
  await t.p.evaluate(() => { document.querySelector('.cta.valider').click(); document.querySelector('.cta.valider').click(); document.querySelector('.cta.rate').click(); }); assert.equal(await t.titre(), 'Hugo, à toi !'); await t.p.waitForTimeout(330); await t.p.evaluate(() => { for (let i = 0; i < 3; i++) document.querySelector('.cta.rate').click(); }); assert.equal(await t.titre(), 'Inès, à toi !');
  const s = await t.sauvegarde(); assert.deepEqual(Object.values(s.parties.molkky.brouillon.saisies).map((x) => x.n), [7, 0, null, null]);
}, { horloge: true });

test('Un doigt qui rebondit à la fin de la partie ne lance pas la revanche', async (t) => {
  const deuxFois = async (sel, ms) => { const r = await t.p.locator(sel).boundingBox(), x = r.x + r.width * 0.75, y = r.y + r.height / 2; await t.p.waitForTimeout(310); await t.p.touchscreen.tap(x, y); await t.p.waitForTimeout(ms); await t.p.touchscreen.tap(x, y); await t.p.waitForTimeout(80); };
  for (const ms of [20, 90, 180]) {
    await t.aller('molkky'); if (!(await t.prenoms()).some((n) => n === 'Ana')) await t.joueurs(['Ana', 'Bob']); await t.partir(); for (const n of [5, 0, 5, 0, 6]) await t.lancer(n);
    await deuxFois('.cta.rate', ms); assert.equal(await t.titre(), 'Ana reste debout !', `${ms} ms`);
  }
  await t.aller('molkky'); await t.partir(); for (const n of [12, 1, 12, 1, 12, 1, 12, 1]) await t.lancer(n); await t.quilles(2); await deuxFois('.cta.valider', 90); assert.equal(await t.titre(), 'Ana 50 pile !');
  // Même protection pour les premiers jeux, et pour le nom touché deux fois chez Skyjo.
  await t.aller('uno'); await t.partir(); await t.toucher(t.p.locator('.vainqueur button').first()); await t.taper(600); await deuxFois('.cta.suite', 90); assert.equal(await t.titre(), 'Ana passe 500 !');
  await t.aller('skyjo'); await t.partir(); await deuxFois('.vainqueur button:first-child', 90); assert.equal(await t.p.locator('.grille-12 .posee').count(), 0, 'aucune carte touchée'); await t.toucher('.tuiles button[aria-label="5"]'); assert.equal(await lu(t, '.pied .total'), '5');
}, { horloge: true });

/* ================= Ce que tous partagent ================= */

test('Nombre de joueurs : chaque jeu a ses limites', async (t) => {
  await t.aller('nains'); await t.toucher('.quai > .cta'); assert.equal(await t.alerte(), 'Qui joue ?'); await t.p.fill('.ajout input', 'Ana, Bob'); await t.toucher('.ajout button'); assert.match(await lu(t, '.mot'), /au moins 3 joueurs/); await t.toucher('.ok'); await t.toucher('.quai > .cta'); assert.equal(await t.alerte(), 'Qui joue ?', 'pas à deux'); await t.toucher('.ok');
  await t.aller('skyjo'); await t.joueurs(['C,D,E,F,G,H']); assert.ok(!(await t.existe('.trop'))); for (const [jeu, max] of [['nains', 5], ['trio', 6]]) { await t.aller(jeu); assert.equal(await lu(t, '.trop'), `${max} joueurs au maximum.`); }
  await t.aller('molkky'); assert.ok(!(await t.existe('.trop'))); await t.joueurs(['I,J,K,L,M']); await t.toucher('.qui'); assert.match(await lu(t, '.mot'), /12 joueurs/);
});

test('Règles et scores en pleine saisie, puis retour au même point, dans les quatre jeux', async (t) => {
  await t.aller(); await t.ouvrir('skyjo'); await t.joueurs(Q); await t.partir(); await t.toucher(t.p.locator('.vainqueur button').nth(2)); await t.prisesSkyjo({ c: ['5', '12'] });
  const detour = async (titre, sel, texte) => { for (const b of ['Règles', 'Scores']) { await t.toucher(t.bouton(b)); await t.p.waitForSelector(b === 'Règles' ? '.livret' : '.classement'); if (b === 'Règles') { await t.toucher(t.p.locator('.sommaire button').last()); await t.toucher(t.bouton('Retour')); } else await t.suite(); await t.p.waitForSelector('.manche'); assert.match((await t.p.locator('main h1').textContent()).replace(/\s+/g, ' '), titre); assert.equal(await lu(t, sel), texte); } await t.p.reload(); assert.equal(await lu(t, sel), texte); };
  await detour(/^Inès/, '.pied .total', '17'); await t.aller('nains'); await t.partir(); await t.quete([['Rois', 3], ['Dames', -3]]); await t.prisesNains({ n: [2, 0] }); await detour(/^Camille/, '.pied .total', '+6');
  await t.aller('trio'); await t.partir(); await t.facon('Suivre les trios'); await t.trio(1, 4); await detour(/^À qui/, '.equipes li:nth-child(2) .trio-gagne', '4'); await t.aller('molkky'); await t.partir(); await t.lancer(11); await detour(/^Hugo/, '.rappel span', 'Camille marque 11, et passe à 11');
  // Les quatre parties attendent à l'accueil.
  await t.aller(''); for (const [jeu, m] of [['skyjo', 'Manche 1'], ['nains', 'Donne 1'], ['trio', 'Manche 1'], ['molkky', 'Tour 1']]) assert.match(await lu(t, `a.porte.${jeu}`), new RegExp(`${m} en cours`));
});

test('Un joueur part, un autre arrive, dans les jeux à tour de rôle', async (t) => {
  await t.aller('molkky'); await t.joueurs(Q); await t.partir(); for (const n of [5, 6, 7, 8, 1]) await t.lancer(n); await t.toucher(t.bouton('Retour')); await t.toucher('.qui'); await t.toucher(t.bouton('Retirer Hugo')); await t.p.fill('.ajout input', 'Zoé'); await t.toucher('.ok'); await t.toucher(t.bouton('Reprendre')); assert.equal(await t.titre(), 'Inès, à toi !');
  for (const n of [1, 1, 12]) await t.lancer(n); assert.equal(await lu(t, '.ou'), 'Tour 3'); await t.toucher(t.bouton('Scores')); assert.deepEqual(await t.totaux(), { Zoé: 12, Léo: 9, Inès: 8, Camille: 6 }); await t.toucher(t.bouton('Retour')); await t.p.waitForSelector('.manche'); await t.toucher(t.bouton('Retour')); await t.toucher('.qui'); await t.p.fill('.ajout input', 'hugo'); await t.toucher('.ok'); await t.toucher(t.bouton('Scores')); assert.equal((await t.totaux()).hugo, 6, 'il retrouve ses points');
  await t.aller('skyjo'); await t.partir(); await t.mancheSkyjo(['Camille', 'Inès', 'Léo', 'Zoé', 'hugo'], 0, [{ somme: 4 }, { somme: 9 }, { somme: 8 }, { somme: 7 }, { somme: 6 }]); await t.toucher(t.bouton('Retour')); await t.toucher('.qui'); await t.toucher(t.bouton('Retirer Camille')); await t.toucher('.ok'); await t.toucher(t.bouton('Scores')); assert.deepEqual(await t.totaux(), { hugo: 6, Zoé: 7, Léo: 8, Inès: 9 }, 'sans Camille, les autres gardent leurs points');
});

test('Une partie commencée avant la mise à jour continue', async (t) => {
  await t.aller(); const s = (pari, plis) => ({ pari, plis, bonus: {}, rascal: 0, force: null }), l = [{ id: 'j0', nom: 'Camille' }, { id: 'j1', nom: 'Hugo' }];
  await t.p.evaluate((x) => localStorage.setItem('gabin.points.1', JSON.stringify(x)), { v: 1, table: l, noms: ['Camille', 'Hugo'], reglages: { skull: { version: 'extension' } }, parties: { skull: { jeu: 'skull', debut: 1, joueurs: l, partis: [], reglages: { version: 'extension', format: 'classique', comptage: 'classique', bonusRates: false }, manches: [{ cartes: 1, saisies: { j0: s(1, 1), j1: s(0, 0) } }], sup: 0, arretee: false, brouillon: { actif: 'j1', phase: 'paris', cartes: 2, saisies: { j0: s(2, null), j1: s(null, null) } } } } });
  await t.p.reload(); assert.match(await lu(t, 'a.porte.skull'), /Manche 2 en cours/); await t.ouvrir('skull'); await t.toucher(t.bouton('Reprendre')); assert.equal(await t.titre(), 'Hugo, ton pari ?'); await t.toucher(t.bouton('Scores')); assert.deepEqual(await t.totaux(), { Camille: 20, Hugo: 10 });
  await t.aller('molkky'); assert.deepEqual(await t.prenoms(), ['Camille', 'Hugo']); await t.partir(); await t.lancer(3); assert.equal(await t.titre(), 'Hugo, à toi !');
  await t.p.evaluate(() => { const S = JSON.parse(localStorage.getItem('gabin.points.1')), p = S.parties.molkky; p.manches = [{ file: ['j0', 'j1'], saisies: { j0: { n: 3 }, j1: { n: 9 } } }]; p.brouillon = { actif: 'j1', file: ['j0'], saisies: { j0: { n: 12 }, j1: { n: null } } }; localStorage.setItem('gabin.points.1', JSON.stringify(S)); });
  await t.p.reload(); assert.equal(await t.titre(), 'Hugo, à toi !'); assert.deepEqual(await t.tombees(), []); await t.lancer([4, 5]); assert.equal(await lu(t, '.rappel span'), 'Hugo marque 2, et passe à 11'); for (let i = 0; i < 2; i++) await t.toucher(t.bouton('Annuler')); assert.equal(await t.titre(), 'Camille, à toi !'); await t.lancer(0);
  await t.toucher(t.bouton('Scores')); await t.toucher(t.bouton('Corriger le tour 1')); assert.equal(await lu(t, '.viseur p'), '3 points à ce tour.'); assert.deepEqual(await t.tombees(), [], 'on ne sait pas quelles quilles'); await t.quilles(8); assert.equal(await lu(t, '.viseur p'), '8 points à ce tour.'); await t.suite(); assert.deepEqual(await t.totaux(), { Hugo: 9, Camille: 8 });
});

// Retour de Paul : Harry venait d'être mis en ligne, mais son onglet, ouvert avant, gardait l'ancienne version.
test('Une nouvelle version mise en ligne pendant la partie s’applique toute seule', async (t) => {
  let v = 1; // le serveur sert la version v ; « https » est contourné, car le serveur de test n'en a pas
  const s = await servir((f, c) => (f.endsWith('points/app.js') ? `document.documentElement.dataset.v = ${v};${String(c).replace("location.protocol === 'https:'", 'true')}` : f.endsWith('points/sw.js') ? String(c).replace("VERSION = '", `VERSION = '${v}-`) : c));
  const vue = () => t.p.evaluate(() => +document.documentElement.dataset.v), arrivee = (n) => t.p.waitForFunction((x) => +document.documentElement.dataset.v === x && document.querySelector('main'), n, { timeout: 12000 });
  // On publie la version n, et la personne revient sur l'onglet. `prete` : elle est téléchargée, l'ancienne est effacée du téléphone.
  const publier = async (n) => { v = n; await t.p.evaluate(() => { window.avancer(6000); document.dispatchEvent(new Event('visibilitychange')); }); };
  const prete = (n) => t.p.waitForFunction(async (x) => { const l = await caches.keys(); return l.length === 1 && l[0].startsWith(`points-${x}-`); }, n, { timeout: 12000 });
  const patienter = async () => { await t.p.evaluate(() => window.avancer(9000)); await t.p.waitForTimeout(1500); };
  try {
    t.base = s.base; await t.aller('skull'); await prete(1); await t.p.waitForFunction(() => navigator.serviceWorker.controller); await patienter(); assert.equal(await vue(), 1, 'la première installation ne relance rien');
    await t.joueurs(T); await t.partir(); await t.paris([1, 0, 0]); await t.suite(); await t.plis({ plis: 1 });
    await publier(2); await arrivee(2); assert.equal(await t.titre(), 'Camille, pari tenu ?'); assert.equal(await t.p.locator('.pied .total').innerText(), '20'); await t.suite(); await t.plis({ plis: 0 }); await t.suite(); await t.plis({ plis: 0 }); await t.valider(); assert.deepEqual(await t.totaux(), { Camille: 20, Hugo: 10, Inès: 10 });
    // Un nombre à moitié tapé : on ne relance pas entre le 1 et le 2, mais au changement d'écran.
    await t.aller('six'); await t.partir(); await t.tetes(1); await publier(3); await prete(3); await patienter(); assert.equal(await vue(), 2, 'pas pendant qu’on tape'); await t.tetes(2); assert.equal(await t.p.locator('.pied .total').innerText(), '+12');
    await t.suite(); await t.tetes(0); await t.suite(); await t.tetes(5); await t.suite(); await arrivee(3); await t.p.waitForSelector('.classement'); assert.deepEqual(await t.totaux(), { Hugo: 0, Inès: 5, Camille: 12 });
    // Un panneau ouvert : on attend qu'il se ferme.
    await t.aller('flip'); await t.toucher('.qui'); await publier(4); await prete(4); await patienter(); assert.equal(await vue(), 3, 'pas sous un panneau ouvert'); await t.toucher('.ok'); await t.p.evaluate(() => window.avancer(4000)); await arrivee(4); assert.deepEqual(await t.prenoms(), T);
  } finally { s.fermer(); }
}, { sw: true });

// Une manche courante de chaque jeu, à quatre, de la première touche au classement. Un nombre qui monte : la saisie est devenue plus
// lente, à justifier ou à refaire. Un nombre qui baisse : tant mieux, on le note ici.
const TOUCHERS = { skull: 14, uno: 11, six: 9, flip: 17, veng: 17, skyjo: 13, nains: 15, trio: 2, molkky: 8 };
test('Vitesse : une manche courante ne demande pas plus de touchers qu’avant', async (t) => {
  const compte = {}, manche = {
    skull: () => t.mancheSkull([{ pari: 1, plis: 1, bonus: { c14: 1 } }, { pari: 0, plis: 0 }, { pari: 0, plis: 0 }, { pari: 0, plis: 0 }]),
    uno: () => t.mancheUno('Camille', ['7', '3', '3', '9', '+2', 'Inversion', 'Joker', '0', '5']),
    six: () => t.mancheSix([0, 5, 12, 3]),
    flip: () => t.mancheFlip([{ n: ['3', '5', '9', '12'] }, { n: ['1', '8', '11'], m: ['+4'] }, { saute: true }, { n: ['2', '6', '7', '10'] }]),
    veng: () => t.mancheFlip([{ n: ['3', '5', '9', '12'] }, { n: ['1', '8', '11'], m: ['−4'] }, { saute: true }, { n: ['2', '6', '7', '10'] }]),
    skyjo: () => t.mancheSkyjo(Q, 0, [{ somme: 12 }, { somme: 24 }, { somme: 31 }, { somme: 9 }]),
    nains: () => t.donne([['Chevaliers', 1], ['Nains', -1]], [{ n: [0, 6] }, { n: [5, 1] }, { n: [8, 6] }, { n: [0, 0] }]),
    trio: async () => { await t.toucher(t.p.locator('.vainqueur button', { hasText: 'Camille' })); await t.valider(); },
    molkky: async () => { for (const q of [12, [3, 5], 0, 7]) await t.lancer(q); },
  };
  await t.aller('skull'); await t.joueurs(Q);
  for (const jeu of Object.keys(TOUCHERS)) { await t.aller(jeu); await t.partir(); const avant = t.touches; await manche[jeu](); compte[jeu] = t.touches - avant; }
  assert.deepEqual(compte, TOUCHERS);
});

jouerTout(tests, /hasard|calculée/);
