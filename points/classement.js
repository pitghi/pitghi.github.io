// Le classement, consultable à tout moment, et l'écran de fin. Un habillage par univers.
import { html, useState } from './preact-htm.js';
import * as M from './moteur.js';
import { creer, brouillonNeuf, entamee, accorder } from './partie.js';
import { S, maj, aller, revenir, Barre, Confirmer, liste, nb, plus, s as compte } from './communs.js';
import { Crane, Bete, Horizon, Jackpot, MainUno } from './dessins.js';

/* ---------- Une ligne par joueur ---------- */

const BARRES_UNO = [['#FFCB05', '#141414'], ['#147A3B', '#fff'], ['#1467C8', '#fff'], ['#141414', '#fff']]; // pas de rouge : c'est le fond

const Ardoise = ({ n }) => html`<span class="ardoise" role="img" aria-label=${`${n} points`}>${[...nb(n)].map((c) => html`<i>${c}</i>`)}</span>`;

function Lignes({ p, l, gains }) {
  const maxi = Math.max(p.reglages.cible || 1, ...l.map((x) => x.total)), jeu = p.jeu;
  return html`<ol class=${'lignes' + (l.length > 6 ? ' serrees' : '')}>${l.map((x) => {
    const gain = gains && x.dernier != null && (x.dernier !== 0 || jeu !== 'uno') && html`<small>${plus(x.dernier)}</small>`, part = Math.max(0, x.total) / maxi;
    const nom = html`<span class="nom"><em>${x.rang}</em><span>${x.nom}</span>${gain}</span>`;
    if (jeu === 'uno') {
      // Deux fois la même ligne : encre noire sur blanc, et par-dessus, encre de la couleur, coupée au bout de la barre.
      const [c, e] = BARRES_UNO[x.i % 4], rang = html`${nom}<b>${nb(x.total)}</b>`;
      return html`<li key=${x.id} style=${`--l:${part * 100}%;--c:${c};--e:${e}`}><div>${rang}</div><div class="barre-uno" aria-hidden="true">${rang}</div></li>`;
    }
    if (jeu === 'six') return html`<li key=${x.id} class=${x.total >= p.reglages.cible ? 'perdu' : ''} style=${`--l:${part}`}>${nom}<b>${nb(x.total)}</b><div class="piste"><span></span><${Bete} orange /></div></li>`;
    return html`<li key=${x.id}>${nom}${jeu === 'skull' ? html`<b>${nb(x.total)}</b>` : html`<${Ardoise} n=${x.total} />`}</li>`;
  })}</ol>`;
}

/* ---------- La fin ---------- */

function Fin({ p, l, e }) {
  const noms = e.gagnants.map((x) => x.nom), score = l[0].total, qui = liste(noms), pl = noms.length > 1, grand = qui.length > 11 ? 'long' : '';
  const autres = l.filter((x) => x.rang > 1);
  if (p.jeu === 'skull') return html`
    <div class="affiche-pirate"><i></i><p>${pl ? 'Rois des pirates' : 'Roi des pirates'}</p><h1 class=${grand}>${qui}</h1><div class="portrait"><${Crane} /></div><b>${nb(score)}</b><p>${Math.abs(score) > 1 ? 'points de butin' : 'point de butin'}</p></div>
    <div class="suite-noire"><${Lignes} p=${p} l=${autres} /></div>`;
  if (p.jeu === 'uno') {
    const passe = !M.petitGagne(p) && score >= p.reglages.cible;
    return html`<h1 class=${grand}>${qui}<br />${passe ? `${pl ? 'passent' : 'passe'} ${p.reglages.cible} !` : pl ? 'gagnent !' : 'gagne !'}</h1><${MainUno} score=${nb(score)} nom=${qui} /><${Lignes} p=${p} l=${autres} />`;
  }
  if (p.jeu === 'six') return html`<div class="ciel"><h1 class=${grand}>${qui}<br />${pl ? 's’en sortent !' : 's’en sort !'}</h1><div class="petit-score"><b>${score}</b><span>${score > 1 ? 'têtes' : 'tête'} seulement,<br />le plus petit score</span></div></div><${Lignes} p=${p} l=${l} />`;
  const v = p.jeu === 'veng';
  return html`<h1 class=${grand}>${v ? html`${qui} ${pl ? 'tiennent' : 'tient'}<br />sa vengeance` : html`${qui} ${pl ? 'gagnent' : 'gagne'}<br />le jackpot !`}</h1><${Jackpot} jeu=${p.jeu} chiffres=${[...nb(score)]} /><div class="suite-noire"><${Lignes} p=${p} l=${autres} /></div>`;
}

