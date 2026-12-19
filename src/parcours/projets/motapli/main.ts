// @ts-nocheck -- imperative DOM code driven by the shared scroll loop (same style as the other presentations)
/* MOTAPLI : une seule table claire, pilotée par le défilement
   --------------------------------------------------------------------------
   Dépend de window.PARCOURS (socle) et window.PROJET (projet). demarrer(P) est lancé après l'hydratation par
   useDemarrage et renvoie la fonction d'arrêt (React StrictMode lance l'effet deux fois en dev).
   Aucun texte ici, aucune boucle au repos : un seul abonnement à P.on, appelé quand on défile ou redimensionne.
   L'ouverture ne bouge pas : la fiche est corrigée dès l'affichage. Les autres scènes reçoivent des variables CSS entre 0 et 1 :
     scène 2 (le calendrier)  --j jours écoulés  --b même phrase revenue
     scènes 3 et 4            par étape : --vt présence du texte et du contenu de l'écran  --v présence du cadre  --t progression propre
   À partir de 1000 px de large, ces scènes épinglent et suivent leur piste. Un seul grand titre à la fois : le texte d'une étape
   a disparu avant que le suivant entre. Le cadre ([data-cadre] : l'ordinateur, le téléphone) reste en place d'une étape à
   l'autre quand c'est le même : seul son contenu change.
   En dessous, tout est en flux : --j, --b et --t suivent l'entrée de l'image dans la fenêtre, --v et --vt ne servent pas.
   Sans html.pj-pin (mouvement réduit, ?flat) : rien n'est posé, la CSS montre l'état final. */
export function demarrer(P) {
  var PJ = window.PROJET, doc = document;
  if (!P || !PJ || !PJ.pinned) return undefined;
  var seg = PJ.seg, sm = PJ.sm, put = PJ.put;
  var large = window.matchMedia('(min-width:1000px)');
  var s2 = doc.getElementById('besoin'), plan = s2 && s2.querySelector('.mp-plan');
  var lots = ['outil', 'livre'].map(function (id) {
    var s = doc.getElementById(id);
    return s && { s: s, etapes: [].slice.call(s.querySelectorAll('.mp-et')) };
  });
  if (!plan || !lots[0] || !lots[1]) return undefined;
  var f = function (v) { return v.toFixed(3); };
  /* en flux : 0 quand l'image entre par le bas, 1 quand elle est visible en entier (ou sur 60 % de la fenêtre, si elle est plus haute) */
  function entree(el, vh) {
    var r = el.getBoundingClientRect();
    return seg(.1, .92, (vh - r.top) / Math.min(r.height, vh * .6));
  }

  function etages(lot, vh) {
    var n = lot.etapes.length, u = P.prog(lot.s) * n;
    lot.etapes.forEach(function (e, i) {
      if (!large.matches) {
        put(e, '--t', f(entree(e.lastElementChild, vh)));
        put(e, 'visibility', 'visible');
        return;
      }
      var avant = lot.etapes[i - 1], apres = lot.etapes[i + 1], cadre = e.dataset.cadre;
      var vt = Math.min(avant ? sm(i - .02, i + .06, u) : 1, apres ? 1 - sm(i + .89, i + .97, u) : 1);
      /* même cadre que l'étape voisine : le cadre prend le relais d'un coup, à la même place, et seul son contenu change */
      var entre = !avant ? 1 : avant.dataset.cadre === cadre ? +(u >= i - .02) : sm(i - .05, i + .08, u);
      var sort = !apres ? 1 : apres.dataset.cadre === cadre ? +(u < i + .98) : 1 - sm(i + .88, i + 1, u);
      var v = Math.min(entre, sort);
      put(e, '--vt', f(vt));
      put(e, '--v', f(v));
      /* chaque image se remplit vite puis reste pleine ; celle de la première étape pendant que la scène arrive */
      put(e, '--t', f(i === 0 ? seg(vh * .7, vh * -.35, lot.s.getBoundingClientRect().top) : seg(i - .08, i + .36, u)));
      put(e, 'visibility', vt < .01 && v < .01 ? 'hidden' : 'visible');
    });
  }

  function frame(s) {
    var p2 = large.matches ? P.prog(s2) : entree(plan, s.vh);
    put(s2, '--j', f(sm(.08, .8, p2)));
    put(s2, '--b', f(sm(.76, .94, p2)));
    lots.forEach(function (lot) { etages(lot, s.vh); });
  }
  var off = P.on(frame);
  return function arreter() {
    if (off) off();
    [s2].concat(lots[0].etapes, lots[1].etapes).forEach(function (el) {
      ['--j', '--b', '--v', '--vt', '--t', 'visibility'].forEach(function (n) { el.style.removeProperty(n); });
      el.__pj = null;
    });
  };
}
