// Les décors de Skyjo, du Roi des Nains, de Trio et du Mölkky, dessinés pour l'app.
// Même principe que dans dessins.js : des morceaux de SVG, empilés en calques.

const t = (x, y, s, d, r = '') => `<g transform="translate(${x} ${y}) scale(${s})${r}">${d}</g>`;
const rond = (x, y, r, c, o = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${o}/>`;
const tirer = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

/* ---------- Skyjo : des cartes dans le ciel ---------- */

export const NUIT = '#10204F';
export const signe = (v) => String(v).replace('-', '−');
// La couleur suit la valeur, comme sur les vraies cartes : plus c'est chaud, plus c'est cher.
export const teinteSkyjo = (v) => { const n = v === 'etoile' ? 99 : +v; return n === 99 ? ['#6C3BD1', '#fff'] : n < -2 ? ['#111A5E', '#fff'] : n < 0 ? ['#3437A8', '#fff'] : n === 0 ? ['#7FD4F5', NUIT] : n < 5 ? ['#1F8A43', '#fff'] : n < 9 ? ['#FFC61A', NUIT] : n < 13 ? ['#D8322B', '#fff'] : ['#7D1238', '#fff']; };
export const ETOILE = 'M50 14L61 41L90 43L68 62L75 91L50 75L25 91L32 62L10 43L39 41Z';

const fondCarte = (c) => `<rect y="5" width="100" height="140" rx="14" fill="${NUIT}" opacity=".3"/><rect width="100" height="140" rx="14" fill="#fff"/><rect x="6" y="6" width="88" height="128" rx="9" fill="${c}"/>`;
export function faceSkyjo(v) {
  const [c, e] = teinteSkyjo(v), x = signe(v);
  const milieu = v === 'etoile' ? `<path d="${ETOILE}" transform="translate(4 16) scale(.92)" fill="#FFD21F"/>` : `<text x="50" y="${x.length > 1 ? 88 : 92}" text-anchor="middle" font-family="Titan One, Arial, sans-serif" font-size="${x.length > 1 ? 52 : 66}" fill="${e}">${x}</text>`;
  return `${fondCarte(c)}<path d="M6 52L94 14V44L6 82Z" fill="#fff" opacity=".2"/><path d="M6 104L94 66V80L6 118Z" fill="#fff" opacity=".13"/>${milieu}`;
}
const DOS = `${fondCarte(NUIT)}<path d="M50 32L76 70H50Z" fill="#FFC61A"/><path d="M76 70L50 108V70Z" fill="#D8322B"/><path d="M50 108L24 70H50Z" fill="#1F8A43"/><path d="M24 70L50 32V70Z" fill="#7FD4F5"/>`;
const carteSkyjo = (v, x, y, w, r = 0) => t(x, y, w / 100, v ? faceSkyjo(v) : DOS, ` rotate(${r} 50 70)`);
const nuages = (y, c, bas) => `<path d="M-20 ${bas}V${y + 8}A34 34 0 0 1 30 ${y - 14}A46 46 0 0 1 110 ${y - 26}A40 40 0 0 1 176 ${y - 8}A52 52 0 0 1 268 ${y - 20}A38 38 0 0 1 330 ${y - 8}A42 42 0 0 1 410 ${y + 4}V${bas}Z" fill="${c}"/>`;
const ciel = (x, y, k = 1) => rond(x, y, 330 * k, '#2A6CE0') + rond(x, y, 236 * k, '#4583EC') + rond(x, y, 146 * k, '#6C9FF4');
const colonne = (l, x, y, w, r) => l.map((v, i) => carteSkyjo(v, x, y + i * w * 1.52, w, r)).join('');
const astre = (x, y, s, i) => `<g class="astre" style="transition-delay:${i * 0.07}s">${t(x, y, s, `<path d="${ETOILE}" fill="#FFD21F" stroke="#fff" stroke-width="7" stroke-linejoin="round" paint-order="stroke"/>`)}</g>`;

/* ---------- Le Roi des Nains : une barbe qui descend jusqu'en bas ---------- */

export const PEUPLES = { chevalier: ['#2A66B0', '#fff'], nain: ['#2F7D32', '#fff'], gobelin: ['#C22A22', '#fff'] };
const FORMES = { chevalier: 'M2 2H22V12C22 19 17 23 12 25C7 23 2 19 2 12Z', nain: 'M12 1A12 12 0 1 1 11.9 1Z', gobelin: 'M4 2H20Q23 2 23 5V21Q23 24 20 24H4Q1 24 1 21V5Q1 2 4 2Z' };
export const blason = (q) => `<path d="${FORMES[q]}" fill="${PEUPLES[q][0]}" stroke="#fff" stroke-width="2"/>`;
const OR = '#F2B632', OR2 = '#CF8E1A', POIL = '#F4E9D6', OMBRE = '#DCCBAE', PEAU = '#EBA97D';
export const COURONNE = `<path d="M12 108L0 20L44 58L68 0L103 50L138 0L162 58L206 20L194 108Z" fill="${OR}"/><path d="M103 50L138 0L162 58L206 20L194 108H103Z" fill="${OR2}" opacity=".45"/>${[[0, 16], [68, -4], [138, -4], [206, 16]].map(([x, y]) => rond(x, y, 10, '#FFD777')).join('')}<path d="M12 104H194L191 128Q103 146 15 128Z" fill="#E0A024"/>`;
const LONGUE = 'M104 206C74 290 34 380 -40 470H430C356 380 316 290 286 206Z', COURTE = 'M104 206C78 290 74 352 110 392Q195 452 280 392C316 352 312 290 286 206Z';
const roi = (barbe, tresse) => `
  <path d="${barbe}" fill="${POIL}"/>
  <path d="M108 208Q195 246 282 208L288 292Q250 336 195 336T102 292Z" fill="${PEAU}"/>
  <ellipse cx="138" cy="300" rx="26" ry="17" fill="#E58A68"/><ellipse cx="252" cy="300" rx="26" ry="17" fill="#E58A68"/>
  ${rond(154, 274, 7, '#2E120E')}${rond(236, 274, 7, '#2E120E')}
  <path d="M110 268C124 236 164 234 184 262C160 252 138 256 120 278Z M280 268C266 236 226 234 206 262C230 252 252 256 270 278Z" fill="#FFFDF6"/>
  <path d="M172 350Q195 372 218 350Q195 358 172 350Z" fill="#7A2A20"/>
  <path d="M195 318C166 300 126 310 102 338C84 358 62 352 52 334C50 378 104 398 146 374C172 360 188 346 195 334C202 346 218 360 244 374C286 398 340 378 338 334C328 352 306 358 288 338C264 310 224 300 195 318Z" fill="#FFFDF6"/>
  <ellipse cx="195" cy="298" rx="33" ry="27" fill="#DC8A60"/><ellipse cx="184" cy="288" rx="10" ry="7" fill="#F0B594"/>
  ${tresse ? `${['M150 396C142 424 122 448 100 474', 'M240 396C248 424 268 448 290 474', 'M92 392C82 420 62 446 38 470', 'M298 392C308 420 328 446 352 470'].map((d) => `<path d="${d}" fill="none" stroke="${OMBRE}" stroke-width="6" stroke-linecap="round"/>`).join('')}
  <path d="M174 384C166 404 224 414 216 434S166 452 176 474M216 384C224 404 166 414 174 434S224 452 214 474" fill="none" stroke="${OMBRE}" stroke-width="7" stroke-linecap="round"/>` : ''}`;
const chef = t(92, 96, 1, COURONNE) + t(132, 198, 1, blason('chevalier')) + t(181, 205, 1.15, blason('nain')) + t(234, 198, 1, blason('gobelin'));

/* ---------- Trio : trois mariachis identiques ---------- */

const FETE = ['#FFC61A', '#21B8AE', '#F47B20', '#6DBE45', '#E5257F', '#3C8FD9'];
const NUMEROS = ['#E5257F', '#D9570B', '#2774BF', '#1B8347', '#C6216B', '#3B8524', '#FFC61A', '#7A35B8', '#B01E55', '#C74A12', '#327A2F', '#0F7B73'];
export const teinteTrio = (n) => `--c:${NUMEROS[(n - 1) % 12]};--e:${n === 7 ? '#3A0A33' : '#fff'}`; // le 7 est en or : son trio gagne à lui seul
const fleur = (x, y, r, c, k = 8) => tirer(k, (i) => `<circle cx="${(x + r * 0.72 * Math.cos((i * 2 * Math.PI) / k)).toFixed(1)}" cy="${(y + r * 0.72 * Math.sin((i * 2 * Math.PI) / k)).toFixed(1)}" r="${(r * 0.42).toFixed(1)}" fill="${c}"/>`) + rond(x, y, r * 0.62, c);
const mariachi = (c, c2, noir = '#2B0B2E') => `
  <path d="M46 96C34 152 54 178 70 186V206Q70 220 84 220H116Q130 220 130 206V186C146 178 166 152 154 96Q100 116 46 96Z" fill="#FFF6E5"/>
  ${fleur(74, 136, 25, c2)}${fleur(126, 136, 25, c2)}${rond(74, 136, 15, noir)}${rond(126, 136, 15, noir)}${rond(79, 131, 4, '#fff')}${rond(131, 131, 4, '#fff')}
  <path d="M100 156C95 150 89 158 94 166L100 172L106 166C111 158 105 150 100 156Z" fill="${noir}"/>
  <path d="M80 200H120M88 193V207M96 193V207M104 193V207M112 193V207" stroke="${noir}" stroke-width="3" stroke-linecap="round"/>
  <path d="M100 178C86 168 66 172 56 188C74 194 92 192 100 186C108 192 126 194 144 188C134 172 114 168 100 178Z" fill="${noir}"/>
  <path d="M100 110L106 118L100 126L94 118Z" fill="${c}"/>${rond(86, 113, 3, c2)}${rond(114, 113, 3, c2)}
  <ellipse cx="100" cy="82" rx="108" ry="27" fill="${c}"/><ellipse cx="100" cy="76" rx="90" ry="18" fill="#000" opacity=".16"/>
  <path d="M58 76C58 34 74 4 100 4S142 34 142 76Q100 92 58 76Z" fill="${c}"/><path d="M58 76Q57 66 59 56Q100 72 141 56Q143 66 142 76Q100 92 58 76Z" fill="${c2}"/>
  ${[-1, 1].map((k) => [20, 48, 76, 98].map((d) => rond(100 + k * d, 82 + 25 * Math.sqrt(1 - (d / 108) ** 2) - 1, 5, c2)).join('')).join('')}`;
const fanion = (x, y, c, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 0H52V40L45.500 48L39 40L32.500 48L26 40L19.500 48L13 40L6.500 48L0 40Z" fill="${c}"/><path d="M26 7L32 16L26 25L20 16Z M10 9L14 16L10 23L6 16Z M42 9L46 16L42 23L38 16Z M17 30H35V34H17Z" fill="#7A1468" opacity=".55"/></g>`;
const guirlande = (y) => `<path d="M-10 ${y}Q195 ${y + 40} 400 ${y}" fill="none" stroke="#FFF6E5" stroke-width="3"/>` + [-4, 53, 110, 167, 224, 281, 338].map((x, i) => fanion(x, y + 20 - ((x + 26 - 195) / 205) ** 2 * 20, FETE[i % 6], -((x + 26 - 195) / 205) * -11)).join('');
const cactus = (x, y, s) => t(x, y, s, `<path d="M30 160V34Q30 8 50 8T70 34V160Z" fill="#2F9E57"/><path d="M36 96H22Q4 96 4 76V60Q4 50 13 50T22 60V74Q22 78 28 78H36Z M64 118H80Q98 118 98 98V74Q98 64 89 64T80 74V94Q80 100 74 100H64Z" fill="#2F9E57"/><path d="M44 30V150M56 30V150" stroke="#237A43" stroke-width="4" stroke-linecap="round"/>${fleur(50, 10, 12, '#E5257F', 6)}`);
const dentelle = (y, c, bas) => `<path d="M0 ${bas}V${y}${tirer(13, (i) => `Q${i * 30 + 15} ${y - 26} ${i * 30 + 30} ${y}`)}V${bas}Z" fill="${c}"/>`;

/* ---------- Mölkky : un soir d'été en Finlande ---------- */

const BOIS = '#EBC58C', BOIS2 = '#CF9F5C', CLAIR = '#FBE8C6', BRULE = '#3A2110';
// Une quille de face : le biseau tourné vers la personne qui lance porte le numéro.
export const quille = (n, { c = BOIS, face = CLAIR, encre = BRULE, ombre = true } = {}) => `${ombre ? '<ellipse cx="32" cy="92" rx="32" ry="7" fill="#1E3A12" opacity=".28"/>' : ''}<path d="M2 32V86Q30 98 58 86V32Z" fill="${c}"/><path d="M44 32V91Q52 89 58 86V32Z" fill="${BOIS2}"/><path d="M12 62V84M22 66V88M34 64V86" stroke="${BOIS2}" stroke-width="1.600" stroke-linecap="round" opacity=".7"/>${rond(30, 31, 29, BOIS2)}${rond(30, 30, 28, face)}${n == null ? '' : `<text x="30" y="${String(n).length > 1 ? 39 : 41}" text-anchor="middle" font-family="Alfa Slab One, Georgia, serif" font-size="${String(n).length > 1 ? 26 : 31}" fill="${encre}">${n}</text>`}`;
export const RANGS_MOLKKY = [[7, 9, 8], [5, 11, 12, 6], [3, 10, 4], [1, 2]]; // la mise en place officielle, du fond vers la ligne de lancer
const jeuDeQuilles = (x, y, s) => RANGS_MOLKKY.map((l, r) => l.map((n, i) => { const k = s * (0.84 + r * 0.08), pas = 68 * k; return t(x + (i - (l.length - 1) / 2) * pas - 30 * k, y + r * 41 * s, k, quille(n)); }).join('')).join('');
const baton = (x, y, s, r) => t(x, y, s, `<rect width="150" height="42" rx="12" fill="${BOIS}"/><path d="M0 28H150V30Q150 42 138 42H12Q0 42 0 30Z" fill="${BOIS2}"/><ellipse cx="142" cy="21" rx="9" ry="21" fill="${CLAIR}"/><path d="M20 12H70M34 20H110" stroke="${BOIS2}" stroke-width="2" stroke-linecap="round"/>`, ` rotate(${r})`);
const sapins = (y, h, c, n = 15) => `<path d="M0 ${y}${tirer(n, (i) => { const w = 390 / n, x = i * w, k = h * (0.7 + 0.3 * ((i * 7) % 5) / 4); return `L${(x + w / 2).toFixed(0)} ${(y - k).toFixed(0)}L${(x + w).toFixed(0)} ${y}`; })}Z" fill="${c}"/>`;
const bouleau = (x, l, bas) => `<ellipse cx="${x + l / 2}" cy="${bas}" rx="${l}" ry="6" fill="#1E3A12" opacity=".25"/><path d="M${x} ${bas}V-240H${x + l}V${bas}Z" fill="#FDFBF5"/>${[-196, -140, -84, -30, 26, 82, 138, 194, 250, 300].map((y, i) => `<path d="M${x + (i % 2 ? l - 10 : 0)} ${y}h10" stroke="#2C2C2C" stroke-width="5"/>`).join('')}`;
const feuillage = (l) => l.map(([x, y, r, c]) => rond(x, y, r, c)).join('');
const chalet = (x, y, s) => t(x, y, s, `<path d="M0 30H90V74H0Z" fill="#A8321F"/><path d="M-10 32L45 -6L100 32Z" fill="#3B2A22"/><path d="M0 30H5V74H0ZM85 30H90V74H85Z" fill="#fff"/><path d="M14 42H36V58H14Z M56 42H74V74H56Z" fill="#fff"/><path d="M17 45H33V55H17Z" fill="#FFD978"/><path d="M59 45H71V74H59Z" fill="#7A2215"/>`);

/* ---------- Scènes et portes ---------- */

export const SCENES = {
  skyjo: [
    ['plein', '0 -240 390 700', ciel(195, 300)],
    ['cadre', '0 62 390 390', `<g transform="rotate(-9 195 250)">${colonne([null, '-2', '4'], 42, 126, 68)}${colonne(['0', null, '11'], 120, 126, 68)}${colonne(['3', '12', null], 276, 126, 68)}</g>`],
    ['cadre', '0 62 390 390', `<g transform="rotate(-9 195 250)">${colonne(['8', '8', '8'], 198, 84, 68)}</g>`, 'flotte'],
    ['cadre', '0 62 390 390', astre(20, 84, 0.62, 0) + astre(318, 66, 0.5, 1) + astre(326, 330, 0.56, 2)],
    ['plein', '0 -240 390 700', nuages(436, '#BFD6FB', 470) + nuages(456, '#fff', 480)],
  ],
  nains: [
    ['plein', '0 -240 390 700', `<path d="M0 -240H84C96 -20 70 180 -6 300V-240Z M390 -240H306C294 -20 320 180 396 300V-240Z" fill="#4E1310"/><path d="M0 -240H40C52 -40 34 120 -6 220V-240Z M390 -240H350C338 -40 356 120 396 220V-240Z" fill="#3D0E0C"/>${rond(195, 196, 158, '#8C2C25')}${rond(195, 196, 126, '#A33A2E')}`],
    ['cadre', '0 62 390 390', roi(LONGUE, true)], // la barbe déborde des deux côtés : elle rejoint le panneau du bas
    ['cadre', '0 62 390 390', chef, 'flotte'],
  ],
  trio: [
    ['plein', '0 -240 390 700', `${rond(195, 300, 330, '#9C2289')}${rond(195, 300, 220, '#B22E9C')}${cactus(-24, 262, 1.15)}${cactus(304, 268, 1.1)}`],
    ['guirlande', '0 -52 390 300', guirlande(6)],
    ['cadre', '0 62 390 390', t(-4, 168, 0.86, mariachi('#21B8AE', '#FFC61A')) + t(222, 168, 0.86, mariachi('#F47B20', '#E5257F')) + t(75, 122, 1.2, mariachi('#E5257F', '#FFC61A'))],
    ['plein', '0 -240 390 700', dentelle(446, '#F47B20', 480) + dentelle(458, '#FFF3DC', 480)],
  ],
  molkky: [
    ['plein', '0 -240 390 700', `${rond(296, 168, 70, '#FFE07A', ' opacity=".4"')}${rond(296, 168, 50, '#FFE07A')}${sapins(258, 58, '#4E9A7C')}${sapins(262, 38, '#2F7D5F', 19)}<path d="M0 258H390V300H0Z" fill="#4FA9CF"/><path d="M50 270H120M180 280H290M320 268H360M70 286H130" stroke="#CDEBF6" stroke-width="3" stroke-linecap="round"/>${chalet(52, 212, 0.66)}<path d="M0 284C90 270 300 272 390 288V460H0Z" fill="#7FC241"/><path d="M0 350C120 320 280 326 390 356V460H0Z" fill="#6DB234"/>${bouleau(8, 22, 372)}${bouleau(364, 18, 346)}${feuillage([[10, 70, 46, '#5DA832'], [46, 40, 40, '#7FC241'], [-4, 20, 52, '#4C9428'], [384, 60, 40, '#5DA832'], [352, 30, 36, '#7FC241'], [392, 10, 46, '#4C9428'], [20, -40, 60, '#5DA832'], [380, -50, 60, '#5DA832']])}`],
    ['cadre', '0 62 390 390', jeuDeQuilles(195, 226, 1.04)],
    ['cadre', '0 62 390 390', `<path d="M84 196C100 160 126 140 160 134" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 14"/>${baton(164, 112, 0.66, 24)}`, 'flotte'],
  ],
};

// Les écrans de fin : le sujet de l'univers, posé sur le bord du panneau du bas.
export const FINS = {
  skyjo: [['plein', '0 -200 390 500', ciel(195, 150, 0.9) + astre(34, 64, 0.6, 0) + astre(300, 34, 0.5, 1) + astre(306, 156, 0.66, 2), 'large'], ['plein', '0 0 390 300', nuages(276, '#BFD6FB', 310) + nuages(294, '#fff', 320), 'devant']],
  nains: [['cadre', '0 84 390 424', `<path d="M-38 468L-110 530H500L428 468Z" fill="${POIL}"/>` + roi(LONGUE) + chef]],
  trio: [['cadre', '0 92 390 292', t(-4, 138, 0.86, mariachi('#21B8AE', '#FFC61A')) + t(222, 138, 0.86, mariachi('#F47B20', '#E5257F')) + t(75, 92, 1.2, mariachi('#E5257F', '#FFC61A'))], ['plein', '0 0 390 300', dentelle(280, '#F47B20', 310) + dentelle(292, '#FFF3DC', 310)]],
  molkky: (n) => [['plein', '0 0 390 300', `${sapins(150, 58, '#4E9A7C')}${sapins(154, 38, '#2F7D5F', 19)}<path d="M0 150H390V190H0Z" fill="#4FA9CF"/><path d="M50 162H120M180 172H290M320 160H360" stroke="#CDEBF6" stroke-width="3" stroke-linecap="round"/><path d="M0 176C90 162 300 164 390 180V310H0Z" fill="#7FC241"/><path d="M0 232C120 208 280 212 390 236V310H0Z" fill="#6DB234"/>`],
    ['cadre', '0 0 390 300', `<ellipse cx="66" cy="266" rx="46" ry="8" fill="#1E3A12" opacity=".28"/><ellipse cx="326" cy="266" rx="46" ry="8" fill="#1E3A12" opacity=".28"/><g transform="rotate(-78 92 262)">${t(66, 176, 0.9, quille(7, { ombre: false }))}</g><g transform="rotate(78 300 262)">${t(272, 176, 0.9, quille(12, { ombre: false }))}</g>${t(116, 40, 2.5, quille(n, { face: '#FFD21F' }))}`]],
};

// Les portes de l'accueil : 195 × 114, calées en haut à droite. Le titre s'écrit en bas à gauche, le fond déborde de partout.
export const ENTREES = {
  skyjo: ciel(172, 46, 0.5) + `<g transform="rotate(10 160 50)">${colonne(['0', '12', null, '3'], 120, -44, 40)}${colonne(['8', '8', '8', '5'], 164, -32, 40)}</g>`,
  nains: rond(156, 48, 84, '#8C2C25') + rond(156, 48, 64, '#A33A2E') + t(99, -16, 0.33, roi(COURTE) + chef),
  trio: rond(150, 50, 86, '#9C2289') + rond(150, 50, 58, '#B22E9C') + t(104, 2, 0.48, mariachi('#21B8AE', '#FFC61A')),
  molkky: `${rond(172, 20, 17, '#FFE07A')}<g transform="translate(-195 0)">${sapins(48, 34, '#4E9A7C')}</g><path d="M-200 48C-60 40 130 40 195 48V300H-200Z" fill="#7FC241"/><path d="M-200 84C0 70 130 70 195 84V300H-200Z" fill="#6DB234"/>${t(118, 12, 0.56, quille(7))}${t(160, 12, 0.56, quille(8))}${t(135, 26, 0.68, quille(12))}`,
};
