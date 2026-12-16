// @ts-nocheck -- imperative DOM code in the style of the other effect modules of the home
/* ARRIVÉE : quatre affiches (portrait, temps, argent, IA), puis la dernière devient l'écran de la pièce sombre.
   Épinglée (html.sc-pin) : une seule affiche, dessinée depuis la position de défilement dans #ouverture, avec un léger lissage.
   Sinon (mouvement réduit, ?flat, fenêtre basse) : les quatre affiches l'une sous l'autre, dessinées une fois.
   La pièce (effets/ouverture.ts) commence DUREE écrans plus bas. Les deux modules se parlent par l'objet relais :
     relais.couvre     l'affiche cache toute la pièce : la pièce ne dessine pas
     relais.ecran      { x, y, w, h } de l'écran de la pièce, écrit par elle
     relais.mesure()   appelé par la pièce quand elle a été mesurée ; relais.decouvre() appelé ici quand elle apparaît
   demarrerArrivee(P, relais) renvoie stop(). window.__arrivee : réglages (va(p), etat()). */

import { affiche, bandes, cadre, clamp, horloge, mix, part, peint, POSES, secteur, sm, trou, ORANGE, JAUNE, VERT, VIOLET } from './lignes';

/** Longueur de l'arrivée, en hauteurs d'écran défilées avant que la pièce ne prenne la suite. */
export const DUREE = 3.1;
/* là où chaque phrase est entière : Page suivante et Espace vont de l'une à l'autre */
var ARRETS = [0, .72, 1.48, 2.3, DUREE];
/* décalage des étapes 4 et 5 (elles sont écrites comme si l'IA commençait à 1 écran) */
var D4 = .58, D5 = .52;

function arrive(a, b, x) { x = 1 - part(a, b, x); return 1 - x * x * x; }
function quitte(a, b, x) { x = part(a, b, x); return x * x; }
function elan(x, pente) { return (x * x * x - 2 * x * x + x) * pente + x * x * (3 - 2 * x); }   /* part lancé, finit en douceur */

