// @ts-nocheck -- near-verbatim port of refonte/parcours/projets/attio/attio.js (imperative DOM code, kept as is)
/* ATTIO BRIDGE : le banc, la scène centrale, les scènes 1 à 5
   --------------------------------------------------------------------------
   Dépend de ../../socle.js (window.PARCOURS), ../transition.js (window.TRANSITION.prete, facultatif)
   et ../projet.js (window.PROJET). Aucun canevas, aucune boucle : tout dépend du défilement,
   sauf l'arrivée (un reflet de 1,3 s, une seule fois).
   SCÈNE 1  Les voyants s'allument à l'arrivée (classe html.ab-attente retirée) ; trois câbles cuivre
            relient la plaque (schéma) à trois prises du rack, mesurés à chaque redimensionnement.
   SCÈNE 2  Quatre entreprises sont recopiées une à une d'un écran à l'autre ; la dernière est la même
            que la deuxième : le doublon apparaît.
   SCÈNE 3  Temps T de 0 à 6 (une étape par unité) lu sur la progression de la piste :
            0 page consultée ; 1 clic et lecture ; 2 traversée du pont (contrôles 1 et 2) ;
            3 le doublon tombe dans le bac ; 4 le jeton atteint la fiche CRM ; 5 la fiche s'ouvre.
            La scène est dessinée en 1100 x 390 (large) ou 360 x 664 (étroit) puis mise à l'échelle :
            ports, câbles, portes du châssis et bac sont mesurés dans ces coordonnées (offsetLeft/Top,
            insensibles à l'échelle). À plat (mouvement réduit, ?flat) : état final, une seule fois.
   Debug   window.__ab = { T, k, mode, pinned } */
