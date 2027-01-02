// Les décors des univers. Chaque scène est une pile de calques :
// « cadre » garde le sujet entier, « plein » remplit la largeur, les deux calés en bas.
import { html } from './preact-htm.js';
import { CRANE, NAVIRE, NAVIRE_CLAIR, TENTACULE, TAUREAU, TAUREAU_ORANGE, TAUREAU_LOIN, DEMON, tete, SENS } from './traces.js';
import { SCENES, ENTREES, FINS, COURONNE } from './decors.js';

const AR = { cadre: 'xMidYMax meet', plein: 'xMidYMax slice', droite: 'xMaxYMid meet', porte: 'xMaxYMin meet', guirlande: 'xMidYMin slice' };
export const Svg = ({ v, c, k, d }) => html`<svg class=${k} viewBox=${v} preserveAspectRatio=${AR[c] || 'xMidYMid meet'} aria-hidden="true" focusable="false" dangerouslySetInnerHTML=${{ __html: d }}></svg>`;

const t = (x, y, s, d, r = '') => `<g transform="translate(${x} ${y}) scale(${s})${r}">${d}</g>`;
const vagues = (y, c, bas) => `<path d="M0 ${y}C30 ${y - 22} 52 ${y - 22} 78 ${y}S130 ${y - 22} 156 ${y}S208 ${y - 22} 234 ${y}S286 ${y - 22} 312 ${y}S364 ${y - 22} 390 ${y}V${bas}H0Z" fill="${c}"/>`;
const rayons = (cx, cy, R, c, n) => Array.from({ length: n }, (_, i) => {
  const a = (2 * Math.PI * i) / n, b = a + Math.PI / n, p = (z) => `${(cx + R * Math.cos(z)).toFixed(0)} ${(cy + R * Math.sin(z)).toFixed(0)}`;
  return `<path d="M${cx} ${cy}L${p(a)}L${p(b)}Z" fill="${c}"/>`;
}).join('');
const flammes = (y, h, c, w = 390, n = 6) => {
  const k = w / n, f = (x) => x.toFixed(0);
  return `<path d="M0 ${y}` + Array.from({ length: n }, (_, i) => `C${f(i * k + k * 0.05)} ${f(y - h * 0.5)} ${f(i * k + k * 0.45)} ${f(y - h * 0.5)} ${f(i * k + k * (i % 2 ? 0.35 : 0.55))} ${f(y - h * (i % 2 ? 1 : 0.72))}C${f(i * k + k * 0.95)} ${f(y - h * 0.6)} ${f(i * k + k * 0.8)} ${f(y - h * 0.2)} ${f((i + 1) * k)} ${y}`).join('') + `V${y + 600}H0Z" fill="${c}"/>`;
};

/* ---------- Cartes ---------- */

const ROUGE = '#E3262E', JAUNE = '#FFCB05', VERT = '#1F9A4D', BLEU = '#1467C8', NOIR = '#141414';
export const COULEURS_UNO = [[ROUGE, '#fff'], [JAUNE, NOIR], ['#147A3B', '#fff'], [BLEU, '#fff']];
const PASSE = (c) => `<g fill="none" stroke="${c}" stroke-width="9"><circle cx="50" cy="63" r="25"/><path d="M33 80L67 46"/></g>`;
function faceUno(x, c, encre = '#fff') {
  const texte = (s, taille, y) => `<text x="49" y="${y}" text-anchor="middle" font-family="Rubik, Arial, sans-serif" font-weight="900" font-style="italic" font-size="${taille}" fill="${encre}">${s}</text>`;
  const milieu = x === 'sens' ? SENS(encre) : x === 'passe' ? PASSE(encre) : x.length === 1 ? texte(x, 80, 92) : texte(x, 54, 87);
  const bas = c === NOIR ? [ROUGE, JAUNE, VERT, BLEU].map((q, i) => `<rect x="${12 + i * 19}" y="118" width="19" height="10" fill="${q}"/>`).join('') : `<rect x="12" y="118" width="76" height="10" rx="5" fill="${encre}" opacity=".35"/>`;
  return `<rect y="4" width="100" height="140" rx="13" fill="#000" opacity=".22"/><rect width="100" height="140" rx="13" fill="#fff"/><rect x="6" y="6" width="88" height="128" rx="8" fill="${c}"/>${milieu}${bas}`;
}
const carteUno = (x, c, px, py, w, r) => t(px, py, w / 100, faceUno(x, c), ` rotate(${r} 50 70)`);
export const CARTE_UNO = {
  plus2: faceUno('+2', ROUGE), inversion: faceUno('sens', BLEU), passe: faceUno('passe', VERT),
  joker: `<rect y="4" width="100" height="140" rx="13" fill="#000" opacity=".22"/><rect width="100" height="140" rx="13" fill="#fff"/><rect x="6" y="6" width="88" height="128" rx="8" fill="${NOIR}"/><g transform="rotate(-18 50 70)"><path d="M50 30A26 40 0 0 1 76 70H50Z" fill="${JAUNE}"/><path d="M76 70A26 40 0 0 1 50 110V70Z" fill="${VERT}"/><path d="M50 110A26 40 0 0 1 24 70H50Z" fill="${BLEU}"/><path d="M24 70A26 40 0 0 1 50 30V70Z" fill="${ROUGE}"/></g>`,
  plus4: faceUno('+4', NOIR),
  special: `<rect y="4" width="100" height="140" rx="13" fill="#000" opacity=".22"/><rect width="100" height="140" rx="13" fill="#fff"/><rect x="6" y="6" width="88" height="128" rx="8" fill="${NOIR}"/><path d="M50 32L59 57L86 58L65 74L72 100L50 85L28 100L35 74L14 58L41 57Z" fill="#fff"/>${[ROUGE, JAUNE, VERT, BLEU].map((q, i) => `<rect x="${12 + i * 19}" y="118" width="19" height="10" fill="${q}"/>`).join('')}`,
};

