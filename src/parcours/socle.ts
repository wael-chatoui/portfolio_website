// @ts-nocheck -- near-verbatim port of refonte/parcours/socle.js (imperative DOM code, kept as is)
/* SOCLE : window.PARCOURS
   --------------------------------------------------------------------------
   demarrerSocle(besoins) : démarre le socle une seule fois par page (idempotent, StrictMode sûr),
   après l'hydratation, et renvoie window.PARCOURS. Les écouteurs vivent autant que la page.

   PARCOURS.reduced            booléen, prefers-reduced-motion
   PARCOURS.clamp(v,a=0,b=1)   borne ; PARCOURS.lerp(a,b,t) ; PARCOURS.smooth(t) smoothstep 0-1
   PARCOURS.on(fn)             fn({y,vh,vw}) appelé une fois par image quand le défilement ou
                               la taille change (une seule boucle rAF, écouteurs passifs) ;
                               appelé aussi une fois au chargement. Renvoie une fonction de retrait.
   PARCOURS.refresh()          force une image (après un changement de DOM ou de data-theme)
   PARCOURS.prog(el)           progression 0-1 d'une section haute à contenu collant
                               (0 quand son haut touche le haut de l'écran, 1 quand son bas touche le bas)
   PARCOURS.besoins            [{n:'01',nom,rgb:'255,128,178'}, ...] (indice 0-3) ; les noms viennent des messages
   PARCOURS.barre              l'élément <header class="barre"> (data-theme posé par le socle)
   PARCOURS.repere             { liens:[<a>], set(index|-1, p) } : aria-current sur le lien d'index,
                               --p = p sur lui, 1 sur les précédents, 0 sur les suivants ; -1 = aucun.
                               Les liens restent de simples ancres tant que la scène ne les prend pas
                               en charge (un clic dont defaultPrevented est vrai n'est pas traité ici).
   PARCOURS.police(nom)        pile font-family réelle de --disp | --sans | --mono (pour ctx.font d'un canvas)
   PARCOURS.aller(cible, instant) défilement doux vers un élément ou un sélecteur
   Thème de la barre : à chaque image, data-theme de la section [data-theme] qui passe sous la
   barre (sombre | papier | orange | affiche), lu en direct (une section peut changer son propre data-theme).
   Variable CSS --barre-h mise à jour à la mesure réelle. */

import type { Parcours } from './types';

const RGB = ['255,128,178', '183,156,255', '255,194,26', '62,224,198'];

