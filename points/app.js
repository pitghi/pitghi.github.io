// Compteur de points : accueil, lancement d'une partie, règles, et aiguillage entre les écrans.
import { html, render, useState } from './preact-htm.js';
import { JEUX, etat, classement, petitGagne, nbManchesSkull } from './moteur.js';
import { creer, retenir, statut, corriger } from './partie.js';
import { S, maj, figer, brancher, route, aller, revenir, surChangement, reglages, Barre, Confirmer, Crayon, Chevron, liste, nb, mot, Maj } from './communs.js';
import { Scene, Porte, Svg } from './dessins.js';
import { quille } from './decors.js';
import { Joueurs, Reglages, regler, resume } from './feuilles.js';
import { Manche } from './saisie.js';
import { Classement } from './classement.js';
import { regles } from './regles.js';

const ORDRE = ['skull', 'uno', 'six', 'flip', 'veng', 'skyjo', 'nains', 'trio', 'molkky'];
const MONDE = {
  skull: { porte: ['Skull', 'King'], combien: '2 à 8 joueurs', partir: 'Lever l’ancre', dit: (r) => `${nbManchesSkull({ reglages: r })} manches. Annonce tes plis et tiens ton pari.` },
  uno: { porte: ['Uno'], combien: '2 à 10 joueurs', partir: 'Distribuer', dit: (r) => (r.comptage === 'chacun' ? `Chacun garde le poids de sa main. À ${r.cible}, le plus petit total gagne.` : `Qui vide sa main marque les cartes des autres. Premier à ${r.cible}.`) },
  six: { porte: ['6 qui', 'prend'], combien: '2 à 10 joueurs', partir: 'Entrer dans l’arène', dit: (r) => `Chaque tête de bœuf te coûte un point. À ${r.cible}, c’est fini, et le plus petit score gagne.` },
  flip: { porte: ['Flip 7'], combien: '3 joueurs et plus', partir: 'Tenter sa chance', dit: (r) => `Retourne sept numéros différents sans tomber sur un doublon. Premier à ${r.cible}.` },
  veng: { porte: ['Flip 7', 'Vengeance'], combien: '3 joueurs et plus', partir: 'Prendre sa revanche', dit: (r) => `Sept numéros différents, et des cartes malus à refiler à tes amis. Premier à ${r.cible}.` },
  skyjo: { porte: ['Skyjo'], combien: '2 à 8 joueurs', partir: 'S’envoler', dit: (r) => `Le plus petit score gagne. Fin dès que quelqu’un atteint ${r.cible}.` },
  nains: { porte: ['Le Roi', 'des Nains'], combien: '3 à 5 joueurs', partir: 'Entrer à la cour', dit: (r) => `${r.cible > 1 ? `${r.cible} donnes, chacune avec sa quête` : 'Une seule donne, une seule quête'}. Le plus gros total monte sur le trône.` },
  trio: { porte: ['Trio'], combien: '3 à 6 joueurs', partir: 'Lancer la fiesta', dit: (r) => (r.mode === 'picante' ? 'Gagne deux trios liés, ou le trio de 7.' : 'Gagne trois trios, ou le trio de 7.') },
  molkky: { porte: ['Mölkky'], combien: '2 à 12 joueurs', partir: 'Planter les quilles', dit: () => 'Arrive à 50 pile. Si tu dépasses, tu retombes à 25.' },
};
// Les versions à choisir dès l'écran de lancement.
const CHOIX = {
  skull: ['version', [['base', 'Jeu de base', '2 à 8 joueurs'], ['extension', 'Avec l’extension', '2 à 9 joueurs']]],
  veng: ['mode', [['normal', 'Normal', 'la règle de base'], ['sanspitie', 'Sans pitié', 'scores négatifs']]],
  skyjo: ['version', [['base', 'Jeu de base', 'de −2 à 12'], ['extension', 'Avec l’extension', '13, −4 et Étoiles']]],
  trio: ['mode', [['simple', 'Simple', 'trois trios'], ['picante', 'Picante', 'deux trios liés']]],
};
const TITRES = { veng: html`<small>Flip 7</small><br />Vengeance`, nains: html`Le Roi<br />des Nains` };

