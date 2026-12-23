// @ts-nocheck -- near-verbatim port of refonte/parcours/projets/projet.js (imperative DOM code, kept as is)
/* PROJET : window.PROJET, ce qui sert à toutes les présentations
   --------------------------------------------------------------------------
   demarrerProjet() : à appeler après demarrerSocle() (idempotent). Renvoie window.PROJET.
   PROJET.pinned          vrai quand les scènes épinglent (html.pj-pin : pas de mouvement réduit, pas de ?flat)
   PROJET.seg(a,b,v)      progression 0-1 de v entre a et b      PROJET.sm(a,b,v) idem, adoucie (smoothstep)
   PROJET.put(el,k,v)     pose un style ou une variable CSS (« --x ») seulement si la valeur a changé
   PROJET.scenes          les éléments [data-scene], dans l'ordre : alimentent le repère de la barre
   Ce module branche seul : le repère de la barre (scène courante + progression dans la scène),
   l'anneau de texte de la fin ([data-anneau] ou #nf-anneau : tourne avec le défilement, aucune boucle),
   et une classe html.pj-bas quand le bas de page est atteint. Aucune animation tourne au repos. */

import type { Projet } from './types';

export function demarrerProjet(): Projet | null {
  var P = window.PARCOURS, doc = document, root = doc.documentElement;
  if (!P) return null;
  if (window.PROJET && window.PROJET.__demarre) return window.PROJET;
  var PJ = window.PROJET = { __demarre: true };
  PJ.pinned = root.classList.contains('pj-pin') && !P.reduced;
  var clamp = P.clamp;
  PJ.seg = function (a, b, v) { return clamp((v - a) / (b - a)); };
  PJ.sm = function (a, b, v) { var t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  PJ.put = function (el, k, v) {
    var c = el.__pj || (el.__pj = {});
    if (c[k] === v) return;
    c[k] = v;
    if (k.charAt(0) === '-') el.style.setProperty(k, v); else el.style[k] = v;
  };
  PJ.scenes = [].slice.call(doc.querySelectorAll('[data-scene]'));

  /* repère : la scène qui occupe le milieu de la fenêtre, et où l'on en est (0 au haut, 1 au bas de la scène) */
  var anneaux = [].slice.call(doc.querySelectorAll('[data-anneau], #nf-anneau'));
  var anneauVu = [];
  function frame(s) {
    var H = s.vh, mid = H * .5, idx = -1, p = 0, passee = -1, i, r;
    for (i = 0; i < PJ.scenes.length; i++) {
      r = PJ.scenes[i].getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) { idx = i; p = clamp((mid - r.top) / Math.max(1, r.height)); }
      else if (r.bottom <= mid) passee = i;
    }
    if (idx < 0 && PJ.scenes.length && PJ.scenes[0].getBoundingClientRect().top > mid) idx = 0;
    /* entre deux scènes (les résultats mesurés ne sont pas une scène) : la précédente reste allumée, complète */
    if (idx < 0 && passee >= 0) { idx = passee; p = 1; }
    /* en fin de page, la dernière scène est complète */
    if (s.y + H >= root.scrollHeight - 2 && PJ.scenes.length) { idx = PJ.scenes.length - 1; p = 1; }
    if (P.repere && P.repere.liens.length) P.repere.set(idx, idx === PJ.scenes.length - 1 ? 1 : p);
    /* anneau de texte : un tour par 1400 px défilés, seulement quand il est à l'écran */
    for (i = 0; i < anneaux.length; i++) {
      r = anneaux[i].getBoundingClientRect();
      var vu = r.bottom > 0 && r.top < H;
      if (vu || anneauVu[i]) { anneaux[i].style.setProperty('--rot', ((s.y % 1400) / 1400 * 360).toFixed(1) + 'deg'); }
      anneauVu[i] = vu;
    }
  }
  P.on(frame);
  return PJ;
}
