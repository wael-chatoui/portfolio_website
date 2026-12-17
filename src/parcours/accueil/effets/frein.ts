// @ts-nocheck -- imperative DOM code in the style of the other effect modules of the home
/* FREIN : un geste de défilement trop fort ne saute plus les phrases.
   Zone : tout ce qui est épinglé en haut de l'accueil, de l'arrivée à la fin du savoir-faire. Plus bas, la vitesse est libre.
   Étapes : les positions où une phrase, un besoin ou un savoir-faire est entier (relais.etapes : des fonctions qui rendent des px depuis le haut de la
   page). La dernière est le haut de la section qui suit la zone.
     molette, pavé tactile   le geste est repris ici, et la règle est la même dans les deux sens. La vitesse ne dépasse pas PLAFOND. Un geste plus fort
                             que ce plafond se pose sur l'étape suivante, même s'il est très bref, et il en faut un nouveau pour repartir. Un geste plus
                             doux passe tel quel. Une page qui se fige un instant ne compte pas pour un nouveau geste : le silence se mesure en images
                             dessinées, et la vitesse demandée avec l'heure propre de chaque événement.
                             Les cinq savoir-faire se suivent de près : la vitesse y est plus basse (OUTILS).
                             Sous la zone, un geste qui descend est laissé au navigateur. Un geste qui remonte est repris dès son départ, sans limite de
                             vitesse : le navigateur ne rend plus la main en cours de geste, et un grand élan traverserait la zone. Il se pose à son entrée.
     doigt                   le navigateur s'en charge (html.sc-crans et .sc-cran, arrivee.css) : un balayage s'arrête à l'étape suivante, dans les
                             deux sens. La zone s'arrête au début du savoir-faire.
     clavier                 Page suivante et Espace vont d'une étape à l'autre.
   Barre de défilement, liens et autres touches : jamais limités.
   demarrerFrein(P, relais) renvoie stop(). ?plafond=1.5 essaie une autre vitesse, ?plafond=0 retire la limite. window.__frein.etat() : réglages. */

/** Vitesse maximale, en hauteurs d'écran par seconde ; part de cette vitesse dans le savoir-faire. */
const PLAFOND = 1.3, OUTILS = .7;
/* temps minimal d'une étape à l'écran quand on la traverse en forçant, silence qui sépare deux gestes (ms) ; lissage (s) */
const POSE = 450, SILENCE = 180, LISSAGE = .1;
/* ce qu'un geste peut demander d'avance, en hauteurs d'écran : de quoi atteindre l'étape suivante, la plus éloignée comprise (du titre « Cinq savoir-faire » au premier) */
const AVANCE = 1.15;

