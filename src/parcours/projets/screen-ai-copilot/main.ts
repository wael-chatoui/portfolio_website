// @ts-nocheck -- near-verbatim port of refonte/parcours/projets/blackbox/blackbox.js (imperative DOM code, kept as is)
/* SCREEN AI COPILOT : le bureau, l'onde vocale, l'écran, les scènes 1 à 5
   --------------------------------------------------------------------------
   Dépend de window.PARCOURS (socle), window.PROJET (projet) et window.TRANSITION.prete (facultatif).
   Port Next.js : demarrer(P) est lancé après l'hydratation par useDemarrage et renvoie une fonction d'arrêt
   (StrictMode lance l'effet deux fois en dev). Aucun texte ici : tout vient du DOM rendu par la page.
   MONDE   Scènes 1 à 3 sur un seul bureau. Y = défilement du monde en hauteurs d'écran (0 à 7,2) :
           scène 1 [0 ; 1,5]  (épinglée jusqu'à 0,5)     scène 2 [1,5 ; 3,2] (épinglée de 1,5 à 2,2)
           scène 3 [3,2 ; 7,2] (épinglée de 3,2 à 6,2).  Tout dépend de Y : aucune minuterie, sauf l'ouverture
           (1,2 s, une fois) ; aucune boucle au repos, ni hors écran, ni avant que le monde soit visible.
   CAMÉRA  Le groupe .bb-bureau (dessiné en unités u = 1 % de la largeur de l'écran) est translaté et mis à l'échelle :
           plan large (échelle .64) en scène 1 et 2, travelling avant jusqu'à l'échelle 1 pour la scène 3.
   VOIX    Une onde de barres verticales (SVG, un seul tracé) devant l'écran : son enveloppe est un lobe au micro
           (la question) et un lobe au haut-parleur (la réponse). La forme des barres dépend de Y, pas du temps.
           Anneaux sur le plan du bureau autour du micro et du haut-parleur. La lumière de la voix perce la nuit
           (.bb-noir, masque à trois trous) : micro, puis haut-parleur, puis toute la pièce.
   Debug   window.__bb = { Y, p3, pinned } */