/* ---------- Accueil ---------- */

const Accueil = () => html`<main class="ecran portes">
  <h1>À quoi<br />on joue ?</h1>
  ${ORDRE.map((jeu) => {
    const p = S.parties[jeu], encours = statut(p) === 'encours';
    return html`<a key=${jeu} class=${`porte ${jeu}`} href=${`#/${jeu}`} onClick=${(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); ouvrir(e.currentTarget, `#/${jeu}`); }}>
      <${Porte} jeu=${jeu} /><strong>${MONDE[jeu].porte.map((t, i) => html`${i > 0 && html`<br />`}${t}`)}</strong><span class=${encours ? 'encours' : ''}>${encours ? `${Maj(mot(jeu))} ${p.manches.length + 1} en cours` : MONDE[jeu].combien}</span></a>`;
  })}
</main>`;

// La porte touchée s'agrandit jusqu'à remplir l'écran, quand le navigateur sait le faire.
function ouvrir(porte, chemin) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return aller(chemin);
  porte.style.viewTransitionName = 'monde';
  document.startViewTransition(() => { aller(chemin); document.querySelector('.ecran').style.viewTransitionName = 'monde'; })
    .finished.finally(() => { const e = document.querySelector('.ecran'); if (e) e.style.viewTransitionName = ''; });
}

/* ---------- Lancement ---------- */

function Lancer({ jeu }) {
  const [fen, setFen] = useState(null);
  const p = S.parties[jeu], st = statut(p), encours = st === 'encours', r = encours ? p.reglages : reglages(jeu);
  const l = encours ? p.joueurs : S.table, { min, max } = JEUX[jeu], trop = l.length > max(r), monde = MONDE[jeu];
  const demarrer = () => {
    if (l.length < min || trop) return setFen('joueurs');
    maj(() => { S.parties[jeu] = creer(jeu, S.table, reglages(jeu)); S.noms = retenir(S.noms, S.table); });
    aller(`#/${jeu}/manche`);
  };
  const meneur = encours && p.manches.length ? classement(p)[0] : null;
  const choix = CHOIX[jeu], ext = r.version === 'extension';
  const montres = l.length > 8 ? l.slice(0, 7) : l;
  return html`<main class=${`ecran lancer ${jeu}${ext ? ' ext' : ''}`}>
    <${Barre} jeu=${jeu} scores=${encours} retour=${() => revenir('#/')} />
    <${Scene} jeu=${jeu} />
    <div class="quai">
      <h1>${TITRES[jeu] || JEUX[jeu].nom}</h1>
      <p class="accroche">${encours ? `${Maj(mot(jeu))} ${p.manches.length + 1} en cours${meneur ? `. ${meneur.nom} ${petitGagne(p) ? 'mène avec seulement' : 'mène avec'} ${nb(meneur.total)}.` : '.'}` : monde.dit(r)}</p>
      ${choix && html`<div class="choix" role="group" aria-label="Version du jeu">${choix[1].map(([v, t, d]) => html`<button key=${v} aria-pressed=${r[choix[0]] === v} onClick=${() => regler(jeu, choix[0], v)}><b>${t}</b><span>${d}</span></button>`)}</div>`}
      <button class="qui" aria-label=${l.length ? `Joueurs : ${liste(l.map((j) => j.nom))}. Modifier` : 'Ajouter les joueurs'} onClick=${() => setFen('joueurs')}>
        <span class="prenoms">${l.length ? [...montres.map((j) => html`<span key=${j.id}>${j.nom}</span>`), l.length > 8 && html`<span>+${l.length - 7}</span>`] : html`<span class="vide">Qui joue ?</span>`}</span><${Crayon} /></button>
      ${trop && html`<p class="trop" role="status">${max(r)} joueurs au maximum${jeu === 'skull' && r.version === 'base' ? ' sans l’extension' : ''}.</p>`}
      <button class="reglages" onClick=${() => setFen('reglages')}><span>Réglages : ${resume(jeu, r)}</span><${Chevron} /></button>
      ${encours ? html`<div class="deux"><button class="cta creux" onClick=${() => setFen('nouvelle')}>Nouvelle partie</button><button class="cta" onClick=${() => aller(`#/${jeu}/manche`)}>Reprendre</button></div>`
        : html`<button class="cta" onClick=${demarrer}>${monde.partir}</button>`}
      ${st === 'finie' && html`<button class="lien" onClick=${() => aller(`#/${jeu}/classement`)}>Revoir le dernier résultat</button>`}
    </div>
    ${fen === 'joueurs' && html`<${Joueurs} jeu=${jeu} fermer=${() => setFen(null)} />`}
    ${fen === 'reglages' && html`<${Reglages} jeu=${jeu} fermer=${() => setFen(null)} />`}
    ${fen === 'nouvelle' && html`<${Confirmer} titre="Nouvelle partie ?" texte="La partie en cours sera effacée." oui="Effacer" fermer=${() => setFen(null)} faire=${() => maj(() => { delete S.parties[jeu]; })} />`}
  </main>`;
}

