/* Port Next.js : servi tel quel depuis public/parcours/ et chargé par un <script src> bloquant dans le <head> du layout
   (src/app/(parcours)/layout.tsx), après le script en ligne qui pose data-page et les classes sur <html>.
   Seul changement par rapport au prototype : les adresses des présentations n'ont plus de barre finale (/projets/<id>).

   TRANSITION : glissement plein écran entre la liste et les présentations de projet
   --------------------------------------------------------------------------
   Chargé par la liste (data-page="liste") et par chaque présentation (data-page="projet").
   Ne dépend de rien au chargement : il peut être placé n'importe où, mais le plus tôt est le mieux
   (l'événement pagereveal ne doit pas être manqué ; sur la liste, un <link rel="expect"> retient
   le premier affichage jusqu'à la fin du document).

   Liens (contrat)
     data-vers="droite" + data-projet="<id>"   départ vers la droite (liste vers projet, projet suivant)
     data-vers="gauche"                         retour
   Le sens est déduit de l'historique : un clic, le bouton Retour ou Avant du navigateur donnent le
   même mouvement (aller = vers la droite, revenir = vers la gauche).

   Élément partagé : view-transition-name "ecran-projet" posé seulement le temps de la transition,
   sur le [data-ecran] de la ligne cliquée (liste) et sur le [data-ecran] de l'ouverture (projet).

   API  window.TRANSITION
     .prete     Promise résolue quand l'entrée est finie ou absente (jamais rejetée, 3,5 s au plus)
     .retour    true quand la liste est atteinte au retour d'un projet
     .restaure  true quand la liste remet la position de défilement d'origine
     .duree     800 (ms)

   Deux voies
     1. Transitions de vue entre documents (@view-transition dans transition.css, pageswap,
        pagereveal, types vers-droite / vers-gauche).
     2. Repli sans prise en charge : rideau CSS joué à la sortie puis à l'entrée, drapeau en
        sessionStorage. Mouvement réduit : aucune animation, changement de page simple.
   Jamais de page bloquée : toutes les classes et tous les noms sont retirés à pageshow (cache
   avant/arrière), à la fin de la transition et par minuterie de sécurité. */