export function demarrer(P) {
  var PJ = window.PROJET, doc = document, root = doc.documentElement;
  if (!P || !PJ || !doc.getElementById('ab-monde')) return undefined;
  var dead = false, offFrame = null, rafId = 0, timers = [], onLoad = null;
  var pinned = PJ.pinned, clamp = P.clamp, lerp = P.lerp, sm = PJ.sm, seg = PJ.seg, put = PJ.put;
  var api = window.__ab = { T: 0, k: 1, mode: 'h', pinned: pinned };
  var $ = function (id) { return doc.getElementById(id); };
  var s1 = $('ouverture'), s2 = $('besoin'), s3 = $('outil'), s4 = $('livre');
  var rack = $('ab-rack'), cord = $('ab-cord'), plaque = $('ab-plaque');
  var stage = $('ab-stage'), wrap = $('ab-stage-w');
  var NS = 'http://www.w3.org/2000/svg';
  var mqV = matchMedia('(max-width:899px)');

  /* ======================================================================= câbles de l'ouverture */
  /* les mentions du schéma de la plaque (viewBox de 150 de large) : 11 px affichés au minimum, quelle que soit la largeur de la plaque */
  function plaquePx() {
    var sv = plaque && plaque.querySelector('svg'), w = sv ? sv.getBoundingClientRect().width : 0;
    if (w > 20) plaque.style.setProperty('--u', Math.max(3.5, 11 / (w / 150)).toFixed(2) + 'px');
  }
  function cordes() {
    plaquePx();
    if (!pinned || !cord || !plaque) return;
    var base = cord.getBoundingClientRect(), pr = plaque.getBoundingClientRect();
    var prises = rack.querySelectorAll('.ab-pt');
    var idx = [1, 3, 5], gs = cord.querySelectorAll('.ab-cable');
    cord.setAttribute('viewBox', '0 0 ' + base.width.toFixed(0) + ' ' + base.height.toFixed(0));
    for (var i = 0; i < gs.length; i++) {
      var q = prises[idx[i]].getBoundingClientRect();
      var sx = pr.left + pr.width * (0.2 + 0.3 * i) - base.left, sy = pr.bottom - base.top - 4;
      var qx = q.left + q.width / 2 - base.left, qy = q.top + q.height / 2 - base.top;
      var d = Math.max(36, (qy - sy) * 0.7);
      var path = 'M' + sx.toFixed(1) + ' ' + sy.toFixed(1) + 'C' + sx.toFixed(1) + ' ' + (sy + d).toFixed(1) + ' ' + qx.toFixed(1) + ' ' + (qy - d).toFixed(1) + ' ' + qx.toFixed(1) + ' ' + qy.toFixed(1);
      [].forEach.call(gs[i].querySelectorAll('path'), function (el) { el.setAttribute('d', path); });
    }
  }

  /* ======================================================================= scène 2 : recopier à la main */
  var dbl = $('ab-dbl'), jeton = $('ab-jeton');
  var rowsA = [].slice.call(s2.querySelectorAll('.ab-mon-a .ab-r')), rowsB = [].slice.call(s2.querySelectorAll('.ab-mon-b .ab-r'));
  var vols = [], noms = rowsA.map(function (a) { return a.querySelector('.ab-rn').textContent; });
  function mesurerS2() {
    if (!pinned || !dbl) return;
    var base = dbl.getBoundingClientRect();
    vols = rowsA.map(function (a, k) {
      var ra = a.getBoundingClientRect(), rb = rowsB[k].getBoundingClientRect();
      return { x0: ra.left - base.left + 54, y0: ra.top - base.top + ra.height / 2, x1: rb.left - base.left + 16, y1: rb.top - base.top + rb.height / 2 };
    });
  }
  function scene2() {
    if (!pinned || !vols.length) return;
    var p = P.prog(s2), jo = 0, jx = 0, jy = 0, kk = -1;
    rowsA.forEach(function (a, k) {
      var f = seg(0.07 + 0.205 * k, 0.07 + 0.205 * k + 0.17, p), v = vols[k], B = rowsB[k];
      put(a, '--ha', (sm(0, 0.2, f) * (1 - sm(0.7, 1, f))).toFixed(3));
      put(B, '--in', sm(0.78, 1, f).toFixed(3));
      if (f > 0.01 && f < 0.99) {
        var e = f * f * (3 - 2 * f);
        jo = sm(0, 0.12, f) * (1 - sm(0.9, 1, f)); kk = k;
        jx = lerp(v.x0, v.x1, e); jy = lerp(v.y0, v.y1, e) - Math.sin(Math.PI * f) * 34;
      }
    });
    put($('ab-num2'), '--fill', sm(0.05, 0.95, p).toFixed(3));
    put(rowsB[3], '--dup', sm(0.8, 1, seg(0.07 + 0.205 * 3, 0.07 + 0.205 * 3 + 0.17, p)).toFixed(3));
    if (kk >= 0 && jeton.textContent !== noms[kk]) jeton.textContent = noms[kk];
    put(jeton, 'opacity', jo.toFixed(3));
    put(jeton, 'transform', 'translate(' + jx.toFixed(1) + 'px,' + (jy - 14).toFixed(1) + 'px)');
  }

  /* ======================================================================= scène 3 : la scène centrale */
  var W = 1100, H = 350;
  var fils = { a: $('ab-ca'), b: $('ab-cb') }, pk = $('ab-pkts');
  var p1 = $('ab-p1'), p2 = $('ab-p2');
  var legs = [].slice.call(s3.querySelectorAll('.ab-leg')), regle = $('ab-regle');
  var G = null;   /* géométrie : chemins A, fente S, B ; portes ; bac */
  function pos(el) {
    var x = 0, y = 0, e = el;
    while (e && e !== stage) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
    return { x: x + el.offsetWidth / 2, y: y + el.offsetHeight / 2 };
  }
  function mk(d) { var p = doc.createElementNS(NS, 'path'); p.setAttribute('d', d); p.style.visibility = 'hidden'; p.style.fill = 'none'; pk.appendChild(p); return p; }
  function f1(n) { return n.toFixed(1); }
  function geometrie() {
    var v = mqV.matches, nav = pos(stage.querySelector('[data-a="nav-out"]')), bi = pos(stage.querySelector('[data-a="br-in"]')),
        bo = pos(stage.querySelector('[data-a="br-out"]')), ci = pos(stage.querySelector('[data-a="crm-in"]')),
        g = [1, 2, 3].map(function (n) { return pos(stage.querySelector('[data-a="g' + n + '"]')); }), bac = pos(stage.querySelector('[data-a="bac"]'));
    var dA, dB, r = 14;
    if (v) {
      dA = 'M' + f1(nav.x) + ' ' + f1(nav.y) + 'V' + f1(bi.y - r) + 'Q' + f1(nav.x) + ' ' + f1(bi.y) + ' ' + f1(nav.x + r) + ' ' + f1(bi.y) + 'H' + f1(bi.x);
      dB = 'M' + f1(bo.x) + ' ' + f1(bo.y) + 'H' + f1(ci.x - r) + 'Q' + f1(ci.x) + ' ' + f1(bo.y) + ' ' + f1(ci.x) + ' ' + f1(bo.y + r) + 'V' + f1(ci.y);
    } else {
      dA = 'M' + f1(nav.x) + ' ' + f1(nav.y) + 'C' + f1(nav.x + 70) + ' ' + f1(nav.y) + ' ' + f1(bi.x - 70) + ' ' + f1(bi.y) + ' ' + f1(bi.x) + ' ' + f1(bi.y);
      dB = 'M' + f1(bo.x) + ' ' + f1(bo.y) + 'C' + f1(bo.x + 70) + ' ' + f1(bo.y) + ' ' + f1(ci.x - 70) + ' ' + f1(ci.y) + ' ' + f1(ci.x) + ' ' + f1(ci.y);
    }
    var dS = 'M' + f1(bi.x) + ' ' + f1(bi.y) + 'H' + f1(bo.x);
    [].forEach.call(fils.a.querySelectorAll('path'), function (e) { e.setAttribute('d', dA); });
    [].forEach.call(fils.b.querySelectorAll('path'), function (e) { e.setAttribute('d', dB); });
    if (G) G.els.forEach(function (e) { e.remove(); });
    var A = mk(dA), S = mk(dS), B = mk(dB);
    var la = A.getTotalLength(), ls = S.getTotalLength(), lb = B.getTotalLength();
    G = { A: A, S: S, B: B, la: la, ls: ls, lb: lb, tot: la + ls + lb, els: [A, S, B], g: g.map(function (q) { return la + (q.x - bi.x); }), gy: g[1].y, gx: g[1].x, bac: bac, ci: ci };
  }
  function at(L) {
    var s = G, p;
    if (L <= s.la) p = s.A.getPointAtLength(clamp(L, 0, s.la));
    else if (L <= s.la + s.ls) p = s.S.getPointAtLength(L - s.la);
    else p = s.B.getPointAtLength(clamp(L - s.la - s.ls, 0, s.lb));
    return p;
  }
  function ease(t) { return t * t * (3 - 2 * t); }
  /* images clés (T, longueur parcourue) : le jeton s'arrête devant chaque porte */
  function longueur(T) {
    var s = G, K = [[1.5, 0], [1.8, 0], [2.75, s.la - 6], [3.0, s.g[0]], [3.3, s.g[1]], [3.9, s.g[2]], [4.1, s.la + s.ls + 4], [5.0, s.tot]];
    if (T <= K[0][0]) return 0;
    for (var i = 1; i < K.length; i++) if (T <= K[i][0]) { var a = K[i - 1], b = K[i]; return lerp(a[1], b[1], ease(seg(a[0], b[0], T))); }
    return s.tot;
  }
  /* étroit : le jeton (190 de large) reste dans la scène, il ne sort ni à gauche ni à droite de l'écran */
  var DEMI = 95;
  /* la largeur des jetons suit la longueur du texte à 11 px affichés (le texte grossit quand la scène est réduite) */
  function jetons() {
    var gs = [p1, p2], w = 190;
    gs.forEach(function (g) { var t = g.querySelector('.t2'); w = Math.max(w, Math.ceil(t.getComputedTextLength() + 36)); });
    DEMI = w / 2;
    gs.forEach(function (g) {
      [].forEach.call(g.querySelectorAll('rect'), function (r, i) { r.setAttribute('x', (-w / 2).toFixed(1)); if (i === 0) r.setAttribute('width', w); });
      [].forEach.call(g.querySelectorAll('text'), function (t) { t.setAttribute('x', (-w / 2 + 16).toFixed(1)); });
    });
  }
  function rentre(x, sc) {
    if (!mqV.matches) return x;
    var m = DEMI * sc + 4;
    return clamp(x, m, W - m);
  }
  function etat(T) {
    if (!G) return;
    api.T = T;
    var pr = sm(1.0, 1.15, T) * (1 - sm(1.2, 1.4, T));
    put(stage, '--pr', pr.toFixed(3));
    put(stage, '--sg', (sm(1.2, 1.4, T) * (1 - sm(4.95, 5.05, T))).toFixed(3));
    put(stage, '--sy', sm(4.95, 5.15, T).toFixed(3));
    put(stage, '--rd', (sm(0.75, 1.0, T) * (1 - sm(1.55, 1.75, T))).toFixed(3));
    put(stage, '--k1', sm(2.95, 3.1, T).toFixed(3));
    put(stage, '--k2', sm(3.25, 3.4, T).toFixed(3));
    put(stage, '--k3', sm(3.9, 4.05, T).toFixed(3));
    put(stage, '--bo', sm(3.95, 4.1, T).toFixed(3));
    put(stage, '--up', sm(5.0, 5.15, T).toFixed(3));
    put(stage, '--fi', sm(5.35, 5.8, T).toFixed(3));
    /* jeton principal */
    var L = longueur(T), q = at(L), po = sm(1.45, 1.65, T) * (1 - sm(5.0, 5.15, T)), sc = lerp(0.9, 1, sm(1.45, 1.7, T)) * lerp(1, 0.9, sm(5.0, 5.15, T));
    put(p1, '--po', po.toFixed(3));
    p1.setAttribute('transform', 'translate(' + f1(rentre(q.x, sc)) + ' ' + f1(q.y) + ') scale(' + sc.toFixed(3) + ')');
    /* jumeau : il quitte le jeton à la porte 2 et tombe dans le bac */
    var d = ease(seg(3.4, 4.0, T)), po2 = sm(3.3, 3.45, T);
    var bx = G.bac.x, by = G.bac.y, tx = lerp(G.gx, bx, d), ty = lerp(G.gy, by, d);
    put(p2, '--po', po2.toFixed(3));
    p2.setAttribute('transform', 'translate(' + f1(tx) + ' ' + f1(ty) + ') scale(' + lerp(1, 0.92, d).toFixed(3) + ') rotate(' + lerp(0, -4, d).toFixed(2) + ')');
    /* légendes */
    legs.forEach(function (el, i) {
      /* la sortie (i + 0,76 à i + 0,88) finit avant l'entrée de la suivante (i + 0,94 à i + 1,08) */
      var inn = i === 0 ? 1 : sm(i - 0.06, i + 0.08, T), out = i === 5 ? 1 : 1 - sm(i + 0.76, i + 0.88, T);
      put(el, '--lo', (inn * out).toFixed(3));
      put(el, '--ly', ((1 - inn) * 14 - (1 - out) * 10).toFixed(1) + 'px');
    });
    put(regle, '--p', clamp(T / 6).toFixed(3));
  }
  function echelle() {
    var v = mqV.matches;
    W = v ? 360 : 1100; H = v ? 592 : 350;
    api.mode = v ? 'v' : 'h';
    stage.style.setProperty('--sw', W + 'px'); stage.style.setProperty('--sh', H + 'px');
    var cs = getComputedStyle(wrap), pw = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight), ph = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    var cw = wrap.clientWidth - pw, k = cw / W;
    if (pinned) k = Math.min(k, (wrap.clientHeight - ph) / H);
    k = clamp(k, 0.3, 1.45);
    api.k = k;
    stage.style.setProperty('--k', k.toFixed(4));
    wrap.style.height = pinned ? '' : Math.round(H * k + ph) + 'px';
  }

  /* ======================================================================= scène 4 : nomenclature */
  var coupe = $('ab-coupe'), liste = $('ab-liste'), brs = $('ab-brs-l');
  function scene4(s) {
    if (!pinned) return;
    var r4 = s4.getBoundingClientRect(), H0 = s.vh;
    if (r4.bottom < -40 || r4.top > H0 + 40) return;
    var ent = clamp((H0 - r4.top) / H0);
    put(coupe, '--cp', sm(0, 0.22, ent).toFixed(3)); put(coupe, '--cb', seg(0.05, 0.8, ent).toFixed(3));
    [].slice.call(liste.children).forEach(function (row, k) {
      put(row.querySelector('.ab-n'), '--fill', sm(0.3 + k * 0.09, 0.55 + k * 0.09, ent).toFixed(3));
      put(row, '--in', sm(0.16 + k * 0.08, 0.34 + k * 0.08, ent).toFixed(3));
    });
    var e2 = clamp((H0 - r4.top - H0 * 0.1) / (H0 * 0.9));
    [].slice.call(brs.children).forEach(function (row, k) { put(row, '--in', sm(0.1 + k * 0.12, 0.3 + k * 0.12, e2).toFixed(3)); });
    put(brs, '--ln', sm(0.1, 0.8, e2).toFixed(3));
  }

  /* ======================================================================= images */
  var intro = { t: 1, run: false }, last = '';
  function frame(s) {
    var key = s.vw + 'x' + s.vh + (mqV.matches ? 'v' : 'h');
    if (key !== last) { last = key; echelle(); jetons(); geometrie(); cordes(); mesurerS2(); }
    if (pinned) {
      var a = P.prog(s1);
      put(rack, '--sw', (intro.t < 1 ? intro.t : a).toFixed(3));
      put(s1.querySelector('.pj-calque'), '--s1p', a.toFixed(3));
      scene2();
      etat(clamp(P.prog(s3) / 0.94) * 6);
    } else etat(6);
    scene4(s);
  }

  /* ======================================================================= démarrage */
  function ouvrir() {
    root.classList.remove('ab-attente');
    if (intro.t >= 1) return;
    intro.run = true;
    var t0 = performance.now();
    (function tick(now) {
      var t = clamp((now - t0) / 1300);
      intro.t = t * t * (3 - 2 * t);
      if (dead) return;
      P.refresh();
      if (t < 1) rafId = requestAnimationFrame(tick); else { intro.run = false; intro.t = 1; P.refresh(); }
    })(performance.now());
  }
  function start() {
    if (pinned) { root.classList.add('ab-attente'); intro.t = 0; }
    offFrame = P.on(frame);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { if (dead) return; last = ''; P.refresh(); });
    onLoad = function () { last = ''; P.refresh(); };
    addEventListener('load', onLoad);
    if (pinned) {
      var go = false;
      var once = function () { if (go || dead) return; go = true; ouvrir(); };
      var prete = window.TRANSITION && window.TRANSITION.prete;
      Promise.race([Promise.resolve(prete), new Promise(function (r) { timers.push(setTimeout(r, 420)); })]).then(once, once);
      timers.push(setTimeout(once, 3000));
    }
  }
  start();

  /* arrêt : appelé par le nettoyage de l'effet (StrictMode, navigation) */
  return function arreter() {
    dead = true;
    if (offFrame) offFrame();
    cancelAnimationFrame(rafId);
    timers.forEach(clearTimeout);
    if (onLoad) removeEventListener('load', onLoad);
    root.classList.remove('ab-attente');
    if (G) G.els.forEach(function (e) { e.remove(); });
    if (window.__ab === api) delete window.__ab;
  };
}
