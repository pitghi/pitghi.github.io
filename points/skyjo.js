// Skyjo : qui a fini, puis les cartes de chacun. On touche les cartes, ou on tape leur somme.
import { html } from './preact-htm.js';
import * as M from './moteur.js';
import { S, maj, figer, nb, s as compte } from './communs.js';
import { Titre, Facons, Chiffres, suite } from './pieces.js';
import { Svg, Ciel } from './dessins.js';
import { ETOILE, teinteSkyjo, signe } from './decors.js';

const dit = (v) => (v === 'etoile' ? 'Étoile' : signe(v));
const face = (v) => (v === 'etoile' ? html`<${Svg} v="0 0 100 100" d=${`<path d="${ETOILE}" fill="#FFD21F"/>`} />` : signe(v));
const style = (v) => { const [c, e] = teinteSkyjo(v); return `--c:${c};--e:${e}`; };

export function Skyjo({ p, b, j, s, r, c }) {
  const g = p.joueurs.find((x) => x.id === b.gagnant);
  if (!g || b.choix) return html`<h1>Qui a fini en premier ?</h1><p class="aide">Ses points doublent si quelqu’un fait aussi bien ou mieux.</p>
    <div class="plan vainqueur">${p.joueurs.map((x, i) => html`<button key=${x.id} aria-pressed=${x.id === b.gagnant} style=${style(['0', '7', '3', '12'][i % 4])} onClick=${() => { figer(); maj(() => { b.gagnant = x.id; b.choix = false; if (!M.estSaisi(p, b, x.id)) b.actif = x.id; }); scrollTo(0, 0); }}>${x.nom}</button>`)}</div>`;
  const x = M.scoreSkyjo(s), total = S.facons.skyjo === 'total' ? !s.c.length : !!s.force, plein = s.c.length >= M.GRILLE_SKYJO;
  const poser = (cartes) => maj(() => { s.c = cartes; s.force = null; });
  const changer = (f) => maj(() => { S.facons.skyjo = f; if (f === 'total') s.c = []; else s.force = null; });
  const somme = (id) => M.scoreSkyjo(b.saisies[id]).total, double = M.doubleSkyjo(p, b), vide = !s.c.length && s.force == null, rien = !total && s.force === 0;
  return html`<${Titre} nom=${j.nom} suite=${total ? 'ta somme ?' : 'tes cartes ?'} />
    <div class="plan">
      <${Facons} nom="Façon de compter" valeur=${total ? 'total' : 'cartes'} faire=${changer} choix=${[['cartes', 'Toucher les cartes'], ['total', 'Taper la somme']]} />
      ${total ? html`<${Chiffres} valeur=${s.force} max=${300} noter=${(n) => maj(() => { s.force = n; })} />`
        : html`<div class=${'tuiles' + (r.version === 'extension' ? ' six-colonnes' : '')}>${M.cartesSkyjo(r).map((v) => html`<button key=${v} style=${style(v)} aria-label=${dit(v)} disabled=${plein} onClick=${() => poser([...s.c, v])}>${face(v)}</button>`)}</div>`}
    </div>
    <footer class="pied">
      <p class="rappel"><span role="status">${double ? `${g.nom} double : ${somme(g.id)} devient ${2 * somme(g.id)}` : `${g.nom} a fini en premier`}</span><button class="lien" onClick=${() => maj(() => { b.choix = true; })}>Changer</button></p>
      <div class="bilan">
        ${!total && html`<div class="grille-12" aria-hidden="true">${suite(12).map((i) => (s.c[i] ? html`<span key=${i} class="posee" style=${style(s.c[i])}>${face(s.c[i])}</span>` : html`<span key=${i}></span>`))}</div>`}
        <div class="mots"><div role="status"><strong>${double && j.id === g.id ? 'Doublé !' : total ? 'Ta somme' : rien ? 'Plus une carte' : compte(s.c.length, 'carte')}</strong><span>${double && j.id === g.id ? `${somme(j.id)} × 2` : total ? (j.id === g.id ? 'sans la doubler' : 'de tes cartes visibles') : ''}</span></div>
          ${!total && (s.c.length || rien ? html`<button class="lien" onClick=${() => poser(s.c.slice(0, -1))}>Annuler${!rien && html`<span class="lu"> la dernière carte</span>`}</button>` : html`<button class="lien" onClick=${() => maj(() => { s.force = 0; })}>Plus une seule</button>`)}</div>
        <output class=${'total' + (String(x.total).length > 2 ? ' long' : '')}>${vide ? '·' : nb(x.total * (double && j.id === g.id ? 2 : 1))}</output>
      </div>
      <button class="cta suite" disabled=${!c.st.pret} onClick=${c.st.faire}>${c.st.texte}</button>
    </footer>`;
}

// On garde 12 cartes, moins 3 par colonne retirée : un autre nombre signale un oubli.
export function alerteSkyjo(p, b) {
  const j = p.joueurs.find((x) => { const s = b.saisies[x.id]; return s.force == null && s.c.length % 3; });
  return j && { titre: `${compte(b.saisies[j.id].c.length, 'carte')} pour ${j.nom} ?`, texte: 'À la fin d’une manche, il reste 12, 9, 6 ou 3 cartes : les colonnes partent par trois.' };
}

/* ---------- Classement et fin ---------- */

// La carte du score chauffe à mesure qu'on approche de la fin.
const chaleur = (n, cible) => style(n < 0 ? -2 : n === 0 ? 0 : n < cible / 3 ? 4 : n < (2 * cible) / 3 ? 8 : n < cible ? 12 : 13);
export const ScoreSkyjo = ({ x, p }) => html`<b class="carte-score" style=${chaleur(x.total, p.reglages.cible)}>${nb(x.total)}</b>`;

export const FinSkyjo = ({ p, qui, pl, score, grand }) => html`<h1 class=${grand}>${qui}<br />${pl ? 's’envolent !' : 's’envole !'}</h1>
  <div class="podium"><${Ciel} /><div class="grande" style=${chaleur(score, p.reglages.cible)}><b>${nb(score)}</b></div><p>le plus petit score</p></div>`;
