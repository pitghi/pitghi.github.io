/* Gabin : menu mobile, écrans qui s'allument, app Maurice animée.
   Sans ce fichier, tout le contenu reste visible et tous les liens marchent. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function q(s, r) { return (r || doc).querySelector(s); }
  function qa(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }

  // Les applications étaient une section de l'accueil : anciens liens /#applications.
  if (location.pathname === '/' && location.hash === '#applications') location.replace('/applications.html');

  /* ——— Menu mobile : un <dialog>, donc Échap et focus gérés par le navigateur ——— */
  var menu = q('.menu'), ouvre = q('.ouvre-menu');
  if (menu && ouvre && menu.showModal) {
    ouvre.addEventListener('click', function (e) { e.preventDefault(); menu.showModal(); });
    q('.ferme', menu).addEventListener('click', function () { menu.close(); });
    qa('a', menu).forEach(function (a) { a.addEventListener('click', function () { menu.close(); }); });
    matchMedia('(min-width: 1000px)').addEventListener('change', function () { menu.close(); });
  }

  /* ——— Chaque écran s'allume quand il entre dans la page, une seule fois ——— */
  var dorment = qa('.veille');
  if (reduce || !('IntersectionObserver' in window)) dorment.forEach(function (el) { el.classList.remove('veille'); });
  else {
    var oeil = new IntersectionObserver(function (vus) {
      var i = 0;
      vus.forEach(function (v) {
        // passé d'un coup (ancre, touche Fin) : allumé aussi
        if (!v.isIntersecting && v.boundingClientRect.top > 0) return;
        oeil.unobserve(v.target);
        // côte à côte, ils s'allument l'un après l'autre
        setTimeout(function () { v.target.classList.remove('veille'); }, 180 * i++);
      });
    }, { rootMargin: '0px 0px -18% 0px' });
    dorment.forEach(function (el) { oeil.observe(el); });
  }

  /* ——— Le studio : le curseur règle la limite entre le croquis et l'app ——— */
  var moitie = q('.moitie');
  if (moitie && !reduce) {
    var zone = q('.ecran', moitie);
    zone.addEventListener('pointermove', function (e) {
      var b = zone.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 100;
      moitie.classList.add('tenu');
      moitie.style.setProperty('--cut', Math.max(4, Math.min(96, x)).toFixed(1) + '%');
    });
    zone.addEventListener('pointerleave', function () { moitie.classList.remove('tenu'); moitie.style.removeProperty('--cut'); });
  }

  /* ——— Accueil : le téléphone se tourne un peu vers le pointeur ——— */
  var penche = q('.penche');
  if (penche && !reduce && matchMedia('(hover: hover)').matches) {
    window.addEventListener('pointermove', function (e) {
      penche.style.setProperty('--ry', ((e.clientX / innerWidth - .5) * 16).toFixed(1) + 'deg');
      penche.style.setProperty('--rx', ((.5 - e.clientY / innerHeight) * 9).toFixed(1) + 'deg');
    }, { passive: true });
  }

  /* ——— L'app qui vit : la vraie navigation de Maurice, un geste toutes les 3,2 s ——— */
  var vit = q('.vit');
  if (vit) (function () {
    var barre = q('.onglets', vit), rail = q('.rail', vit), pastille = q('.pastille', vit), voile = q('.voile', vit), doigt = q('.doigt', vit);
    var onglets = qa('.onglet', rail), volets = {}, feuilles = {}, dessus = {};
    qa('[data-volet]', vit).forEach(function (el) { volets[el.dataset.volet] = el; });
    qa('[data-feuille]', vit).forEach(function (el) { feuilles[el.dataset.feuille] = el; });
    qa('[data-dessus]', vit).forEach(function (el) { dessus[el.dataset.dessus] = el; });
    // Des onglets et deux feuilles ; positions des appuis en % de l'écran.
    var trajet = [
      { onglet: 0 },
      { feuille: 'resas', ouvre: [50, 31.5], ferme: [50, 88.4], dim: .453 },
      { onglet: 1 }, { onglet: 5 }, { onglet: 6 },
      { feuille: 'participants', ouvre: [74, 10], ferme: [89, 13.1], dim: .21 }
    ];
    var pas = 0, ici = 0, decal = 0, ouverte = null, horloge = null, attente = [];
    function apres(fn, ms) { attente.push(setTimeout(fn, ms)); }
    function max() { return Math.max(0, rail.scrollWidth - barre.clientWidth); }
    function defile(x) { decal = x; rail.style.setProperty('--tx', -x + 'px'); barre.classList.toggle('loin', x > 0); }
    function place(i) {
      pastille.style.setProperty('--px', onglets[i].offsetLeft + 'px');
      pastille.style.setProperty('--pw', onglets[i].offsetWidth + 'px');
      onglets.forEach(function (o, k) { o.classList.toggle('ici', k === i); });
    }
    function tape(x, y) {
      doigt.style.left = x; doigt.style.top = y;
      doigt.classList.remove('tape'); void doigt.offsetWidth; doigt.classList.add('tape');
    }
    function feuille(f, on) {
      voile.style.setProperty('--dim', f.dim); voile.classList.toggle('ici', on);
      feuilles[f.feuille].classList.toggle('ici', on);
      if (dessus[f.feuille]) dessus[f.feuille].classList.toggle('ici', on);
    }
    function montre(de, vers) {
      var sens = vers > de ? 1 : -1, sort = volets[de], entre = volets[vers];
      Object.keys(volets).forEach(function (k) { volets[k].classList.remove('part'); });
      sort.style.setProperty('--vers', -4 * sens + '%');
      sort.classList.remove('ici'); sort.classList.add('part');
      entre.style.transition = 'none'; entre.style.setProperty('--de', 6 * sens + '%');
      void entre.offsetWidth; entre.style.transition = ''; entre.classList.add('ici');
    }
    function va(vers) {
      var de = ici, but = vers >= 4 ? max() : 0, delai = 0;
      ici = vers;
      if (but !== decal) { defile(but); delai = 650; } // l'onglet est hors de la barre
      apres(function () {
        var o = onglets[vers];
        tape((barre.offsetLeft + o.offsetLeft - decal + o.offsetWidth / 2) + 'px', (barre.offsetTop + barre.offsetHeight / 2) + 'px');
        apres(function () { place(vers); montre(de, vers); }, 160);
      }, delai);
    }
    function suivant() {
      if (doc.hidden) return;
      attente = [];
      if (ouverte) {
        var f = ouverte; ouverte = null;
        tape(f.ferme[0] + '%', f.ferme[1] + '%');
        apres(function () { feuille(f, false); }, 160);
        return;
      }
      pas = (pas + 1) % trajet.length;
      var s = trajet[pas];
      if (s.feuille) { ouverte = s; tape(s.ouvre[0] + '%', s.ouvre[1] + '%'); apres(function () { feuille(s, true); }, 160); }
      else va(s.onglet);
    }
    function cale() { defile(ici >= 4 ? max() : 0); place(ici); }
    cale();
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(cale);
    window.addEventListener('resize', cale);
    if (reduce) return;
    // Hors de l'écran, l'app s'arrête où elle en est.
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) {
      if (e[0].isIntersecting) { if (!horloge) horloge = setInterval(suivant, 3200); }
      else { clearInterval(horloge); horloge = null; }
    }).observe(vit);
    else horloge = setInterval(suivant, 3200);
  })();
})();
