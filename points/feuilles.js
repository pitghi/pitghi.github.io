// Les deux panneaux de préparation : qui joue, et avec quels réglages.
import { html, useState, useRef, useLayoutEffect } from './preact-htm.js';
import { JEUX, equipesTrio } from './moteur.js';
import { ajouter, renommer, retenir, retirer, accorder, cleNom, statut } from './partie.js';
import { S, maj, reglages, Feuille, Clavier, Croix, Monter, liste, mot as motDe } from './communs.js';

// La partie en cours si elle existe, sinon la table préparée pour la prochaine.
const partie = (jeu) => (statut(S.parties[jeu]) === 'encours' ? S.parties[jeu] : null);

export function Joueurs({ jeu, fermer }) {
  const p = partie(jeu), l = p ? p.joueurs : S.table, r = p ? p.reglages : reglages(jeu), max = JEUX[jeu].max(r), min = JEUX[jeu].min;
  // Avant de partir, on accepte autant de prénoms que le jeu en permet avec son extension : elle se choisit juste après.
  const place = p ? max : JEUX[jeu].max({ version: 'extension' });
  const [texte, setTexte] = useState(''), [mot, setMot] = useState('');
  const champ = useRef(), table = useRef();
  useLayoutEffect(() => { if (!l.length) champ.current.focus(); }, []); // personne encore : le clavier s'ouvre tout de suite
  const noter = () => { if (p) { accorder(p); S.table = p.joueurs.map((j) => ({ ...j })); } S.noms = retenir(S.noms, l); };
  const ajoute = (t) => {
    const { refus, ajoutes } = maj(() => { const r = ajouter(l, t, place, p ? p.partis : []); noter(); return r; });
    const doubles = refus.filter((x) => x.raison === 'double').map((x) => x.nom), trop = refus.filter((x) => x.raison === 'complet').map((x) => x.nom);
    setMot(doubles.length ? `${liste(doubles)} : déjà dans la liste. Ajoute une initiale.` : trop.length ? `${place} joueurs au maximum ici.` : '');
    if (ajoutes.length) requestAnimationFrame(() => table.current?.lastElementChild?.scrollIntoView({ block: 'end' })); // le dernier venu se voit toujours
    if (ajoutes.length || !refus.length) setTexte(''); else setTexte(refus.map((x) => x.nom).join(', '));
    return !refus.length;
  };
  const finir = () => { if (!texte.trim() || ajoute(texte)) fermer(); };
  const connus = S.noms.filter((n) => !l.some((j) => cleNom(j.nom) === cleNom(n))).slice(0, 12);
  return html`<${Feuille} titre="Qui joue ?" fermer=${finir} haute>
    <form class="ajout" onSubmit=${(e) => { e.preventDefault(); ajoute(texte); champ.current.focus(); }}>
      <input ref=${champ} type="text" name="prenom-joueur" aria-label="Prénom à ajouter" placeholder="Prénom" value=${texte} onInput=${(e) => { setTexte(e.target.value); setMot(''); }}
        autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck=${false} enterkeyhint="next" />
      <button type="submit" class="cta" onPointerDown=${(e) => e.preventDefault()}>Ajouter</button>
    </form>
    <p class="mot" role="status">${mot || (l.length < min ? `Il faut au moins ${min} joueurs.` : l.length > place ? `${place} joueurs au maximum ici : il y en a ${l.length}.` : l.length > max ? `Au-delà de ${max} joueurs, il faut l’extension.` : `${l.length} joueurs`)}</p>
    ${connus.length > 0 && l.length < place && html`<div class="connus" role="group" aria-label="Prénoms déjà utilisés">${connus.map((n) => html`<button onClick=${() => ajoute(n)}>${n}</button>`)}</div>`}
    <ul class="table" ref=${table}>${l.map((j, i) => html`<li key=${j.id}>
      <button class="carre" aria-label=${`Monter ${j.nom}`} disabled=${!i} onClick=${() => maj(() => { l.splice(i - 1, 0, l.splice(i, 1)[0]); noter(); })}><${Monter} /></button>
      <${Nom} l=${l} j=${j} noter=${noter} dire=${setMot} />
      <button class="carre" aria-label=${`Retirer ${j.nom}`} disabled=${!!p && l.length <= min} onClick=${() => maj(() => { if (p) retirer(p, j.id); else l.splice(i, 1); if (p) accorder(p); S.table = (p ? p.joueurs : l).map((x) => ({ ...x })); })}><${Croix} /></button>
    </li>`)}</ul>
    ${jeu === 'molkky' && html`<p class="note">On lance dans cet ordre. Une équipe se note comme une personne : « Les Rouges ».</p>`}
    ${jeu === 'trio' && r.equipes && html`<p class="note">${l.length === 4 || l.length === 6 ? `Chacun joue avec la personne assise en face : ${equipesTrio({ joueurs: l, reglages: r }).map((q) => liste(q.map((j) => j.nom))).join(', ')}.` : 'Les équipes se jouent à 4 ou à 6. Sinon, c’est chacun pour soi.'}</p>`}
    ${p && html`<p class="note">Un joueur retiré retrouve ses points si tu remets son prénom.</p>`}
  <//>`;
}

