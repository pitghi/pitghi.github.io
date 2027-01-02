// Parties complètes, jouées au doigt sur un téléphone simulé : les cinq premiers jeux et ce que tous partagent.
// node points/tests/parcours.mjs [filtre]      (les quatre jeux suivants : parcours2.mjs)
import assert from 'node:assert/strict';
import { jouerTout, lireNb, skullAttendu, unoAttendu, flipAttendu, vengAttendu, hasard } from './outils.mjs';

const Q = ['Camille', 'Hugo', 'Inès', 'Léo'], tests = [];
const test = (nom, f, o = {}) => tests.push({ nom, f, o });
const somme = (a, b) => a.map((x, i) => x + b[i]);
const objet = (noms, l) => Object.fromEntries(noms.map((n, i) => [n, l[i]]));
const rangs = (l, sens) => l.map((x) => 1 + l.filter((y) => sens * (y - x) > 0).length); // 1, 2, 2, 4

/* ================= Skull King ================= */

test('Skull King : dix manches calculées à la main', async (t) => {
  await t.aller(); await t.ouvrir('skull'); await t.joueurs(Q); assert.deepEqual(await t.prenoms(), Q);
  await t.partir(); assert.equal(await t.titre(), 'Camille, ton pari ?');
  // [pari, plis, bonus, mise] par joueur, puis les totaux attendus
  const M = [
    [[[0, 0], [1, 1], [0, 0], [0, 0]], [10, 20, 10, 10]],
    [[[1, 1], [1, 0], [0, 0], [1, 1]], [30, 10, 30, 30]],
    [[[1, 1], [2, 1], [0, 1], [0, 0]], [50, 0, 0, 60]],
    [[[2, 2, { c14: 2 }], [0, 0], [1, 1, { sirene: 1 }], [1, 1, {}, 10]], [110, 40, 40, 90]],
    [[[0, 1], [3, 3, { pirate: 2 }], [1, 1], [2, 0, {}, 20]], [60, 160, 60, 50]],
    [[[2, 2, { roi: 1 }], [2, 1], [1, 2], [0, 1]], [140, 150, 50, -10]],
    [[[3, 3, { butin: 1 }], [1, 1, { butin: 1 }], [2, 2], [1, 1]], [220, 190, 90, 10]],
    [[[0, 0], [4, 4, { n14: 1 }], [2, 2], [2, 2, { c14: 3 }]], [300, 290, 130, 80]],
    [[[5, 4], [0, 0], [2, 3], [1, 2]], [290, 380, 120, 70]],
    [[[10, 10], [0, 0], [0, 0], [0, 0]], [490, 480, 220, 170]],
  ];
  for (const [i, [l, attendu]] of M.entries()) {
    assert.equal((await t.p.locator('.ou').innerText()), `${i + 1} sur 10`); assert.equal(await t.p.locator('.pas output').innerText(), String(i + 1), 'cartes distribuées');
    await t.mancheSkull(l.map(([pari, plis, bonus, mise]) => ({ pari, plis, bonus, mise })));
    if (i < 9) { assert.deepEqual(await t.totaux(), objet(Q, attendu), `manche ${i + 1}`); assert.deepEqual((await t.scores()).map((x) => x.rang), rangs(attendu, 1).sort((a, b) => a - b)); await t.suite(); }
  }
  assert.equal(await t.titre(), 'Camille'); assert.equal(await t.p.locator('.affiche-pirate > b').innerText(), '490');
  assert.deepEqual(await t.scores(), [{ rang: 2, nom: 'Hugo', total: 480 }, { rang: 3, nom: 'Inès', total: 220 }, { rang: 4, nom: 'Léo', total: 170 }]);
  assert.equal((await t.tableau()).length, 10); assert.deepEqual((await t.tableau())[0], [200, 100, 100, 100]);
  await t.toucher(t.bouton('Revanche')); assert.equal(await t.titre(), 'Camille, ton pari ?'); assert.equal(await t.p.locator('.ou').innerText(), '1 sur 10');
});

