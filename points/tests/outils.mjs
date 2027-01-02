// Un téléphone simulé qui joue comme une personne : il touche l'écran et lit ce qui s'affiche.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { availableParallelism } from 'node:os';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname } from 'node:path';

export const { chromium } = createRequire('/')('playwright');
const RACINE = fileURLToPath(new URL('../..', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
// `changer(chemin, contenu)` : pour servir autre chose que le fichier du dépôt, une nouvelle version par exemple.
export const servir = (changer = (f, c) => c) => new Promise((ok) => {
  const s = createServer(async (q, r) => {
    let f = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (f.endsWith('/')) f += 'index.html';
    try { const c = await readFile(RACINE + f); r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); r.end(changer(f, c)); } catch { r.writeHead(404); r.end(); }
  }).listen(0, '127.0.0.1', () => ok({ base: `http://127.0.0.1:${s.address().port}/points/`, fermer: () => s.close() }));
});

export const lireNb = (t) => +String(t).replace('−', '-').replace('+', '');

export class Telephone {
  constructor(page, base) {
    this.p = page; this.base = base; this.erreurs = []; this.touches = 0;
    page.setDefaultTimeout(5000);
    page.on('pageerror', (e) => this.erreurs.push(e.message));
    page.on('console', (m) => m.type() === 'error' && this.erreurs.push(m.text()));
  }

  async aller(h = '') { await this.p.goto(this.base + (h ? '#/' + h : '')); await this.p.waitForSelector('main'); }
  // L'horloge avance entre deux touchers : l'app ignore les doigts qui rebondissent, à moins de 300 ms.
  async toucher(sel) { this.touches++; await this.p.evaluate(() => (window.avancer ? window.avancer(400) : new Promise((ok) => { setTimeout(ok, 310); }))); const l = typeof sel === 'string' ? this.p.locator(sel) : sel; await l.tap(); }
  bouton(nom, exact = true) { return this.p.getByRole('button', { name: nom, exact }); }
  async titre() { return (await this.p.locator('main h1').innerText()).replace(/\s+/g, ' ').trim(); }
  async suite() { await this.toucher('.cta.suite'); }
  async texteSuite() { return (await this.p.locator('.cta.suite').innerText()).replace(/\s+/g, ' ').trim(); }
  async existe(sel) { return (await this.p.locator(sel).count()) > 0; }
  async alerte() { return (await this.existe('dialog[open]')) ? (await this.p.locator('dialog h2').innerText()).replace(/\s+/g, ' ') : null; }

  async ouvrir(jeu) { await this.toucher(`a.porte.${jeu}`); await this.p.waitForSelector('.lancer'); }
  async joueurs(noms, { entree = false } = {}) {
    await this.toucher('.qui');
    for (const n of noms) { await this.p.fill('.ajout input', n); if (entree) await this.p.keyboard.press('Enter'); else await this.toucher('.ajout button'); }
    await this.toucher('.ok');
  }
  async prenoms() { return this.p.locator('.qui .prenoms span').allInnerTexts(); }
  async partir() { await this.toucher('.quai > .cta'); await this.p.waitForSelector('.manche'); }
  async regler(...textes) { await this.toucher('.reglages'); for (const t of textes) await this.toucher(this.p.locator('dialog .reglage button', { hasText: t }).first()); await this.toucher('.ok'); }

  async taper(n) { // le clavier de secours
    await this.toucher('.total');
    for (const c of String(Math.abs(n))) await this.toucher(this.p.locator('dialog .pave button', { hasText: new RegExp(`^${c}$`) }));
    if (n < 0) await this.toucher(this.bouton('Changer le signe'));
    await this.toucher(this.p.locator('dialog .cta', { hasText: 'Valider' }));
  }

  /* ----- une manche de chaque jeu ----- */

  async paris(l) { for (const n of l) await this.toucher(this.p.locator('.pied .pieces button', { hasText: new RegExp(`^${n}$`) })); }
  async harry(n) { // le pouvoir de Harry : 1, −1 ou 0. On touche jusqu'à lire le bon.
    const b = this.p.locator('.jetons button', { hasText: 'Harry' });
    for (let i = 0; i < 3 && lireNb(((await b.innerText()).match(/[+−]\d/) || ['0'])[0].replace('+', '')) !== n; i++) await this.toucher(b);
  }
  async plis(x) { // { plis, boulet, harry, bonus: { cle: n }, mise }
    if (x.boulet) await this.toucher('.boulet');
    await this.toucher(this.p.locator('.parchemin .pieces button', { hasText: new RegExp(`^${x.plis}$`) }));
    if (x.harry) await this.harry(x.harry);
    for (const [k, n] of Object.entries(x.bonus || {})) for (let i = 0; i < n; i++) await this.toucher(`.jetons button[aria-label^="${BONUS[k]}"]`);
    for (let i = 0; i < (x.mise || 0) / 10; i++) await this.toucher('.jetons button[aria-label^="Mise de Rascal"]');
  }
  async valider(continuer) { await this.suite(); if (continuer && (await this.alerte())) await this.toucher(this.bouton('Continuer')); await this.p.waitForSelector('.classement'); }
  async mancheSkull(l) {
    await this.paris(l.map((x) => x.pari)); await this.suite();
    for (const [i, x] of l.entries()) { await this.plis(x); if (i < l.length - 1) await this.suite(); }
    await this.valider(true);
  }
  async pileUno(l) { for (const c of l) await this.toucher(this.p.locator(`.cartes button[aria-label="${c}"], .cartes button[aria-label^="${c}, "]`).first()); }
  async mancheUno(gagnant, pile) { await this.toucher(this.p.locator('.vainqueur button', { hasText: gagnant })); await this.pileUno(pile); await this.valider(); }
  async tetes(n) { if (n === 0) return this.toucher(this.p.locator('.pave button', { hasText: 'Rien' })); for (const c of String(n)) await this.toucher(this.p.locator('.pave button', { hasText: new RegExp(`^${c}$`) })); }
  async mancheSix(l) { for (const [i, n] of l.entries()) { await this.tetes(n); if (i < l.length - 1) await this.suite(); } await this.valider(true); }
  async cartes(x) { // { n: [], m: [], saute, cible }
    for (const c of x.n || []) await this.toucher(c === '13b' ? '.grille button[aria-label="Deuxième 13"]' : this.p.locator('.grille button', { hasText: new RegExp(`^${c}$`) }).first());
    for (const c of x.m || []) await this.toucher(`.mods button[aria-label$=" ${c}"]`);
    if (x.saute) await this.toucher('.doublon');
    if (x.cible) await this.toucher(this.p.locator('.cible button', { hasText: x.cible }));
  }
  async mancheFlip(l) { for (const [i, x] of l.entries()) { await this.cartes(x); if (i < l.length - 1) await this.suite(); } await this.valider(); }

  async pave(n) { // le pavé posé dans l'écran : le signe d'abord, puis les chiffres
    if (n < 0) await this.toucher('.plan .pave .signe');
    for (const c of String(Math.abs(n))) await this.toucher(this.p.locator('.plan .pave button', { hasText: new RegExp(`^${c}$`) }));
  }
  async facon(texte) { const b = this.p.locator('.facons button', { hasText: texte }); if ((await b.getAttribute('aria-pressed')) !== 'true') await this.toucher(b); }
  async prisesSkyjo(x) { // { c: ['−2', '5', 'Étoile'] } ou { somme: 24 }
    await this.facon(x.c ? 'Toucher les cartes' : 'Taper la somme');
    if (!x.c) return this.pave(x.somme);
    for (const c of x.c) await this.toucher(`.tuiles button[aria-label="${c}"]`);
    return x.c.length ? undefined : this.toucher(this.bouton('Plus une seule'));
  }
  // `fini` : le rang à table de la personne qui a fini en premier. La saisie commence par elle.
  async mancheSkyjo(noms, fini, l) {
    await this.toucher(this.p.locator('.vainqueur button').nth(fini));
    for (let k = 0; k < l.length; k++) {
      const i = (fini + k) % l.length; assert.match(await this.p.locator('main h1').textContent(), new RegExp('^' + noms[i]));
      await this.prisesSkyjo(l[i]); if (k < l.length - 1) await this.suite();
    }
    await this.valider(true);
  }
  async quete(lignes) { // [['Chevaliers', 1], ['Nains', −1]], ou [] pour taper les points
    if (!lignes.length) return this.toucher(this.bouton('Taper les points'));
    for (const [o] of lignes) await this.toucher(this.p.locator('.rayon button', { hasText: new RegExp(`^${o}$`) }));
    for (const [i, [, v]] of lignes.entries()) for (;;) {
      const ligne = this.p.locator('.tuile .ligne-quete').nth(i), lu = lireNb(await ligne.locator('.valeur').innerText());
      if (lu === v) break;
      await this.toucher(Math.sign(lu) !== Math.sign(v) ? ligne.locator('.valeur') : ligne.getByRole('button', { name: lu < v ? 'Un de plus' : 'Un de moins' }));
    }
    return this.suite();
  }
  async prisesNains(x) { // { n: [5, 2], carte: 3 } ou { points: −6 }
    if (x.points != null) return this.pave(x.points);
    for (const [i, n] of x.n.entries()) { const b = this.p.locator('.compteur').nth(i).locator('.nombres button'); await this.toucher((await b.count()) === 2 ? b.nth(n) : b.filter({ hasText: new RegExp(`^${n}$`) })); }
    for (let lu; (lu = lireNb(await this.p.locator('.speciale output').innerText())) !== (x.carte || 0);) await this.toucher(this.p.locator('.speciale').getByRole('button', { name: lu < x.carte ? 'Plus' : 'Moins' }));
    return undefined;
  }
  async donne(lignes, l) { await this.quete(lignes); for (const [i, x] of l.entries()) { await this.prisesNains(x); if (i < l.length - 1) await this.suite(); } await this.valider(true); }
  async trio(qui, n) { await this.toucher(this.p.locator('.equipes li > button:first-child').nth(qui)); await this.toucher(this.p.locator('.douze button', { hasText: new RegExp(`^${n}$`) })); }
  async quilles(q) { for (const n of [q].flat()) await this.toucher(`.quilles button[aria-label="${n}"]`); }
  async lancer(q) { // 0 : raté ; 7 : la quille 7, toute seule ; [3, 9, 5] : trois quilles
    if (!q) return this.toucher('.cta.rate');
    await this.quilles(q); return this.toucher('.cta.valider');
  }
  async tombees() { return this.p.evaluate(() => [...document.querySelectorAll('.quilles [aria-pressed=true]')].map((b) => +b.getAttribute('aria-label')).sort((a, b) => a - b)); }

  /* ----- ce qui s'affiche ----- */

  async scores() {
    return this.p.evaluate(() => [...document.querySelectorAll('.lignes li')].map((li) => {
      const nom = li.querySelector('.nom > span').textContent, rang = +li.querySelector('em').textContent, a = li.querySelector('.ardoise');
      return { rang, nom, total: li.classList.contains('sorti') ? 'éliminé' : +(a ? a.getAttribute('aria-label').split(' ')[0] : li.querySelector('b').textContent).replace('−', '-') };
    }));
  }
  async totaux() { return Object.fromEntries((await this.scores()).map((x) => [x.nom, x.total])); }
  async tableau() { // [[points de la dernière manche], …]
    return this.p.evaluate(() => [...document.querySelectorAll('.manches tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => (td.textContent === '' ? null : +td.textContent.replace('−', '-')))));
  }
  async sauvegarde() { return this.p.evaluate(() => JSON.parse(localStorage.getItem('gabin.points.1'))); }
}

export const BONUS = { c14: '14 jaune', n14: '14 noir', sirene: 'Sirène capturée', pirate: 'Pirate capturé', roi: 'Skull King capturé', butin: 'Alliance', second: 'Second', monstre: 'Monstre', huit: '8 de', sept: '7 de' };

/* ----- le calcul, refait ici d'après les règles, sans regarder celui de l'app ----- */

const VALEUR = { c14: 10, n14: 20, sirene: 20, pirate: 30, roi: 40, butin: 20, second: 30, monstre: 20, huit: 5, sept: -5 };
export function skullAttendu({ pari: annonce, harry = 0, plis, bonus = {}, mise = 0, boulet = false }, cartes, { rascal = false, gardes = false } = {}) {
  const pari = annonce + harry;
  const captures = Object.entries(bonus).filter(([k]) => !['butin', 'huit', 'sept'].includes(k)).reduce((a, [k, n]) => a + n * VALEUR[k], 0);
  const reste = Object.entries(bonus).filter(([k]) => ['butin', 'huit', 'sept'].includes(k)).reduce((a, [k, n]) => a + n * VALEUR[k], 0);
  const d = Math.abs(pari - plis);
  if (rascal && boulet) return d === 0 ? 15 * cartes + captures + reste + mise : -mise;
  if (rascal) return d === 0 ? 10 * cartes + captures + reste + mise : d === 1 ? 5 * cartes + captures / 2 - mise : -mise;
  if (d === 0) return (pari === 0 ? 10 * cartes : 20 * pari) + captures + reste + mise;
  return (pari === 0 ? -10 * cartes : -10 * d) + (gardes ? captures : 0) - mise;
}
export const unoAttendu = (pile) => pile.reduce((a, c) => a + (/^\d$/.test(c) ? +c : c.includes('Joker') ? 50 : 20), 0);
export function flipAttendu({ n = [], m = [], saute }) {
  if (saute) return 0;
  let t = 0; for (const c of n) t += +c;
  if (m.includes('×2')) t *= 2;
  for (const c of m) if (c !== '×2') t += +c;
  return t + (n.length === 7 ? 15 : 0);
}
export function vengAttendu(l, sansPitie) { // la manche entière : le Flip 7 peut viser quelqu'un
  const pts = l.map(({ n = [], m = [], saute, cible }) => {
    const malus = m.filter((c) => c !== '÷2').reduce((a, c) => a + +c.slice(1), 0);
    if (saute) return sansPitie ? -malus || 0 : 0;
    if (n.includes('0') && n.length < 7) return 0;
    let t = 0; for (const c of n) t += c === '13b' ? 13 : +c;
    if (m.includes('÷2')) t = (t - (t % 2)) / 2;
    t -= malus; if (!sansPitie && t < 0) t = 0;
    return t + (n.length === 7 && !cible ? 15 : 0);
  });
  l.forEach((x) => { if (x.cible) pts[x.iCible] -= 15; });
  return pts;
}
export function skyjoAttendu(l, fini) { // l'Étoile oubliée coûte 20, et la personne qui a fini double si elle n'est pas seule à avoir le moins
  const pts = l.map((x) => (x.c ? x.c.reduce((a, c) => a + (c === 'Étoile' ? 20 : lireNb(c)), 0) : x.somme)), autres = pts.filter((_, i) => i !== fini);
  if (pts[fini] > 0 && autres.some((x) => x <= pts[fini])) pts[fini] += pts[fini];
  return pts;
}
export const nainsAttendu = (lignes, x) => x.points ?? lignes.reduce((a, [, v], i) => a + v * x.n[i], x.carte || 0);
export const trioGagne = (t, picante) => t.includes(7) || (picante ? t.some((a) => t.some((b) => a + b === 7 || a - b === 7)) : t.length >= 3);
// Une partie de Mölkky rejouée lancer par lancer. `lancers` est une fonction : elle donne le prochain lancer.
export function* molkkyAttendu(noms, lancers, { zero = false } = {}) {
  const e = noms.map(() => ({ score: 0, rates: 0, sorti: false }));
  for (let tour = 1; ; tour++) for (const [i] of noms.entries()) {
    if (e[i].sorti) continue;
    const n = lancers(e[i]), avant = structuredClone(e);
    if (n) { e[i].rates = 0; e[i].score += n; if (e[i].score > 50) e[i].score = 25; } else if (++e[i].rates === 3) { if (zero) { e[i].score = 0; e[i].rates = 0; } else e[i].sorti = true; }
    const debout = e.filter((x) => !x.sorti), gagnant = e[i].score === 50 ? i : debout.length === 1 ? e.indexOf(debout[0]) : null;
    yield { tour, i, n, avant, apres: structuredClone(e), gagnant };
    if (gagnant != null) return;
  }
}
// Suite de nombres reproductible : un échec se rejoue à l'identique.
export const hasard = (graine) => { let a = graine; const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return { x: f, entre: (i, j) => i + Math.floor(f() * (j - i + 1)), un: (l) => l[Math.floor(f() * l.length)], tirer: (l, n) => { const c = [...l]; return Array.from({ length: n }, () => c.splice(Math.floor(f() * c.length), 1)[0]); } }; };

// SITE=https://gabin-studio.fr/points/ les joue sur le vrai site, sans rien y laisser : tout reste dans le téléphone simulé.
// Joue les scénarios sur plusieurs téléphones à la fois. `longs` : ceux qu'on lance d'abord, pour finir ensemble.
export async function jouerTout(tests, longs) {
  tests.sort((a, b) => longs.test(b.nom) - longs.test(a.nom));
  const filtre = process.argv[2] && new RegExp(process.argv[2], 'i'), file = tests.filter((x) => !filtre || filtre.test(x.nom)), total = file.length, debut = Date.now();
  if (!total) { console.log(`Aucun scénario pour « ${process.argv[2]} ».`); process.exit(2); }
  const { base, fermer } = process.env.SITE ? { base: process.env.SITE, fermer: () => {} } : await servir(), nav = await chromium.launch(); let rates = 0, touches = 0;
  await Promise.all(Array.from({ length: Math.max(6, availableParallelism() * 2) }, async () => {
    for (let x; (x = file.shift());) {
      const cx = await nav.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, serviceWorkers: x.o.sw ? 'allow' : 'block', locale: 'fr-FR', reducedMotion: x.o.anime ? 'no-preference' : 'reduce' }), t = new Telephone(await cx.newPage(), base);
      if (!x.o.horloge) await cx.addInitScript(() => { const d = performance.now.bind(performance), D = Date.now; let plus = 0; performance.now = () => d() + plus; Date.now = () => D() + plus; window.avancer = (ms) => { plus += ms; }; });
      try { await x.f(t); assert.deepEqual(t.erreurs, [], 'erreurs JavaScript'); console.log('ok   ', x.nom, `(${t.touches} touchers)`); } catch (e) { rates++; console.log('RATÉ ', x.nom, '\n', String(e.message).slice(0, 900), '\n', (e.stack || '').split('\n').filter((l) => /parcours/.test(l)).slice(0, 2).join('\n'), t.erreurs.slice(0, 3)); await t.p.screenshot({ path: `${process.env.SORTIE || '/tmp'}/rate-${process.pid}-${rates}.png` }).catch(() => {}); }
      touches += t.touches; await cx.close();
    }
  }));
  await nav.close(); fermer(); console.log(`\n${rates ? rates + ' test(s) raté(s)' : 'Tout passe'} : ${total} scénarios, ${touches} touchers en ${Math.round((Date.now() - debut) / 1000)} s`); process.exit(rates ? 1 : 0);
}
