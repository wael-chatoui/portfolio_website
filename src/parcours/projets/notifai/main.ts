// @ts-nocheck -- near-verbatim port of refonte/parcours/projets/notifai/notifai.js (imperative WebGL/DOM code, kept as is)
/* NOTIFAI : la pièce (SVG rastérisé une fois, éclairé par un shader), le téléphone, les scènes 1 à 5
   --------------------------------------------------------------------------
   Dépend de window.PARCOURS (socle), window.PROJET (projet) et window.TRANSITION.prete (facultatif, public/parcours/transition.js).
   Port Next.js : demarrer(P) est lancé après l'hydratation par useDemarrage ; il renvoie une fonction d'arrêt
   (React StrictMode lance l'effet deux fois en dev). Aucun texte ici : tout vient du DOM rendu par la page.
   MONDE   Scènes 1 à 3 sur une seule pièce. Y = défilement du monde en hauteurs d'écran (0 à 8,8) :
           scène 1 [0 ; 1,7]  (épinglée jusqu'à 0,7)     scène 2 [1,7 ; 4,0] (épinglée de 1,7 à 3,0)
           scène 3 [4,0 ; 8,8] (épinglée de 4,0 à 7,8).  Tout dépend de Y : aucune minuterie, sauf
           l'ouverture (1,3 s, une fois) ; aucune boucle au repos, ni hors écran.
   PIÈCE   Albédo et carte de profondeur sont deux rendus du même SVG (1600 x 1500, objets en 4 plans).
           Le shader (WebGL2) calcule : lumière du téléphone en inverse du carré, ombres douces par 12 pas vers
           la source, arêtes éclairées (gradient de profondeur), reflets du comptoir, du sol et du miroir,
           ampoules, poussière du faisceau, grain, vignette. Sans WebGL : le même albédo en canvas 2D avec
           un voile et un halo. En mouvement réduit : un seul rendu, état lilas.
   Debug   window.__nf = { Y, gl, pinned } */
