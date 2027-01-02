// Compteur de points : ce que tous les écrans partagent (sauvegarde, navigation, petits textes).
import { html, useState, useRef, useLayoutEffect } from './preact-htm.js';
import { JEUX } from './moteur.js';
import { CLE, lire } from './partie.js';

/* ---------- Sauvegarde ---------- */

// Tout est gardé sur le téléphone, à chaque toucher. Si le navigateur refuse, la partie vit le temps de la page.
const stock = (() => { try { return window.localStorage; } catch { return null; } })();
const relire = () => { try { return lire(stock && stock.getItem(CLE)); } catch { return lire(null); } };
export const S = relire();

let dessiner = () => {};
export const brancher = (f) => { dessiner = f; };
export function maj(f) {
  const r = f();
  try { if (stock) stock.setItem(CLE, JSON.stringify(S)); } catch { /* plein ou refusé : on continue en mémoire */ }
  dessiner();
  return r;
}
// La même partie ouverte dans deux onglets : le dernier toucher gagne.
addEventListener('storage', (e) => { if (e.key === CLE) { Object.assign(S, relire()); dessiner(); } });

export const reglages = (jeu) => ({ ...JEUX[jeu].defaut, ...S.reglages[jeu] });

/* ---------- Le doigt qui rebondit ---------- */

// Quand l'écran change, un second toucher involontaire tomberait sur le bouton apparu au même endroit :
// « Raté » devient « Revanche », et la partie finie s'efface. Juste après un changement, on ignore donc les touchers.
// Un clic venu du clavier (`detail` à 0) passe toujours.
let gel = 0;
export const figer = () => { gel = performance.now() + 300; };
addEventListener('click', (e) => { if (e.detail && performance.now() < gel) { e.preventDefault(); e.stopPropagation(); } }, true);

/* ---------- Navigation ---------- */

