// @ts-nocheck -- imperative DOM code in the style of the other effect modules of the home
/* FREIN : en haut de l'accueil, la page ne défile jamais plus vite que PLAFOND.
   Zone : tout ce qui est épinglé, de l'arrivée à la fin du savoir-faire (à son début sur téléphone et tablette, où il est une liste).
   La page suit le geste, et ce qu'il demande au-delà du plafond est perdu : sinon elle continuerait longtemps après lui. Aucun point d'arrêt, elle
   s'arrête là où le geste la laisse. Sous la zone, la vitesse permise augmente avec la distance : on y entre et on en sort sans à-coup.
     molette, pavé tactile   le geste est repris dès son départ, car le navigateur ne rend plus la main en cours de route. Sous la zone, un geste qui
                             descend lui est laissé.
     doigt                   repris aussi, élan compris, quand il se pose dans la zone. Posé plus bas, il reste au navigateur ; seul son élan est
                             ralenti quand il remonte dans la zone.
     clavier                 Page suivante, Page précédente, Espace et les flèches avancent à la même vitesse.
   Barre de défilement, liens et autres touches : jamais limités. Page agrandie en écartant les doigts : tout est laissé au navigateur.
   demarrerFrein(P) renvoie stop(). /?plafond=1.5 essaie une autre vitesse, /?plafond=0 retire la limite. */

/** Vitesse maximale, en hauteurs d'écran par seconde ; part de cette vitesse dans le savoir-faire, dont les cinq étapes se suivent de près. */
const PLAFOND = .8, OUTILS = .75;
/* ce qu'un geste peut demander d'avance : secondes au plafond, et au moins un cran de souris (px) ; écrans par seconde gagnés par écran sous la zone */
const AVANCE = .15, CRAN = 120, RELACHE = 5;
/* lissage de la molette et du clavier, lissage du doigt, élan du doigt (s) ; silence qui sépare deux gestes de molette (ms) */
const LISSE = .08, LISSE_DOIGT = .03, ELAN = .4, SILENCE = 180;

