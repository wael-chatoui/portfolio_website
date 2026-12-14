// @ts-nocheck -- imperative DOM code driven by the shared scroll loop (same style as the other presentations)
/* MOTAPLI : cinq lieux, pilotés par le défilement
   --------------------------------------------------------------------------
   Dépend de window.PARCOURS (socle) et window.PROJET (projet). demarrer(P) est lancé après l'hydratation par
   useDemarrage et renvoie la fonction d'arrêt (React StrictMode lance l'effet deux fois en dev).
   Aucun texte ici, aucune boucle au repos : un seul abonnement à P.on, appelé quand on défile ou redimensionne.
   Chaque scène épinglée reçoit des variables CSS entre 0 et 1 :
     scène 1 (le bureau)      --r rature  --e mot écrit  --n note  --m note de marge  --k coche
     scène 2 (le mur)         --j jours écoulés (0 à 1)  --b même phrase revenue (0 à 1)  --n nombre de jours (0 à 7, entier)
     scènes 3 et 4            par étape : --v présence  --vt présence du texte  --t progression propre
                              --q séances faites (étape 4 de la scène 3, étape 1 de la scène 4)  sur chaque pastille : --on
                              sur la règle : --p  sur la scène : --lp (lampe)  --dx (place du téléphone, 1 à droite, -1 à gauche)  --ard (ardoise)
   Sans html.pj-pin (mouvement réduit, ?flat) : rien n'est posé, la CSS montre l'état final. */
export function demarrer(P) {
  var PJ = window.PROJET, doc = document;
  if (!P || !PJ || !PJ.pinned) return undefined;
  var seg = PJ.seg, sm = PJ.sm, put = PJ.put, clamp = P.clamp;
  var s1 = doc.getElementById('ouverture'), s2 = doc.getElementById('besoin'), s3 = doc.getElementById('outil'), s4 = doc.getElementById('livre');
  if (!s1 || !s2 || !s3 || !s4) return undefined;
  var f = function (v) { return v.toFixed(3); };
  var lots = [s3, s4].map(function (s) {
    return {
      s: s,
      etapes: [].slice.call(s.querySelectorAll('.mp-et')),
      chips: [].slice.call(s.querySelectorAll('.mp-chip')),
      regle: s.querySelector('.mp-regle')
    };
  });

  /* les étapes d'une scène : l'une sort avant que la suivante entre ; "garde" = l'étape qui reste sous la suivante */
  function etages(lot, p, fin, garde) {
    var n = lot.etapes.length, u = p * n, i, vin, vout, v, t, vt;
    for (i = 0; i < n; i++) {
      vin = i === 0 ? 1 : sm(i - .04, i + .08, u);
      vout = i === n - 1 || i === garde ? 1 : 1 - sm(i + .9, i + .98, u);
      v = Math.min(vin, vout);
      t = seg(i === 0 ? .05 : i - .02, i + fin, u);
      vt = Math.min(i === 0 ? 1 : sm(i - .03, i + .09, u), i === n - 1 ? 1 : 1 - sm(i + .87, i + .95, u));
      put(lot.etapes[i], '--v', f(v));
      if (lot.s === s4 && i > 0 && i < 4) put(s4, '--l' + i, f(vin));
      put(lot.etapes[i], '--vt', f(vt));
      put(lot.etapes[i], '--t', f(t));
      lot.etapes[i].style.pointerEvents = v > .5 ? 'auto' : 'none';
      lot.etapes[i].style.visibility = v < .01 ? 'hidden' : 'visible';
      if (lot.chips[i]) put(lot.chips[i], '--on', f(sm(i - .1, i + .1, u) * (i === n - 1 ? 1 : 1 - sm(i + .9, i + 1.1, u))));
      if (lot.s === s3 && i === 3) put(lot.etapes[i], '--q', String(clamp(Math.floor((t - .34) / .12) + 1, 0, 5)));
      if (lot.s === s4 && i === 0) put(lot.etapes[i], '--q', String(clamp(Math.floor((t - .2) / .13) + 1, 0, 5)));
    }
    if (lot.regle) put(lot.regle, '--p', f(p));
    return u;
  }

  function frame() {
    /* scène 1 : on écrit la correction */
    var p = P.prog(s1);
    put(s1, '--r', f(sm(.1, .3, p)));
    put(s1, '--e', f(sm(.3, .56, p)));
    put(s1, '--n', f(sm(.56, .78, p)));
    put(s1, '--m', f(sm(.76, .9, p)));
    put(s1, '--k', f(sm(.86, 1, p)));
    put(s1, '--p', f(p));

    /* scène 2 : la semaine passe, la correction s'efface, la même phrase revient */
    var p2 = P.prog(s2);
    var j = sm(.12, .82, p2);
    put(s2, '--j', f(j));
    put(s2, '--b', f(sm(.78, .95, p2)));
    put(s2, '--n', String(Math.round(j * 7)));
    put(s2, '--p', f(p2));

    /* scène 3 : le bureau du professeur ; la relecture reste à l'écran sous le téléphone */
    var p3 = P.prog(s3);
    etages(lots[0], p3, .66, 2);
    put(s3, '--lp', f(p3));
    put(s3, '--ph', f(sm(2.7, 3.1, p3 * lots[0].etapes.length)));

    /* scène 4 : le téléphone (à droite le temps de la capture, au centre, puis à gauche devant l'ardoise) */
    var p4 = P.prog(s4);
    var u4 = etages(lots[1], p4, .62, 3);
    put(s4, '--dx', f((1 - sm(.7, 1.15, u4)) - sm(3.75, 4.2, u4)));
    put(s4, '--ard', f(sm(3.7, 4.2, u4)));
    put(s4, '--p', f(p4));
  }
  var off = P.on(frame);
  return function arreter() {
    if (off) off();
    var props = ['--r', '--e', '--n', '--m', '--k', '--j', '--b', '--v', '--t', '--q', '--vt', '--on', '--p', '--lp', '--dx', '--ard', '--l1', '--l2', '--l3', '--ph'];
    var els = [s1, s2, s3, s4];
    lots.forEach(function (l) { els = els.concat(l.etapes, l.chips, [l.regle]); });
    els.forEach(function (el) {
      if (!el) return;
      props.forEach(function (n) { el.style.removeProperty(n); });
      el.style.removeProperty('pointer-events'); el.style.removeProperty('visibility');
      el.__pj = null;
    });
  };
}
