// Garde l'app entière sur le téléphone : elle s'ouvre d'un coup, et sans réseau.
// À CHAQUE MISE EN LIGNE, VERSION doit changer, sinon les téléphones gardent l'ancienne.
const VERSION = '2a60e17a30';
const FICHIERS = [
  'app.css',
  'app.js',
  'classement.js',
  'communs.js',
  'decors.js',
  'dessins.js',
  'feuilles.js',
  'icones/points-180.png',
  'icones/points-192.png',
  'icones/points-512.png',
  'icones/points.svg',
  './',
  'manifest.webmanifest',
  'molkky.js',
  'moteur.js',
  'nains.js',
  'partie.js',
  'pieces.js',
  'polices.css',
  'polices/alegreya-sans-500.woff2',
  'polices/alegreya-sans-700.woff2',
  'polices/alegreya-sans-800.woff2',
  'polices/alfa-slab-one.woff2',
  'polices/chango.woff2',
  'polices/figtree.woff2',
  'polices/luckiest-guy.woff2',
  'polices/nunito.woff2',
  'polices/outfit.woff2',
  'polices/piedra.woff2',
  'polices/pirata-one.woff2',
  'polices/rubik-italique.woff2',
  'polices/rubik.woff2',
  'polices/shrikhand.woff2',
  'polices/titan-one.woff2',
  'preact-htm.js',
  'regles.js',
  'saisie.js',
  'skyjo.js',
  'traces.js',
  'trio.js',
];

const CACHE = `points-${VERSION}`;

// Tout ou rien : si un seul fichier manque, l'ancienne version reste en place.
const installer = async () => {
  const cache = await caches.open(CACHE);
  await Promise.all(FICHIERS.map(async (f) => {
    const r = await fetch(`${f}?v=${VERSION}`, { cache: 'reload' });
    if (!r.ok) throw new Error(`${f} : ${r.status}`);
    await cache.put(f, r);
  }));
  await self.skipWaiting();
};

const activer = async () => {
  for (const k of await caches.keys()) if (k.startsWith('points-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
};

self.addEventListener('install', (e) => e.waitUntil(installer()));
self.addEventListener('activate', (e) => e.waitUntil(activer()));
self.addEventListener('fetch', (e) => {
  const q = e.request;
  if (q.method !== 'GET' || !q.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(q.mode === 'navigate' ? './' : q, { ignoreSearch: true })) || fetch(q);
  })());
});
