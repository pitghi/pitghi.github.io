// La saisie d'une manche. Le même déroulé partout (un joueur, un total, « Au tour de… »), un décor et des touches par jeu.
// Les jeux arrivés ensuite ont chacun leur fichier ; ceux du début sont ici.
import { html, useState, useLayoutEffect, useRef } from './preact-htm.js';
import * as M from './moteur.js';
import { prochain, valider, enregistrerCorrection, supprimerManche } from './partie.js';
import { S, maj, figer, aller, revenir, Barre, Clavier, Confirmer, Fleche, Retirer, de, nb, plus, s as compte, mot, leMot, ceMot, Maj } from './communs.js';
import { Bande, Pas, Pied, Titre, suite, bascule } from './pieces.js';
import { Horizon, Bete, Svg, CARTE_UNO, COULEURS_UNO, ENCRES_FLIP, carteSix } from './dessins.js';
import { Skyjo, alerteSkyjo } from './skyjo.js';
import { Nains, alerteNains } from './nains.js';
import { Trio } from './trio.js';
import { Molkky } from './molkky.js';

/* ---------- Skull King ---------- */

// Aucune pièce ne se distingue tant qu'on n'a rien touché : entourer le pari le faisait passer pour un choix déjà fait.
const Pieces = ({ max, valeur, faire, nom }) => html`<div class="pieces" role="group" aria-label=${nom}>${suite(max + 1).map((n) => html`<button
  class=${valeur == null ? '' : n === valeur ? 'choisie' : n && n < valeur ? 'pleine' : 'vide'} aria-pressed=${n === valeur} onClick=${() => faire(n)}>${n}</button>`)}</div>`;

function Paris({ p, b, j, c }) {
  const mis = p.joueurs.filter((x) => b.saisies[x.id].pari != null), total = mis.reduce((a, x) => a + b.saisies[x.id].pari, 0);
  const reste = p.joueurs.length - mis.length, grille = useRef();
  useLayoutEffect(() => { grille.current.querySelector('.actif')?.scrollIntoView({ block: 'nearest' }); }, [j.id]);
  const noter = (n) => maj(() => {
    b.saisies[j.id].pari = n;
    delete b.saisies[j.id].harry;
    const x = prochain(p, b, j.id, (y) => b.saisies[y.id].pari != null);
    if (x) b.actif = x.id;
  });
  const changerCartes = (n) => maj(() => {
    b.cartes = n;
    for (const s of Object.values(b.saisies)) { if (s.pari > n) s.pari = null; if (s.plis > n) s.plis = null; delete s.harry; }
  });
  return html`<div class="haut"><${Horizon} ext=${p.reglages.version === 'extension'} />
      ${reste ? html`<${Titre} nom=${j.nom} suite="ton pari ?" />` : html`<h1>Les paris sont faits</h1>`}</div>
    <div class="plan"><div class="parchemin">
      <div class="ligne"><div><b>Cartes</b> <span>par joueur</span></div><${Pas} nom="cartes distribuées" valeur=${b.cartes} min=${1} max=${10} faire=${changerCartes} /></div>
      <div class="paris" ref=${grille}>${p.joueurs.map((x) => html`<button key=${x.id} class=${x.id === b.actif ? 'actif' : ''} aria-pressed=${x.id === b.actif} onClick=${() => c.choisir(x.id)}><span>${x.nom}</span><b>${b.saisies[x.id].pari ?? '·'}</b></button>`)}</div>
    </div></div>
    <footer class="pied">
      <p class="compte" role="status">${reste ? `${total} ${total > 1 ? 'plis annoncés' : 'pli annoncé'}, ${b.cartes} à prendre` : total === b.cartes ? 'Autant de plis annoncés que de cartes.' : total > b.cartes ? `${compte(total - b.cartes, 'pli')} de trop : ça va se battre.` : `${compte(b.cartes - total, 'pli')} dont personne ne veut.`}</p>
      <${Pieces} nom=${`Pari ${de(j.nom)}`} max=${b.cartes} valeur=${b.saisies[j.id].pari} faire=${noter} />
      <button class="cta suite" disabled=${reste > 0} onClick=${() => { maj(() => { b.phase = 'plis'; b.actif = (p.joueurs.find((x) => !M.estSaisi(p, b, x.id)) || p.joueurs[0]).id; }); scrollTo(0, 0); }}>${reste ? `Encore ${compte(reste, 'pari')}` : 'Compter les plis'}</button>
    </footer>`;
}

