// @ts-nocheck -- near-verbatim port of the scene of refonte/parcours/main.js (imperative scroll + WebGL code, kept as is)
/* ==========================================================================
   SCÈNE : ouverture, quatre besoins, rideau, plafonnier
   Tout est calculé depuis la position de défilement dans la piste #ouverture.
   Seuls sont minutés : l'allumage (1,5 s), le fondu des sites au repos, le lissage de la couleur.
   Une boucle rAF propre au GL, arrêtée hors écran. API : window.__scene (debug).
   demarrerOuverture(P, T) renvoie stop() ; T = textes (voir effets/index.ts).
   ========================================================================== */

export function demarrerOuverture(P: any, T: any): () => void {
  var doc = document, root = doc.documentElement;
  var sec = doc.getElementById('ouverture');
  if (!P || !sec) return function () {};
  /* instance : tout ce qui est branché est retiré par stop() (React StrictMode démarre l'effet deux fois) */
  var alive = true, stops = [], timers = [];
  function on(target, ev, fn, opts) { target.addEventListener(ev, fn, opts); stops.push(function () { target.removeEventListener(ev, fn, opts); }); }
  function later(fn, ms) { var id = setTimeout(function () { if (alive) fn(); }, ms); timers.push(id); return id; }
  function stop() {
    if (!alive) return;
    alive = false;
    stops.forEach(function (f) { f(); }); stops = [];
    timers.forEach(clearTimeout); timers = [];
    clearTimeout(rz);
    cancelAnimationFrame(raf); raf = 0; cancelAnimationFrame(jumpRaf); jumpRaf = 0;
    if (gl) {
      Object.keys(tex).forEach(function (k) { gl.deleteTexture(tex[k]); });
      if (dummy) gl.deleteTexture(dummy);
      if (prog) gl.deleteProgram(prog);
      gl = null; glReady = false;
    }
    if (window.__scene === api) delete window.__scene;
  }
  var pin = doc.getElementById('sc-pin'), canvas = doc.getElementById('sc-gl'), scr = doc.getElementById('sc-scr');
  var h1 = doc.getElementById('sc-h1'), lede = doc.getElementById('sc-lede'), veille = doc.getElementById('sc-veille'), cue = doc.getElementById('sc-cue');
  var arts = [].slice.call(sec.querySelectorAll('.sc-b'));
  var AR = arts.map(function (a) { var fl = a.querySelector('.sc-b-fig-flow'); return { txt: a.querySelector('.sc-b-txt'), rel: a.querySelector('.sc-b-rel'), num: a.querySelector('.sc-b-num'), fl: fl, nodes: fl ? [].slice.call(fl.querySelectorAll('.sc-node')) : [] }; });
  var plaf = doc.getElementById('sc-plaf'), plafDark = doc.getElementById('sc-plaf-dark'), plafLight = doc.getElementById('sc-plaf-light'), tube = doc.getElementById('sc-tube');
  var live = doc.getElementById('sc-live'), chipT = doc.getElementById('sc-chip-t'), chip = doc.getElementById('sc-chip'), img = doc.getElementById('sc-scr-img');
    var qs = location.search;
  /* fenêtre trop basse (zoom à 200 %, téléphone à l'horizontale) : mise en page à plat, comme le script d'en-tête */
  var pinned = !P.reduced && !/[?&]flat/.test(qs) && window.innerHeight >= 480;
  var api = window.__scene = { pinned: pinned, gl: false, idx: -2, frames: 0, running: false, s: 0 };

  var clamp = P.clamp, lerp = P.lerp;
  function sm(a, b, v) { var t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }
  function seg(a, b, v) { return clamp((v - a) / (b - a)); }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function put(el, k, v) { var c = el.__c || (el.__c = {}); if (c[k] === v) return; c[k] = v; if (k.charAt(0) === '-') el.style.setProperty(k, v); else el.style[k] = v; }

  var BE = [
    { n: '01', nom: P.besoins[0].nom, rgb: [255, 128, 178], kind: 'tool', tex: null, real: T.reals[0] },
    { n: '02', nom: P.besoins[1].nom, rgb: [183, 156, 255], kind: 'site', tex: 'notifai', real: T.reals[1] },
    { n: '03', nom: P.besoins[2].nom, rgb: [255, 194, 26], kind: 'site', tex: 'phoenix', real: T.reals[2] },
    { n: '04', nom: P.besoins[3].nom, rgb: [62, 224, 198], kind: 'tool', tex: null, real: T.reals[3] }
  ];
  /* captures de l'écran : webp à la taille du plus grand écran (public/parcours/ecran) ; la première charge au démarrage, les autres à l'approche de leur besoin ou du tour de veille */
  var PHOTOS = { notifai: '/parcours/ecran/notifai.webp', phoenix: '/parcours/ecran/phoenix.webp', miria: '/parcours/ecran/miria.webp', nikolife: '/parcours/ecran/nikolife.webp' };
  var SITES = T.sites;
  var IDLE = ['notifai', 'phoenix', 'miria', 'nikolife'];
  /* tracé fin par capture : flou (niveau de mipmap), seuils */
  var EDGEP = { notifai: [1.3, .07, .16], phoenix: [1.9, .2, .4], miria: [1.6, .1, .2], nikolife: [1.6, .1, .2] };
  var TUNG = [255, 179, 107];

  /* chronologie, en hauteurs d'écran, depuis le haut de la piste */
  var T_B0 = .2, N_B = 4, L_B = .62, L_R = .2, L_P = .03;   /* ouverture ; nombre de besoins ; longueur d'un besoin ; rideau ; plafonnier */
  var TOTAL = T_B0 + N_B * L_B + L_R + L_P;               /* distance défilée ; la piste mesure TOTAL + 1 écran */

  if (!pinned) { flatMode(); return stop; }
  root.classList.add('sc-pin');
  plaf.setAttribute('data-theme', 'sombre');

  /* ---------------------------------------------------------------- géométrie */
  var W = 1, H = 1, B = 60, PAD = 40, phone = false, vert = false, G = {}, sOpen = 1.6, sNeed = .6, h1H = 200;
  function numMetrics() {
    var d = { asc: .74, desc: 0, fA: .95, fD: .25 };
    try {
      var cs = getComputedStyle(arts[0].querySelector('.sc-b-num')), c = doc.createElement('canvas').getContext('2d');
      c.font = cs.fontWeight + ' 200px ' + cs.fontFamily;
      var m = c.measureText('0123456789');
      if (m.actualBoundingBoxAscent > 20 && m.fontBoundingBoxAscent) d = { asc: m.actualBoundingBoxAscent / 200, desc: Math.max(0, m.actualBoundingBoxDescent) / 200, fA: m.fontBoundingBoxAscent / 200, fD: m.fontBoundingBoxDescent / 200 };
    } catch (e) {}
    return d;
  }
  function measure() {
    /* the stylesheet drew the first layout (ouverture.css): from here the script owns it */
    var premiere = !root.classList.contains('sc-mesure');
    root.classList.add('sc-mesure');
    W = pin.clientWidth; H = pin.clientHeight; phone = W < 900; vert = W < 600;
    B = P.barre ? P.barre.offsetHeight : 60;
    PAD = Math.max(20, Math.min(56, W * .034));
    L_B = phone ? .48 : .62;   /* un téléphone est haut : la même distance défilée en pixels demande moins de hauteurs d'écran */
    TOTAL = T_B0 + N_B * L_B + L_R + L_P;
    sec.style.height = Math.round((TOTAL + 1) * H) + 'px';
    var natW = 1, i, sp = h1.children, tsave = h1.style.transform;
    h1.style.transform = 'none';
    /* offsetWidth ignores the entrance animation's transform (the old getBoundingClientRect read .97 x the width when
       the script ran early and 1 x when it ran late: the title size depended on the network). .97 keeps the look validated so far. */
    for (i = 0; i < sp.length; i++) natW = Math.max(natW, sp[i].offsetWidth * .97);
    h1H = h1.offsetHeight;
    h1.style.transform = tsave;
    var x, y, w, h, relY, colW, h1y, ledeY, txtY, yO;
    if (!phone) {
      /* tout doit tenir dans la fenêtre : écran, pied d'écran, relevé et boutons, avec une marge en bas.
         Fenêtre basse : la phrase de présentation de la réalisation est retirée (elle reste dans la planche). */
      pin.classList.toggle('sc-court', H - B < 600);
      var relH = 262, relW = 0, it;
      for (it = 0; it < 4; it++) {
        w = Math.max(220, Math.min(W * .53, (H - B - 122 - relH) * 1.6)); h = w / 1.6;
        /* le relevé garde sa propre largeur, calée à droite : il ne se replie pas quand l'écran rétrécit */
        relW = Math.max(w, Math.min(W * .53, 600));
        pin.style.setProperty('--scr-w', w.toFixed(1) + 'px'); pin.style.setProperty('--rel-w', relW.toFixed(1) + 'px');
        var mx = 0;
        arts.forEach(function (a) { var r = a.querySelector('.sc-b-rel'); mx = Math.max(mx, r.offsetHeight); });
        var nr = mx + 10;
        if (Math.abs(nr - relH) < 4) break;
        relH = nr;
      }
      var free = H - B - (h + 58 + relH);
      y = B + Math.max(28, Math.min(free - 22, free / 2 + 18));
      x = W - PAD - 16 - w; relY = y + h + 58; colW = x - PAD - 36;
      pin.style.setProperty('--rel-x', (x + w - relW).toFixed(1) + 'px');
      h1y = B + 34; sNeed = .6; sOpen = Math.max(1, Math.min(1.9, colW / natW));
      ledeY = h1y + h1H * sOpen + 26; txtY = h1y + h1H * sNeed + 30; yO = y;
      /* chiffre géant : entier dans la fenêtre, entre le texte du besoin et le bas (mesure de l'encre réelle des chiffres) */
      pin.style.setProperty('--col-w', colW.toFixed(1) + 'px');
      var txtMax = 0;
      arts.forEach(function (a) { txtMax = Math.max(txtMax, a.querySelector('.sc-b-txt').offsetHeight); });
      var nm = numMetrics(), availN = H - 24 - (txtY + txtMax + 20);
      var fsN = Math.min(W * .31, H * .5, availN / nm.asc);
      if (fsN < 64) pin.style.setProperty('--num-on', '0');
      else {
        var baseN = (fsN - (nm.fA + nm.fD) * fsN) / 2 + nm.fA * fsN;
        pin.style.setProperty('--num-on', '1');
        pin.style.setProperty('--num-fs', fsN.toFixed(1) + 'px');
        pin.style.setProperty('--num-top', (H - 24 - nm.desc * fsN - baseN).toFixed(1) + 'px');
      }
    } else {
      w = W - 2 * PAD; h = Math.round(vert ? clamp(w * .5, 150, w * .82) : w / 1.6); x = PAD; y = B + 36; colW = w;
      h1y = B + 18; sOpen = 1; sNeed = 1;
      ledeY = h1y + h1H + 12;
      yO = ledeY + Math.max(48, lede.offsetHeight) + 30; relY = y + h + 62; txtY = y + h + 38;
      if (vert) {
        pin.style.setProperty('--col-w', colW.toFixed(1) + 'px');
        var need = 0;
        arts.forEach(function (a) { need = Math.max(need, a.querySelector('.sc-b-txt').offsetHeight + 14 + a.querySelector('.sc-b-rel').offsetHeight); });
        var hMax = H - 66 - need - (y + 38);
        h = Math.round(clamp(Math.min(h, hMax), 110, h)); txtY = y + h + 38; relY = y + h + 62;
      }
      yO = Math.min(yO + Math.max(0, (H - 96 - h - yO) * .42), H - h - 90);
    }
    G = { x: x, y: y, w: w, h: h, yO: yO, relY: relY, colW: colW };
    if (premiere) h1.style.transform = 'scale(' + (phone ? 1 : sOpen).toFixed(4) + ')';
    var st = pin.style;
    st.setProperty('--scr-x', x.toFixed(1) + 'px'); st.setProperty('--scr-y', y.toFixed(1) + 'px');
    st.setProperty('--scr-w', w.toFixed(1) + 'px'); st.setProperty('--scr-h', h.toFixed(1) + 'px');
    st.setProperty('--col-w', colW.toFixed(1) + 'px'); st.setProperty('--h1-y', h1y.toFixed(1) + 'px');
    st.setProperty('--lede-y', ledeY.toFixed(1) + 'px'); st.setProperty('--txt-y', txtY.toFixed(1) + 'px'); st.setProperty('--rel-y', relY.toFixed(1) + 'px');
    if (phone) arts.forEach(function (a) { var t = a.querySelector('.sc-b-txt'); a.style.setProperty('--rel-y', (txtY + t.offsetHeight + 14).toFixed(1) + 'px'); });
    else arts.forEach(function (a) { a.style.removeProperty('--rel-y'); });
    fitNodes();
    sizeGL();
    dirty = true;
  }
  /* cartes du schéma : le texte réduit jusqu'à tenir dans son cadre (fenêtres basses) */
  function fitNodes() {
    AR.forEach(function (r) {
      if (!r.fl) return;
      var k = 1, n = 0;
      var over = function () { return r.nodes.some(function (nd) { return nd.scrollHeight > nd.clientHeight + 1 || nd.scrollWidth > nd.clientWidth + 1; }); };
      r.fl.style.setProperty('--nk', '1');
      r.fl.classList.remove('sc-serre');
      /* téléphone : tailles fixes ; écran trop bas pour deux lignes par carte, on garde le titre seul */
      if (vert) { r.fl.classList.toggle('sc-serre', G.h * .27 < 42); return; }
      if (!over()) return;
      /* d'abord retirer l'étiquette « Ce qui arrive… », puis réduire le texte */
      r.fl.classList.add('sc-serre');
      while (n++ < 8 && over()) { k -= .05; r.fl.style.setProperty('--nk', k.toFixed(2)); }
    });
  }

  /* ---------------------------------------------------------------- WebGL */
  var VS = '#version 300 es\nin vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }';
  var FS = '#version 300 es\nprecision highp float;\n' +
  'uniform sampler2D uA; uniform sampler2D uB;\n' +
  'uniform vec2 uRes; uniform vec2 uCrop; uniform vec4 uRect;\n' +
  'uniform float uT, uMix, uLit, uDpr, uBloom, uBoot, uBr, uTint, uSpill, uFade, uSch, uVert, uEp, uScan, uMat, uPix, uVeille;\n' +
  'uniform vec3 uCol, uN, uEdgeP;\n' +
  'out vec4 o;\n' +
  'float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }\n' +
  'float dustLayer(vec2 p, float scale, float seed){\n' +
  '  p.y += uT*7.*uDpr*(seed*.3+.7); p.x += sin(uT*.15+seed)*20.*uDpr;\n' +
  '  vec2 g = p/(scale*uDpr); vec2 id = floor(g); vec2 f = fract(g);\n' +
  '  float r = hash(id+seed);\n' +
  '  vec2 pos = .5 + .32*vec2(sin(uT*(.25+r*.4)+r*40.), cos(uT*(.2+r*.35)+r*21.));\n' +
  '  float d = length(f-pos)*scale;\n' +
  '  float tw = .5+.5*sin(uT*(.7+r*1.4)+r*60.);\n' +
  '  return step(.5,r)*tw*smoothstep(1.7,.2,d);\n' +
  '}\n' +
  'float lumf(vec3 c){ return dot(c, vec3(.2126,.7152,.0722)); }\n' +
  /* contenu : capture (A/B) ou schéma procédural */
  'vec3 tex2(vec2 uv, float lod){ uv = (uv-.5)*uCrop+.5; return mix(textureLod(uB,uv,lod).rgb, textureLod(uA,uv,lod).rgb, uMix); }\n' +
  'float gridL(vec2 uv, float lod){\n' +
  '  vec2 cells = vec2(24., 24.*uRect.w/uRect.z); vec2 g = uv*cells; vec2 gf = fract(g); vec2 fw = fwidth(g);\n' +
  '  float l = max(1.-smoothstep(0.,max(fw.x,.001)*1.1,gf.x), 1.-smoothstep(0.,max(fw.y,.001)*1.1,gf.y));\n' +
  '  return l*(1.-smoothstep(1.,3.5,lod));\n' +
  '}\n' +
  'vec3 schema(vec2 uv, float lod){\n' +
  '  float soft = .002 + lod*.008; vec3 a = vec3(1.,1.,1.); float ar = uRect.z/uRect.w;\n' +
  '  vec3 c = vec3(.028,.031,.038) + vec3(.05)*gridL(uv,lod);\n' +
  '  for(int k=0;k<3;k++){\n' +
  '    float fk = float(k); float u = k==0?uN.x:(k==1?uN.y:uN.z);\n' +
  '    vec2 cen, hs;\n' +
  '    if(uVert>.5){ cen = vec2(.5, .18+.32*fk); hs = vec2(.46,.135); } else { cen = vec2(.175+.325*fk,.52); hs = vec2(.135,.36); }\n' +
  '    vec2 d = abs((uv-cen)*vec2(ar,1.)) - hs*vec2(ar,1.);\n' +
  '    float sd = length(max(d,0.)) + min(max(d.x,d.y),0.);\n' +
  '    float fill = 1.-smoothstep(-soft,soft,sd);\n' +
  '    float w = .0028 + soft*.5; float ring = exp(-sd*sd/(2.*w*w));\n' +
  '    float glow = exp(-max(sd,0.)/.05);\n' +
  '    c += uCol*((fill*.13 + ring*.95)*(.16+.84*u) + glow*.2*u);\n' +
  '    if(k<2){\n' +
  '      float nu = k==0?uN.y:uN.z;\n' +
  '      float lx = uVert>.5 ? abs(uv.x-.5)*ar : abs(uv.y-cen.y);\n' +
  '      float sx = uVert>.5 ? (uv.y-(cen.y+hs.y)) : ((uv.x-(cen.x+hs.x))*ar);\n' +
  '      float gap = uVert>.5 ? (.32-2.*hs.y) : ((.325-2.*hs.x)*ar);\n' +
  '      float on = step(0.,sx)*step(sx,gap);\n' +
  '      c += uCol*on*exp(-lx*lx/(2.*.0026*.0026))*(.18+.82*nu)*.9;\n' +
  '    }\n' +
  '  }\n' +
  '  return c;\n' +
  '}\n' +
  'vec3 content(vec2 uv, float lod){ return uSch>.5 ? schema(uv,lod) : tex2(uv,lod); }\n' +
  /* trait fin (Sobel sur la luminance floutée) */
  'float lum2(vec2 uv, float lod){ return lumf(tex2(uv,lod)); }\n' +
  'vec2 grad(vec2 uv, float lod){\n' +
  '  vec2 px = 1.4/uRect.zw*uDpr;\n' +
  '  float tl=lum2(uv+vec2(-px.x,-px.y),lod), t=lum2(uv+vec2(0.,-px.y),lod), tr=lum2(uv+vec2(px.x,-px.y),lod);\n' +
  '  float l=lum2(uv+vec2(-px.x,0.),lod), r=lum2(uv+vec2(px.x,0.),lod);\n' +
  '  float bl=lum2(uv+vec2(-px.x,px.y),lod), b=lum2(uv+vec2(0.,px.y),lod), br=lum2(uv+vec2(px.x,px.y),lod);\n' +
  '  return vec2(-tl-2.*l-bl+tr+2.*r+br, -tl-2.*t-tr+bl+2.*b+br);\n' +
  '}\n' +
  'float edge(vec2 uv, float lod){\n' +
  '  vec2 g = grad(uv,lod); float m = length(g);\n' +
  '  if(m < .05) return 0.;\n' +
  '  vec2 n = g/m/uRect.zw*uDpr*1.1;\n' +
  '  float m1 = length(grad(uv+n,lod)), m2 = length(grad(uv-n,lod));\n' +
  '  return m*smoothstep(-.012,.0,m-max(m1,m2));\n' +
  '}\n' +
  /* l'écran composé : épure puis capture */
  'vec3 scr(vec2 uv, float lod){\n' +
  '  vec3 real = content(uv, lod);\n' +
  '  if(uSch>.5 || uScan>=1.) return real;\n' +
  '  vec3 bg = vec3(.028,.031,.038) + vec3(.05)*gridL(uv,0.);\n' +
  '  float e = 0.;\n' +
  '  if(uEp>.001){ float g = edge(uv, lod+uEdgeP.x); e = smoothstep(uEdgeP.y,uEdgeP.z,g); }\n' +
  '  vec3 img = bg + vec3(.9,.93,.97)*e*uEp;\n' +
  '  img = uv.y < uScan ? real : img;\n' +
  '  float dyp = (uv.y-uScan)*uRect.w;\n' +
  '  float core = exp(-dyp*dyp/(2.*pow(.9*uDpr,2.)));\n' +
  '  float glw = dyp < 0. ? exp(dyp/(18.*uDpr))*.4 : exp(-dyp/(5.*uDpr))*.15;\n' +
  '  float on = smoothstep(0.,.02,uScan)*(1.-smoothstep(.985,1.,uScan));\n' +
  '  img += uCol*(core*1.2+glw)*on;\n' +
  '  return img;\n' +
  '}\n' +
  'void main(){\n' +
  '  vec2 p = vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y);\n' +
  '  vec2 c = uRect.xy+uRect.zw*.5;\n' +
  '  vec2 q = clamp(p, uRect.xy, uRect.xy+uRect.zw);\n' +
  '  vec2 dv = p-q; float d = length(dv);\n' +
  '  float lodBase = max(0., log2(1440.*uCrop.x/uRect.z));\n' +
  '  float breath = .72+.28*sin(uT*1.1)*sin(uT*.37+1.);\n' +
  '  vec3 room = vec3(.026,.029,.037) + vec3(.012,.014,.02)*(p.y/uRes.y);\n' +
  '  float idle = 1.-uLit;\n' +
  '  vec2 tc = (p-c)/uRes.y;\n' +
  '  float halo = exp(-dot(tc*vec2(.75,1.),tc*vec2(.75,1.))*2.4);\n' +
  '  vec3 tung = vec3(1.,.62,.28);\n' +
  '  vec3 col = room + tung*halo*.05*breath*idle;\n' +
  /* halo de la couleur du besoin */
  '  vec2 tc2 = (p-c)/max(uRect.z,200.);\n' +
  '  float halo2 = exp(-dot(tc2*vec2(.7,1.2),tc2*vec2(.7,1.2))*1.5);\n' +
  '  col += uCol*halo2*uTint*.11;\n' +
  '  vec2 bd = normalize(vec2(-.55,.84));\n' +
  '  vec2 bp = p-vec2(uRes.x*.82,-40.*uDpr);\n' +
  '  float along = dot(bp,bd), across = dot(bp,vec2(-bd.y,bd.x))/uRes.y;\n' +
  '  float beam = exp(-across*across*38.)*smoothstep(-100.,200.,along)*smoothstep(uRes.y*1.5,uRes.y*.3,along);\n' +
  '  col += tung*beam*.05*breath*idle;\n' +
  '  float lod = clamp(lodBase+3.+log2(1.+d/(26.*uDpr)), 3., 9.);\n' +
  '  vec3 sp = content((q-uRect.xy)/uRect.zw, lod);\n' +
  '  float k = exp(-d/(.44*uRes.y))*.62;\n' +
  '  float eff = uLit*(.45+.55*uBloom) + .34*idle*uVeille;\n' +
  '  vec3 spill = sp*k*eff*uSpill;\n' +
  '  float cap = mix(.5,.17,smoothstep(0.,260.*uDpr,d))*mix(1.,.7,uLit);\n' +
  '  float L = lumf(spill); spill *= min(1., cap/max(L,1e-4));\n' +
  '  col += spill;\n' +
  '  float bot = uRect.y+uRect.w, gap = 12.*uDpr;\n' +
  '  if(p.y>bot+gap && p.x>uRect.x && p.x<uRect.x+uRect.z && uRect.z<uRes.x*.9){\n' +
  '    float k2 = (p.y-bot-gap)/(uRect.w*.3);\n' +
  '    if(k2<1.){\n' +
  '      float ux = (p.x-uRect.x)/uRect.z;\n' +
  '      vec3 rf = content(vec2(ux, 1.-(p.y-bot)/uRect.w), lodBase+1.6);\n' +
  '      col += rf*(1.-k2)*(1.-k2)*mix(.2,.34,uLit)*uSpill*smoothstep(0.,.1,ux)*smoothstep(1.,.9,ux)*step(700.*uDpr,uRes.x);\n' +
  '    }\n' +
  '  }\n' +
  '  float dl = (dustLayer(p,64.,1.)+dustLayer(p,120.,7.)*.8+dustLayer(p,38.,3.)*.5);\n' +
  '  vec3 dustC = tung*(beam*.9+halo*.55)*idle*.6 + (sp/max(lumf(sp),.05))*k*eff*1.2*uSpill + uCol*halo2*uTint*.5;\n' +
  '  col += dl*dustC*.55;\n' +
  '  float grain = hash(gl_FragCoord.xy+fract(uT)*91.)-.5;\n' +
  '  if(d<=0.){\n' +
  '    vec2 uv = (p-uRect.xy)/uRect.zw;\n' +
  '    float gl2 = step(.93,hash(vec2(floor(uv.y*70.),floor(uT*24.))))*(1.-uBoot)*step(uBoot,.99);\n' +
  '    vec3 im = scr(uv+vec2(gl2*.025,0.), lodBase);\n' +
  '    if(uMat>.001){\n' +
  '      float cell = max(2.,uPix*uDpr);\n' +
  '      vec2 pp = p-uRect.xy; vec2 cuv = (floor(pp/cell)+.5)*cell/uRect.zw;\n' +
  '      vec3 cc = scr(cuv, lodBase+log2(max(1.,cell/uDpr))*.75);\n' +
  '      vec2 f = fract(pp/cell)-.5;\n' +
  '      float dm = smoothstep(.5,.3,length(f));\n' +
  '      vec3 px = cc*dm*1.25 + uCol*dm*.05;\n' +
  '      im = mix(im, px, uMat);\n' +
  '    }\n' +
  '    im = mix(vec3(lumf(im)), im, 1.14);\n' +
  '    vec3 glass = im*uBr*mix(.94,1.,breath);\n' +
  '    glass *= 1.-.14*idle*uVeille*smoothstep(.2,.9,length((p-c)/uRect.zw));\n' +
  '    float scan = .97+.03*sin(p.y/uDpr*2.2);\n' +
  '    vec3 lit = glass*scan;\n' +
  '    lit += (hash(p)-.5)*.02;\n' +
  '    float edg = smoothstep(0.,14.*uDpr,min(min(p.x-uRect.x,uRect.x+uRect.z-p.x),min(p.y-uRect.y,uRect.y+uRect.w-p.y)));\n' +
  '    lit *= mix(.86,1.,edg);\n' +
  '    lit += vec3(.9,.95,1.)*.5*smoothstep(.2,0.,abs(uBoot-.1))*step(uBoot,.99);\n' +
  '    lit = mix(lit, vec3(.027,.031,.039), uFade);\n' +
  '    col = lit;\n' +
  '  }\n' +
  '  col += grain*.012;\n' +
  '  o = vec4(col,1.);\n' +
  '}';

  var rz = 0;
  var gl = null, prog = null, U = {}, tex = {}, dummy = null, glReady = false;
  var DPR = 1, GW = 1, GH = 1;
  function initGL() {
    if (/[?&]nogl/.test(qs)) return false;
    gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return false;
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(o)); return null; } return o; }
    var v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS);
    if (!v || !f) return false;
    prog = gl.createProgram(); gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog)); return false; }
    gl.useProgram(prog);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ['uA', 'uB', 'uRes', 'uCrop', 'uRect', 'uT', 'uMix', 'uLit', 'uDpr', 'uBloom', 'uBoot', 'uBr', 'uTint', 'uSpill', 'uFade', 'uSch', 'uVert', 'uEp', 'uScan', 'uMat', 'uPix', 'uVeille', 'uCol', 'uN', 'uEdgeP'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1);
    dummy = makeTex(null);
    on(canvas, 'webglcontextlost', function (e) { e.preventDefault(); glReady = false; });
    on(canvas, 'webglcontextrestored', function () { location.reload(); });
    return true;
  }
  function makeTex(src) {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([8, 9, 12, 255]));
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  var asked = {};
  function loadPhoto(k) {
    if (asked[k] || !gl) return;
    asked[k] = 1;
    var im = new Image(); im.decoding = 'async';
    if (k === IDLE[0]) im.fetchPriority = 'high';
    im.onload = function () { if (!alive || !gl) return; tex[k] = makeTex(im); if (k === IDLE[0] && intro && !intro.t0) intro.t0 = performance.now() + 350; kick(); };
    im.onerror = function () { if (alive) delete asked[k]; };
    im.src = PHOTOS[k];
  }
  function sizeGL() {
    if (!gl) return;
    DPR = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 1.5);
    var w = Math.max(1, Math.round(W * DPR)), h = Math.max(1, Math.round(H * DPR));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); GW = w; GH = h;
  }

  /* ---------------------------------------------------------------- état */
  var E = { cur: 'notifai', prev: 'notifai', mix: 1, lit: 0, boot: 1, bloom: 1, col: TUNG.slice(), colT: TUNG.slice(), tint: 0, sch: 0 };
  var S = { idx: -1, u: 0, u0: 0, mat: 0, ep: 0, scan: 2, n: [0, 0, 0], rect: [0, 0, 1, 1], fade: 0, spill: 1, vis: false };
  var dirty = true, anim = null, raf = 0, lastT = 0, lastDraw = 0, inView = true, idleT0 = 0, idleIdx = 0, lastIdx = null, jumping = false, transit = false;
  var FLICK = [[0, 0], [.07, .75], [.12, .1], [.22, .9], [.29, .25], [.37, 1], [.46, .55], [.58, 1]];
  function flick(t) {
    if (t >= FLICK[FLICK.length - 1][0]) return 1;
    for (var i = 1; i < FLICK.length; i++) if (t <= FLICK[i][0]) { var a = FLICK[i - 1], b = FLICK[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); }
    return 1;
  }
  /* entrée sur le site : l'écran en veille s'allume en scintillant, une fois */
  var intro = null, introK = 1;
  function endIntro() { intro = null; introK = 1; root.classList.remove('sc-intro'); }
  function startOn() { anim = { kind: 'on', t0: performance.now(), dur: 1500 }; E.lit = 0; E.boot = 0; E.bloom = 0; kick(); }
  function startOff() { anim = { kind: 'off', t0: performance.now(), dur: 260, from: E.lit }; kick(); }

  function setContent(idx) {
    if (idx < 0) { E.sch = 0; E.cur = E.prev = IDLE[idleIdx]; E.mix = 1; setChip(E.cur); }
    else if (BE[idx].kind === 'tool') { E.sch = 1; }
    else { E.sch = 0; E.cur = E.prev = BE[idx].tex; E.mix = 1; }
    if (!gl) fallbackImg();
  }
  function setChip(k) { if (chipT && SITES[k]) chipT.textContent = SITES[k]; }
  function fallbackImg() {
    var k = S.idx < 0 ? IDLE[idleIdx] : BE[S.idx].tex;
    if (k && img && img.getAttribute('src') !== PHOTOS[k]) img.setAttribute('src', PHOTOS[k]);
  }
  function labelFor(i) {
    if (i < 0) return T.ecranVeille;
    var b = BE[i];
    return (b.kind === 'tool' ? T.ecranOutil : T.ecranSite).replace('{projet}', b.real);
  }

  /* ---------------------------------------------------------------- mise à jour depuis le défilement */
  var TUBEK = [[0, 0], [.1, 0], [.12, .9], [.15, .08], [.2, 1], [.23, .15], [.3, 1], [.33, .45], [.4, 1], [1, 1]];
  function tubeAt(p) { for (var i = 1; i < TUBEK.length; i++) if (p <= TUBEK[i][0]) { var a = TUBEK[i - 1], b = TUBEK[i]; return a[1] + (b[1] - a[1]) * (p - a[0]) / (b[0] - a[0]); } return 1; }

  function update() {
    var r = sec.getBoundingClientRect();
    var s = -r.top, vis = r.bottom > 0 && r.top < H;
    S.vis = vis; api.s = s;
    var u0 = (s / H - T_B0) / L_B;      /* en longueurs de besoin : 0 = début du besoin 01 ; i = début du besoin i+1 */
    S.u0 = u0;
    var idx = u0 < 0 ? -1 : Math.min(N_B - 1, Math.floor(u0));
    var rp = clamp((u0 - N_B) * L_B / L_R), pp = clamp(((u0 - N_B) * L_B - L_R) / L_P);
    var u = idx < 0 ? 0 : clamp(u0 - idx);
    if (jumping) { idx = lastIdx == null ? idx : lastIdx; }
    /* les captures des besoins se chargent à l'approche : dès le premier défilement, jusqu'à trois besoins plus loin */
    if (glReady && (s > 8 || idx >= 0)) for (var j = 0; j < N_B; j++) if (BE[j].tex && j <= idx + 3) loadPhoto(BE[j].tex);

    /* repère */
    if (!jumping) {
      if (idx < 0 || r.bottom < (P.barre ? P.barre.offsetHeight : 60) + 4) P.repere.set(-1, 0);
      else P.repere.set(idx, idx === N_B - 1 && u0 >= N_B ? 1 : seg(.12, .7, u));
    }

    /* changement de besoin : contenu, allumage, couleur, annonce */
    if (!jumping && idx !== lastIdx) {
      var prevI = lastIdx;
      lastIdx = idx; S.idx = idx; api.idx = idx;
      setContent(idx);
      var c = idx < 0 ? TUNG : BE[idx].rgb;
      E.colT = c.slice();
      scr.setAttribute('aria-label', labelFor(idx));
      if (idx >= 0) { startOn(); if (prevI !== null || vis) live.textContent = T.annonce.replace('{n}', BE[idx].n).replace('{besoin}', BE[idx].nom).replace('{projet}', BE[idx].real); }
      else { anim = null; E.lit = 0; E.boot = 1; E.bloom = 1; idleT0 = performance.now(); }
      kick();
    }
    S.idx = idx;
    var site = idx >= 0 && BE[idx].kind === 'site';

    /* matrice de points : maximum à chaque frontière entre deux états */
    var m = 0, i, d;
    for (i = 0; i < N_B; i++) {
      d = u0 - i;
      if (d >= 0 && d < .12) m = Math.max(m, 1 - sm(0, .12, d));
      else if (d < 0 && d > -.1) m = Math.max(m, sm(-.1, 0, d));
    }
    S.mat = m;

    /* phases du besoin courant */
    var f = seg(.02, .16, u), dims = seg(.06, .24, u);
    var fade = idx < 0 ? 0 : 1 - sm(.9, .98, u);
    if (idx === N_B - 1) fade = 1 - sm(0, .1, rp);
    S.ep = site ? sm(.04, .22, u) : 0;
    S.scan = idx < 0 ? 2 : site ? (u > .54 ? 2 : easeOut(seg(.24, .52, u))) : 2;
    S.n = [sm(.14, .24, u), sm(.24, .34, u), sm(.34, .44, u)];
    if (idx < 0) S.n = [0, 0, 0];
    S.spill = site ? .16 + .84 * clamp(S.scan > 1 ? 1 : S.scan) : 1;
    S.fade = sm(.74, .94, rp);
    if (!glReady) { put(img, 'visibility', idx < 0 || site ? 'visible' : 'hidden'); put(img, 'clipPath', 'inset(0 0 ' + (site ? (1 - Math.min(1, S.scan)) * 100 : 0).toFixed(1) + '% 0)'); }

    /* cadre, cotes */
    var coO = idx < 0 || jumping ? 0 : fade;
    put(scr, '--co', coO.toFixed(3));
    put(scr, '--f1', clamp(f * 4).toFixed(3)); put(scr, '--f2', clamp(f * 4 - 1).toFixed(3));
    put(scr, '--f3', clamp(f * 4 - 2).toFixed(3)); put(scr, '--f4', clamp(f * 4 - 3).toFixed(3));
    put(scr, '--hs', easeOut(seg(.0, .1, u)).toFixed(3));
    put(scr, '--d', dims.toFixed(3));
    put(scr, '--dn', seg(.1, .2, u).toFixed(3));

    /* titre et colonne de gauche */
    var hp = sm(-.3, .08, u0);
    var sc1 = phone ? 1 : lerp(sOpen, sNeed, hp);
    var h1o = phone ? 1 - sm(-.3, -.04, u0) : 1 - sm(0, .3, rp);
    put(h1, 'transform', 'scale(' + sc1.toFixed(4) + ')');
    put(h1, 'opacity', h1o.toFixed(3));
    var lo = phone ? 1 - sm(-.42, -.26, u0) : 1 - sm(-.34, -.1, u0);
    put(lede, 'opacity', lo.toFixed(3)); put(lede, 'visibility', lo < .02 ? 'hidden' : 'visible');
    var vo = phone ? 0 : 1 - sm(-.3, -.06, u0);
    put(veille, 'opacity', vo.toFixed(3)); put(veille, 'visibility', vo < .02 ? 'hidden' : 'visible');
    var co2 = 1 - sm(0, .25, s / H);
    put(cue, 'opacity', co2.toFixed(3));
    var chipo = idx < 0 ? 1 - sm(-.3, -.05, u0) : 0;
    put(chip, 'opacity', chipo.toFixed(3));

    /* articles */
    for (i = 0; i < arts.length; i++) {
      var ui = u0 - i, a = arts[i];
      var rd = i === N_B - 1 ? 1 - sm(0, .22, rp) : 1;
      var vi = sm(.03, .11, ui) * (i === N_B - 1 ? 1 - sm(.7, .9, rp) : 1 - sm(.9, .98, ui));
      if (jumping) vi = 0;
      put(a, 'opacity', vi.toFixed(3));
      put(a, 'visibility', vi < .02 ? 'hidden' : 'visible');
      var inert = vi < .35; if (a.inert !== inert) a.inert = inert;
      var uu = clamp(ui);
      if (vi > .01) {
        var tt = AR[i].txt, rr = AR[i].rel;
        put(tt, 'transform', 'translateY(' + ((1 - sm(.03, .11, ui)) * 18).toFixed(1) + 'px)');
        put(tt, 'opacity', rd.toFixed(3));
        var ro = sm(.14, .26, ui);
        put(rr, 'opacity', (ro * rd).toFixed(3)); put(rr, 'transform', 'translateY(' + ((1 - ro) * 14).toFixed(1) + 'px)');
        var nm = AR[i].num;
        put(nm, '--fill', seg(.08, .5, ui).toFixed(3)); put(nm, '--rd', rd.toFixed(3));
        var fl = AR[i].fl;
        if (fl) {
          for (var q = 0; q < 3; q++) put(AR[i].nodes[q], '--l', S.n[q].toFixed(3));
          put(fl, '--fo', (1 - sm(.66, .86, rp)).toFixed(3));
        }
      }
    }

    /* l'écran : repli en veille, passage de l'ouverture au besoin, rideau */
    var e = sm(.04, .72, rp);
    var baseY = phone ? lerp(G.yO, G.y, hp) : G.y;
    var cx0 = G.x + G.w / 2, cy0 = baseY + G.h / 2;
    var K = Math.max(W / G.w, H / G.h) * 1.03;
    var k = lerp(1, K, e), cx = lerp(cx0, W / 2, e), cy = lerp(cy0, H / 2, e);
    var rx = cx - G.w * k / 2, ry = cy - G.h * k / 2;
    S.rect = [rx, ry, G.w * k, G.h * k];
    put(scr, '--stand', (1 - sm(0, .25, rp)).toFixed(3));
    put(pin, '--tx', (rx - G.x).toFixed(2) + 'px'); put(pin, '--ty', (ry - G.y).toFixed(2) + 'px'); put(pin, '--k', k.toFixed(4));

    /* plafonnier */
    var dk = sm(.8, .94, rp);
    var flood = 0;   /* le plafonnier n'inonde plus de papier : la scène du savoir-faire prend le relais, dans la même pièce sombre */
    put(plafDark, 'opacity', dk.toFixed(3));
    put(plafDark, 'visibility', dk < .01 ? 'hidden' : 'visible');
    put(plafDark, '--to', sm(.82, .95, rp).toFixed(3));
    put(plafDark, '--ty2', ((1 - sm(.8, .95, rp)) * 24).toFixed(1) + 'px');
    put(tube, '--tube', (rp >= 1 ? tubeAt(pp) * (1 - sm(.6, .95, pp)) : 0).toFixed(3));
    put(tube, 'display', flood > .95 ? 'none' : '');
    put(plafLight, 'clipPath', 'inset(' + (50 - 50 * flood).toFixed(2) + '% 0)');
    put(plafLight, 'visibility', flood > 0 ? 'visible' : 'hidden');
    var th = flood >= .94 ? 'papier' : 'sombre';
    if (plaf.getAttribute('data-theme') !== th) plaf.setAttribute('data-theme', th);
    S.rp = rp; S.pp = pp;
    api.rp = rp;

    S.stand = 1;
    dirty = false;
    return vis;
  }

  /* ---------------------------------------------------------------- dessin et boucle */
  function canRun() { return glReady && inView && !doc.hidden; }
  function kick() { if (!raf && canRun()) { api.running = true; raf = requestAnimationFrame(tick); } }
  function tick(now) {
    raf = 0;
    if (!canRun()) { api.running = false; return; }
    var dt = lastT ? Math.min(100, now - lastT) : 16; lastT = now;
    if (now - lastDraw < 28) { raf = requestAnimationFrame(tick); return; }
    lastDraw = now;
    advance(now, dt);
    draw(now);
    raf = requestAnimationFrame(tick);
  }
  function advance(now, dt) {
    if (anim) {
      var t = clamp((now - anim.t0) / anim.dur);
      if (anim.kind === 'off') E.lit = anim.from * (1 - t);
      else {
        var sec2 = t * anim.dur / 1000;
        E.lit = Math.max(0, flick(sec2));
        E.boot = clamp(sec2 / .9);
        E.bloom = sm(.25, 1.2, sec2) * (1 + .18 * Math.exp(-Math.pow((sec2 - .95) / .22, 2)));
      }
      if (t >= 1) { if (anim.kind === 'on') { E.lit = 1; E.boot = 1; E.bloom = 1; } else E.lit = 0; anim = null; }
    }
    if (intro) {
      if (S.idx >= 0 || jumping) endIntro();
      else if (!intro.t0) { introK = 0; E.boot = 0; idleT0 = now; }
      else {
        var ti = (now - intro.t0) / 1000;
        if (ti < 0) { introK = 0; E.boot = 0; }
        else { introK = flick(ti) * sm(0, .12, ti); E.boot = clamp(ti / .9); }
        idleT0 = now;
        if (ti > 3.2) { E.boot = 1; endIntro(); }
      }
    }
    /* cycle de veille */
    if (S.idx < 0 && !jumping) {
      var T = (now - idleT0) / 1000, nxt = IDLE[(idleIdx + 1) % IDLE.length];
      if (T > 3.5) loadPhoto(nxt);   /* la suivante se charge trois secondes avant d'être montrée */
      if (T > 6.5 && tex[nxt]) {
        idleT0 = now; idleIdx = (idleIdx + 1) % IDLE.length;
        E.prev = E.cur; E.cur = IDLE[idleIdx]; E.mix = 0; setChip(E.cur);
      }
      if (E.mix < 1) E.mix = sm(0, 1, (now - idleT0) / 2400);
    }
    var kc = 1 - Math.exp(-dt / 170);
    for (var i = 0; i < 3; i++) E.col[i] += (E.colT[i] - E.col[i]) * kc;
    E.tint += ((S.idx < 0 ? 0 : 1) - E.tint) * kc;
  }
  var rgbKey = '';
  function draw(now) {
    if (!gl || !glReady) return;
    var a = tex[E.cur] || tex.notifai || dummy, b = tex[E.prev] || a;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b);
    var r = S.rect, asp = r[2] / Math.max(1, r[3]);
    var crop = asp >= 1.6 ? [1, 1.6 / asp] : [asp / 1.6, 1];
    var veilleF = S.idx < 0 ? introK : 0;
    var lit = jumping ? 0 : E.lit;
    var br = jumping ? .03 : S.idx < 0 ? lerp(.76, 1, E.lit) * lerp(.04, 1, introK) : lerp(.1, 1, E.lit);
    var matA = jumping ? 0 : sm(0, .1, S.mat);
    var pix = lerp(2, phone ? 20 : 30, Math.pow(S.mat, 1.15));
    gl.uniform2f(U.uRes, GW, GH); gl.uniform2f(U.uCrop, crop[0], crop[1]);
    gl.uniform4f(U.uRect, r[0] * DPR, r[1] * DPR, r[2] * DPR, r[3] * DPR);
    gl.uniform1f(U.uT, now / 1000); gl.uniform1f(U.uMix, E.mix); gl.uniform1f(U.uLit, lit); gl.uniform1f(U.uDpr, DPR);
    gl.uniform1f(U.uBloom, E.bloom); gl.uniform1f(U.uBoot, E.boot); gl.uniform1f(U.uBr, br);
    gl.uniform1f(U.uTint, E.tint * lit); gl.uniform1f(U.uSpill, S.spill); gl.uniform1f(U.uFade, S.fade);
    gl.uniform1f(U.uSch, E.sch); gl.uniform1f(U.uVert, vert ? 1 : 0);
    gl.uniform1f(U.uEp, S.ep); gl.uniform1f(U.uScan, S.scan); gl.uniform1f(U.uMat, matA); gl.uniform1f(U.uPix, pix);
    gl.uniform1f(U.uVeille, veilleF);
    gl.uniform3f(U.uCol, E.col[0] / 255, E.col[1] / 255, E.col[2] / 255);
    gl.uniform3f(U.uN, S.n[0], S.n[1], S.n[2]);
    var ep = EDGEP[E.cur] || EDGEP.notifai;
    if (phone && E.cur === 'phoenix') ep = [2.3, .25, .47];
    gl.uniform3f(U.uEdgeP, ep[0], ep[1], ep[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    api.frames++;
    applyVars(S.idx < 0 ? 0 : lit);
  }
  function applyVars(glow) {
    var rgb = Math.round(E.col[0]) + ',' + Math.round(E.col[1]) + ',' + Math.round(E.col[2]);
    if (rgb !== rgbKey) { rgbKey = rgb; pin.style.setProperty('--lit-rgb', rgb); }
    pin.style.setProperty('--glow', glow.toFixed(3));
  }

  /* ---------------------------------------------------------------- défilement piloté (repère) */
  var jumpRaf = 0, jumpSt = null, lastWrite = -1;
  function targetY(i) { return sec.getBoundingClientRect().top + window.pageYOffset + (T_B0 + (i + .7) * L_B) * H; }
  function cancelJump() { if (!jumpSt) return; cancelAnimationFrame(jumpRaf); finishJump(false); }
  function finishJump(arrived) {
    if (!jumpSt) return;
    var to = jumpSt.i; jumpSt = null; jumping = false;
    lastIdx = null; E.prev = E.cur;
    dirty = true; P.refresh();
  }
  function jumpTo(i, instant) {
    var y = targetY(i), from = window.pageYOffset;
    if (BE[i] && BE[i].tex) loadPhoto(BE[i].tex);
    if (jumpSt) { cancelAnimationFrame(jumpRaf); jumpSt = null; }
    if (instant || Math.abs(y - from) < 4) { window.scrollTo(0, y); lastIdx = null; dirty = true; P.refresh(); return; }
    jumping = true; lastWrite = -1; startOff();
    P.repere.set(i, .7);
    jumpSt = { i: i, from: from, to: y, t0: performance.now(), dur: 650 + Math.min(900, Math.abs(y - from) / H * 150) };
    (function step(now) {
      if (!jumpSt) return;
      if (lastWrite >= 0 && Math.abs(window.pageYOffset - lastWrite) > 2) { cancelJump(); return; }
      var t = clamp((now - jumpSt.t0) / jumpSt.dur), e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      lastWrite = jumpSt.from + (jumpSt.to - jumpSt.from) * e;
      window.scrollTo(0, lastWrite); lastWrite = window.pageYOffset;
      P.refresh();
      if (t < 1) jumpRaf = requestAnimationFrame(step); else finishJump(true);
    })(performance.now());
  }
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) { on(window, ev, function () { if (jumpSt) cancelJump(); }, { passive: true }); });
  on(doc, 'click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href^="#besoin-0"]');
    if (!a) return;
    var m = /^#besoin-0([1-4])$/.exec(a.getAttribute('href'));
    if (!m) return;
    e.preventDefault();
    jumpTo(+m[1] - 1);
    try { history.pushState(null, '', a.getAttribute('href')); } catch (x) {}
  }, true);

  /* ---------------------------------------------------------------- démarrage */
  glReady = initGL();
  api.gl = glReady;
  if (!glReady) root.classList.add('sc-nogl'); 
  measure();
  if (root.classList.contains('sc-intro')) {
    if (window.pageYOffset > 30 || /^#/.test(location.hash) || (window.TRANSITION && window.TRANSITION.retour)) root.classList.remove('sc-intro');
    else if (glReady) { intro = { t0: 0 }; introK = 0; E.boot = 0; later(function () { if (intro) { E.boot = 1; endIntro(); kick(); } else root.classList.remove('sc-intro'); }, 6000); }
    else later(function () { root.classList.remove('sc-intro'); }, 3400);
  }
  if (glReady) loadPhoto(IDLE[0]);
  idleT0 = performance.now();
  stops.push(P.on(function () {
    update();
    if (glReady && S.vis) { advance(performance.now(), 16); draw(performance.now()); }
    var was = inView; inView = S.vis;
    if (inView && !was) kick();
    if (inView) kick();
    if (!glReady) { fallbackImg(); for (var q = 0; q < 3; q++) E.col[q] = E.colT[q]; applyVars(S.idx < 0 ? 0 : 1); }
  }));
  on(window, 'resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (jumpSt) { cancelAnimationFrame(jumpRaf); jumpSt = null; } measure(); lastIdx = null; E.prev = E.cur; jumping = false; dirty = true; P.refresh(); requestAnimationFrame(function () { if (alive) { measure(); P.refresh(); } }); }, 60); });
  /* après hydratation, la page est souvent déjà chargée : l'événement load ne viendra plus */
  function onLoad() {
    measure(); P.refresh();
    var m = /^#besoin-0([1-4])$/.exec(location.hash);
    if (m) jumpTo(+m[1] - 1, true);
  }
  if (doc.readyState === 'complete') later(onLoad, 0); else on(window, 'load', onLoad);
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { if (alive) { measure(); P.refresh(); } });
  on(doc, 'visibilitychange', function () { if (!doc.hidden) kick(); });
  var mqRed = matchMedia('(prefers-reduced-motion: reduce)');
  if (mqRed.addEventListener) on(mqRed, 'change', function (e) { if (e.matches) location.reload(); });
  return stop;

  /* ---------------------------------------------------------------- mode à plat (sans mouvement) */
  function flatMode() {
    var cur = -1;
    function upd() {
      var mid = window.innerHeight * .4, idx = -1, p = 0;
      for (var i = 0; i < arts.length; i++) {
        var r = arts[i].getBoundingClientRect();
        if (r.top <= mid && r.bottom > mid) { idx = i; p = clamp((mid - r.top) / r.height); }
      }
      P.repere.set(idx, idx < 0 ? 0 : p);
    }
    stops.push(P.on(upd));
  }
}