export function demarrerArrivee(P: any, relais: any): () => void {
  var doc = document, root = doc.documentElement;
  var sec = doc.getElementById('ouverture'), arr = doc.getElementById('arrivee'), A0 = doc.getElementById('arr-a'), pin = doc.getElementById('sc-pin');
  if (!P || !sec || !arr || !A0 || !pin) return function () {};
  var vivant = true, stops = [];
  function on(cible, ev, fn, opts) { cible.addEventListener(ev, fn, opts); stops.push(function () { cible.removeEventListener(ev, fn, opts); }); }
  function stop() {
    if (!vivant) return;
    vivant = false; stops.forEach(function (f) { f(); }); stops = [];
    cancelAnimationFrame(raf); raf = 0; clearTimeout(entree); relais.couvre = false; relais.mesure = null;
    if (window.__arrivee === api) delete window.__arrivee;
  }
  function un(s) { return arr.querySelector(s); }
  function put(e, k, v) { var c = e.__c || (e.__c = {}); if (c[k] !== v) { c[k] = v; e.style[k] = v; } }
  var raf = 0, entree = 0, api = window.__arrivee = {};

  if (!root.classList.contains('sc-pin')) { aPlat(); return stop; }

  var fixe = un('.arr-fixe'), barre = P.barre, meta = doc.querySelector('meta[name="theme-color"]');
  var n1 = un('.n1'), n2 = un('.n2'), metier = un('.arr-metier'), moi = un('.arr-img'), cue = un('.arr-cue');
  var pMoi = un('.arr-moi'), pTemps = un('.arr-temps'), pArgent = un('.arr-argent'), pIa = un('.arr-ia');
  var gTemps = un('.arr-temps .arr-gros'), lTemps = [].slice.call(gTemps.children);
  var g2 = un('.arr-argent .g'), c2 = un('.arr-argent .c').firstElementChild, d2 = un('.arr-argent .d'), g3 = un('.arr-ia .g'), d3 = [].slice.call(un('.arr-ia .d').children);
  var titres = [].slice.call(doc.querySelectorAll('#sc-h1 > span')), lede = doc.querySelector('#sc-lede > span');
  var V = affiche(A0, un('.arr-c')), W = 1, H = 1, Hp = 1, G = {}, cle = '';

  /* ---------------------------------------------------------------- mesures, l'affiche au repos */
  function mesure(force) {
    var E = relais.ecran || { x: 0, y: 0, w: 1, h: 1 }, w = fixe.clientWidth, h = fixe.clientHeight, hp = pin.clientHeight;
    var k = [w, h, hp, E.x, E.y, E.w, E.h].join();
    if (!force && k === cle) return;   /* la barre d'adresse du téléphone qui bouge ne change rien */
    cle = k; W = w; H = h; Hp = hp; G.e = E;
    arr.style.height = Math.round(DUREE * Hp + H) + 'px';
    A0.classList.remove('arr-reduit');
    [A0, n1, n2, g2, d2, g3].concat(lTemps, d3).forEach(function (e) { e.removeAttribute('style'); e.__c = {}; });
    V.tel = W <= H; V.bas = V.tel ? Math.max(0, H - Hp) : 0; cadre(V);
    /* le nom rejoint la barre : même mot, même taille, même place */
    var F = A0.getBoundingClientRect(), f0 = parseFloat(getComputedStyle(n1).fontSize), m = marque();
    G.nom = [n1, n2].map(function (e, i) { var r = e.getBoundingClientRect(), c = m.mots[i]; return { x: r.left - F.left, dx: c.left - (r.left - F.left), dy: c.top - m.haut + c.height / 2 - (r.top - F.top + r.height / 2), k: m.taille / f0 }; });
    if (!V.tel) { n1.style.right = 'auto'; n1.style.left = G.nom[0].x + 'px'; }
    function bords(e) { var l = e.offsetLeft, r = l + e.offsetWidth; return [r + 24, W - l + 24]; }
    G.g2 = bords(g2)[0]; G.d2 = bords(d2)[1]; G.g3 = bords(g3)[0]; G.d3 = bords(un('.arr-ia .d'))[1];
    G.sort = H - moi.offsetTop + 8;
    /* chaque ligne de la phrase attend que ses cheveux soient passés dessous */
    var cheveux = moi.offsetTop + moi.offsetHeight * .085, haut = gTemps.offsetTop - (V.tel ? 0 : gTemps.offsetHeight / 2);
    G.lignes = lTemps.map(function (e, i) { var d = haut + e.offsetTop + e.offsetHeight - cheveux; return Math.max(.22 + .08 * i, .02 + .54 * Math.pow(clamp(d / G.sort), 1 / 1.3) - .05); });
  }
  /* « Wael » et « Chatoui » dans la barre ; sur téléphone elle n'écrit que le nom court, dans un ::after */
  function marque() {
    var a = barre.querySelector('.marque'), t = barre.querySelector('.marque-nom').firstChild, haut = barre.getBoundingClientRect().top, apres = getComputedStyle(a, '::after'), b = a.getBoundingClientRect();
    if (parseFloat(getComputedStyle(a).fontSize) < 1) return { haut: haut, taille: parseFloat(apres.fontSize), mots: [b, { left: b.right + 5, top: b.top, height: b.height }] };
    var i = t.data.indexOf(' '), r = doc.createRange(), mots = [[0, i], [i + 1, t.data.length]].map(function (z) { r.setStart(t, z[0]); r.setEnd(t, z[1]); return r.getBoundingClientRect(); });
    return { haut: haut, taille: parseFloat(getComputedStyle(a).fontSize), mots: mots };
  }

  /* ---------------------------------------------------------------- l'image à la position p ; t0 : millisecondes depuis l'ouverture */
  function dessine(p, t0) {
    var u = V.u, tel = V.tel, t, o, r, S, w, h, E = G.e, p4 = p - D4, p5 = p - D5;

    /* 1. il accueille ; 2. il sort par le bas, les lignes autour de lui deviennent une horloge */
    var bas = Math.pow(part(.02, .56, p), 1.3) * G.sort, la = p < .57;
    put(moi, 'transform', 'translate3d(0,' + bas.toFixed(1) + 'px,0)'); put(pMoi, 'visibility', la ? 'visible' : 'hidden');
    t = sm(.03, .34, p);
    [n1, n2].forEach(function (e, i) {
      var c = G.nom[i];
      put(e, 'transform', t ? 'translate3d(' + (c.dx * t).toFixed(2) + 'px,' + (c.dy * t).toFixed(2) + 'px,0) scale(' + mix(1, c.k, t).toFixed(4) + ')' : 'none');
      put(e, 'letterSpacing', mix(-.004, .05, t).toFixed(4) + 'em'); put(e, 'fontWeight', Math.round(mix(900, 800, t)));
      put(e, 'opacity', (t >= 1 ? 0 : tel && i ? 1 - sm(.5, .95, t) : 1).toFixed(3));
    });
    if (t >= 1) barre.setAttribute('data-nom', ''); else barre.removeAttribute('data-nom');
    put(metier, 'opacity', (1 - sm(.02, .12, p)).toFixed(3)); put(cue, 'opacity', (1 - sm(.01, .08, p)).toFixed(3));

    /* la phrase était derrière lui : elle se découvre ligne par ligne, puis l'aiguille l'efface en remontant le temps */
    lTemps.forEach(function (e, i) {
      var c = 1 - arrive(G.lignes[i], G.lignes[i] + (tel ? .14 : .2), p), d = (c * 108).toFixed(1);
      put(e, 'transform', c ? 'translate3d(0,' + d + '%,0)' : 'none'); put(e, 'clipPath', c ? 'inset(-8% -4% ' + d + '% -4%)' : 'none');
    });
    o = {
      e: arrive(0, 1300, t0), a1: part(.04, .56, p), g: part(.36, .6, p), z: arrive(.4, .56, p) * (1 - sm(1.15, 1.25, p)),
      b: p < .86 ? .2 * part(.6, .86, p) : .2 + .8 * elan(part(.86, 1.25, p), .37), ex: part(.87, 1, p), m: sm(.9, 1.25, p)
    };
    put(pTemps, 'visibility', p > .2 && p < 1.25 ? 'visible' : 'hidden');
    put(pTemps, 'clipPath', o.ex > 0 && o.b < 1 ? trou(secteur(o, horloge(V, W, H, o.m)), W, H) : 'none');

    /* 3. l'argent : gauche, centre, droite ; puis les mots s'écartent pour laisser passer l'idée suivante */
    put(pArgent, 'visibility', p > (tel ? 1.14 : .99) && p4 < 1.18 ? 'visible' : 'hidden');
    glisse(g2, -G.g2 * (1 - arrive(tel ? 1.15 : 1, tel ? 1.31 : 1.18, p) + quitte(.98, 1.15, p4)));
    put(c2, 'transform', 'translate3d(0,' + (112 * (1 - arrive(1.24, 1.36, p)) - 112 * quitte(.97, 1.04, p4)).toFixed(1) + '%,0)');
    glisse(d2, G.d2 * (1 - arrive(1.22, 1.39, p) + quitte(1, 1.17, p4)));

    /* 4. l'IA : la rosace s'ouvre en lignes droites, la réponse arrive quand il n'en reste que trois */
    put(pIa, 'visibility', p4 > 1.16 ? 'visible' : 'hidden');
    glisse(g3, -G.g3 * (1 - arrive(1.17, 1.37, p4) + (tel ? quitte(1.88, 2.04, p5) : 0)));
    d3.forEach(function (e, i) { glisse(e, G.d3 * (1 - arrive(1.42 + .05 * i, 1.55 + .05 * i, p4) + (tel ? quitte(1.88 + .03 * i, 2.04 + .03 * i, p5) : 0))); });

    /* 5. l'affiche devient l'écran de la pièce, puis laisse la place au premier site */
    r = sm(1.92, 2.3, p5); S = part(2.35, 2.55, p5); w = mix(W, E.w, r); h = mix(H, E.h, r);
    A0.classList.toggle('arr-reduit', r > 0);
    put(A0, 'width', r ? w.toFixed(2) + 'px' : ''); put(A0, 'height', r ? h.toFixed(2) + 'px' : '');
    put(A0, 'transform', r ? 'translate3d(' + (E.x * r).toFixed(2) + 'px,' + (E.y * r).toFixed(2) + 'px,0)' : '');
    put(A0, 'boxShadow', r ? '0 0 0 ' + (10 * r).toFixed(1) + 'px #0a0b0e,0 0 0 ' + (11 * r).toFixed(1) + 'px #404851,0 0 0 ' + (12 * r).toFixed(1) + 'px #07080a' : '');
    put(A0, 'clipPath', S > 0 ? bandes(S, w, h) : ''); put(A0, 'display', S < 1 ? '' : 'none');
    titres.forEach(function (e, i) {
      var c = 1 - arrive(2.06 + .05 * i, 2.22 + .05 * i, p5), d = (c * 106).toFixed(1);
      put(e, 'transform', c ? 'translate3d(0,' + d + '%,0)' : 'none'); put(e, 'clipPath', c ? 'inset(-6% -4% ' + d + '% -4%)' : 'none');
    });
    if (lede) put(lede, 'opacity', sm(2.18, 2.32, p5).toFixed(3));
    var fin = sm(2.46, 2.56, p5).toFixed(3); if (G.fin !== fin) { G.fin = fin; pin.style.setProperty('--arr-fin', fin); }

    /* la pièce ne travaille que quand on la voit ; la barre change de thème quand l'affiche la libère */
    var couvre = r <= 0, sous = E.y * r < 30;
    if (couvre !== relais.couvre) { relais.couvre = couvre; if (!couvre && relais.decouvre) relais.decouvre(); }
    if (sous !== G.sous) { G.sous = sous; A0.setAttribute('data-theme', sous ? 'affiche' : ''); P.refresh(); }
    teinte(p4 > 1.2 ? VIOLET[0] : p > 1 ? VERT[0] : p > .3 ? JAUNE[0] : ORANGE[0]);

    if (S < 1) {
      o.a2 = part(1, 1.35, p4); o.F = part(1, 1.27, p4); o.P = sm(1.26, 1.4, p4); o.R = sm(1.33, 1.5, p4);
      o.w = w; o.h = h; o.r = r; o.t = (p - 1.48) * 2.4; o.haut = 60 * (1 - part(0, .2, r));
      peint(V, o);
    }
  }
  function glisse(e, v) { put(e, 'transform', v ? 'translate3d(' + v.toFixed(1) + 'px,0,0)' : 'none'); }
  /* couleur du navigateur : celle de l'affiche tant que la barre est posée dessus, ensuite le socle s'en charge */
  function teinte(c) { if (meta && barre.getAttribute('data-theme') === 'affiche' && meta.getAttribute('content') !== c) meta.setAttribute('content', c); }

  /* ---------------------------------------------------------------- boucle : s rattrape la position réelle */
  var cible = 0, s = -1, avant = 0, debut = 0, vu = true, lent = { som: 0, nb: 0, avant: 0, fini: false };
  function lire() { var b = sec.getBoundingClientRect(); cible = clamp(-b.top / Hp, 0, DUREE); vu = -b.top < (DUREE + 1) * Hp; }
  function relance() { if (!raf && vivant && !doc.hidden) raf = requestAnimationFrame(boucle); }
  function boucle(now) {
    raf = 0; if (!vivant) return;
    var brut = (now - avant) / 1000 || .016, ecart = cible - s; avant = now;
    if (Math.abs(ecart) > 1.3) { s = cible - (ecart > 0 ? .4 : -.4); ecart = cible - s; }   /* un lien ne rejoue pas tout */
    s += ecart * (1 - Math.exp(-Math.min(.05, brut) * (cible >= DUREE ? 20 : 10)));
    if (Math.abs(cible - s) < .0005) s = cible;
    if (brut < .1) allege(brut);
    dessine(s, now - debut);
    if (s !== cible || (debut < now + 100 && now - debut < 1400)) relance();   /* sous l'écran du téléphone, l'ouverture n'a pas commencé : rien à redessiner */
  }
  /* ordinateur lent : dessiner moins fin plutôt que saccader, sauf si cela ne change rien (batterie faible, écran à 30 images) */
  function allege(d) {
    if (lent.fini) return;
    lent.som += d; if (++lent.nb < 20) return;
    var m = lent.som / 20; lent.som = lent.nb = 0;
    if (m < .026) { if (lent.avant) lent.fini = true; return; }
    if (lent.avant && m > lent.avant * .9) { V.q = 1; lent.fini = true; }
    else if (V.q > .5) { lent.avant = m; V.q = V.q > .8 ? .7 : .5; }
    else { lent.fini = true; return; }
    mesure(true);
  }

  /* ---------------------------------------------------------------- clavier : une pression, une phrase */
  on(window, 'keydown', function (e) {
    var sens = e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey) ? 1 : e.key === 'PageUp' || (e.key === ' ' && e.shiftKey) ? -1 : 0;
    if (!sens || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || root.classList.contains('arr-porte')) return;
    if (e.key === ' ' && e.target.closest && e.target.closest('a,button,input,textarea,select')) return;
    var haut = sec.getBoundingClientRect().top + window.pageYOffset, y = (window.pageYOffset - haut) / Hp;
    if (y > DUREE + .04) return;
    var a = sens > 0 ? ARRETS.filter(function (v) { return v > y + .04; })[0] : ARRETS.filter(function (v) { return v < y - .04; }).pop();
    if (a === undefined) return;
    e.preventDefault(); window.scrollTo({ top: haut + a * Hp, behavior: 'smooth' });
  });

  /* ---------------------------------------------------------------- démarrage */
  function ouvre() { debut = performance.now() + 60; relance(); entree = setTimeout(function () { root.classList.remove('arr-ouvre'); }, 2000); }   /* l'entrée du nom ne se rejoue pas au retour en haut */
  mesure(true); lire(); s = cible;
  if (root.classList.contains('arr-porte')) debut = 1e12; else if (cible > .02) debut = -1e6; else ouvre();
  dessine(s, performance.now() - debut);
  root.classList.remove('arr-tard');
  relais.mesure = function () { mesure(false); lire(); dessine(s, performance.now() - debut); relance(); };
  on(doc, 'arr:entre', ouvre);
  on(doc, 'visibilitychange', relance);
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { if (vivant) { mesure(true); dessine(s, performance.now() - debut); } });
  stops.push(P.on(function () { lire(); if (vu || s !== cible) relance(); }));
  relance();
  api.va = function (p, ms) { window.scrollTo(0, sec.getBoundingClientRect().top + window.pageYOffset + p * Hp); lire(); s = cible; debut = -1e6; dessine(s, ms === undefined ? 1e6 : ms); P.refresh(); };
  api.etat = function () { return { s: s, cible: cible, q: V.q, tel: V.tel, ecran: G.e, couvre: relais.couvre }; };
  return stop;

  /* ---------------------------------------------------------------- à plat : chaque affiche a son canvas */
  function aPlat() {
    relais.couvre = false;
    var A = ['moi', 'temps', 'argent', 'ia'].map(function (n) {
      var el = un('.arr-' + n), cv = doc.createElement('canvas');
      cv.className = 'arr-f'; cv.setAttribute('aria-hidden', 'true'); el.insertBefore(cv, el.firstChild);
      stops.push(function () { cv.remove(); });
      var a = affiche(el, cv); a.pose = POSES[n]; return a;
    });
    function tout() { A.forEach(function (a) { a.tel = a.el.clientWidth <= a.el.clientHeight; cadre(a); if (a.W && a.H) peint(a, Object.assign({}, a.pose, { w: a.W, h: a.H })); }); }
    var l = 0;
    tout();
    on(window, 'resize', function () { if (window.innerWidth !== l) { l = window.innerWidth; tout(); } });
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { if (vivant) tout(); });
  }
}
