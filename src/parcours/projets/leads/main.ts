// @ts-nocheck -- near-verbatim port of refonte/parcours/projets/leads/leads.js (imperative canvas/DOM code, kept as is)
/* LEAD GENERATION CRM : la carte de ville la nuit (canvas 2D, projection en perspective), les scènes 1 à 5
   --------------------------------------------------------------------------
   Port : demarrer(P) est lancé après l'hydratation par useDemarrage ; il renvoie une fonction d'arrêt
   (le mode strict lance l'effet deux fois en dev). Dépend de window.PARCOURS, window.PROJET, window.TRANSITION.prete (facultatif).
   MONDE   Scènes 1 à 3 sur une seule table de contrôle. Y = défilement du monde en hauteurs d'écran (0 à 8,8) :
           scène 1 [0 ; 1,7]  (épinglée jusqu'à 0,7)     scène 2 [1,7 ; 4,0] (épinglée de 1,7 à 3,0)
           scène 3 [4,0 ; 8,8] (épinglée de 4,0 à 7,8).  Tout dépend de Y : aucune minuterie, sauf
           l'ouverture (1,3 s, une fois) ; aucune boucle au repos, ni hors écran.
   CARTE   Ville de 15 x 11 îlots tirée d'une graine fixe : immeubles extrudés, fleuve, parcs, plateau de table
           gradué. Projection maison (lacet, hauteur de caméra, perspective douce), peintre trié du plus
           loin au plus proche. Aucun WebGL : le même dessin sert en mouvement réduit (une seule image).
   POINTS  16 entreprises fictives posées sur des toits. Le score d'une fiche Google Maps suit la formule du
           collecte : min(100, note x 12 + log10(avis + 1) x 4). Les quatre fiches du tableau sont lues dans
           le HTML (note et avis), les autres sont fictives.
   Debug   window.__lg = { Y, p3 } */