function Skull({ p, b, j, s, r, c, corr }) {
  if (b.phase === 'paris' && !corr) return html`<${Paris} p=${p} b=${b} j=${j} c=${c} />`;
  const ok = s.pari != null && s.plis != null, x = ok || s.force != null ? M.scoreSkull(s, b.cartes, r) : null;
  const harry = s.harry || 0, tours = M.toursHarry(s, b.cartes);
  const poser = (k, v) => maj(() => { s[k] = v; s.force = null; if (s.harry && !M.toursHarry(s, b.cartes).includes(s.harry)) s.harry = 0; });
  // Les bonus n'apparaissent que s'ils peuvent rapporter : pari exact, ou option choisie.
  const utiles = ok && (x.tenu || (r.comptage === 'rascal' ? x.demi : r.bonusRates));
  const jetons = utiles ? M.bonusSkull(r).filter((k) => x.tenu || !k.exact) : [], mis = Object.values(s.bonus).some(Boolean) || s.rascal || harry;
  const calcul = ok && [`${M.pariFinal(s) ? 'Plis' : 'Pari zéro'} : ${nb(x.base)}`, x.bonus && `bonus : ${nb(x.bonus)}`, x.mise && `Rascal : ${nb(x.mise)}`].filter(Boolean).join(', ');
  return html`<div class="haut"><${Horizon} ext=${r.version === 'extension'} /><${Titre} nom=${j.nom} suite="pari tenu ?" /></div>
    <div class="plan"><div class="parchemin">
      <div class=${'ligne' + (corr ? '' : ' fixe')}><div><b>Pari</b> <span>${harry ? `${s.pari} annoncé${s.pari > 1 ? 's' : ''}, Harry ${plus(harry)}` : s.pari > 1 ? 'plis annoncés' : 'pli annoncé'}</span></div>
        ${r.comptage === 'rascal' && html`<button class="boulet" aria-label="Boulet de canon" aria-pressed=${!!s.boulet} onClick=${() => poser('boulet', !s.boulet)}><b>Boulet</b><span>15/carte</span></button>`}${corr
        ? html`<${Pas} nom="pari" valeur=${s.pari} min=${0} max=${b.cartes} faire=${(n) => poser('pari', n)} />` : html`<output class="dit">${M.pariFinal(s) ?? '?'}</output>`}</div>
      <h2>Plis <span>vraiment gagnés</span></h2>
      <${Pieces} nom=${`Plis ${de(j.nom)}`} max=${b.cartes} valeur=${s.plis} faire=${(n) => poser('plis', n)} />
      ${ok && html`<h2>${utiles ? 'Bonus' : 'Bonus perdus'} ${mis ? html`<button class="lien" onClick=${() => maj(() => { s.bonus = {}; s.rascal = 0; s.harry = 0; s.force = null; })}>Effacer</button>` : utiles && html`<span>touche ce que tu as</span>`}</h2>
      <div class="jetons">${jetons.map((k) => { const n = s.bonus[k.cle] || 0; return html`<button key=${k.cle} aria-pressed=${n > 0} aria-label=${`${k.dit}, ${plus(k.points)}${n ? `, ${n} compté` : ''}`} onClick=${() => poser('bonus', { ...s.bonus, [k.cle]: n >= k.max ? 0 : n + 1 })}>
          <b>${k.nom}${k.teintes && html`<i>${k.teintes.map((t) => html`<u style=${`background:${t}`}></u>`)}</i>`}</b><span>${n > 1 ? `${n} × ` : ''}${n > 1 ? nb(k.points) : plus(k.points)}</span></button>`; })}
        <button aria-pressed=${s.rascal > 0} aria-label=${`Mise de Rascal : ${s.rascal || 0}`} onClick=${() => poser('rascal', s.rascal >= 20 ? 0 : (s.rascal || 0) + 10)}><b>Rascal</b><span>${s.rascal ? plus(x.tenu ? s.rascal : -s.rascal) : 'mise'}</span></button>
        <button disabled=${tours.length < 2} aria-pressed=${harry !== 0} aria-label=${`Harry le Géant : ${harry ? `pari ${plus(harry)}` : 'pari inchangé'}`} onClick=${() => poser('harry', tours[(tours.indexOf(harry) + 1) % tours.length])}><b>Harry</b><span>pari ${harry ? plus(harry) : '±1'}</span></button></div>`}
    </div></div>
    <${Pied} c=${c} message=${!ok ? 'Combien de plis ?' : x.tenu ? 'Pari tenu !' : 'Pari raté !'} calcul=${calcul || `${compte(b.cartes, 'carte')} dans cette manche`} total=${x ? nb(x.total) : ''} />`;
}

