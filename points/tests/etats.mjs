// Les écrans du compteur dans des états fabriqués, pour les photographier et les contrôler sans rejouer une partie.
// Un écran : nom: [adresse, parties en cours, réglages]. En ajouter un dès qu'un nouvel état existe à l'écran.
const J = (...n) => n.map((nom, i) => ({ id: 'j' + i, nom }));
const quatre = J('Camille', 'Hugo', 'Inès', 'Léo');
const R = { skull: { version: 'base', format: 'classique', comptage: 'classique', bonusRates: false }, uno: { cible: 500, comptage: 'gagnant' }, six: { cible: 66 }, flip: { cible: 200 }, veng: { cible: 200, mode: 'normal' }, skyjo: { version: 'base', cible: 100 }, nains: { cible: 7 }, trio: { mode: 'simple', equipes: false, cible: 0 }, molkky: { cible: 50, rates: 'elimine' } };
const sk = (pari, plis, bonus = {}) => ({ pari, plis, bonus, rascal: 0, force: null });
const u = (force, pile = []) => ({ pile, force }), f = (force, n = [], m = [], saute = false) => ({ n, m, saute, force }), v = (force, n = [], m = [], saute = false) => ({ n, m, saute, cible: null, force });
const S = (l, s) => Object.fromEntries(l.map((j, i) => [j.id, s[i] ?? s[s.length - 1]]));
const P = (jeu, joueurs, manches, brouillon, r = {}, o = {}) => ({ jeu, debut: 1, joueurs, partis: [], reglages: { ...R[jeu], ...r }, manches, sup: 0, arretee: false, brouillon, ...o });
const skm = (l, ...lignes) => lignes.map((x, i) => ({ cartes: i + 1, saisies: S(l, x) }));
const skBase = skm(quatre, [sk(0, 0), sk(1, 1), sk(0, 0), sk(0, 0)], [sk(1, 1), sk(1, 0), sk(0, 0), sk(1, 1)], [sk(1, 1), sk(2, 2), sk(0, 1), sk(0, 0)], [sk(2, 2, { c14: 1 }), sk(1, 1), sk(1, 0), sk(0, 1)], [sk(2, 1), sk(1, 1), sk(2, 2), sk(1, 1)], [sk(3, 3, { pirate: 1 }), sk(0, 0), sk(2, 2), sk(1, 1)]);
const neuf = J('Camille', 'Hugo', 'Inès', 'Léo', 'Maximilien-Alex', 'Zoé', 'Anne-Charlotte', 'Tom', 'Jo');
const six = (l, ...t) => t.map((x) => ({ saisies: S(l, x.map((n) => ({ tetes: n }))) }));
const sj = (c, force = null) => ({ c: c ? c.split(' ').map((x) => (x === '*' ? 'etoile' : x)) : [], force }), na = (n, carte = 0, force = null) => ({ n, carte, force }), tr = (...x) => ({ t: x }), mo = (n) => ({ n });
const six6 = J('Camille', 'Hugo', 'Inès', 'Léo', 'Maximilien-Alex', 'Anne-Charlotte'), trois = J('Camille', 'Hugo', 'Inès'), cinq = J('Camille', 'Hugo', 'Inès', 'Léo', 'Maximilien-Alex');
const sjm = (l, ...m) => m.map(([g, ...x]) => ({ gagnant: g, saisies: S(l, x.map((n) => sj('', n))) }));
const nam = (l, ...m) => m.map((x) => ({ tuile: [], saisies: S(l, x.map((n) => na({}, 0, n))) }));
const trm = (l, ...g) => g.map((x) => ({ gagnant: x, saisies: S(l, [tr()]) }));
const mom = (l, ...m) => m.map((x) => ({ file: l.slice(0, x.length).map((j) => j.id), saisies: S(l, l.map((_, i) => mo(x[i] ?? null))) }));
const roisDames = [['roi', 3], ['dame', -3]], guerre = [['chevalier', 1], ['nain', -1]];
export const TABLE = quatre;
export const ETATS = {
  // L'accueil
  'accueil': ['', {}],
  'accueil-plein': ['', { skull: P('skull', quatre, skBase, { actif: 'j0', phase: 'paris', cartes: 7, saisies: S(quatre, [sk(null, null)]) }), flip: P('flip', quatre, [], { actif: 'j0', saisies: S(quatre, [f(null, ['3'])]) }), nains: P('nains', quatre, [], { actif: 'j0', phase: 'tuile', tuile: [['roi', 3]], saisies: S(quatre, [{ n: {}, carte: 0, force: null }]) }), molkky: P('molkky', quatre, [], { actif: 'j1', file: ['j0'], saisies: S(quatre, [{ n: 8 }, { n: null }]) }) }],
  // Skull King
  'skull-lancer': ['skull', {}],
  'skull-lancer-ext': ['skull', {}, { skull: { version: 'extension' } }],
  'skull-attente': ['skull/manche', { skull: P('skull', quatre, skBase.slice(0, 1), { actif: 'j0', phase: 'plis', cartes: 2, saisies: S(quatre, [sk(1, null), sk(0, null), sk(2, null), sk(1, null)]) }) }],
  'skull-tenu': ['skull/manche', { skull: P('skull', quatre, skBase.slice(0, 1), { actif: 'j0', phase: 'plis', cartes: 2, saisies: S(quatre, [sk(1, 1), sk(0, null), sk(2, null), sk(1, null)]) }) }],
  'skull-encours': ['skull', { skull: P('skull', quatre, skBase, { actif: 'j0', phase: 'paris', cartes: 7, saisies: S(quatre, [sk(3, null), sk(null, null)]) }) }],
  'skull-paris': ['skull/manche', { skull: P('skull', quatre, skBase, { actif: 'j2', phase: 'paris', cartes: 7, saisies: S(quatre, [sk(3, null), sk(0, null), sk(null, null), sk(null, null)]) }) }],
  'skull-paris9': ['skull/manche', { skull: P('skull', neuf, skm(neuf, ...Array(9).fill([sk(1, 1)])), { actif: 'j4', phase: 'paris', cartes: 10, saisies: S(neuf, [sk(3, null), sk(0, null), sk(1, null), sk(2, null), sk(null, null)]) }, { version: 'extension' }) }],
  'skull-plis': ['skull/manche', { skull: P('skull', quatre, skBase, { actif: 'j0', phase: 'plis', cartes: 7, saisies: S(quatre, [sk(3, 3, { pirate: 1 }), sk(0, null), sk(2, null), sk(1, null)]) }) }],
  'skull-harry0': ['skull/manche', { skull: P('skull', quatre, skBase, { actif: 'j1', phase: 'plis', cartes: 7, saisies: S(quatre, [sk(3, 3, { pirate: 1 }), sk(2, 3), sk(2, null), sk(1, null)]) }) }],
  'skull-harry1': ['skull/manche', { skull: P('skull', quatre, skBase, { actif: 'j1', phase: 'plis', cartes: 7, saisies: S(quatre, [sk(3, 3, { pirate: 1 }), { ...sk(2, 3, { c14: 1 }), harry: 1 }, sk(2, null), sk(1, null)]) }) }],
  'skull-harryext': ['skull/manche', { skull: P('skull', quatre, skBase, { actif: 'j1', phase: 'plis', cartes: 7, saisies: S(quatre, [sk(3, 3, { pirate: 1 }), { ...sk(2, 3, { c14: 1 }), harry: 1 }, sk(2, null), sk(1, null)]) }, { version: 'extension' }) }],
  'skull-harry00': ['skull/manche', { skull: P('skull', quatre, skBase, { actif: 'j1', phase: 'plis', cartes: 7, saisies: S(quatre, [sk(3, 3, { pirate: 1 }), sk(0, 0), sk(2, null), sk(1, null)]) }) }],
  'skull-rate': ['skull/manche', { skull: P('skull', quatre, skBase, { actif: 'j1', phase: 'plis', cartes: 7, saisies: S(quatre, [sk(3, 3, { pirate: 1 }), sk(0, 2), sk(2, null), sk(1, null)]) }) }],
  'skull-plis10ext': ['skull/manche', { skull: P('skull', neuf, skm(neuf, ...Array(9).fill([sk(1, 1)])), { actif: 'j4', phase: 'plis', cartes: 10, saisies: S(neuf, [sk(3, 3), sk(0, 0), sk(1, 1), sk(2, 2), sk(4, 4, { pirate: 2, second: 1, monstre: 2, sept: 1 }), sk(1, null)]) }, { version: 'extension' }) }],
  'skull-corriger': ['skull/manche/2', { skull: P('skull', quatre, skBase, { actif: 'j0', phase: 'paris', cartes: 7, saisies: S(quatre, [sk(null, null)]) }) }],
  'skull-harrycor': ['skull/manche/1', { skull: P('skull', quatre, [{ cartes: 2, saisies: S(quatre, [{ ...sk(1, 2), harry: 1 }, sk(0, 0), sk(0, 0), sk(1, 0)]) }], { actif: 'j0', phase: 'paris', cartes: 2, saisies: S(quatre, [sk(null, null)]) }) }],
  'skull-boulet0': ['skull/manche', { skull: P('skull', quatre, skBase, { actif: 'j0', phase: 'plis', cartes: 7, saisies: S(quatre, [sk(3, 2, { c14: 1 }), sk(0, null), sk(2, null), sk(1, null)]) }, { comptage: 'rascal' }) }],
  'skull-boulet1': ['skull/manche', { skull: P('skull', quatre, skBase, { actif: 'j1', phase: 'plis', cartes: 7, saisies: S(quatre, [sk(3, 2, { c14: 1 }), { ...sk(2, 3, { pirate: 1 }), harry: 1, boulet: true }, sk(2, null), sk(1, null)]) }, { comptage: 'rascal', version: 'extension' }) }],
  'skull-bouletrate': ['skull/manche', { skull: P('skull', quatre, skBase, { actif: 'j1', phase: 'plis', cartes: 7, saisies: S(quatre, [sk(3, 2, { c14: 1 }), { ...sk(2, 3), boulet: true }, sk(2, null), sk(1, null)]) }, { comptage: 'rascal' }) }],
  'skull-bouletcor': ['skull/manche/2', { skull: P('skull', quatre, skBase, { actif: 'j0', phase: 'paris', cartes: 7, saisies: S(quatre, [sk(null, null)]) }, { comptage: 'rascal' }) }],
  'skull-reglesrascal': ['skull/regles', {}, { skull: { comptage: 'rascal' } }],
  'skull-scores': ['skull/classement', { skull: P('skull', quatre, skBase, { actif: 'j0', phase: 'paris', cartes: 7, saisies: S(quatre, [sk(null, null)]) }) }],
  'skull-fin': ['skull/classement', { skull: P('skull', quatre, [...skBase, ...skm(quatre, ...Array(4).fill([sk(2, 2), sk(2, 1), sk(1, 1), sk(2, 0)]))], null) }],
  'skull-regles': ['skull/regles', {}],
  // Uno
  'uno-lancer': ['uno', {}],
  'uno-qui': ['uno/manche', { uno: P('uno', quatre, [], { actif: 'j0', gagnant: null, saisies: S(quatre, [u(null)]) }) }],
  'uno-compter': ['uno/manche', { uno: P('uno', quatre, [{ gagnant: 'j1', saisies: S(quatre, [u(null), u(85), u(null), u(null)]) }], { actif: 'j0', gagnant: 'j0', saisies: S(quatre, [u(null, ['9', '8', 'inversion', 'plus2', 'plus4']), u(null)]) }) }],
  'uno-chacun': ['uno/manche', { uno: P('uno', quatre, [], { actif: 'j1', gagnant: 'j0', saisies: S(quatre, [u(null), u(null, ['9', 'joker', 'special']), u(null)]) }, { comptage: 'chacun' }) }],
  'uno-lourd': ['uno/manche', { uno: P('uno', quatre, [], { actif: 'j0', gagnant: 'j0', saisies: S(quatre, [u(null, ['9', '9', 'joker', 'special', 'plus4', 'plus4', '8', '2', '2']), u(null)]) }) }],
  'uno-scores': ['uno/classement', { uno: P('uno', quatre, [['j0', 120], ['j1', 210], ['j0', 90], ['j2', 45]].map(([g, n]) => ({ gagnant: g, saisies: S(quatre, quatre.map((j) => (j.id === g ? u(n) : u(null)))) })), { actif: 'j0', gagnant: null, saisies: S(quatre, [u(null)]) }) }],
  'uno-fin': ['uno/classement', { uno: P('uno', quatre, [['j0', 220], ['j1', 310], ['j0', 300], ['j2', 245], ['j3', 180]].map(([g, n]) => ({ gagnant: g, saisies: S(quatre, quatre.map((j) => (j.id === g ? u(n) : u(null)))) })), null) }],
  'uno-regles': ['uno/regles', {}],
  // 6 qui prend
  'six-lancer': ['six', {}],
  'six-compter': ['six/manche', { six: P('six', quatre, six(quatre, [10, 4, 20, 8], [28, 11, 12, 30]), { actif: 'j0', saisies: S(quatre, [{ tetes: 14 }, { tetes: null }]) }) }],
  'six-scores': ['six/classement', { six: P('six', quatre, six(quatre, [10, 4, 20, 8], [18, 11, 12, 30]), { actif: 'j0', saisies: S(quatre, [{ tetes: null }]) }) }],
  'six-fin': ['six/classement', { six: P('six', quatre, six(quatre, [11, 25, 20, 38], [20, 20, 32, 30]), null) }],
  'six-regles': ['six/regles', {}],
  // Flip 7
  'flip-lancer': ['flip', {}],
  'flip-compter': ['flip/manche', { flip: P('flip', quatre, [], { actif: 'j0', saisies: S(quatre, [f(null, ['3', '5', '8', '9', '11', '12'], ['+4']), f(null)]) }) }],
  'flip-saute': ['flip/manche', { flip: P('flip', quatre, [], { actif: 'j1', saisies: S(quatre, [f(null, ['3', '5', '8', '9', '11', '12'], ['+4']), f(null, ['4', '5'], [], true), f(null)]) }) }],
  'flip-scores': ['flip/classement', { flip: P('flip', quatre, [{ saisies: S(quatre, [f(52), f(0), f(43), f(96)]) }, { saisies: S(quatre, [f(60), f(68), f(0), f(0)]) }], { actif: 'j0', saisies: S(quatre, [f(null)]) }) }],
  'flip-fin': ['flip/classement', { flip: P('flip', quatre, [{ saisies: S(quatre, [f(152), f(100), f(43), f(96)]) }, { saisies: S(quatre, [f(60), f(68), f(100), f(0)]) }], null) }],
  'flip-regles': ['flip/regles', {}],
  // Flip 7 Vengeance
  'veng-lancer': ['veng', {}],
  'flip-rien': ['flip/manche', { flip: P('flip', quatre, [], { actif: 'j1', saisies: S(quatre, [f(null, ['3', '5'], []), { ...f(null), force: 0 }, f(null)]) }) }],
  'flip-vide': ['flip/manche', { flip: P('flip', quatre, [], { actif: 'j0', saisies: S(quatre, [f(null)]) }) }],
  'veng-rien': ['veng/manche', { veng: P('veng', quatre, [], { actif: 'j0', saisies: S(quatre, [{ ...v(null), force: 0 }, v(null)]) }) }],
  'veng-compter': ['veng/manche', { veng: P('veng', quatre, [], { actif: 'j0', saisies: S(quatre, [v(null, ['4', '6', '9', '12', '13', '13b'], ['÷2', '−4']), v(null)]) }) }],
  'veng-pitie': ['veng/manche', { veng: P('veng', quatre, [], { actif: 'j0', saisies: S(quatre, [{ ...v(null, ['4', '6', '9', '12', '13', '13b', '1'], ['−4']), cible: 'j2' }, v(null)]) }, { mode: 'sanspitie' }) }],
  'veng-scores': ['veng/classement', { veng: P('veng', quatre, [{ saisies: S(quatre, [v(52), v(0), v(43), v(96)]) }, { saisies: S(quatre, [v(60), v(68), v(0), v(0)]) }], { actif: 'j0', saisies: S(quatre, [v(null)]) }) }],
  'veng-fin': ['veng/classement', { veng: P('veng', quatre, [{ saisies: S(quatre, [v(104), v(100), v(43), v(37)]) }, { saisies: S(quatre, [v(100), v(51), v(75), v(0)]) }], null) }],
  'veng-regles': ['veng/regles', {}],
  // Skyjo
  'skyjo-lancer': ['skyjo', {}],
  'skyjo-lancer-ext': ['skyjo', {}, { skyjo: { version: 'extension' } }],
  'skyjo-qui': ['skyjo/manche', { skyjo: P('skyjo', quatre, [], { actif: 'j0', gagnant: null, saisies: S(quatre, [sj('')]) }) }],
  'skyjo-cartes': ['skyjo/manche', { skyjo: P('skyjo', quatre, [], { actif: 'j0', gagnant: 'j0', saisies: S(quatre, [sj('-2 0 5 9 12 3 3'), sj('')]) }) }],
  'skyjo-ext': ['skyjo/manche', { skyjo: P('skyjo', quatre, [], { actif: 'j1', gagnant: 'j0', saisies: S(quatre, [sj('5 9 4'), sj('-4 13 * 9 12 3 3 1 0 0 7 7'), sj('')]) }, { version: 'extension' }) }],
  'skyjo-total': ['skyjo/manche', { skyjo: P('skyjo', quatre, [], { actif: 'j0', gagnant: 'j0', saisies: S(quatre, [sj('', 24), sj('', 24), sj('')]) }) }],
  'skyjo-corriger': ['skyjo/manche/1', { skyjo: P('skyjo', quatre, [{ gagnant: 'j0', saisies: S(quatre, [sj('-2 0 5'), sj('9 9 4 2 1 0'), sj('', 31), sj('12 11 3')]) }, ...sjm(quatre, ['j1', 12, 4, 40, 1])], { actif: 'j0', gagnant: null, saisies: S(quatre, [sj('')]) }) }],
  'skyjo-scores': ['skyjo/classement', { skyjo: P('skyjo', quatre, sjm(quatre, ['j0', 10, 24, 10, -3], ['j1', 12, 4, 40, 1]), { actif: 'j0', gagnant: null, saisies: S(quatre, [sj('')]) }) }],
  'skyjo-fin': ['skyjo/classement', { skyjo: P('skyjo', quatre, sjm(quatre, ['j0', 10, 24, 10, 33], ['j1', 12, 4, 40, 20], ['j1', 9, 40, 31, 52]), null) }],
  'skyjo-regles': ['skyjo/regles', {}],
  'skyjo-regles-ext': ['skyjo/regles', {}, { skyjo: { version: 'extension' } }],
  // Le Roi des Nains
  'nains-lancer': ['nains', {}],
  'nains-tuile': ['nains/manche', { nains: P('nains', quatre, [], { actif: 'j0', phase: 'tuile', tuile: [], saisies: S(quatre, [na({})]) }) }],
  'nains-tuile2': ['nains/manche', { nains: P('nains', quatre, nam(quatre, [3, 4, 5, 1]), { actif: 'j0', phase: 'tuile', tuile: guerre, saisies: S(quatre, [na({})]) }) }],
  'nains-compter': ['nains/manche', { nains: P('nains', trois, nam(trois, [3, 4, 5], [1, 1, 1]), { actif: 'j2', phase: 'plis', tuile: guerre, saisies: S(trois, [na({ chevalier: 5, nain: 2 }), na({ chevalier: 4, nain: 6 }), na({ chevalier: 4 }, 3)]) }) }],
  'nains-rois': ['nains/manche', { nains: P('nains', quatre, nam(quatre, [3, 4, 5, 1]), { actif: 'j0', phase: 'plis', tuile: roisDames, saisies: S(quatre, [na({ roi: 2, dame: 1 }, 3), na({})]) }) }],
  'nains-direct': ['nains/manche', { nains: P('nains', quatre, nam(quatre, [3, 4, 5, 1]), { actif: 'j0', phase: 'plis', tuile: [], saisies: S(quatre, [na({}, 0, -6), na({})]) }) }],
  'nains-corriger': ['nains/manche/1', { nains: P('nains', quatre, [{ tuile: roisDames, saisies: S(quatre, [na({ roi: 2, dame: 1 }, 3), na({ roi: 1, dame: 0 }), na({ roi: 0, dame: 2 }), na({ roi: 0, dame: 0 }, -2)]) }, ...nam(quatre, [3, 4, 5, 1])], { actif: 'j0', phase: 'tuile', tuile: [], saisies: S(quatre, [na({})]) }) }],
  'nains-scores': ['nains/classement', { nains: P('nains', cinq, nam(cinq, [3, 4, 5, 1, 0], [-2, 6, 1, 0, 3]), { actif: 'j0', phase: 'tuile', tuile: [], saisies: S(cinq, [na({})]) }) }],
  'nains-fin': ['nains/classement', { nains: P('nains', quatre, nam(quatre, [3, 4, 5, 1], [2, 6, 1, 0], [9, -4, 0, 2], [3, 3, 3, 1], [7, 0, 0, 0], [3, 6, 1, 1], [0, 1, 2, 3]), null) }],
  'nains-regles': ['nains/regles', {}],
  // Trio
  'trio-lancer': ['trio', {}],
  'trio-qui': ['trio/manche', { trio: P('trio', quatre, [], { actif: 'j0', gagnant: null, saisies: S(quatre, [tr()]) }) }],
  'trio-qui6': ['trio/manche', { trio: P('trio', six6, [], { actif: 'j0', gagnant: 'j1', saisies: S(six6, [tr()]) }) }],
  'trio-trios': ['trio/manche', { trio: P('trio', quatre, [], { actif: 'j0', gagnant: null, saisies: S(quatre, [tr(4, 9), tr(1), tr(), tr()]) }, { mode: 'picante' }) }],
  'trio-trios6': ['trio/manche', { trio: P('trio', six6, [], { actif: 'j0', gagnant: null, saisies: S(six6, [tr(4, 9), tr(1, 12), tr(), tr(3), tr(), tr()]) }) }],
  'trio-equipes': ['trio/manche', { trio: P('trio', six6, [], { actif: 'j0', gagnant: null, saisies: S(six6, [tr(4, 9), tr(1, 12), tr(), tr(), tr(), tr(5)]) }, { equipes: true }) }],
  'trio-corriger': ['trio/manche/2', { trio: P('trio', quatre, trm(quatre, 'j0', 'j0', 'j1'), { actif: 'j0', gagnant: null, saisies: S(quatre, [tr()]) }) }],
  'trio-scores': ['trio/classement', { trio: P('trio', quatre, trm(quatre, 'j0', 'j0', 'j1'), { actif: 'j0', gagnant: null, saisies: S(quatre, [tr()]) }) }],
  'trio-fin': ['trio/classement', { trio: P('trio', quatre, trm(quatre, 'j0', 'j0', 'j1', 'j0'), null, {}, { arretee: true }) }],
  'trio-regles': ['trio/regles', {}],
  // Mölkky
  'molkky-lancer': ['molkky', {}],
  'molkky-jeu': ['molkky/manche', { molkky: P('molkky', quatre, mom(quatre, [12, 0, 7, 6], [11, 0, 4, 0], [10, 3, 8, 0]), { actif: 'j1', file: ['j0'], saisies: S(quatre, [mo(8), mo(null)]) }) }],
  'molkky-fin50': ['molkky/manche', { molkky: P('molkky', quatre, mom(quatre, [12, 0, 7, 6], [11, 0, 4, 0], [10, 0, 8, 0], [10, 0, 8, 0]), { actif: 'j0', file: [], saisies: S(quatre, [mo(null)]) }) }],
  'molkky-une': ['molkky/manche', { molkky: P('molkky', quatre, mom(quatre, [12, 0, 7, 6], [11, 0, 4, 0], [10, 3, 8, 0]), { actif: 'j1', file: ['j0'], q: [7], saisies: S(quatre, [mo(8), mo(null)]) }) }],
  'molkky-trois': ['molkky/manche', { molkky: P('molkky', quatre, mom(quatre, [12, 0, 7, 6], [11, 0, 4, 0], [10, 3, 8, 0]), { actif: 'j1', file: ['j0'], q: [5, 11, 3], saisies: S(quatre, [mo(8), mo(null)]) }) }],
  'molkky-douze': ['molkky/manche', { molkky: P('molkky', quatre, [], { actif: 'j0', file: [], q: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], saisies: S(quatre, [mo(null)]) }) }],
  'molkky-pile': ['molkky/manche', { molkky: P('molkky', quatre, mom(quatre, [12, 0, 7, 6], [11, 0, 4, 0], [10, 0, 8, 0], [10, 0, 8, 0]), { actif: 'j0', file: [], q: [7], saisies: S(quatre, [mo(null)]) }) }],
  'molkky-trop': ['molkky/manche', { molkky: P('molkky', quatre, mom(quatre, [12, 0, 7, 6], [11, 0, 4, 0], [10, 0, 8, 0], [10, 0, 8, 0]), { actif: 'j0', file: [], q: [8], saisies: S(quatre, [mo(null)]) }) }],
  'molkky-debut': ['molkky/manche', { molkky: P('molkky', quatre, [], { actif: 'j0', file: [], saisies: S(quatre, [mo(null)]) }) }],
  'molkky-corriger3': ['molkky/manche/1', { molkky: P('molkky', quatre, [{ saisies: { j0: { n: 3, q: [4, 9, 12] }, j1: { n: 0, q: [] }, j2: { n: 7, q: [7] }, j3: { n: 6 } }, file: ['j0', 'j1', 'j2', 'j3'] }], { actif: 'j0', file: [], saisies: S(quatre, [mo(null)]) }) }],
  'molkky-corriger': ['molkky/manche/2', { molkky: P('molkky', quatre, mom(quatre, [12, 0, 7, 6], [11, 0, 4, 0]), { actif: 'j0', file: [], saisies: S(quatre, [mo(null)]) }) }],
  'molkky-scores': ['molkky/classement', { molkky: P('molkky', quatre, mom(quatre, [12, 0, 7, 6], [11, 0, 4, 0], [10, 0, 8, 0]), { actif: 'j0', file: [], saisies: S(quatre, [mo(null)]) }) }],
  'molkky-fin': ['molkky/classement', { molkky: P('molkky', quatre, mom(quatre, [12, 0, 7, 6], [11, 0, 4, 0], [12, 0, 8, 0], [12, 0, 12, 7], [3]), null) }],
  'molkky-regles': ['molkky/regles', {}],
};