export function demarrer(P) {
  var PJ = window.PROJET, doc = document, root = doc.documentElement;
  var monde = doc.getElementById('lg-monde');
  if (!P || !PJ || !monde) return undefined;
  var cv = doc.getElementById('lg-cv'), ctx = cv.getContext('2d');
  var VU = cv.getAttribute('data-vu') || '';   /* mot écrit sur un doublon écarté : vient des messages */
  var s1 = doc.getElementById('ouverture'), s2 = doc.getElementById('besoin'), s3 = doc.getElementById('outil');
  var s4 = doc.getElementById('livre');
  var suivi = doc.getElementById('lg-suivi');
  var fiches = [].slice.call(doc.querySelectorAll('.lg-fiche'));
  var slots = fiches.map(function (f) { return f.parentNode; });
  var kPts = doc.getElementById('lg-k-pts'), kSc = doc.getElementById('lg-k-sc'), kTop = doc.getElementById('lg-k-top');
  var s2txt = s2.querySelector('.lg-s2-txt'), num2 = s2.querySelector('.lg-num2'), num3 = s3.querySelector('.lg-num3');
  var feuilles = [].slice.call(doc.querySelectorAll('.lg-feuille')), feuillesL = s2.querySelector('.lg-feuilles-l');
  var legs = [].slice.call(s3.querySelectorAll('.lg-leg')), regle = doc.getElementById('lg-regle');
  var minis = [].slice.call(doc.querySelectorAll('.lg-mini'));
  var pinned = PJ.pinned, clamp = P.clamp, lerp = P.lerp, sm = PJ.sm, seg = PJ.seg, put = PJ.put;
  var dead = false, offFrame = null, rafId = 0, timers = [], listeners = [];
  function ecoute(t, ev, fn, o) { t.addEventListener(ev, fn, o); listeners.push([t, ev, fn, o]); }
  var api = window.__lg = { Y: 0, p3: 0, pinned: pinned };
  var PI = Math.PI;

  /* ======================================================================= la ville */
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  var COLS = 15, ROWS = 11, CELL = 44, ST = 10, WW = COLS * CELL, HH = ROWS * CELL;
  var blds = [], pads = [], parks = [], trees = [];
  function riverX(y) { return 28 + 0.2 * y + 20 * Math.sin(y / 52); }

  (function ville() {
    var R = rng(11), r, c, i;
    for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
      var cx = c * CELL + CELL / 2, cy = r * CELL + CELL / 2;
      if (Math.abs(cx - riverX(cy)) < 44) continue;
      var x0 = c * CELL + ST / 2, y0 = r * CELL + ST / 2, s = CELL - ST;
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
        h = Math.min(h, 92);
        blds.push({ x0: p[0], y0: p[1], x1: p[0] + p[2], y1: p[1] + p[3], h: h, tone: 0.82 + R() * 0.4,
          win: R() < 0.2 ? 0 : (R() < 0.82 ? 1 : 2), cx: p[0] + p[2] / 2, cy: p[1] + p[3] / 2, key: 0,
          dn: Math.min(1, Math.hypot(p[0] + p[2] / 2 - WW / 2, p[1] + p[3] / 2 - HH / 2) / 420) });
      }
    }
  })();

  /* les 16 entreprises fictives : une ancre au sol, posée sur le toit le plus proche */
  var ANCRES = [[190, 125], [255, 92], [335, 118], [412, 96], [478, 138], [165, 212], [240, 188], [305, 246], [378, 204], [452, 236], [508, 296],
    [205, 300], [272, 352], [348, 330], [425, 376], [488, 360]];
  var TOP = [8, 3, 11, 14];                         /* indices des quatre fiches prioritaires, dans l'ordre du tableau */
  var AUTRES = [[4.4, 180], [4.2, 96], [3.9, 52], [4.6, 128], [4.1, 310], [3.6, 24], [4.5, 64], [4.3, 205], [4.0, 38], [4.7, 88], [3.8, 120], [4.2, 15]];
  var DOUBLONS = [5, 9, 12];                        /* points dont une seconde fiche arrive : écartée */
  function formule(note, avis) { return Math.min(100, Math.floor(note * 12 + Math.log10(avis + 1) * 4)); }
  function fr(s) { return parseFloat(String(s).replace(',', '.')); }
  var pts = ANCRES.map(function (a, i) {
    var best = null, bd = 1e9;
    blds.forEach(function (b) { if (b.h < 12) return; var d = Math.hypot(b.cx - a[0], b.cy - a[1]); if (d < bd) { bd = d; best = b; } });
    return { x: best.cx, y: best.cy, z: best.h, b: best, score: 0, top: false, ord: 0 };
  });
  (function notes() {
    var k = 0;
    pts.forEach(function (p, i) {
      var t = TOP.indexOf(i);
      if (t > -1) {
        var sm_ = fiches[t] && fiches[t].querySelector('small');
        var m = sm_ && /([\d.,]+) ★ · ([\d\s  ,]+) (?:avis|reviews)/.exec(sm_.textContent);
        var note = m ? fr(m[1]) : 4.8, avis = m ? parseInt(m[2].replace(/\D/g, ''), 10) : 1500;
        p.score = formule(note, avis); p.top = p.score >= 70; p.t = t;
      } else { var a = AUTRES[k++]; p.score = formule(a[0], a[1]); }
    });
    var order = pts.map(function (p, i) { return [i, Math.hypot(p.x - WW * 0.5, p.y - HH * 0.45)]; }).sort(function (a, b) { return a[1] - b[1]; });
    order.forEach(function (o, rank) { pts[o[0]].ord = rank / (pts.length - 1); });
    /* les chiffres du tableau doivent être ceux de la formule */
    TOP.forEach(function (idx, t) { var e = fiches[t] && fiches[t].querySelector('.lg-sc'); if (e) e.textContent = String(pts[idx].score); });
  })();
  var dups = DOUBLONS.map(function (i) { return { src: i, x: pts[i].x + 9, y: pts[i].y - 6, z: pts[i].z }; });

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
    return [C.sx + x1 * C.zoom * f, C.sy0 - up * C.zoom * f, f, y1];
  }

  /* images clés (Y en hauteurs d'écran) : e = hauteur de caméra, yaw = lacet, zf = largeur de la carte / largeur d'écran,
     hf = hauteur permise, sx/sy = place du centre à l'écran, t = point visé (fraction de la carte) */
  var KD = [   /* bureau */
    { Y: 0,   e: 31, yaw: -24, zf: .86, hf: 1.3,  sx: .55, sy: .68, tx: .5,  ty: .46 },
    { Y: 1.7, e: 38, yaw: -15, zf: .98, hf: 1.3,  sx: .58, sy: .64, tx: .5,  ty: .46 },
    { Y: 4.0, e: 54, yaw: -7,  zf: .58,  hf: 1.0,  sx: .49, sy: .56, tx: .5,  ty: .49 },
    { Y: 8.8, e: 60, yaw: -3,  zf: .62,  hf: 1.02, sx: .49, sy: .55, tx: .5,  ty: .49 }
  ];
  var KM = [   /* étroit */
    { Y: 0,   e: 46, yaw: -22, zf: 1,  hf: .78, sx: .5, sy: .66, tx: .5,  ty: .46 },
    { Y: 1.7, e: 50, yaw: -14, zf: 1,  hf: .86, sx: .5, sy: .56, tx: .5,  ty: .46 },
    { Y: 4.0, e: 58, yaw: -7,  zf: 1,  hf: .62, sx: .5, sy: .55, tx: .5,  ty: .49 },
    { Y: 8.8, e: 62, yaw: -3,  zf: 1,  hf: .66, sx: .5, sy: .55, tx: .5,  ty: .49 }
  ];
  function keys(K, Y) {
    var i = 0; while (i < K.length - 2 && Y > K[i + 1].Y) i++;
    var a = K[i], b = K[i + 1], t = sm(a.Y, b.Y, Y), o = {};
    ['e', 'yaw', 'zf', 'hf', 'sx', 'sy', 'tx', 'ty'].forEach(function (k) { o[k] = lerp(a[k], b[k], t); });
    return o;
  }
  function camera(Y, cw, ch) {
    var narrow = cw < 900, o = keys(narrow ? KM : KD, Y), el = o.e * PI / 180;
    var hz = ch * o.hf / (HH * Math.sin(el) + 100 * Math.cos(el));
    var zoom = narrow ? hz : Math.min(cw * o.zf / WW, hz);
    return { e: o.e, yaw: o.yaw, zoom: zoom, tx: o.tx * WW, ty: o.ty * HH, sx: o.sx * cw, sy: o.sy * ch };
  }

  /* ======================================================================= état des points selon l'avancement p de la scène 3 */
  function etat(p) {
    var st = { lit: [], sc: [], tp: [], carry: [], dup: [], dim: 0, n: [0, 0, 0] };
    var i, t;
    for (i = 0; i < pts.length; i++) {
      var o = pts[i].ord;
      st.lit[i] = sm(.012 + o * .085, .04 + o * .085 + .04, p);
      st.sc[i] = sm(.14 + o * .1, .17 + o * .1 + .05, p);
      t = pts[i].t;
      st.tp[i] = pts[i].top ? sm(.47 + t * .02, .56 + t * .02, p) : 0;
      st.carry[i] = pts[i].top ? sm(.62 + t * .04, .7 + t * .04, p) : 0;
      if (st.lit[i] > .5) st.n[0]++;
      if (st.sc[i] > .98) st.n[1]++;
      if (st.tp[i] > .5) st.n[2]++;
    }
    for (i = 0; i < dups.length; i++) st.dup[i] = sm(.33 + i * .025, .43 + i * .025, p);
    st.dim = sm(.46, .58, p);
    st.ct = sm(.85, .9, p);
    return st;
  }
  var NUL = (function () { var s = etat(0); s.lit = s.lit.map(function () { return 0; }); return s; })();

  /* ======================================================================= dessin */
  var DPR = 1, W = 0, H = 0;
  var LUM = [-.55, -.35];
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function rgb(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a == null ? 1 : a) + ')'; }
  var FOG = [5, 10, 20];
  function poly(g, pts_, fill, stroke, lw) {
    g.beginPath(); g.moveTo(pts_[0][0], pts_[0][1]);
    for (var i = 1; i < pts_.length; i++) g.lineTo(pts_[i][0], pts_[i][1]);
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 1; g.stroke(); }
  }
  function ground(x, y, z) { return pr(x, y, z || 0); }
  function rect3(x, y, w, h, z) { return [pr(x, y, z), pr(x + w, y, z), pr(x + w, y + h, z), pr(x, y + h, z)]; }

  function draw(g, cw, ch, st, wave, dim) {
    var i, j, b, m = 34;
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    var bg = g.createLinearGradient(0, 0, 0, ch);
    bg.addColorStop(0, '#04070d'); bg.addColorStop(.55, '#070f1c'); bg.addColorStop(1, '#050911');
    g.fillStyle = bg; g.fillRect(0, 0, cw, ch);

    /* plateau de la table : épaisseur, dessus, graduation */
    var corners = [[-m, -m], [WW + m, -m], [WW + m, HH + m], [-m, HH + m]];
    var nrm = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    for (i = 0; i < 4; i++) {
      var a = corners[i], c2 = corners[(i + 1) % 4], n = nrm[i];
      if (n[0] * C.sy + n[1] * C.cy < -0.02) {
        var dif = Math.max(0, n[0] * LUM[0] + n[1] * LUM[1]);
        poly(g, [pr(a[0], a[1], -1), pr(c2[0], c2[1], -1), pr(c2[0], c2[1], -22), pr(a[0], a[1], -22)], rgb(mix([18, 26, 40], [52, 70, 98], dif)), 'rgba(143,180,255,.3)', 1);
      }
    }
    poly(g, corners.map(function (q) { return pr(q[0], q[1], -1); }), '#0a101b', 'rgba(143,180,255,.34)', 1.2);
    /* graduation du plateau */
    g.beginPath();
    for (i = 0; i <= WW; i += 11) {
      var L = (i % CELL === 0) ? 11 : 5, q0, q1;
      q0 = pr(i, -5, -1); q1 = pr(i, -5 - L, -1); g.moveTo(q0[0], q0[1]); g.lineTo(q1[0], q1[1]);
      q0 = pr(i, HH + 5, -1); q1 = pr(i, HH + 5 + L, -1); g.moveTo(q0[0], q0[1]); g.lineTo(q1[0], q1[1]);
    }
    for (i = 0; i <= HH; i += 11) {
      var L2 = (i % CELL === 0) ? 11 : 5, r0, r1;
      r0 = pr(-5, i, -1); r1 = pr(-5 - L2, i, -1); g.moveTo(r0[0], r0[1]); g.lineTo(r1[0], r1[1]);
      r0 = pr(WW + 5, i, -1); r1 = pr(WW + 5 + L2, i, -1); g.moveTo(r0[0], r0[1]); g.lineTo(r1[0], r1[1]);
    }
    g.strokeStyle = 'rgba(143,180,255,.42)'; g.lineWidth = 1; g.stroke();

    /* sol : rues, îlots, fleuve, parcs */
    poly(g, rect3(0, 0, WW, HH, 0), '#0e1c33', 'rgba(143,180,255,.5)', 1.3);
    for (i = 0; i < pads.length; i++) poly(g, rect3(pads[i][0], pads[i][1], pads[i][2], pads[i][3], 0), '#070f1d');
    for (i = 0; i < parks.length; i++) poly(g, rect3(parks[i][0], parks[i][1], parks[i][2], parks[i][3], 0), '#0b2230');
    g.fillStyle = 'rgba(96,206,176,.55)';
    for (i = 0; i < trees.length; i++) { var tp = pr(trees[i][0], trees[i][1], 0); g.beginPath(); g.arc(tp[0], tp[1], Math.max(.8, trees[i][2] * C.zoom * tp[2] * .55), 0, 7); g.fill(); }
    var rl = [], rr = [];
    for (i = 0; i <= 30; i++) { var yy = HH * i / 30, rx = riverX(yy); rl.push(pr(rx - 15, yy, 0)); rr.push(pr(rx + 15, yy, 0)); }
    poly(g, rl.concat(rr.reverse()), '#15335e');
    g.beginPath(); rl.forEach(function (q, k) { if (k) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); });
    g.strokeStyle = 'rgba(143,180,255,.55)'; g.lineWidth = 1; g.stroke();
    /* axes des rues */
    g.save(); g.setLineDash([5, 7]); g.beginPath();
    for (i = 1; i < COLS; i++) { var s0 = pr(i * CELL, 0, 0), s1_ = pr(i * CELL, HH, 0); g.moveTo(s0[0], s0[1]); g.lineTo(s1_[0], s1_[1]); }
    for (i = 1; i < ROWS; i++) { var t0 = pr(0, i * CELL, 0), t1 = pr(WW, i * CELL, 0); g.moveTo(t0[0], t0[1]); g.lineTo(t1[0], t1[1]); }
    g.strokeStyle = 'rgba(143,180,255,.2)'; g.lineWidth = 1; g.stroke(); g.restore();
    g.beginPath();
    var av = [pr(7 * CELL, 0, 0), pr(7 * CELL, HH, 0), pr(0, 5 * CELL, 0), pr(WW, 5 * CELL, 0)];
    g.moveTo(av[0][0], av[0][1]); g.lineTo(av[1][0], av[1][1]); g.moveTo(av[2][0], av[2][1]); g.lineTo(av[3][0], av[3][1]);
    g.strokeStyle = 'rgba(143,180,255,.38)'; g.lineWidth = 1.6; g.stroke();

    /* lampadaires aux carrefours */
    if (wave > 0.02) {
      g.fillStyle = 'rgba(255,214,150,' + (.7 * clamp(wave * 1.3)).toFixed(2) + ')';
      for (i = 1; i < COLS; i++) for (j = 1; j < ROWS; j++) {
        if (Math.abs(i * CELL - riverX(j * CELL)) < 34) continue;
        var lp = pr(i * CELL, j * CELL, 0); g.fillRect(lp[0] - 1, lp[1] - 1, 2.2, 2.2);
      }
    }
    /* immeubles, du plus loin au plus proche */
    for (i = 0; i < blds.length; i++) { b = blds[i]; b.key = (b.cx - C.tx) * C.sy + (b.cy - C.ty) * C.cy; }
    blds.sort(function (p, q) { return q.key - p.key; });
    var litBase = dim;
    for (i = 0; i < blds.length; i++) {
      b = blds[i];
      var lit = clamp((wave * 1.8 - b.dn) * 3) * litBase;
      var bot = [pr(b.x0, b.y0, 0), pr(b.x1, b.y0, 0), pr(b.x1, b.y1, 0), pr(b.x0, b.y1, 0)];
      var top = [pr(b.x0, b.y0, b.h), pr(b.x1, b.y0, b.h), pr(b.x1, b.y1, b.h), pr(b.x0, b.y1, b.h)];
      var fog = clamp((1 - bot[0][2]) * 2.4);
      for (j = 0; j < 4; j++) {
        var nj = nrm[j];
        if (nj[0] * C.sy + nj[1] * C.cy >= -0.03) continue;
        var j2 = (j + 1) % 4, dj = Math.max(0, nj[0] * LUM[0] + nj[1] * LUM[1]);
        var col = mix([11, 21, 40], [52, 82, 132], dj);
        col = mix(col, FOG, fog); col = [col[0] * b.tone, col[1] * b.tone, col[2] * b.tone];
        var qd = [bot[j], bot[j2], top[j2], top[j]];
        poly(g, qd, rgb(col));
        var fw = Math.hypot(qd[1][0] - qd[0][0], qd[1][1] - qd[0][1]);
        if (b.win && lit > .02 && fw > 7) {
          var rows = Math.min(6, Math.floor(b.h / 9)), hue = b.win === 1 ? [255, 214, 150] : [150, 190, 255];
          g.beginPath();
          for (var k = 1; k <= rows; k++) {
            var tt = k / (rows + 1) * .92;
            var p0 = [lerp(qd[0][0], qd[3][0], tt), lerp(qd[0][1], qd[3][1], tt)], p1 = [lerp(qd[1][0], qd[2][0], tt), lerp(qd[1][1], qd[2][1], tt)];
            g.moveTo(lerp(p0[0], p1[0], .14), lerp(p0[1], p1[1], .14)); g.lineTo(lerp(p0[0], p1[0], .86), lerp(p0[1], p1[1], .86));
          }
          g.setLineDash([Math.max(1.5, fw * .06), Math.max(2, fw * .09)]);
          g.strokeStyle = rgb(hue, .95 * lit * (1 - fog * .5)); g.lineWidth = Math.max(1.2, 1.8 * bot[0][2] * C.zoom * .5); g.stroke(); g.setLineDash([]);
        }
      }
      var tc = mix([30, 52, 90], [86, 124, 182], clamp(b.h / 80)); tc = mix(tc, FOG, fog);
      poly(g, top, rgb([tc[0] * b.tone, tc[1] * b.tone, tc[2] * b.tone]), 'rgba(170,205,255,' + (.55 - fog * .3).toFixed(2) + ')', 1);
    }

    /* l'ouverture : un écho de radar traverse la ville depuis le centre (une seule fois) */
    if (wave > 0.01 && wave < 0.99) {
      var rp = [], rad = wave * 560, ra = (1 - wave) * .9;
      for (i = 0; i < 48; i++) { var aa = i / 48 * PI * 2; rp.push(pr(WW * .5 + Math.cos(aa) * rad, HH * .46 + Math.sin(aa) * rad, 1)); }
      poly(g, rp, null, 'rgba(255,128,178,' + ra.toFixed(2) + ')', 2);
    }
    /* équerres aux coins de la carte */
    g.strokeStyle = 'rgba(232,238,252,.8)'; g.lineWidth = 1.6; g.beginPath();
    [[0, 0, 1, 1], [WW, 0, -1, 1], [WW, HH, -1, -1], [0, HH, 1, -1]].forEach(function (q) {
      var o0 = pr(q[0] + q[2] * 26, q[1], 0), o1 = pr(q[0], q[1], 0), o2 = pr(q[0], q[1] + q[3] * 26, 0);
      g.moveTo(o0[0], o0[1]); g.lineTo(o1[0], o1[1]); g.lineTo(o2[0], o2[1]);
    });
    g.stroke();

    /* points, scores, faisceaux */
    pointsDraw(g, st);
    /* bords sombres */
    var vg = g.createRadialGradient(cw * .5, ch * .55, Math.min(cw, ch) * .38, cw * .5, ch * .55, Math.max(cw, ch) * .85);
    vg.addColorStop(0, 'rgba(5,9,18,0)'); vg.addColorStop(1, 'rgba(5,9,18,.72)');
    g.fillStyle = vg; g.fillRect(0, 0, cw, ch);
  }

  var ptS = [];                                      /* place à l'écran de l'étiquette de chaque point (pour les fiches qui partent) */
  function pointsDraw(g, st) {
    var i, base = Math.max(.8, C.zoom * .5);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (i = 0; i < pts.length; i++) {
      var p = pts[i], l = st.lit[i];
      if (l <= 0.001) { ptS[i] = null; continue; }
      var roof = pr(p.x, p.y, p.z), f = roof[2], tp = st.tp[i], cr = st.carry[i], dimTop = (!p.top) ? st.dim * .62 : 0;
      var rose = p.top && tp > 0;
      var hue = rose ? [255, 128, 178] : [255, 217, 160];
      var alpha = (1 - dimTop) * (p.top ? 1 : 1);
      /* lueur de toit */
      var gr = g.createRadialGradient(roof[0], roof[1], 0, roof[0], roof[1], 34 * f * base * l + 2);
      gr.addColorStop(0, rgb(hue, .42 * l * alpha)); gr.addColorStop(1, rgb(hue, 0));
      g.fillStyle = gr; g.beginPath(); g.arc(roof[0], roof[1], 34 * f * base * l + 2, 0, 7); g.fill();
      /* anneau posé sur le toit : un éclair à l'allumage, puis un trait fixe */
      var rr = 5 + 22 * (1 - l) + 5 * l, ring = [];
      for (var k = 0; k < 28; k++) { var an = k / 28 * PI * 2; ring.push(pr(p.x + Math.cos(an) * rr, p.y + Math.sin(an) * rr, p.z + .3)); }
      poly(g, ring, null, rgb(hue, (l < 1 ? .95 * (1 - l) + .45 : .5) * alpha), 1.3);
      /* faisceau des prioritaires */
      var bh = 150 * tp * (1 - cr);
      if (bh > 1) {
        var top2 = pr(p.x, p.y, p.z + bh);
        var lg = g.createLinearGradient(roof[0], roof[1], top2[0], top2[1]);
        lg.addColorStop(0, 'rgba(255,128,178,.95)'); lg.addColorStop(1, 'rgba(255,128,178,0)');
        g.strokeStyle = lg; g.lineWidth = Math.max(2, 3 * f * base); g.beginPath(); g.moveTo(roof[0], roof[1]); g.lineTo(top2[0], top2[1]); g.stroke();
        var rg = [], r2 = 8 + 34 * tp;
        for (k = 0; k < 28; k++) { var a2 = k / 28 * PI * 2; rg.push(pr(p.x + Math.cos(a2) * r2, p.y + Math.sin(a2) * r2, p.z + .5)); }
        poly(g, rg, null, 'rgba(255,128,178,' + (.8 * (1 - tp * .6) * (1 - cr)).toFixed(2) + ')', 1.4);
      }
      /* cœur */
      g.fillStyle = rgb(rose ? [255, 190, 214] : [255, 240, 214], alpha); g.beginPath(); g.arc(roof[0], roof[1], Math.max(2.4, 3.6 * f * base * (.4 + .6 * l)), 0, 7); g.fill();
      /* étiquette de score */
      var sc = st.sc[i];
      var lab = pr(p.x, p.y, p.z + 22 + bh);
      ptS[i] = [lab[0], lab[1] - 10 * f * base];
      if (sc > .02 && cr < .5) {
        var val = Math.round(p.score * sc), fs = Math.max(9.5, 11.5 * f * base * 1.05);
        g.font = '600 ' + fs.toFixed(1) + 'px "Martian Mono",ui-monospace,Menlo,monospace';
        var tw = g.measureText(String(val)).width + 12, th = fs + 9;
        var ax = lab[0] - tw / 2, ay = lab[1] - th - 6 * f * base;
        ptS[i] = [lab[0], ay + th / 2];
        var ga = Math.min(1, sc * 3) * (1 - cr * 2) * (1 - dimTop * .8);
        g.globalAlpha = Math.max(0, ga);
        g.fillStyle = rose ? '#ff80b2' : 'rgba(8,16,30,.92)';
        g.beginPath(); g.moveTo(ax + 4, ay); g.arcTo(ax + tw, ay, ax + tw, ay + th, 4); g.arcTo(ax + tw, ay + th, ax, ay + th, 4); g.arcTo(ax, ay + th, ax, ay, 4); g.arcTo(ax, ay, ax + tw, ay, 4); g.closePath(); g.fill();
        if (!rose) { g.strokeStyle = 'rgba(143,180,255,.6)'; g.lineWidth = 1; g.stroke(); }
        g.fillStyle = rose ? '#0b0c0e' : '#e8eefc'; g.fillText(String(val), lab[0], ay + th / 2 + .5);
        /* pied de l'étiquette */
        g.strokeStyle = rose ? 'rgba(255,128,178,.9)' : 'rgba(143,180,255,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(lab[0], ay + th); g.lineTo(lab[0], ay + th + 6 * f * base); g.stroke();
        g.globalAlpha = 1;
      }
    }
    /* doublons : une seconde fiche au même endroit, comparée puis écartée */
    for (i = 0; i < dups.length; i++) {
      var d = dups[i], dl = st.lit[d.src], dd = st.dup[i];
      if (dl <= .5 || dd >= .98) continue;
      var dp = pr(d.x, d.y, d.z), df = dp[2], da = Math.min(1, (dl - .5) * 2) * (1 - sm(.62, .96, dd));
      g.globalAlpha = da;
      g.fillStyle = 'rgba(180,194,222,.9)'; g.beginPath(); g.arc(dp[0], dp[1], Math.max(2, 3 * df * base), 0, 7); g.fill();
      if (dd > .02) {
        var cs = 7 * df * base * Math.min(1, dd * 4);
        g.strokeStyle = '#ff80b2'; g.lineWidth = 2; g.beginPath(); g.moveTo(dp[0] - cs, dp[1] - cs); g.lineTo(dp[0] + cs, dp[1] + cs); g.moveTo(dp[0] + cs, dp[1] - cs); g.lineTo(dp[0] - cs, dp[1] + cs); g.stroke();
        var fs2 = Math.max(9, 9.5 * df * base * 1.1);
        g.font = '500 ' + fs2.toFixed(1) + 'px "Martian Mono",ui-monospace,Menlo,monospace';
        var lx = dp[0] + 12 * df * base, tw2 = g.measureText(VU).width + 10;
        g.fillStyle = 'rgba(8,16,30,.92)'; g.fillRect(lx, dp[1] - fs2 * .9, tw2, fs2 * 1.8);
        g.strokeStyle = 'rgba(255,128,178,.8)'; g.lineWidth = 1; g.strokeRect(lx + .5, dp[1] - fs2 * .9 + .5, tw2 - 1, fs2 * 1.8 - 1);
        g.textAlign = 'left'; g.fillStyle = '#ffd0e2'; g.fillText(VU, lx + 5, dp[1] + .5); g.textAlign = 'center';
      }
      g.globalAlpha = 1;
    }
  }

  /* ======================================================================= la page */
  var intro = { t: 1, run: false };
  function sizeCanvas(c, g, w, h) {
    var d = Math.min(window.devicePixelRatio || 1, 1.5);
    if (c.__w !== w || c.__h !== h || c.__d !== d) { c.width = Math.round(w * d); c.height = Math.round(h * d); c.__w = w; c.__h = h; c.__d = d; }
    DPR = d;
  }
  var last = { W: 0, H: 0 };
  var slotC = null, slotW = 0;

  function frame(s) {
    var rM = monde.getBoundingClientRect();
    if (rM.bottom > -20 && rM.top < s.vh + 20) monde_(s, rM);
    if (PJ.pinned) scene45(s);
  }

  function monde_(s, rM) {
    var cw = cv.clientWidth || s.vw, ch = cv.clientHeight || s.vh;
    W = cw; H = ch;
    var Y = pinned ? -rM.top / H : 0, p3 = 0, st = NUL, dim = 1;
    api.Y = Y;
    if (!pinned) root.style.setProperty('--lg-h1', s1.offsetHeight + 'px');
    sizeCanvas(cv, ctx, cw, ch);
    if (pinned) {
      p3 = clamp((Y - 4) / 3.8); api.p3 = p3;
      st = etat(p3);
      dim = 1 - .45 * sm(.0, .12, p3) * (Y > 4 ? 1 : 0);
      dim = lerp(1, .55, sm(3.2, 4.4, Y));
      /* intro : la lumière gagne la ville depuis le centre */
      var wave = intro.t;
      setCam(camera(Y, cw, ch));
      draw(ctx, cw, ch, st, wave, dim);
      dom(s, Y, p3, st, cw, ch);
    } else if (last.W !== cw || last.H !== ch || !api.drawnFlat) {
      var fc = camera(0, cw, ch); fc.sy = ch * .8;
      setCam(fc);
      draw(ctx, cw, ch, NUL, 1, 1);
      api.drawnFlat = true;
    }
    last.W = cw; last.H = ch;
  }

  function dom(s, Y, p3, st, cw, ch) {
    /* scène 1 */
    put(s1, '--s1p', seg(0, .7, Y).toFixed(3));
    /* scène 2 : les trois listes arrivent, puis se retirent */
    var p2 = clamp((Y - 1.7) / 1.3);
    put(s2txt, '--t2o', (1 - sm(3.0, 3.22, Y)).toFixed(3));
    put(num2, '--fill', p2.toFixed(3)); put(num2, '--no', (sm(1.1, 1.8, Y) * (1 - sm(2.9, 3.4, Y))).toFixed(3));
    feuilles.forEach(function (f, k) {
      put(f, '--e', sm(.04 + k * .11, .26 + k * .11, p2).toFixed(3));
    });
    if (feuillesL) put(feuillesL, '--e0', sm(.3, .45, p2).toFixed(3));
    /* scène 3 */
    put(num3, '--fill', p3.toFixed(3));
    var B6 = [0, .13, .31, .45, .61, .8, 2];
    legs.forEach(function (lg, k) {
      var a0 = B6[k], a1 = B6[k + 1];
      var ent = k === 0 ? 1 : sm(a0 + .006, a0 + .022, p3), sor = k === 5 ? 0 : sm(a1 - .022, a1 - .006, p3);
      put(lg, '--lo', (ent * (1 - sor)).toFixed(3));
      put(lg, '--ly', (ent < 1 ? (1 - ent) * 14 : -sor * 12).toFixed(1) + 'px');
    });
    put(regle, '--p', p3.toFixed(4));
    /* le tableau de suivi et les fiches qui y arrivent */
    var so = sm(3.55, 4.15, Y);
    put(suivi, '--so', (so * (1 - sm(8.05, 8.5, Y))).toFixed(3));
    if (kPts) { kPts.textContent = st.n[0]; kSc.textContent = st.n[1]; kTop.textContent = st.n[2]; }
    if (so < .999) slotC = null;
    if (so >= .999 && (!slotC || slotW !== cw)) {
      var rf = doc.getElementById('lg-fixe').getBoundingClientRect();
      slotC = slots.map(function (sl) { var r = sl.getBoundingClientRect(); return [r.left + r.width / 2 - rf.left, r.top + r.height / 2 - rf.top]; });
      slotW = cw;
    }
    fiches.forEach(function (f, n) {
      var idx = TOP[n], e = st.carry[idx], pos = ptS[idx], c = slotC && slotC[n];
      var ok = so >= .999 && pos && c;
      if (!ok || e <= 0.001) { put(f, '--fo', e >= .999 ? '1' : '0'); put(f, '--fx', '0px'); put(f, '--fy', '0px'); put(f, '--fs', '1'); put(f, '--fr', '0deg'); put(f, '--ct', '0'); return; }
      var dx = pos[0] - c[0], dy = pos[1] - c[1];
      var arc = Math.sin(e * PI) * -46;
      put(f, '--fx', (dx * (1 - e)).toFixed(1) + 'px');
      put(f, '--fy', (dy * (1 - e) + arc).toFixed(1) + 'px');
      put(f, '--fs', (.3 + .7 * e).toFixed(3));
      put(f, '--fr', ((1 - e) * (n % 2 ? 9 : -9)).toFixed(1) + 'deg');
      put(f, '--fo', Math.min(1, e * 6).toFixed(3));
      put(f, '--ct', n === 1 ? st.ct.toFixed(3) : '0');
    });
  }

  /* scène 4 : le plan se dessine ; scène 5 : voir projet.js (anneau) */
  function scene45(s) {
    var H0 = s.vh, r4 = s4.getBoundingClientRect();
    if (r4.bottom < -40 || r4.top > H0 + 40) return;
    var ent = clamp((H0 - r4.top) / H0);
    var cp = doc.getElementById('lg-echelle'), li = doc.getElementById('lg-liste'), plan = doc.getElementById('lg-plan');
    put(cp, '--cp', sm(0, .22, ent).toFixed(3)); put(cp, '--cb', seg(.05, .85, ent).toFixed(3));
    put(plan, '--e', sm(.3, .85, ent).toFixed(3));
    put(doc.getElementById('lg-calc'), '--ci', sm(.62, .92, ent).toFixed(3));
    [].slice.call(plan.querySelectorAll('.lg-et')).forEach(function (et, k) { put(et, '--ei', sm(.34 + k * .1, .6 + k * .1, ent).toFixed(3)); });
    [].slice.call(li.children).forEach(function (row, k) {
      put(row.querySelector('.lg-n'), '--fill', sm(.3 + k * .09, .55 + k * .09, ent).toFixed(3));
      put(row, '--in', sm(.16 + k * .08, .34 + k * .08, ent).toFixed(3));
    });
  }

  /* storyboard à plat : une carte fixe par étape */
  var PETAPES = [.12, .3, .43, .6, .8, 1];
  function minis_() {
    minis.forEach(function (c) {
      var w = c.clientWidth, h = c.clientHeight;
      if (!w || !h) return;
      var k = +c.getAttribute('data-etat');
      sizeCanvas(c, null, w, h);
      var g = c.getContext('2d'), narrow = w < 360;
      var el = 56 * PI / 180, zoom = Math.min(w * (narrow ? .95 : .78) / WW, h * 1.05 / (HH * Math.sin(el) + 90 * Math.cos(el)));
      setCam({ e: 56, yaw: -7, zoom: zoom, tx: WW * .5, ty: HH * .5, sx: w * .5, sy: h * .56 });
      draw(g, w, h, etat(PETAPES[k]), 1, k > 3 ? .55 : .8);
      /* à plat, la fiche prioritaire est déjà dans le tableau : on n'y dessine pas de vol */
    });
    /* retablit le contexte principal */
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
  }

  /* ======================================================================= ouverture */
  function ouvrir() {
    root.classList.remove('lg-attente');
    if (intro.t >= 1) return;
    intro.run = true;
    var t0 = performance.now();
    (function tick(now) {
      if (dead) return;
      var t = clamp((now - t0) / 1500);
      intro.t = t * t * (3 - 2 * t);
      P.refresh();
      if (t < 1) rafId = requestAnimationFrame(tick); else intro.run = false;
    })(performance.now());
  }

  /* ======================================================================= démarrage */
  function start() {
    if (pinned && !P.reduced) { root.classList.add('lg-attente'); intro.t = 0; }
    offFrame = P.on(frame);
    if (!pinned) {
      var go = function () { api.drawnFlat = false; minis_(); P.refresh(); };
      ecoute(window, 'resize', function () { go(); });
      if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { if (!dead) go(); });
      ecoute(window, 'load', go);
      minis_();
    } else {
      var rs = function () { slotC = null; };
      ecoute(window, 'resize', rs, { passive: true });
    }
    var done = false;
    function once() { if (done || dead) return; done = true; ouvrir(); }
    var prete = window.TRANSITION && window.TRANSITION.prete;
    if (pinned && !P.reduced) {
      /* le titre monte pendant le glissement (420 ms), sans attendre la fin de la transition */
      var wait = Promise.race([Promise.resolve(prete), new Promise(function (r) { timers.push(setTimeout(r, 420)); })]);
      wait.then(once, once);
      timers.push(setTimeout(once, 4500));
    } else { intro.t = 1; once(); }
  }
  start();

  /* arrêt : appelé par le nettoyage de l'effet (StrictMode, navigation) */
  return function arreter() {
    dead = true;
    if (offFrame) offFrame();
    cancelAnimationFrame(rafId);
    timers.forEach(clearTimeout);
    listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
    root.classList.remove('lg-attente');
  };
}