const FORMATS = { 'Prêt au combat': [6, 7, 8, 9, 10], 'Attaque éclair': [5, 5, 5, 5, 5], 'Pas d’impair': [2, 2, 4, 4, 6, 6, 8, 8, 10, 10], Tourbillon: [9, 9, 7, 7, 5, 5, 3, 3, 1, 1] };
for (const [nom, reglages, opt, graine, ext] of [['base, 6 joueurs', [], {}, 11, false], ['extension, 9 joueurs, Prêt au combat', ['Prêt au combat'], {}, 12, true], ['décompte de Rascal, extension', ['De Rascal', 'Attaque éclair'], { rascal: true }, 13, true], ['bonus gardés, Pas d’impair', ['Gardés', 'Pas d’impair'], { gardes: true }, 14, false], ['Tourbillon, 3 joueurs', ['Tourbillon'], {}, 15, false]]) test(`Skull King au hasard : ${nom}`, async (t) => {
  const h = hasard(graine), N = ['Ana', 'Bob', 'Chloé', 'David', 'Élise', 'Farid', 'Gaëlle', 'Hélène', 'Ivo'].slice(0, graine === 12 ? 9 : graine === 11 ? 6 : 3);
  await t.aller('skull'); await t.joueurs([N.join(', ')]);
  if (graine === 12) { assert.match(await t.p.locator('.trop').innerText(), /8 joueurs au maximum sans l’extension/); await t.toucher('.quai > .cta'); assert.equal(await t.alerte(), 'Qui joue ?', 'on ne part pas à 9 sans extension'); await t.toucher('.ok'); }
  if (ext) { await t.toucher(t.p.locator('.choix button', { hasText: 'extension' })); assert.ok(!(await t.existe('.trop'))); }
  if (reglages.length) await t.regler(...reglages);
  await t.partir();
  const cartes = FORMATS[reglages.at(-1)] || [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  let tot = N.map(() => 0);
  for (const [i, c] of cartes.entries()) {
    assert.equal(await t.p.locator('.pas output').innerText(), String(c));
    let reste = c; const plis = N.map((_, k) => { const n = k === N.length - 1 ? reste : h.entre(0, Math.min(reste, 4)); reste -= n; return n; });
    const l = plis.map((p) => {
      const pari = h.x() < 0.65 ? p : Math.max(0, Math.min(c, p + h.un([-2, -1, 1, 2]))), d = Math.abs(p - pari), bonus = {};
      if (d === 0 || (opt.rascal && d === 1) || opt.gardes) for (const [k, max] of Object.entries({ c14: 3, n14: 1, sirene: 2, pirate: ext ? 7 : 6, roi: 1, ...(ext ? { second: 1, monstre: 3 } : {}), ...(d === 0 ? { butin: 2, ...(ext ? { huit: 4, sept: 4 } : {}) } : {}) })) if (h.x() < 0.18) bonus[k] = h.entre(1, max);
      // Une fois sur quatre, le pari tenu ou raté est le résultat d'un changement de Harry.
      const veut = p && h.x() < 0.25 ? h.un([-1, 1]) : 0, harry = pari - veut < 0 || pari - veut > c ? 0 : veut;
      const boulet = !!opt.rascal && h.x() < 0.3; if (boulet && d) for (const k in bonus) delete bonus[k]; // un boulet raté ne laisse aucun bonus à noter
      return { pari: pari - harry, harry, plis: p, bonus, boulet, mise: h.x() < 0.15 ? h.un([10, 20]) : 0 };
    });
    await t.mancheSkull(l); tot = somme(tot, l.map((x) => skullAttendu(x, c, opt)));
    const lu = await t.totaux(), fin = i === cartes.length - 1;
    for (const [k, n] of N.entries()) if (n in lu) assert.equal(lu[n], tot[k], `manche ${i + 1}, ${n} ${JSON.stringify(l[k])}`);
    if (fin) { assert.equal(lireNb(await t.p.locator('.affiche-pirate > b').innerText()), Math.max(...tot)); assert.equal(Object.keys(lu).length, N.length - tot.filter((x) => x === Math.max(...tot)).length); } else await t.suite();
  }
});

test('Skull King : à 8 joueurs, 8 cartes aux deux dernières manches, et cartes modifiables', async (t) => {
  await t.aller('skull'); await t.joueurs(['A1,B2,C3,D4,E5,F6,G7,H8']); await t.partir();
  for (let m = 1; m <= 10; m++) {
    assert.equal(await t.p.locator('.pas output').innerText(), String(Math.min(m, 8)));
    await t.paris(Array(8).fill(0)); await t.suite(); for (let k = 0; k < 8; k++) { await t.plis({ plis: 0 }); if (k < 7) await t.suite(); } await t.valider(true); if (m < 10) await t.suite();
  }
  // Tous à égalité : on propose de départager.
  assert.match(await t.titre(), /^A1, B2/); await t.toucher(t.bouton('Jouer une manche de départage')); assert.equal(await t.p.locator('.ou').innerText(), '11 sur 11');
  await t.toucher(t.bouton('Enlever 1 : cartes distribuées')); assert.equal(await t.p.locator('.pas output').innerText(), '7'); assert.equal(await t.p.locator('.pied .pieces button').count(), 8);
  await t.mancheSkull([{ pari: 7, plis: 7 }, ...Array(7).fill({ pari: 0, plis: 0 })]); assert.equal(await t.titre(), 'A1'); assert.equal(await t.p.locator('.affiche-pirate > b').innerText(), String(10 * (1 + 2 + 3 + 4 + 5 + 6 + 7 + 8 + 8 + 8) + 140));
});

test('Skull King : plis en trop ou manquants signalés, pari corrigé, score tapé', async (t) => {
  await t.aller('skull'); await t.joueurs(Q); await t.partir();
  await t.paris([1, 1, 0, 0]); assert.match(await t.p.locator('.compte').innerText(), /1 pli de trop/); await t.suite();
  for (const n of [1, 1, 0, 0]) { await t.plis({ plis: n }); await t.suite(); }
  assert.equal(await t.alerte(), '1 pli de trop'); await t.toucher(t.bouton('Vérifier'));
  await t.toucher(t.p.locator('.bande button', { hasText: 'Hugo' })); await t.toucher('.avant'); await t.paris([0]); await t.suite(); await t.toucher(t.p.locator('.bande button', { hasText: 'Hugo' })); await t.plis({ plis: 0 });
  await t.toucher(t.p.locator('.bande button', { hasText: 'Léo' })); await t.taper(-35); assert.equal(await t.p.locator('.total').innerText(), '−35'); assert.match(await t.p.locator('.mots').innerText(), /Score tapé/);
  await t.toucher(t.bouton('Revenir au calcul')); assert.equal(await t.p.locator('.total').innerText(), '10'); await t.taper(120); await t.valider();
  assert.deepEqual(await t.totaux(), { Camille: 20, Hugo: 10, Inès: 10, Léo: 120 });
});

// Retour de Paul après une vraie partie : une pièce entourée d'avance passait pour un choix déjà fait.
test('Skull King : rien n’est choisi d’avance, le pari se change en revenant aux paris', async (t) => {
  const pieces = () => t.p.locator('.parchemin .pieces button').evaluateAll((l) => l.map((b) => { const c = getComputedStyle(b); return [b.getAttribute('aria-pressed'), c.outlineStyle, c.backgroundColor].join(' '); }));
  const nu = async (qui) => { assert.equal(await t.titre(), `${qui}, pari tenu ?`); const l = await pieces(); assert.equal(new Set(l).size, 1, 'pièces toutes pareilles'); assert.match(l[0], /^false none/); assert.ok(await t.p.locator('.cta.suite').isDisabled()); assert.ok(!(await t.existe('.pas')), 'pas de − ni de +'); assert.ok(!(await t.existe('.pied .total'))); };
  const dit = () => t.p.locator('.ligne .dit').innerText();
  await t.aller('skull'); await t.joueurs(['Val', 'Anna', 'Paul']); await t.partir(); await t.mancheSkull([{ pari: 0, plis: 0 }, { pari: 0, plis: 0 }, { pari: 1, plis: 1 }]); await t.suite();
  await t.paris([1, 0, 2]); await t.suite(); await nu('Val'); assert.equal(await dit(), '1');
  await t.plis({ plis: 1 }); let l = await pieces(); assert.deepEqual(l.map((x) => x.split(' ')[0]), ['false', 'true', 'false']); assert.equal(l.filter((x) => x.includes('solid')).length, 1); assert.ok(!(await t.p.locator('.cta.suite').isDisabled())); await t.suite(); await nu('Anna'); assert.equal(await dit(), '0');
  // Le pari d'Anna était mal noté : elle avait dit 1. On retrouve son tour, et les plis de Val sont gardés.
  await t.toucher('.avant'); assert.equal(await t.titre(), 'Les paris sont faits'); await t.paris([1]); await t.suite(); await nu('Anna'); assert.equal(await dit(), '1'); await t.plis({ plis: 1 }); await t.suite(); await nu('Paul');
  // Zoé arrive pendant qu'on compte : on lui demande son pari, puis on reprend où on en était.
  await t.toucher(t.bouton('Retour')); await t.toucher('.qui'); await t.p.fill('.ajout input', 'Zoé'); await t.toucher('.ok'); await t.toucher(t.bouton('Reprendre')); assert.equal(await t.titre(), 'Zoé, ton pari ?'); await t.paris([0]); await t.suite(); await nu('Paul');
  await t.plis({ plis: 0 }); await t.suite(); await nu('Zoé'); await t.plis({ plis: 0 }); await t.valider(true); assert.deepEqual(await t.totaux(), { Val: 30, Anna: 30, Paul: 0, Zoé: 20 });
  // Une manche passée se corrige en entier : là, le pari se change sur place.
  await t.toucher(t.bouton('Corriger la manche 2')); await t.toucher(t.bouton('Ajouter 1 : pari')); await t.suite(); assert.deepEqual(await t.totaux(), { Anna: 30, Zoé: 20, Val: 0, Paul: 0 });
});

// Retour de Paul : le pouvoir de Harry ne se voyait nulle part, il fallait deviner de revenir aux paris.
test('Skull King : Harry le Géant change le pari de 1, dans un sens ou dans l’autre', async (t) => {
  const H = () => t.p.locator('.jetons button', { hasText: 'Harry' }), lu = async (l) => (await l.innerText()).replace(/\s+/g, ' ').trim(), harry = () => lu(H()), ligne = () => lu(t.p.locator('.ligne').first()), total = () => t.p.locator('.pied .total').innerText();
  await t.aller('skull'); await t.joueurs(['Val', 'Anna', 'Paul']); await t.partir(); await t.toucher(t.bouton('Ajouter 1 : cartes distribuées')); await t.toucher(t.bouton('Ajouter 1 : cartes distribuées'));
  await t.paris([0, 1, 1]); await t.suite(); assert.ok(!(await t.existe('.jetons')), 'rien avant d’avoir compté les plis');
  // Sans pli gagné, pas de pouvoir. Avec un pli, un pari zéro se rattrape d'un toucher, et ses bonus reviennent.
  await t.plis({ plis: 0 }); assert.equal(await total(), '30'); assert.ok(await H().isDisabled()); await t.plis({ plis: 1 }); assert.equal(await total(), '−30'); assert.equal(await harry(), 'Harry pari ±1'); assert.equal(await t.p.locator('.jetons button').count(), 2);
  await t.toucher(H()); assert.equal(await harry(), 'Harry pari +1'); assert.equal(await ligne(), 'Pari 0 annoncé, Harry +1 1'); assert.equal(await total(), '20'); await t.toucher('.jetons button[aria-label^="Pirate"]'); assert.equal(await total(), '50'); await t.toucher(H()); assert.equal(await harry(), 'Harry pari ±1', 'un pari zéro ne descend pas'); await t.toucher(H()); await t.suite();
  // Anna annonce 1, en gagne 2 : d'abord +1, puis −1, puis rien. Changer les plis ou les paris ne laisse rien de faux derrière soi.
  await t.plis({ plis: 2 }); await t.toucher(H()); assert.equal(await total(), '40'); await t.toucher(H()); assert.equal(await harry(), 'Harry pari −1'); assert.equal(await total(), '−30'); await t.toucher(H()); assert.equal(await total(), '−10'); await t.toucher(H()); await t.plis({ plis: 0 }); assert.equal(await ligne(), 'Pari pli annoncé 1'); await t.plis({ plis: 2 }); assert.equal(await total(), '−10'); await t.toucher(H());
  await t.toucher('.avant'); await t.toucher(t.p.locator('.paris button', { hasText: 'Anna' })); await t.paris([2]); await t.suite(); await t.toucher(t.p.locator('.bande button', { hasText: 'Anna' })); assert.equal(await ligne(), 'Pari plis annoncés 2', 'un pari noté de nouveau repart sans Harry'); assert.equal(await total(), '40'); await t.suite();
  await t.plis({ plis: 0 }); await t.valider(true); assert.deepEqual(await t.totaux(), { Val: 50, Anna: 40, Paul: -10 });
  // En corrigeant la manche, Harry est toujours là, et « Effacer » l'enlève avec les bonus.
  await t.toucher(t.bouton('Corriger la manche 1')); assert.match(await ligne(), /^Pari 0 annoncé, Harry \+1/); await t.toucher(t.bouton('Effacer')); assert.equal(await total(), '−30'); await t.suite(); assert.deepEqual(await t.totaux(), { Anna: 40, Paul: -10, Val: -30 });
});

test('Skull King à deux : les plis du fantôme ne sont à personne', async (t) => {
  await t.aller('skull'); await t.joueurs(Q.slice(0, 2)); await t.partir(); await t.paris([0, 1]); await t.suite(); await t.plis({ plis: 0 }); await t.suite(); await t.plis({ plis: 0 }); await t.suite();
  assert.equal(await t.alerte(), null, 'un pli de moins est normal'); assert.deepEqual(await t.totaux(), { Camille: 10, Hugo: -10 }); await t.suite();
  await t.paris([2, 1]); await t.suite(); await t.plis({ plis: 2 }); await t.suite(); await t.plis({ plis: 1 }); await t.suite(); assert.equal(await t.alerte(), '1 pli de trop');
});

// Une règle en option du livret, page 20 : il fallait multiplier de tête et taper le score.
test('Skull King, décompte de Rascal : tirer au boulet de canon', async (t) => {
  const total = () => t.p.locator('.pied .total').innerText(), tire = () => t.p.locator('.boulet').getAttribute('aria-pressed'), jetons = () => t.p.locator('.jetons button').count();
  await t.aller('skull'); await t.joueurs(Q.slice(0, 3)); await t.partir(); await t.paris([0, 1, 0]); await t.suite(); assert.ok(!(await t.existe('.boulet')), 'n’existe pas au décompte classique'); for (const n of [0, 1, 0]) { await t.plis({ plis: n }); await t.suite(); }
  await t.toucher(t.bouton('Retour')); await t.regler('De Rascal', 'Attaque éclair'); await t.toucher(t.bouton('Scores')); await t.suite(); await t.paris([3, 1, 0]); await t.suite();
  // Le boulet s'annonce avant de jouer : il se note avant les plis, et se reprend.
  assert.equal(await tire(), 'false', 'rien de choisi d’avance'); await t.toucher('.boulet'); await t.plis({ plis: 3 }); assert.equal(await tire(), 'true'); assert.equal(await total(), '75'); await t.toucher('.boulet'); assert.equal(await total(), '50'); await t.toucher('.boulet'); await t.toucher('.jetons button[aria-label^="Pirate"]'); assert.equal(await total(), '105'); await t.suite();
  // À un pli d'écart : la moitié à la chevrotine, rien au boulet, et plus de bonus à noter. Harry peut encore tout sauver.
  assert.equal(await tire(), 'false'); await t.plis({ plis: 2 }); assert.equal(await total(), '25'); assert.equal(await jetons(), 7); await t.toucher('.boulet'); assert.equal(await total(), '0'); assert.equal(await jetons(), 2); await t.harry(1); assert.equal(await total(), '75'); await t.suite();
  await t.plis({ plis: 0 }); assert.equal(await total(), '50'); await t.valider(); assert.deepEqual(await t.totaux(), { Camille: 115, Hugo: 85, Inès: 60 });
  // Le boulet reste noté quand on corrige, et ne compte plus si on change de décompte.
  await t.toucher(t.bouton('Corriger la manche 2')); assert.equal(await tire(), 'true'); await t.toucher('.boulet'); await t.suite(); assert.deepEqual(await t.totaux(), { Camille: 90, Hugo: 85, Inès: 60 });
  await t.toucher(t.bouton('Retour')); await t.regler('Classique'); await t.toucher(t.bouton('Scores')); assert.deepEqual(await t.totaux(), { Camille: 100, Hugo: 60, Inès: 60 });
});

/* ================= Uno ================= */

test('Uno : partie en 500 calculée à la main', async (t) => {
  await t.aller(); await t.ouvrir('uno'); await t.joueurs(Q, { entree: true }); await t.partir(); assert.equal(await t.titre(), 'Qui a fini ?');
  await t.mancheUno('Hugo', ['7', '3', '+2', 'Inversion', 'Joker', 'Joker +4']); assert.deepEqual(await t.totaux(), { Hugo: 150, Camille: 0, Inès: 0, Léo: 0 }); await t.suite();
  await t.toucher(t.p.locator('.vainqueur button', { hasText: 'Camille' })); await t.pileUno(['9', '9', '8', '0', 'Passe ton tour', '5']); assert.equal(await t.p.locator('.total').innerText(), '51');
  await t.toucher(t.bouton('Annuler la dernière carte')); assert.equal(await t.p.locator('.total').innerText(), '46'); await t.valider(); assert.equal((await t.totaux()).Camille, 46); await t.suite();
  // Erreur de gagnant : le tas suit la bonne personne.
  await t.toucher(t.p.locator('.vainqueur button', { hasText: 'Léo' })); await t.toucher(t.bouton('Changer')); await t.toucher(t.p.locator('.vainqueur button', { hasText: 'Hugo' })); await t.pileUno(['Autre Joker', '5']); await t.valider(); assert.deepEqual(await t.totaux(), { Hugo: 205, Camille: 46, Inès: 0, Léo: 0 }); await t.suite();
  await t.toucher(t.p.locator('.vainqueur button', { hasText: 'Hugo' })); assert.ok(await t.p.locator('.cta.suite').isDisabled(), 'pas de manche vide'); await t.taper(294); await t.valider(); assert.equal((await t.totaux()).Hugo, 499); assert.ok(await t.existe('.encours')); await t.suite();
  await t.mancheUno('Hugo', ['1']); assert.equal(await t.titre(), 'Hugo passe 500 !'); assert.equal(await t.p.locator('.grande-carte b').innerText(), '500');
  assert.deepEqual(await t.scores(), [{ rang: 2, nom: 'Camille', total: 46 }, { rang: 3, nom: 'Inès', total: 0 }, { rang: 3, nom: 'Léo', total: 0 }]);
});

// « Changer » disparaissait à la première carte : il fallait tout annuler, carte par carte, pour désigner la bonne personne.
test('Uno : on s’est trompé de gagnant, et on le voit après avoir compté', async (t) => {
  const fini = (n) => t.toucher(t.p.locator('.vainqueur button', { hasText: n })), total = () => t.p.locator('.pied .total').innerText();
  await t.aller('uno'); await t.joueurs(Q); await t.partir(); await fini('Léo'); await t.pileUno(['9', '+2', 'Joker']); await t.toucher(t.bouton('Changer')); await fini('Hugo'); assert.match(await t.titre(), /^Hugo a fini/); assert.equal(await total(), '79', 'les cartes comptées suivent');
  await t.toucher(t.bouton('Changer')); await fini('Hugo'); assert.equal(await total(), '79', 'la même personne : rien ne bouge'); await t.pileUno(['5']); await t.valider(); assert.deepEqual(await t.totaux(), { Hugo: 84, Camille: 0, Inès: 0, Léo: 0 });
  await t.toucher(t.bouton('Corriger la manche 1')); await t.toucher(t.bouton('Changer')); await fini('Inès'); await t.suite(); assert.deepEqual(await t.totaux(), { Inès: 84, Camille: 0, Hugo: 0, Léo: 0 }, 'même une fois la manche validée');
});

test('Uno, chacun pour soi : en changeant de gagnant, les mains déjà comptées restent', async (t) => {
  const fini = (n) => t.toucher(t.p.locator('.vainqueur button', { hasText: n }));
  await t.aller('uno'); await t.joueurs(Q.slice(0, 3)); await t.regler('Chacun pour soi'); await t.partir(); await fini('Camille'); await t.pileUno(['9']); await t.suite(); await t.pileUno(['Joker']);
  await t.toucher(t.bouton('Changer')); await fini('Hugo'); assert.match(await t.titre(), /^Camille/); assert.equal(await t.p.locator('.pied .total').innerText(), '·'); await t.pileUno(['3']); await t.valider(); assert.deepEqual(await t.totaux(), { Hugo: 0, Camille: 3, Inès: 50 });
});

test('Uno au hasard : chacun pour soi, objectif 150 tapé, le plus petit gagne', async (t) => {
  const h = hasard(21), N = ['Ana', 'Bob', 'Chloé', 'David', 'Élise'], C = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+2', 'Inversion', 'Passe ton tour', 'Joker', 'Joker +4', 'Autre Joker'];
  await t.aller('uno'); await t.joueurs(N); await t.toucher('.reglages'); await t.toucher(t.p.locator('.reglage button', { hasText: 'Chacun pour soi' })); await t.toucher(t.bouton('Autre'));
  for (const c of '150') await t.toucher(t.p.locator('dialog .pave button', { hasText: new RegExp(`^${c}$`) })); await t.toucher(t.p.locator('dialog .cta', { hasText: 'Valider' })); assert.match(await t.p.locator('.reglage.court').innerText(), /150/); await t.toucher('.ok'); await t.partir();
  let tot = N.map(() => 0);
  for (let m = 0; m < 30; m++) {
    const g = h.entre(0, 4), piles = N.map((_, i) => (i === g ? [] : Array.from({ length: h.entre(1, 5) }, () => h.un(C))));
    await t.toucher(t.p.locator('.vainqueur button', { hasText: N[g] }));
    for (const [k, i] of N.map((_, i) => i).filter((i) => i !== g).entries()) { assert.match(await t.titre(), new RegExp('^' + N[i])); await t.pileUno(piles[i]); if (k < 3) await t.suite(); }
    await t.valider(); tot = somme(tot, piles.map(unoAttendu)); const fin = tot.some((x) => x >= 150), lu = await t.totaux();
    for (const [i, n] of N.entries()) if (n in lu) assert.equal(lu[n], tot[i]);
    assert.equal(await t.existe('.fini'), fin); if (fin) { assert.equal(await t.p.locator('.grande-carte b').innerText(), String(Math.min(...tot))); assert.match(await t.titre(), /gagne(nt)? !$/); return; }
    assert.deepEqual((await t.scores()).map((x) => x.total), [...tot].sort((a, b) => a - b)); await t.suite();
  }
  assert.fail('partie sans fin');
});

/* ================= 6 qui prend ================= */

test('6 qui prend : partie en 66 calculée à la main', async (t) => {
  const N = ['Camille', 'Hugo', 'Inès', 'Léo', 'Zoé']; await t.aller(); await t.ouvrir('six'); await t.joueurs(N); await t.partir(); assert.equal(await t.titre(), 'Camille, qu’as-tu ramassé ?');
  await t.mancheSix([12, 0, 7, 23, 5]); await t.suite();
  await t.tetes(25); await t.toucher(t.bouton('Effacer')); assert.equal(await t.p.locator('.total').innerText(), '+2'); await t.toucher(t.p.locator('.pave button', { hasText: '0' })); assert.equal(await t.p.locator('.total').innerText(), '+20');
  assert.match(await t.p.locator('.jauge-mots').innerText(), /32 têtes sur 66[\s\S]*Encore 34 avant la fin/); await t.suite();
  for (const n of [3, 18, 41]) { await t.tetes(n); await t.suite(); }
  await t.toucher('.cinq button[aria-label^="Ajouter 7 têtes"]'); await t.toucher('.cinq button[aria-label^="Ajouter 2 têtes"]'); await t.valider();
  assert.deepEqual(await t.totaux(), { Hugo: 3, Zoé: 14, Inès: 25, Camille: 32, Léo: 64 }); assert.ok(await t.existe('.encours')); await t.suite();
  await t.mancheSix([10, 8, 0, 2, 11]); assert.equal(await t.titre(), 'Hugo s’en sort !');
  assert.deepEqual(await t.scores(), [{ rang: 1, nom: 'Hugo', total: 11 }, { rang: 2, nom: 'Inès', total: 25 }, { rang: 2, nom: 'Zoé', total: 25 }, { rang: 4, nom: 'Camille', total: 42 }, { rang: 5, nom: 'Léo', total: 66 }]);
});

test('6 qui prend au hasard : 10 joueurs, victoire partagée possible, trop de têtes signalé', async (t) => {
  const h = hasard(31), N = Array.from({ length: 10 }, (_, i) => 'Joueur ' + (i + 1)); await t.aller('six'); await t.joueurs(N); await t.partir();
  for (let i = 0; i < 9; i++) { await t.tetes(20); await t.suite(); } await t.tetes(0); await t.suite(); assert.equal(await t.alerte(), 'Trop de têtes'); await t.toucher(t.bouton('Vérifier')); await t.toucher(t.bouton('Retour')); await t.toucher(t.bouton('Nouvelle partie')); await t.toucher(t.bouton('Effacer')); assert.equal((await t.prenoms()).at(-1), '+3'); await t.partir();
  let tot = N.map(() => 0);
  for (let m = 0; m < 20; m++) {
    const l = N.map(() => h.entre(0, 17)); await t.mancheSix(l); tot = somme(tot, l); assert.deepEqual(await t.totaux(), objet(N, tot)); assert.deepEqual((await t.tableau())[0], l);
    const s = await t.scores(); for (const x of s) assert.equal(x.rang, rangs(tot, -1)[N.indexOf(x.nom)]);
    if (Math.max(...tot) >= 66) { assert.ok(await t.existe('.fini')); return; } await t.suite();
  }
  assert.fail('partie sans fin');
});

/* ================= Flip 7 ================= */

test('Flip 7 : partie en 200 calculée à la main', async (t) => {
  const N = ['Camille', 'Hugo', 'Inès']; await t.aller(); await t.ouvrir('flip'); await t.joueurs(N); await t.partir();
  await t.cartes({ n: ['12', '11', '10'], m: ['×2', '+8'] }); assert.equal(await t.p.locator('.total').innerText(), '74'); await t.suite();
  await t.cartes({ n: ['0', '1', '2', '3', '4', '5', '6'] }); assert.match(await t.p.locator('.mots').innerText(), /Flip 7/); assert.ok(await t.p.locator('.grille button', { hasText: /^9$/ }).isDisabled(), 'pas de huitième numéro'); await t.suite();
  await t.cartes({ n: ['4'], saute: true }); await t.valider(); assert.deepEqual(await t.totaux(), { Camille: 74, Hugo: 36, Inès: 0 }); await t.suite();
  await t.mancheFlip([{ n: ['5', '9'], m: ['+10'] }, { n: ['12', '10', '9', '8', '7', '5', '4'], m: ['×2'] }, { n: ['11', '12', '6'] }]); assert.deepEqual(await t.totaux(), { Hugo: 161, Camille: 98, Inès: 29 }); await t.suite();
  await t.mancheFlip([{ n: ['12', '11', '10', '9'], m: ['+6'] }, { n: ['12', '11', '10', '6'] }, { m: ['+4'] }]); assert.equal(await t.titre(), 'Hugo gagne le jackpot !'); assert.deepEqual(await t.totaux(), { Camille: 146, Inès: 33 });
});

test('Flip 7 : égalité au-dessus de 200, on rejoue', async (t) => {
  await t.aller('flip'); await t.joueurs(['Ana', 'Bob', 'Cléo']); await t.partir();
  for (const n of [205, 205, 90]) { await t.taper(n); if (n !== 90) await t.suite(); } await t.valider(); assert.equal(await t.titre(), 'Égalité en tête, on rejoue !'); assert.ok(await t.existe('.encours')); await t.suite();
  await t.mancheFlip([{ n: ['3'] }, { n: ['8'] }, { saute: true }]); assert.match(await t.titre(), /^Bob gagne/);
});

for (const graine of [41, 42]) test(`Flip 7 au hasard (${graine})`, async (t) => {
  const h = hasard(graine), N = ['Ana', 'Bob', 'Chloé', 'David', 'Élise', 'Farid'].slice(0, graine === 41 ? 3 : 6); await t.aller('flip'); await t.joueurs(N); await t.partir(); let tot = N.map(() => 0);
  for (let m = 0; m < 40; m++) {
    const l = N.map(() => ({ n: h.tirer([...Array(13).keys()].map(String), h.entre(1, 7)), m: h.tirer(['×2', '+2', '+4', '+6', '+8', '+10'], h.un([0, 0, 1, 2, 6])), saute: h.x() < 0.25 }));
    await t.mancheFlip(l); tot = somme(tot, l.map(flipAttendu)); const lu = await t.totaux(), haut = Math.max(...tot), fin = haut >= 200 && tot.filter((x) => x === haut).length === 1;
    for (const [i, n] of N.entries()) if (n in lu) assert.equal(lu[n], tot[i], JSON.stringify(l[i])); assert.equal(await t.existe('.fini'), fin); if (fin) return; await t.suite();
  }
  assert.fail('partie sans fin');
});

// Un Stop reçu d'entrée, ou à Vengeance une dernière carte volée : il ne reste rien devant soi, et la manche se valide quand même.
test('Flip 7 et Vengeance : finir la manche sans aucune carte', async (t) => {
  const pied = async () => (await t.p.locator('.pied .mots').innerText()).replace(/\s+/g, ' ').trim(), total = () => t.p.locator('.pied .total').innerText();
  for (const jeu of ['flip', 'veng']) {
    await t.aller(jeu); if (jeu === 'flip') await t.joueurs(Q.slice(0, 3)); await t.partir(); await t.cartes({ n: ['5', '9'] }); assert.equal(await t.p.getByRole('button', { name: 'Aucune carte' }).count(), 0, 'inutile quand on a des cartes'); await t.suite();
    assert.ok(await t.p.locator('.cta.suite').isDisabled()); await t.toucher(t.bouton('Aucune carte')); assert.equal(await pied(), 'Aucune carte pas de point cette fois Annuler'); assert.equal(await total(), '0');
    await t.toucher(t.bouton('Annuler')); assert.equal(await total(), '·'); assert.ok(await t.p.locator('.cta.suite').isDisabled(), 'on s’est ravisé'); await t.toucher(t.bouton('Aucune carte')); await t.cartes({ n: ['8'] }); assert.equal(await total(), '8', 'finalement une carte'); await t.cartes({ n: ['8'] });
    await t.toucher(t.bouton('Aucune carte')); await t.suite(); await t.cartes({ n: ['12'] }); await t.valider(); assert.deepEqual(await t.totaux(), { Camille: 14, Hugo: 0, Inès: 12 });
    await t.toucher(t.bouton('Corriger la manche 1')); await t.toucher(t.p.locator('.bande button', { hasText: 'Hugo' })); assert.equal(await pied(), 'Aucune carte pas de point cette fois Annuler'); await t.cartes({ n: ['3'] }); await t.suite(); assert.deepEqual(await t.totaux(), { Camille: 14, Hugo: 3, Inès: 12 });
  }
});

/* ================= Flip 7 Vengeance ================= */

test('Vengeance : manches calculées à la main', async (t) => {
  const N = ['Camille', 'Hugo', 'Inès']; await t.aller(); await t.ouvrir('veng'); await t.joueurs(N); await t.partir();
  await t.cartes({ n: ['4', '6', '9', '12', '13', '13b'], m: ['÷2', '−4'] }); assert.equal(await t.p.locator('.total').innerText(), '24'); await t.suite();
  await t.cartes({ n: ['0', '5', '8'] }); assert.match(await t.p.locator('.mots').innerText(), /Zéro pointé/); await t.suite();
  await t.cartes({ n: ['0', '1', '2', '3', '4', '5', '6'], m: ['−10'] }); await t.valider(); assert.deepEqual(await t.totaux(), { Camille: 24, Hugo: 0, Inès: 26 }); await t.suite();
  await t.mancheFlip([{ n: ['3'], m: ['−10'] }, { n: ['13', '12', '11'], m: ['−2', '−4'] }, { saute: true }]); assert.deepEqual(await t.totaux(), { Camille: 24, Hugo: 30, Inès: 26 }); await t.suite();
  // Le 7 Porte-malheur : on efface tout, il ne reste que le 7.
  await t.cartes({ n: ['10', '11'], m: ['−8'] }); await t.toucher(t.bouton('Tout effacer')); await t.cartes({ n: ['7'] }); assert.equal(await t.p.locator('.total').innerText(), '7');
});

test('Vengeance sans pitié : scores négatifs et 15 points retirés', async (t) => {
  const N = ['Camille', 'Hugo', 'Inès']; await t.aller('veng'); await t.joueurs(N); await t.toucher(t.p.locator('.choix button', { hasText: 'Sans pitié' })); await t.partir();
  await t.cartes({ n: ['1', '2', '3', '4', '5', '6', '7'], cible: 'Hugo' }); assert.match(await t.p.locator('.mots').innerText(), /−15 pour Hugo/); assert.equal(await t.p.locator('.total').innerText(), '28'); await t.suite();
  await t.cartes({ n: ['10', '11'] }); await t.suite(); await t.cartes({ m: ['−8'], saute: true }); assert.equal(await t.p.locator('.total').innerText(), '−8'); await t.valider();
  assert.deepEqual(await t.totaux(), { Camille: 28, Hugo: 6, Inès: -8 }); assert.deepEqual((await t.tableau())[0], [28, 6, -8]);
});

for (const [graine, sp] of [[51, false], [52, true]]) test(`Vengeance au hasard (${sp ? 'sans pitié' : 'normal'})`, async (t) => {
  const h = hasard(graine), N = ['Ana', 'Bob', 'Chloé', 'David']; await t.aller('veng'); await t.joueurs(N); if (sp) { await t.toucher(t.p.locator('.choix button', { hasText: 'Sans pitié' })); await t.regler('100'); } await t.partir(); let tot = N.map(() => 0);
  for (let m = 0; m < 40; m++) {
    const l = N.map((_, i) => { const x = { n: h.tirer([...Array(14).keys()].map(String).concat('13b'), h.entre(1, 7)), m: h.tirer(['÷2', '−2', '−4', '−6', '−8', '−10'], h.un([0, 0, 1, 2, 6])), saute: h.x() < 0.2 }; if (sp && !x.saute && x.n.length === 7 && h.x() < 0.6) { x.iCible = (i + h.entre(1, 3)) % 4; x.cible = N[x.iCible]; } return x; });
    await t.mancheFlip(l); tot = somme(tot, vengAttendu(l, sp)); const lu = await t.totaux(), haut = Math.max(...tot), fin = haut >= (sp ? 100 : 200) && tot.filter((x) => x === haut).length === 1;
    for (const [i, n] of N.entries()) if (n in lu) assert.equal(lu[n], tot[i], JSON.stringify(l)); assert.equal(await t.existe('.fini'), fin); if (fin) return; await t.suite();
  }
  assert.fail('partie sans fin');
});

/* ================= Prénoms ================= */

test('Prénoms : ajout, doublons, virgules, ordre, renommage, retrait', async (t) => {
  await t.aller(); await t.ouvrir('flip'); assert.equal((await t.prenoms()).join().replace(/\s/g, ' '), 'Qui joue ?');
  await t.toucher('.quai > .cta'); assert.equal(await t.alerte(), 'Qui joue ?', 'partir sans joueur ouvre la liste'); assert.equal(await t.p.evaluate(() => document.activeElement.name), 'prenom-joueur', 'clavier prêt');
  const champ = t.p.locator('.ajout input'), mot = async () => (await t.p.locator('.mot').innerText()).replace(/\s/g, ' '), noms = () => t.p.locator('.table input').evaluateAll((l) => l.map((x) => x.value));
  await champ.fill('  Léo  '); await t.p.keyboard.press('Enter'); assert.equal(await champ.inputValue(), ''); assert.equal(await t.p.evaluate(() => document.activeElement.name), 'prenom-joueur', 'on enchaîne sans retoucher le champ'); assert.match(await mot(), /au moins 2 joueurs/);
  await champ.fill('LEO'); await t.toucher('.ajout button'); assert.match(await mot(), /LEO : déjà dans la liste/); assert.equal(await champ.inputValue(), 'LEO'); assert.deepEqual(await noms(), ['Léo']);
  await champ.fill('Camille, Hugo ; Inès,,  '); await t.toucher('.ajout button'); assert.deepEqual(await noms(), ['Léo', 'Camille', 'Hugo', 'Inès']);
  await champ.fill('Maximilien-Alexandre'); await t.toucher('.ajout button'); assert.equal((await noms()).at(-1), 'Maximilien-Alexa');
  await champ.fill('<b>x</b>'); await t.toucher('.ajout button'); await champ.fill('👩‍🚀 Zoé'); await t.toucher('.ajout button');
  await t.toucher(t.bouton('Monter Camille')); assert.deepEqual((await noms()).slice(0, 2), ['Camille', 'Léo']); assert.ok(await t.bouton('Monter Camille').isDisabled());
  const hugo = t.p.getByLabel('Prénom Hugo'); await hugo.fill('Hugo B'); await hugo.press('Enter'); assert.ok((await noms()).includes('Hugo B'));
  await t.p.getByLabel('Prénom Hugo B').fill('inès'); await t.p.getByLabel('Prénom Hugo B').press('Enter'); assert.match(await mot(), /déjà dans la liste/); assert.ok((await noms()).includes('Hugo B'), 'le doublon est refusé');
  await t.p.getByLabel('Prénom Hugo B').fill(''); await t.p.getByLabel('Prénom Hugo B').press('Enter'); assert.ok((await noms()).includes('Hugo B'), 'un prénom vide est refusé');
  await t.toucher(t.bouton('Retirer Maximilien-Alexa')); await champ.fill('Tom'); await t.toucher('.ok'); // le prénom en cours de frappe compte aussi
  assert.deepEqual(await t.prenoms(), ['Camille', 'Léo', 'Hugo B', 'Inès', '<b>x</b>', '👩‍🚀 Zoé', 'Tom']);
  // Les mêmes joueurs attendent dans les autres jeux, et les anciens sont proposés.
  await t.toucher(t.bouton('Retour')); await t.ouvrir('uno'); assert.equal((await t.prenoms()).length, 7); await t.toucher('.qui'); await t.toucher(t.bouton('Retirer Tom')); await t.toucher(t.p.locator('.connus button', { hasText: 'Tom' })); assert.equal((await noms()).at(-1), 'Tom');
  for (let i = 1; i <= 5; i++) { await champ.fill('Extra ' + i); await t.toucher('.ajout button'); } assert.match(await mot(), /10 joueurs au maximum/); assert.equal((await noms()).length, 10);
});

/* ================= En cours de partie ================= */

test('En cours de partie : un joueur part, revient, un autre arrive', async (t) => {
  await t.aller('six'); await t.joueurs(Q); await t.partir(); await t.mancheSix([5, 10, 15, 20]); await t.suite(); await t.tetes(3); await t.suite(); await t.toucher(t.bouton('Retour'));
  assert.match(await t.p.locator('.accroche').innerText(), /Manche 2 en cours. Camille mène avec seulement 5/);
  await t.toucher('.qui'); await t.toucher(t.bouton('Retirer Hugo')); await t.p.fill('.ajout input', 'Zoé'); await t.toucher('.ok'); await t.toucher(t.bouton('Reprendre')); assert.equal(await t.titre(), 'Inès, qu’as-tu ramassé ?');
  for (const n of [1, 2]) { await t.tetes(n); await t.suite(); } await t.tetes(4); await t.valider(); assert.deepEqual(await t.totaux(), { Camille: 8, Inès: 16, Léo: 22, Zoé: 4 }); assert.deepEqual((await t.tableau())[1], [5, 15, 20, null]);
  await t.toucher(t.bouton('Retour')); await t.toucher('.qui'); await t.p.fill('.ajout input', 'hugo'); await t.toucher('.ok'); await t.toucher(t.bouton('Scores')); assert.equal((await t.totaux()).hugo, 10, 'il retrouve ses points');
});

test('Corriger et supprimer une manche, changer un réglage en route', async (t) => {
  await t.aller('skull'); await t.joueurs(['Ana', 'Bob', 'Cléo']); await t.partir();
  await t.mancheSkull([{ pari: 1, plis: 1 }, { pari: 0, plis: 0 }, { pari: 0, plis: 0 }]); await t.suite(); await t.mancheSkull([{ pari: 1, plis: 1 }, { pari: 1, plis: 0, mise: 10 }, { pari: 0, plis: 1 }]); assert.deepEqual(await t.totaux(), { Ana: 40, Bob: -10, Cléo: -10 });
  await t.suite(); await t.paris([2]); await t.toucher(t.bouton('Scores')); // une manche commencée ne doit pas bouger
  await t.toucher(t.bouton('Corriger la manche 1')); assert.match(await t.p.locator('.ou').innerText(), /Corriger la manche 1/); await t.plis({ plis: 0 }); await t.toucher(t.p.locator('.bande button', { hasText: 'Cléo' })); await t.plis({ plis: 1 }); await t.suite();
  assert.deepEqual(await t.totaux(), { Ana: 10, Bob: -10, Cléo: -30 });
  await t.toucher(t.bouton('Corriger la manche 2')); await t.plis({ plis: 0 }); await t.toucher(t.bouton('Retour')); assert.deepEqual(await t.totaux(), { Ana: 10, Bob: -10, Cléo: -30 }, 'une correction abandonnée ne change rien');
  await t.suite(); assert.equal(await t.titre(), 'Bob, ton pari ?'); assert.equal(await t.p.locator('.paris button b').first().innerText(), '2'); assert.equal(await t.p.locator('.pas output').innerText(), '3');
  await t.toucher(t.bouton('Retour')); await t.regler('De Rascal'); await t.toucher(t.bouton('Scores')); // manche 1 : 10 par carte ; manche 2 : 20 par carte
  assert.deepEqual(await t.totaux(), { Ana: 5 + 20, Bob: 10 + (10 - 10), Cléo: 5 + 10 });
  await t.toucher(t.bouton('Corriger la manche 1')); await t.toucher(t.bouton('Supprimer cette manche')); await t.toucher(t.bouton('Supprimer')); assert.deepEqual(await t.totaux(), { Ana: 20, Bob: 0, Cléo: 10 }); assert.equal((await t.tableau()).length, 1);
});

test('Terminer avant la fin, puis reprendre', async (t) => {
  await t.aller('uno'); await t.joueurs(Q); await t.partir(); await t.mancheUno('Inès', ['9', '8']); await t.toucher(t.bouton('Terminer la partie ici')); await t.toucher(t.bouton('Terminer')); assert.equal(await t.titre(), 'Inès gagne !');
  await t.toucher(t.bouton('Reprendre cette partie')); await t.mancheUno('Léo', ['+2']); assert.deepEqual(await t.totaux(), { Léo: 20, Inès: 17, Camille: 0, Hugo: 0 });
});

test('Une correction peut finir la partie, ou la rouvrir', async (t) => {
  await t.aller('flip'); await t.joueurs(['Ana', 'Bob']); await t.partir(); await t.taper(150); await t.suite(); await t.taper(20); await t.valider(); await t.toucher(t.bouton('Corriger la manche 1')); await t.taper(230); await t.suite(); assert.match(await t.titre(), /^Ana gagne/);
  await t.toucher(t.bouton('Corriger la manche 1')); await t.taper(99); await t.suite(); assert.equal(await t.titre(), 'Ana mène'); assert.equal(await t.texteSuite(), 'Jouer la manche 2'); await t.suite(); assert.equal(await t.titre(), 'Ana, touche tes cartes');
});

/* ================= Sauvegarde et navigation ================= */

test('Recharger la page à tout moment ne perd rien', async (t) => {
  await t.aller('skull'); await t.joueurs(Q); await t.partir(); await t.paris([1, 0]); await t.p.reload(); assert.equal(await t.titre(), 'Inès, ton pari ?'); await t.paris([0, 0]); await t.suite(); await t.plis({ plis: 1, bonus: { c14: 1 } }); await t.p.reload(); assert.equal(await t.p.locator('.total').innerText(), '30'); await t.suite(); assert.equal(await t.titre(), 'Hugo, pari tenu ?');
  await t.aller(''); assert.match(await t.p.locator('a.porte.skull').innerText(), /Manche 1 en cours/); await t.ouvrir('skull'); await t.toucher(t.bouton('Reprendre')); assert.equal(await t.titre(), 'Hugo, pari tenu ?');
});

test('Règles et classement en pleine saisie, puis retour exactement au même point', async (t) => {
  await t.aller(); await t.ouvrir('veng'); await t.joueurs(['Ana', 'Bob', 'Cléo']); await t.partir(); await t.cartes({ n: ['5'] }); await t.suite(); await t.cartes({ n: ['12', '13'], m: ['−2'] });
  await t.toucher(t.bouton('Règles')); assert.equal(await t.titre(), 'Les règles'); await t.toucher(t.p.locator('.sommaire button').nth(2)); await t.toucher(t.bouton('Retour')); assert.equal(await t.titre(), 'Bob, touche tes cartes'); assert.equal(await t.p.locator('.total').innerText(), '23');
  await t.toucher(t.bouton('Scores')); assert.equal(await t.titre(), 'Tout le monde à zéro'); assert.equal(await t.texteSuite(), 'Reprendre la manche 1'); await t.suite(); await t.p.waitForSelector('.manche'); assert.equal(await t.p.locator('.total').innerText(), '23');
  await t.toucher(t.bouton('Retour')); await t.p.waitForSelector('.lancer'); await t.toucher(t.bouton('Retour')); await t.p.waitForSelector('.portes'); await t.p.goBack().catch(() => {});
});

test('Adresses invalides et sauvegarde abîmée : jamais d’écran blanc', async (t) => {
  for (const h of ['nawak', 'skull/manche', 'skull/classement', 'skull/manche/3', 'uno/xyz', 'veng/regles']) { await t.aller(h); await t.p.reload(); assert.ok(await t.existe('main h1'), h); }
  for (const s of ['pas du json', '{"v":1}', '{"v":99,"table":[]}', '{"v":1,"table":[],"noms":[],"parties":{"skull":{"joueurs":[]}}}', 'null']) { await t.p.evaluate((x) => localStorage.setItem('gabin.points.1', x), s); await t.aller(''); await t.p.reload(); assert.equal(await t.titre(), 'À quoi on joue ?', s); }
});

test('Navigateur qui refuse la sauvegarde : la partie se joue quand même', async (t) => {
  await t.p.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('refusé', 'SecurityError'); } }));
  await t.aller('six'); await t.joueurs(Q); await t.partir(); await t.mancheSix([1, 2, 3, 4]); assert.deepEqual(await t.totaux(), { Camille: 1, Hugo: 2, Inès: 3, Léo: 4 });
});