export function demarrer(P) {
  var PJ = window.PROJET, doc = document, root = doc.documentElement;
  var monde = doc.getElementById('nf-monde');
  if (!P || !PJ || !monde) return undefined;
  var dead = false, offFrame = null, rafId = 0, timers = [], onLost = null, onRestored = null, glRes = [];
  var cv = doc.getElementById('nf-gl'), fixe = doc.getElementById('nf-fixe'), miroir = doc.getElementById('nf-miroir');
  var cadre = doc.getElementById('nf-cadre'), ombre = doc.getElementById('nf-ombre'), telW = doc.getElementById('nf-tel-w');
  var tel = telW.querySelector('.nf-tel-live'), cab = doc.getElementById('nf-cab'), badge = doc.getElementById('nf-badge');
  var s1 = doc.getElementById('ouverture'), s2 = doc.getElementById('besoin'), s3 = doc.getElementById('outil');
  var s2txt = s2.querySelector('.nf-s2-txt'), num2 = doc.getElementById('nf-num2'), num3 = s3.querySelector('.nf-num3');
  var legs = [].slice.call(s3.querySelectorAll('.nf-leg')), regle = doc.getElementById('nf-regle');
  var s4 = doc.getElementById('livre'), s5 = doc.getElementById('suite');
  var pinned = PJ.pinned, clamp = P.clamp, lerp = P.lerp, sm = PJ.sm, seg = PJ.seg, put = PJ.put;
  var qs = location.search;
  var api = window.__nf = { Y: 0, gl: false, pinned: pinned, frames: 0 };

  /* ======================================================================= la pièce : SVG */
  var TW = 1600, TH = 1500, OY = 450;       /* texture ; décalage vertical des coordonnées locales */
  var GLASS = [1070, 125 + OY, 360, 225];   /* verre du miroir (x, y, l, h) en pixels de texture */
  var WIN = [204, 74 + OY, 292, 332];        /* vitre de la fenêtre */
  var TOPY = [610 + OY, 770 + OY];          /* plateau du comptoir */
  var FLOORY = 700 + OY;
  var BULBS = [[1090, 114], [1170, 114], [1250, 114], [1330, 114], [1410, 114], [1059, 170], [1059, 238], [1059, 306], [1441, 170], [1441, 238], [1441, 306]]
    .map(function (b) { return [b[0], b[1] + OY]; });

  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  function roomSVG(mode) {
    var ALB = mode === 'alb', R = rng(7), o = [];
    function f(col, d) { if (ALB) return col; var v = Math.round(clamp(d, 0, 1) * 255); return 'rgb(' + v + ',' + v + ',' + v + ')'; }
    function rect(x, y, w, h, col, d, rx, extra) { o.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (rx ? ' rx="' + rx + '"' : '') + ' fill="' + f(col, d) + '"' + (extra || '') + '/>'); }
    function poly(pts, col, d, extra) { o.push('<polygon points="' + pts + '" fill="' + f(col, d) + '"' + (extra || '') + '/>'); }
    function path(dd, col, d, extra) { o.push('<path d="' + dd + '" fill="' + f(col, d) + '"' + (extra || '') + '/>'); }
    function circ(x, y, r, col, d, extra) { o.push('<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f(col, d) + '"' + (extra || '') + '/>'); }
    function ell(x, y, rx, ry, col, d, extra) { o.push('<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + f(col, d) + '"' + (extra || '') + '/>'); }
    function line(x1, y1, x2, y2, stroke, w, extra) { o.push('<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + stroke + '" stroke-width="' + w + '"' + (extra || '') + '/>'); }
    function alb(fn) { if (ALB) fn(); }

    o.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + TW + '" height="' + TH + '" viewBox="0 0 ' + TW + ' ' + TH + '">');
    if (ALB) {
      o.push('<defs>' +
        '<linearGradient id="gWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#100e26"/><stop offset=".3" stop-color="#1a1737"/><stop offset=".6" stop-color="#151230"/><stop offset="1" stop-color="#0b0a1c"/></linearGradient>' +
        '<linearGradient id="gGlassW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34407a"/><stop offset=".55" stop-color="#202653"/><stop offset="1" stop-color="#141638"/></linearGradient>' +
        '<linearGradient id="gMirror" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b2650"/><stop offset=".5" stop-color="#17143a"/><stop offset="1" stop-color="#0d0b24"/></linearGradient>' +
        '<linearGradient id="gBrass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9c7360"/><stop offset=".25" stop-color="#e6c3ac"/><stop offset=".55" stop-color="#b58a73"/><stop offset=".8" stop-color="#dcb59d"/><stop offset="1" stop-color="#a07763"/></linearGradient>' +
        '<linearGradient id="gBrassV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6c3ac"/><stop offset=".5" stop-color="#b58a73"/><stop offset="1" stop-color="#8d6551"/></linearGradient>' +
        '<linearGradient id="gVel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4b3b86"/><stop offset=".5" stop-color="#32286a"/><stop offset="1" stop-color="#1d1742"/></linearGradient>' +
        '<linearGradient id="gMetal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a5770"/><stop offset=".2" stop-color="#cfcce2"/><stop offset=".42" stop-color="#6d6a85"/><stop offset=".68" stop-color="#dedbef"/><stop offset="1" stop-color="#55526a"/></linearGradient>' +
        '<linearGradient id="gPot" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a2150"/><stop offset=".35" stop-color="#6a58b8"/><stop offset=".6" stop-color="#3a2f74"/><stop offset="1" stop-color="#1c1640"/></linearGradient>' +
        '<linearGradient id="gLeaf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1b4a47"/><stop offset=".5" stop-color="#3b8a7c"/><stop offset="1" stop-color="#173c3c"/></linearGradient>' +
        '<linearGradient id="gMarble" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8d1e6"/><stop offset=".5" stop-color="#ece8f4"/><stop offset="1" stop-color="#c4bcd6"/></linearGradient>' +
        '<linearGradient id="gPanel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#241d4a"/><stop offset="1" stop-color="#120e28"/></linearGradient>' +
        '<linearGradient id="gSheen" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset=".3" stop-color="#fff" stop-opacity=".0"/><stop offset=".72" stop-color="#fff" stop-opacity=".0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient>' +
        '<linearGradient id="gEnd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0a0914" stop-opacity=".85"/><stop offset=".45" stop-color="#0a0914" stop-opacity=".35"/><stop offset="1" stop-color="#0a0914" stop-opacity="0"/></linearGradient>' +
        '<linearGradient id="gFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".09"/><stop offset=".4" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
        '<filter id="vein" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".005 .016" numOctaves="4" seed="11"/><feColorMatrix type="matrix" values="0 0 0 0 .5  0 0 0 0 .44  0 0 0 0 .66  1 0 0 0 0"/><feComponentTransfer><feFuncA type="table" tableValues="0 0 0 0 .05 .85 .05 0 0 0 0 0"/></feComponentTransfer></filter>' +
        '<filter id="vein2" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".011 .03" numOctaves="3" seed="3"/><feColorMatrix type="matrix" values="0 0 0 0 .62  0 0 0 0 .56  0 0 0 0 .74  0 1 0 0 0"/><feComponentTransfer><feFuncA type="table" tableValues="0 0 0 .04 .5 .04 0 0 0 0 0"/></feComponentTransfer></filter>' +
        '<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="5"/><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .1 0"/></filter>' +
        '<clipPath id="cTop"><polygon points="780,610 1600,610 1600,770 740,770"/></clipPath>' +
        '<clipPath id="cBack" transform="translate(0,0)"><rect x="130" y="410" width="250" height="230" rx="70"/></clipPath>' +
        '<clipPath id="cPanel"><rect x="736" y="782" width="864" height="268"/></clipPath>' +
        '</defs>');
    }
    o.push('<g transform="translate(0,' + OY + ')">');

    /* ---- plan 0 : mur du fond ---- */
    rect(0, -OY, TW, TH, 'url(#gWall)', 0);
    alb(function () {
      for (var x = 140; x < TW; x += 220) line(x, -OY, x, 700, 'rgba(255,255,255,.035)', 2);
      rect(0, 520, TW, 180, 'rgba(0,0,0,.28)', 0);
      line(0, 520, TW, 520, 'rgba(201,160,137,.45)', 3);
      rect(0, -OY, TW, OY - 120, 'rgba(0,0,0,.26)', 0);
      line(0, -120, TW, -120, 'rgba(201,160,137,.3)', 4);
      /* deux appliques éteintes */
      [[40, 300], [1560, 300]].forEach(function (p) { rect(p[0] - 10, p[1], 20, 70, 'url(#gBrassV)', 0); ell(p[0], p[1], 22, 9, '#2c2650', 0); });
    });
    /* enseigne éteinte : un tube néon dessiné d'un trait */
    var neon = 'M450 130 C470 56 520 56 540 108 S600 168 632 100 S704 66 764 112';
    o.push('<path d="' + neon + '" fill="none" stroke="' + f('#3b3659', .12) + '" stroke-width="8" stroke-linecap="round"/>');
    alb(function () {
      o.push('<path d="' + neon + '" fill="none" stroke="#6b64a0" stroke-width="1.6" stroke-linecap="round" transform="translate(0,-2)" opacity=".6"/>');
      [[455, 132], [542, 108], [635, 100], [758, 112]].forEach(function (p) { circ(p[0], p[1] + 14, 3, '#8d6551', 0); line(p[0], p[1] + 4, p[0], p[1] + 14, '#4b3b5c', 2); });
    });

    o.push('<g transform="translate(120,0)">');
    /* ---- plan 1 : fenêtre avec store vénitien ---- */
    rect(70, 60, 320, 360, '#2a2447', .15, 4);
    rect(WIN[0], 74, WIN[2], WIN[3], 'url(#gGlassW)', .02);
    alb(function () {
      for (var i = 0; i < 16; i++) { circ(100 + R() * 260, 260 + R() * 140, 3 + R() * 6, ['#ffcf8a', '#9fb0ff', '#ff9ec7', '#b7a4ff'][i % 4], 0, ' opacity=".5"'); }
      for (var k = 0; k < 4; k++) { rect(84, 74 + k * 36, 292, 22, 'rgba(255,255,255,.035)', 0); }
    });
    for (var sl = 0; sl < 17; sl++) {
      var sy = 82 + sl * 15.5;
      rect(84, sy, 292, 11, '#2d2951', .13, 1);
      alb(function () { rect(84, sy, 292, 2, '#5a5390', 0); rect(84, sy + 9, 292, 2, 'rgba(0,0,0,.4)', 0); });
    }
    rect(78, 66, 304, 16, '#3a3361', .16, 3);
    alb(function () { line(362, 82, 362, 340, '#8d6551', 2); circ(362, 346, 5, '#c9a089', 0); });

    o.push('</g><g transform="translate(80,0)">');
    /* ---- plan 1 : étagère de 24 flacons (3 rangées de 8) ---- */
    var COL = ['#BEB0F2', '#e5a3c3', '#d9b9a2', '#EDE7DC', '#58b9a8', '#8a3b66', '#7a8cf0', '#f0c987'];
    [270, 380, 490].forEach(function (by, row) {
      for (var i = 0; i < 8; i++) {
        var x = 452 + i * 57 + (R() * 8 - 4), type = (i + row) % 3, w = 24 + R() * 8, h = 44 + R() * 22, c = COL[(i * 3 + row * 5) % COL.length];
        if (type === 1) { w = 38; h = 32 + R() * 8; }
        var y = by - h;
        if (type === 0) { /* flacon haut, bouchon sombre */
          rect(x, y + 12, w, h - 12, c, .3, 4); rect(x + w * .25, y, w * .5, 14, row % 2 ? '#1b1730' : '#c9a089', .3, 2);
        } else if (type === 1) { /* pot */
          rect(x, y + 8, w, h - 8, c, .3, 6); rect(x - 1, y, w + 2, 10, '#2a2447', .3, 3);
        } else { /* flacon rond */
          ell(x + w / 2, by - h * .36, w * .6, h * .38, c, .3); rect(x + w * .3, y, w * .4, h * .35, '#1b1730', .3, 2);
        }
        alb(function () {
          rect(x, y + 12, w, h - 12, 'url(#gSheen)', 0, 4);
          rect(x + 4, y + 16, 3, (h - 12) * .6, 'rgba(255,255,255,.55)', 0, 1.5);
        });
      }
      rect(430, by, 500, 12, 'url(#gBrass)', .3, 2);
      alb(function () { rect(430, by + 12, 500, 3, 'rgba(0,0,0,.45)', 0); rect(470, by + 12, 8, 22, '#8d6551', 0); rect(880, by + 12, 8, 22, '#8d6551', 0); });
    });

    o.push('</g>');
    /* ---- plan 2 : miroir à 11 ampoules ---- */
    rect(1048, 103, 404, 269, 'url(#gBrass)', .38, 10);
    alb(function () { o.push('<rect x="1052" y="107" width="396" height="261" rx="8" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="1.5"/>'); });
    rect(GLASS[0], 125, GLASS[2], GLASS[3], 'url(#gMirror)', .3, 3);
    alb(function () {
      poly('1120,125 1186,125 1128,350 1062,350', 'rgba(255,255,255,.055)', 0);
      poly('1230,125 1250,125 1192,350 1172,350', 'rgba(255,255,255,.045)', 0);
      /* reflet des étagères dans le verre */
      for (var r = 0; r < 3; r++) rect(1090, 170 + r * 52, 320, 4, 'rgba(201,160,137,.14)', 0);
    });
    BULBS.forEach(function (b) {
      var x = b[0], y = b[1] - OY;
      rect(x - 6, y + 6, 12, 8, '#6d5446', .4, 2);
      circ(x, y, 8.6, '#cdbfa6', .4);
      alb(function () { circ(x - 2.4, y - 3, 2.2, 'rgba(255,255,255,.7)', 0); o.push('<path d="M' + (x - 3) + ' ' + (y + 3) + ' q3 -8 6 0" fill="none" stroke="#9c8470" stroke-width="1"/>'); });
    });

    /* ---- sol : carrelage brillant en perspective ---- */
    rect(0, 700, TW, 350, '#15122c', .03);
    var ys = [700, 716, 738, 766, 802, 848, 910, 990, 1050], vpx = 800, vpy = 380;
    for (var i = 0; i < ys.length - 1; i++) {
      for (var j = -12; j < 12; j++) {
        var xa0 = vpx + j * 130 * (ys[i] - vpy) / (900 - vpy), xa1 = vpx + (j + 1) * 130 * (ys[i] - vpy) / (900 - vpy);
        var xb0 = vpx + j * 130 * (ys[i + 1] - vpy) / (900 - vpy), xb1 = vpx + (j + 1) * 130 * (ys[i + 1] - vpy) / (900 - vpy);
        poly(xa0 + ',' + ys[i] + ' ' + xa1 + ',' + ys[i] + ' ' + xb1 + ',' + ys[i + 1] + ' ' + xb0 + ',' + ys[i + 1], ((i + j) & 1) ? '#201c40' : '#12102a', .03, ALB ? ' stroke="rgba(255,255,255,.05)" stroke-width="1"' : '');
      }
    }
    alb(function () { rect(0, 700, TW, 350, 'url(#gFloor)', 0); });
    rect(0, 668, TW, 32, '#1c1938', .05);
    alb(function () { rect(0, 692, TW, 10, 'rgba(0,0,0,.45)', 0); });

    o.push('<g transform="translate(160,0)">');
    /* ---- plan 3 : fauteuil (velours, base en métal brossé) ---- */
    rect(130, 410, 250, 230, 'url(#gVel)', .6, 70);
    alb(function () {
      o.push('<rect x="130" y="410" width="250" height="230" rx="70" filter="url(#grain)" clip-path="url(#cBack)"/>');
      for (var r = 0; r < 3; r++) for (var c = 0; c < 4; c++) circ(180 + c * 50 + (r % 2) * 25, 470 + r * 50, 5, '#5a4aa0', 0, ' opacity=".7"');
      rect(150, 420, 210, 5, 'rgba(255,255,255,.12)', 0, 3);
    });
    rect(100, 540, 72, 150, 'url(#gVel)', .62, 30);
    rect(338, 540, 72, 150, 'url(#gVel)', .62, 30);
    rect(140, 600, 230, 92, 'url(#gVel)', .66, 26);
    alb(function () { rect(146, 606, 218, 10, 'rgba(255,255,255,.1)', 0, 5); rect(104, 548, 8, 120, 'rgba(255,255,255,.1)', 0, 4); rect(398, 548, 6, 120, 'rgba(0,0,0,.35)', 0, 3); });
    rect(240, 690, 30, 90, 'url(#gMetal)', .55, 4);
    [[255, 780, 128, 806], [255, 780, 382, 806], [255, 780, 192, 824], [255, 780, 320, 824], [255, 780, 255, 800]].forEach(function (l) {
      o.push('<line x1="' + l[0] + '" y1="' + l[1] + '" x2="' + l[2] + '" y2="' + l[3] + '" stroke="' + (ALB ? 'url(#gMetal)' : f('', .55)) + '" stroke-width="14" stroke-linecap="round"/>');
    });
    [[128, 812], [382, 812], [192, 830], [320, 830]].forEach(function (p) { circ(p[0], p[1], 8, '#1a1830', .55); });

    o.push('</g>');
    /* ---- plan 3 : plante dans un pot laqué ---- */
    var leaves = [[-62, .78], [-44, .95], [-28, 1.04], [-12, .9], [4, 1.06], [18, .92], [34, 1.0], [50, .86], [66, .74]];
    leaves.forEach(function (l, i) {
      o.push('<g transform="translate(694 606) rotate(' + l[0] + ') scale(' + (l[1] * .82) + ' ' + l[1] + ')">');
      path('M0 0 C20 -60 22 -140 0 -196 C-22 -140 -20 -60 0 0Z', 'url(#gLeaf)', .7);
      alb(function () { o.push('<path d="M0 -4 C2 -70 2 -130 0 -184" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.5"/>'); });
      o.push('</g>');
    });
    poly('654,612 736,612 724,700 666,700', 'url(#gPot)', .72);
    rect(648, 600, 94, 16, '#4a3c8a', .74, 6);
    alb(function () { rect(666, 622, 5, 70, 'rgba(255,255,255,.4)', 0, 2); ell(694, 604, 40, 6, '#1a1230', 0); });

    /* ---- plan 3 : comptoir en marbre veiné ---- */
    rect(780, 596, 820, 16, '#b6aec8', .45);
    poly('780,610 1600,610 1600,770 740,770', 'url(#gMarble)', .5);
    alb(function () {
      o.push('<rect x="740" y="596" width="860" height="190" filter="url(#vein)" clip-path="url(#cTop)"/>');
      o.push('<rect x="740" y="596" width="860" height="190" filter="url(#vein2)" clip-path="url(#cTop)"/>');
      poly('780,610 1600,610 1600,632 770,632', 'rgba(255,255,255,.12)', 0);
      /* bout du comptoir : la pierre s'éteint vers la gauche, un chant de laiton ferme l'angle */
      o.push('<rect x="740" y="596" width="190" height="190" fill="url(#gEnd)" clip-path="url(#cTop)"/>');
      poly('780,598 790,598 748,772 736,772', 'url(#gBrassV)', 0);
    });
    poly('740,770 1600,770 1600,784 734,784', 'url(#gBrass)', .56);
    rect(736, 784, 864, 266, 'url(#gPanel)', 1);
    alb(function () { rect(736, 784, 12, 266, 'url(#gBrassV)', 0); rect(748, 784, 30, 266, 'url(#gEnd)', 0); });
    alb(function () {
      o.push('<rect x="736" y="784" width="864" height="266" filter="url(#grain)" clip-path="url(#cPanel)"/>');
      for (var x = 752; x < TW; x += 28) { line(x, 790, x, 1050, 'rgba(0,0,0,.4)', 3); line(x + 4, 790, x + 4, 1050, 'rgba(255,255,255,.05)', 2); }
      rect(736, 1000, 864, 8, 'url(#gBrass)', 0);
      rect(736, 1008, 864, 42, 'rgba(0,0,0,.5)', 0);
    });
    /* objets posés au fond du comptoir */
    rect(822, 540, 30, 70, '#e5a3c3', .6, 5); rect(827, 526, 20, 18, '#1b1730', .6, 3);
    rect(882, 576, 58, 36, '#EDE7DC', .6, 8); rect(880, 570, 62, 12, '#c9a089', .62, 4);
    alb(function () { rect(826, 548, 3, 48, 'rgba(255,255,255,.6)', 0, 1.5); rect(886, 582, 4, 22, 'rgba(255,255,255,.5)', 0, 2); });
    o.push('</g></svg>');
    return o.join('');
  }

  /* ======================================================================= rendu */
  var W = 1, H = 1, B = 60, DPR = 1, narrow = false;
  var gl = null, prog = null, U = {}, ready = false, albC = null, occC = null, ctx2 = null;
  var intro = { t: pinned && !P.reduced ? 0 : 1, run: false, t0: 0 };
  var Rn = { lit: 0, room: 0, wave: 0, dim: 0, bulbs: new Float32Array(11), lc: [.745, .69, .95], li: .4, lx: 0, ly: 0, cam: [0, 0], T: 0, z: 1 };

  var VS = '#version 300 es\nin vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }';
  var FS = '#version 300 es\nprecision highp float;\n' +
    'uniform sampler2D uAlb; uniform sampler2D uOcc;\n' +
    'uniform vec2 uRes; uniform float uDpr; uniform vec2 uFocus; uniform float uScale; uniform vec2 uCam;\n' +
    'uniform vec2 uL; uniform vec3 uLc; uniform float uLi; uniform float uLr;\n' +
    'uniform float uRoom, uWave, uDim, uT; uniform vec3 uTung;\n' +
    'uniform vec4 uGlass; uniform vec4 uWin; uniform vec2 uTop; uniform float uFloor;\n' +
    'uniform float uBulb[11]; uniform vec2 uBulbP[11];\n' +
    'out vec4 o;\n' +
    'float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }\n' +
    'vec2 S2A(vec2 s){ return (s-uRes*.5)/uScale+uFocus; }\n' +
    'vec2 A2S(vec2 a){ return (a-uFocus)*uScale+uRes*.5; }\n' +
    'vec2 TX(vec2 a){ return a/vec2(1600.,1500.); }\n' +
    'float occ(vec2 a, float lod){ return textureLod(uOcc,TX(a),lod).r; }\n' +
    'float dustLayer(vec2 p, float scale, float seed){\n' +
    '  p.y += uT*uDpr*(seed*.6+3.); p.x += sin(uT*.05+seed)*14.*uDpr;\n' +
    '  vec2 g = p/(scale*uDpr); vec2 id = floor(g); vec2 f = fract(g);\n' +
    '  float r = hash(id+seed);\n' +
    '  vec2 pos = .5 + .32*vec2(sin(uT*(.1+r*.2)+r*40.), cos(uT*(.09+r*.17)+r*21.));\n' +
    '  float d = length(f-pos)*scale;\n' +
    '  float tw = .55+.45*sin(uT*(.4+r*.7)+r*60.);\n' +
    '  return step(.5,r)*tw*smoothstep(1.8,.2,d);\n' +
    '}\n' +
    'float box(vec2 a, vec4 r, float soft){ vec2 d = abs(a-(r.xy+r.zw*.5))-r.zw*.5; return 1.-smoothstep(-soft,soft,max(d.x,d.y)); }\n' +
    'void main(){\n' +
    '  vec2 p = vec2(gl_FragCoord.x, uRes.y*uDpr-gl_FragCoord.y)/uDpr;\n' +
    '  vec2 a0 = S2A(p);\n' +
    '  float d0 = occ(a0,0.);\n' +
    '  vec2 a = a0 + uCam*d0;\n' +
    '  float d = occ(a,.7);\n' +
    '  float S = uScale;\n' +
    '  vec3 alb = textureLod(uAlb,TX(a),(1.-d)*1.8).rgb;\n' +
    '  float e = 3.;\n' +
    '  float gx = occ(a+vec2(e,0.),1.4)-occ(a-vec2(e,0.),1.4);\n' +
    '  float gy = occ(a+vec2(0.,e),1.4)-occ(a-vec2(0.,e),1.4);\n' +
    '  vec3 n = normalize(vec3(-gx*5.,-gy*5.,1.));\n' +
    '  vec2 toL = uL-p; float dist = length(toL);\n' +
    '  vec3 ld = normalize(vec3(toL, uLr*.4));\n' +
    '  float ndl = max(dot(n,ld),0.);\n' +
    '  float q = dist/uLr;\n' +
    '  float att = 1./(1.+q*q*1.7)*(1.-smoothstep(2.4,3.8,q));\n' +
    /* ombres : 12 pas vers la source ; l'objet plus proche que le rayon masque */
    '  float sh = 1.; float dL = .55;\n' +
    '  float jit = hash(p*.73+17.3);\n' +
    '  for(int i=0;i<24;i++){\n' +
    '    float t = (float(i)+.4+.6*jit)/25.;\n' +
    '    vec2 sp = mix(p,uL,t);\n' +
    '    float so = occ(S2A(sp),2.1+t*2.6);\n' +
    '    float rd = mix(d,dL,t);\n' +
    '    sh = min(sh, 1.-.9*smoothstep(.05,.46,so-rd));\n' +
    '  }\n' +
    '  sh = .16+.84*sh;\n' +
    '  vec3 lc = uLc*uLi;\n' +
    '  vec3 col = alb*vec3(.085,.095,.18)*(.5+.5*(1.-d));\n' +
    '  col += alb*lc*att*(.28+.72*ndl)*sh*2.6;\n' +
    '  vec2 gn = vec2(gx,gy); float ge = length(gn);\n' +
    '  float rim = smoothstep(.02,.22,ge)*max(dot(-gn/(ge+1e-4), toL/(dist+1e-3)),0.)*att;\n' +
    '  col += lc*rim*.55*(.35+dot(alb,vec3(.33)))*(.4+.6*sh);\n' +
    /* fenêtre : le ciel de nuit éclaire le verre */
    '  float win = box(a,uWin,2.);\n' +
    '  col += alb*vec3(.22,.28,.55)*win*.55;\n' +
    /* la pièce s'allume : une onde part du téléphone, tungstène haut */
    '  float wv = 1.-smoothstep(uWave-.22,uWave,length((p-uL)/uRes.y));\n' +
    '  float rl = uRoom*wv;\n' +
    '  float topL = 1.-.5*smoothstep(500.,1400.,a.y);\n' +
    '  col += alb*uTung*rl*.62*topL*(.45+.55*(1.-d*.4));\n' +
    '  vec3 spec = vec3(0.);\n' +
    /* comptoir en marbre : reflet du téléphone et traînées des ampoules */
    '  float top = smoothstep(.40,.48,d)*(1.-smoothstep(.56,.62,d))*step(uTop.x,a.y)*step(a.y,uTop.y);\n' +
    '  float sx = (p.x-uL.x)/(uRes.x*.17), sy = (p.y-(uL.y+uRes.y*.07))/(uRes.y*.10);\n' +
    '  spec += lc*.42*exp(-sx*sx)*exp(-sy*sy)*top;\n' +
    '  float flo = (1.-smoothstep(.0,.12,d))*step(uFloor,a.y);\n' +
    '  float fx2 = (p.x-uL.x)/(uRes.x*.12);\n' +
    '  spec += lc*.22*exp(-fx2*fx2)*flo*exp(-max(p.y-uL.y,0.)/(uRes.y*.35));\n' +
    '  for(int i=0;i<11;i++){\n' +
    '    vec2 b = A2S(uBulbP[i]); float dd = length(p-b); float em = uBulb[i];\n' +
    '    float core = exp(-dd*dd/(2.*pow(5.*S,2.)));\n' +
    '    float gl2 = exp(-dd/(36.*S));\n' +
    '    float wide = exp(-dd/(170.*S));\n' +
    '    col += uTung*em*(core*2.6+gl2*.6+wide*.14);\n' +
    '    col += alb*uTung*em*wide*1.0;\n' +
    '    float bx = (p.x-b.x)/(22.*S);\n' +
    '    spec += uTung*em*.16*exp(-bx*bx)*(top+flo*.6)*exp(-max(p.y-b.y,0.)/(520.*S));\n' +
    '  }\n' +
    /* verre du miroir : reflets en bandes */
    '  float gm = box(a,uGlass,1.5);\n' +
    '  float stripe = smoothstep(.35,.5,fract((a.x*.6-a.y*.9)/210.))*(1.-smoothstep(.5,.62,fract((a.x*.6-a.y*.9)/210.)));\n' +
    '  spec += gm*(lc*(.05+.45*att)*(.5+stripe) + uTung*rl*.22*(.6+stripe));\n' +
    '  col += spec;\n' +
    /* halo et poussière du faisceau */
    '  float halo = exp(-dist*dist/(uLr*uLr*.2));\n' +
    '  col += lc*halo*.24;\n' +
    '  float dl = dustLayer(p,64.,1.)+dustLayer(p,120.,7.)*.8+dustLayer(p,38.,3.)*.5;\n' +
    '  col += dl*(lc*att*.85*(.35+.65*halo)+uTung*rl*.14)*.5;\n' +
    '  float luma = dot(col,vec3(.2126,.7152,.0722));\n' +
    '  float sat = .36+.64*clamp(uRoom*wv+att*uLi*1.4,0.,1.);\n' +
    '  col = mix(vec3(luma),col,sat);\n' +
    '  col *= 1.-uDim*(1.-.85*exp(-dist/(uLr*.85)));\n' +
    '  vec2 vq = (p/uRes-.5)*vec2(1.05,.95);\n' +
    '  col *= 1.-.55*dot(vq,vq)*1.4;\n' +
    '  col = 1.-exp(-col*1.4);\n' +
    '  col += (hash(gl_FragCoord.xy+floor(uT*3.))-.5)*.018;\n' +
    '  o = vec4(col,1.);\n' +
    '}';

  /* le canevas est lié à WebGL2 : getContext('2d') y renverrait null. On le remplace par un neuf (mêmes attributs, aucun écouteur n'a encore été posé). */
  function renewCanvas() {
    gl = null;
    var n = cv.cloneNode(false);
    if (cv.parentNode) cv.parentNode.replaceChild(n, cv);
    cv = n;
  }
  function initGL() {
    if (/[?&]nogl/.test(qs)) return false;
    try { gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' }); } catch (e) { gl = null; }
    if (!gl) return false;
    function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(x)); return null; } return x; }
    var v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS);
    if (!v || !f) return (renewCanvas(), false);
    prog = gl.createProgram(); gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog)); return (renewCanvas(), false); }
    gl.useProgram(prog);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ['uAlb', 'uOcc', 'uRes', 'uDpr', 'uFocus', 'uScale', 'uCam', 'uL', 'uLc', 'uLi', 'uLr', 'uRoom', 'uWave', 'uDim', 'uT', 'uTung', 'uGlass', 'uWin', 'uTop', 'uFloor', 'uBulb', 'uBulbP'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    U.uBulb = gl.getUniformLocation(prog, 'uBulb[0]'); U.uBulbP = gl.getUniformLocation(prog, 'uBulbP[0]');
    onLost = function (e) { e.preventDefault(); ready = false; };
    onRestored = function () { location.reload(); };
    cv.addEventListener('webglcontextlost', onLost);
    cv.addEventListener('webglcontextrestored', onRestored);
    glRes.push(function () { gl.deleteBuffer(buf); gl.deleteProgram(prog); gl.deleteShader(v); gl.deleteShader(f); });
    return true;
  }
  function makeTex(unit, src) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    glRes.push(function () { gl.deleteTexture(t); });
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function raster(svg, cb) {
    var im = new Image();
    im.onload = function () { if (dead) return; var c = doc.createElement('canvas'); c.width = TW; c.height = TH; c.getContext('2d').drawImage(im, 0, 0, TW, TH); cb(c); };
    im.onerror = function () { console.error('pièce : SVG non rastérisé'); };
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function build() {
    var useGL = initGL();
    api.gl = useGL;
    raster(roomSVG('alb'), function (c) {
      albC = c;
      if (!useGL) { ctx2 = cv.getContext('2d'); ready = true; P.refresh(); return; }
      raster(roomSVG('occ'), function (c2) {
        occC = c2;
        makeTex(0, albC); makeTex(1, occC);
        gl.uniform1i(U.uAlb, 0); gl.uniform1i(U.uOcc, 1);
        gl.uniform4f(U.uGlass, GLASS[0], GLASS[1], GLASS[2], GLASS[3]);
        gl.uniform4f(U.uWin, WIN[0], WIN[1], WIN[2], WIN[3]);
        gl.uniform2f(U.uTop, TOPY[0], TOPY[1]); gl.uniform1f(U.uFloor, FLOORY);
        var bp = []; BULBS.forEach(function (b) { bp.push(b[0], b[1]); });
        gl.uniform2fv(U.uBulbP, new Float32Array(bp));
        gl.uniform3f(U.uTung, 1, .66, .34);
        ready = true; P.refresh();
      });
    });
  }

  /* correspondance texture / écran (mêmes formules que dans le shader) */
  var V = { s: 1, fx: 800, fy: 700 };
  function view(z) {
    var cover = Math.max(W / TW, H / TH), s, yMT, fx;
    if (narrow) {
      s = .62 * clamp(W / 390, .9, 1.15) * z;
      yMT = B + .36 * (H - B); fx = 1250;
    } else {
      s = Math.min(W / TW * 1.25, (H - B - 8) / 660) * z;
      yMT = B + 22; fx = 1250 - (W * .76 - W / 2) / s;
    }
    s = Math.max(s, cover * z * (narrow ? 1 : 1));
    var fy = GLASS[1] - (yMT - H / 2) / s;
    fx = Math.max(W / 2 / s, Math.min(TW - W / 2 / s, fx));
    fy = Math.max(H / 2 / s, Math.min(TH - H / 2 / s, fy));
    V.s = s; V.fx = fx; V.fy = fy;
  }
  function A2S(x, y) { return [(x - V.fx) * V.s + W / 2, (y - V.fy) * V.s + H / 2]; }

  function draw() {
    if (!ready) return;
    api.frames++;
    var w = Math.max(1, Math.round(W * DPR)), h = Math.max(1, Math.round(H * DPR));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    if (gl) {
      gl.viewport(0, 0, w, h);
      gl.uniform2f(U.uRes, W, H); gl.uniform1f(U.uDpr, DPR);
      gl.uniform2f(U.uFocus, V.fx, V.fy); gl.uniform1f(U.uScale, V.s); gl.uniform2f(U.uCam, Rn.cam[0], Rn.cam[1]);
      gl.uniform2f(U.uL, Rn.lx, Rn.ly); gl.uniform3f(U.uLc, Rn.lc[0], Rn.lc[1], Rn.lc[2]); gl.uniform1f(U.uLi, Rn.li);
      gl.uniform1f(U.uLr, Math.max(340, H * .78));
      gl.uniform1f(U.uRoom, Rn.room); gl.uniform1f(U.uWave, Rn.wave); gl.uniform1f(U.uDim, Rn.dim); gl.uniform1f(U.uT, Rn.T);
      gl.uniform1fv(U.uBulb, Rn.bulbs);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else if (ctx2) {
      /* sans WebGL : l'albédo, un voile qui s'ouvre et un halo à la source */
      var c = ctx2; c.setTransform(DPR, 0, 0, DPR, 0, 0);
      c.globalCompositeOperation = 'source-over';
      c.drawImage(albC, V.fx - W / 2 / V.s, V.fy - H / 2 / V.s, W / V.s, H / V.s, 0, 0, W, H);
      var veil = clamp(.9 - Rn.li * .45 - Rn.room * .5 + Rn.dim * .35, .2, .94);
      c.fillStyle = 'rgba(10,9,20,' + veil.toFixed(3) + ')'; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'lighter';
      var R = H * .55, g = c.createRadialGradient(Rn.lx, Rn.ly, 0, Rn.lx, Rn.ly, R);
      var lc = Rn.lc.map(function (v) { return Math.round(v * 255); });
      g.addColorStop(0, 'rgba(' + lc.join(',') + ',' + (.5 * Rn.li).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + lc.join(',') + ',0)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      if (Rn.room > .01) {
        c.fillStyle = 'rgba(255,170,90,' + (.1 * Rn.room).toFixed(3) + ')'; c.fillRect(0, 0, W, H);
        for (var i = 0; i < 11; i++) {
          if (Rn.bulbs[i] < .02) continue;
          var b = A2S(BULBS[i][0], BULBS[i][1]), gg = c.createRadialGradient(b[0], b[1], 0, b[0], b[1], 60 * V.s);
          gg.addColorStop(0, 'rgba(255,190,110,' + (.8 * Rn.bulbs[i]).toFixed(3) + ')'); gg.addColorStop(1, 'rgba(255,190,110,0)');
          c.fillStyle = gg; c.fillRect(b[0] - 70 * V.s, b[1] - 70 * V.s, 140 * V.s, 140 * V.s);
        }
      }
      c.globalCompositeOperation = 'source-over';
    }
  }

  /* ======================================================================= le téléphone */
  var MS = {}, nodes = [];
  [].slice.call(tel.querySelectorAll('.ms')).forEach(function (m) {
    var k = m.getAttribute('data-k'), t = m.querySelector('.t'), full = m.querySelector('.g').textContent;
    MS[k] = { el: m, t: t, full: full, n: -1 };
  });
  var who = tel.querySelector('.ms-who'), chips = tel.querySelector('.c-chips'), chipOk = tel.querySelector('.chip-ok');
  var nts = [].slice.call(tel.querySelectorAll('.l-nots .nt')), ban = tel.querySelector('.l-ban');
  var carte = tel.querySelector('.a-carte'), ok = tel.querySelector('.a-ok');
  function typed(k, p) {
    var m = MS[k], n = Math.round(m.full.length * clamp(p));
    if (m.n === n) return;
    m.n = n; m.t.textContent = m.full.slice(0, n);
  }
  function setVars(el, o) { for (var k in o) put(el, k, typeof o[k] === 'number' ? o[k].toFixed(3) : o[k]); }

  /* état du contenu du téléphone selon Y (écrans, messages, agenda)
     Scène 3 (p3 de 0 à 1) : le téléphone reste allumé de la scène 2 à la scène 3, la notification tombe
     dès l'arrivée, la conversation s'écrit, l'agenda s'ouvre puis la pièce s'éclaire. */
  var T3 = {
    ban: [.015, .05], shake: [.01, .08], ch: [.075, .115],
    c1sh: [.1, .12], c1: [.115, .195], who: [.215, .23], n1sh: [.22, .235], n1: [.235, .335],
    chips: [.35, .37], press: [.4, .415], fill: [.415, .435], chipsOut: [.45, .465],
    c2sh: [.46, .475], c2: [.46, .485], n2sh: [.5, .515], n2: [.515, .585],
    ag: [.6, .635], card: [.64, .67], ok: [.665, .685]
  };
  function content(Y) {
    var p2 = seg(1.55, 3.0, Y), p3 = seg(4.0, 7.8, Y), i;
    var inS3 = Y >= 3.55;
    var on, vue = { lk: 1, ch: 0, ag: 0 };
    on = .8 + .2 * sm(.3, .75, Y);
    var cnt = 0;
    for (i = 0; i < nts.length; i++) {
      var nd = sm(.08 + i * .2, .2 + i * .2, p2) * (1 - sm(3.15, 3.6, Y));
      put(nts[i], '--nd', nd.toFixed(3)); if (nd > .5) cnt++;
    }
    put(ban, '--bd', (inS3 ? sm(T3.ban[0], T3.ban[1], p3) : 0).toFixed(3));
    var rz = 0;
    if (inS3) {
      /* vibration quand le message arrive, liée au défilement */
      var vb = seg(T3.shake[0], T3.shake[1], p3);
      rz = vb > 0 && vb < 1 ? Math.sin(p3 * 900) * 1.6 * (1 - vb) : 0;
      vue.ch = sm(T3.ch[0], T3.ch[1], p3); vue.ag = sm(T3.ag[0], T3.ag[1], p3);
      typed('c1', seg(T3.c1[0], T3.c1[1], p3)); setVars(MS.c1.el, { '--sh': sm(T3.c1sh[0], T3.c1sh[1], p3) });
      setVars(who, { '--sh': sm(T3.who[0], T3.who[1], p3) }); setVars(MS.n1.el, { '--sh': sm(T3.n1sh[0], T3.n1sh[1], p3) });
      typed('n1', seg(T3.n1[0], T3.n1[1], p3));
      var press = sm(T3.press[0], T3.press[1], p3) * (1 - sm(T3.press[1], T3.fill[1], p3));
      setVars(chips, { '--sh': sm(T3.chips[0], T3.chips[1], p3) * (1 - sm(T3.chipsOut[0], T3.chipsOut[1], p3)) });
      setVars(chipOk, { '--pr': 1 - .1 * press, '--pf': sm(T3.fill[0], T3.fill[1], p3) * .75 });
      setVars(MS.c2.el, { '--sh': sm(T3.c2sh[0], T3.c2sh[1], p3) }); typed('c2', seg(T3.c2[0], T3.c2[1], p3));
      setVars(MS.n2.el, { '--sh': sm(T3.n2sh[0], T3.n2sh[1], p3) }); typed('n2', seg(T3.n2[0], T3.n2[1], p3));
      setVars(carte, { '--cd': sm(T3.card[0], T3.card[1], p3) }); setVars(ok, { '--ck': sm(T3.ok[0], T3.ok[1], p3) });
    } else {
      typed('c1', 0); typed('n1', 0); typed('c2', 0); typed('n2', 0);
    }
    setVars(tel, { '--on': on, '--ch': vue.ch, '--ag': vue.ag, '--lk': vue.ch > .98 ? 0 : 1 });
    return { on: on, cnt: cnt, rz: rz, p3: p3, p2: p2, vue: vue, inS3: inS3 };
  }

  /* position du téléphone selon Y : posé à plat, puis de face à droite, puis au centre-gauche */
  function pose(Y, st) {
    var zone = H - B, sc, a, b, c;
    var scA = (narrow ? .6 : .56) * V.s / (narrow ? .62 : .88);
    var pa = A2S(1250, OY + (narrow ? 670 : 632));
    A = { x: pa[0], y: pa[1], rx: 66, rz: -14, sc: Math.min(scA, narrow ? .66 : 1) };
    if (narrow) {
      var s2 = Math.min(.94, (H - B - 50 - 215) / 520);
      b = { x: W / 2, y: B + 50 + 260 * s2, rx: 0, rz: 0, sc: s2 };
      var s3 = clamp((H - B - 58 - 196 - 16) / 520, .5, 1);
      c = { x: W / 2, y: B + 58 + 260 * s3, rx: 0, rz: 0, sc: s3 };
    } else {
      var s2d = Math.max(.6, Math.min(1.4, (zone - 80) / 520, (W - 470) / 250));
      b = { x: Math.min(W * .78, W - 125 * s2d - 30), y: B + zone / 2, rx: 0, rz: 0, sc: s2d };
      c = { x: Math.max(W * .5757, 430 + 125 * s2d + 10), y: B + zone / 2, rx: 0, rz: 0, sc: s2d };
    }
    var u1 = sm(.7, 1.7, Y), u2 = sm(3.0, 4.0, Y), r;
    if (Y < 1.7) r = { x: lerp(A.x, b.x, u1), y: lerp(A.y, b.y, u1), rx: lerp(A.rx, 0, u1), rz: lerp(A.rz, 0, u1), sc: lerp(A.sc, b.sc, u1) };
    else if (Y < 3.0) r = b;
    else r = { x: lerp(b.x, c.x, u2), y: lerp(b.y, c.y, u2), rx: 0, rz: 0, sc: lerp(b.sc, c.sc, u2) };
    r.rz += st.rz;
    return r;
  }
  var A = { x: 0, y: 0, rx: 0, rz: 0, sc: 1 };

  /* ======================================================================= image */
  var last = { W: 0, H: 0 };
  function frame(s) {
    var rM = monde.getBoundingClientRect();
    var visibleMonde = rM.bottom > -20 && rM.top < s.vh + 20;
    if (visibleMonde) monde_(s, rM);
    if (PJ.pinned) fin_(s);
  }

  function monde_(s, rM) {
    var cw = cv.clientWidth || s.vw, ch = cv.clientHeight || s.vh;
    W = cw; H = ch; B = P.barre ? P.barre.offsetHeight : 60; narrow = W < 700;
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    var Y = pinned ? -rM.top / H : 0;
    api.Y = Y;
    if (!pinned) { root.style.setProperty('--nf-h1', s1.offsetHeight + 'px'); }

    /* caméra : travelling avant sur la scène 1, retour sur la scène 3 */
    var z = pinned ? 1 + .1 * sm(0, 1.7, Y) - .1 * sm(1.7, 4.2, Y) : 1;
    Rn.z = z; view(z);
    Rn.cam = pinned ? [(Y / 8.8 - .5) * -46, 0] : [0, 0];
    Rn.T = Y * 3.2;

    if (pinned) {
      var st = content(Y), ps = pose(Y, st);
      /* téléphone (DOM) */
      var tr = 'translate3d(' + (ps.x - 125).toFixed(1) + 'px,' + (ps.y - 260).toFixed(1) + 'px,0) rotateX(' + ps.rx.toFixed(2) + 'deg) rotateZ(' + ps.rz.toFixed(2) + 'deg) scale(' + ps.sc.toFixed(4) + ')';
      put(telW, 'transform', tr);
      Rn.lx = ps.x; Rn.ly = ps.y;
      var p3 = st.p3, p2 = st.p2;
      /* lumière : lilas, puis blanc de l'agenda, puis tungstène */
      var LIL = [.745, .69, .95], WHT = [.95, .93, 1], TUN = [1, .7, .4], lc, li, glow;
      var lit = intro.t;
      lc = LIL;
      li = lerp(.42, .62, sm(0, .7, Y)); li = lerp(li, .85, sm(.7, 1.7, Y)); li = lerp(li, .95, sm(1.7, 3, Y)); li = lerp(li, .5, sm(3.05, 3.55, Y));
      if (st.inS3) {
        var chat = lerp(.5, .66, sm(.0, .12, p3)), agd = sm(.58, .68, p3);
        li = lerp(chat, 1.05, agd);
        lc = [lerp(LIL[0], WHT[0], agd), lerp(LIL[1], WHT[1], agd), lerp(LIL[2], WHT[2], agd)];
        var tg = sm(.74, .86, p3);
        lc = [lerp(lc[0], TUN[0], tg), lerp(lc[1], TUN[1], tg), lerp(lc[2], TUN[2], tg)];
        li = lerp(li, .75, tg);
      }
      Rn.lc = lc; Rn.li = li * lit;
      Rn.room = st.inS3 ? sm(.68, .82, p3) : 0;
      Rn.wave = st.inS3 ? 2.6 * seg(.68, .86, p3) : 0;
      for (var i = 0; i < 11; i++) Rn.bulbs[i] = st.inS3 ? sm(.7 + i * .011, .74 + i * .011, p3) : 0;
      Rn.dim = .62 * sm(1.0, 2.6, Y);
      if (st.inS3) Rn.dim = .62 * (1 - sm(.68, .84, p3));
      glow = clamp(Rn.li * .9, 0, 1);
      put(tel, '--glow', glow.toFixed(3)); put(tel, '--gl', Math.round(lc[0] * 255) + ',' + Math.round(lc[1] * 255) + ',' + Math.round(lc[2] * 255));

      /* éléments liés au téléphone */
      put(cab, '--cab', ((Y > 1.5 && Y < 3.6) ? sm(.02, .1, p2) * (1 - sm(3.05, 3.4, Y)) : 0).toFixed(3));
      badge.textContent = String(st.cnt);
      put(telW, '--ill', (sm(.9, 1.4, Y) * (1 - sm(7.8, 8.6, Y))).toFixed(3));
      var flat = 1 - sm(.7, 1.2, Y);
      var cf = lerp(1.9, 1, sm(0, .7, Y)), cwid = (250 * ps.sc * 1.16 + 24) * cf, chei = (520 * ps.sc * Math.cos(ps.rx * Math.PI / 180) + 60 * ps.sc + 30) * cf;
      put(cadre, 'width', cwid.toFixed(1) + 'px'); put(cadre, 'height', chei.toFixed(1) + 'px');
      put(cadre, 'transform', 'translate3d(' + (ps.x - cwid / 2).toFixed(1) + 'px,' + (ps.y - chei / 2).toFixed(1) + 'px,0)');
      put(cadre, 'opacity', (sm(.04, .22, Y) * flat * lit).toFixed(3));
      put(ombre, 'transform', 'translate3d(' + ps.x.toFixed(1) + 'px,' + (ps.y + 520 * ps.sc * .2).toFixed(1) + 'px,0) scale(' + (ps.sc * 1.2).toFixed(3) + ')');
      put(ombre, 'opacity', (flat * .85).toFixed(3));
      /* miroir d'ouverture : l'écran de la vignette s'y pose, puis s'éteint */
      if (Y < 2) {
        var m0 = A2S(GLASS[0], GLASS[1]);
        put(miroir, 'left', m0[0].toFixed(1) + 'px'); put(miroir, 'top', m0[1].toFixed(1) + 'px');
        put(miroir, 'width', (GLASS[2] * V.s).toFixed(1) + 'px'); put(miroir, 'height', (GLASS[3] * V.s).toFixed(1) + 'px');
      }
      /* scène 1 */
      put(s1, '--s1p', seg(0, .7, Y).toFixed(3));
      /* scène 2 */
      put(s2txt, '--t2o', (1 - sm(3.0, 3.22, Y)).toFixed(3));
      put(num2, '--fill', p2.toFixed(3)); put(num2, '--no', (sm(1.1, 1.8, Y) * (1 - sm(2.9, 3.4, Y))).toFixed(3));
      /* scène 3 */
      put(num3, '--fill', p3.toFixed(3));
      /* légendes : la précédente sort avant que la suivante entre (jamais deux à la fois) ; la 4e attend la fin de la réponse de Nora */
      var B6 = [0, .105, .225, .345, .595, .7, 2];
      legs.forEach(function (lg, k) {
        var a0 = B6[k], a1 = B6[k + 1];
        var ent = k === 0 ? 1 : sm(a0 + .006, a0 + .022, p3), sor = k === 5 ? 0 : sm(a1 - .022, a1 - .006, p3);
        put(lg, '--lo', (ent * (1 - sor)).toFixed(3));
        put(lg, '--ly', (ent < 1 ? (1 - ent) * 14 : -sor * 12).toFixed(1) + 'px');
      });
      put(regle, '--p', p3.toFixed(4));
      var pos = A2S(1250, 0);
    } else {
      /* à plat : un seul rendu lilas, la lumière part du téléphone statique */
      var pt = s1.querySelector('.nf-s1-plat .nf-tel'), rc = cv.getBoundingClientRect();
      if (pt) { var pr = pt.getBoundingClientRect(); Rn.lx = pr.left + pr.width / 2 - rc.left; Rn.ly = pr.top + pr.height / 2 - rc.top; }
      else { Rn.lx = W * .7; Rn.ly = H * .6; }
      Rn.lc = [.745, .69, .95]; Rn.li = .6; Rn.room = 0; Rn.wave = 0; Rn.dim = .1; Rn.cam = [0, 0]; Rn.T = 2;
    }
    if (pinned || last.W !== W || last.H !== H || !api.drawnFlat) { draw(); if (!pinned && ready) api.drawnFlat = true; }
    last.W = W; last.H = H;
    if (pinned) scene45(s);
  }

  /* scène 4 : l'épure se remplit de la capture ; scène 5 : voir projet.js (anneau) */
  function scene45(s) {
    var H0 = s.vh, r4 = s4.getBoundingClientRect();
    if (r4.bottom < -40 || r4.top > H0 + 40) return;
    var ent = clamp((H0 - r4.top) / H0);
    var ec = doc.getElementById('nf-ecrans'), bur = doc.getElementById('nf-bur'), mob = doc.getElementById('nf-mob'), cp = doc.getElementById('nf-coupe'), li = doc.getElementById('nf-liste');
    put(cp, '--cp', sm(0, .22, ent).toFixed(3)); put(cp, '--cb', seg(.05, .8, ent).toFixed(3));
    var r = sm(.38, .92, ent);
    put(bur, '--e', sm(.12, .5, ent).toFixed(3)); put(bur, '--r', r.toFixed(3));
    put(bur.querySelector('.nf-balai'), '--bo', (r > .01 && r < .99 ? 1 : 0));
    put(mob, '--mr', sm(.7, 1, ent).toFixed(3));
    put(doc.getElementById('nf-bur2'), '--par', ((clamp((H0 - r4.top) / (H0 + r4.height)) - .5) * -60).toFixed(1) + 'px');
    [].slice.call(li.children).forEach(function (row, k) {
      put(row.querySelector('.nf-n'), '--fill', sm(.3 + k * .09, .55 + k * .09, ent).toFixed(3));
      put(row, '--in', sm(.16 + k * .08, .34 + k * .08, ent).toFixed(3));
    });
  }
  function fin_() {}

  /* ======================================================================= ouverture */
  function ouvrir() {
    root.classList.remove('nf-attente');
    miroir.classList.remove('is-on');
    if (intro.t >= 1) return;
    intro.run = true; intro.t0 = performance.now();
    (function tick(now) {
      if (dead) return;
      var t = clamp((now - intro.t0) / 1300);
      intro.t = t * t * (3 - 2 * t);
      P.refresh();
      if (t < 1) rafId = requestAnimationFrame(tick); else intro.run = false;
    })(performance.now());
  }

  /* ======================================================================= démarrage */
  function start() {
    /* arrivée depuis l'accueil (/) : l'écran de la vignette se pose sur le miroir */
    var venue = /^\/?(#.*)?$/.test(doc.referrer.replace(location.origin, '').split('?')[0]) && doc.referrer.indexOf(location.origin) === 0;
    if (pinned && !P.reduced) {
      root.classList.add('nf-attente');
      if (venue) miroir.classList.add('is-on');
      intro.t = 0;
    }
    build();
    offFrame = P.on(frame);
    var go = false;
    function once() { if (go || dead) return; go = true; ouvrir(); }
    var prete = window.TRANSITION && window.TRANSITION.prete;
    if (pinned && !P.reduced) {
      /* le titre monte pendant le glissement (420 ms), sans attendre la fin de la transition */
      var wait = Promise.race([Promise.resolve(prete), new Promise(function (r) { timers.push(setTimeout(r, 420)); })]);
      /* ne démarre pas sans la pièce : texture prête ou 2,5 s au plus */
      var t0 = performance.now();
      (function att() { if (dead) return; if (ready || performance.now() - t0 > 2500) wait.then(once, once); else rafId = requestAnimationFrame(att); })();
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
    if (cv) { if (onLost) cv.removeEventListener('webglcontextlost', onLost); if (onRestored) cv.removeEventListener('webglcontextrestored', onRestored); }
    glRes.forEach(function (fn) { fn(); });
    root.classList.remove('nf-attente');
    if (miroir) miroir.classList.remove('is-on');
  };
}
