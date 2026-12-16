// @ts-nocheck -- imperative canvas code in the style of the other effect modules of the home
/* LIGNES : le moteur de dessin de l'arrivée (effets/arrivee.ts, effets/porte.ts).
   Toujours les mêmes 64 lignes : contour du portrait, horloge, rosace de billet, lignes droites, puis trois traits.
   peint(A, o) redessine toute l'affiche à partir du seul état o : rien n'est gardé d'une image à l'autre.

   A = affiche(el)  un bloc .arr-a (épinglé) ou .arr-p (affiche seule) et son canvas ; cadre(A) relit ses mesures au repos
   o : w, h   taille actuelle           e    ouverture (0 à 1, les lignes partent du portrait)
       a1     portrait vers horloge     g    tracé du cadran         z   taille des aiguilles
       b      temps rendu (en tours)    ex   la part rendue sort du cadran, jusqu'aux bords
       m      l'horloge roule jusqu'au milieu
       a2     rosace vers lignes droites   F   montée du violet   P   place faite à la question   R   réduction à trois
       r      entrée dans l'écran de la pièce   t   rotation de la rosace   haut   hauteur de barre où les lignes s'effacent */

import ECHO from './contour.json';   /* contour du portrait, élargi de s : centre c, crans s, rayons r[s][angle] */

export function clamp(x, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return x < a ? a : x > b ? b : x; }
export function mix(a, b, t) { return a + (b - a) * t; }
export function part(a, b, x) { return clamp((x - a) / (b - a)); }
export function sm(a, b, x) { x = part(a, b, x); return x * x * (3 - 2 * x); }

var K = 64, TAU = Math.PI * 2, ENCRE = '#0b0c0e';
export var ORANGE = ['#ff5b1f', '#e0430a'], JAUNE = ['#ffc21a', '#e39200'], VERT = ['#b4e3c8', '#2f9c6c'], VIOLET = ['#b9a9ff', '#6448dc'];
/* la rosace : quatre couronnes de seize lignes [rayon, amplitude, nombre d'ondes], qui tournent en sens contraires */
var COUR = [[.268, .062, 10], [.42, .085, 16], [.62, .11, 24], [.86, .135, 32]], SENS = [1, -1, 1, -1];
var NP = [260, 380, 520, 680], ND = [480, 460, 520, 680];   /* points par ligne : contour, puis rosace */

/* tables calculées une seule fois, au premier dessin */
var TAB = null, RE = [], BRUIT = [];
function ecart(k) { return .016 + k * .0135 + k * k * .00017; }
function rayon(s, v) {
  var S = ECHO.s, i = 0, p = v * 240, j = Math.min(239, p | 0), f = p - j;
  while (i < S.length - 2 && S[i + 1] < s) i++;
  return mix(mix(ECHO.r[i][j], ECHO.r[i][j + 1], f), mix(ECHO.r[i + 1][j], ECHO.r[i + 1][j + 1], f), (s - S[i]) / (S[i + 1] - S[i]));
}
function tables() {
  if (TAB) return;
  TAB = NP.map(function (n) {
    var t = { n: n, s: new Float64Array(n + 1), c: new Float64Array(n + 1), es: new Float64Array(n + 1), ec: new Float64Array(n + 1) };
    for (var j = 0; j <= n; j++) { var v = j / n, f = v * TAU, e = (9 + 342 * v) * Math.PI / 180; t.s[j] = Math.sin(f); t.c[j] = Math.cos(f); t.es[j] = Math.sin(e); t.ec[j] = Math.cos(e); }
    return t;
  });
  for (var k = 0; k < K; k++) {
    var n = NP[k >> 4], r = new Float64Array(n + 1);
    for (var j = 0; j <= n; j++) r[j] = rayon(ecart(k), j / n);
    RE.push(r); BRUIT.push(.6 * Math.sin(k * .37 + 1.2) + .4 * Math.sin(k * 1.71));
  }
}