/* ---------- Uno ---------- */

const BANDES = [
  { k: 'bleu', nom: 'Chiffres', dit: 'leur valeur', cle: 'chiffres', cartes: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'] },
  { k: 'jaune', nom: 'Actions', dit: '20 chacune', cle: 'actions', cartes: ['plus2', 'inversion', 'passe'] },
  { k: 'vert', nom: 'Jokers', dit: '50 chacun', cle: 'jokers', cartes: ['joker', 'plus4', 'special'] },
];
const NOMS_UNO = { plus2: '+2', inversion: 'Inversion', passe: 'Passe ton tour', joker: 'Joker', plus4: 'Joker +4', special: 'Autre Joker' };

function Uno({ p, b, j, s, r, c }) {
  const chacun = r.comptage === 'chacun', g = p.joueurs.find((x) => x.id === b.gagnant);
  const designer = (id) => maj(() => {
    // Le tas déjà compté suit le gagnant si on s'était trompé de personne.
    if (!chacun && g && g.id !== id) [b.saisies[g.id], b.saisies[id]] = [b.saisies[id], b.saisies[g.id]];
    if (chacun) Object.assign(b.saisies[id], M.saisieVide('uno'));
    b.gagnant = id; b.choix = false;
    b.actif = chacun ? p.joueurs.find((x) => x.id !== id).id : id;
  });
  if (!g || b.choix) return html`<h1>Qui a fini ?</h1>
    <div class="plan vainqueur">${p.joueurs.map((x, i) => html`<button key=${x.id} aria-pressed=${x.id === b.gagnant} style=${`--c:${COULEURS_UNO[i % 4][0]};--e:${COULEURS_UNO[i % 4][1]}`} onClick=${() => { figer(); designer(x.id); scrollTo(0, 0); }}>${x.nom}</button>`)}</div>`;
  const x = M.scoreUno(s), poser = (pile) => maj(() => { s.pile = pile; s.force = null; });
  const changer = html`<button class="lien" onClick=${() => maj(() => { b.choix = true; })}>Changer</button>`;
  return html`${chacun ? html`<${Titre} nom=${j.nom} suite=${html`que te <i>reste-t-il ?</i>`} />` : html`<${Titre} nom=${g.nom} lien=" a fini !" suite=${html`Que <i>reste-t-il</i> aux autres ?`} />`}
    <div class="plan">${BANDES.map((d) => html`<section class=${'couleur ' + d.k}>
      <div class="somme"><b>${x[d.cle]}</b><div><strong>${d.nom}</strong><span>${d.dit}</span></div></div>
      <div class="cartes">${d.cartes.map((k) => { const n = s.pile.filter((y) => y === k).length; return html`<button key=${k} class=${CARTE_UNO[k] ? 'carte' : 'chiffre'} aria-label=${`${NOMS_UNO[k] || k}${n ? `, ${n} compté` : ''}`} onClick=${() => poser([...s.pile, k])}>${CARTE_UNO[k] ? html`<${Svg} v="0 0 100 144" d=${CARTE_UNO[k]} />` : k}${n > 0 && html`<i>${n}</i>`}</button>`; })}</div>
    </section>`)}</div>
    <${Pied} c=${c} message=${chacun ? `${g.nom} a fini` : `Pour ${g.nom}`} calcul=${s.pile.length ? [x.chiffres, x.actions, x.jokers].filter((v, i) => v || (!i && !x.actions && !x.jokers)).join(' + ') : 'Touche chaque carte restante'} total=${s.pile.length || x.force ? x.total : '·'}
      lien=${s.pile.length && !x.force ? html`<div><button class="lien" aria-label="Annuler la dernière carte" onClick=${() => poser(s.pile.slice(0, -1))}>Annuler</button> ${changer}</div>` : !x.force && html`<div>${changer} <button class="lien" onClick=${c.taper}>Taper le score</button></div>`} />`;
}

/* ---------- 6 qui prend ---------- */

const VD = '#2A1247';
const CARTES_SIX = [[1, '8', '#E4D6FA', VD, 'carte ordinaire'], [2, '35', '#8FD3F0', VD, 'finit par 5'], [3, '70', '#FFD02E', VD, 'finit par 0'], [5, '44', '#F2542D', VD, 'double'], [7, '55', '#6B3FA6', '#fff', 'le 55']];

function Six({ p, b, j, s, r, c, avant }) {
  const [frappe, setFrappe] = useState(false); // vrai tant qu'on tape un nombre : le chiffre suivant s'ajoute à droite
  const t = s.tetes, noter = (n, f) => { setFrappe(f); maj(() => { s.tetes = n; }); };
  const chiffre = (d) => { const n = frappe && t != null ? t * 10 + d : d; noter(n > M.TETES_MAX ? d : n, true); };
  const tout = avant[j.id] + (t || 0), cible = r.cible;
  return html`<${Titre} nom=${j.nom} suite="qu’as-tu ramassé ?" />
    <div class="plan"><div class="table-blanche">
      <div class="cinq">${CARTES_SIX.map(([n, num, f, e, dit]) => html`<button key=${n} aria-label=${`Ajouter ${compte(n, 'tête')}, ${dit}`} onClick=${() => noter(Math.min(M.TETES_MAX, (t || 0) + n), false)}><${Svg} v="0 0 58 66" d=${carteSix(n, num, f, e)} /><span>+${n}</span></button>`)}</div>
      <div class="pave">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => html`<button key=${d} onClick=${() => chiffre(d)}>${d}</button>`)}
        <button class="mot-touche" onClick=${() => noter(0, false)}>Rien</button><button onClick=${() => chiffre(0)}>0</button>
        <button aria-label="Effacer" onClick=${() => (frappe && t > 9 ? noter(Math.floor(t / 10), true) : noter(null, false))}><${Retirer} /></button></div>
    </div></div>
    <footer class="pied">
      <div class="bilan"><${Bete} /><output class="total" aria-live="polite">${t == null ? '·' : `+${t}`}</output></div>
      <div class="jauge-mots"><span>${compte(tout, 'tête')} sur ${cible}</span><span>${tout >= cible ? 'La partie s’arrête !' : `Encore ${cible - tout} avant la fin`}</span></div>
      <div class="jauge"><span style=${`width:${Math.min(100, (tout / cible) * 100)}%`}></span></div>
      <button class="cta suite" disabled=${!c.st.pret} onClick=${c.st.faire}>${c.st.texte}</button>
    </footer>`;
}

/* ---------- Flip 7 et Vengeance ---------- */

const Fentes = ({ n }) => html`<div class="fentes" aria-hidden="true">${suite(7).map((i) => html`<span class=${i < n ? 'pleine' : ''}></span>`)}</div>`;
// Un Stop reçu d'entrée, une dernière carte volée ou défaussée : on peut finir la manche sans une seule carte.
function sansCarte(s, c) {
  if (s.n.length || s.m.length || s.saute) return { c };
  if (s.force === 0) return { rien: true, c: { ...c, force: false }, lien: html`<button class="lien" onClick=${c.effacer}>Annuler</button>` };
  return { c, lien: !c.force && html`<div><button class="lien" onClick=${() => maj(() => { s.force = 0; })}>Aucune carte</button> <button class="lien" onClick=${c.taper}>Taper le score</button></div>` };
}
const messageFlip = (x, q) => (x.saute ? 'Sauté !' : x.flip7 ? 'Flip 7 !' : x.zero ? 'Zéro pointé !' : !q ? 'À toi de jouer' : q === 6 ? 'Encore une !' : compte(q, 'numéro'));

function Flip({ j, s, c }) {
  const x = M.scoreFlip(s), vide = !s.n.length && !s.m.length && !s.saute, sans = sansCarte(s, c);
  const poser = (k, v) => maj(() => { s[k] = v; s.saute = false; s.force = null; });
  const calcul = s.saute ? 'Un doublon, tout est perdu' : sans.rien ? 'pas de point cette fois' : vide ? 'Touche les cartes devant toi' : [x.double ? `${x.numeros} × 2` : x.numeros, x.plus, x.flip7 && 15].filter((v, i) => v || !i).join(' + ');
  return html`<${Titre} nom=${j.nom} suite="touche tes cartes" />
    <div class=${'plan' + (s.saute ? ' saute' : '')}>
      <div class="grille">${suite(13).map((n) => { const v = String(n), on = s.n.includes(v); return html`<button key=${n} aria-pressed=${on} disabled=${!on && s.n.length === 7} style=${`--c:${ENCRES_FLIP[n]}`} onClick=${() => poser('n', bascule(s.n, v))}>${n}</button>`; })}
        <button class="doublon" aria-pressed=${s.saute} onClick=${() => maj(() => { s.saute = !s.saute; s.force = null; })}>Doublon</button></div>
      <h2>Cartes bonus</h2>
      <div class="mods">${M.MODIFS_FLIP.map((v) => html`<button key=${v} aria-label=${`Bonus ${v}`} aria-pressed=${s.m.includes(v)} onClick=${() => poser('m', bascule(s.m, v))}>${v}</button>`)}</div>
    </div>
    <${Pied} c=${sans.c} lien=${sans.lien} message=${sans.rien ? 'Aucune carte' : messageFlip(x, s.n.length)} calcul=${calcul} total=${vide && !x.force ? '·' : x.total}><${Fentes} n=${s.saute ? 0 : s.n.length} /><//>`;
}

const CARTES_VENG = [...suite(14).map(String), '13b'];
function Vengeance({ p, j, s, r, c }) {
  const x = M.scoreVeng(s, r), vide = !s.n.length && !s.m.length && !s.saute, sp = r.mode === 'sanspitie', sans = sansCarte(s, c);
  const poser = (k, v) => maj(() => { s[k] = v; s.force = null; if (k === 'n') { s.saute = false; if (v.length < 7) s.cible = null; } });
  const victime = x.offert && p.joueurs.find((y) => y.id === s.cible);
  const calcul = s.saute ? (sp && x.moins ? `Un doublon, et ${nb(-x.moins)}` : 'Un doublon, tout est perdu') : sans.rien ? 'pas de point cette fois' : vide ? 'Touche les cartes devant toi' : x.zero ? 'Seul un Flip 7 te sauve'
    : `${x.numeros}${x.moitie ? ' ÷ 2' : ''}${x.moins ? ` − ${x.moins}` : ''}${x.flip7 && !x.offert ? ' + 15' : ''}`;
  return html`<${Titre} nom=${j.nom} suite="touche tes cartes" />
    <div class=${'plan' + (s.saute ? ' saute' : '')}>
      <div class="grille">${CARTES_VENG.map((v) => { const on = s.n.includes(v); return html`<button key=${v} class=${v === '0' || v.startsWith('13') ? 'rouge' : ''} aria-label=${v === '13b' ? 'Deuxième 13' : v} aria-pressed=${on} disabled=${!on && s.n.length === 7} onClick=${() => poser('n', bascule(s.n, v))}>${M.valeurVeng(v)}</button>`; })}</div>
      <div class="duo"><button disabled=${vide} onClick=${() => maj(() => Object.assign(s, M.saisieVide('veng')))}>Tout effacer</button><button class="doublon" aria-pressed=${s.saute} onClick=${() => maj(() => { s.saute = !s.saute; s.cible = null; s.force = null; })}>Doublon</button></div>
      ${x.flip7 && sp && html`<h2>Tes 15 points</h2><div class="cible"><button aria-pressed=${!x.offert} onClick=${() => poser('cible', null)}>Pour toi, +15</button>${p.joueurs.filter((y) => y.id !== j.id).map((y) => html`<button key=${y.id} aria-pressed=${s.cible === y.id} onClick=${() => poser('cible', y.id)}>${y.nom}, −15</button>`)}</div>`}
      <h2>Cartes malus</h2>
      <div class="mods">${M.MODIFS_VENG.map((v) => html`<button key=${v} aria-label=${`Malus ${v}`} aria-pressed=${s.m.includes(v)} onClick=${() => poser('m', bascule(s.m, v))}>${v}</button>`)}</div>
    </div>
    <${Pied} c=${sans.c} lien=${sans.lien} message=${sans.rien ? 'Aucune carte' : victime ? `−15 pour ${victime.nom}` : messageFlip(x, s.n.length)} calcul=${calcul} total=${vide && !x.force ? '·' : nb(x.total)}><${Fentes} n=${s.saute ? 0 : s.n.length} /><//>`;
}

/* ---------- L'écran ---------- */

const ECRANS = { skull: Skull, uno: Uno, six: Six, flip: Flip, veng: Vengeance, skyjo: Skyjo, nains: Nains, trio: Trio, molkky: Molkky };

// Un compte impossible ou inhabituel : on prévient avant de valider, sans bloquer.
function alerte(p, b) {
  if (p.jeu === 'skyjo') return alerteSkyjo(p, b);
  if (p.jeu === 'nains') return alerteNains(p, b);
  const l = p.joueurs.map((j) => b.saisies[j.id]);
  if (p.jeu === 'skull' && !l.some((s) => s.force != null)) {
    const plis = l.reduce((a, s) => a + (s.plis || 0), 0), d = plis - b.cartes;
    if (d > 0) return { titre: `${compte(d, 'pli')} de trop`, texte: `Vous avez compté ${compte(plis, 'pli')} pour ${compte(b.cartes, 'carte')} chacun.` };
    if (d < 0 && p.joueurs.length > 2) return { titre: `Il manque ${compte(-d, 'pli')}`, texte: `Vous avez compté ${compte(plis, 'pli')} pour ${compte(b.cartes, 'carte')} chacun. C’est normal si un pli a été détruit, par le Kraken par exemple.` };
  }
  const tetes = p.jeu === 'six' ? l.reduce((a, s) => a + (s.tetes || 0), 0) : 0;
  if (tetes > M.TETES_MAX) return { titre: 'Trop de têtes', texte: `Vous avez compté ${tetes} têtes, le jeu entier n’en a que ${M.TETES_MAX}.` };
  return null;
}

export function Manche({ jeu, n }) {
  const p = S.parties[jeu], corr = n != null, b = corr ? p.correction : p.brouillon, r = p.reglages;
  const [fen, setFen] = useState(null);
  const j = p.joueurs.find((x) => x.id === b.actif) || p.joueurs[0], s = b.saisies[j.id];
  const choisir = (id) => maj(() => { b.actif = id; });
  const finir = () => {
    if (corr) { maj(() => enregistrerCorrection(p)); revenir(`#/${jeu}/classement`); } else { maj(() => valider(p)); aller(`#/${jeu}/classement`, true); }
  };
  const verifier = () => { const a = alerte(p, b); if (a) setFen({ quoi: 'alerte', ...a }); else finir(); };
  const x = prochain(p, b, j.id), pret = M.estSaisi(p, b, j.id), fin = { texte: corr ? 'Enregistrer' : `Valider ${leMot(jeu)}`, faire: verifier };
  const c = {
    fin,
    choisir, taper: () => setFen({ quoi: 'score' }), force: s.force != null, effacer: () => maj(() => { s.force = null; }),
    st: corr ? { ...fin, pret: p.joueurs.every((y) => M.estSaisi(p, b, y.id) || !p.manches[n - 1].saisies[y.id]) }
      : x ? { texte: `Au tour ${de(x.nom)}`, pret, faire: () => { choisir(x.id); scrollTo(0, 0); } }
        : { ...fin, pret },
  };
  const index = corr ? n - 1 : p.manches.length, avant = M.totaux(p, index);
  const prevues = jeu === 'skull' ? M.nbManchesSkull(p) : jeu === 'nains' ? r.cible : 0;
  const ou = `${index < prevues && jeu === 'skull' ? '' : `${Maj(mot(jeu))} `}${index + 1}${index < prevues ? ` sur ${prevues}` : ''}`;
  const Ecran = ECRANS[jeu], signe = ['skull', 'skyjo', 'nains'].includes(jeu) || (jeu === 'veng' && r.mode === 'sanspitie');
  const bande = !['trio', 'molkky'].includes(jeu) && !(jeu === 'uno' && r.comptage === 'gagnant') && !(['uno', 'skyjo'].includes(jeu) && (b.gagnant == null || b.choix))
    && !(jeu === 'skull' && b.phase === 'paris' && !corr) && b.phase !== 'tuile';
  return html`<main class=${`ecran manche ${jeu}`}>
    <${Barre} jeu=${jeu} ou=${corr ? `Corriger ${leMot(jeu)} ${n}` : ou} scores=${!corr} retour=${() => revenir(corr ? `#/${jeu}/classement` : `#/${jeu}`)} />
    ${bande && html`<${Bande} p=${p} b=${b} pts=${M.pointsManche(p, b)} choisir=${choisir} debut=${jeu === 'skull' && !corr && html`<button class="avant" onClick=${() => maj(() => { b.phase = 'paris'; })}><${Fleche} />Paris</button>`} />`}
    <${Ecran} key=${j.id + b.phase} p=${p} b=${b} j=${j} s=${s} r=${r} c=${c} corr=${corr} avant=${avant} />
    ${corr && html`<button class="lien supprimer" onClick=${() => setFen({ quoi: 'supprimer' })}>Supprimer ${ceMot(jeu)}</button>`}
    ${fen && fen.quoi === 'score' && html`<${Clavier} titre=${`Score ${de(j.nom)}`} aide=${`Il remplace le calcul pour ${ceMot(jeu)}.`} valeur=${s.force ?? M.pointsManche(p, b)[j.id]} signe=${signe} min=${signe ? -9999 : 0} fermer=${() => setFen(null)} faire=${(v) => maj(() => { s.force = v; })} />`}
    ${fen && fen.quoi === 'alerte' && html`<${Confirmer} titre=${fen.titre} texte=${fen.texte} non="Vérifier" oui="Continuer" fermer=${() => setFen(null)} faire=${finir} />`}
    ${fen && fen.quoi === 'supprimer' && html`<${Confirmer} titre=${`Supprimer ${leMot(jeu)} ${n} ?`} texte="Ses points seront retirés à tout le monde." oui="Supprimer" fermer=${() => setFen(null)} faire=${() => { maj(() => supprimerManche(p, n - 1)); revenir(`#/${jeu}/classement`); }} />`}
  </main>`;
}
