// @ts-nocheck -- near-verbatim port of refonte/parcours/projets/nikolife/nikolife.js (imperative WebGL/DOM code, kept as is)
/* NIKO’ LIFE RENT : le garage (décor dessiné une fois, éclairé par un shader), la flotte, les scènes 1 à 5
   --------------------------------------------------------------------------
   Dépend de window.PARCOURS (socle), window.PROJET (projet) et window.TRANSITION.prete (facultatif, public/parcours/transition.js).
   Port : demarrer(P, flotte) est lancé après l'hydratation par useDemarrage ; il renvoie une fonction d'arrêt
   (l'effet peut être lancé deux fois en dev). Les noms de véhicules viennent des messages (paramètre flotte).
   MONDE   Scènes 1 à 3 dans un seul garage. Y = défilement du monde en hauteurs d'écran.
           Scène 1 : phares allumés une fois à l'arrivée (1,3 s), puis la voiture sort à droite.
           Scène 2 : une voiture entre par la gauche ; le bord de son faisceau allume les trois verbes (--rv).
           Scène 3 : plafonnier et néon s'allument, la flotte passe, un véhicule est choisi, sa fiche, le message
           WhatsApp, puis la porte s'ouvre sur le jour. Tout dépend de Y : aucune minuterie, aucune boucle,
           sauf l'allumage des phares à l'arrivée (finie, une seule fois).
   IMAGE   Décor (mur, porte, accessoires), émissif (néon, ampoule), sol peint vu de dessus et sept silhouettes de
           voitures (les mêmes SVG que ceux de la page) sont rastérisés une fois. Le shader (WebGL2) calcule : mur et sol
           éclairés (ambiance, faisceaux des phares, plafonnier, néon, jour par la porte), sol mouillé (flaques,
           ondulation, reflets du mur et des voitures avec flou croissant, Fresnel), halos, éclats et brume des phares,
           poussière dans le cône du plafonnier, grain, vignette. Sans WebGL : le même décor en canvas 2D, un seul rendu.
           En mouvement réduit : un seul rendu, phares allumés.
   Debug   window.__nk = { Y, gl, pinned, frames } ; ?nogl force le canvas 2D */