function Nom({ l, j, noter, dire }) {
  const [t, setT] = useState(null);
  const finir = () => {
    if (t == null) return;
    const refus = maj(() => { const r = renommer(l, j.id, t); noter(); return r; });
    dire(refus === 'double' ? `${t.trim()} : déjà dans la liste.` : '');
    setT(null);
  };
  return html`<input type="text" name=${'prenom-' + j.id} aria-label=${`Prénom ${j.nom}`} value=${t ?? j.nom} onInput=${(e) => setT(e.target.value)} onBlur=${finir}
    onKeyDown=${(e) => e.key === 'Enter' && e.target.blur()} autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck=${false} enterkeyhint="done" />`;
}

/* ---------- Réglages ---------- */

const cibles = (titre, officiel, ...v) => ({ cle: 'cible', titre, choix: v.map((n) => [n, `${n}`, n === officiel ? 'règle officielle' : '']), libre: true });
// `fige` : ce réglage change la façon de saisir, donc il ne bouge plus une fois la partie commencée.
const REGLAGES = {
  skull: [
    { cle: 'version', titre: 'Cartes', choix: [['base', 'Jeu de base', '2 à 8 joueurs'], ['extension', 'Avec l’extension', '2 à 9 joueurs']] },
    { cle: 'format', titre: 'Manches', choix: [['classique', '10 manches', 'de 1 à 10 cartes, règle officielle'], ['courte', 'Prêt au combat', '5 manches, de 6 à 10 cartes'], ['eclair', 'Attaque éclair', '5 manches de 5 cartes'], ['paires', 'Pas d’impair', '10 manches : 2, 2, 4, 4, 6, 6, 8, 8, 10, 10 cartes'], ['tourbillon', 'Tourbillon', '10 manches : 9, 9, 7, 7, 5, 5, 3, 3, 1, 1 carte'], ['barrage', 'Tir de barrage', '10 manches de 10 cartes']] },
    { cle: 'comptage', titre: 'Décompte', choix: [['classique', 'Classique', '20 points par pli annoncé'], ['rascal', 'De Rascal', '10 points par carte, quel que soit le pari']] },
    { cle: 'bonusRates', titre: 'Bonus quand le pari est raté', choix: [[false, 'Perdus', 'règle officielle'], [true, 'Gardés', 'certaines tables jouent comme ça']], si: (r) => r.comptage !== 'rascal' },
  ],
  uno: [
    cibles('Premier à', 500, 200, 300, 500),
    { cle: 'comptage', titre: 'Qui marque ?', fige: true, choix: [['gagnant', 'La personne qui a fini', 'elle marque les cartes des autres, règle officielle'], ['chacun', 'Chacun pour soi', 'on garde le poids de sa main, le plus petit total gagne']] },
  ],
  six: [cibles('Fin de partie à', 66, 44, 66, 100)],
  flip: [cibles('Premier à', 200, 100, 200, 300)],
  veng: [
    { cle: 'mode', titre: 'Mode', choix: [['normal', 'Normal', 'un score de manche ne passe pas sous zéro'], ['sanspitie', 'Sans pitié', 'scores négatifs, et un Flip 7 peut retirer 15 points']] },
    cibles('Premier à', 200, 100, 200, 300),
  ],
  skyjo: [
    { cle: 'version', titre: 'Cartes', choix: [['base', 'Jeu de base', 'de −2 à 12'], ['extension', 'Avec l’extension', 'le 13, le −4 et les Étoiles en plus']] },
    cibles('Fin de partie à', 100, 50, 100, 150),
  ],
  nains: [{ ...cibles('Nombre de donnes', 7, 3, 5, 7), max: 20 }], // vingt tuiles dans la boîte
  trio: [
    { cle: 'mode', titre: 'Pour gagner une manche', fige: true, choix: [['simple', 'Mode Simple', 'trois trios, ou le trio de 7'], ['picante', 'Mode Picante', 'deux trios liés, ou le trio de 7']] },
    { cle: 'equipes', titre: 'Équipes', fige: true, choix: [[false, 'Chacun pour soi', 'de 3 à 6 joueurs'], [true, 'Par équipes de deux', 'à 4 ou 6 joueurs, avec la personne assise en face']] },
    { cle: 'cible', titre: 'La partie s’arrête', choix: [[0, 'Quand vous voulez', 'on compte les manches gagnées'], [3, 'À 3 manches gagnées', ''], [5, 'À 5 manches gagnées', '']] },
  ],
  molkky: [{ cle: 'rates', titre: 'Trois lancers ratés de suite', choix: [['elimine', 'Éliminé', 'règle officielle'], ['zero', 'Retour à zéro', 'personne ne reste sur le banc, idéal avec des enfants']] }],
};