export const ENCRES_FLIP = ['#7A3DB8', '#C2410C', '#1B6FC2', '#C81E5B', '#0B7A75', '#B45309', '#7A3DB8', '#E5336D', '#1B6FC2', '#C2410C', '#0B7A75', '#C81E5B', '#26193F'];
export function faceFlip(n, c = ENCRES_FLIP[n], b = '#FFF4DC') {
  const un = String(n).length === 1, e = 'M0 -7L2 -2L7 0L2 2L0 7L-2 2L-7 0L-2 -2Z';
  return `<rect y="4" width="100" height="140" rx="13" fill="#26193F" opacity=".28"/><rect width="100" height="140" rx="13" fill="${c}"/><rect x="6" y="6" width="88" height="128" rx="9" fill="${b}"/><rect x="12" y="12" width="76" height="116" rx="6" fill="none" stroke="${c}" stroke-width="2"/><text x="${un ? 49 : 47}" y="96" text-anchor="middle" font-family="Shrikhand, Georgia, serif" font-size="${un ? 76 : 54}" fill="${c}">${n}</text><path d="${e}" transform="translate(24 25)" fill="${c}"/><path d="${e}" transform="translate(76 115)" fill="${c}"/>`;
}
const carteFlip = (n, px, py, w, r, c, b) => t(px, py, w / 100, faceFlip(n, c, b), ` rotate(${r} 50 70)`);

const POSES = { 1: [[0, 0]], 2: [[-1, 0], [1, 0]], 3: [[-1, -1], [1, -1], [0, 1]], 5: [[-1, -1.3], [1, -1.3], [0, 0], [-1, 1.3], [1, 1.3]], 7: [[-1, -1.5], [1, -1.5], [-2, 0], [0, 0], [2, 0], [-1, 1.5], [1, 1.5]] };
export function carteSix(n, num, c, encre) {
  const s = n > 3 ? 0.62 : 0.8;
  const l = POSES[n].map(([x, y]) => t(29 + x * (n === 7 ? 9 : 12) - 12 * s, 23 + y * 9 - 10 * s, s, tete(encre))).join('');
  return `<rect width="58" height="66" rx="9" fill="${c}"/>${l}<text x="29" y="60" text-anchor="middle" font-family="Luckiest Guy, Impact, sans-serif" font-size="17" fill="${encre}">${num}</text>`;
}

/* ---------- Scènes de lancement ---------- */

const MER = '#0F3A42', FOND = '#08232A';
const crane = (x, y, w) => t(x + (50 * w) / 300, y + (62 * w) / 300, w / 300, CRANE);
const bete = (x, y, w, d = TAUREAU) => t(x, y, w / 120, d);
const C6 = '#FFD02E', O6 = '#F2542D';

