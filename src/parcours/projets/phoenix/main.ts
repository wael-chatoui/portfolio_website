// @ts-nocheck -- near-verbatim port of refonte/parcours/projets/phoenix/phoenix.js (imperative DOM code, kept as is)
/* PHOENIX OASIS : la vallée de Rivera, la hutte, la lumière qui monte, la fenêtre du site, le tableau de bord
   --------------------------------------------------------------------------
   Dépend de ../../socle.js (window.PARCOURS), ../transition.js (window.TRANSITION.prete, facultatif)
   et ../projet.js (window.PROJET).
   MONDE   Scènes 1 à 3 sur un seul paysage SVG (calques à parallaxe). Y = défilement du monde en hauteurs d'écran :
           scène 1 [0 ; 1,5] (épinglée jusqu'à 0,5)    scène 2 [1,5 ; 3,8] (épinglée de 1,5 à 2,8)
           scène 3 [3,8 ; 8,8] (épinglée de 3,8 à 7,8). Tout dépend de Y : aucune minuterie, sauf l'ouverture
           (1,3 s, une fois). Aucune boucle au repos ni hors écran.
   LUMIÈRE Une seule variable, --L (0 nuit, 1 plein jour), posée sur .ph-monde : ciel, étoiles, brume, liseré des
           crêtes, lampes de la hutte en découlent en CSS. Ici : la hauteur du soleil, la caméra (calques décalés
           à des vitesses différentes), les papillons, les lanternes, la fenêtre du site, le curseur, la
           pré-réservation qui voyage, le tableau de bord.
   Sans html.pj-pin (mouvement réduit, ?flat, sans JavaScript) : rien de tout cela ne tourne ; le HTML est déjà
           dans son état final (site en espagnol, pré-réservation enregistrée, ligne arrivée dans le tableau).
   Debug   window.__ph = { Y, L, p3, pinned } */
