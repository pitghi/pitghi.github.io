// Regarde et contrôle les écrans décrits dans etats.mjs, sans rejouer une partie.
//   node points/tests/ecrans.mjs voir 390x664 'skull-(plis|harry)' /tmp/vues     une image par écran, et planche.png qui les réunit
//   node points/tests/ecrans.mjs controler 320x568,390x664,430x932 '^skull'      contrastes et accessibilité (axe), petites touches,
//                                                                               débordements, textes coupés
// Le contrôle installe axe-core dans un dossier temporaire s'il n'y est pas. Le motif est facultatif.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { chromium, servir } from './outils.mjs';
import { ETATS, TABLE } from './etats.mjs';

// Des remarques connues et voulues, par écran, et parfois par largeur : les cartes s'estompent après un doublon ; à six joueurs, les
// trios gagnés sont de petits jetons ; sur 320 points de large, les grilles de nombres et les prénoms de 15 lettres sont serrés.
const ADMIS = {
  'flip-saute': /^axe color-contrast/, 'trio-trios6': /^petite touche 30x44 button « Enlever le trio/,
  '320 uno-compter': /^petite touche 33x45/, '320 uno-chacun': /^petite touche 33x45/, '320 uno-lourd': /^petite touche 33x45/, '320 nains-compter': /^petite touche 30x44/, '320 skull-paris9': /^texte coupé span « (Anne-Charlotte|Maximilien-Alex) »/,
};
const admis = (quoi, ou) => { const [, ecran, , largeur] = ou.match(/^(\S+)( \S+)?@(\d+)/); return [ecran, `${largeur} ${ecran}`].some((k) => ADMIS[k]?.test(quoi)); };

const [mode, tailles = '390x664', motif = '.', dossier = `${tmpdir()}/points-vues`] = process.argv.slice(2);
if (!['voir', 'controler'].includes(mode)) { console.error('voir ou controler ? Exemples en tête du fichier.'); process.exit(2); }
const noms = Object.keys(ETATS).filter((n) => new RegExp(motif).test(n)), { base, fermer } = await servir(), nav = await chromium.launch();
if (!noms.length) { console.error(`Aucun écran pour « ${motif} ».`); process.exit(2); }

// Ouvre un écran avec sa partie en cours. `panneau` : une feuille à ouvrir par-dessus (joueurs, réglages, clavier).
async function ouvrir(nom, taille, panneau) {
  const [width, height] = taille.split('x').map(Number), [adresse, parties, reglages = {}] = ETATS[nom];
  const cx = await nav.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, serviceWorkers: 'block', reducedMotion: 'reduce', bypassCSP: true }), p = await cx.newPage(), erreurs = [];
  p.setDefaultTimeout(5000); p.on('pageerror', (e) => erreurs.push(e.message)); p.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
  await p.goto(base + 'moteur.js'); await p.evaluate((s) => localStorage.setItem('gabin.points.1', s), JSON.stringify({ v: 1, table: nom === 'accueil' ? [] : TABLE, noms: ['Camille', 'Hugo', 'Inès', 'Léo', 'Zoé', 'Tom'], reglages, parties }));
  await p.goto(base + (adresse && '#/' + adresse)); await p.evaluate(() => document.fonts.ready); if (panneau) await p.tap(panneau); await p.waitForTimeout(150);
  return { cx, p, erreurs };
}
const enParallele = (file, f) => Promise.all(Array.from({ length: 4 }, async () => { for (let x; (x = file.shift());) await f(x); }));

