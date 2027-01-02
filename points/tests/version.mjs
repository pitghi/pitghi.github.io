// Met à jour la liste des fichiers et la version de sw.js. À lancer avant chaque mise en ligne :
//   node points/tests/version.mjs            (ajouter --verifier pour contrôler sans rien changer)
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const D = fileURLToPath(new URL('..', import.meta.url)), SW = D + 'sw.js';
export function attendu() {
  const l = readdirSync(D, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
    .map((f) => `${f.parentPath || f.path}/${f.name}`.replace(/\/+/g, '/').slice(D.length)).filter((f) => !f.startsWith('tests/') && f !== 'sw.js').sort();
  const actuel = readFileSync(SW, 'utf8'), code = actuel.replace(/const VERSION = .*\n/, '').replace(/const FICHIERS = [^;]*;/, '');
  const h = createHash('sha256').update(code);
  for (const f of l) h.update(f).update(readFileSync(D + f));
  const liste = l.map((f) => (f === 'index.html' ? './' : f));
  const neuf = actuel.replace(/const VERSION = .*;/, `const VERSION = '${h.digest('hex').slice(0, 10)}';`)
    .replace(/const FICHIERS = [^;]*;/, `const FICHIERS = [\n${liste.map((f) => `  '${f}',`).join('\n')}\n];`);
  return { actuel, neuf };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { actuel, neuf } = attendu();
  if (actuel === neuf) console.log('sw.js est à jour');
  else if (process.argv.includes('--verifier')) { console.error('sw.js n’est pas à jour : node points/tests/version.mjs'); process.exit(1); } else { writeFileSync(SW, neuf); console.log('sw.js mis à jour', neuf.match(/VERSION = (.*);/)[1]); }
}
