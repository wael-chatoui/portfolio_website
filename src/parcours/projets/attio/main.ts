// @ts-nocheck -- imperative DOM code, first ported from refonte/parcours/projets/attio/attio.js
/* ATTIO BRIDGE : les scènes 2 à 4
   --------------------------------------------------------------------------
   Dépend de socle.ts (window.PARCOURS) et de projet.ts (window.PROJET). Aucun canevas, aucune boucle :
   tout dépend du défilement. La scène 1 est fixe : l'écran du besoin 04 de l'accueil, dans son état final.
   SCÈNE 2  Quatre entreprises sont recopiées une à une d'une fenêtre à l'autre ; la dernière est la même
            que la deuxième : le doublon apparaît.
   SCÈNE 3  Temps T de 0 à 6 (une étape par unité) lu sur la progression de la piste :
            0 page consultée ; 1 clic et lecture ; 2 traversée du pont (contrôles 1 et 2) ;
            3 le doublon tombe dans le bac ; 4 l'entreprise atteint sa ligne dans Attio ; 5 la fiche s'ouvre.
            La scène est dessinée en 1100 x 400 (large) ou 360 x 518 (étroit) puis mise à l'échelle :
            prises, câble et bac sont mesurés dans ces coordonnées (offsetLeft/Top, insensibles à l'échelle).
            À plat (mouvement réduit, ?flat) : état final, une seule fois.
   Debug   window.__ab = { T, k, mode, pinned } */
