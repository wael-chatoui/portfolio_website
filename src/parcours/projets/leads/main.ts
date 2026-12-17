// @ts-nocheck -- imperative canvas and DOM code, first ported from refonte/parcours/projets/leads/leads.js
/* LEAD GENERATION CRM : la ville (canevas 2D) derrière les scènes 2 et 3, le tableau de suivi, la scène 4
   --------------------------------------------------------------------------
   demarrer(P) est lancé après l'hydratation par useDemarrage ; il renvoie une fonction d'arrêt (le mode strict
   lance l'effet deux fois en dev). Dépend de window.PARCOURS et window.PROJET. La scène 1 est fixe : l'écran du
   besoin 01 de l'accueil, dans son état final.
   MONDE   Y = défilement en hauteurs d'écran depuis la mise en place de la scène 2. Les longueurs viennent du CSS
           (hauteur des pistes). Tout dépend du défilement : aucune minuterie, aucune boucle, rien hors écran.
   VILLE   15 x 11 îlots tirés d'une graine fixe : immeubles extrudés, fleuve, parcs, en couleurs unies.
           Projection maison (lacet, hauteur de caméra, perspective douce), du plus loin au plus proche.
   CADRE   En scène 3, la caméra se règle pour que les 16 points tiennent dans la place laissée par le tableau et les légendes.
   POINTS  16 entreprises fictives posées sur des toits. Le score suit la formule du collecteur :
           min(100, note x 12 + log10(avis + 1) x 4). Celui des quatre premières est lu dans le tableau.
   À plat  (mouvement réduit, ?flat) : une image fixe de la ville pour chacune des quatre premières étapes. */
