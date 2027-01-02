// Le Roi des Nains : on recopie d'abord ce que dit la quête, puis chacun annonce ce qu'il a gagné.
import { html } from './preact-htm.js';
import * as M from './moteur.js';
import { maj, figer, nb, plus, Croix, Moins, Plus } from './communs.js';
import { Pied, Titre, Chiffres, suite } from './pieces.js';
import { Svg, Roi } from './dessins.js';
import { blason, PEUPLES } from './decors.js';

const RAYONS = [['Couleurs', ['chevalier', 'nain', 'gobelin']], ['Cartes', ['roi', 'dame', 'troisquatre', 'sixsept', 'carte']], ['Plis', ['pli', 'fin', 'serie', 'voisin', 'objectif']]];
const Blason = ({ o }) => (PEUPLES[o] ? html`<${Svg} k="blason" v="0 0 24 26" d=${blason(o)} />` : null);

// « 2 × 3 − 1 × 3 + 3 »
const detail = (s, l) => [...l.map(([o, v]) => [v < 0, `${s.n[o] || 0} × ${Math.abs(v)}`]), ...(s.carte ? [[s.carte < 0, `${Math.abs(s.carte)}`]] : [])]
  .map(([moins, t], i) => `${moins ? (i ? ' − ' : '−') : i ? ' + ' : ''}${t}`).join('');

// Une valeur passe de +1 à −1 : une quête ne vaut jamais zéro.
const cran = (v, d) => { const n = Math.max(-20, Math.min(20, v + d)); return n || d; };

function Quete({ p, b, corr }) {
  const l = b.tuile, mettre = (t) => maj(() => { b.tuile = t; });
  const toucher = (o) => {
    if (l.some(([x]) => x === o)) return mettre(l.filter(([x]) => x !== o));
    if (l.length === M.LIGNES_TUILE) return undefined;
    const v = M.OBJETS_NAINS[o].points;
    return mettre([...l, [o, l.length && l[0][1] > 0 ? -v : v]]); // sur une tuile, ce qu'on cherche et ce qu'on fuit vont par paire
  };
  const compter = (t) => { figer(); maj(() => { if (t) b.tuile = t; b.phase = 'plis'; }); scrollTo(0, 0); };
  return html`<h1>Que dit la quête ?</h1><p class="aide">Qui a le 5 Chevalier la choisit. Qui a le 5 Gobelin commence.</p>
    <div class="plan">
      <div class="tuile">${l.length ? l.map(([o, v], i) => html`<div key=${o} class="ligne-quete">
        <span><${Blason} o=${o} />${M.OBJETS_NAINS[o].nom}</span>
        <div class="pas" role="group" aria-label=${`Valeur : ${M.OBJETS_NAINS[o].nom}`}>${[-1, 1].map((d) => html`<button style=${`order:${d}`} aria-label=${d < 0 ? 'Un de moins' : 'Un de plus'} onClick=${() => mettre(l.map((x, k) => (k === i ? [o, cran(v, d)] : x)))}><${d < 0 ? Moins : Plus} /></button>`)}
          <button class="valeur" aria-label=${`${plus(v)}, changer le signe`} onClick=${() => mettre(l.map((x, k) => (k === i ? [o, -v] : x)))}>${plus(v)}</button></div>
        <button class="carre" aria-label=${`Enlever : ${M.OBJETS_NAINS[o].nom}`} onClick=${() => toucher(o)}><${Croix} /></button></div>`) : html`<p>Touche ce qu’elle fait compter, puis règle les points.</p>`}</div>
      ${RAYONS.map(([titre, objets]) => html`<div class="rayon" role="group" aria-label=${titre}>${objets.map((o) => { const on = l.some(([x]) => x === o); return html`<button key=${o} class=${o} aria-pressed=${on} disabled=${!on && l.length === M.LIGNES_TUILE} onClick=${() => toucher(o)}><${Blason} o=${o} />${M.OBJETS_NAINS[o].court || M.OBJETS_NAINS[o].nom}</button>`; })}</div>`)}
    </div>
    <footer class="pied">
      <p class="rappel"><span>Quête trop spéciale ?</span><button class="lien" onClick=${() => compter([])}>Taper les points</button></p>
      <button class="cta suite" disabled=${!l.length} onClick=${() => compter()}>${corr ? 'Revoir les comptes' : 'La donne est jouée'}</button>
    </footer>`;
}