/* ---------- La feuille de score ---------- */

const Manches = ({ p }) => html`<section class="manches"><h2>Les manches</h2><p>Touche une manche pour la corriger.</p>
  <div class="defile" tabindex="0" role="region" aria-label="Scores de chaque manche"><table><thead><tr><th><span class="lu">Manche</span></th>${p.joueurs.map((j) => html`<th key=${j.id} scope="col">${j.nom}</th>`)}</tr></thead>
  <tbody>${p.manches.map((m, i) => {
    const pts = M.pointsManche(p, m);
    return html`<tr key=${i} onClick=${() => aller(`#/${p.jeu}/manche/${i + 1}`)}><th scope="row"><button aria-label=${`Corriger la manche ${i + 1}`}>${i + 1}</button></th>${p.joueurs.map((j) => html`<td key=${j.id}>${pts[j.id] == null ? '' : nb(pts[j.id])}</td>`)}</tr>`;
  }).reverse()}</tbody></table></div></section>`;

export function Classement({ jeu }) {
  const p = S.parties[jeu], e = M.etat(p), l = M.classement(p), n = p.manches.length, [fen, setFen] = useState(null);
  const tete = l.filter((x) => x.rang === 1).map((x) => x.nom);
  const titre = !n ? 'Tout le monde à zéro' : e.departage ? 'Égalité en tête, on rejoue !' : tete.length > 3 ? 'Égalité en tête' : tete.length > 1 ? `${liste(tete)} à égalité` : `${tete[0]} mène`;
  const partir = (f) => { maj(f); aller(`#/${jeu}/manche`, true); };
  const ou = e.finie ? M.JEUX[jeu].nom : n ? `Après ${compte(n, 'manche')}` : 'Scores';
  return html`<main class=${`ecran classement ${jeu} ${e.finie ? 'fini' : 'encours'}`}>
    <${Barre} jeu=${jeu} ou=${ou} scores=${false} retour=${() => revenir(`#/${jeu}`)} />
    ${e.finie ? html`<${Fin} p=${p} l=${l} e=${e} />` : html`<div class="haut">${jeu === 'skull' && html`<${Horizon} ext=${p.reglages.version === 'extension'} />`}<h1 class=${titre.length > 24 ? 'long' : ''}>${titre}</h1></div>
      <div class="suite-noire"><${Lignes} p=${p} l=${l} gains /></div>`}
    <div class="dessous">
      ${n > 0 && html`<${Manches} p=${p} />`}
      ${n > 0 && !e.finie && html`<button class="lien" onClick=${() => setFen('terminer')}>Terminer la partie ici</button>`}
      ${e.finie && p.arretee && html`<button class="lien" onClick=${() => partir(() => { p.arretee = false; accorder(p); p.brouillon ||= brouillonNeuf(p); })}>Reprendre cette partie</button>`}
    </div>
    <footer class="pied">
      ${e.finie && e.egalite && jeu === 'skull' && html`<button class="cta" onClick=${() => partir(() => { p.sup = (p.sup || 0) + 1; p.arretee = false; accorder(p); p.brouillon ||= brouillonNeuf(p); })}>Jouer une manche de départage</button>`}
      ${e.finie ? html`<div class="deux"><button class="cta creux" onClick=${() => aller('#/')}>Autre jeu</button><button class="cta" onClick=${() => partir(() => { S.parties[jeu] = creer(jeu, p.joueurs, p.reglages); })}>Revanche</button></div>`
        : html`<button class="cta suite" onClick=${() => aller(`#/${jeu}/manche`, true)}>${entamee(p) ? 'Reprendre' : 'Jouer'} la manche ${n + 1}</button>`}
    </footer>
    ${fen === 'terminer' && html`<${Confirmer} titre="Terminer la partie ?" texte=${entamee(p) ? 'Le classement actuel devient le résultat. La manche en cours ne compte pas.' : 'Le classement actuel devient le résultat.'} oui="Terminer" fermer=${() => setFen(null)} faire=${() => { maj(() => { p.arretee = true; p.brouillon = null; }); scrollTo(0, 0); }} />`}
  </main>`;
}