export function demarrer(P) {
  var PJ = window.PROJET, doc = document, monde = doc.getElementById('lg-monde');
  if (!P || !PJ || !monde) return undefined;
  var cv = doc.getElementById('lg-cv'), ctx = cv.getContext('2d'), DOUBLON = cv.getAttribute('data-doublon');
  var s2 = doc.getElementById('besoin'), s3 = doc.getElementById('outil'), s4 = doc.getElementById('livre');
  var suivi = doc.getElementById('lg-suivi'), boite = doc.getElementById('lg-legs');
  function tous(el, q) { return [].slice.call(el.querySelectorAll(q)); }
  var feuilles = tous(s2, '.lg-feuille'), legs = tous(boite, '.lg-leg'), minis = tous(s3, '.lg-mini');
  var fiches = tous(suivi, '.lg-fiche'), contactee = suivi.querySelector('[data-contact]');
  var pinned = PJ.pinned, clamp = P.clamp, lerp = P.lerp, sm = PJ.sm, put = PJ.put, PI = Math.PI;
  var dead = false, offFrame = null;

  /* ======================================================================= la ville */
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  var COLS = 15, ROWS = 11, CELL = 44, RUE = 10, WW = COLS * CELL, HH = ROWS * CELL;
  var blds = [], pads = [], parks = [], trees = [];
  function riverX(y) { return 28 + 0.2 * y + 20 * Math.sin(y / 52); }

  (function ville() {
    var R = rng(11), r, c, i;
    for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
      var cx = c * CELL + CELL / 2, cy = r * CELL + CELL / 2;
      if (Math.abs(cx - riverX(cy)) < 44) continue;
      var x0 = c * CELL + RUE / 2, y0 = r * CELL + RUE / 2, s = CELL - RUE;
      if ((c * 7 + r * 3) % 11 === 4) {
        parks.push([x0, y0, s, s]);
        for (i = 0; i < 7; i++) trees.push([x0 + 4 + R() * (s - 8), y0 + 4 + R() * (s - 8), 1.6 + R() * 1.4]);
        continue;
      }
      pads.push([x0, y0, s, s]);
      var dn = Math.hypot((cx - WW * 0.52) / WW, (cy - HH * 0.48) / HH);
      var tall = Math.max(0, 1 - dn * 2.1), kind = R(), parts = [];
      var g = 1.5, a0 = x0 + g, b0 = y0 + g, w = s - 2 * g;
      if (kind < 0.36) parts.push([a0, b0, w, w]);
      else if (kind < 0.7) {
        if (R() < 0.5) { parts.push([a0, b0, w * 0.55 - 1.5, w], [a0 + w * 0.55 + 1.5, b0, w * 0.45 - 1.5, w]); }
        else { parts.push([a0, b0, w, w * 0.45 - 1.5], [a0, b0 + w * 0.45 + 1.5, w, w * 0.55 - 1.5]); }
      } else {
        var h2 = w / 2 - 1.5;
        parts.push([a0, b0, h2, h2], [a0 + h2 + 3, b0, h2, h2], [a0, b0 + h2 + 3, h2, h2], [a0 + h2 + 3, b0 + h2 + 3, h2, h2]);
      }
      for (i = 0; i < parts.length; i++) {
        var p = parts[i], h = 7 + (tall * tall * 62 + 16 * R()) * (0.45 + R() * 0.8);
        blds.push({ x0: p[0], y0: p[1], x1: p[0] + p[2], y1: p[1] + p[3], h: Math.min(h, 92), ton: 0.88 + R() * 0.24,
          fen: R() >= 0.2, cx: p[0] + p[2] / 2, cy: p[1] + p[3] / 2, key: 0 });
      }
    }
  })();

  /* les 16 entreprises fictives : une ancre au sol, posée sur le toit le plus proche */
  var ANCRES = [[190, 125], [255, 92], [335, 118], [412, 96], [478, 138], [165, 212], [240, 188], [305, 246], [378, 204], [452, 236], [508, 296],
    [205, 300], [272, 352], [348, 330], [425, 376], [488, 360]];
  var TOP = [8, 3, 11, 14];                         /* les quatre lignes du tableau, dans l'ordre */
  var AUTRES = [[4.4, 180], [4.2, 96], [3.9, 52], [4.6, 128], [4.1, 310], [3.6, 24], [4.5, 64], [4.3, 205], [4.0, 38], [4.7, 88], [3.8, 120], [4.2, 15]];
  var DOUBLONS = [1, 8, 13];                        /* trois entreprises arrivent une seconde fois (la place est libre à leur droite) */
  function formule(note, avis) { return Math.min(100, Math.floor(note * 12 + Math.log10(avis + 1) * 4)); }
  var pts = (function () {
    var k = 0, l = ANCRES.map(function (a, i) {
      var best = null, bd = 1e9, t = TOP.indexOf(i);
      blds.forEach(function (b) { if (b.h < 12) return; var d = Math.hypot(b.cx - a[0], b.cy - a[1]); if (d < bd) { bd = d; best = b; } });
      var score = t > -1 ? +fiches[t].querySelector('.lg-sc').textContent : formule(...AUTRES[k++]);
      return { x: best.cx, y: best.cy, z: best.h, score: score, t: t, ord: 0 };
    });
    /* ordre d'apparition : du centre vers les bords */
    l.slice().sort(function (a, b) { return Math.hypot(a.x - WW / 2, a.y - HH * 0.45) - Math.hypot(b.x - WW / 2, b.y - HH * 0.45); })
      .forEach(function (p, rang) { p.ord = rang / (l.length - 1); });
    return l;
  })();
  /* la boîte au sol qui les contient tous */
  var BX = pts.map(function (p) { return p.x; }), BY = pts.map(function (p) { return p.y; });
  var bx0 = Math.min(...BX), bx1 = Math.max(...BX), by0 = Math.min(...BY), by1 = Math.max(...BY);

  /* ======================================================================= caméra */
  var C = { cy: 1, sy: 0, ce: 1, se: 0, zoom: 1, tx: 0, ty: 0, sx: 0, sy0: 0, k: 0.0011 };
  function setCam(o) {
    var yaw = o.yaw * PI / 180, el = o.e * PI / 180;
    C.cy = Math.cos(yaw); C.sy = Math.sin(yaw); C.ce = Math.cos(el); C.se = Math.sin(el);
    C.zoom = o.zoom; C.tx = o.tx; C.ty = o.ty; C.sx = o.sx; C.sy0 = o.sy;
  }
  function pr(x, y, z) {
    var dx = x - C.tx, dy = y - C.ty;
    var x1 = dx * C.cy - dy * C.sy, y1 = dx * C.sy + dy * C.cy;
    var up = y1 * C.se + z * C.ce, dep = y1 * C.ce - z * C.se;
    var f = 1 / (1 + dep * C.k);
    return [C.sx + x1 * C.zoom * f, C.sy0 - up * C.zoom * f, f];
  }
  /* les points tiennent dans ce rectangle de l'écran (x0, y0, x1, y1) ; e = hauteur de caméra, yaw = lacet */
  function cadre(r, e, yaw) {
    var el = e * PI / 180, pente = (by1 - by0) * Math.sin(el), relief = 34 * Math.cos(el);
    var zoom = Math.min((r[2] - r[0]) / ((bx1 - bx0) * 1.1), (r[3] - r[1]) / (pente * 1.08 + relief * 1.4));
    return { e: e, yaw: yaw, zoom: zoom, tx: (bx0 + bx1) / 2, ty: (by0 + by1) / 2, sx: (r[0] + r[2]) / 2, sy: (r[1] + r[3]) / 2 + relief * zoom };
  }

  /* ======================================================================= état des points : q = avancement de la scène 3 */
  var ETAPES = [0, .15, .31, .46, .62, .83];        /* début de chaque légende */
  function etat(q) {
    return {
      vu: pts.map(function (p) { return sm(-.12 + p.ord * .13, -.07 + p.ord * .13, q); }),
      note: pts.map(function (p) { return sm(.165 + p.ord * .07, .195 + p.ord * .07, q) * (1 - sm(.312, .33, q)); }),
      part: pts.map(function (p) { return p.t < 0 ? 0 : sm(.645 + p.t * .035, .715 + p.t * .035, q); }),
      dup: DOUBLONS.map(function (i, k) { return { i: i, vu: sm(.325 + k * .015, .345 + k * .015, q), mot: sm(.35 + k * .015, .37 + k * .015, q), fin: sm(.425, .448, q) }; }),
      tri: sm(.47, .51, q),
      contact: sm(.87, .91, q)
    };
  }

  /* ======================================================================= dessin */
  var DPR = 1, POLICE = P.police('sans');
  var FOND = [5, 9, 18], ROSE = [255, 128, 178], PALE = [104, 134, 186];
  var MURS = [[0, -1], [1, 0], [0, 1], [-1, 0]], LUM = [-.55, -.35];
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function rgb(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a == null ? 1 : a) + ')'; }
  function poly(g, q, fond, trait, lw) {
    g.beginPath(); g.moveTo(q[0][0], q[0][1]);
    for (var i = 1; i < q.length; i++) g.lineTo(q[i][0], q[i][1]);
    g.closePath();
    if (fond) { g.fillStyle = fond; g.fill(); }
    if (trait) { g.strokeStyle = trait; g.lineWidth = lw; g.stroke(); }
  }
  function sol(x, y, w, h) { return [pr(x, y, 0), pr(x + w, y, 0), pr(x + w, y + h, 0), pr(x, y + h, 0)]; }

  function plan(g, cw, ch) {
    var i, j, b;
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.fillStyle = rgb(FOND); g.fillRect(0, 0, cw, ch);
    poly(g, sol(0, 0, WW, HH), '#0c1830');
    for (i = 0; i < pads.length; i++) poly(g, sol(...pads[i]), '#08111f');
    for (i = 0; i < parks.length; i++) poly(g, sol(...parks[i]), '#0d2a2e');
    g.fillStyle = '#1c544c';
    for (i = 0; i < trees.length; i++) { var a = pr(trees[i][0], trees[i][1], 0); g.beginPath(); g.arc(a[0], a[1], Math.max(.8, trees[i][2] * C.zoom * a[2] * .6), 0, 7); g.fill(); }
    var rg = [], rd = [];
    for (i = 0; i <= 30; i++) { var yy = HH * i / 30, rx = riverX(yy); rg.push(pr(rx - 15, yy, 0)); rd.push(pr(rx + 15, yy, 0)); }
    poly(g, rg.concat(rd.reverse()), '#15305c');
    /* immeubles, du plus loin au plus proche ; un liseré sombre sépare les toits */
    for (i = 0; i < blds.length; i++) { b = blds[i]; b.key = (b.cx - C.tx) * C.sy + (b.cy - C.ty) * C.cy; }
    blds.sort(function (p, q) { return q.key - p.key; });
    for (i = 0; i < blds.length; i++) {
      b = blds[i];
      var bas = [pr(b.x0, b.y0, 0), pr(b.x1, b.y0, 0), pr(b.x1, b.y1, 0), pr(b.x0, b.y1, 0)];
      var toit = [pr(b.x0, b.y0, b.h), pr(b.x1, b.y0, b.h), pr(b.x1, b.y1, b.h), pr(b.x0, b.y1, b.h)];
      var loin = clamp((1 - bas[0][2]) * 2.2);
      for (j = 0; j < 4; j++) {
        var n = MURS[j];
        if (n[0] * C.sy + n[1] * C.cy >= -0.03) continue;
        var j2 = (j + 1) % 4, q = [bas[j], bas[j2], toit[j2], toit[j]];
        var c = mix(mix([13, 25, 50], [27, 49, 94], Math.max(0, n[0] * LUM[0] + n[1] * LUM[1]) * 1.6), FOND, loin);
        poly(g, q, rgb([c[0] * b.ton, c[1] * b.ton, c[2] * b.ton]));
        var large = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]);
        if (!b.fen || large < 9) continue;
        /* fenêtres : des tirets à peine plus clairs que le mur */
        g.beginPath();
        for (var k = 1, nb = Math.min(6, Math.floor(b.h / 9)); k <= nb; k++) {
          var t = k / (nb + 1) * .92;
          var g0 = [lerp(q[0][0], q[3][0], t), lerp(q[0][1], q[3][1], t)], g1 = [lerp(q[1][0], q[2][0], t), lerp(q[1][1], q[2][1], t)];
          g.moveTo(lerp(g0[0], g1[0], .14), lerp(g0[1], g1[1], .14)); g.lineTo(lerp(g0[0], g1[0], .86), lerp(g0[1], g1[1], .86));
        }
        g.setLineDash([Math.max(1.5, large * .06), Math.max(2, large * .09)]);
        g.strokeStyle = rgb([126, 158, 214], .3 * (1 - loin * .7)); g.lineWidth = Math.max(1, .9 * bas[0][2] * C.zoom); g.stroke(); g.setLineDash([]);
      }
      var tc = mix(mix([31, 56, 108], [48, 82, 148], clamp(b.h / 80)), FOND, loin);
      poly(g, toit, rgb([tc[0] * b.ton, tc[1] * b.ton, tc[2] * b.ton]), 'rgba(5,9,18,.55)', 1);
    }
  }

  /* étiquette : une plaquette arrondie, posée à gauche de x (côté -1), centrée (0) ou à droite (1) ; y est son milieu */
  function plaquette(g, texte, x, y, cote, corps, fond, encre, gras) {
    g.font = (gras ? 700 : 600) + ' ' + corps.toFixed(1) + 'px ' + POLICE;
    var w = Math.ceil(g.measureText(texte).width) + corps, h = Math.round(corps * 1.6), x0 = x - w / 2 + cote * w / 2, y0 = y - h / 2;
    g.fillStyle = fond; g.beginPath(); if (g.roundRect) g.roundRect(x0, y0, w, h, 4); else g.rect(x0, y0, w, h); g.fill();
    g.fillStyle = encre; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texte, x0 + w / 2, y + 1);
    return h;
  }
  function disque(g, x, y, r, c, a) {
    g.globalAlpha = a; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = rgb(c); g.fill();
    g.strokeStyle = rgb(FOND); g.lineWidth = Math.max(1.2, r * .3); g.stroke(); g.globalAlpha = 1;
  }
  var lieu = [];                                     /* centre de l'étiquette de chaque point : les fiches en partent */
  function points(g, st) {
    var u = clamp(C.zoom / 2, .62, 1.1), corps = Math.max(12, 14 * u), i, p;
    for (i = 0; i < pts.length; i++) {
      p = pts[i];
      var o = pr(p.x, p.y, p.z), haut = p.t > -1, r = 7 * u * o[2] * st.vu[i], y = o[1] - 7 * u * o[2] - corps * .8 - 5;
      lieu[i] = [o[0], y];
      if (r < .3) continue;
      disque(g, o[0], o[1], r, haut ? ROSE : mix(ROSE, PALE, st.tri), 1);
      /* les notes s'effacent devant les doublons ; seules les quatre meilleures reviennent, en rose, jusqu'à leur départ vers le tableau */
      var a = haut && st.tri > 0 ? st.tri * (1 - st.part[i] * 3) : st.note[i] * (haut || C.zoom > .55 ? 1 : 0);
      if (a <= .01) continue;
      g.globalAlpha = Math.min(1, a);
      plaquette(g, String(p.score), o[0], y, 0, corps, st.tri > 0 ? rgb(ROSE) : '#0a1222', st.tri > 0 ? '#0b0c0e' : '#fff', true);
      g.globalAlpha = 1;
    }
    /* doublons : le même point une seconde fois, nommé, puis retiré */
    st.dup.forEach(function (d) {
      if (d.vu <= .01 || d.fin >= .99) return;
      var s = pts[d.i], q = pr(s.x + 11, s.y - 7, s.z), r2 = 6 * u * q[2] * d.vu;
      disque(g, q[0], q[1], r2, [232, 238, 252], 1 - d.fin);
      g.globalAlpha = d.mot * (1 - d.fin);
      plaquette(g, DOUBLON, q[0] + r2 + 5, q[1], 1, corps, '#e8eefc', '#0b0c0e', false);
      g.globalAlpha = 1;
    });
  }

  /* ======================================================================= la page */
  function taille(c, w, h) {
    var d = Math.min(window.devicePixelRatio || 1, 1.5);
    if (c.__w !== w || c.__h !== h || c.__d !== d) { c.width = Math.round(w * d); c.height = Math.round(h * d); c.__w = w; c.__h = h; c.__d = d; }
    DPR = d;
  }

  /* places dans la scène 3 épinglée : longueur des pistes, lignes du tableau, rectangle libre pour les points, fondu sous la ville */
  var M = null, cle = '';
  function mesurer(cw, ch) {
    var barre = P.barre ? P.barre.offsetHeight : 60, etroit = matchMedia('(max-width:899px)').matches;
    var sr = suivi.getBoundingClientRect(), cr = suivi.parentNode.getBoundingClientRect(), sx = sr.left - cr.left, sy = sr.top - cr.top;
    M = { hb: s2.offsetHeight / ch, hc: s3.offsetHeight / ch,
      lignes: fiches.map(function (f) { var r = f.parentNode.getBoundingClientRect(); return [r.left + r.width / 2 - cr.left, r.top + r.height / 2 - cr.top]; }) };
    var hautLegs = boite.offsetTop, m = etroit ? 22 : parseFloat(getComputedStyle(boite).left) + 8;
    M.place = etroit ? [m, barre + 34, cw - m, sy - 14] : [m, barre + 46, sx - 40, hautLegs - 84];
    M.fondu = etroit ? null : [hautLegs - 76, hautLegs - 8];
  }
  /* quatre positions de caméra : scène 2 en place, fin de la scène 2, début et fin de la scène 3 */
  function camera(Y, cw, ch) {
    var z = Math.max(cw * 1.08 / WW, ch * .8 / HH);
    var K = [
      [-1, { e: 34, yaw: -20, zoom: z, tx: WW * .5, ty: HH * .5, sx: cw * .5, sy: ch * 1.04 }],
      [M.hb - 1, { e: 42, yaw: -13, zoom: z, tx: WW * .5, ty: HH * .5, sx: cw * .5, sy: ch * .98 }],
      [M.hb, cadre(M.place, 54, -7)],
      [M.hb + M.hc - 1, cadre(M.place, 60, -3)]
    ], i = 0;
    while (i < K.length - 2 && Y > K[i + 1][0]) i++;
    var a = K[i], b = K[i + 1], t = sm(a[0], b[0], Y), o = {};
    for (var k in a[1]) o[k] = lerp(a[1][k], b[1][k], t);
    return o;
  }

  function frame(s) {
    var r = monde.getBoundingClientRect();
    if (!pinned) return;
    if (r.bottom > -20 && r.top < s.vh + 20) scenes(s, r);
    scene4(s);
  }
  function scenes(s, r) {
    var cw = cv.clientWidth || s.vw, ch = cv.clientHeight || s.vh, c = cw + 'x' + ch;
    if (c !== cle) { cle = c; mesurer(cw, ch); }
    taille(cv, cw, ch);
    var Y = -r.top / ch, q = (Y - M.hb) / (M.hc - 1), st = etat(q);
    setCam(camera(Y, cw, ch));
    plan(ctx, cw, ch);
    points(ctx, st);
    /* la ville s'efface derrière les légendes */
    var f = sm(M.hb - .7, M.hb - .1, Y);
    if (M.fondu && f > 0) {
      var d = ctx.createLinearGradient(0, M.fondu[0], 0, M.fondu[1]);
      d.addColorStop(0, rgb(FOND, 0)); d.addColorStop(1, rgb(FOND, f));
      ctx.fillStyle = d; ctx.fillRect(0, M.fondu[0], cw, ch - M.fondu[0]);
    }
    /* scène 2 : les listes arrivent l'une après l'autre */
    feuilles.forEach(function (el, k) { put(el, '--e', sm(-.42 + k * .3, -.1 + k * .3, Y).toFixed(3)); });
    /* scène 3 : une légende à la fois ; l'entrée commence quand la sortie finit */
    legs.forEach(function (el, k) {
      var ent = k ? sm(ETAPES[k], ETAPES[k] + .014, q) : 1, sor = k < 5 ? sm(ETAPES[k + 1] - .014, ETAPES[k + 1], q) : 0;
      put(el, '--lo', (ent * (1 - sor)).toFixed(3));
      put(el, '--ly', ((1 - ent) * 14 - sor * 12).toFixed(1) + 'px');
    });
    /* les quatre premières vont de la ville au tableau */
    fiches.forEach(function (el, n) {
      var e = st.part[TOP[n]], de = lieu[TOP[n]], a = M.lignes[n];
      put(el, '--fo', Math.min(1, e * 5).toFixed(3));
      put(el, '--fx', ((de[0] - a[0]) * (1 - e)).toFixed(1) + 'px');
      put(el, '--fy', ((de[1] - a[1]) * (1 - e)).toFixed(1) + 'px');
      put(el, '--fs', (.25 + .75 * e).toFixed(3));
    });
    put(contactee, '--ct', st.contact.toFixed(3));
  }

  /* scène 4 : la liste et le calcul arrivent avec la page */
  var liste = doc.getElementById('lg-liste'), calcul = doc.getElementById('lg-calc-l');
  function scene4(s) {
    var r4 = s4.getBoundingClientRect(), H0 = s.vh;
    if (r4.bottom < -40 || r4.top > H0 + 40) return;
    var ent = clamp((H0 - r4.top) / H0);
    [].forEach.call(liste.children, function (row, k) { put(row, '--in', sm(0.16 + k * 0.08, 0.34 + k * 0.08, ent).toFixed(3)); });
    [].forEach.call(calcul.children, function (row, k) { put(row, '--in', sm(0.24 + k * 0.13, 0.44 + k * 0.13, ent).toFixed(3)); });
  }

  /* à plat : une image fixe de la ville par étape */
  var FIGES = [.14, .3, .4, .6];
  function figer() {
    minis.forEach(function (c) {
      var w = c.clientWidth, h = c.clientHeight;
      if (!w || !h) return;
      taille(c, w, h);
      var g = c.getContext('2d');
      setCam(cadre([22, 40, w - 22, h - 22], 56, -7));
      plan(g, w, h);
      points(g, etat(FIGES[+c.getAttribute('data-etape')]));
    });
  }

  /* ======================================================================= démarrage */
  function refaire() { if (dead) return; cle = ''; if (pinned) P.refresh(); else figer(); }
  offFrame = P.on(frame);
  if (!pinned) figer();
  addEventListener('resize', refaire);
  addEventListener('load', refaire);
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(refaire);

  /* arrêt : appelé par le nettoyage de l'effet (StrictMode, navigation) */
  return function arreter() {
    dead = true;
    offFrame();
    removeEventListener('resize', refaire);
    removeEventListener('load', refaire);
  };
}