export function demarrerFrein(P: any, relais: any): () => void {
  var doc = document, root = doc.documentElement;
  var sec = doc.getElementById('ouverture'), pin = doc.getElementById('sc-pin'), sf = doc.getElementById('savoir-faire'), titre = doc.getElementById('sf-titre');
  if (!P || !P.barre || !sec || !pin || !sf || !titre || !root.classList.contains('sc-pin')) return function () {};
  var stops = [];
  function on(cible, ev, fn, opts) { cible.addEventListener(ev, fn, opts); stops.push(function () { cible.removeEventListener(ev, fn, opts); }); }
  var essai = /[?&]plafond=([\d.]+)/.exec(location.search), plafond = essai ? Math.min(20, +essai[1] || 0) : PLAFOND;
  var large = matchMedia('(min-width:761px)');   /* en dessous, le savoir-faire est une liste : la zone s'arrête à son titre */
  var H = 1, etapes = [], outils = 0, fin = 0, bout = 0, bord = 0;   /* hauteur d'écran, étapes, début du savoir-faire, sa fin, entrée de la zone par le bas, dernier départ d'un geste repris en descendant */

  function mesure() {
    var r = sf.getBoundingClientRect();
    H = pin.clientHeight; etapes = [];
    relais.etapes.forEach(function (f) { etapes = etapes.concat(f()); });
    etapes.sort(function (a, b) { return a - b; });
    outils = r.top + window.pageYOffset;
    if (!large.matches) outils = Math.min(outils, titre.getBoundingClientRect().top + window.pageYOffset - P.barre.offsetHeight - 20);   /* son étiquette reste visible sous la barre */
    fin = outils + (large.matches ? Math.max(0, r.height - window.innerHeight) : 0);
    bout = large.matches ? sf.nextElementSibling.getBoundingClientRect().top + window.pageYOffset : fin;   /* le haut de la section d'après ; quand le savoir-faire est une liste, son titre */
    bord = large.matches ? Math.max(fin, bout - .1 * H) : fin;   /* tant que la section d'après n'est pas arrivée en haut, un geste fort s'y arrête */
  }

  /* ---------------------------------------------------------------- clavier : une pression, une étape */
  on(window, 'keydown', function (e) {
    var sens = e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey) ? 1 : e.key === 'PageUp' || (e.key === ' ' && e.shiftKey) ? -1 : 0;
    if (!sens || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || root.classList.contains('arr-porte')) return;
    if (e.key === ' ' && e.target.closest && e.target.closest('a,button,input,textarea,select')) return;
    mesure();
    var y = window.pageYOffset, jeu = .04 * H, l = etapes.concat(bout), a;
    if (y > bout + jeu) return;
    a = sens > 0 ? l.filter(function (v) { return v > y + jeu; })[0] : l.filter(function (v) { return v < y - jeu; }).pop();
    if (a === undefined) return;
    e.preventDefault(); window.scrollTo({ top: a, behavior: 'smooth' });
  });

  mesure();
  if (plafond) { if (matchMedia('(pointer: coarse)').matches) doigt(); else molette(); }
  var api = window.__frein = { etat: function () { mesure(); return { H: H, etapes: etapes, fin: fin, bout: bout, plafond: plafond, crans: root.classList.contains('sc-crans') }; } };
  return function () {
    stops.forEach(function (f) { f(); }); stops = [];
    if (window.__frein === api) delete window.__frein;
  };

  /* ---------------------------------------------------------------- molette et pavé tactile */
  function molette() {
    var y = 0, lu = 0, reste = 0, recu = 0, allure = 0;   /* position voulue, position relue, distance demandée pas encore parcourue, distance reçue depuis la dernière image, vitesse de la page */
    var raf = 0, avant = 0, sourd = 0;                    /* image demandée, heure de la dernière, temps passé depuis elle à recevoir des événements */
    var dernier = -1e9, qui = 0, coupure = 0;             /* dernier événement ; le geste est au navigateur (0), à nous (1), coupé (2) ; heure de la dernière coupure */
    var heure = 0, duree = 0, calme = 0, heurt = -1e9;    /* heure propre du dernier événement, durée couverte par la distance reçue, temps dessiné sans événement, dernier à-coup de la page */
    var sens = 1, v = 0, cime = 0, creux = -1;            /* le geste descend (1) ou remonte (-1) ; vitesse demandée, son sommet, son creux (-1 : pas encore retombée) */
    var fort = false, neuf = false, seuil = 0;            /* geste plus fort que le plafond ; un autre geste a suivi ; on vise la première étape après seuil */
    var pose = 0, vPose = 0;                              /* arrivée sur l'étape (0 : en chemin), vitesse demandée à ce moment */

    function depart() { fort = neuf = false; pose = 0; seuil = window.pageYOffset + sens * .1 * H; }   /* une phrase déjà presque entière est lue : on va à la suivante */

    function roue(e) {
      var d = e.deltaY, now = performance.now();   /* deltaY lu avant deltaMode : Firefox le donne alors en px */
      if (e.deltaMode) d *= e.deltaMode === 1 ? 18 : window.innerHeight;
      if (!d || Math.abs(e.deltaX) > Math.abs(d) || e.ctrlKey || e.shiftKey || e.defaultPrevented || root.classList.contains('arr-porte')) return;
      var repos = raf ? calme > SILENCE : now - dernier > SILENCE, t = e.timeStamp || now;
      if (repos || (!qui && d < 0 && e.cancelable && now - coupure > 2000)) {
        mesure(); qui = d < 0 || window.pageYOffset < bord - 2 ? 1 : 0;   /* sous la zone, un geste qui descend reste au navigateur */
        cime = 0; creux = -1;
        if (fort && (raf || (pose && now - pose < POSE))) neuf = true; else depart();   /* le précédent n'a pas fini sur son étape : celui-ci compte pour la suivante */
      }
      duree += repos ? 16 : Math.min(1000, Math.max(1, t - heure)); heure = t;
      sourd += Math.min(50, now - dernier); dernier = now;
      if (raf && sourd > 400) { cancelAnimationFrame(raf); raf = 0; reste = recu = 0; qui = 0; coupure = now; }   /* la page ne dessine plus : le navigateur reprend la main */
      if (!e.cancelable) qui = 0;
      if (!qui) return;
      e.preventDefault();
      if (qui === 2) { if (now - coupure < 2000) return; qui = 1; }
      recu += d;
      if (!raf) { y = lu = window.pageYOffset; reste = v = allure = calme = sourd = 0; duree = 16; avant = now; raf = requestAnimationFrame(image); }
    }

    function image(now) {
      raf = sourd = 0;
      var dt = Math.min(.05, Math.max(.008, (now - avant) / 1000)), dv = Math.max(8, duree) / 1000, d = recu * sens, zone = y < bout + 1, libre = 1e9, pas, max;
      if (now - avant > 100 || duree > 120) heurt = now;
      calme = recu ? 0 : calme + (heurt === now ? 17 : dt * 1000);   /* une image en retard ne dit rien du silence : les événements attendent encore */
      avant = now; recu = duree = 0;
      if (Math.abs(window.pageYOffset - lu) > 2) { coupe(); return; }   /* autre chose a déplacé la page */
      if (d < 0) { sens = -sens; d = -d; reste = v = allure = cime = 0; creux = -1; depart(); }   /* demi-tour : c'est un nouveau geste */
      if (d) v += (d / dv - v) * (1 - Math.exp(-dv / .09)); else if (calme > 60) v *= Math.exp(-dt / .09);
      /* la vitesse retombe, puis remonte : c'est un nouveau geste, même si l'élan du précédent dure encore. Juste après un à-coup, les événements en retard
         arrivent groupés et la faussent : on repart d'elle sans la juger */
      if (now - heurt < 150) { cime = v; creux = -1; }
      else if (creux < 0) { cime = Math.max(cime, v); if (v < .6 * cime) creux = v; }
      else if (v > creux * 1.6 + .45 * H) { neuf = true; cime = v; creux = -1; }
      else creux = Math.min(creux, v);
      reste += d;
      if (zone) reste = Math.min(reste, AVANCE * H);
      if (reste > Math.max(120, .15 * H) + 50) fort = true;
      if (fort) {
        libre = jusquEtape(now);
        if (libre < 1.5 && !neuf) reste = Math.min(reste, libre);                                       /* posé : la fin du même geste ne compte plus */
        else if (!pose && v < .5 * H && libre - reste < .5 * H) reste = Math.max(reste, libre);         /* un geste bref finit sur l'étape, pas au milieu du passage */
      }
      pas = Math.min(reste, libre);
      if (pas > .4) pas *= 1 - Math.exp(-dt / LISSAGE);
      if (zone) {
        max = plafond * H * (y > outils ? Math.min(1, OUTILS + Math.max(0, y - fin) / H) : 1);
        if (fort) max = Math.min(max, allure + plafond * H * dt / .1);              /* départ en douceur : pleine vitesse en 0,1 s */
        pas = Math.min(pas, max * dt);
      }
      allure = pas / dt;
      reste -= pas; y = P.clamp(y + sens * pas, 0, root.scrollHeight - window.innerHeight);
      window.scrollTo(0, y); lu = window.pageYOffset;
      if (reste > 0 || calme < SILENCE) raf = requestAnimationFrame(image);
    }

    /* distance permise à un geste fort : jusqu'à l'étape suivante ; on en repart après POSE, pour un nouveau geste ou si la poussée ne faiblit pas */
    function jusquEtape(now) {
      var l = etapes.concat(bout).filter(function (e) { return (e - seuil) * sens > 0 && (e - y) * sens > -1; }), a = sens > 0 ? l[0] : l.pop(), d = (a - y) * sens;
      if (a === undefined) return 1e9;
      if (d < .03 * H && !pose) { pose = now; vPose = v; }
      if (d < 1.5 && now - pose > POSE && (neuf || (v > .4 * H && v > .75 * vPose))) { seuil = a; pose = 0; neuf = false; return jusquEtape(now); }
      return Math.max(0, d);
    }

    /* un clic, un lien ou une touche arrête l'élan : ce qui reste du geste ne contrarie pas le déplacement demandé */
    function coupe() { if (!raf && qui !== 1) return; cancelAnimationFrame(raf); raf = 0; reste = recu = 0; depart(); qui = 2; coupure = performance.now(); }
    ['pointerdown', 'click', 'keydown'].forEach(function (ev) { on(window, ev, coupe, true); });

    on(window, 'wheel', roue, { passive: false });
    stops.push(function () { cancelAnimationFrame(raf); });
  }

  /* ---------------------------------------------------------------- doigt : des crans que le navigateur ne peut pas sauter */
  function doigt() {
    var crans = [], cle = '', haut = -1, actif = false, minuteur = 0, touche = false;
    /* sur une tablette, le savoir-faire a aussi ses étapes : trop proches pour le doigt, elles ne servent pas ici */
    function arrets() { return etapes.filter(function (v) { return v < outils - 2; }).concat(outils); }
    function place() {
      mesure(); haut = sec.offsetHeight;
      var t = sec.getBoundingClientRect().top + window.pageYOffset, l = arrets().map(function (v) { return Math.round(v - t); });
      if (l.join() === cle) return;
      cle = l.join(); retire();
      crans = l.map(function (v) { var i = doc.createElement('i'); i.className = 'sc-cran'; i.style.top = v + 'px'; sec.appendChild(i); return i; });
    }
    function retire() { crans.forEach(function (i) { i.remove(); }); crans = []; }
    function etat(oui) { if (oui !== actif) { actif = oui; root.classList.toggle('sc-crans', oui); } }
    /* dans la zone et immobile : on rejoint l'étape la plus proche, puis les crans s'activent */
    function rejoint() {
      var y = window.pageYOffset, a;
      if (touche || y >= outils - 2 || root.classList.contains('arr-porte')) return;
      place();
      a = arrets().reduce(function (m, v) { return Math.abs(v - y) < Math.abs(m - y) ? v : m; }, 0);
      if (Math.abs(a - y) > 2) window.scrollTo({ top: a, behavior: 'smooth' }); else etat(true);
    }
    function attend() { clearTimeout(minuteur); if (!actif) minuteur = setTimeout(rejoint, 200); }
    place();
    stops.push(P.on(function (s) {
      if (sec.offsetHeight !== haut) place();
      if (s.y >= outils - 2) etat(false);   /* sorti de la zone : défilement libre */
      attend();
    }), function () { clearTimeout(minuteur); etat(false); retire(); });
    on(window, 'touchstart', function () { touche = true; }, { passive: true });
    ['touchend', 'touchcancel'].forEach(function (ev) { on(window, ev, function (e) { touche = e.touches.length > 0; attend(); }, { passive: true }); });
    on(doc, 'arr:entre', attend);
    /* un lien de la page ou le bouton Retour va droit à sa cible (sur window : avant les modules qui traitent eux-mêmes leurs liens) */
    on(window, 'click', function (e) { if (e.target.closest && e.target.closest('a[href^="#"]')) { etat(false); attend(); } }, true);
    on(window, 'popstate', function () { etat(false); attend(); });
  }
}