export function demarrer(P, flotte) {
  var PJ = window.PROJET, doc = document, root = doc.documentElement;
  var monde = doc.getElementById('nk-monde');
  if (!P || !PJ || !monde) return undefined;
  var dead = false, offFrame = null, rafId = 0, timers = [], onLost = null, onRestored = null, glRes = [];
  var cv = doc.getElementById('nk-gl'), fixe = doc.getElementById('nk-fixe');
  var s1 = doc.getElementById('ouverture'), s2 = doc.getElementById('besoin'), s3 = doc.getElementById('outil');
  var s4 = doc.getElementById('livre');
  var ecran = doc.getElementById('nk-ecran'), s2txt = doc.getElementById('nk-s2-txt');
  var legs = [].slice.call(s3.querySelectorAll('.nk-leg')), regle = doc.getElementById('nk-regle');
  var etiq = doc.getElementById('nk-etiq'), etiqT = doc.getElementById('nk-etiq-t'), ill3 = doc.getElementById('nk-ill3');
  var fiche = doc.getElementById('nk-fiche'), bulle = doc.getElementById('nk-bulle'), bT = doc.getElementById('nk-b-t'), bBtn = doc.getElementById('nk-b-btn');
  var pinned = PJ.pinned, clamp = P.clamp, lerp = P.lerp, sm = PJ.sm, seg = PJ.seg, put = PJ.put;
  var qs = location.search;
  var api = window.__nk = { Y: 0, gl: false, pinned: pinned, frames: 0 };

  /* la flotte (noms et boîtes : page Tarifs du site public) */
  var FLOTTE = flotte;
  var CHOISI = 5;

  /* ======================================================================= décor */
  var TW = 1920, TH = 1080, JUNC = 640;                       /* texture du mur ; hauteur du pied de mur */
  var DOOR = [520, 150, 880, 490];                            /* porte roulante (x, y, l, h) */
  var LAMP = [960, 268];                                      /* ampoule du plafonnier (texture) */
  var KEY = [1640, 300];                                      /* centre du néon en forme de clé (texture) */
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function mk(w, h) { var c = doc.createElement('canvas'); c.width = w; c.height = h; return c; }

  function drawWall() {
    var c = mk(TW, TH), x = c.getContext('2d'), R = rng(11), i, j;
    /* mur : parpaings peints, lisse en bas */
    var g = x.createLinearGradient(0, 0, 0, JUNC);
    g.addColorStop(0, '#0d1424'); g.addColorStop(.3, '#1a2539'); g.addColorStop(1, '#202d45');
    x.fillStyle = g; x.fillRect(0, 0, TW, TH);
    x.fillStyle = '#0a0f1b'; x.fillRect(0, JUNC, TW, TH - JUNC);
    x.save(); x.beginPath(); x.rect(0, 0, TW, JUNC); x.clip();
    for (j = 0; j < 9; j++) {
      var yy = 60 + j * 72;
      x.fillStyle = 'rgba(6,9,16,.55)'; x.fillRect(0, yy, TW, 3);
      x.fillStyle = 'rgba(255,255,255,.035)'; x.fillRect(0, yy + 3, TW, 2);
      for (i = -1; i < 14; i++) { var xx = i * 160 + (j % 2) * 80; x.fillStyle = 'rgba(6,9,16,.5)'; x.fillRect(xx, yy, 3, 72); }
    }
    for (i = 0; i < 2600; i++) { x.fillStyle = 'rgba(' + (R() < .5 ? '255,255,255' : '0,0,0') + ',' + (.02 + R() * .05).toFixed(3) + ')'; x.fillRect(R() * TW, R() * JUNC, 2 + R() * 6, 2 + R() * 3); }
    x.restore();
    /* plinthe peinte : bande verte du site, filet or */
    x.fillStyle = '#10382a'; x.fillRect(0, 548, TW, 92);
    x.fillStyle = '#1b8f37'; x.fillRect(0, 540, TW, 8);
    x.fillStyle = '#d4a017'; x.fillRect(0, 548, TW, 3);
    x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(0, 630, TW, 10);
    /* plafond, chemin de câbles, tubes éteints */
    var gc = x.createLinearGradient(0, 0, 0, 120); gc.addColorStop(0, '#05080f'); gc.addColorStop(1, 'rgba(5,8,15,0)');
    x.fillStyle = gc; x.fillRect(0, 0, TW, 120);
    x.fillStyle = '#26324a'; x.fillRect(0, 62, TW, 14); x.fillStyle = '#3a4965'; x.fillRect(0, 62, TW, 3); x.fillStyle = '#0a0f1b'; x.fillRect(0, 76, TW, 4);
    for (i = 0; i < 16; i++) { x.fillStyle = '#18213a'; x.fillRect(60 + i * 120, 62, 4, 14); }
    [[250, 640], [1280, 1670]].forEach(function (t) { x.fillStyle = '#1b2640'; x.fillRect(t[0], 108, t[1] - t[0], 14); x.fillStyle = '#6c7893'; x.fillRect(t[0] + 6, 112, t[1] - t[0] - 12, 6); });
    /* câble et plafonnier (éteint) */
    x.fillStyle = '#05080f'; x.fillRect(LAMP[0] - 2, 70, 4, 130);
    x.fillStyle = '#16203a'; x.beginPath(); x.moveTo(LAMP[0] - 26, 200); x.lineTo(LAMP[0] + 26, 200); x.lineTo(LAMP[0] + 92, 264); x.lineTo(LAMP[0] - 92, 264); x.closePath(); x.fill();
    var gs = x.createLinearGradient(LAMP[0] - 92, 0, LAMP[0] + 92, 0); gs.addColorStop(0, 'rgba(0,0,0,.45)'); gs.addColorStop(.3, 'rgba(255,255,255,.22)'); gs.addColorStop(.6, 'rgba(0,0,0,.05)'); gs.addColorStop(1, 'rgba(0,0,0,.5)');
    x.fillStyle = gs; x.beginPath(); x.moveTo(LAMP[0] - 26, 200); x.lineTo(LAMP[0] + 26, 200); x.lineTo(LAMP[0] + 92, 264); x.lineTo(LAMP[0] - 92, 264); x.closePath(); x.fill();
    x.fillStyle = '#d4a017'; x.fillRect(LAMP[0] - 92, 262, 184, 5);
    x.fillStyle = '#6b7488'; x.beginPath(); x.ellipse(LAMP[0], 268, 14, 10, 0, 0, 7); x.fill();
    /* cadre de la porte, montants rayés */
    x.fillStyle = '#2a3752'; x.fillRect(DOOR[0] - 26, DOOR[1] - 26, DOOR[2] + 52, DOOR[3] + 26);
    x.fillStyle = '#0a101c'; x.fillRect(DOOR[0] - 8, DOOR[1] - 8, DOOR[2] + 16, DOOR[3] + 8);
    x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(DOOR[0] - 26, DOOR[1] - 26, DOOR[2] + 52, 3);
    [DOOR[0] - 26, DOOR[0] + DOOR[2] + 8].forEach(function (px) {
      for (i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#0c1425' : '#d4a017'; x.fillRect(px, DOOR[1] + i * 41, 18, 41); }
      x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(px + 12, DOOR[1], 6, DOOR[3]);
    });
    /* panneau perforé à gauche : outils en silhouette */
    x.fillStyle = '#121a2c'; x.fillRect(80, 150, 340, 190); x.strokeStyle = '#2a3855'; x.lineWidth = 3; x.strokeRect(80, 150, 340, 190);
    x.fillStyle = 'rgba(120,140,180,.12)'; for (i = 0; i < 22; i++) for (j = 0; j < 12; j++) { x.beginPath(); x.arc(96 + i * 15.2, 164 + j * 15.4, 1.6, 0, 7); x.fill(); }
    x.strokeStyle = '#3a4a6c'; x.lineWidth = 7; x.lineCap = 'round';
    x.beginPath(); x.moveTo(120, 190); x.lineTo(120, 300); x.stroke(); x.beginPath(); x.arc(120, 190, 14, Math.PI, 0); x.stroke();
    x.beginPath(); x.moveTo(190, 180); x.lineTo(236, 306); x.stroke(); x.lineWidth = 15; x.beginPath(); x.moveTo(176, 176); x.lineTo(206, 176); x.stroke();
    x.lineWidth = 6; x.beginPath(); x.moveTo(290, 190); x.lineTo(290, 300); x.stroke(); x.beginPath(); x.moveTo(272, 190); x.lineTo(308, 190); x.stroke();
    x.beginPath(); x.moveTo(350, 180); x.lineTo(350, 300); x.stroke(); x.lineWidth = 10; x.beginPath(); x.moveTo(338, 180); x.lineTo(362, 180); x.stroke();
    /* étagère : bidons d'huile, cartons */
    x.fillStyle = '#26324a'; x.fillRect(80, 470, 340, 10); x.fillRect(80, 395, 340, 10);
    [[100, 430, 'a'], [150, 430, 'a'], [205, 440, 'c'], [295, 428, 'a'], [350, 432, 'a']].forEach(function (b) {
      if (b[2] === 'a') { x.fillStyle = '#d4a017'; x.fillRect(b[0], b[1], 40, 40); x.fillStyle = '#1b8f37'; x.fillRect(b[0], b[1] + 12, 40, 10); x.fillStyle = '#0c1425'; x.fillRect(b[0] + 12, b[1] - 8, 16, 8); }
      else { x.fillStyle = '#4b5a78'; x.fillRect(b[0], b[1], 80, 30); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(b[0], b[1] + 14, 80, 3); }
    });
    [[110, 356], [200, 360], [290, 350]].forEach(function (b) { x.fillStyle = '#3a4a6c'; x.fillRect(b[0], b[1], 60, 38); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(b[0], b[1] + 24, 60, 3); });
    /* pile de pneus au sol */
    for (i = 0; i < 3; i++) {
      var ty = 596 - i * 44;
      var gt = x.createLinearGradient(0, ty, 0, ty + 44); gt.addColorStop(0, '#2a3347'); gt.addColorStop(.5, '#0e131f'); gt.addColorStop(1, '#05070c');
      x.fillStyle = gt; x.beginPath(); x.roundRect(110 + (i % 2) * 8, ty, 220, 46, 22); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.1)'; x.lineWidth = 2; x.beginPath(); x.roundRect(120 + (i % 2) * 8, ty + 6, 200, 34, 17); x.stroke();
    }
    /* droite : établi, tableau d'outils, extincteur, fût, clé en néon éteint */
    x.fillStyle = '#121a2c'; x.fillRect(1520, 360, 330, 130); x.strokeStyle = '#2a3855'; x.lineWidth = 3; x.strokeRect(1520, 360, 330, 130);
    x.fillStyle = '#26324a'; x.fillRect(1500, 548, 370, 14); x.fillStyle = '#18213a'; x.fillRect(1510, 562, 12, 78); x.fillRect(1850, 562, 12, 78);
    x.fillStyle = '#1b2640'; x.fillRect(1560, 520, 76, 28); x.fillStyle = '#d4a017'; x.fillRect(1560, 520, 76, 5); x.fillStyle = '#4b5a78'; x.fillRect(1730, 510, 60, 38);
    x.fillStyle = '#6a1620'; x.beginPath(); x.roundRect(1700, 410, 42, 100, 12); x.fill(); x.fillStyle = '#0c1425'; x.fillRect(1712, 396, 18, 16);
    x.fillStyle = '#2a3855'; x.beginPath(); x.roundRect(1380, 530, 88, 110, 8); x.fill(); x.fillStyle = '#d4a017'; x.fillRect(1380, 566, 88, 12); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(1380, 536, 88, 5);
    neonKey(x, '#1d2840', 7);
    return c;
  }
  function neonKey(x, col, w) {
    x.save(); x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath(); x.arc(KEY[0] - 70, KEY[1], 36, 0, 7); x.stroke();
    x.beginPath(); x.moveTo(KEY[0] - 34, KEY[1]); x.lineTo(KEY[0] + 90, KEY[1]); x.stroke();
    x.beginPath(); x.moveTo(KEY[0] + 62, KEY[1]); x.lineTo(KEY[0] + 62, KEY[1] + 30); x.moveTo(KEY[0] + 90, KEY[1]); x.lineTo(KEY[0] + 90, KEY[1] + 38); x.stroke();
    x.beginPath(); x.arc(KEY[0] - 70, KEY[1], 11, 0, 7); x.stroke();
    x.restore();
  }
  function drawEmissive() {
    var c = mk(TW, TH), x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, TW, TH);
    /* R : ampoule et bord du plafonnier ; G : néon */
    x.fillStyle = 'rgb(255,0,0)'; x.beginPath(); x.ellipse(LAMP[0], 270, 38, 12, 0, 0, 7); x.fill();
    x.fillStyle = 'rgb(160,0,0)'; x.fillRect(LAMP[0] - 92, 262, 184, 5);
    x.fillStyle = 'rgb(0,255,0)'; neonKey(x, 'rgb(0,255,0)', 7);
    x.fillStyle = 'rgb(90,0,0)';
    [[250, 640], [1280, 1670]].forEach(function (t) { x.fillRect(t[0] + 6, 112, t[1] - t[0] - 12, 6); });
    return c;
  }
  function drawDoor() {
    var w = DOOR[2], h = DOOR[3], c = mk(w, h), x = c.getContext('2d'), R = rng(5), n = 14, sh = h / n, i;
    x.fillStyle = '#2f3c57'; x.fillRect(0, 0, w, h);
    for (i = 0; i < n; i++) {
      var y0 = i * sh, g = x.createLinearGradient(0, y0, 0, y0 + sh);
      g.addColorStop(0, '#46557a'); g.addColorStop(.18, '#35425f'); g.addColorStop(.85, '#27324a'); g.addColorStop(1, '#141b2c');
      x.fillStyle = g; x.fillRect(0, y0, w, sh - 1);
      x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(0, y0, w, 2);
      x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, y0 + sh - 3, w, 3);
      if (i >= 2 && i <= 3) { x.fillStyle = 'rgba(6,10,18,.85)'; for (var k = 0; k < 18; k++) x.fillRect(80 + k * 40, y0 + 12, 22, 7); }
    }
    for (i = 0; i < 900; i++) { x.fillStyle = 'rgba(' + (R() < .5 ? '255,255,255' : '0,0,0') + ',' + (.02 + R() * .05).toFixed(3) + ')'; x.fillRect(R() * w, R() * h, 2 + R() * 7, 1 + R() * 2); }
    x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(0, 0, 14, h); x.fillRect(w - 14, 0, 14, h);
    /* poignée et bande de signalisation basse */
    x.fillStyle = '#0a101c'; x.beginPath(); x.roundRect(w - 150, h - 118, 90, 30, 8); x.fill();
    x.fillStyle = '#8c97ad'; x.fillRect(w - 138, h - 107, 66, 8);
    for (i = 0; i < 22; i++) { x.fillStyle = i % 2 ? '#0c1425' : '#d4a017'; x.fillRect(i * (w / 22), h - 30, w / 22, 26); }
    return c;
  }
  function drawFloor() {
    var S = 1024, c = mk(S, S), x = c.getContext('2d'), R = rng(23), i;
    var g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, '#0d1626'); g.addColorStop(1, '#0a1120');
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    for (i = 0; i < 9000; i++) { x.fillStyle = 'rgba(' + (R() < .5 ? '170,190,230' : '0,0,0') + ',' + (.025 + R() * .06).toFixed(3) + ')'; x.fillRect(R() * S, R() * S, 1 + R() * 3, 1 + R() * 2); }
    /* dalles : joints en perspective (u constant) et en travers (v constant) */
    for (i = 0; i <= 8; i++) { var ux = i * S / 8; x.fillStyle = '#04070e'; x.fillRect(ux - 3, 0, 6, S); x.fillStyle = 'rgba(160,185,230,.12)'; x.fillRect(ux + 3, 0, 2, S); }
    for (i = 0; i <= 7; i++) { var vy = i * S / 7 + 18; x.fillStyle = '#04070e'; x.fillRect(0, vy - 2, S, 5); x.fillStyle = 'rgba(160,185,230,.1)'; x.fillRect(0, vy + 3, S, 2); }
    /* marquages peints : ligne de sécurité or devant le mur, tirets blancs, filet vert */
    x.fillStyle = 'rgba(212,160,23,.86)'; x.fillRect(0, .8 * S, S, 20);
    x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(0, .8 * S + 20, S, 4);
    x.fillStyle = 'rgba(207,216,234,.7)'; for (i = 0; i < 13; i++) x.fillRect(i * 80 + 8, .27 * S, 44, 12);
    x.fillStyle = 'rgba(57,231,95,.62)'; x.fillRect(0, .56 * S, S, 8);
    /* traces : huile, gomme */
    for (i = 0; i < 9; i++) {
      var ox = R() * S, oy = R() * S, rr = 30 + R() * 80, gg = x.createRadialGradient(ox, oy, 0, ox, oy, rr);
      gg.addColorStop(0, 'rgba(2,4,10,.55)'); gg.addColorStop(1, 'rgba(2,4,10,0)'); x.fillStyle = gg; x.fillRect(ox - rr, oy - rr, rr * 2, rr * 2);
    }
    x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(0, .43 * S, S, 22); x.fillRect(0, .66 * S, S, 14);
    return c;
  }
  /* les voitures : les SVG de la page, rastérisés dans un atlas 4 x 2 (cellule 1024 x 376) */
  var CW = 1024, CH = 376;
  function drawAtlas(done) {
    var c = mk(CW * 4, CH * 2), x = c.getContext('2d'), n = FLOTTE.length, left = n;
    for (var i = 0; i < n; i++) (function (k) {
      var sym = doc.getElementById('nk-car-' + k), im = new Image();
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 440" width="' + CW + '" height="' + CH + '">' + sym.innerHTML + '</svg>';
      im.onload = function () { if (dead) return; x.drawImage(im, (k % 4) * CW, ((k / 4) | 0) * CH, CW, CH); if (--left === 0) done(c); };
      im.onerror = function () { console.error('voiture ' + k + ' : SVG non rastérisé'); if (--left === 0) done(c); };
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    })(i);
  }

  /* ======================================================================= shader */
  var VS = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var FS = '#version 300 es\nprecision highp float;out vec4 o;\n' +
    'uniform vec2 uRes;uniform sampler2D uWall,uEm,uDoor,uCars,uFloor;\n' +
    'uniform vec4 uMap,uG,uC,uCar[4],uCar2[4],uLamp,uNeon,uDoorU,uDoorR,uAmb,uMisc;\n' +
    'float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\n' +
    'float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}\n' +
    'float fbm(vec2 p){return .55*nz(p)+.3*nz(p*2.03+3.1)+.15*nz(p*4.1+7.7);}\n' +
    /* mur éclairé */
    'vec3 wallAt(vec2 p){\n' +
    ' vec2 t=(p-uMap.yz)/uMap.x;vec2 uv=t/vec2(1920.,1080.);\n' +
    ' float LW=max(0.,log2(1./uMap.x));vec3 alb=textureLod(uWall,uv,LW).rgb;vec3 em=textureLod(uEm,uv,LW).rgb;\n' +
    ' float W=uRes.x;float H=uRes.y;\n' +
    ' vec3 outside=vec3(0.);float inDoor=0.;\n' +
    ' if(t.x>520.&&t.x<1400.&&t.y>150.&&t.y<640.){\n' +
    '  float ly=t.y-150.;float ty=ly+uDoorU.x*490.;\n' +
    '  if(ty<490.){alb=textureLod(uDoor,vec2((t.x-520.)/880.,ty/490.),LW).rgb;float sh=smoothstep(490.,455.,ty);alb*=mix(.35,1.,sh);}\n' +
    '  else{float k=ly/490.;float dw=uDoorU.z;vec3 st=mix(vec3(.05,.08,.2),vec3(.28,.4,.74),dw);vec3 sh=mix(vec3(.16,.2,.4),vec3(1.,.62,.32),dw);outside=mix(st,sh,smoothstep(.05,.82,k));\n' +
    '   vec2 sp=vec2((t.x-520.)/880.-.62,(k-.7)*.6);float sd=length(sp*vec2(1.,1.8));outside+=vec3(1.,.82,.5)*dw*(smoothstep(.06,.045,sd)*1.5+exp(-sd*sd*55.)*.6);\n' +
    '   float h1=.8+.04*sin(t.x*.012+1.)+.02*sin(t.x*.031);float h2=.88+.03*sin(t.x*.02+4.)+.015*sin(t.x*.05);\n' +
    '   outside=mix(outside,mix(vec3(.16,.13,.26),vec3(.5,.3,.3),dw),smoothstep(h1,h1+.006,k));outside=mix(outside,mix(vec3(.07,.08,.14),vec3(.2,.15,.17),dw),smoothstep(h2,h2+.006,k));inDoor=1.;}\n' +
    ' }\n' +
    ' vec3 L=uAmb.rgb;\n' +
    ' for(int i=0;i<4;i++){vec4 c=uCar[i];if(c.y<0.||c.w<=0.)continue;float on=c.w*uCar2[i].x;float xf=c.x+c.z*.5*uC.x*.9;float ahead=c.z*(p.x-xf);\n' +
    '  float w=on*exp(-pow(max(ahead,0.)/(.62*uC.x),2.))*smoothstep(-.7*uC.x,0.,ahead)*exp(-(uG.x-p.y)/(.7*uC.y));L+=vec3(1.,.93,.78)*w*.7;}\n' +
    ' float dl=length((p-vec2(uLamp.x,uG.z-uC.y*.9))/vec2(.5*W,.62*H));L+=vec3(1.,.9,.7)*uLamp.z*.55*exp(-dl*dl*2.2);\n' +
    ' float dn=length((p-uNeon.xy)/uNeon.w);L+=vec3(.2,1.,.4)*uNeon.z*.5*exp(-dn*dn*1.6);\n' +
    ' float dd=length((p-vec2(.5*W,uG.x*.7))/vec2(.55*W,.6*H));L+=vec3(1.,.72,.45)*uDoorU.y*.42*exp(-dd*dd*1.4);\n' +
    ' vec3 col=alb*L+vec3(1.,.9,.72)*em.r*uLamp.z*1.5+vec3(.3,1.,.45)*em.g*uNeon.z*1.7;\n' +
    ' return mix(col,outside*(.55+uDoorU.y*.55),inDoor);}\n' +
    /* voitures : lumière du plafonnier, nuit, jour */
    'vec4 carsAt(vec2 p){\n' +
    ' vec4 acc=vec4(0.);float u=uC.z;\n' +
    ' for(int i=0;i<4;i++){vec4 c=uCar[i];if(c.y<0.)continue;vec4 c2=uCar2[i];\n' +
    '  float X=600.+c.z*(p.x-c.x)/u;float Y=400.+(p.y-uG.z)/u;if(X<0.||X>1200.||Y<0.||Y>440.)continue;\n' +
    '  float idx=c.y;vec2 cell=vec2(mod(idx,4.),floor(idx/4.));vec4 s=textureLod(uCars,(cell+vec2(X/1200.,Y/440.))/vec2(4.,2.),max(0.,log2(1024./uC.x)));if(s.a<.003)continue;\n' +
    '  float rel=p.x-uLamp.x;float hw=max(8.,(p.y-uLamp.y)*uLamp.w);float cone=uLamp.z*(1.-smoothstep(hw*.55,hw*1.15,abs(rel)))*smoothstep(uLamp.y,uLamp.y+40.,p.y);\n' +
    '  float top=1.-.45*clamp((p.y-uLamp.y)/max(1.,uG.z-uLamp.y),0.,1.);\n' +
    '  vec3 L=uAmb.rgb*3.3+vec3(1.,.96,.88)*cone*top*1.55+c2.z*vec3(.5,.55,.62)+uDoorU.y*vec3(.55,.4,.28)+uNeon.z*vec3(.0,.09,.03)*exp(-abs(p.x-uNeon.x)/(.7*uRes.x));\n' +
    '  float hl=smoothstep(.55,1.,s.r+s.g+s.b);\n' +
    '  vec3 col=s.rgb*L*c2.x+s.a*hl*cone*.18*c2.x;\n' +
    '  acc=vec4(acc.rgb*(1.-s.a*c2.x)+col,acc.a*(1.-s.a*c2.x)+s.a*c2.x);}\n' +
    ' return acc;}\n' +
    /* lueurs additives : phares, éclats, brume, feux arrière, plafonnier, néon, poussière */
    'vec3 glowAt(vec2 p){\n' +
    ' vec3 g=vec3(0.);float u=uC.z;float r=.04*uC.x;\n' +
    ' for(int i=0;i<4;i++){vec4 c=uCar[i];if(c.y<0.)continue;vec4 c2=uCar2[i];\n' +
    '  float on=c.w*c2.x;\n' +
    '  if(on>0.){vec2 l=vec2(c.x+c.z*504.*u,uG.z-185.*u);vec2 d=p-l;float dd=dot(d,d);\n' +
    '   float core=exp(-dd/(r*r*.6))*1.5+exp(-dd/(r*r*9.))*.55;float fl=exp(-pow(d.y/(r*.3),2.))*exp(-abs(d.x)/(r*9.))*.8;\n' +
    '   float ah=c.z*d.x;float lineY=l.y+max(ah,0.)*.09;float w=r*.9+max(ah,0.)*.2;\n' +
    '   float hz=.78+.5*nz(vec2(p.x*.011,p.y*.02));float beam=ah>0.?exp(-pow((p.y-lineY)/w,2.))*exp(-ah/(2.1*uC.x))*smoothstep(0.,.06*uC.x,ah)*.46*hz:0.;\n' +
    '   g+=vec3(1.,.95,.82)*(core+fl+beam)*on;}\n' +
    '  if(c2.y>0.){vec2 l=vec2(c.x-c.z*534.*u,uG.z-194.*u);vec2 d=p-l;float dd=dot(d,d);g+=vec3(1.,.12,.1)*(exp(-dd/(r*r*.5))*1.1+exp(-dd/(r*r*8.))*.4)*c2.y*c2.x;}\n' +
    ' }\n' +
    ' if(uLamp.z>0.){vec2 d=p-vec2(uLamp.x,uLamp.y);float dd=dot(d,d);float R=.05*uRes.y;\n' +
    '  g+=vec3(1.,.92,.74)*(exp(-dd/(R*R*.5))*1.5+exp(-dd/(R*R*14.))*.5)*uLamp.z;\n' +
    '  float hw=max(0.,(p.y-uLamp.y)*uLamp.w);float inC=(1.-smoothstep(hw*.6,hw*1.1,abs(p.x-uLamp.x)))*step(uLamp.y,p.y)*(1.-smoothstep(uG.z,uG.z+uC.y*.4,p.y));\n' +
    '  float hz=.75+.5*nz(vec2(p.x*.02,p.y*.012));g+=vec3(1.,.93,.78)*inC*.13*hz*uLamp.z;\n' +
    '  vec2 cell=floor((p+vec2(0.,uMisc.y))/vec2(13.));float dh=hs(cell);vec2 cp=fract((p+vec2(0.,uMisc.y))/vec2(13.))-.5;g+=vec3(1.,.95,.8)*step(.985,dh)*smoothstep(.3,.0,length(cp))*inC*.9*uLamp.z;}\n' +
    ' {vec2 d=(p-uDoorR.xy)/uDoorR.zw;g+=vec3(1.,.74,.46)*exp(-dot(d,d)*1.3)*.34*uDoorU.y;}\n' +
    ' if(uNeon.z>0.){vec2 d=(p-uNeon.xy)/uNeon.w;g+=vec3(.2,1.,.42)*(exp(-dot(d,d)*1.8)*.42)*uNeon.z;}\n' +
    ' return g;}\n' +
    /* sol mouillé */
    'void main(){\n' +
       ' vec2 p=vec2(gl_FragCoord.x/uMisc.x,uRes.y-gl_FragCoord.y/uMisc.x);\n' +
    ' float W=uRes.x,H=uRes.y;vec3 col;\n' +
    ' if(p.y<uG.x){col=wallAt(p);}\n' +
    ' else{\n' +
    '  float d=(p.y-uG.y)/(uG.x-uG.y);float X=(p.x-W*.5)/d;float Z=uG.w/d;\n' +
    '  vec2 fuv=vec2(X/W+.5,(Z/W-.4)/.8);vec3 alb=textureLod(uFloor,clamp(fuv,.001,.999),0.).rgb;\n' +
    '  float pud=smoothstep(.46,.64,fbm(vec2(X,Z)/(W*.11)));float wet=mix(.62,1.,pud)*uAmb.w;\n' +
    '  vec3 L=uAmb.rgb*2.1;float dc=uC.w;float zc=uG.w/dc;\n' +
    '  for(int i=0;i<4;i++){vec4 c=uCar[i];if(c.y<0.||c.w<=0.)continue;float on=c.w*uCar2[i].x;\n' +
    '   float xf=((c.x+c.z*.5*uC.x)-W*.5)/dc;float lw=1.1*uC.x/dc;float xp=xf+c.z*.72*lw;\n' +
    '   float a=(X-xp)/(.95*lw);float b=(Z-zc)/(.3*zc);L+=vec3(1.,.93,.78)*on*1.7*exp(-a*a-b*b);}\n' +
    '  {float a=(X-(uLamp.x-W*.5)/dc)/(.62*uC.x/dc);float b=(Z-zc)/(.34*zc);L+=vec3(1.,.93,.8)*uLamp.z*1.5*exp(-a*a-b*b);}\n' +
    '  {float a=(X-(uNeon.x-W*.5)/dc)/(.5*W/dc);float b=(Z-zc)/(.7*zc);L+=vec3(.15,1.,.4)*uNeon.z*.2*exp(-a*a-b*b);}\n' +
    '  {float a=(X-0.)/(.5*W);float b=(Z-W*1.1)/(.7*W);L+=vec3(1.,.74,.48)*uDoorU.y*.95*exp(-a*a*1.1-b*b);}\n' +
    '  col=alb*L;\n' +
    '  float dy=p.y-uG.x;float F=mix(.3,.95,exp(-dy/(.24*H)));\n' +
    '  vec2 q=p;float n1=nz(vec2(p.x*.03,p.y*.16));float n2=nz(vec2(p.x*.09+9.,p.y*.4));\n' +
    '  q.x+=(n1-.5)*(8.+14.*(1.-pud))*(.4+dy/H);q.y+=(n2-.5)*(3.+5.*(1.-pud));\n' +
    '  float bw=.005*H*(1.+dy/(.09*H));vec2 mw=vec2(q.x,2.*uG.x-q.y);vec3 r=(wallAt(mw)*2.+wallAt(mw+vec2(0.,bw))+wallAt(mw-vec2(0.,bw)))*.25*.9;\n' +
    '  vec2 pc=vec2(q.x,2.*uG.z-q.y);float bl=.0035*H*(1.+abs(p.y-uG.z)/(.1*H));\n' +
    '  vec4 c0=carsAt(pc),c1=carsAt(pc+vec2(0.,bl)),c2=carsAt(pc-vec2(0.,bl));\n' +
    '  vec4 cs=(c0*2.+c1+c2)*.25;r=r*(1.-cs.a)+cs.rgb;r+=(glowAt(pc)+glowAt(pc+vec2(0.,bl*2.))*.6)*.6;\n' +
    '  col+=r*F*wet*1.05;}\n' +
    ' vec4 c=carsAt(p);if(p.y>uG.x||true){col=col*(1.-c.a)+c.rgb;}\n' +
    ' col+=glowAt(p);\n' +
    ' col=col/(1.+.16*col)*1.1;\n' +
    ' vec2 vq=(p/uRes-.5);col*=1.-.55*pow(length(vq*vec2(1.,1.15)),2.3);\n' +
    ' col*=uMisc.z;\n' +
    ' col+=(hs(gl_FragCoord.xy+uMisc.w)-.5)*.02;\n' +
    ' o=vec4(col,1.);}';

  var gl = null, prog = null, U = {}, ctx2 = null, ready = false, atlasC = null, wallC = null, W = 800, H = 600, B = 60, DPR = 1, narrow = false;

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
    ['uRes', 'uWall', 'uEm', 'uDoor', 'uCars', 'uFloor', 'uMap', 'uG', 'uC', 'uLamp', 'uNeon', 'uDoorU', 'uDoorR', 'uAmb', 'uMisc'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    U.uCar = gl.getUniformLocation(prog, 'uCar[0]'); U.uCar2 = gl.getUniformLocation(prog, 'uCar2[0]');
    onLost = function (e) { e.preventDefault(); ready = false; };
    onRestored = function () { location.reload(); };
    cv.addEventListener('webglcontextlost', onLost);
    cv.addEventListener('webglcontextrestored', onRestored);
    glRes.push(function () { gl.deleteBuffer(buf); gl.deleteProgram(prog); gl.deleteShader(v); gl.deleteShader(f); });
    return true;
  }
  function makeTex(unit, src, premul, repeat) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    glRes.push(function () { gl.deleteTexture(t); });
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!premul);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function build() {
    var useGL = initGL();
    api.gl = useGL;
    wallC = drawWall();
    drawAtlas(function (atlas) {
      atlasC = atlas;
      if (!useGL) { ctx2 = cv.getContext('2d'); ready = true; P.refresh(); return; }
      makeTex(0, wallC, false); makeTex(1, drawEmissive(), false); makeTex(2, drawDoor(), false);
      makeTex(3, atlas, true); makeTex(4, drawFloor(), false);
      gl.uniform1i(U.uWall, 0); gl.uniform1i(U.uEm, 1); gl.uniform1i(U.uDoor, 2); gl.uniform1i(U.uCars, 3); gl.uniform1i(U.uFloor, 4);
      ready = true; P.refresh();
    });
  }

  /* ======================================================================= état du monde */
  var Rn = { car: [], lamp: [0, 0, 0, .5], neon: 0, door: [0, 0, 0], amb: [.07, .1, .17, 1], bright: 1, seed: 0, dust: 0 };
  var intro = { t: 1, run: false };
  var venue = false;                              /* arrivée depuis la liste : l'écran de la vignette reste allumé */
  var LY = { jY: 0, yh: 0, base: 0, f: 0, carW: 0, dc: 1, s: 1, ox: 0, oy: 0 };

  function layout(base, carW) {
    var s = Math.max(W / TW, H / TH);
    LY.s = s; LY.ox = W / 2 - TW / 2 * s; LY.oy = H / 2 - TH / 2 * s;
    LY.jY = H / 2 + (JUNC - TH / 2) * s;
    LY.yh = LY.jY - .3 * H; LY.f = 1.1 * W;
    LY.base = base; LY.carW = carW;
    LY.dc = (base - LY.yh) / (LY.jY - LY.yh);
  }
  /* position écran d'un point de la texture du mur */
  function T2S(x, y) { return [x * LY.s + LY.ox, y * LY.s + LY.oy]; }

  function setCars(list) { Rn.car = list; }
  function carSlot(x, idx, dir, on, a, tail, lit) { return { x: x, idx: idx, dir: dir, on: on, a: a, tail: tail || 0, lit: lit || 0 }; }

  function draw() {
    if (!ready) return;
    api.frames++;
    var w = Math.max(1, Math.round(W * DPR)), h = Math.max(1, Math.round(H * DPR));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    var u = LY.carW / 1200;
    if (gl) {
      gl.viewport(0, 0, w, h);
      gl.uniform2f(U.uRes, W, H);
      gl.uniform4f(U.uMap, LY.s, LY.ox, LY.oy, 0);
      gl.uniform4f(U.uG, LY.jY, LY.yh, LY.base, LY.f);
      gl.uniform4f(U.uC, LY.carW, 440 * u, u, LY.dc);
      var a = new Float32Array(16), b = new Float32Array(16);
      for (var i = 0; i < 4; i++) {
        var c = Rn.car[i];
        if (c) { a.set([c.x, c.idx, c.dir, c.on], i * 4); b.set([c.a, c.tail, c.lit, 0], i * 4); }
        else { a.set([0, -1, 1, 0], i * 4); b.set([0, 0, 0, 0], i * 4); }
      }
      gl.uniform4fv(U.uCar, a); gl.uniform4fv(U.uCar2, b);
      gl.uniform4f(U.uLamp, Rn.lamp[0], Rn.lamp[1], Rn.lamp[2], Rn.lamp[3]);
      var nk = T2S(KEY[0], KEY[1]);
      gl.uniform4f(U.uNeon, nk[0] + 10 * LY.s, nk[1], Rn.neon, 140 * LY.s);
      var dr = T2S(DOOR[0] + DOOR[2] / 2, DOOR[1] + DOOR[3] / 2);
      gl.uniform4f(U.uDoorU, Rn.door[0], Rn.door[1], Rn.door[2], 0);
      gl.uniform4f(U.uDoorR, dr[0], dr[1], DOOR[2] * LY.s * .75, DOOR[3] * LY.s * .75);
      gl.uniform4f(U.uAmb, Rn.amb[0], Rn.amb[1], Rn.amb[2], Rn.amb[3]);
      gl.uniform4f(U.uMisc, DPR, Rn.dust, Rn.bright, Rn.seed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else if (ctx2) {
      draw2D(u);
    }
  }
  /* sans WebGL : le décor, la voiture, des halos ; un seul rendu */
  function draw2D(u) {
    var c = ctx2; c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#070b14'; c.fillRect(0, 0, W, H);
    c.drawImage(wallC, LY.ox, LY.oy, TW * LY.s, TH * LY.s);
    c.fillStyle = 'rgba(7,11,20,' + (.72 - .2 * intro.t).toFixed(3) + ')'; c.fillRect(0, 0, W, LY.jY);
    var g = c.createLinearGradient(0, LY.jY, 0, H); g.addColorStop(0, '#0d1626'); g.addColorStop(1, '#080d18'); c.fillStyle = g; c.fillRect(0, LY.jY, W, H - LY.jY);
    Rn.car.forEach(function (car) {
      if (!car || !atlasC) return;
      var cw = LY.carW, ch = 440 * u, sx = (car.idx % 4) * CW, sy = ((car.idx / 4) | 0) * CH;
      c.save(); c.translate(car.x, 0); c.scale(car.dir, 1);
      c.globalAlpha = .26 * car.a; c.save(); c.translate(0, 2 * LY.base); c.scale(1, -1); c.drawImage(atlasC, sx, sy, CW, CH, -cw / 2, LY.base - 400 * u, cw, ch); c.restore();
      c.globalAlpha = car.a; c.drawImage(atlasC, sx, sy, CW, CH, -cw / 2, LY.base - 400 * u, cw, ch);
      c.restore(); c.globalAlpha = 1;
      if (car.on > 0) {
        c.globalCompositeOperation = 'lighter';
        var lx = car.x + car.dir * 504 * u, ly = LY.base - 185 * u, R = cw * .6, gr = c.createRadialGradient(lx, ly, 0, lx, ly, R);
        gr.addColorStop(0, 'rgba(255,240,200,' + (.55 * car.on).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = gr; c.fillRect(lx - R, ly - R, 2 * R, 2 * R);
        var f2 = c.createRadialGradient(lx + car.dir * R * .8, LY.base + 8, 0, lx + car.dir * R * .8, LY.base + 8, R * 1.3);
        f2.addColorStop(0, 'rgba(255,236,190,' + (.35 * car.on).toFixed(3) + ')'); f2.addColorStop(1, 'rgba(255,236,190,0)'); c.fillStyle = f2; c.fillRect(0, LY.jY, W, H - LY.jY);
        c.globalCompositeOperation = 'source-over';
      }
    });
    if (Rn.lamp[2] > 0) {
      c.globalCompositeOperation = 'lighter';
      var lg = c.createRadialGradient(Rn.lamp[0], Rn.lamp[1], 0, Rn.lamp[0], Rn.lamp[1], H * .5);
      lg.addColorStop(0, 'rgba(255,236,190,' + (.5 * Rn.lamp[2]).toFixed(3) + ')'); lg.addColorStop(1, 'rgba(255,236,190,0)'); c.fillStyle = lg; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'source-over';
    }
  }

  /* ======================================================================= images */
  var last = { W: 0, H: 0 };
  var BEAM = .25;                                  /* longueur du faisceau lisible, en largeurs de voiture */
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function flick(t) {                              /* phares : trois clignotements puis plein feu (t de 0 à 1) */
    var k = [[0, 0], [.1, 0], [.14, .85], [.2, .1], [.27, .95], [.34, .22], [.44, 1], [1, 1]];
    for (var i = 1; i < k.length; i++) if (t <= k[i][0]) return lerp(k[i - 1][1], k[i][1], (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]));
    return 1;
  }
  var T = { s2: 1.5, h2: 2.6, s3: 4.1, h3: 5.2 };
  function frame(s) {
    var rM = monde.getBoundingClientRect();
    var visibleMonde = rM.bottom > -20 && rM.top < s.vh + 20;
    if (visibleMonde) monde_(s, rM);
    if (pinned) scene45(s);
  }

  function monde_(s, rM) {
    if (!pinned) root.style.setProperty('--nk-h1', s1.offsetHeight + 'px');
    var cw = cv.clientWidth || s.vw, ch = cv.clientHeight || s.vh;
    W = cw; H = ch; B = P.barre ? P.barre.offsetHeight : 60; narrow = W < 700;
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    if (W * H * DPR * DPR > 2.4e6) DPR = Math.max(1, Math.sqrt(2.4e6 / (W * H)));
    var Y = pinned ? -rM.top / H : 0;
    api.Y = Y;
    T.s2 = s2.offsetTop / H; T.h2 = s2.offsetHeight / H; T.s3 = s3.offsetTop / H; T.h3 = s3.offsetHeight / H;

    var base1 = H * .78, w1 = narrow ? W * .94 : Math.min(W * (W < 900 ? .62 : .5), H * .8);
    var base3 = narrow ? H * .53 : H * .74, w3 = narrow ? W * .92 : Math.min(W * (W < 900 ? .6 : .42), H * .736);
    var sA = Math.max(W / TW, H / TH);
    Rn.amb = [.075, .105, .185, 1]; Rn.bright = 1; Rn.seed = (Y * 997) % 1;
    Rn.dust = Y * 140;
    Rn.lamp = [0, 0, 0, .5]; Rn.neon = 0; Rn.door = [0, 0, 0];
    var cars = [];

    if (!pinned) {
      /* à plat : un seul rendu, la voiture verte, phares allumés, devant le mur */
      layout(base1, w1);
      cars.push(carSlot(W * .5, CHOISI, 1, 1, 1));
      Rn.bright = 1; intro.t = 1;
      setCars(cars);
      if (last.W !== W || last.H !== H || !api.drawnFlat) { draw(); if (ready) api.drawnFlat = true; }
      last.W = W; last.H = H;
      return;
    }

    var lit = intro.t, ihl = flick(clamp(lit));
    /* ---- scène 1 : la voiture verte, phares allumés, puis elle sort à droite ---- */
    var yS3 = T.s3, yS2 = T.s2, p3u = (Y - yS3) / (T.h3 - 1), p3 = clamp(p3u);
    var PRE = -.2;                                   /* la scène 3 commence avant que sa piste soit épinglée : plus d'écran vide entre les scènes 2 et 3 */
    var inS3 = Y > yS3 - 1.05;
    var q1 = ease(seg(.42, 1.35, Y));
    var lay = { base: base1, w: w1 };
    if (inS3) { lay.base = lerp(base1, base3, sm(yS3 - 1.0, yS3 - .1, Y)); lay.w = lerp(w1, w3, sm(yS3 - 1.0, yS3 - .1, Y)); }
    layout(lay.base, lay.w);
    var x1 = lerp(W * (narrow ? .5 : .48), W + .6 * w1, q1);
    if (Y < yS2 + .2) cars.push(carSlot(x1, CHOISI, 1, ihl, 1));
    Rn.amb[0] *= (.5 + .5 * lit); Rn.amb[1] *= (.5 + .5 * lit); Rn.amb[2] *= (.5 + .5 * lit);

    /* ---- scène 2 : une voiture entre par la gauche ; le bord du faisceau allume les verbes ---- */
    var q2 = seg(yS2 - .5, yS2 + 1.9, Y);
    var xe = lerp(-.4 * W, 1.6 * W, q2), carX2 = xe - (.5 + BEAM) * w1;
    var car2 = (Y > yS2 - .75 && Y < yS2 + 2.3) ? carSlot(carX2, 6, 1, 1, 1) : null;
    var tx0 = narrow ? 0 : W * .5, tx1 = W - W * .04;
    var rv = narrow ? clamp(xe / W) : clamp((xe - tx0) / (tx1 - tx0));
    put(s2txt, '--rv', (rv * 112 - 6).toFixed(1) + '%');
    if (car2) cars.push(car2);

    /* ---- scène 3 ---- */
    if (inS3) {
      var lampX = W * .5;
      var on = sm(PRE, PRE + .05, p3u) * (1 - sm(.9, .98, p3));
      var fl = p3u < PRE + .05 ? (Math.sin((p3u - PRE) * 700) > -.25 ? 1 : .15) : 1;
      var lampY = T2S(0, LAMP[1])[1];
      Rn.lamp = [lampX, lampY, on * fl, .55 * lay.w / Math.max(40, LY.base - lampY)];
      var cover = sm(.46, .54, p3) * (1 - sm(.95, .98, p3));      /* la clé au néon s'efface derrière la fiche et le message */
      Rn.neon = sm(PRE, PRE + .04, p3u) * (p3u < PRE + .05 ? (Math.sin((p3u - PRE) * 910 + 1) > -.4 ? 1 : .2) : 1) * (1 - sm(.9, 1, p3)) * (1 - .9 * cover);
      var pitch = 1.08 * lay.w;
      var tcur = -1.7 + 6.7 * (1 - Math.pow(1 - seg(PRE + .03, .36, p3u), 2.3));
      var fade = 1 - sm(.32, .42, p3), shown = [];
      for (var k = 0; k < 7; k++) {
        var xk = lampX + (tcur - k) * pitch;
        var chosen = k === CHOISI;
        var al = chosen ? 1 : fade;
        if (al <= .003 || xk < -.6 * lay.w || xk > W + .6 * lay.w) continue;
        var leave = chosen ? sm(.9, 1, p3) * (W + .8 * lay.w) : 0;
        shown.push(carSlot(xk + leave, k, 1, chosen ? sm(.34, .42, p3) : 0, al, 0, 0));
      }
      shown = shown.slice(0, car2 ? 3 : 4);
      cars = shown.concat(car2 ? [car2] : []);
      Rn.door = [sm(.86, 1, p3), sm(.88, 1, p3), sm(.9, 1, p3)];
      var amb = lerp(1, 1.5, sm(.86, 1, p3)); Rn.amb[0] *= amb; Rn.amb[1] *= amb; Rn.amb[2] *= amb;

      /* étiquette sous la voiture */
      var near = clamp(Math.round(tcur), 0, 6);
      var nm = FLOTTE[near];
      if (etiqT.__t !== nm) { etiqT.textContent = nm; etiqT.__t = nm; }
      put(etiq, 'left', lampX.toFixed(1) + 'px'); put(etiq, 'top', (LY.base + 18).toFixed(1) + 'px');
      put(etiq, '--eo', (sm(PRE + .08, PRE + .13, p3u) * (1 - sm(.84, .88, p3))).toFixed(3));
      put(ill3, '--ill', (sm(PRE + .05, PRE + .1, p3u) * (1 - sm(.86, .9, p3))).toFixed(3));
      /* légendes */
      var BL = [0, .3, .5, .68, .86, 2];
      legs.forEach(function (lg, kk) {
        var a0 = BL[kk], a1 = BL[kk + 1];
        var ent = kk === 0 ? sm(-.035, 0, p3u) : sm(a0 + .006, a0 + .026, p3), sor = kk === 4 ? 0 : sm(a1 - .026, a1 - .006, p3);
        put(lg, '--lo', (ent * (1 - sor)).toFixed(3));
        put(lg, '--ly', (ent < 1 ? (1 - ent) * 14 : -sor * 12).toFixed(1) + 'px');
      });
      put(regle, '--p', p3.toFixed(4));
      /* fiche, message */
      put(fiche, '--fp', (sm(.5, .6, p3) * (1 - sm(.64, .7, p3))).toFixed(3));
      var bp = sm(.68, .76, p3) * (1 - sm(.9, .95, p3));
      put(bulle, '--bp', bp.toFixed(3));
      var full = bT.getAttribute('data-full') || (bT.setAttribute('data-full', bT.textContent), bT.textContent);
      var n = Math.round(full.length * seg(.7, .79, p3));
      if (bT.__n !== n) { bT.textContent = full.slice(0, n); bT.__n = n; }
      put(bulle, '--bb', sm(.8, .84, p3).toFixed(3));
      put(bBtn, '--bb', sm(.8, .84, p3).toFixed(3));
    } else {
      put(etiq, '--eo', 0); put(ill3, '--ill', 0); put(fiche, '--fp', 0); put(bulle, '--bp', 0);
    }
    /* ---- scène 1 : texte, écran ---- */
    put(s1, '--s1p', seg(0, .5, Y).toFixed(3));
    put(ecran, '--eon', (venue ? 1 : Math.max(.0, ihl)).toFixed(3));

    setCars(cars);
    draw();
    last.W = W; last.H = H;
  }

  /* scène 4 : la barrière se lève sur les captures ; scène 5 : voir projet.js (l'anneau) */
  function scene45(s) {
    var H0 = s.vh, r4 = s4.getBoundingClientRect();
    if (r4.bottom < -40 || r4.top > H0 + 40) return;
    var ent = clamp((H0 - r4.top) / H0);
    var bur = doc.getElementById('nk-bur'), mob = doc.getElementById('nk-mob'), cp = doc.getElementById('nk-bandeau'), li = doc.getElementById('nk-liste');
    put(cp, '--cp', sm(0, .22, ent).toFixed(3)); put(cp, '--cb', seg(.05, .8, ent).toFixed(3));
    var r = sm(.38, .92, ent);
    put(bur, '--r', r.toFixed(3));
    put(bur.querySelector('.nk-barriere'), '--bo', (r > .01 && r < .99 ? 1 : 0));
    put(mob, '--mr', sm(.7, 1, ent).toFixed(3));
    put(doc.getElementById('nk-bur2'), '--par', ((clamp((H0 - r4.top) / (H0 + r4.height)) - .5) * -60).toFixed(1) + 'px');
    [].slice.call(li.children).forEach(function (row, k) {
      put(row.querySelector('.nk-n'), '--fill', sm(.3 + k * .09, .55 + k * .09, ent).toFixed(3));
      put(row, '--in', sm(.16 + k * .08, .34 + k * .08, ent).toFixed(3));
    });
  }

  /* ======================================================================= ouverture : les phares s'allument */
  function ouvrir() {
    root.classList.remove('nk-attente');
    if (intro.t >= 1 && !intro.run) return;
    intro.run = true; intro.t0 = performance.now();
    (function tick(now) {
      if (dead) return;
      var t = clamp((now - intro.t0) / 1400);
      intro.t = t;
      P.refresh();
      if (t < 1) rafId = requestAnimationFrame(tick); else intro.run = false;
    })(performance.now());
  }

  /* ======================================================================= démarrage */
  function start() {
    /* arrivée depuis l'accueil (/) : l'écran de la vignette reste allumé */
    venue = /^\/?(#.*)?$/.test(doc.referrer.replace(location.origin, '').split('?')[0]) && doc.referrer.indexOf(location.origin) === 0;
    if (pinned && !P.reduced) { root.classList.add('nk-attente'); if (venue) root.classList.add('nk-venue'); intro.t = 0; }
    build();
    offFrame = P.on(frame);
    var go = false;
    function once() { if (go || dead) return; go = true; ouvrir(); }
    var prete = window.TRANSITION && window.TRANSITION.prete;
    if (pinned && !P.reduced) {
      var wait = Promise.race([Promise.resolve(prete), new Promise(function (r) { timers.push(setTimeout(r, 420)); })]);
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
    root.classList.remove('nk-attente', 'nk-venue');
  };
}
