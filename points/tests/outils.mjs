// Un téléphone simulé qui joue comme une personne : il touche l'écran et lit ce qui s'affiche.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname } from 'node:path';

export const { chromium } = createRequire('/')('playwright');
const RACINE = fileURLToPath(new URL('../..', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
export const servir = () => new Promise((ok) => {
  const s = createServer(async (q, r) => {
    let f = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (f.endsWith('/')) f += 'index.html';
    try { const c = await readFile(RACINE + f); r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); r.end(c); } catch { r.writeHead(404); r.end(); }
  }).listen(0, '127.0.0.1', () => ok({ base: `http://127.0.0.1:${s.address().port}/points/`, fermer: () => s.close() }));
});

export const lireNb = (t) => +String(t).replace('−', '-').replace('+', '');
const PORTES = { skull: 'Skull', uno: 'Uno', six: '6 qui', flip: 'Flip 7', veng: 'Vengeance' };

export class Telephone {
  constructor(page, base) {
    this.p = page; this.base = base; this.erreurs = []; this.touches = 0;
    page.setDefaultTimeout(5000);
    page.on('pageerror', (e) => this.erreurs.push(e.message));
    page.on('console', (m) => m.type() === 'error' && this.erreurs.push(m.text()));
  }

  async aller(h = '') { await this.p.goto(this.base + (h ? '#/' + h : '')); await this.p.waitForSelector('main'); }
  async toucher(sel) { this.touches++; const l = typeof sel === 'string' ? this.p.locator(sel) : sel; await l.tap(); }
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
  async plis(x) { // { plis, bonus: { cle: n }, mise }
    await this.toucher(this.p.locator('.parchemin .pieces button', { hasText: new RegExp(`^${x.plis}$`) }));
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

  /* ----- ce qui s'affiche ----- */

  async scores() {
    return this.p.evaluate(() => [...document.querySelectorAll('.lignes li')].map((li) => {
      const nom = li.querySelector('.nom > span').textContent, rang = +li.querySelector('em').textContent, a = li.querySelector('.ardoise');
      return { rang, nom, total: +(a ? a.getAttribute('aria-label').split(' ')[0] : li.querySelector('b').textContent).replace('−', '-') };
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
export function skullAttendu({ pari, plis, bonus = {}, mise = 0 }, cartes, { rascal = false, gardes = false } = {}) {
  const captures = Object.entries(bonus).filter(([k]) => !['butin', 'huit', 'sept'].includes(k)).reduce((a, [k, n]) => a + n * VALEUR[k], 0);
  const reste = Object.entries(bonus).filter(([k]) => ['butin', 'huit', 'sept'].includes(k)).reduce((a, [k, n]) => a + n * VALEUR[k], 0);
  const d = Math.abs(pari - plis);
  if (rascal) return d === 0 ? 10 * cartes + captures + reste + mise : d === 1 ? 5 * cartes + captures / 2 - mise : -mise;
  if (d === 0) return (pari === 0 ? 10 * cartes : 20 * pari) + captures + reste + mise;
  return (pari === 0 ? -10 * cartes : -10 * d) + (gardes ? captures : 0) - mise;
}
export const unoAttendu = (pile) => pile.reduce((a, c) => a + (/^\d$/.test(c) ? +c : c.startsWith('Joker spécial') ? 40 : c.startsWith('Joker') ? 50 : 20), 0);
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
// Suite de nombres reproductible : un échec se rejoue à l'identique.
export const hasard = (graine) => { let a = graine; const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return { x: f, entre: (i, j) => i + Math.floor(f() * (j - i + 1)), un: (l) => l[Math.floor(f() * l.length)], tirer: (l, n) => { const c = [...l]; return Array.from({ length: n }, () => c.splice(Math.floor(f() * c.length), 1)[0]); } }; };