const VUES = ['lancer', 'manche', 'classement', 'regles'];
export function route() {
  const [jeu, vue, n] = location.hash.replace(/^#\/?/, '').split('/');
  return Object.hasOwn(JEUX, jeu) ? { jeu, vue: VUES.includes(vue) ? vue : 'lancer', n: +n || null } : { jeu: null, vue: 'accueil', n: null };
}
let changer = () => {};
export const surChangement = (f) => { changer = f; addEventListener('popstate', f); };
// Chaque entrée de l'historique retient d'où l'on vient : la flèche retour refait alors le même chemin.
export function aller(chemin, remplacer) {
  const prec = remplacer ? history.state && history.state.prec : location.hash || '#/';
  if (remplacer && prec === chemin) return history.back(); // on en vient : pas deux fois le même écran de suite
  history[remplacer ? 'replaceState' : 'pushState']({ prec }, '', chemin);
  changer();
}
export function revenir(parent) {
  if (history.state && history.state.prec) history.back(); else aller(parent, true);
}

/* ---------- Français ---------- */

const nu = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
// « de Hugo », « d'Inès », « d'Hélène », « de Yann », « d'Yves »
export const de = (nom) => (/^([aeiouœæ]|y[^aeiou]|h(elen|elo|enri|erv|ermi|ippo|onor|ortens|ubert|yac))/.test(nu(nom)) ? `d’${nom}` : `de ${nom}`);
export const liste = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}`);
export const nb = (n) => (n < 0 ? `−${-n}` : `${n}`);
export const plus = (n) => (n > 0 ? `+${n}` : nb(n));
export const s = (n, mot, pluriel = mot + 's') => `${nb(n)} ${Math.abs(n) > 1 ? pluriel : mot}`;

// Le mot de chaque jeu pour une manche : « la donne », « le tour ».
const MOTS = { nains: ['donne', 'la', 'cette'], molkky: ['tour', 'le', 'ce'] }, MANCHE = ['manche', 'la', 'cette'];
export const mot = (jeu) => (MOTS[jeu] || MANCHE)[0];
export const leMot = (jeu) => { const [m, le] = MOTS[jeu] || MANCHE; return `${le} ${m}`; };
export const ceMot = (jeu) => { const [m, , ce] = MOTS[jeu] || MANCHE; return `${ce} ${m}`; };
export const Maj = (t) => t[0].toUpperCase() + t.slice(1);

/* ---------- Petites pièces ---------- */

const Trait = ({ d, k }) => html`<svg class=${k || 'icone'} viewBox="0 0 22 22" aria-hidden="true" focusable="false"><path d=${d} /></svg>`;
export const Fleche = () => html`<${Trait} d="M14 4L7 11L14 18" />`;
export const Chevron = () => html`<${Trait} d="M8 4L15 11L8 18" />`;
export const Croix = () => html`<${Trait} d="M5 5L17 17M17 5L5 17" />`;
export const Monter = () => html`<${Trait} d="M4 14L11 7L18 14" />`;
export const Plus = () => html`<${Trait} d="M11 4V18M4 11H18" />`;
export const Moins = () => html`<${Trait} d="M4 11H18" />`;
export const Crayon = () => html`<${Trait} d="M4 18L5 13L14.500 3.500L18.500 7.500L9 17Z" />`;
export const Retirer = () => html`<${Trait} d="M8 5H19V17H8L2 11ZM11 9L15.500 13.500M15.500 9L11 13.500" />`;

export function Barre({ jeu, ou, retour, scores = true, regles = true }) {
  return html`<header class="barre">
    <button class="carre" aria-label="Retour" onClick=${retour}><${Fleche} /></button>
    <span class="ou">${ou}</span>
    ${scores && html`<button class="pilule" onClick=${() => aller(`#/${jeu}/classement`)}>Scores</button>`}
    ${regles && html`<button class="pilule" onClick=${() => aller(`#/${jeu}/regles`)}>Règles</button>`}
  </header>`;
}

// Panneau qui monte du bas. <dialog> gère le focus, Échap et le fond sans code de plus.
export function Feuille({ titre, fermer, haute, ok = 'OK', children }) {
  const ref = useRef();
  useLayoutEffect(() => { const d = ref.current; d.showModal(); figer(); return () => { d.close(); figer(); }; }, []);
  // Sur iPhone, le clavier recouvre la page sans la réduire : le panneau s'arrête donc là où commence le clavier.
  useLayoutEffect(() => {
    const v = window.visualViewport, d = ref.current;
    if (!haute || !v) return undefined;
    const caler = () => { if (v.scale > 1.01) return; d.style.height = `${Math.max(240, v.height - 12)}px`; d.style.marginTop = `${v.offsetTop + 12}px`; };
    caler(); v.addEventListener('resize', caler); v.addEventListener('scroll', caler);
    return () => { v.removeEventListener('resize', caler); v.removeEventListener('scroll', caler); };
  }, []);
  return html`<dialog class=${'feuille' + (haute ? ' haute' : '')} aria-label=${titre} ref=${ref}
    onCancel=${(e) => { e.preventDefault(); fermer(); }} onClick=${(e) => e.target === ref.current && fermer()}>
    <div class="feuille-corps"><header><h2 tabindex="-1" autofocus>${titre}</h2>${ok && html`<button class="ok" onClick=${fermer}>${ok}</button>`}</header>${children}</div>
  </dialog>`;
}

export const Confirmer = ({ titre, texte, oui, non = 'Annuler', faire, fermer }) => html`<${Feuille} titre=${titre} fermer=${fermer} ok=${null}>
  <p class="confirme">${texte}</p>
  <div class="deux"><button class="cta creux" onClick=${fermer}>${non}</button><button class="cta" onClick=${() => { fermer(); faire(); }}>${oui}</button></div>
<//>`;

// Clavier à chiffres : score tapé à la main, objectif de la partie.
export function Clavier({ titre, aide, valeur, signe, min = -9999, max = 9999, fermer, faire }) {
  const [t, setT] = useState(valeur == null ? '' : String(Math.abs(valeur)));
  const [neg, setNeg] = useState(valeur < 0);
  const [neuf, setNeuf] = useState(true); // la première touche remplace la valeur affichée
  const n = t === '' ? null : (neg ? -1 : 1) * +t, bon = n != null && n >= min && n <= max;
  const taper = (c) => { setT((neuf || t === '0' ? '' : t).concat(c).slice(0, 4)); setNeuf(false); };
  return html`<${Feuille} titre=${titre} fermer=${fermer} ok=${null}>
    ${aide && html`<p class="confirme">${aide}</p>`}
    <output class="affiche" aria-live="polite">${n == null ? (neg ? '−' : '0') : neg && !+t ? '−0' : nb(n)}</output>
    <div class="pave">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((c) => html`<button onClick=${() => taper(String(c))}>${c}</button>`)}
      ${signe ? html`<button aria-label="Changer le signe" onClick=${() => setNeg(!neg)}>±</button>` : html`<span></span>`}
      <button onClick=${() => taper('0')}>0</button>
      <button aria-label="Effacer un chiffre" onClick=${() => { setT(t.slice(0, -1)); setNeuf(false); }}><${Retirer} /></button></div>
    <div class="deux"><button class="cta creux" onClick=${fermer}>Annuler</button><button class="cta" disabled=${!bon} onClick=${() => { fermer(); faire(n || 0); }}>Valider</button></div>
  <//>`;
}