export function demarrer(P) {
  var PJ = window.PROJET, doc = document, root = doc.documentElement;
  var monde = doc.getElementById('bb-monde');
  if (!P || !PJ || !monde) return undefined;
  var dead = false, offFrame = null, rafId = 0, timers = [];
  var fixe = doc.getElementById('bb-fixe'), bureau = doc.getElementById('bb-bureau'), noir = doc.getElementById('bb-noir');
  var barres = doc.getElementById('bb-barres'), rings = [].slice.call(doc.querySelectorAll('#bb-anneaux ellipse'));
  var ew = doc.getElementById('bb-ecran-w'), cadre = ew.querySelector('.bb-cadre'), ecr = ew.querySelector('.bb-ecran');
  var s1 = doc.getElementById('ouverture'), s2 = doc.getElementById('besoin'), s3 = doc.getElementById('outil'), s4 = doc.getElementById('livre');
  var voix = [].slice.call(doc.querySelectorAll('#bb-voix li')), legs = [].slice.call(s3.querySelectorAll('.bb-leg')), regle = doc.getElementById('bb-regle');
  var tete3 = s3.querySelector('.bb-s3-tete'), num3 = s3.querySelector('.bb-num3'), ill3 = doc.getElementById('bb-ill3'), s1titre = s1.querySelector('.bb-titre');
  var pinned = PJ.pinned, clamp = P.clamp, lerp = P.lerp, sm = PJ.sm, seg = PJ.seg, put = PJ.put;
  var api = window.__bb = { Y: 0, p3: 0, pinned: pinned };
  var intro = { t: 1, run: false };
  var U = 5.7;                       /* u à l'échelle 1, en px (mesuré) */
  var NB = 96;                       /* barres de l'onde */
  var last = { W: 0, H: 0 };

  function bell(v, c, w) { var d = (v - c) / w; return Math.exp(-d * d); }
  function pos(sc, ux, uy, ox, oy) { return [ox + ux * U * sc, oy + uy * U * sc]; }

  /* ---- l'onde : barres verticales, enveloppe = lobe au micro (EL) + lobe au haut-parleur (ER) ---- */
  function onde(Y, EL, ER, idle) {
    var d = '', i, x, env, h, k;
    for (i = 0; i < NB; i++) {
      x = -140 + i * (280 / (NB - 1));                         /* en u */
      env = idle + EL * Math.exp(-Math.pow((x + 84) / 34, 2)) + ER * Math.exp(-Math.pow((x - 74) / 34, 2));
      k = .55 * Math.sin(x * .41 + Y * 13) + .45 * Math.sin(x * .93 - Y * 19 + 1.3);
      h = Math.abs(k) * env * 15 + 0.35;                       /* demi-hauteur en u */
      d += 'M' + (x * 10).toFixed(0) + ' ' + ((30 - h) * 10).toFixed(0) + 'V' + ((30 + h) * 10).toFixed(0);
    }
    return d;
  }
  function anneaux(ph, E, cx, cy, side) {
    /* quatre anneaux sur le plan du bureau, centrés sur le pied du micro (side -1) ou du haut-parleur (+1) */
    for (var i = 0; i < rings.length; i++) {
      var r = rings[i], q = (ph * 2.2 + i / rings.length) % 1;
      var rx = 60 + q * 520;
      r.setAttribute('cx', cx); r.setAttribute('cy', cy);
      r.setAttribute('rx', rx.toFixed(0)); r.setAttribute('ry', (rx * .22).toFixed(0));
      r.style.opacity = (E * (1 - q) * (1 - q) * .9).toFixed(3);
    }
  }

  /* ---- caméra : [échelle, haut du cadre de l'écran en px] par scène ---- */
  function cams(H, W, Bh) {
    var wide = W >= 900 && W / H > 1.15, mob = W < 700;
    if (wide) return {
      a: [.64, Bh + Math.max(30, H * .06)],
      b: [.6, Bh + Math.max(130, H * .285)],
      c: [1, Bh + Math.max(26, H * .05)]
    };
    return {
      a: [mob ? 1 : .8, Bh + Math.max(54, H * .075)],
      b: [mob ? 1 : .8, Bh + (mob ? .29 : .25) * H],
      c: [1, Bh + (mob ? .2 : .22) * H]
    };
  }

  function frame(s) {
    var H = s.vh, W = s.vw, vh = H;
    var Bh = (P.barre && P.barre.offsetHeight) || 60;
    if (pinned) world(s, H, W, Bh);
    scene45(s);
  }

  function world(s, H, W, Bh) {
    var r = monde.getBoundingClientRect(), Y = -r.top / H, L = monde.offsetHeight / H;
    api.Y = Y;
    if (Y < -1.2 || Y > L + .1) return;                         /* monde hors écran : rien à faire */
    var wu = cadre.offsetWidth / 100; if (wu > 0) U = wu;
    var K = cams(H, W, Bh);
    var kb = sm(.5, 1.5, Y), kc = sm(2.2, 3.2, Y);
    var sc = lerp(lerp(K.a[0], K.b[0], kb), K.c[0], kc), ft = lerp(lerp(K.a[1], K.b[1], kb), K.c[1], kc);
    var ox = W / 2, oy = ft + 33.2 * U * sc;
    var p3u = (Y - 3.2) / 3.0, p3 = clamp(p3u); api.p3 = p3;

    /* ---- la voix ---- */
    var intr = intro.t;
    var pillsE = 0, i;
    for (i = 0; i < voix.length; i++) { var Yi = 1.58 + i * .1; pillsE = Math.max(pillsE, bell(Y, Yi + .05, .07)); }
    var Qv = bell(p3, .13, .075) * 1;                              /* la question (micro) */
    var Rv = bell(p3, .88, .09) + (p3 > .88 ? 1 - sm(.88, 1, p3) * .0 : 0) * 0; /* la réponse (haut-parleur) */
    var Rr = p3 > .8 ? sm(.78, .86, p3) * (.45 + .55 * (1 - sm(.97, 1, p3) * .5)) : 0;
    var EL = clamp(Math.max(.3 * intr * (1 - sm(.15, .5, Y)), pillsE * .85, Qv));
    var ER = clamp(Rr);
    var E = Math.max(EL, ER);
    var idle = .06 + .12 * intr * (1 - sm(.2, .6, Y));
    var dd = onde(Y, EL * 1.4, ER * 1.5, idle); if (barres.__d !== dd) { barres.__d = dd; barres.setAttribute('d', dd); }
    /* anneaux : autour du micro ou du haut-parleur selon la voix du moment */
    var side = ER > EL ? 1 : -1, Ec = Math.max(EL, ER);
    anneaux(Y * 1.7, Ec > .08 ? Ec : 0, side * 780 + (side > 0 ? -40 : 0), 540, side);

    /* ---- lumière ---- */
    var lit = clamp(.28 * bell(p3, .13, .09) + .95 * sm(.8, .97, p3));
    var mon = lerp(.55, 1, sm(.4, 1.5, Y));
    var Ue = U * sc;
    var micP = pos(sc, -79.5, 38, ox, oy), hpP = pos(sc, 72, 44, ox, oy), lampP = pos(sc, 116, 7, ox, oy);
    var vxy = side > 0 ? hpP : micP;
    /* petit écran : la fenêtre s'allonge pendant le travelling pour que la fenêtre d'erreur et le terminal ne se recouvrent pas */
    var asp = 1.6, shift = 0;
    if (W < 700) {
      var vw = 95.6 * U, vh = H - K.c[1] - 200 - 6.7 * U;
      asp = lerp(1.6, clamp(vw / Math.min(372, Math.max(120, vh)), .8, 1.6), kc);
      shift = (vw / asp - vw / 1.6) / 2 * sc;
    }
    put(ecr, '--asp', asp.toFixed(3)); put(fixe, '--my', (oy + shift).toFixed(1) + 'px');
    put(fixe, '--ox', ox.toFixed(1) + 'px'); put(fixe, '--oy', oy.toFixed(1) + 'px'); put(fixe, '--sc', sc.toFixed(4));
    put(fixe, '--e', E.toFixed(3)); put(fixe, '--lit', lit.toFixed(3)); put(fixe, '--mon', mon.toFixed(3));
    put(fixe, '--vx', vxy[0].toFixed(1) + 'px'); put(fixe, '--vy', vxy[1].toFixed(1) + 'px');
    put(noir, '--r1', (Ue * (50 + 70 * mon + 60 * lit)).toFixed(1) + 'px');
    put(noir, '--r2', (Ue * 150 * E * (1 + lit * 2)).toFixed(1) + 'px');
    put(noir, '--lx', lampP[0].toFixed(1) + 'px'); put(noir, '--ly', lampP[1].toFixed(1) + 'px');
    put(noir, '--r3', (Ue * (28 + 40 * lit)).toFixed(1) + 'px');
    put(fixe, '--lx', lampP[0].toFixed(1) + 'px'); put(fixe, '--ly', lampP[1].toFixed(1) + 'px');
    put(noir, '--noir', (lerp(.95, .08, lit)).toFixed(3));
    put(fixe, '--ml', clamp(Qv * 1.6 + pillsE * .6 + .0 * Y + (p3 > .02 && p3 < .27 ? .5 : 0)).toFixed(3));
    put(fixe, '--hl', clamp(Rr * 1.5).toFixed(3));
    /* décor : dérive lente */
    put(fixe, '--px', (-Y * 6).toFixed(1) + 'px'); put(fixe, '--py', (-Y * 3).toFixed(1) + 'px');

    /* ---- l'écran ---- */
    var capv = seg(.31, .5, p3), ask = sm(.52, .58, p3) * (1 - sm(.7, .76, p3));
    var dim = .25 * sm(.3, .34, p3) * (1 - sm(.47, .5, p3)) + .6 * ask;
    var t = seg(2.6, 3.0, Y) + seg(.02, .06, p3) + seg(.14, .17, p3) + seg(.17, .27, p3) + seg(.29, .31, p3) + seg(.52, .55, p3) + seg(.78, .92, p3) * 3;
    put(ecr, '--pied', (1 - kc).toFixed(3)); put(ecr, '--vl', (1 - sm(.55, 1.4, Y)).toFixed(3));
    put(ecr, '--cap', capv.toFixed(3)); put(ecr, '--ask', ask.toFixed(3)); put(ecr, '--dim', dim.toFixed(3)); put(ecr, '--t', t.toFixed(3));

    /* ---- textes ---- */
    put(s1, '--s1p', seg(.3, 1.0, Y).toFixed(3));
    for (i = 0; i < voix.length; i++) put(voix[i], '--v', sm(1.58 + i * .1, 1.58 + i * .1 + .1, Y).toFixed(3));
    put(num3, '--fill', p3.toFixed(3));
    put(tete3, '--tete', sm(3.05, 3.2, Y).toFixed(3));
    put(ill3, '--ill', (sm(3.3, 3.6, Y) * (1 - sm(6.1, 6.4, Y))).toFixed(3));
    var Yend = (s3.offsetTop + s3.offsetHeight) / H - 1;          /* fin de l'épinglage de la scène 3 */
    var B = [0, .29, .515, .745, .9, 2];
    legs.forEach(function (lg, k) {
      var a0 = B[k], a1 = B[k + 1];
      /* creux de 24 px entre deux légendes, quelle que soit la hauteur de l'écran (la sortie finit avant l'entrée) */
      var m = 12 / (3 * H), f = 18 / (3 * H);
      var ent = k === 0 ? 1 : sm(a0 + m - f / 2, a0 + m + f / 2, p3), sor = k === 4 ? sm(Yend, Yend + .1, Y) : sm(a1 - m - f / 2, a1 - m + f / 2, p3);   /* la dernière légende s'efface avant que la scène 4 recouvre le terminal */
      put(lg, '--lo', (ent * (1 - sor)).toFixed(3));
      put(lg, '--ly', (ent < 1 ? (1 - ent) * 14 : -sor * 12).toFixed(1) + 'px');
    });
    put(regle, '--p', p3.toFixed(4));
    if (last.W !== W || last.H !== H) { last.W = W; last.H = H; }
  }

  /* scène 4 : la chaîne se trace, le tampon se pose */
  function scene45(s) {
    var H0 = s.vh, r4 = s4.getBoundingClientRect();
    if (!pinned || r4.bottom < -40 || r4.top > H0 + 40) return;
    var ent = clamp((H0 - r4.top) / (H0 * 1.1));
    var ch = doc.getElementById('bb-chaine'), so = doc.getElementById('bb-sortie');
    put(ch, '--dr', sm(.25, .9, ent).toFixed(3));
    [].slice.call(ch.children).forEach(function (li, k) { put(li, '--in', sm(.28 + k * .1, .5 + k * .1, ent).toFixed(3)); });
    put(so.querySelector('.bb-tampon'), '--st', sm(.5, .75, ent).toFixed(3));
  }

  /* ouverture : une seule fois, 1,2 s */
  function ouvrir() {
    if (intro.t >= 1) return;
    intro.run = true; var t0 = performance.now();
    (function tick(now) {
      if (dead) return;
      var t = clamp((now - t0) / 1200);
      intro.t = t * t * (3 - 2 * t);
      P.refresh();
      if (t < 1) rafId = requestAnimationFrame(tick); else intro.run = false;
    })(t0);
  }

  function start() {
    if (pinned && !P.reduced) intro.t = 0;
    offFrame = P.on(frame);
    if (pinned && !P.reduced) {
      var prete = window.TRANSITION && window.TRANSITION.prete, go = false;
      function once() { if (go || dead) return; go = true; ouvrir(); }
      Promise.race([Promise.resolve(prete), new Promise(function (r) { timers.push(setTimeout(r, 420)); })]).then(once, once);
      timers.push(setTimeout(once, 4500));
    } else { intro.t = 1; }
  }
  start();

  /* arrêt : appelé par le nettoyage de l'effet (StrictMode, navigation) */
  return function arreter() {
    dead = true;
    if (offFrame) offFrame();
    cancelAnimationFrame(rafId);
    timers.forEach(clearTimeout);
  };
}