export function Nains({ p, b, j, s, c, corr }) {
  if (b.phase === 'tuile') return html`<${Quete} p=${p} b=${b} corr=${corr} />`;
  const l = b.tuile, x = M.scoreNains(s, l), n = p.joueurs.length, pret = M.estSaisi(p, b, j.id);
  const changer = html`<button class="lien" onClick=${() => { figer(); maj(() => { b.phase = 'tuile'; }); scrollTo(0, 0); }}>${l.length ? 'Changer la quête' : 'Choisir la quête'}</button>`;
  if (!l.length) return html`<${Titre} nom=${j.nom} suite="tes points ?" />
    <div class="plan"><${Chiffres} valeur=${s.force} max=${99} noter=${(v) => maj(() => { s.force = v; })} /></div>
    <${Pied} c=${{ ...c, force: false }} message="Cette donne" calcul="gagnés ou perdus" total=${s.force == null ? '–' : plus(s.force)} lien=${changer} />`;
  const noter = (o, v) => maj(() => { s.n[o] = v; s.force = null; });
  const autres = (o) => p.joueurs.filter((y) => y.id !== j.id).map((y) => b.saisies[y.id].n[o]);
  return html`<${Titre} nom=${j.nom} suite="qu’as-tu pris ?" />
    <div class="plan">${l.map(([o, v]) => {
      const q = M.OBJETS_NAINS[o], max = q.max(n), a = autres(o), reste = q.en && a.every((y) => y != null) ? q.en(n) - a.reduce((t, y) => t + y, 0) : null;
      return html`<section key=${o} class=${`compteur ${o}`}>
        <h2><${Blason} o=${o} />${q.nom} <span>${plus(v)} ${max > 1 ? 'chacun' : ''}</span>${reste != null && reste >= 0 && html`<em>il en reste ${reste}</em>`}</h2>
        <div class=${'nombres' + (max < 8 ? ' peu' : '')} role="group" aria-label=${q.nom}>${max === 1 ? [[0, 'Raté'], [1, 'Réussi']].map(([y, t]) => html`<button aria-pressed=${s.n[o] === y} onClick=${() => noter(o, y)}>${t}</button>`)
          : suite(max + 1).map((y) => html`<button key=${y} aria-pressed=${s.n[o] === y} onClick=${() => noter(o, y)}>${y}</button>`)}</div></section>`; })}
      <div class="ligne-quete speciale"><span>Carte spéciale <small>ses points, si elle en donne</small></span>
        <div class="pas" role="group" aria-label="Points de la carte spéciale">${[-1, 1].map((d) => html`<button style=${`order:${d}`} aria-label=${d < 0 ? 'Moins' : 'Plus'} onClick=${() => maj(() => { s.carte = s.carte ? s.carte + d : 3 * d; s.force = null; })}><${d < 0 ? Moins : Plus} /></button>`)}<output>${plus(s.carte || 0)}</output></div></div>
    </div>
    <${Pied} c=${c} message=${pret ? (x.total > 0 ? 'Bien joué !' : x.total < 0 ? 'Aïe !' : 'Ni gagné, ni perdu') : 'Compte tes prises'}
      calcul=${pret ? detail(s, l) : 'dans les plis que tu as gagnés'} total=${pret ? plus(x.total) : '–'}
      lien=${!c.force && html`<div>${changer} <button class="lien" onClick=${c.taper}>Taper le score</button></div>`} />`;
}

// Ce que la table a compté doit tomber juste : on prévient si une carte ou un pli manque.
export function alerteNains(p, b) {
  const l = p.joueurs.map((j) => b.saisies[j.id]), n = p.joueurs.length;
  if (l.some((s) => s.force != null)) return null;
  for (const [o] of b.tuile) {
    const q = M.OBJETS_NAINS[o];
    if (!q.en) continue;
    const vus = l.reduce((a, s) => a + (s.n[o] || 0), 0), en = q.en(n), d = vus > en + (q.plus || 0) ? vus - en : vus < en ? vus - en : 0;
    if (d) return { titre: d > 0 ? `${d} de trop` : `Il en manque ${-d}`, texte: `${q.nom} : vous en avez compté ${vus} à vous tous, il y en a ${en} dans la donne.` };
  }
  return null;
}

/* ---------- Fin ---------- */

export const FinNains = ({ qui, pl, score, grand }) => html`<h1 class=${grand}>${qui}<br />${pl ? 'montent sur le trône !' : 'monte sur le trône !'}</h1>
  <div class="podium"><${Roi} /><p><b>${nb(score)}</b>${Math.abs(score) > 1 ? 'points' : 'point'}</p></div>`;
