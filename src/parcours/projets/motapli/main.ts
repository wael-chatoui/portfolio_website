// @ts-nocheck -- imperative DOM code driven by the shared scroll loop (same style as the other presentations)
/* MOTAPLI : la page de cahier, pilotée par le défilement
   --------------------------------------------------------------------------
   Dépend de window.PARCOURS (socle) et window.PROJET (projet). demarrer(P) est lancé après l'hydratation par
   useDemarrage et renvoie la fonction d'arrêt (React StrictMode lance l'effet deux fois en dev).
   Aucun texte ici, aucune boucle au repos : un seul abonnement à P.on, appelé quand on défile ou redimensionne.
   Le décor : sur #mp-cahier, --nuit (0 jour, 1 nuit), --tx (couleur du texte, bascule vite), --lx (position de la
   lampe, en %), --sx et --sy (décalage des ombres portées : elles suivent la lumière), --sol (vitre de la fenêtre).
   Le jour se couche pendant la semaine de la scène 2, la lampe éclaire les scènes 3 puis le matin revient au début de la 4.
   Chaque scène épinglée reçoit des variables CSS entre 0 et 1 :
     scène 1  --r rature  --e mot écrit  --n note  --m note de marge  --k coche
     scène 2  --j jours écoulés (0 à 1)  --b même phrase revenue (0 à 1)  --n nombre de jours (0 à 7, entier)
     scènes 3 et 4  par étape : --v présence  --t progression propre ; --q séances faites (étape 4 de la scène 3)
                    sur le plateau : --rot inclinaison  --hl reflet ; sur chaque pastille : --on ; sur la règle : --p
   Sans html.pj-pin (mouvement réduit, ?flat) : rien n'est posé, la CSS montre l'état final. */
export function demarrer(P) {
  var PJ = window.PROJET, doc = document;
  if (!P || !PJ || !PJ.pinned) return undefined;
  var seg = PJ.seg, sm = PJ.sm, put = PJ.put, clamp = P.clamp;
  var cah = doc.getElementById('mp-cahier');
  var s1 = doc.getElementById('ouverture'), s2 = doc.getElementById('besoin'), s3 = doc.getElementById('outil'), s4 = doc.getElementById('livre');
  if (!cah || !s1 || !s2 || !s3 || !s4) return undefined;
  var f = function (v) { return v.toFixed(3); };
  var lots = [s3, s4].map(function (s) {
    return {
      s: s,
      etapes: [].slice.call(s.querySelectorAll('.mp-et')),
      plateau: s.querySelector('.mp-plateau'),
      chips: [].slice.call(s.querySelectorAll('.mp-chip')),
      regle: s.querySelector('.mp-regle')
    };
  });
  var themes = [s2, s3, s4];

  /* les étapes d'une scène à plateau : l'une sort avant que la suivante entre, le plateau reste */
  function etages(lot, p, fin) {
    var n = lot.etapes.length, u = p * n, i, vin, vout, v, t;
    for (i = 0; i < n; i++) {
      /* la sortie finit avant que l'entrée commence : jamais deux textes l'un sur l'autre */
      vin = i === 0 ? 1 : sm(i - .04, i + .08, u);
      vout = i === n - 1 ? 1 : 1 - sm(i + .9, i + .98, u);
      v = Math.min(vin, vout);
      t = seg(i === 0 ? .05 : i - .02, i + fin, u);
      var vt = Math.min(i === 0 ? 1 : sm(i - .03, i + .09, u), i === n - 1 ? 1 : 1 - sm(i + .87, i + .95, u));
      put(lot.etapes[i], '--v', f(v));
      put(lot.etapes[i], '--vt', f(vt));
      put(lot.etapes[i], '--t', f(t));
      lot.etapes[i].style.pointerEvents = v > .5 ? 'auto' : 'none';
      lot.etapes[i].style.visibility = v < .01 ? 'hidden' : 'visible';
      if (lot.chips[i]) put(lot.chips[i], '--on', f(sm(i - .1, i + .1, u) * (i === n - 1 ? 1 : 1 - sm(i + .9, i + 1.1, u))));
      if (lot.s === s3 && i === 3) put(lot.etapes[i], '--q', String(clamp(Math.floor((t - .34) / .12) + 1, 0, 5)));
    }
    if (lot.plateau) {
      put(lot.plateau, '--rot', f(-1.1 + 2.2 * p) + 'deg');
      put(lot.plateau, '--hl', f(18 + 64 * p) + '%');
    }
    if (lot.regle) put(lot.regle, '--p', f(p));
  }

  function frame(s) {
    /* scène 1 : on écrit la correction */
    var p = P.prog(s1);
    put(s1, '--r', f(sm(.1, .3, p)));
    put(s1, '--e', f(sm(.3, .56, p)));
    put(s1, '--n', f(sm(.56, .78, p)));
    put(s1, '--m', f(sm(.76, .9, p)));
    put(s1, '--k', f(sm(.86, 1, p)));

    /* scène 2 : la semaine passe, la correction s'efface, la même phrase revient */
    var p2 = P.prog(s2);
    var j = sm(.12, .82, p2);
    put(s2, '--j', f(j));
    put(s2, '--b', f(sm(.78, .95, p2)));
    put(s2, '--n', String(Math.round(j * 7)));

    /* scènes 3 et 4 : un plateau, des étapes */
    var p3 = P.prog(s3), p4 = P.prog(s4);
    etages(lots[0], p3, .66);
    etages(lots[1], p4, .62);

    /* le décor : le jour baisse pendant la semaine, la lampe éclaire l'outil, le matin revient avec la scène 4 */
    var nuit = sm(.2, .84, p2) * (1 - sm(.03, .26, p4));
    var lx = 76 - 14 * p3 + 6 * sm(0, 1, p4);
    put(cah, '--nuit', f(nuit));
    put(cah, '--tx', f(sm(.47, .53, nuit)));
    put(cah, '--lx', f(lx) + '%');
    put(cah, '--sx', f(9 * (1 - nuit) + (70 - lx) * 1.2 * nuit));
    put(cah, '--sy', f(9 + 4 * nuit));
    put(cah, '--sol', f(s.y * .16));
    var th = nuit > .5 ? 'sombre' : 'papier';
    for (var i = 0; i < themes.length; i++) if (themes[i].getAttribute('data-theme') !== th) themes[i].setAttribute('data-theme', th);
  }
  var off = P.on(frame);
  return function arreter() {
    if (off) off();
    var props = ['--r', '--e', '--n', '--m', '--k', '--j', '--b', '--v', '--t', '--q', '--vt', '--rot', '--hl', '--on', '--p'];
    var els = [s1, s2];
    lots.forEach(function (l) { els = els.concat(l.etapes, l.chips, [l.plateau, l.regle]); });
    els.forEach(function (el) {
      if (!el) return;
      props.forEach(function (n) { el.style.removeProperty(n); });
      el.style.removeProperty('pointer-events'); el.style.removeProperty('visibility');
      el.__pj = null;
    });
    ['--nuit', '--tx', '--lx', '--sx', '--sy', '--sol'].forEach(function (n) { cah.style.removeProperty(n); });
    cah.__pj = null;
    themes.forEach(function (e) { e.setAttribute('data-theme', 'papier'); });
  };
}