/* ---------- Règles ---------- */

const Bloc = ({ b }) => (typeof b === 'string' ? html`<p>${b}</p>`
  : b.q ? html`<div class="quilles petites" role="img" aria-label=${`Du fond vers toi : ${b.q.map((l) => l.join(', ')).join(' ; ')}`}>${b.q.map((l) => html`<div>${l.map((n) => html`<span><${Svg} v="0 0 64 100" d=${quille(n)} /></span>`)}</div>`)}</div>`
  : b.n ? html`<ol>${b.n.map((x) => html`<li>${x}</li>`)}</ol>`
    : html`<dl class=${b.t ? 'valeurs' : 'noms'}>${(b.t || b.c).map(([q, c]) => html`<div><dt>${q}</dt><dd>${c}</dd></div>`)}</dl>`);

function PageRegles({ jeu }) {
  const p = S.parties[jeu], r = statut(p) === 'encours' ? p.reglages : reglages(jeu), l = regles(jeu, r);
  return html`<main class=${`ecran regles ${jeu}`}>
    <${Barre} jeu=${jeu} ou=${JEUX[jeu].nom + (r.version === 'extension' ? ' + extension' : '')} scores=${false} regles=${false} retour=${() => revenir(`#/${jeu}`)} />
    <h1>Les règles</h1>
    <nav class="sommaire" aria-label="Sommaire">${l.map((x, i) => html`<button onClick=${() => document.getElementById(`r${i}`).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}>${x.titre}</button>`)}</nav>
    <div class="livret">${l.map((x, i) => html`<section id=${`r${i}`}><h2>${x.titre}</h2>${x.corps.map((b) => html`<${Bloc} b=${b} />`)}</section>`)}</div>
  </main>`;
}

/* ---------- Aiguillage ---------- */

// Une adresse peut désigner un écran qui n'a plus lieu d'être (partie effacée, manche supprimée) : on va au plus proche.
function cadrer() {
  const r = route(), p = S.parties[r.jeu];
  // Une correction quittée sans enregistrer est abandonnée. Lire les règles ne la quitte pas.
  for (const [jeu, q] of Object.entries(S.parties)) if (q.correction && !(jeu === r.jeu && (r.vue === 'regles' || (r.vue === 'manche' && r.n === q.correction.index + 1)))) q.correction = null;
  let vers = null;
  if ((r.vue === 'manche' || r.vue === 'classement') && !p) vers = `#/${r.jeu}`;
  else if (r.vue === 'manche' && r.n) { if (!p.manches[r.n - 1]) vers = `#/${r.jeu}/classement`; else if (!p.correction) corriger(p, r.n - 1); }
  else if (r.vue === 'manche' && !p.brouillon) vers = `#/${r.jeu}/classement`;
  if (!vers) return r;
  history.replaceState(history.state, '', vers);
  return cadrer();
}