if (mode === 'voir') {
  mkdirSync(dossier, { recursive: true }); const images = {};
  await enParallele(tailles.split(',').flatMap((t) => noms.map((n) => [n, t])), async ([n, t]) => {
    const { cx, p, erreurs } = await ouvrir(n, t), d = await p.evaluate(() => [document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth]);
    images[`${n} ${t}`] = (await p.screenshot({ path: `${dossier}/${n}-${t}.png` })).toString('base64'); await cx.close();
    console.log(`${n} ${t}${d[0] > 0 ? `, défile de ${d[0]}` : ''}${d[1] > 0 ? `, DÉBORDE EN LARGEUR de ${d[1]}` : ''}${erreurs.length ? `, ERREUR ${erreurs[0]}` : ''}`);
  });
  const p = await nav.newPage({ viewport: { width: 1900, height: 400 } });
  await p.setContent(`<body style="margin:0;padding:14px;background:#777;font:14px sans-serif;color:#fff;display:flex;flex-wrap:wrap;gap:14px">${Object.keys(images).sort().map((k) => `<figure style="margin:0"><img src="data:image/png;base64,${images[k]}"><figcaption>${k}</figcaption></figure>`).join('')}`);
  await p.screenshot({ path: `${dossier}/planche.png`, fullPage: true }); console.log(`${Object.keys(images).length} écrans réunis dans ${dossier}/planche.png`);
} else {
  const outils = `${tmpdir()}/points-outils`, fichier = `${outils}/node_modules/axe-core/axe.min.js`;
  if (!existsSync(fichier)) { mkdirSync(outils, { recursive: true }); execFileSync('npm', ['install', '--silent', '--no-audit', '--no-fund', '--prefix', outils, 'axe-core@4'], { stdio: 'inherit' }); }
  const axe = readFileSync(fichier, 'utf8'), remarques = new Map(), dire = (quoi, ou) => admis(quoi, ou) || remarques.set(quoi, [...(remarques.get(quoi) || []), ou]), file = []; let faits = 0;
  for (const t of tailles.split(',')) for (const n of noms) {
    file.push([t, n, '']);
    if (/-lancer$/.test(n)) file.push([t, n, '.qui'], [t, n, '.reglages']);
    if (/-(compter|plis|cartes|rois)$/.test(n) && !n.startsWith('six')) file.push([t, n, '.total']);
  }
  await enParallele(file, async ([t, n, panneau]) => {
    const ou = `${n}${panneau && ' ' + panneau}@${t}`; let cx;
    try {
      const o = await ouvrir(n, t, panneau), { p } = o; cx = o.cx;
      for (const l of await p.evaluate(() => {
        const r = [], racine = document.querySelector('dialog[open]') || document.querySelector('main'), L = document.documentElement.clientWidth, dit = (e) => `${e.tagName.toLowerCase()} « ${(e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30)} »`;
        if (document.documentElement.scrollWidth > L) r.push('déborde en largeur');
        for (const e of racine.querySelectorAll('button, a, input')) {
          const q = e.getBoundingClientRect(), a = getComputedStyle(e, '::after'), H = Math.max(q.height, a.content !== 'none' && a.position === 'absolute' ? parseFloat(a.height) : 0);
          if (q.width && (H < 39.5 || q.width < 36)) r.push(`petite touche ${Math.round(q.width)}x${Math.round(H)} ${dit(e)}`);
          if (q.width && (q.right > L + 1 || q.left < -1) && !e.closest('.bande, .sommaire, .defile')) r.push(`hors écran ${dit(e)}`);
        }
        for (const e of racine.querySelectorAll('h1, h2, button, b, strong, span, p, dt, dd, li, output')) {
          const c = getComputedStyle(e); if (!e.textContent.trim() || e.closest('.lu, .defile, .prenoms')) continue;
          if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth && c.overflowX !== 'visible' && c.clipPath === 'none') r.push(`texte coupé ${dit(e)}`);
        }
        return r;
      })) dire(l, ou);
      await p.evaluate(axe); const { violations } = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'] }));
      for (const v of violations) for (const x of v.nodes.slice(0, 4)) { const c = x.any[0]?.data; dire(`axe ${v.id} : ${x.target.join(' ')} ${v.id === 'color-contrast' && c ? `${c.contrastRatio} ${c.fgColor} sur ${c.bgColor}` : v.help}`, ou); }
      for (const e of o.erreurs) dire(`ERREUR JS ${e}`, ou);
      faits++;
    } catch (e) { dire(`ÉCHEC ${e.message.slice(0, 120)}`, ou); }
    if (cx) await cx.close();
  });
  console.log(`${faits} écrans contrôlés, ${remarques.size} remarques`); for (const [quoi, l] of [...remarques].sort()) console.log(`- ${quoi} | ${l.length} fois : ${l.slice(0, 3).join(', ')}`);
  process.exitCode = remarques.size ? 1 : 0;
}
await nav.close(); fermer();