export function demarrer(P) {
  var PJ = window.PROJET, doc = document;
  if (!P || !PJ || !doc.getElementById('ab-monde')) return undefined;
  var dead = false, offFrame = null, onLoad = null;
  var pinned = PJ.pinned, clamp = P.clamp, lerp = P.lerp, sm = PJ.sm, seg = PJ.seg, put = PJ.put;
  var api = window.__ab = { T: 0, k: 1, mode: 'h', pinned: pinned };
  var $ = function (id) { return doc.getElementById(id); };
  var s2 = $('besoin'), s3 = $('outil'), s4 = $('livre');
  var stage = $('ab-stage'), wrap = $('ab-stage-w');
  var NS = 'http://www.w3.org/2000/svg';
  var mqV = matchMedia('(max-width:899px)');

  /* ======================================================================= scène 2 : recopier à la main */
  var dbl = $('ab-dbl'), jeton = $('ab-jeton');
  var rowsA = [].slice.call(s2.querySelectorAll('.ab-mon-a .ab-r')), rowsB = [].slice.call(s2.querySelectorAll('.ab-mon-b .ab-r'));
  var vols = [], noms = rowsA.map(function (a) { return a.querySelector('.ab-rn').textContent; });
  function mesurerS2() {
    if (!pinned) return;
    var base = dbl.getBoundingClientRect();
    /* le jeton se pose sur le nom : 13 px de marge intérieure à gauche du texte */
    function place(row) {
      var r = row.getBoundingClientRect(), n = row.querySelector('.ab-rn').getBoundingClientRect();
      return { x: n.left - base.left - 13, y: r.top - base.top + r.height / 2 };
    }
    rowsB.forEach(function (b) { b.style.transform = 'none'; });
    vols = rowsA.map(function (a, k) { return { a: place(a), b: place(rowsB[k]) }; });
    rowsB.forEach(function (b) { b.style.transform = ''; });
  }
  function scene2() {
    if (!vols.length) return;
    var p = P.prog(s2), jo = 0, jx = 0, jy = 0, kk = -1;
    rowsA.forEach(function (a, k) {
      var f = seg(0.07 + 0.205 * k, 0.07 + 0.205 * k + 0.17, p), v = vols[k], B = rowsB[k];
      put(a, '--ha', (sm(0, 0.2, f) * (1 - sm(0.7, 1, f))).toFixed(3));
      put(B, '--in', sm(0.78, 1, f).toFixed(3));
      if (f > 0.01 && f < 0.99) {
        var e = f * f * (3 - 2 * f);
        jo = sm(0, 0.12, f) * (1 - sm(0.9, 1, f)); kk = k;
        jx = lerp(v.a.x, v.b.x, e); jy = lerp(v.a.y, v.b.y, e) - Math.sin(Math.PI * f) * 34;
      }
      if (k === 3) put(B, '--dup', sm(0.8, 1, f).toFixed(3));
    });
    if (kk >= 0 && jeton.textContent !== noms[kk]) jeton.textContent = noms[kk];
    put(jeton, 'opacity', jo.toFixed(3));
    put(jeton, 'transform', 'translate(' + jx.toFixed(1) + 'px,' + (jy - 16).toFixed(1) + 'px)');
  }

  /* ======================================================================= scène 3 : la scène centrale */
  var W = 1100, H = 400;
  var fils = { a: $('ab-ca'), b: $('ab-cb') }, pk = $('ab-pkts');
  var p1 = $('ab-p1'), p2 = $('ab-p2');
  var legs = [].slice.call(s3.querySelectorAll('.ab-leg'));
  var G = null;   /* géométrie : câble avant le pont (A), dans le pont (S), après (B) ; où chaque réponse tombe ; bac */
  function pos(nom) {
    var el = stage.querySelector('[data-a="' + nom + '"]'), x = 0, y = 0, e = el;
    while (e && e !== stage) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
    return { x: x + el.offsetWidth / 2, y: y + el.offsetHeight / 2 };
  }
  function mk(d) { var p = doc.createElementNS(NS, 'path'); p.setAttribute('d', d); p.style.visibility = 'hidden'; p.style.fill = 'none'; pk.appendChild(p); return p; }
  function f1(n) { return n.toFixed(1); }
  function geometrie() {
    var nav = pos('nav-out'), bi = pos('br-in'), bo = pos('br-out'), ci = pos('crm-in'), bac = pos('bac');
    var dA, dB, r = 14;
    if (mqV.matches) {
      dA = 'M' + f1(nav.x) + ' ' + f1(nav.y) + 'V' + f1(bi.y - r) + 'Q' + f1(nav.x) + ' ' + f1(bi.y) + ' ' + f1(nav.x + r) + ' ' + f1(bi.y) + 'H' + f1(bi.x);
      dB = 'M' + f1(bo.x) + ' ' + f1(bo.y) + 'H' + f1(ci.x - r) + 'Q' + f1(ci.x) + ' ' + f1(bo.y) + ' ' + f1(ci.x) + ' ' + f1(bo.y + r) + 'V' + f1(ci.y);
    } else {
      dA = 'M' + f1(nav.x) + ' ' + f1(nav.y) + 'C' + f1(nav.x + 56) + ' ' + f1(nav.y) + ' ' + f1(bi.x - 56) + ' ' + f1(bi.y) + ' ' + f1(bi.x) + ' ' + f1(bi.y);
      dB = 'M' + f1(bo.x) + ' ' + f1(bo.y) + 'C' + f1(bo.x + 56) + ' ' + f1(bo.y) + ' ' + f1(ci.x - 56) + ' ' + f1(ci.y) + ' ' + f1(ci.x) + ' ' + f1(ci.y);
    }
    fils.a.setAttribute('d', dA);
    fils.b.setAttribute('d', dB);
    if (G) G.els.forEach(function (e) { e.remove(); });
    var A = mk(dA), S = mk('M' + f1(bi.x) + ' ' + f1(bi.y) + 'H' + f1(bo.x)), B = mk(dB);
    var la = A.getTotalLength(), ls = S.getTotalLength(), lb = B.getTotalLength();
    G = { A: A, S: S, B: B, la: la, ls: ls, lb: lb, tot: la + ls + lb, els: [A, S, B],
      g: [0.28, 0.5, 0.72].map(function (q) { return la + ls * q; }), gx: lerp(bi.x, bo.x, 0.5), gy: bi.y, bac: bac };
  }
  function at(L) {
    var s = G;
    if (L <= s.la) return s.A.getPointAtLength(clamp(L, 0, s.la));
    if (L <= s.la + s.ls) return s.S.getPointAtLength(L - s.la);
    return s.B.getPointAtLength(clamp(L - s.la - s.ls, 0, s.lb));
  }
  function ease(t) { return t * t * (3 - 2 * t); }
  /* images clés (T, longueur parcourue) : le jeton ralentit à chaque vérification du pont */
  function longueur(T) {
    var s = G, K = [[1.5, 0], [1.8, 0], [2.75, s.la - 6], [3.0, s.g[0]], [3.3, s.g[1]], [3.9, s.g[2]], [4.1, s.la + s.ls + 4], [5.0, s.tot]];
    if (T <= K[0][0]) return 0;
    for (var i = 1; i < K.length; i++) if (T <= K[i][0]) { var a = K[i - 1], b = K[i]; return lerp(a[1], b[1], ease(seg(a[0], b[0], T))); }
    return s.tot;
  }
  /* la taille des jetons suit celle du texte (qui grossit quand la scène est réduite) : largeur du plus long, deux lignes de haut */
  var DEMI = 95;
  function jetons() {
    var gs = [p1, p2], w = 190, li = parseFloat(getComputedStyle(p1.querySelector('text')).fontSize) * 4 / 3, h = 2 * li + 12;
    gs.forEach(function (g) { [].forEach.call(g.querySelectorAll('text'), function (t) { w = Math.max(w, Math.ceil(t.getComputedTextLength() + 32)); }); });
    DEMI = w / 2;
    gs.forEach(function (g) {
      var r = g.querySelector('rect');
      r.setAttribute('x', f1(-DEMI)); r.setAttribute('width', w); r.setAttribute('y', f1(-h / 2)); r.setAttribute('height', f1(h));
      [].forEach.call(g.querySelectorAll('text'), function (t, i) { t.setAttribute('x', f1(16 - DEMI)); t.setAttribute('y', f1((i - 0.25) * li)); });
    });
  }
  /* étroit : le jeton ne sort ni à gauche ni à droite de l'écran */
  function rentre(x, sc) {
    if (!mqV.matches) return x;
    var m = DEMI * sc + 4;
    return clamp(x, m, W - m);
  }
  function etat(T) {
    api.T = T;
    put(stage, '--pr', (sm(1.0, 1.15, T) * (1 - sm(1.2, 1.4, T))).toFixed(3));
    put(stage, '--sg', (sm(1.2, 1.4, T) * (1 - sm(4.95, 5.05, T))).toFixed(3));
    put(stage, '--sy', sm(4.95, 5.15, T).toFixed(3));
    put(stage, '--rd', (sm(0.75, 1.0, T) * (1 - sm(1.55, 1.75, T))).toFixed(3));
    put(stage, '--k1', sm(2.95, 3.1, T).toFixed(3));
    put(stage, '--k2', sm(3.25, 3.4, T).toFixed(3));
    put(stage, '--k3', sm(3.9, 4.05, T).toFixed(3));
    put(stage, '--bo', sm(3.95, 4.1, T).toFixed(3));
    put(stage, '--up', sm(5.0, 5.15, T).toFixed(3));
    put(stage, '--fi', sm(5.35, 5.8, T).toFixed(3));
    /* l'entreprise suit le câble */
    var q = at(longueur(T)), po = sm(1.45, 1.65, T) * (1 - sm(5.0, 5.15, T)), sc = lerp(0.9, 1, sm(1.45, 1.7, T)) * lerp(1, 0.9, sm(5.0, 5.15, T));
    put(p1, '--po', po.toFixed(3));
    p1.setAttribute('transform', 'translate(' + f1(rentre(q.x, sc)) + ' ' + f1(q.y) + ') scale(' + sc.toFixed(3) + ')');
    /* son doublon la quitte à la deuxième vérification et descend dans le bac */
    var d = ease(seg(3.4, 4.0, T));
    put(p2, '--po', sm(3.3, 3.45, T).toFixed(3));
    p2.setAttribute('transform', 'translate(' + f1(lerp(G.gx, G.bac.x, d)) + ' ' + f1(lerp(G.gy, G.bac.y, d)) + ') scale(' + lerp(1, 0.92, d).toFixed(3) + ')');
    /* légendes : la sortie (i + 0,76 à i + 0,88) finit avant l'entrée de la suivante (i + 0,94 à i + 1,08) */
    legs.forEach(function (el, i) {
      var inn = i === 0 ? 1 : sm(i - 0.06, i + 0.08, T), out = i === 5 ? 1 : 1 - sm(i + 0.76, i + 0.88, T);
      put(el, '--lo', (inn * out).toFixed(3));
      put(el, '--ly', ((1 - inn) * 14 - (1 - out) * 10).toFixed(1) + 'px');
    });
  }
  function echelle() {
    var v = mqV.matches;
    W = v ? 360 : 1100; H = v ? 518 : 400;
    api.mode = v ? 'v' : 'h';
    stage.style.setProperty('--sw', W + 'px'); stage.style.setProperty('--sh', H + 'px');
    var cs = getComputedStyle(wrap), pw = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight), ph = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    var k = (wrap.clientWidth - pw) / W;
    if (pinned) k = Math.min(k, (wrap.clientHeight - ph) / H);
    k = clamp(k, 0.3, 2.2);
    api.k = k;
    stage.style.setProperty('--k', k.toFixed(4));
    wrap.style.height = pinned ? '' : Math.round(H * k + ph) + 'px';
  }

  /* ======================================================================= scène 4 : ce qui a été livré */
  var liste = $('ab-liste'), brs = $('ab-brs-l');
  function scene4(s) {
    var r4 = s4.getBoundingClientRect(), H0 = s.vh;
    if (r4.bottom < -40 || r4.top > H0 + 40) return;
    var ent = clamp((H0 - r4.top) / H0), e2 = clamp((H0 - r4.top - H0 * 0.1) / (H0 * 0.9));
    [].forEach.call(liste.children, function (row, k) { put(row, '--in', sm(0.16 + k * 0.08, 0.34 + k * 0.08, ent).toFixed(3)); });
    [].forEach.call(brs.children, function (row, k) { put(row, '--in', sm(0.1 + k * 0.12, 0.3 + k * 0.12, e2).toFixed(3)); });
  }

  /* ======================================================================= images */
  var last = '';
  function frame(s) {
    var key = s.vw + 'x' + s.vh + (mqV.matches ? 'v' : 'h');
    if (key !== last) { last = key; echelle(); jetons(); geometrie(); mesurerS2(); }
    if (!pinned) { etat(6); return; }
    scene2();
    etat(clamp(P.prog(s3) / 0.94) * 6);
    scene4(s);
  }

  /* ======================================================================= démarrage */
  offFrame = P.on(frame);
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { if (dead) return; last = ''; P.refresh(); });
  onLoad = function () { last = ''; P.refresh(); };
  addEventListener('load', onLoad);

  /* arrêt : appelé par le nettoyage de l'effet (StrictMode, navigation) */
  return function arreter() {
    dead = true;
    offFrame();
    removeEventListener('load', onLoad);
    if (G) G.els.forEach(function (e) { e.remove(); });
    if (window.__ab === api) delete window.__ab;
  };
}