const TEINTES = { accueil: '#ffffff', skull: '#0F3A42', uno: '#E3262E', six: '#FFD02E', flip: '#35C6BE', veng: '#2A1038', skyjo: '#1D5FD6', nains: '#6E1F1C', trio: '#7A1468', molkky: '#BFE5F2' };
const teinte = (r) => (r.jeu === 'six' && r.vue === 'lancer' ? '#F2542D' : r.jeu === 'six' && r.vue === 'classement' && etat(S.parties.six).finie ? '#6B3FA6' : TEINTES[r.jeu || 'accueil']);

const racine = document.getElementById('app');
let affiche = null;
function dessiner() {
  const r = cadrer(), c = teinte(r);
  if (affiche != null && affiche !== location.hash) figer();
  affiche = location.hash;
  document.title = r.jeu ? `${JEUX[r.jeu].nom}, compteur de points` : 'Compteur de points';
  document.querySelector('meta[name=theme-color]').content = c;
  document.documentElement.style.backgroundColor = c;
  const Vue = { lancer: Lancer, manche: Manche, classement: Classement, regles: PageRegles }[r.vue];
  render(r.jeu ? html`<${Vue} key=${location.hash} jeu=${r.jeu} n=${r.vue === 'manche' ? r.n : null} />` : html`<${Accueil} key="accueil" />`, racine);
}

history.scrollRestoration = 'manual';
document.addEventListener('touchstart', () => {}, { passive: true }); // sans lui, Safari sur iPhone ne montre pas qu'une touche s'enfonce
brancher(dessiner);
let passer = () => {}; // une nouvelle version attend peut-être : changer d'écran est le bon moment pour l'appliquer
surChangement(() => { dessiner(); scrollTo(0, 0); passer(); });
dessiner();
try { scrollTo(0, +sessionStorage.getItem('gabin.points.y')); sessionStorage.removeItem('gabin.points.y'); } catch { /* en haut */ }

// Les polices des univers arrivent pendant qu'on choisit son jeu.
for (const f of ['700 1em "Alegreya Sans"', '800 1em "Alegreya Sans"', '500 1em "Alegreya Sans"', '700 1em Rubik', '800 1em Nunito', '700 1em Figtree', '1em "Titan One"', '1em Piedra', '1em Chango', '1em "Alfa Slab One"']) document.fonts.load(f).catch(() => {});

// Hors connexion : tout est gardé après la première visite. Sur un téléphone, un onglet reste ouvert des heures : on cherche donc une
// nouvelle version au chargement, mais aussi en revenant sur l'onglet, puis toutes les cinq minutes.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const sw = navigator.serviceWorker;
  let premiere = !sw.controller, prete = false, cherche = Date.now(), touche = 0;
  // Chaque toucher est déjà gardé, donc relancer la page ne perd rien. Deux exceptions : un panneau ouvert, et un nombre qu'on est
  // en train de taper sur un pavé. Là, on attend le prochain changement d'écran.
  const relancer = () => {
    if (!prete || document.hidden || document.querySelector('dialog[open]') || document.activeElement?.matches('input')) return;
    prete = false;
    try { sessionStorage.setItem('gabin.points.y', scrollY); } catch { /* on repart du haut */ }
    location.reload();
  };
  const guetter = () => {
    if (!prete) return;
    if (!document.querySelector('.plan .pave') && performance.now() - touche > 3000) relancer();
    setTimeout(guetter, 1000);
  };
  passer = relancer;
  addEventListener('pointerdown', () => { touche = performance.now(); }, { capture: true, passive: true });
  sw.addEventListener('controllerchange', () => { if (premiere) premiere = false; else { prete = true; guetter(); } });
  sw.register('sw.js').then((r) => {
    const chercher = (delai) => { if (!document.hidden && Date.now() - cherche > delai) { cherche = Date.now(); r.update().catch(() => {}); } };
    document.addEventListener('visibilitychange', () => chercher(5000));
    setInterval(() => chercher(0), 300000);
  }).catch(() => {});
}