const eventail = () => [2, 10, 5, 7, 12, 3, 9].map((n, k) => [k - 3, n]).sort((a, b) => Math.abs(b[0]) - Math.abs(a[0])).map(([i, n]) => {
  const w = i ? 92 : 132, a = (i * 19 * Math.PI) / 180;
  return carteFlip(n, 195 + Math.sin(a) * 236 * 0.66 - w / 2, 430 - Math.cos(a) * 236 - w * 0.7, w, i * 15);
}).join('');
const dents = (y, c, bas) => `<path d="M0 ${y}` + Array.from({ length: 13 }, (_, i) => `L${i * 30 + 15} ${i % 2 ? y - 18 : y + 6}L${i * 30 + 30} ${y}`).join('') + `V${bas}H0Z" fill="${c}"/>`;

const CALQUES = {
  ...SCENES,
  skull: [
    ['cadre', '0 62 390 390', '<circle cx="195" cy="224" r="146" fill="#F8EFD9"/>'],
    ['plein', '0 -248 390 700', `<path d="M0 104C50 84 90 106 130 94S200 80 252 104C190 102 120 124 60 114S20 120 0 122Z" fill="#2A5E66"/><path d="M236 344C286 318 340 332 390 316V338C340 350 296 342 236 344Z" fill="#2A5E66"/>${t(8, 330, 0.66, NAVIRE)}${vagues(404, '#15505A', 452)}`],
    ['cadre', '0 62 390 390', crane(47, 66, 296), 'flotte'],
    ['plein', '0 -248 390 700', `<g class="tentacule">${t(18, 210, 1, TENTACULE, ' rotate(-4)')}</g><g class="tentacule deux"><g transform="translate(372 210) scale(-1 1) rotate(-4)">${TENTACULE}</g></g>`],
    ['plein', '0 -248 390 700', vagues(430, FOND, 452)],
  ],
  uno: [['cadre', '0 126 390 290', carteUno('sens', BLEU, 18, 170, 148, -24) + carteUno('2', VERT, 224, 172, 148, 20) + carteUno('+4', NOIR, 109, 142, 172, -2)]],
  six: [
    ['plein', '0 -240 390 700', `<rect y="-240" width="390" height="700" fill="${O6}"/>${[-60, 40, 140, 240, 340].map((x) => `<path d="M195 420L${x - (195 - x) * 0.6} -240H${x + 46 + (x + 46 - 195) * 0.6}Z" fill="#FF7A4D"/>`).join('')}<path d="M0 330C90 250 300 250 390 330V460H0Z" fill="${C6}"/>`],
    ['cadre', '0 150 390 310', bete(-14, 190, 130, TAUREAU_LOIN) + bete(274, 190, 130, TAUREAU_LOIN) + bete(30, 160, 330, TAUREAU_ORANGE)],
  ],
  flip: [
    ['plein', '0 -230 390 700', `${rayons(195, 250, 640, '#1FA9A3', 18)}<path d="M0 470Q195 400 390 470V480H0Z" fill="#FFF4DC"/><path d="M0 470Q195 400 390 470" fill="none" stroke="#E5336D" stroke-width="12"/>`],
    ['cadre', '0 92 390 378', eventail()],
  ],
  veng: [
    ['plein', '0 -220 390 700', rayons(195, 250, 660, '#3D1A50', 18) + flammes(470, 190, '#7A1638') + flammes(476, 104, '#FF4B33', 390, 8) + dents(474, '#160720', 484)],
    ['cadre', '0 86 390 394', carteFlip(0, 6, 262, 96, -34, '#160720', '#fff') + carteFlip(13, 290, 258, 96, 32, '#160720', '#fff') + carteFlip(13, 52, 198, 106, -17, '#B5230E', '#FFE9DC') + carteFlip(10, 234, 196, 106, 17, '#B5230E', '#FFE9DC') + t(86 + (20 * 218) / 140, 92 + (34 * 218) / 140, 218 / 140, DEMON)],
  ],
};
export const Scene = ({ jeu, k = '' }) => html`<div class=${'scene ' + k}>${CALQUES[jeu].map(([c, v, d, x]) => html`<${Svg} c=${c} v=${v} d=${d} k=${x} />`)}</div>`;

/* ---------- Portes de l'accueil ---------- */