// Le résumé d'une ligne sous les joueurs, à l'écran de lancement.
export const resume = (jeu, r) => ({
  skull: () => [{ classique: '10 manches', courte: 'Prêt au combat', eclair: 'Attaque éclair', paires: 'Pas d’impair', tourbillon: 'Tourbillon', barrage: 'Tir de barrage' }[r.format], r.comptage === 'rascal' ? 'décompte de Rascal' : r.bonusRates ? 'bonus gardés' : 'décompte classique'],
  uno: () => [`Premier à ${r.cible}`, r.comptage === 'chacun' && 'chacun pour soi'],
  six: () => [`Fin à ${r.cible} têtes`],
  flip: () => [`Premier à ${r.cible}`],
  veng: () => [`Premier à ${r.cible}`],
  skyjo: () => [`Fin à ${r.cible} points`],
  nains: () => [r.cible > 1 ? `${r.cible} donnes` : 'une donne'],
  trio: () => [r.equipes ? 'par équipes' : 'chacun pour soi', r.cible ? `premier à ${r.cible} manches` : 'sans limite'],
  molkky: () => [r.rates === 'zero' ? 'trois ratés, retour à zéro' : 'trois ratés, éliminé'],
}[jeu]().filter(Boolean).join(', '));

export function regler(jeu, cle, valeur) {
  maj(() => {
    const p = partie(jeu);
    S.reglages[jeu] = { ...reglages(jeu), [cle]: valeur };
    if (p) { p.reglages[cle] = valeur; accorder(p); }
  });
}

export function Reglages({ jeu, fermer }) {
  const p = partie(jeu), r = p ? p.reglages : reglages(jeu), [libre, setLibre] = useState(false);
  return html`<${Feuille} titre="Réglages" fermer=${fermer}>
    ${REGLAGES[jeu].filter((g) => !g.si || g.si(r)).map((g) => {
      const autre = g.libre && !g.choix.some(([v]) => v === r[g.cle]), fige = g.fige && p && p.manches.length > 0;
      return html`<fieldset class=${'reglage' + (g.libre ? ' court' : '')} disabled=${fige}><legend>${g.titre}</legend>
        ${g.choix.map(([v, t, d]) => html`<button aria-pressed=${r[g.cle] === v} onClick=${() => regler(jeu, g.cle, v)}><b>${t}</b>${d && html`<span>${d}</span>`}</button>`)}
        ${g.libre && html`<button aria-pressed=${autre} onClick=${() => setLibre(true)}><b>${autre ? r.cible : 'Autre'}</b>${autre && html`<span>modifier</span>`}</button>`}
        ${fige && html`<p class="note">À choisir avant la première manche.</p>`}
      </fieldset>`;
    })}
    ${p && p.manches.length > 0 && jeu !== 'trio' && html`<p class="note">${jeu === 'molkky' ? 'Les lancers déjà notés sont recomptés avec ce réglage.' : `Les ${motDe(jeu)}s déjà jouées sont recomptées avec ces réglages.`}</p>`}
    ${libre && html`<${Clavier} titre=${jeu === 'nains' ? 'Nombre de donnes' : 'Objectif'} valeur=${r.cible} min=${1} max=${REGLAGES[jeu].find((g) => g.libre).max || 9999} fermer=${() => setLibre(false)} faire=${(n) => regler(jeu, 'cible', n)} />`}
  <//>`;
}
