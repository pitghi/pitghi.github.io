// Mölkky : un lancer à la fois, dans l'ordre de la table. On touche les quilles tombées, on valide, et c'est au suivant.
import { html, useRef, useLayoutEffect } from './preact-htm.js';
import * as M from './moteur.js';
import { lancer, lanceur, dernierLancer, annulerLancer } from './partie.js';
import { maj, de, s as compte } from './communs.js';
import { Titre } from './pieces.js';
import { Svg, Clairiere } from './dessins.js';
import { RANGS_MOLKKY, quille } from './decors.js';

// Les quilles sont rangées comme sur l'herbe. Aucune ne se distingue tant qu'on ne l'a pas touchée : celle qui ferait gagner,
// dorée au début, serait passée pour une quille déjà choisie.
const Quilles = ({ q, faire }) => html`<div class="quilles" role="group" aria-label="Quilles tombées">${RANGS_MOLKKY.map((rang) => html`<div key=${rang[0]}>${rang.map((n) => html`<button key=${n} aria-pressed=${q.includes(n)} aria-label=${n} onClick=${() => faire(n)}>
  <${Svg} v="0 0 64 100" d=${quille(n, q.includes(n) ? { face: '#A8321F', encre: '#fff' } : {})} /></button>`)}</div>`)}</div>`;

// Un doigt qui rebondit ne compte qu'une fois : ni deux lancers de suite, ni une quille aussitôt relevée.
let dernier = { quoi: null, t: -1000 }; // hors du composant : il est recréé à chaque changement de joueur
const rebond = (quoi) => { const t = performance.now(), oui = dernier.quoi === quoi && t - dernier.t < 300; if (!oui) dernier = { quoi, t }; return oui; };

const raconter = ({ joueur, n }, x, cible) => (!n ? `${joueur.nom} rate${x.elimine ? ', et sort du jeu' : x.rates === 2 ? ' encore : dernière chance' : x.rates ? '' : ' trois fois : retour à zéro'}`
  : x.trop ? `${joueur.nom} dépasse ${cible} : retour à ${x.score}` : `${joueur.nom} marque ${n}, et passe à ${x.score}`);

export function Molkky({ p, b, r, c, corr }) {
  const { etats } = M.deroule(p), j = corr ? p.joueurs.find((x) => x.id === b.actif) || p.joueurs[0] : lanceur(p) || p.joueurs[0];
  const s = b.saisies[j.id], x = etats[j.id], reste = r.cible - x.score, avant = corr ? null : dernierLancer(p), bande = useRef();
  useLayoutEffect(() => { const a = bande.current.querySelector('.actif'); if (a) bande.current.scrollTo({ left: a.offsetLeft - (bande.current.clientWidth - a.offsetWidth) / 2 }); }, [j.id]);
  // Tant que rien n'est validé, les quilles touchées ne sont à personne : si on change de lanceur, elles restent.
  const lieu = corr ? s : b, q = lieu.q || [], n = M.pointsMolkky(q);
  const poser = (l) => { lieu.q = l; if (corr) s.n = M.pointsMolkky(l); };
  const toucher = (k) => !rebond(k) && maj(() => { const l = lieu.q || []; poser(l.includes(k) ? l.filter((x) => x !== k) : [...l, k]); });
  const noter = (l) => !rebond('lancer') && maj(() => lancer(p, l));
  return html`<div class="bande" role="group" aria-label="Joueurs" ref=${bande}>${p.joueurs.map((y) => { const e = etats[y.id], n = b.saisies[y.id].n; return html`<button key=${y.id} class=${(y.id === j.id ? 'actif ' : '') + (!corr && e.elimine ? 'sorti' : '')} disabled=${!corr && (e.elimine || n != null)} aria-pressed=${y.id === j.id} onClick=${() => maj(() => { b.actif = y.id; })}>${y.nom} <b>${corr ? n ?? '·' : e.score}</b>${!corr && !e.elimine && e.rates > 0 && html`<i role="img" aria-label=${compte(e.rates, 'raté')}>${'×'.repeat(e.rates)}</i>`}</button>`; })}</div>
    <div class="plan">
      <div class="viseur"><div><${Titre} nom=${j.nom} suite=${corr ? 'combien ?' : 'à toi !'} />
        <p>${corr ? (s.n == null ? 'Aucun lancer noté.' : s.n ? `${compte(s.n, 'point')} à ce tour.` : 'Lancer raté.') : x.rates === 2 ? `Encore un raté, et c’est ${r.rates === 'zero' ? 'le retour à zéro' : 'l’élimination'}.` : reste <= 12 ? `Il te faut ${reste}, pile.` : 'Une quille : son numéro. Plusieurs : leur nombre.'}</p></div>
        ${!corr && html`<b role="img" aria-label=${`Score ${de(j.nom)} : ${x.score} sur ${r.cible}`}>${x.score}<span>sur ${r.cible}</span></b>`}</div>
      <${Quilles} q=${q} faire=${toucher} />
    </div>
    <footer class="pied">
      ${corr ? html`<div class="deux"><button class="cta creux" aria-pressed=${s.n === 0} onClick=${() => maj(() => poser([]))}>Raté</button><button class="cta creux" aria-pressed=${s.n == null} onClick=${() => maj(() => { s.q = []; s.n = null; })}>Pas lancé</button></div><button class="cta suite" onClick=${c.fin.faire}>${c.fin.texte}</button>`
        : html`<p class="rappel"><span role="status">${avant ? raconter(avant, etats[avant.joueur.id], r.cible) : 'Touche les quilles tombées.'}</span>${avant && html`<button class="lien" onClick=${() => maj(() => annulerLancer(p))}>Annuler</button>`}</p>
          <div class="deux"><button class="cta creux rate" onClick=${() => noter([])}>Raté</button><button class="cta valider" disabled=${!q.length} onClick=${() => noter(q)}>${!q.length ? 'Valider' : n < reste ? `+${compte(n, 'point')}` : n === reste ? `${r.cible} pile !` : `Retombe à ${r.cible / 2}`}</button></div>`}
    </footer>`;
}

/* ---------- Classement et fin ---------- */

export const ScoreMolkky = ({ x, p }) => html`<b>${x.elimine ? html`<small>éliminé</small>` : x.total}</b><div class="planche" aria-hidden="true"><span style=${`width:${x.elimine ? 0 : (x.total / p.reglages.cible) * 100}%`}></span></div>`;

export const FinMolkky = ({ p, e, qui, pl, score, grand }) => html`<h1 class=${grand}>${qui}<br />${score === p.reglages.cible ? '50 pile !' : M.deroule(p).gagnant ? 'reste debout !' : pl ? 'sont en tête !' : 'est en tête !'}</h1>
  <div class="podium"><${Clairiere} n=${score} /></div>`;