export function demarrerSocle(noms: string[]): Parcours {
  if (window.PARCOURS && window.PARCOURS.__socle) {
    /* déjà démarré (second passage de StrictMode, rechargement à chaud) : on met seulement les noms à jour */
    noms.forEach(function (nom, i) { if (window.PARCOURS.besoins[i]) window.PARCOURS.besoins[i].nom = nom; });
    return window.PARCOURS;
  }
  var doc = document, root = doc.documentElement;
  var mq = matchMedia('(prefers-reduced-motion: reduce)');
  var P = window.PARCOURS = { __socle: true };
  P.reduced = mq.matches;
  if (mq.addEventListener) mq.addEventListener('change', function(e){ P.reduced = e.matches; });
  P.clamp = function(v, a, b){ a = a == null ? 0 : a; b = b == null ? 1 : b; return v < a ? a : v > b ? b : v; };
  P.lerp = function(a, b, t){ return a + (b - a) * t; };
  P.smooth = function(t){ t = P.clamp(t); return t * t * (3 - 2 * t); };
  P.en = root.lang === 'en';
  P.besoins = RGB.map(function(rgb, i){ return { n: '0' + (i + 1), nom: noms[i] || '', rgb: rgb }; });
  P.police = function(nom){ return getComputedStyle(root).getPropertyValue('--' + nom).trim(); };

  /* ---- boucle unique ---- */
  var subs = [], dirty = true, queued = false;
  function frame(){
    queued = false;
    if (!dirty) return;
    dirty = false;
    var s = { y: window.pageYOffset, vh: window.innerHeight, vw: root.clientWidth || window.innerWidth };
    for (var i = 0; i < subs.length; i++) {
      try { subs[i](s); } catch (e) { setTimeout(function(){ throw e; }); }
    }
    theme(s);
  }
  function kick(){ dirty = true; if (!queued) { queued = true; requestAnimationFrame(frame); } }
  P.refresh = kick;
  P.on = function(fn){
    subs.push(fn); kick();
    return function(){ var i = subs.indexOf(fn); if (i > -1) subs.splice(i, 1); };
  };
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', function(){ measure(); kick(); requestAnimationFrame(function(){ measure(); kick(); }); }, { passive: true });
  addEventListener('orientationchange', kick, { passive: true });
  addEventListener('load', function(){ collect(); measure(); kick(); });
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(kick);

  P.prog = function(el){
    var r = el.getBoundingClientRect(), run = el.offsetHeight - window.innerHeight;
    return run > 0 ? P.clamp(-r.top / run) : 0;
  };

  /* ---- barre ---- */
  var barre = P.barre = doc.getElementById('barre');
  var themed = [];
  function collect(){
    themed = [].slice.call(doc.querySelectorAll('[data-theme]')).filter(function(e){ return e !== barre; });
  }
  function measure(){
    if (barre) { root.style.removeProperty('--barre-h'); var bh = barre.offsetHeight; root.style.setProperty('--barre-h', bh + 'px'); }
  }
  var OK = { sombre: 1, papier: 1, orange: 1, affiche: 1 };   /* affiche : l'arrivée de l'accueil, posée sur la pièce, passe avant elle */
  function theme(s){
    if (!barre) return;
    var line = Math.min(30, barre.offsetHeight / 2), found = 'sombre';
    for (var i = 0; i < themed.length; i++) {
      var r = themed[i].getBoundingClientRect();
      if (r.height > 0 && r.top <= line && r.bottom > line && OK[themed[i].getAttribute('data-theme')]) found = themed[i].getAttribute('data-theme');
      if (found === 'affiche') break;
    }
    /* tout en bas, la dernière section est seule à rester lisible : sa couleur prime sur le bord de la précédente */
    if (themed.length && (window.pageYOffset || 0) + window.innerHeight >= doc.documentElement.scrollHeight - 2) {
      var last = themed[themed.length - 1].getAttribute('data-theme');
      if (OK[last]) found = last;
    }
    if (barre.getAttribute('data-theme') !== found) {
      barre.setAttribute('data-theme', found);
      var m = doc.querySelector('meta[name="theme-color"]');
      if (m && found !== 'affiche') m.setAttribute('content', found === 'papier' ? '#e6eae5' : found === 'orange' ? '#ff5b1f' : '#07080a');
    }
  }
  collect();
  if (barre) { measure(); }

  /* ---- repère ---- */
  var liens = barre ? [].slice.call(barre.querySelectorAll('.repere a')) : [];
  P.repere = {
    liens: liens,
    set: function(index, p){
      p = P.clamp(p == null ? 0 : p);
      for (var i = 0; i < liens.length; i++) {
        var cur = i === index, v = i < index ? 1 : cur ? p : 0;
        if (cur) liens[i].setAttribute('aria-current', 'true'); else liens[i].removeAttribute('aria-current');
        liens[i].style.setProperty('--p', v.toFixed(3));
      }
    }
  };

  /* ---- ancres internes ---- */
  P.aller = function(cible, instant){
    var el = typeof cible === 'string' ? doc.querySelector(cible) : cible;
    var top = el ? el.getBoundingClientRect().top + window.pageYOffset : 0;
    window.scrollTo({ top: top, behavior: (P.reduced || instant) ? 'auto' : 'smooth' });
    return el;
  };
  doc.addEventListener('click', function(e){
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var h = a.getAttribute('href');
    var el = h.length > 1 ? doc.getElementById(decodeURIComponent(h.slice(1))) : null;
    if (!el && h !== '#' && h !== '#top') return;
    e.preventDefault();
    P.aller(el);
    if (el) {
      if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
      try { el.focus({ preventScroll: true }); } catch (x) {}
      try { history.pushState(null, '', h); } catch (x) {}
    } else { try { history.pushState(null, '', location.pathname + location.search); } catch (x) {} }
  });
  return P;
}