/* ---------------------------------------------------------------- découpes (clip-path) */
function px(p) { return p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px'; }
/** L'affiche s'efface bande par bande, de droite à gauche, quand l'écran de la pièce montre le premier site. */
export function bandes(F, w, h) {
  tables();
  var o = [[w, 0]], k, a;
  for (k = 0; k < K; k++) { a = clamp(F * 1.24 - .12 + .12 * BRUIT[k]) * w; o.push([a, h * k / K], [a, h * (k + 1) / K]); }
  o.push([w, h]);
  return 'polygon(' + o.map(px).join(',') + ')';
}
/** Tout sauf le secteur pts : l'aiguille efface la phrase en passant. */
export function trou(pts, w, h) { return 'polygon(evenodd,' + [[0, 0], [w, 0], [w, h], [0, h], [0, 0]].concat(pts, [pts[0], [0, 0]]).map(px).join(',') + ')'; }

/* ---------------------------------------------------------------- affiche */
export function affiche(el, cv) { return { el: el, cv: cv, x: cv.getContext('2d'), W: 0, H: 0, tel: false, bas: 0, q: 1 }; }
/** Taille, netteté et repères, mesurés quand l'affiche est au repos. A.bas : barre d'adresse du téléphone, A.q : finesse du dessin. */
export function cadre(A) {
  var el = A.el, W = A.W = el.clientWidth, H = A.H = el.clientHeight, q = function (s) { return el.querySelector(s); };
  var m = q('.arr-img'), ph = q('.arr-temps .arr-gros'), g = q('.arr-ia .g'), d = q('.arr-ia .d');
  A.d = Math.min(2, window.devicePixelRatio || 1) * A.q;
  A.cv.width = Math.round(W * A.d); A.cv.height = Math.round(H * A.d); A.cv.style.width = W + 'px'; A.cv.style.height = H + 'px';
  A.u = unite(A, W, H);
  A.mw = m ? m.offsetWidth : 0; A.my = m ? m.offsetTop : 0;      /* portrait */
  A.py = ph ? ph.offsetTop / H : .5;                              /* haut de la phrase du temps */
  A.gl = A.gh = 0; A.gb = .3; A.dt = .7;                          /* question et réponse sur l'IA */
  if (g) { A.gl = g.offsetWidth / A.u; A.gh = g.offsetHeight / A.u; A.gb = (g.offsetTop + g.offsetHeight) / H; A.dt = d.offsetTop / H; }
}
function unite(A, w, h) { return A.tel ? Math.min(w * .0256, (h - A.bas * h / A.H) * .0119) : Math.min(w / 100, h / 62.5); }

/** Centre et rayon de l'horloge : à droite de la phrase, au-dessus d'elle sur un écran haut ; m la fait rouler jusqu'au milieu. */
export function horloge(A, w, h, m) {
  var u = unite(A, w, h), x = w - Math.min(w * .034, 56) - u * 20.4, y = h * .53, r = u * 16.6, bas = A.py * h;
  if (A.tel) { r = Math.min(w * .345, (bas - 58) * .5 / 1.3); x = w / 2; y = 58 + (bas - 58) * .5; }
  x = mix(x, w / 2, m); y = mix(y, h * (A.tel ? .5 : .52), m);
  return { x: x, y: y, r: r, loin: Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) };
}
/** La part de temps rendue : depuis midi, en sens inverse des aiguilles. */
export function secteur(o, c) {
  var p = [[c.x, c.y]], n = Math.max(2, Math.ceil(o.b * 90)), rho = mix(c.r, c.loin * 1.06, o.ex * o.ex), j, an;
  for (j = 0; j <= n; j++) { an = -o.b * TAU * j / n; p.push([c.x + Math.sin(an) * rho, c.y - Math.cos(an) * rho]); }
  return p;
}

/* état de chaque affiche quand elle est seule : version sans mouvement, écran du téléphone */
var FINI = { e: 1, a1: 1, g: 1, b: 1, ex: 1, m: 1, z: 0, a2: 0, F: 0, P: 0, R: 0, r: 0, t: 0, haut: 0 };
function pose(o) { return Object.assign({}, FINI, o); }
export var POSES = {
  moi: pose({ a1: 0, g: 0, b: 0, ex: 0, m: 0, haut: 60 }),
  temps: pose({ b: .2, ex: 0, m: 0, z: 1 }),
  argent: pose({}),
  ia: pose({ a2: 1, F: 1, P: 1, R: 1 })
};

