// @ts-nocheck -- imperative DOM code driven by the shared scroll loop (same style as the other presentations)
/* FLUIDE : un mur sombre et la carte de séance, pilotés par le défilement
   --------------------------------------------------------------------------
   Dépend de window.PARCOURS (socle) et window.PROJET (projet). demarrer(P) est lancé après l'hydratation par
   useDemarrage et renvoie la fonction d'arrêt (React StrictMode lance l'effet deux fois en dev).
   Aucun texte ni chiffre ici, aucune boucle au repos : un seul abonnement à P.on, appelé quand on défile ou redimensionne.
   L'ouverture ne bouge pas. Les autres scènes reçoivent des variables CSS entre 0 et 1 :
     scène 2 (la semaine)  --a exercice remplacé  --b séance ajoutée  --d jours décalés, l'un après l'autre
     scènes 3 et 4         par étape : --vt présence du texte  --v présence du cadre  --vc présence de son contenu
                           --t ce que joue la carte  --pan défilement de la page dans le téléphone
   À partir de 1000 px de large, ces scènes épinglent et suivent leur piste. Un seul grand titre à la fois : le texte d'une étape
   a disparu avant que le suivant entre. Le cadre ([data-cadre] : la carte, le téléphone) reste en place d'une étape à l'autre,
   et son contenu ([data-page]) aussi quand c'est la même page de la carte.
   En dessous, tout est en flux : --a, --b, --d et --t suivent l'entrée de l'image dans la fenêtre, les autres ne servent pas.
   Sans html.pj-pin (mouvement réduit, ?flat) : rien n'est posé, la CSS montre l'état final. */
export function demarrer(P) {
  var PJ = window.PROJET, doc = document;
  if (!P || !PJ || !PJ.pinned) return undefined;
  var seg = PJ.seg, sm = PJ.sm, put = PJ.put;
  var large = window.matchMedia('(min-width:1000px)');
  var s2 = doc.getElementById('besoin'), semaine = s2 && s2.querySelector('.fl-sem');
  var lots = ['outil', 'livre'].map(function (id) {
    var s = doc.getElementById(id);
    return s && { s: s, etapes: [].slice.call(s.querySelectorAll('.fl-et')) };
  });
  if (!semaine || !lots[0] || !lots[1]) return undefined;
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
      var avant = lot.etapes[i - 1], apres = lot.etapes[i + 1];
      /* ce que deux étapes voisines partagent (même cadre, même page) passe de l'une à l'autre d'un coup, à la même place ;
         le reste part en fondu avant que le suivant entre */
      function presence(cle) {
        var entre = !avant ? 1 : cle && avant.dataset[cle] === e.dataset[cle] ? +(u >= i - .02) : sm(i - .02, i + .06, u);
        var sort = !apres ? 1 : cle && apres.dataset[cle] === e.dataset[cle] ? +(u < i + .98) : 1 - sm(i + .89, i + .97, u);
        return Math.min(entre, sort);
      }
      var vt = presence(), v = presence('cadre');
      put(e, '--vt', f(vt));
      put(e, '--v', f(v));
      put(e, '--vc', f(presence('page')));
      put(e, '--t', f(seg(i + .08, i + (+e.dataset.fin || .5), u)));
      put(e, '--pan', f(sm(i + .2, i + .84, u)));
      put(e, 'visibility', vt < .01 && v < .01 ? 'hidden' : 'visible');
    });
  }

  function frame(s) {
    var p2 = large.matches ? P.prog(s2) : entree(semaine, s.vh);
    put(s2, '--a', f(sm(.1, .26, p2)));
    put(s2, '--b', f(sm(.4, .54, p2)));
    put(s2, '--d', f(sm(.7, .88, p2)));
    lots.forEach(function (lot) { etages(lot, s.vh); });
  }
  var off = P.on(frame);
  return function arreter() {
    if (off) off();
    [s2].concat(lots[0].etapes, lots[1].etapes).forEach(function (el) {
      ['--a', '--b', '--d', '--vt', '--v', '--vc', '--t', '--pan', 'visibility'].forEach(function (n) { el.style.removeProperty(n); });
      el.__pj = null;
    });
  };
}