test('Touchers très rapides : rien n’est sauté ni compté deux fois', async (t) => {
  await t.aller('six'); await t.joueurs(Q); await t.partir(); for (let i = 0; i < 4; i++) { await t.tetes(i + 1); await t.p.locator('.cta.suite').dispatchEvent('click'); await t.p.evaluate(() => document.querySelector('.cta.suite')?.click()); }
  const s = await t.sauvegarde(); assert.equal(s.parties.six.manches.length, 1); assert.deepEqual(Object.values(s.parties.six.manches[0].saisies).map((x) => x.tetes), [1, 2, 3, 4]);
});

test('Clavier de l’iPhone ouvert : le champ et le dernier prénom ajouté restent visibles', async (t) => {
  // Safari ne réduit pas la page quand le clavier s'ouvre : seule la zone visible (visualViewport) rétrécit.
  await t.p.addInitScript(() => { const v = Object.assign(new EventTarget(), { height: innerHeight, width: innerWidth, offsetTop: 0, scale: 1 }); Object.defineProperty(window, 'visualViewport', { value: v, configurable: true }); window.clavier = (h) => { v.height = innerHeight - h; v.dispatchEvent(new Event('resize')); }; });
  await t.aller('uno'); await t.toucher('.qui'); await t.p.evaluate(() => window.clavier(336));
  for (const n of ['Camille', 'Hugo', 'Inès', 'Léo', 'Zoé', 'Tom', 'Anne', 'Marc', 'Ana', 'Bob']) {
    await t.p.keyboard.type(n); await t.p.keyboard.press('Enter');
    await t.p.waitForFunction((n) => { const r = (s) => [...document.querySelectorAll(s)].at(-1)?.getBoundingClientRect(), li = [...document.querySelectorAll('.table li')].at(-1), c = r('.ajout input'), m = r('.mot'), d = r('dialog'); return li?.querySelector('input').value === n && c.top >= d.top && m.top >= c.bottom && li.getBoundingClientRect().top >= m.bottom - 1 && li.getBoundingClientRect().bottom <= 328; }, n).catch(() => assert.fail(`${n} est caché par le clavier ou par le champ`));
  }
  await t.p.evaluate(() => window.clavier(0)); await t.toucher('.ok'); assert.equal((await t.sauvegarde()).table.length, 10); assert.equal((await t.prenoms()).at(-1), '+3', 'au-delà de 8, l’écran de lancement résume');
});

test('Avec les animations : ouverture du monde et panneaux', async (t) => {
  await t.aller(); for (const jeu of ['skull', 'uno', 'six', 'flip', 'veng', 'skyjo', 'nains', 'trio', 'molkky']) { await t.ouvrir(jeu); await t.toucher('.qui'); await t.toucher('.ok'); await t.toucher(t.bouton('Retour')); await t.p.waitForSelector('.portes'); }
}, { anime: true });

jouerTout(tests, /à 8 joueurs|hasard|dix manches/);