export function demarrerFrein(P: any): () => void {
  var doc = document, root = doc.documentElement;
  var sec = doc.getElementById('ouverture'), pin = doc.getElementById('sc-pin'), sf = doc.getElementById('savoir-faire');
  var essai = /[?&]plafond=([\d.]+)/.exec(location.search), plafond = essai ? Math.min(20, +essai[1] || 0) : PLAFOND;
  if (!plafond || !P || !P.barre || !sec || !pin || !sf || !root.classList.contains('sc-pin')) return function () {};
  var stops = [];
  function on(cible, ev, fn, opts) { cible.addEventListener(ev, fn, opts); stops.push(function () { cible.removeEventListener(ev, fn, opts); }); }

  var large = matchMedia('(min-width:900px)');
  var H = 1, outils = 0, fin = 0;                          /* hauteur d'écran, début du savoir-faire, fin de la zone */
  var y = 0, lu = 0, reste = 0, allure = 0;                /* position voulue, position relue, distance demandée pas encore parcourue, vitesse de la page */
  var elan = 0, page = 0, lisse = LISSE;                   /* ce qui avance après le geste : élan du doigt (px/s), distance demandée au clavier (px) */
  var raf = 0, avant = 0, sourd = 0, tenu = 0, fige = 0;   /* image demandée, heure de la dernière, temps passé depuis elle à recevoir des événements, heure jusqu'à laquelle on corrige le navigateur, page figée un instant (minuterie) */

  function mesure() {
    var r = sf.getBoundingClientRect(), haut = r.top + window.pageYOffset;
    H = pin.clientHeight;
    if (large.matches) { outils = haut; fin = haut + Math.max(0, r.height - window.innerHeight); }
    else outils = fin = haut - P.barre.offsetHeight;
  }
  /* vitesse permise à la position y, en px/s */
  function permise() { return plafond * H * (1 - (1 - OUTILS) * P.clamp((y - outils) / (.2 * H))) + RELACHE * Math.max(0, y - fin); }
  /* écran « Encore mieux sur ordinateur » affiché, ou page agrandie en écartant les doigts */
  function ailleurs() { return root.classList.contains('arr-porte') || (window.visualViewport && window.visualViewport.scale > 1.02); }

  /* demande : px tout de suite, élan en px/s, distance à parcourir en px (signés) */
  function avance(px, v, course, lissage) {
    var sens = px || v || course;
    if (sens * allure < 0 || sens * reste < 0) reste = allure = 0;   /* demi-tour : la page repart tout de suite */
    reste += px; elan = v; page = course; lisse = lissage;
    if (!raf) { y = lu = window.pageYOffset; allure = sourd = 0; avant = performance.now(); raf = requestAnimationFrame(image); }
  }
  function image(now) {
    var dt = Math.min(.05, Math.max(.004, (now - avant) / 1000)), max = permise() * dt, tas = Math.max(CRAN, AVANCE * max / dt), d;
    raf = sourd = 0; avant = now;
    if (Math.abs(window.pageYOffset - lu) > 2) {
      if (now > tenu) { arrete(); return; }   /* autre chose a déplacé la page */
      if (glisse && !fige) { root.style.overflow = 'hidden'; fige = setTimeout(libere, 60); }   /* l'élan du navigateur continue malgré nous : sans défilement possible, il s'arrête */
    }
    if (elan) { reste += elan * dt; elan *= Math.exp(-dt / ELAN); if (Math.abs(elan) < 30) elan = 0; }
    if (page) { d = P.clamp(page, -max, max); page -= d; reste += d; }
    reste = P.clamp(reste, -tas, tas);
    max = Math.min(max, Math.abs(allure) * dt + max * dt / .1);                       /* départ en douceur : pleine vitesse en 0,1 s */
    d = Math.abs(reste) < .5 ? reste : P.clamp(reste * (1 - Math.exp(-dt / lisse)), -max, max);
    reste -= d; allure = d / dt;
    window.scrollTo(0, y + d); lu = window.pageYOffset;
    y = Math.abs(lu - y - d) > 2 ? lu : y + d;                                        /* haut ou bas de la page */
    if (reste || elan || page) raf = requestAnimationFrame(image); else allure = tenu = 0;
  }
  function libere() { clearTimeout(fige); fige = 0; root.style.overflow = ''; }
  function arrete() { cancelAnimationFrame(raf); raf = reste = allure = elan = page = tenu = 0; }

  /* ---------------------------------------------------------------- molette et pavé tactile */
  var geste = 0, dernier = -1e9, coupure = 0;   /* geste en cours : au navigateur (0), repris (1), avalé (2), rendu pour de bon (3) ; heure de son dernier événement ; heure où il a été coupé */
  on(window, 'wheel', function (e) {
    var d = e.deltaY, now = performance.now(), p = window.pageYOffset;   /* deltaY lu avant deltaMode : Firefox le donne alors en px */
    if (e.deltaMode) d *= e.deltaMode === 1 ? 18 : window.innerHeight;
    if (!d || e.ctrlKey || e.shiftKey || e.defaultPrevented || ailleurs()) return;
    if (!raf && now - dernier > SILENCE) { mesure(); geste = 0; }
    if (geste === 2 && now - coupure > 2000) geste = 0;
    sourd += Math.min(50, now - dernier); dernier = now;
    if (raf && sourd > 400) { arrete(); geste = 3; }                     /* la page ne dessine plus : le navigateur reprend la main */
    if (!geste && Math.abs(e.deltaX) <= Math.abs(d) && (d < 0 ? p < fin + 6 * H : p < fin - 1)) geste = 1;
    if (geste === 1 && !e.cancelable) { if (p > fin) geste = 0; else tenu = now + 200; }   /* geste déjà commencé par le navigateur : dans la zone, on corrige sa vitesse */
    if (geste !== 1 && geste !== 2) return;
    if (e.cancelable) e.preventDefault();
    if (geste === 1) avance(d, 0, 0, LISSE);
  }, { passive: false });

  /* un clic, un lien ou une touche : ce qui reste du geste ne contrarie pas le déplacement demandé */
  function coupe() { glisse = 0; if (!raf && geste !== 1) return; arrete(); geste = 2; coupure = performance.now(); }
  on(window, 'pointerdown', function (e) { if (e.pointerType !== 'touch') coupe(); }, true);

  /* ---------------------------------------------------------------- clavier */
  /* distance demandée par une touche, en hauteurs d'écran : une page du navigateur fait .87, une phrase de l'arrivée .76 */
  function course(e) { return e.key === ' ' ? (e.shiftKey ? -.76 : .76) : { PageDown: .76, PageUp: -.76, ArrowDown: .05, ArrowUp: -.05 }[e.key] || 0; }
  on(window, 'keydown', function (e) { if (!course(e)) coupe(); }, true);
  on(window, 'keydown', function (e) {
    var c = course(e);
    if (!c || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || ailleurs()) return;
    if (e.target.closest && e.target.closest(e.key === ' ' ? 'button,summary,input,textarea,select' : 'input,textarea,select')) return;
    mesure();
    if (window.pageYOffset > (c > 0 ? fin - 1 : fin + .9 * H)) return;
    e.preventDefault(); avance(0, 0, c * H + (e.repeat || c * page < 0 ? 0 : page), LISSE);   /* trois pressions, trois pages ; une touche tenue ne s'accumule pas */
  });

  /* ---------------------------------------------------------------- doigt */
  var doigt = null, stoppe = 0;   /* le doigt suivi (position, heure, vitesse, repris ou non) ; heure où un doigt posé a arrêté l'élan */
  function bouge(e) {
    var t = e.touches[0], p = window.pageYOffset, cote, d, dt;
    if (!doigt) return;
    d = doigt.y - t.clientY;
    if (!doigt.pris) {
      cote = Math.abs(t.clientX - doigt.x);
      if (cote + Math.abs(d) < 5) return;   /* Safari annonce le moindre tremblement : on attend de connaître la direction */
      if (cote > 2 * Math.abs(d) || (d > 0 ? p > fin - 1 : p <= 0 || p > fin + (e.cancelable ? .5 * H : 0))) { doigt = null; return; }
      doigt.pris = true;
    }
    if (e.cancelable) e.preventDefault(); else tenu = performance.now() + 200;   /* doigt posé pendant un élan du navigateur : il garde le geste, on corrige sa vitesse */
    dt = Math.max(1, e.timeStamp - doigt.t) / 1000;
    doigt.v += (d / dt - doigt.v) * (1 - Math.exp(-dt / .05));
    doigt.y = t.clientY; doigt.t = e.timeStamp;
    if (d) avance(d, 0, 0, LISSE_DOIGT);
  }
  function leve(e) {
    if (e.touches.length) return;
    if (tenu) tenu = performance.now() + 1500;
    if (!doigt || !doigt.pris) glisse = performance.now();
    else if (e.type === 'touchend' && e.timeStamp - doigt.t < 80 && Math.abs(doigt.v) > 100) avance(0, doigt.v, 0, LISSE_DOIGT);
    doigt = null;
  }
  on(window, 'touchstart', function (e) {
    var t = e.touches[0];
    stoppe = Math.abs(allure) > 80 ? e.timeStamp : 0;
    arrete(); mesure(); glisse = 0;
    doigt = e.touches.length > 1 || ailleurs() ? null : { x: t.clientX, y: t.clientY, t: e.timeStamp, v: 0, pris: false };
  }, { passive: true });
  [sec, sf].forEach(function (z) { on(z, 'touchmove', bouge, { passive: false }); });   /* ailleurs, le toucher n'attend pas la page */
  ['touchend', 'touchcancel'].forEach(function (ev) { on(window, ev, leve, { passive: true }); });
  /* un doigt posé arrête l'élan sans ouvrir le lien qui se trouve dessous */
  on(window, 'click', function (e) { if (stoppe && e.timeStamp - stoppe < 700) { e.preventDefault(); e.stopPropagation(); } else coupe(); stoppe = 0; }, true);

  /* l'élan d'un doigt laissé au navigateur entre trop vite dans la zone */
  var glisse = 0, vuY = window.pageYOffset, vuT = 0;   /* heure où le doigt s'est levé ; dernière position vue, et son heure */
  on(window, 'scroll', function () {
    var now = performance.now(), p = window.pageYOffset, v = (p - vuY) / Math.max(8, now - vuT) * 1000;
    vuY = p; vuT = now;
    if (raf || !glisse || now - glisse > 3000 || p > (v < 0 ? fin + 2 * H : fin - 1)) return;
    y = p;
    if (Math.abs(v) > 1.1 * permise()) { avance(0, v, 0, LISSE_DOIGT); tenu = now + 1500; }
  }, { passive: true });

  mesure();
  return function () { arrete(); libere(); stops.forEach(function (f) { f(); }); stops = []; };
}
