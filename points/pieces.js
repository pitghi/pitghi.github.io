// Les pièces que plusieurs écrans de saisie partagent.
import { html, useState, useLayoutEffect, useRef } from './preact-htm.js';
import * as M from './moteur.js';
import { Moins, Plus, Retirer, nb } from './communs.js';

export const suite = (n) => Array.from({ length: n }, (_, i) => i);
export const bascule = (l, v) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]);

// Les prénoms, pour sauter d'un joueur à l'autre et voir qui est déjà compté.
export function Bande({ p, b, pts, choisir, debut }) {
  const ref = useRef();
  useLayoutEffect(() => { const a = ref.current.querySelector('.actif'); if (a) ref.current.scrollTo({ left: a.offsetLeft - (ref.current.clientWidth - a.offsetWidth) / 2 }); }, [b.actif]);
  return html`<div class="bande" role="group" aria-label="Joueurs" ref=${ref}>${debut}${p.joueurs.map((x) => {
    const fait = M.estSaisi(p, b, x.id);
    return html`<button key=${x.id} class=${(x.id === b.actif ? 'actif ' : '') + (fait ? 'fait' : '')} aria-pressed=${x.id === b.actif} onClick=${() => choisir(x.id)}>${x.nom}${fait && html` <b>${nb(pts[x.id] ?? 0)}</b>`}</button>`;
  })}</div>`;
}

export const Pas = ({ nom, valeur, min, max, faire }) => html`<div class="pas" role="group" aria-label=${nom}>
  <button aria-label=${`Enlever 1 : ${nom}`} disabled=${valeur == null || valeur <= min} onClick=${() => faire(valeur - 1)}><${Moins} /></button>
  <output>${valeur ?? '?'}</output>
  <button aria-label=${`Ajouter 1 : ${nom}`} disabled=${valeur != null && valeur >= max} onClick=${() => faire(valeur == null ? min : valeur + 1)}><${Plus} /></button>
</div>`;

export function Pied({ c, message, calcul, total, children, lien }) {
  const { st, force, taper, effacer } = c;
  return html`<footer class="pied">
    ${children}
    <div class="bilan">
      <div class="mots"><div role="status"><strong>${force ? 'Score tapé' : message}</strong><span>${force ? 'à la main' : calcul}</span></div>
        ${lien || html`<button class="lien" onClick=${force ? effacer : taper}>${force ? 'Revenir au calcul' : 'Taper le score'}</button>`}</div>
      ${total !== '' && html`<button class=${'total' + (String(total).length > 3 ? ' long' : '')} aria-label=${`Total : ${total}. Taper un autre score`} onClick=${taper}>${total}</button>`}
    </div>
    <button class="cta suite" disabled=${!st.pret} onClick=${st.faire}>${st.texte}</button>
  </footer>`;
}

export const Titre = ({ nom, lien = ',', suite: reste }) => html`<h1 class=${nom.length > 9 ? 'long' : ''}>${nom}${lien} <span>${reste}</span></h1>`;

// Deux façons de noter la même chose. Le choix est retenu pour la prochaine fois.
export const Facons = ({ nom, choix, valeur, faire }) => html`<div class="facons" role="group" aria-label=${nom}>${choix.map(([v, t]) => html`<button key=${v} aria-pressed=${v === valeur} onClick=${() => faire(v)}>${t}</button>`)}</div>`;

// Pavé à chiffres posé dans l'écran, avec le signe. Le premier chiffre remplace la valeur, les suivants s'ajoutent à droite.
export function Chiffres({ valeur, max, noter }) {
  const [frappe, setFrappe] = useState(false), [moins, setMoins] = useState(valeur < 0);
  const poser = (n, f) => { setFrappe(f); noter(n && moins ? -n : n); }, a = Math.abs(valeur || 0);
  const chiffre = (d) => { const n = frappe && valeur != null ? a * 10 + d : d; poser(n > max ? d : n, true); };
  return html`<div class="pave">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => html`<button key=${d} onClick=${() => chiffre(d)}>${d}</button>`)}
    <button class="signe" aria-label="Score négatif" aria-pressed=${moins} onClick=${() => { setMoins(!moins); if (valeur) noter(-valeur); }}>${nb(-1)[0]}</button><button onClick=${() => chiffre(0)}>0</button>
    <button aria-label="Effacer" onClick=${() => (frappe && a > 9 ? poser(Math.floor(a / 10), true) : poser(null, false))}><${Retirer} /></button></div>`;
}