(function () {
  'use strict';
  var root = document.documentElement;
  var T = window.TRANSITION = window.TRANSITION || {};
  var GENRE = root.getAttribute('data-page') === 'projet' ? 'projet' : 'liste';
  var KEY = 'parcours.transition', KEY_ECRAN = 'parcours.ecran';
  var DUREE = 800, FRAIS = 10000, NOM = 'ecran-projet';
  var reduit = matchMedia('(prefers-reduced-motion: reduce)');
  var VT = 'onpageswap' in window && 'onpagereveal' in window;
  var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
  var typeNav = nav.type || 'navigate';

  T.duree = DUREE;
  T.retour = false;
  T.restaure = false;

  /* ---- prete ---- */
  var fini = false, ouvrir;
  T.prete = new Promise(function (r) { ouvrir = r; });
  function pret() { if (!fini) { fini = true; ouvrir(); } }
  setTimeout(pret, 3500);

  /* ---- drapeau de navigation (sessionStorage) ---- */
  function lire(cle) {
    try {
      var o = JSON.parse(sessionStorage.getItem(cle || KEY));
      return o && Date.now() - o.t < FRAIS ? o : null;
    } catch (e) { return null; }
  }
  function ecrire(o, cle) {
    try { o.t = Date.now(); sessionStorage.setItem(cle || KEY, JSON.stringify(o)); } catch (e) {}
  }
  function effacer(cle) { try { sessionStorage.removeItem(cle || KEY); } catch (e) {} }

  /* ---- adresses ---- */
  function chemin(url) { try { return new URL(url, location.href).pathname; } catch (e) { return ''; } }
  function genre(url) { return chemin(url).indexOf('/projets/') > -1 ? 'projet' : 'liste'; }
  function projetId(url) { var m = /\/projets\/([^/]+)/.exec(chemin(url)); return m ? m[1] : null; }

  /* ---- sens : pousser = aller à droite, revenir = aller à gauche ---- */
  function sens(act) {
    if (!act || !act.entry || !act.from) return null;
    var t = act.navigationType;
    if (t === 'reload') return null;
    if (t === 'traverse') {
      var a = act.from.index, b = act.entry.index;
      if (a >= 0 && b >= 0 && a !== b) return b < a ? 'gauche' : 'droite';
    } else {
      var f = lire();
      if (f && !f.auto && (f.vers === 'droite' || f.vers === 'gauche')) return f.vers;
    }
    var g1 = genre(act.from.url), g2 = genre(act.entry.url);
    if (g1 === 'liste' && g2 === 'projet') return 'droite';
    if (g1 === 'projet' && g2 === 'liste') return 'gauche';
    if (g1 === 'projet' && g2 === 'projet') return t === 'traverse' ? 'gauche' : 'droite';
    return null;
  }

  function sage(vt) {            /* une transition sautée rejette ses promesses : on les absorbe */
    ['ready', 'updateCallbackDone'].forEach(function (k) { if (vt && vt[k] && vt[k].catch) vt[k].catch(function () {}); });
    if (vt && vt.finished && vt.finished.catch) vt.finished.catch(function () {});
    return vt;
  }
  function sauter(vt) { try { sage(vt).skipTransition(); } catch (e) {} }

  /* Au départ d'une traversée (Retour, Avant), Chrome ne donne pas l'entrée d'arrivée (entry = null) :
     on la déduit des voisines dans l'historique. La page d'arrivée connaît le vrai sens (pagereveal). */
  function destination(act) {
    if (!act) return null;
    if (act.entry) return act.entry;
    if (act.navigationType !== 'traverse' || !window.navigation || !navigation.entries) return null;
    try {
      var es = navigation.entries(), i = navigation.currentEntry.index;
      var av = es[i - 1], ap = es[i + 1];
      if (GENRE === 'projet') return av && genre(av.url) === 'liste' ? av : (ap || av || null);
      return ap && genre(ap.url) === 'projet' ? ap : (av || ap || null);
    } catch (e) { return null; }
  }

  /* ---- élément partagé ---- */
  var nommes = [];
  function nommer(el) {
    if (!el) return false;
    el.style.setProperty('view-transition-name', NOM);
    nommes.push(el);
    return true;
  }
  function oterNoms() {
    nommes.forEach(function (el) { el.style.removeProperty('view-transition-name'); });
    nommes = [];
    [].forEach.call(document.querySelectorAll('[data-ecran]'), function (el) {
      if (el.style.getPropertyValue('view-transition-name') === NOM) el.style.removeProperty('view-transition-name');
    });
  }
  function visible(el) {
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    var w = Math.min(r.right, innerWidth) - Math.max(r.left, 0), h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    return w > 0 && h > 0 && (w * h) / (r.width * r.height) > 0.6;
  }
  function ecranDe(id) {
    var row = id && document.getElementById('project-' + id);
    return row ? row.querySelector('[data-ecran]') : null;
  }
  /* page qui part : l'écran à nommer, ou null */
  function ecranDepart(act, s) {
    var g = genre(act.entry.url);
    if (GENRE === 'liste' && s === 'droite' && g === 'projet') { var e1 = ecranDe(projetId(act.entry.url)); return e1 && visible(e1) ? e1 : null; }
    if (GENRE === 'projet' && s === 'gauche' && g === 'liste') { var e2 = document.querySelector('[data-ecran]'); return e2 && visible(e2) ? e2 : null; }
    return null;
  }
  /* page qui arrive */
  function ecranArrivee(act, s) {
    var g = genre(act.from.url);
    if (GENRE === 'projet' && s === 'droite' && g === 'liste') return document.querySelector('[data-ecran]');
    if (GENRE === 'liste' && s === 'gauche' && g === 'projet') { var e = ecranDe(projetId(act.from.url)); return e && visible(e) ? e : null; }
    return null;
  }

  /* ---- position de la liste ---- */
  var py = 0;
  try { py = history.state && typeof history.state.py === 'number' ? history.state.py : 0; } catch (e) {}
  function sauverY() {
    if (GENRE !== 'liste') return;
    try { history.replaceState(Object.assign({}, history.state, { py: Math.round(window.pageYOffset) }), ''); } catch (e) {}
  }
  function restaurer() {
    var stop = false, h = root.style.scrollBehavior;
    function arret() { stop = true; }
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) { addEventListener(ev, arret, { passive: true, once: true }); });
    function aller() {
      if (stop) return;
      root.style.scrollBehavior = 'auto';
      window.scrollTo(0, py);
      root.style.scrollBehavior = h;
    }
    aller();
    document.addEventListener('DOMContentLoaded', aller);
    addEventListener('load', aller);
    [60, 250, 700, 1400].forEach(function (ms) { setTimeout(aller, ms); });
    return aller;
  }
  /* départ par un lien : la position de la liste est gardée pour le lien « Réalisations » du projet,
     qui ouvre la liste par son ancre (#project-xxx) : on la retrouve exactement, pas décalée par l'ancre */
  var KEY_LISTE = 'parcours.liste';
  function gardeListe(projet) {
    if (location.pathname !== '/' || !projet) return;   /* la page de prestation mène aussi à une présentation, mais n'a pas la liste */
    try { sessionStorage.setItem(KEY_LISTE, JSON.stringify({ y: Math.round(window.pageYOffset), projet: projet, t: Date.now() })); } catch (e) {}
  }
  function repriseListe() {
    try {
      var o = JSON.parse(sessionStorage.getItem(KEY_LISTE));
      sessionStorage.removeItem(KEY_LISTE);
      if (o && typeof o.y === 'number' && o.y > 0 && Date.now() - o.t < 6 * 3600 * 1000 && location.hash === '#project-' + o.projet) return o.y;
    } catch (e) {}
    return 0;
  }
  var alignerListe = null, reprise = false;
  if (GENRE === 'liste') {
    if (typeNav === 'navigate' && document.referrer.indexOf('/projets/') > -1) {
      var y0 = repriseListe();
      if (y0 > 0) { py = y0; reprise = true; }
    }
    if (((typeNav === 'back_forward' || typeNav === 'reload') || reprise) && py > 0) {
      try { history.scrollRestoration = 'manual'; } catch (e) {}
      T.restaure = true;
      alignerListe = restaurer();
    }
    T.retour = (typeNav === 'back_forward' && py > 30) || document.referrer.indexOf('/projets/') > -1;
  }

  /* ---- liens à départ (les deux voies) ---- */
  function lienDe(e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
    var a = e.target && e.target.closest && e.target.closest('a[data-vers]');
    if (!a) return null;
    if ((a.target && a.target !== '_self') || a.hasAttribute('download') || a.origin !== location.origin) return null;
    var v = a.getAttribute('data-vers');
    return v === 'droite' || v === 'gauche' ? a : null;
  }
  var sortie = 0;
  document.addEventListener('click', function (e) {
    var a = lienDe(e);
    if (!a) return;
    var v = a.getAttribute('data-vers');
    ecrire({ vers: v, projet: a.getAttribute('data-projet') || null });
    sauverY();
    if (v === 'droite') gardeListe(a.getAttribute('data-projet'));
    if (VT || reduit.matches) return;            /* navigation native : le navigateur anime ou non */
    e.preventDefault();                           /* repli : rideau de sortie puis navigation */
    root.classList.add('tr-sortie', 'tr-sortie-' + v);
    clearTimeout(sortie);
    var href = a.href;
    sortie = setTimeout(function () { location.assign(href); }, 430);
    setTimeout(function () { root.classList.remove('tr-sortie', 'tr-sortie-droite', 'tr-sortie-gauche'); }, 3500);
  }, true);

  function nettoyer() {
    clearTimeout(sortie);
    root.classList.remove('tr-sortie', 'tr-sortie-droite', 'tr-sortie-gauche', 'tr-entre', 'tr-entre-droite', 'tr-entre-gauche');
    oterNoms();
  }

  /* ---- voie 1 : transitions de vue entre documents ---- */
  var revu = false;
  if (VT) {
    addEventListener('pageswap', function (e) {
      sauverY();
      var vt = sage(e.viewTransition);
      if (!vt) return;
      var act = e.activation, dest = destination(act);
      var s = dest ? sens({ from: act.from, entry: dest, navigationType: act.navigationType }) : null;
      if (!act || act.navigationType === 'reload' || reduit.matches || (!s && act.navigationType !== 'traverse')) { sauter(vt); return; }
      if (s && vt.types && vt.types.add) vt.types.add('vers-' + s);
      var el = dest && s ? ecranDepart({ entry: dest }, s) : null;
      if (nommer(el)) ecrire({ ecran: 1 }, KEY_ECRAN); else effacer(KEY_ECRAN);
      var fin = function () { oterNoms(); };
      vt.finished.then(fin, fin);
    });
    addEventListener('pagereveal', function (e) {
      revu = true;
      var vt = sage(e.viewTransition);
      var act = window.navigation && window.navigation.activation;
      if (alignerListe) alignerListe();
      if (!vt) { effacer(); effacer(KEY_ECRAN); pret(); return; }
      var s = sens(act);
      if (!s || reduit.matches) { sauter(vt); effacer(); effacer(KEY_ECRAN); pret(); return; }
      if (vt.types && vt.types.add) vt.types.add('vers-' + s);
      var parti = lire(KEY_ECRAN);
      var el = parti && parti.ecran ? ecranArrivee(act, s) : null;
      nommer(el);
      effacer(); effacer(KEY_ECRAN);
      var fin = function () { oterNoms(); pret(); };
      vt.finished.then(fin, fin);
      setTimeout(fin, 4500);
    });
  } else if (!reduit.matches) {
    /* ---- voie 2 : repli (rideau) ---- */
    var f = lire(), vers = null;
    if (f && typeNav === 'navigate' && !f.auto && (f.vers === 'droite' || f.vers === 'gauche')) vers = f.vers;
    else if (f && f.auto && typeNav === 'back_forward' && f.from !== GENRE) vers = f.from === 'projet' ? 'gauche' : 'droite';
    else if (f && f.auto && typeNav === 'back_forward' && GENRE === 'projet') vers = 'gauche';
    effacer();
    if (vers) {
      root.classList.add('tr-entre', 'tr-entre-' + vers);
      setTimeout(function () { root.classList.remove('tr-entre', 'tr-entre-droite', 'tr-entre-gauche'); pret(); }, 1000);
    }
    addEventListener('pagehide', function () { if (!lire()) ecrire({ auto: true, from: GENRE }); });
  }

  /* ---- retour par le cache avant/arrière : tout est remis à neuf ---- */
  addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    nettoyer();
    effacer(); effacer(KEY_ECRAN);
    pret();
  });
  addEventListener('pagehide', function () { sauverY(); oterNoms(); clearTimeout(sortie); });

  if (!VT) document.addEventListener('DOMContentLoaded', function () { if (!root.classList.contains('tr-entre')) pret(); });
  else document.addEventListener('DOMContentLoaded', function () {
    if (revu) return;                             /* pagereveal manqué (script chargé après le premier affichage) */
    var av = sage(document.activeViewTransition);
    if (av && av.finished) { var fin = function () { oterNoms(); pret(); }; av.finished.then(fin, fin); } else pret();
  });
})();
