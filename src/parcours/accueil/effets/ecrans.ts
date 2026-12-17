// @ts-nocheck -- imperative DOM and canvas code, like the other effect modules
/* ==========================================================================
   ÉCRANS DES OUTILS : besoins 01 et 04 (accueil/ecrans.tsx, styles et durées dans ecrans.css)
   Le serveur les rend dans leur état final. Ici, data-etat passe de "debut" à "joue", puis à "fin".
   L'action ne se joue qu'une fois : le résultat reste affiché, même si on revient en arrière.
   formes() dessine l'interface telle qu'elle est affichée, sans aucun mot : c'est l'image que reçoit la pièce
   (lumière sur le mur, reflet sur la table, matrice de points). Les mots restent du vrai texte, posé par-dessus.
   ========================================================================== */

var DUREE = 3100;   /* ms : un peu plus que la plus longue des deux actions (ecrans.css) */
var PIECES = '.ec-suivi,.ec-fiche,.ec-statut .apres,.ec-fen,.ec-barre,.ec-barre i,.ec-ban,.ec-logo,.ec-gris i,.ec-ext,.ec-btn,.ec-tete,.ec-ligne,.lueur,.coeur';

/** change() est appelé quand formes() ne correspond plus à ce qui est affiché. */
export function ecranOutil(ec: any, change: () => void) {
  var ville = ec.querySelector('.ec-ville'), minuteur = 0;
  ec.dataset.etat = 'debut';
  if (ville && !ville.complete) ville.addEventListener('load', change, { once: true });

  function fini() {
    if (ec.dataset.etat !== 'joue') return;
    clearTimeout(minuteur);
    ec.dataset.etat = 'fin';
    change();
  }
  return {
    jouer: function () {
      if (ec.dataset.etat !== 'debut') return;
      ec.dataset.etat = 'joue';
      minuteur = setTimeout(fini, DUREE);
    },
    /* l'écran s'éteint avant la fin : le résultat sera là au retour */
    finir: fini,
    arreter: function () { clearTimeout(minuteur); if (ville) ville.removeEventListener('load', change); },
    formes: function () {
      var R = ec.getBoundingClientRect(), L = 1440, k = L / Math.max(1, R.width), c = document.createElement('canvas');
      c.width = L; c.height = Math.max(1, Math.round(R.height * k));
      var x = c.getContext('2d');
      x.fillStyle = getComputedStyle(ec).backgroundColor; x.fillRect(0, 0, c.width, c.height);
      if (ville && ville.complete && ville.naturalWidth && ville.offsetWidth) {
        var e = Math.max(c.width / ville.naturalWidth, c.height / ville.naturalHeight), w = ville.naturalWidth * e, h = ville.naturalHeight * e;
        x.drawImage(ville, (c.width - w) / 2, (c.height - h) / 2, w, h);
      }
      ec.querySelectorAll(PIECES).forEach(function (n) {
        var b = n.getBoundingClientRect(), s = getComputedStyle(n);
        if (!b.width || s.opacity === '0') return;
        if (n.matches('.ec-ligne') && b.top > n.parentNode.getBoundingClientRect().bottom - 2) return;   /* téléphone : lignes coupées par la fenêtre */
        var X = (b.left - R.left) * k, Y = (b.top - R.top) * k, l = b.width * k, H = b.height * k;
        x.beginPath();
        if (n.tagName === 'circle') {
          var cx = X + l / 2, cy = Y + H / 2, d = x.createRadialGradient(cx, cy, 0, cx, cy, l / 2);
          d.addColorStop(0, 'rgba(255,128,178,.55)'); d.addColorStop(1, 'rgba(255,128,178,0)');
          x.arc(cx, cy, l / 2, 0, 7);
          x.fillStyle = n.matches('.lueur') ? d : s.fill;
        } else {
          var rayon = Math.min(parseFloat(s.borderTopLeftRadius) * k || 0, l / 2, H / 2);
          if (rayon && x.roundRect) x.roundRect(X, Y, l, H, rayon); else x.rect(X, Y, l, H);
          x.fillStyle = s.backgroundColor;
        }
        x.fill();
      });
      return c;
    },
  };
}