export function demarrer(P) {
  var PJ = window.PROJET, doc = document, root = doc.documentElement;
  var monde = doc.getElementById('ph-monde');
  if (!P || !PJ || !monde) return undefined;
  var dead = false, offFrame = null, rafId = 0, timers = [];
  var $ = function (id) { return doc.getElementById(id); };
  var pinned = PJ.pinned, clamp = P.clamp, lerp = P.lerp, sm = PJ.sm, seg = PJ.seg, put = PJ.put;
  var api = window.__ph = { Y: 0, L: 0, p3: 0, pinned: pinned };

  var scene = $('ph-scene'), stage = $('ph-stage');
  var s1 = $('ouverture'), s2 = $('besoin'), s3 = $('outil'), s4 = $('livre');
  var nav = $('ph-nav'), dash = $('ph-dash'), fen = $('ph-fenetres'), cur = $('ph-curseur'), envoi = $('ph-envoi'), regle = $('ph-regle');
  var corps = nav.querySelector('.ph-nav-corps'), dnew = $('ph-d-new');
  var legs = [].slice.call(s3.querySelectorAll('.ph-leg'));
  var lans = [].slice.call(s2.querySelectorAll('.ph-lan'));
  var num2 = s2.querySelector('.ph-num2'), num3 = s3.querySelector('.ph-num3');
  var paps = [].slice.call(stage.querySelectorAll('.ph-pap'));
  var fgs = [].slice.call(scene.querySelectorAll('.ph-fg'));
  var K = { 'ph-ciel': .12, 'ph-r1': .25, 'ph-r2': .42, 'ph-r3': .7, 'ph-r4': .8, 'ph-pps': .8, 'ph-r5': .9 };
  var layers = [].slice.call(stage.querySelectorAll('.ph-c')).map(function (el) {
    var k = 0.5; Object.keys(K).forEach(function (c) { if (el.classList.contains(c)) k = K[c]; });
    return { el: el, k: k };
  });
  var HX = 1930, CX = 1600;           /* hutte et centre de la scène, en unités du paysage (3200 x 900) */
  var intro = { t: 1 };

  /* ======================================================================= mesures */
  var G = { vw: 0, vh: 0, s: 1, maxShift: 0, T: {}, A: {} };
  function measure() {
    var vw = root.clientWidth || innerWidth, vh = innerHeight;
    G.vw = vw; G.vh = vh;
    G.s = stage.offsetHeight / 900;
    G.maxShift = Math.max(0, (3200 * G.s - vw) / 2);
    G.portrait = vw < vh;
    var T = G.T, h1 = s1.offsetHeight, h2 = s2.offsetHeight, h3 = s3.offsetHeight;
    T.s2 = h1 / vh; T.s3 = (h1 + h2) / vh; T.pinS3 = T.s3 + (h3 - vh) / vh; T.end = (h1 + h2 + h3) / vh; T.pinS2 = T.s2 + (h2 - vh) / vh;
    if (pinned) measureS3();
  }
  function measureS3() {
    var A = G.A, aw = fen.clientWidth, ah = fen.clientHeight;
    A.aw = aw; A.ah = ah;
    A.swap = aw < 900;
    var bw = Math.min(aw * (A.swap ? .94 : .62), (ah - 24) * 1.6, 960), bh;
    A.narrow = aw < 560 || bw < 470;
    if (A.narrow) { bw = Math.min(aw, 440); bh = Math.min(ah, bw * 1.3); }
    else bh = bw / 1.6;
    A.bw = bw; A.bh = bh;
    A.sx = (aw - bw) / 2; A.sy = (ah - bh) / 2;
    if (A.swap) {
      A.ns = 1; A.nx2 = -bw * 1.15; A.ny2 = A.sy;
      A.dw = bw; A.dh = Math.min(ah, bw * (A.narrow ? .95 : .62)); A.dx = A.sx; A.dy = (ah - A.dh) / 2;
    } else {
      A.ns = .78;
      var m = aw * .02, gap = aw * .03, nw2 = bw * A.ns;
      A.nx2 = m; A.ny2 = (ah - bh * A.ns) / 2;
      A.dw = aw - 2 * m - gap - nw2; A.dh = Math.min(ah * .94, A.dw * .64); A.dx = aw - m - A.dw; A.dy = (ah - A.dh) / 2;
    }
    put(nav, '--nw', bw.toFixed(1) + 'px'); put(nav, '--nh', bh.toFixed(1) + 'px');
    put(dash, '--dw', A.dw.toFixed(1) + 'px'); put(dash, '--dh', A.dh.toFixed(1) + 'px');
    cacheTargets();
  }
  /* positions des cibles du curseur, dans le repère de la fenêtre (px de mise en page, sans l'échelle) */
  var tg = {};
  function off(el) {
    var x = 0, y = 0, n = el;
    while (n && n !== corps) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return [x + el.offsetWidth / 2, y + el.offsetHeight / 2];
  }
  function cacheTargets() {
    var q = function (s) { return nav.querySelector(s); };
    tg.carte = off(q('.ph-u-carte[data-i="1"]')); tg.occ = off(q('.ph-u-occ[data-i="0"]'));
    tg.lang = off(q('.ph-u-lang')); tg.en = off(q('.ph-u-pop [data-l="en"]')); tg.es = off(q('.ph-u-pop [data-l="es"]'));
    tg.btn = off(q('.ph-u-bouton'));
    tg.cw = corps.clientWidth; tg.ch = corps.clientHeight;
    tg.out = [tg.cw * .62, tg.ch * 1.05];
  }

  /* ======================================================================= caméra et lumière */
  function placeWorld(f, tilt) {
    var shift = (f - .5) * G.vw - G.s * (HX - CX);
    for (var i = 0; i < layers.length; i++) {
      var k = layers[i].k / K['ph-r3'];
      put(layers[i].el, '--x', clamp(shift * k, -G.maxShift, G.maxShift).toFixed(1) + 'px');
      put(layers[i].el, '--y', (tilt * k).toFixed(1) + 'px');
    }
    for (i = 0; i < fgs.length; i++) put(fgs[i], '--fx', (shift * .08).toFixed(1) + 'px');
  }
  function lumiere(Y, p3, T) {
    var L;
    if (Y < T.s2) L = lerp(.36, .46, sm(0, T.s2, Y));
    else if (Y < T.s3) L = lerp(.46, .66, sm(T.s2, T.s3, Y));
    else L = lerp(.66, 1, sm(.3, .9, p3));
    return L;
  }

  /* ======================================================================= la scène 3 : état de la fenêtre au fil de p */
  function setAttr(el, k, v) { v = String(v); if (el.getAttribute(k) !== v) el.setAttribute(k, v); }
  var WP = [   /* trajet du curseur : [p, cible, décalage x, décalage y] */
    [.00, 'out'], [.075, 'carte', 10, 14], [.13, 'carte', 10, 14],
    [.225, 'occ', 20, 10], [.275, 'occ', 20, 10],
    [.31, 'lang', 6, 8], [.345, 'lang', 6, 8],
    [.365, 'en', 8, 8], [.39, 'en', 8, 8],
    [.41, 'lang', 6, 8], [.44, 'lang', 6, 8],
    [.455, 'es', 8, 8], [.475, 'es', 8, 8],
    [.565, 'btn', 14, 8], [.605, 'btn', 14, 8],
    [.645, 'out']
  ];
  var CLICKS = [.125, .27, .335, .385, .43, .47, .6];
  function curseurAt(p) {
    var i = 0; while (i < WP.length - 2 && p > WP[i + 1][0]) i++;
    var a = WP[i], b = WP[i + 1], t = sm(a[0], b[0], p);
    function pos(w) { var q = tg[w[1]] || tg.out; return [q[0] + (w[2] || 0), q[1] + (w[3] || 0)]; }
    var pa = pos(a), pb = pos(b);
    return [lerp(pa[0], pb[0], t), lerp(pa[1], pb[1], t)];
  }
  function scene3(p3, Y) {
    var A = G.A, ah = A.ah, aw = A.aw;
    /* fenêtre : monte, puis se range à gauche quand le tableau de bord arrive */
    var e1 = sm(0, .06, p3), e2 = sm(.64, .73, p3), ex = sm(.87, .955, p3);
    var ny = lerp(A.sy + ah * 1.05, A.sy, e1);
    var nx = lerp(A.sx, A.nx2, e2), ns = lerp(1, A.ns, e2);
    ny = lerp(ny, A.ny2, e2) + ex * 46;
    put(nav, '--nx', nx.toFixed(1) + 'px'); put(nav, '--ny', ny.toFixed(1) + 'px'); put(nav, '--ns', ns.toFixed(4));
    put(nav, '--no_', ((A.swap ? 1 - sm(.69, .72, p3) : 1) * (1 - ex)).toFixed(3));
    put(nav, '--cap', (1 - sm(.015, .06, p3)).toFixed(3)); put(nav, '--ui', sm(.015, .06, p3).toFixed(3));
    /* état du site */
    var vue = p3 < .19 ? '1' : p3 < .5 ? '2' : p3 < .615 ? '4' : 'ok';
    setAttr(nav, 'data-vue', vue);
    setAttr(nav, 'data-sel', p3 < .125 ? -1 : 1);
    setAttr(nav, 'data-occ', p3 < .27 ? -1 : 0);
    setAttr(nav, 'data-lang', p3 < .385 ? 'fr' : p3 < .47 ? 'en' : 'es');
    setAttr(nav, 'data-pop', (p3 >= .335 && p3 < .385) || (p3 >= .43 && p3 < .47) ? 1 : 0);
    /* curseur */
    var c = curseurAt(p3), ck = 0;
    CLICKS.forEach(function (t) { if (p3 >= t && p3 <= t + .03) ck = Math.max(ck, (p3 - t) / .03); });
    put(cur, '--cx', c[0].toFixed(1) + 'px'); put(cur, '--cy', c[1].toFixed(1) + 'px');
    put(cur, '--cu', (sm(.03, .07, p3) * (1 - sm(.625, .655, p3))).toFixed(3)); put(cur, '--ck', ck.toFixed(3));
    put(nav, '--bp', (p3 >= .59 && p3 < .615 ? .93 : 1).toString());
    /* tableau de bord */
    var dx, dy = A.dy + ex * 46;
    if (A.swap) dx = lerp(aw * 1.1, A.dx, e2); else dx = lerp(aw * 1.02, A.dx, e2);
    put(dash, '--dx', dx.toFixed(1) + 'px'); put(dash, '--dy', dy.toFixed(1) + 'px');
    put(dash, '--do', (sm(.64, .69, p3) * (1 - ex)).toFixed(3)); put(dash, '--dv', p3 > .635 && ex < 1 ? 'visible' : 'hidden');
    put(dash, '--rw', sm(.72, .76, p3).toFixed(3));
    put(dash, '--pg', (1 + .14 * Math.sin(Math.PI * seg(.75, .83, p3))).toFixed(3));
    /* pré-réservation : de la fenêtre au tableau de bord */
    var tv = seg(.635, .735, p3);
    put(envoi, '--ev', (sm(.632, .648, p3) * (1 - sm(.727, .745, p3))).toFixed(3));
    if (tv > 0 && tv < 1) {
      var fr = fen.getBoundingClientRect();
      var a = nav.querySelector('.ph-u-codep').getBoundingClientRect(), b = dnew.querySelector('.ph-d-c').getBoundingClientRect();
      var ax = a.left + a.width / 2 - fr.left, ay = a.top + a.height / 2 - fr.top, bx = b.left - 40 - fr.left, by = b.top + b.height / 2 - fr.top;
      var pt = function (t) {
        var u = sm(0, 1, t);
        return [lerp(ax, bx, u), lerp(ay, by, u) - Math.sin(Math.PI * u) * Math.min(120, ah * .26)];
      };
      var q = pt(tv), q1 = pt(Math.max(0, tv - .05)), q2 = pt(Math.max(0, tv - .1)), q3 = pt(Math.max(0, tv - .15));
      put(envoi, '--ex', q[0].toFixed(1) + 'px'); put(envoi, '--ey', q[1].toFixed(1) + 'px');
      put(envoi, '--ex1', q1[0].toFixed(1) + 'px'); put(envoi, '--ey1', q1[1].toFixed(1) + 'px');
      put(envoi, '--ex2', q2[0].toFixed(1) + 'px'); put(envoi, '--ey2', q2[1].toFixed(1) + 'px');
      put(envoi, '--ex3', q3[0].toFixed(1) + 'px'); put(envoi, '--ey3', q3[1].toFixed(1) + 'px');
      put(envoi, '--er', ((q[0] - q1[0]) * .12).toFixed(1) + 'deg');
    }
    /* légendes : la précédente sort avant que la suivante entre ; règle */
    var B = [0, .19, .3, .52, .7, .85, 2];
    legs.forEach(function (lg, k) {
      var a0 = B[k], a1 = B[k + 1];
      var ent = k === 0 ? sm(.0, .03, p3) : sm(a0 + .006, a0 + .022, p3), sor = k === 5 ? 0 : sm(a1 - .022, a1 - .006, p3);
      put(lg, '--lo', (ent * (1 - sor)).toFixed(3));
      put(lg, '--ly', (ent < 1 ? (1 - ent) * 14 : -sor * 12).toFixed(1) + 'px');
    });
    put(regle, '--p', p3.toFixed(4));
    put(num3, '--fill', p3.toFixed(3));
  }

  /* ======================================================================= images */
  function frame(s) {
    var vw = root.clientWidth || innerWidth;
    if (vw !== G.vw || s.vh !== G.vh) measure();
    if (!G.T.end) measure();
    var T = G.T, r = monde.getBoundingClientRect();
    var Y = -r.top / s.vh;
    api.Y = Y;
    if (pinned && r.bottom > -40 && r.top < s.vh + 40) {
      var p3 = clamp((Y - T.s3) / Math.max(.01, T.pinS3 - T.s3));
      api.p3 = p3;
      var L = lumiere(Y, p3, T); api.L = L;
      var it = intro.t;
      put(monde, '--L', L.toFixed(3));
      put(stage, '--sy', (lerp(700, 220, Math.pow(clamp(L), .8)) + (1 - it) * 120).toFixed(1) + 'px');
      put(stage, '--ray', (Y * 2.4).toFixed(2) + 'deg');
      put(scene, '--no', (1 - it).toFixed(3));
      put(scene, '--vl', lerp(.7, .5, sm(T.s3 - .4, T.s3 + .2, Y)).toFixed(3));
      /* caméra : la hutte à droite, puis à gauche (le panneau du besoin prend la droite), puis au centre */
      var portrait = G.portrait;
      var f = lerp(lerp(portrait ? .56 : .68, portrait ? .5 : .33, sm(1.1, 2.0, Y)), .5, sm(3.3, 4.2, Y));
      placeWorld(f, sm(0, T.s3, Y) * 26 + sm(T.s3, T.pinS3, Y) * 24);
      /* papillons : les ailes battent avec le défilement */
      for (var i = 0; i < paps.length; i++) put(paps[i], '--fl', (.3 + .7 * Math.abs(Math.cos(Y * 17 + i * 1.7))).toFixed(2));
      /* scène 1 */
      put(s1, '--s1p', seg(0, .5, Y).toFixed(3));
      /* scène 2 */
      var p2 = clamp((Y - T.s2) / Math.max(.01, T.pinS2 - T.s2));
      put(num2, '--fill', p2.toFixed(3)); put(num2, '--no2', (sm(T.s2 - .3, T.s2 + .4, Y) * (1 - sm(T.s3 - .5, T.s3 - .05, Y))).toFixed(3));
      lans.forEach(function (ln, k) {
        var lo = sm(T.s2 - .15 + k * .14, T.s2 + .55 + k * .14, Y) * (1 - sm(T.s3 - .8, T.s3 - .3, Y));
        put(ln, '--lo', lo.toFixed(3)); put(ln, '--lr', (Math.sin(Y * 3.2 + k * 2.1) * 4.5 * lo).toFixed(2) + 'deg');
      });
      /* scène 3 */
      scene3(p3, Y);
    }
    scene4(s);
  }

  /* scène 4 : le soleil des captures, les chiffres qui se remplissent */
  function scene4(s) {
    var H0 = s.vh, r4 = s4.getBoundingClientRect();
    if (r4.bottom < -40 || r4.top > H0 + 40) return;
    var ent = clamp((H0 - r4.top) / H0);
    put($('ph-coupe'), '--cp', sm(0, .22, ent).toFixed(3)); put($('ph-coupe'), '--cb', seg(.05, .8, ent).toFixed(3));
    var trip = $('ph-trip').getBoundingClientRect(), et = clamp((H0 - trip.top) / (H0 * .85));
    [].slice.call(doc.querySelectorAll('.ph-tr')).forEach(function (tr, k) { put(tr, '--r', sm(.1 + k * .16, .55 + k * .16, et).toFixed(3)); });
    var li = $('ph-liste'), rl = li.getBoundingClientRect(), el = clamp((H0 - rl.top) / (H0 * .8));
    [].slice.call(li.children).forEach(function (row, k) {
      put(row.querySelector('.ph-n'), '--fill', sm(.25 + k * .1, .55 + k * .1, el).toFixed(3));
      put(row, '--in', sm(.1 + k * .08, .3 + k * .08, el).toFixed(3));
    });
    var duo = $('ph-duo').getBoundingClientRect(), ed = clamp((H0 - duo.top) / (H0 * .8));
    put($('ph-duo'), '--mr', sm(.35, .8, ed).toFixed(3)); put($('ph-duo'), '--br', sm(.05, .6, ed).toFixed(3));
  }

  /* ======================================================================= ouverture */
  function ouvrir() {
    root.classList.remove('ph-attente');
    if (intro.t >= 1) return;
    var t0 = performance.now();
    (function tick(now) {
      if (dead) return;
      var t = clamp((now - t0) / 1300);
      intro.t = t * t * (3 - 2 * t);
      P.refresh();
      if (t < 1) rafId = requestAnimationFrame(tick); else intro.t = 1;
    })(t0);
  }
  function start() {
    if (pinned && !P.reduced) { root.classList.add('ph-attente'); intro.t = 0; }
    measure();
    offFrame = P.on(frame);
    if (pinned && !P.reduced) {
      var prete = window.TRANSITION && window.TRANSITION.prete, go = false;
      var once = function () { if (go || dead) return; go = true; ouvrir(); };
      Promise.race([Promise.resolve(prete), new Promise(function (r) { timers.push(setTimeout(r, 420)); })]).then(once, once);
      timers.push(setTimeout(once, 2000));
      if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { if (dead) return; measure(); P.refresh(); });
    } else intro.t = 1;
  }
  start();

  /* arrêt : appelé par le nettoyage de l'effet (StrictMode, navigation) */
  return function arreter() {
    dead = true;
    if (offFrame) offFrame();
    cancelAnimationFrame(rafId);
    timers.forEach(clearTimeout);
    root.classList.remove('ph-attente');
  };
}