// Une porte large, puis des demi-portes.
const PORTES = {
  ...ENTREES,
  uno: `<path d="M126 0H195V52H118Z" fill="${JAUNE}"/><path d="M118 52H195V300H78Z" fill="${BLEU}"/>` + carteUno('7', VERT, 108, 16, 42, -14) + carteUno('+4', NOIR, 146, 9, 44, 10),
  six: `<path d="M60 300C60 90 110 30 195 6V300Z" fill="${O6}"/>` + bete(108, 8, 84),
  flip: rayons(150, 42, 300, '#1FA9A3', 14) + carteFlip(4, 112, 14, 40, -14) + carteFlip(7, 149, 8, 42, 8),
  veng: rayons(156, 42, 300, '#3D1A50', 14) + flammes(120, 54, '#7A1638', 195, 3) + `<g transform="rotate(10 160 46)">${t(134 + (20 * 54) / 140, 6 + (34 * 54) / 140, 54 / 140, DEMON)}</g>`,
};
export const Porte = ({ jeu }) => html`<span class="porte-art">${jeu === 'skull'
  ? html`<${Svg} c="plein" v="0 0 390 160" d=${vagues(128, FOND, 160)} /><${Svg} c="droite" v="0 0 390 160" d=${`<circle cx="290" cy="82" r="70" fill="#F8EFD9"/><path d="M210 128C214 117 224 111 234 128S276 106 286 128S328 106 338 128S364 112 370 128V160H210Z" fill="${FOND}"/>${crane(211, 1, 158)}`} />`
  : html`<${Svg} c="porte" v="0 0 195 114" d=${PORTES[jeu]} />`}</span>`;

/* ---------- Petites pièces ---------- */

const pile = (l) => l.map(([c, v, d, k]) => html`<${Svg} c=${c} v=${v} d=${d} k=${k} />`);
export const Ciel = () => pile(FINS.skyjo);
export const Roi = () => pile(FINS.nains);
export const Fiesta = () => pile(FINS.trio);
export const Clairiere = ({ n }) => pile(FINS.molkky(n));
export const Couronne = () => html`<${Svg} k="couronne" v="-12 -16 230 164" d=${COURONNE} />`;

export const Crane = ({ k }) => html`<${Svg} k=${k} v="-50 -62 300 300" d=${CRANE} />`;
export const Bete = ({ k, orange }) => html`<${Svg} k=${k} v="0 0 120 106" d=${orange ? TAUREAU_ORANGE : TAUREAU} />`;
export const Horizon = ({ ext }) => html`<${Svg} k="horizon" v="248 50 142 142" d=${`<circle cx="318" cy="120" r="70" fill="#F8EFD9" opacity=".16"/>` + (ext ? `<g transform="translate(262 58) scale(.62)">${TENTACULE}<g transform="translate(170 20) scale(-1 1)">${TENTACULE}</g></g>` : t(262, 88, 0.62, NAVIRE_CLAIR))} />`;
export const Jackpot = ({ jeu, chiffres }) => {
  const v = jeu === 'veng', pts = [];
  for (let x = 35; x < 360; x += 32) pts.push([x, 28]);
  for (let y = 60; y < 240; y += 32) pts.push([355, y]);
  for (let x = 355; x > 30; x -= 32) pts.push([x, 252]);
  for (let y = 220; y > 40; y -= 32) pts.push([35, y]);
  const l = Math.min(86, 268 / chiffres.length - 8), H = l * 1.4, x0 = 195 - (chiffres.length * (l + 8) - 8) / 2;
  const [cadre, ombre, c, b] = v ? ['#FF4B33', '#160720', '#160720', '#D4F03C'] : ['#E5336D', '#26193F', '#E5336D', '#FFF4DC'];
  return html`<div class="jackpot"><${Svg} v="10 8 370 272" d=${`<g transform="rotate(${v ? -4 : 0} 195 140)"><rect x="20" y="20" width="350" height="248" rx="${v ? 14 : 26}" fill="${ombre}"/><rect x="20" y="13" width="350" height="248" rx="${v ? 14 : 26}" fill="${cadre}"/><rect x="50" y="43" width="290" height="194" rx="${v ? 8 : 14}" fill="${ombre}"/>${pts.map(([x, y], i) => `<circle class="ampoule" style="animation-delay:${(i % 4) * -0.3}s" cx="${x}" cy="${y}" r="5.5" fill="${i % 2 ? (v ? '#D4F03C' : '#FFC93C') : v ? '#fff' : '#FFF4DC'}"/>`).join('')}${chiffres.map((n, i) => t(x0 + i * (l + 8), 140 - H / 2, l / 100, faceFlip(n, c, b), v ? ` rotate(${[-5, 3, 7, -4][i % 4]} 50 70)` : '')).join('')}</g>`} /></div>`;
};
export const MainUno = ({ score, nom }) => html`<div class="main-uno"><${Svg} v="0 0 390 310" d=${carteUno('9', BLEU, 34, 84, 120, -22) + carteUno('5', VERT, 236, 84, 120, 22)} /><div class="grande-carte"><b>${score}</b><span>${nom}</span></div></div>`;
