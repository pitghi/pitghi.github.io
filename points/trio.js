// Trio : qui gagne la manche ? On touche son nom, ou on suit les trios et l'app dit qui a gagné.
import { html } from './preact-htm.js';
import * as M from './moteur.js';
import { S, maj, liste, s as compte } from './communs.js';
import { Facons } from './pieces.js';
import { Fiesta } from './dessins.js';
import { teinteTrio } from './decors.js';

const nomDe = (q) => liste(q.map((j) => j.nom));
const gagne = (q) => `${nomDe(q)} ${q.length > 1 ? 'gagnent' : 'gagne'} la manche !`;

// Les numéros qui feraient gagner tout de suite, parmi ceux que personne n'a pris.
const vises = (t, pris) => M.NUMEROS_TRIO.filter((n) => !pris.includes(n) && (n === 7 || t.some((a) => M.liesTrio(a).includes(n))));
function indice(t, r, pris, court) {
  if (r.mode === 'picante' && t.length) return `Vise ${liste(vises(t, pris).map((n) => (court ? `${n}` : `le ${n}`))).replace(/ et (?=(le )?\d+$)/, ' ou ')}`;
  return r.mode === 'picante' ? 'Pas encore de trio' : `Encore ${compte(3 - t.length, 'trio')}${court ? '' : ', ou le 7'}`;
}

export function Trio({ p, b, r, c }) {
  const l = M.equipesTrio(p), v = M.vainqueurTrio(p, b), pris = M.triosDe(p.joueurs, b), suivi = pris.length > 0 || (S.facons.trio === 'trios' && b.gagnant == null);
  const changer = (f) => maj(() => { S.facons.trio = f; b.gagnant = null; if (f !== 'trios') for (const s of Object.values(b.saisies)) s.t = []; });
  const gagnante = (q) => !!v && v[0].id === q[0].id;
  const actif = l.find((q) => q.some((j) => j.id === b.actif)) || l[0];
  const ajouter = (n) => maj(() => { b.gagnant = null; b.saisies[actif[0].id].t.push(n); });
  const enlever = (q, n) => maj(() => { b.gagnant = null; for (const j of q) b.saisies[j.id].t = b.saisies[j.id].t.filter((x) => x !== n); });
  const pied = html`<button class="cta suite" disabled=${!v} onClick=${c.fin.faire}>${c.fin.texte}</button>`;
  const facons = html`<${Facons} nom="Façon de compter" valeur=${suivi ? 'trios' : 'gagnant'} faire=${changer} choix=${[['gagnant', 'Juste le gagnant'], ['trios', 'Suivre les trios']]} />`;
  if (!suivi) return html`<h1>Qui gagne la manche ?</h1><div class="plan">${facons}</div>
    <div class="vainqueur fanions">${l.map((q, i) => html`<button key=${q[0].id} aria-pressed=${gagnante(q)} style=${teinteTrio([1, 3, 2, 4, 8, 12][i % 6])} onClick=${() => maj(() => { b.gagnant = b.gagnant === q[0].id ? null : q[0].id; })}>${nomDe(q)}</button>`)}</div>
    <footer class="pied"><p class="annonce" role="status">${v ? gagne(v) : r.mode === 'picante' ? 'Deux trios liés, ou le trio de 7.' : 'Trois trios, ou le trio de 7.'}</p>${pied}</footer>`;
  return html`<h1>À qui le trio ?</h1><div class="plan">${facons}
      <ul class=${'equipes' + (l.length > 4 ? ' serrees' : '')}>${l.map((q) => { const t = M.triosDe(q, b); return html`<li key=${q[0].id} class=${q === actif ? 'actif' : ''}>
        <button aria-pressed=${q === actif} onClick=${() => maj(() => { b.actif = q[0].id; })}><b>${nomDe(q)}</b><span>${gagnante(q) ? 'C’est gagné !' : indice(t, r, pris, l.length > 4)}</span></button>
        ${t.map((n) => html`<button key=${n} class="trio-gagne" style=${teinteTrio(n)} aria-label=${`Enlever le trio de ${n}`} onClick=${() => enlever(q, n)}>${n}</button>`)}</li>`; })}</ul></div>
    <footer class="pied"><p class="annonce" role="status">${v ? gagne(v) : `Trio pour ${nomDe(actif)} :`}</p>
      <div class="douze" role="group" aria-label=${`Numéro du trio de ${nomDe(actif)}`}>${M.NUMEROS_TRIO.map((n) => html`<button key=${n} style=${teinteTrio(n)} disabled=${!!v || pris.includes(n)} onClick=${() => ajouter(n)}>${n}</button>`)}</div>${pied}</footer>`;
}

/* ---------- Classement et fin ---------- */

// Un fanion par manche gagnée.
export const ScoreTrio = ({ x }) => html`<span class="gagnees" aria-hidden="true">${Array.from({ length: Math.min(x.total, 7) }, (_, i) => html`<i key=${i} style=${teinteTrio([1, 2, 3, 4, 8, 12, 5][i])}></i>`)}</span><b aria-label=${compte(x.total, 'manche gagnée', 'manches gagnées')}>${x.total}</b>`;

export const FinTrio = ({ qui, pl, score, grand }) => html`<h1 class=${grand}>${qui}<br />${pl ? 'mettent le feu !' : 'met le feu !'}</h1>
  <div class="podium"><${Fiesta} /></div><p class="annonce">${compte(score, 'manche gagnée', 'manches gagnées')}</p>`;