export function peint(A, o) {
  tables();
  var x = A.x, w = o.w, h = o.h, u = unite(A, w, h), tel = A.tel, c0 = horloge(A, w, h, o.m), cx = c0.x, cy = c0.y, rd = c0.r, loin = c0.loin;
  var R = Math.max(54 * u * (tel ? .98 : 1), loin / (tel ? 1.12 : 1.02));   /* la rosace déborde toujours de l'affiche */
  var t = sm(0, 1, o.a1), f = o.a1 <= 0 ? -1 : 66 * Math.pow(part(.15, 1, o.a1), 1.6), gx = (w - A.mw) / 2, gy = A.my, mw = A.mw, L;
  x.setTransform(A.d, 0, 0, A.d, 0, 0); x.lineJoin = 'round';
  x.lineWidth = Math.max(.5, u * mix(mix(.125, .09, t), .115, sm(0, 1, o.a2)));

  function encre(c) {   /* sous la barre, les lignes s'effacent pour laisser lire le menu */
    var b = o.haut; if (!(b > 1)) return c;
    var e = x.createLinearGradient(0, 0, 0, h); e.addColorStop(0, c + '26'); e.addColorStop(clamp(b / h), c + '26'); e.addColorStop(clamp(b * 1.8 / h), c); return e;
  }
  function fond(c) { x.fillStyle = c; x.fillRect(0, 0, w, h); }
  function tout(l) { l.forEach(function (p) { x.stroke(p); }); }
  function lignes(fn, de, a) { var l = [], k; for (k = de; k < a; k++) l.push(fn(k)); return l; }
  function dans(pts, c, l) {   /* une couleur et ses lignes, à l'intérieur d'une forme */
    x.save(); x.beginPath(); pts.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath(); x.clip();
    fond(c[0]); x.strokeStyle = encre(c[1]); tout(l); x.restore();
  }

  /* ---- 1 et 2 : du contour du portrait aux cercles de l'horloge ---- */
  function cercle(k) { var q = k / (K - 1), r0 = rd * 1.36; return r0 + (loin * 1.02 - r0) * (q * .66 + q * q * .34); }
  function contour(k) {
    var b = TAB[k >> 4], re = RE[k], rr = cercle(k), s = o.e < 1 ? ecart(k * o.e) : 0, P = new Path2D(), j, e, X, Y;
    for (j = 0; j <= b.n; j++) {
      e = s ? rayon(s, j / b.n) : re[j];
      X = gx + mw * (ECHO.c[0] - b.es[j] * e); Y = gy + mw * (ECHO.c[1] + b.ec[j] * e);
      X += (cx - b.s[j] * rr - X) * t; Y += (cy + b.c[j] * rr - Y) * t;
      if (j) P.lineTo(X, Y); else P.moveTo(X, Y);
    }
    return P;
  }
  function lieu(k, v) {
    var fi = v * TAU, rr = cercle(k), e = rayon(ecart(k), v), th = (9 + 342 * v) * Math.PI / 180;
    return [mix(gx + mw * (ECHO.c[0] - Math.sin(th) * e), cx - Math.sin(fi) * rr, t), mix(gy + mw * (ECHO.c[1] + Math.cos(th) * e), cy + Math.cos(fi) * rr, t)];
  }
  function bord(f) {   /* la ligne qui porte la couleur ; au-delà de la dernière, elle s'élargit jusqu'aux coins */
    var i = Math.min(K - 1, Math.floor(f)), i2 = Math.min(K - 1, i + 1), fr = clamp(f - i), large = 1 + Math.max(0, f - 63) * .42, p = [], N = 360, a, b;
    for (var j = 0; j < N; j++) { a = lieu(i, j / N); b = lieu(i2, j / N); p.push([cx + (mix(a[0], b[0], fr) - cx) * large, cy + (mix(a[1], b[1], fr) - cy) * large]); }
    return p;
  }
  function graduations() {
    var fins = new Path2D(), gros = new Path2D(), i, z, an, S, C, r1, P;
    for (i = 0; i < 60; i++) {
      z = clamp(o.g * 1.5 - i / 60 * .9 - .1, 0, .5) * 2; if (z <= 0) continue;   /* tracées une à une, dans le sens de l'aiguille */
      an = i * TAU / 60; S = Math.sin(an); C = Math.cos(an); r1 = rd * (1.03 + (i % 5 ? .07 : .17) * z); P = i % 5 ? fins : gros;
      P.moveTo(cx + S * rd * 1.03, cy - C * rd * 1.03); P.lineTo(cx + S * r1, cy - C * r1);
    }
    x.strokeStyle = ENCRE; x.lineWidth = rd * .018; x.stroke(fins); x.lineWidth = rd * .052; x.stroke(gros);
  }
  function aiguilles() {
    if (!(o.z > 0)) return;
    x.strokeStyle = x.fillStyle = ENCRE; x.lineCap = 'butt';
    [[.35 * TAU - o.b * TAU / 12, .52, .085], [-o.b * TAU - (1 - o.g) * TAU * .9, .9, .05]].forEach(function (n) {
      var S = Math.sin(n[0]), C = Math.cos(n[0]), l = rd * n[1] * o.z, q = rd * .14 * o.z;
      x.lineWidth = rd * n[2]; x.beginPath(); x.moveTo(cx - S * q, cy + C * q); x.lineTo(cx + S * l, cy - C * l); x.stroke();
    });
    x.beginPath(); x.arc(cx, cy, rd * .07 * o.z, 0, TAU); x.fill();
  }

  /* ---- 4 : les lignes droites s'écartent autour de la question, puis se resserrent en trois ---- */
  var pd = Math.min(w * .034, 56), L0 = 0, L1 = h, sortie = h * .52 + u * 1.2, ec = u * 1.25, q0 = .33, q1 = .62, gauche = pd + u * 1.4, droite = gauche + A.gl * u, demi = A.gh * u * .5 + u * 1.1;
  if (tel) { var l = o.r; L0 = mix(A.gb * h + u * 2.4, 0, l); L1 = mix(A.dt * h - u * 9, h, l); sortie = mix(A.dt * h - u * 3.4, h * .5, l); ec = mix(u * 1.5, w * .0125, l); q0 = mix(.16, .33, l); q1 = mix(.86, .62, l); }
  else { q0 = Math.max(q0, (droite - u * .6) / w); q1 = q0 + .29; }
  function place(i, X, y) {
    if (!tel && o.P > 0) {
      var d = y - h * .5, e = sm(gauche - u * 9, gauche + u, X) * (1 - sm(droite - u * 2, droite + u * 9, X)), H2 = demi * e * o.P;
      if (H2 > 0) y = h * .5 + (d < 0 ? -1 : 1) * Math.sqrt(d * d + H2 * H2 * 1.15);
    }
    if (o.R <= 0) return y;
    var y0 = (i + .5) / K, b = Math.min(2, Math.floor(y0 * 3));
    return mix(y, sortie + (b - 1) * ec + (y0 * 3 - b - .5) * ec * .36, sm(q0, q1, X / w) * o.R);
  }
  /* ---- 3 : la rosace ; avec T, chaque couronne s'ouvre par le bas et s'aplatit, sans croiser les autres ---- */
  var T = o.a2, ouv = Math.max(.002, 1 - sm(0, .8, T)), onde = 1 - sm(0, .62, T), etale = sm(.08, .7, T), fin = sm(.2, 1, T);
  function deroule(k) {
    var i = K - 1 - k, g = k >> 4, c = COUR[g], N = T >= 1 ? 200 : ND[g], P = new Path2D(), j, v, X, y, ys = mix(L0, L1, (i + .5) / K), R0 = R * c[0] + ((k & 15) - 7.5) * h / K * etale;
    var tour = T > 0 ? Math.max(1, 1.7 * w / (TAU * R * c[0])) : 1, ph = (k & 15) / 16 * TAU + o.t * SENS[g];
    for (j = 0; j <= N; j++) {
      v = j / N; X = (-.02 + 1.04 * v) * w; y = ys;
      if (T < 1) {
        var th = (v - .5) * TAU * tour, fi = th * ouv, S = Math.sin(fi), C = Math.cos(fi), w2 = onde > 0 ? R * c[1] * onde * Math.sin(c[2] * th + ph) : 0;
        var ax = cx + S / ouv * R0 + S * w2, ay = cy - R0 + (1 - C) / ouv * R0 - C * w2;
        X = ax + (X - ax) * fin; y = ay + (y - ay) * fin;
      }
      y = place(i, X, y);
      if (j) P.lineTo(X, y); else P.moveTo(X, y);
    }
    return P;
  }
  function fleur(f) {   /* la couleur suivante naît au centre et pousse de ligne en ligne */
    var i = clamp(Math.floor(f), 0, K - 1), i2 = Math.min(K - 1, i + 1), fr = clamp(f - i), z = clamp(1 + f) * (1 + Math.max(0, f - 63) * .42), p = [], N = 480;
    function ray(k, fi) { var c = COUR[k >> 4]; return R * (c[0] + c[1] * Math.sin(c[2] * fi + (k & 15) / 16 * TAU + o.t * SENS[k >> 4])); }
    for (var j = 0; j < N; j++) { var fi = j / N * TAU, rr = mix(ray(i, fi), ray(i2, fi), fr) * z; p.push([cx - Math.sin(fi) * rr, cy + Math.cos(fi) * rr]); }
    return p;
  }

  /* ---- l'image ---- */
  if (o.b < 1) {
    var trait = x.lineWidth;
    if (o.a1 >= 1) {
      fond(JAUNE[0]); x.strokeStyle = encre(JAUNE[1]);
      tout(lignes(function (k) { var P = new Path2D(); P.arc(cx, cy, cercle(k), 0, TAU); return P; }, 0, K));
    } else {
      L = lignes(contour, 0, K); fond(ORANGE[0]); x.strokeStyle = encre(ORANGE[1]); tout(L.slice(f > 0 ? Math.min(48, (f >> 4) << 4) : 0));
      if (f > 0) dans(bord(f), JAUNE, L.slice(0, Math.min(K, ((f >> 4) + 1) << 4)));
    }
    if (o.g > 0) { graduations(); x.lineWidth = trait; if (o.b > 0) dans(secteur(o, c0), VERT, lignes(deroule, 0, K)); aiguilles(); }
    return;
  }
  L = lignes(deroule, 0, K);
  if (o.F >= 1) { fond(VIOLET[0]); x.strokeStyle = encre(VIOLET[1]); tout(L); }
  else { fond(VERT[0]); x.strokeStyle = encre(VERT[1]); tout(L); if (o.F > 0) dans(fleur(-1 + 67 * Math.pow(o.F, 1.25)), VIOLET, L); }
}
