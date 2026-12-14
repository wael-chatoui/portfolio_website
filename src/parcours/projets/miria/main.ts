// @ts-nocheck -- near-verbatim port of refonte/parcours/projets/miria/miria.js (imperative canvas/DOM code, kept as is)
/* MIRIA.AI : la paroi de dos de livres (canevas 2D), le plateau de la scène 3, les scènes 1 à 5
   --------------------------------------------------------------------------
   Dépend de window.PARCOURS (socle), window.PROJET (projet) et window.TRANSITION.prete (facultatif).
   Port Next.js : demarrer(P) est lancé après l'hydratation par useDemarrage et renvoie la fonction d'arrêt.
   MONDE   Scènes 1 à 3 sur une seule paroi. Y = défilement du monde en hauteurs d'écran (0 à 8,8) :
           scène 1 [0 ; 1,7] (épinglée jusqu'à 0,7)   scène 2 [1,7 ; 4,0] (épinglée de 1,7 à 3,0)
           scène 3 [4,0 ; 8,8] (épinglée de 4,0 à 7,8). Tout dépend de Y : aucune minuterie, sauf
           l'ouverture (1,3 s, une fois) ; aucune boucle au repos, ni hors écran.
   PAROI   Trois rangées de dos de livres. Chaque dos est aussi une barre de niveau : sa partie basse s'allume
           en bleu Miria selon le niveau de la voix (env) et la distance au panneau actif (cx). Canevas 2D,
           redessiné seulement quand le défilement ou la taille changent. Mouvement réduit : un seul rendu.
   PLATEAU Trois panneaux (application, connaissances, backoffice) de 340 x 450 dans un cadre de 1132 x 484.
           Large (>= 1000 px) : les trois sont visibles, le panneau actif s'éclaire. Étroit : une caméra les
           fait défiler un par un. Tout passe par des variables CSS posées sur .mi-st (voir miria.css).
   Debug   window.__mi = { Y, pinned, frames } */
export function demarrer(P) {
  var PJ = window.PROJET, doc = document, root = doc.documentElement;
  var dead = false, offFrame = null, rafId = 0, timers = [];
  var monde = doc.getElementById('mi-monde');
  if (!P || !PJ || !monde) return undefined;
  var cv = doc.getElementById('mi-gl'), ctx = cv.getContext && cv.getContext('2d');
  var s1 = doc.getElementById('ouverture'), s2 = doc.getElementById('besoin'), s3 = doc.getElementById('outil');
  var s4 = doc.getElementById('livre'), s5 = doc.getElementById('suite');
  var ecran = doc.getElementById('mi-moniteur');
  var isles = doc.getElementById('mi-isles'), num2 = s2.querySelector('.mi-num2'), num3 = s3.querySelector('.mi-num3');
  var live = doc.getElementById('mi-live'), cadre = doc.getElementById('mi-cadre'), st = cadre && cadre.querySelector('.mi-st');
  var bas = s3.querySelector('.mi-s3-bas'), legs = [].slice.call(s3.querySelectorAll('.mi-leg')), regle = doc.getElementById('mi-regle');
  var pinned = PJ.pinned, clamp = P.clamp, lerp = P.lerp, sm = PJ.sm, seg = PJ.seg, put = PJ.put;
  var api = window.__mi = { Y: 0, pinned: pinned, frames: 0 };
  var W = 0, H = 0, DPR = 1, intro = { t: 1, run: false, t0: 0 }, venue = false, ready = false;

  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  /* ======================================================================= la paroi */
  var TONES = ['#0f1623', '#121b2b', '#0e1420', '#151d2d', '#19212f', '#1a1c26', '#221e1a'];
  var ROWS = [
    { base: .34, h0: .15, h1: .26, sc: .8, al: .6, par: .5 },
    { base: .66, h0: .17, h1: .28, sc: 1, al: .85, par: 1 },
    { base: .98, h0: .2, h1: .3, sc: 1.25, al: 1, par: 1.5 }
  ];
  var shelves = [], builtW = 0;
  var wall = { env: .3, cx: .72, t: 0, idle: 1 };
  function build() {
    shelves = []; builtW = W;
    var narrow = W < 700;
    ROWS.forEach(function (r, ri) {
      var R = rng(31 + ri * 17), x = -24, arr = [];
      while (x < W + 70) {
        /* un objet posé sur le rayon : lampe, pile de livres ou globe */
        if (x > 60 && R() < .04) {
          var ow = Math.round((44 + R() * 30) * r.sc * (narrow ? .8 : 1));
          arr.push({ x: x + 6, w: ow, obj: ['lampe', 'pile', 'globe'][Math.floor(R() * 3)], h: .6 + R() * .3, ph: R() * 6.28 });
          x += ow + 14;
          continue;
        }
        var w = Math.round((10 + R() * 20) * r.sc * (narrow ? .8 : 1)), bands = [], nb = Math.floor(R() * 3), b;
        for (b = 0; b < nb; b++) bands.push({ y: .08 + R() * .76, h: 2 + Math.floor(R() * 3), c: R() < .55 ? 'rgba(125,180,255,.34)' : 'rgba(235,231,223,.2)' });
        arr.push({ x: x, w: w, h: r.h0 + R() * (r.h1 - r.h0), tone: Math.floor(R() * TONES.length), lit: R() < .12, ph: R() * 6.28,
          bands: bands, label: R() < .38, lean: R() < .035 ? .1 + R() * .12 : 0 });
        x += w + 1 + R() * 2.4;
      }
      shelves.push(arr);
    });
  }
  /* objets posés sur les rayons (décor) */
  function objet(c, sp, x0, base, r, H) {
    var u = H * r.h0 * .9, cx = x0 + sp.w / 2, k;
    c.globalAlpha = r.al;
    if (sp.obj === 'pile') {
      for (k = 0; k < 4; k++) {
        var bw = sp.w * (.92 - k * .1), bh = u * .15;
        c.fillStyle = TONES[(k * 3 + Math.round(sp.ph)) % TONES.length]; c.fillRect(cx - bw / 2 + (k % 2) * 4, base - bh * (k + 1), bw, bh - 1.5);
        c.fillStyle = 'rgba(235,231,223,.2)'; c.fillRect(cx - bw / 2 + (k % 2) * 4, base - bh * (k + 1) + bh * .4, bw, 2);
      }
    } else if (sp.obj === 'globe') {
      c.fillStyle = '#1d2638'; c.fillRect(cx - 14, base - 5, 28, 5); c.fillRect(cx - 2, base - u * .38, 4, u * .38);
      c.beginPath(); c.arc(cx, base - u * .38 - u * .24, u * .24, 0, 6.2832); c.fillStyle = '#16233c'; c.fill();
      c.strokeStyle = 'rgba(125,180,255,.4)'; c.lineWidth = 1.3; c.stroke();
      c.beginPath(); c.ellipse(cx, base - u * .62, u * .24, u * .09, 0, 0, 6.2832); c.stroke();
      c.beginPath(); c.ellipse(cx, base - u * .62, u * .09, u * .24, 0, 0, 6.2832); c.stroke();
    } else {
      var hy = base - u * .85;
      c.fillStyle = '#1d2638'; c.fillRect(cx - 14, base - 5, 28, 5); c.fillRect(cx - 1.5, hy + 12, 3, u * .85 - 16);
      c.fillStyle = '#26324a'; c.beginPath(); c.moveTo(cx - 18, hy + 14); c.lineTo(cx + 18, hy + 14); c.lineTo(cx + 9, hy); c.lineTo(cx - 9, hy); c.closePath(); c.fill();
      c.globalCompositeOperation = 'lighter';
      var gl = c.createRadialGradient(cx, hy + 18, 0, cx, hy + 18, u * 1.1);
      gl.addColorStop(0, 'rgba(125,180,255,' + (.3 * r.al).toFixed(3) + ')'); gl.addColorStop(1, 'rgba(125,180,255,0)');
      c.fillStyle = gl; c.fillRect(cx - u * 1.1, hy - u * .4, u * 2.2, u * 1.9);
      c.globalCompositeOperation = 'source-over';
    }
    c.globalAlpha = 1;
  }
  function draw(Y) {
    if (!ctx || !ready) return;
    api.frames++;
    var w = Math.max(1, Math.round(W * DPR)), h = Math.max(1, Math.round(H * DPR));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    if (builtW !== W) build();
    var c = ctx, g, i, ri, sp, r, dx, base, sh, x0, y0, L, xn, d, f, wv, lh;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#080b11'); g.addColorStop(1, '#0b1018');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (ri = 0; ri < ROWS.length; ri++) {
      r = ROWS[ri]; base = r.base * H; dx = -(Y / 8.8) * r.par * 60;
      for (i = 0; i < shelves[ri].length; i++) {
        sp = shelves[ri][i]; x0 = sp.x + dx;
        if (x0 > W || x0 + sp.w < 0) continue;
        if (sp.obj) { objet(c, sp, x0, base, r, H); continue; }
        sh = sp.h * H; y0 = base - sh;
        c.globalAlpha = r.al;
        if (sp.lean) { c.save(); c.translate(x0, base); c.rotate(sp.lean); c.translate(-x0, -base); }
        c.fillStyle = TONES[sp.tone]; c.fillRect(x0, y0, sp.w, sh);
        c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(x0, y0, sp.w, 1.5); c.fillRect(x0, y0, 1, sh);
        c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x0 + sp.w - 1.5, y0, 1.5, sh);
        for (f = 0; f < sp.bands.length; f++) { c.fillStyle = sp.bands[f].c; c.fillRect(x0, y0 + sp.bands[f].y * sh, sp.w, sp.bands[f].h); }
        if (sp.label && sp.w > 13) { c.fillStyle = 'rgba(235,231,223,.16)'; c.fillRect(x0 + 2.5, y0 + sh * .3, sp.w - 5, Math.max(5, sh * .13)); }
        if (sp.lean) c.restore();
        xn = (x0 + sp.w / 2) / W; d = xn - wall.cx; f = Math.exp(-d * d * 8);
        wv = .5 + .5 * Math.sin(i * .42 + ri * 1.9 + wall.t * 5.2 + sp.ph * .3);
        L = wall.env * (.06 + .94 * f * wv) + .05 * wall.idle * (.5 + .5 * Math.sin(sp.ph + wall.t * 2));
        if (sp.lit) L = Math.max(L, .1 + .22 * wall.env);
        L = clamp(L);
        if (L > .02) {
          lh = sh * (.15 + .85 * L);
          g = c.createLinearGradient(0, y0 + sh, 0, y0 + sh - lh);
          g.addColorStop(0, 'rgba(3,122,255,' + (.62 * L).toFixed(3) + ')'); g.addColorStop(1, 'rgba(3,122,255,' + (.08 * L).toFixed(3) + ')');
          c.fillStyle = g; c.fillRect(x0, y0 + sh - lh, sp.w, lh);
          c.fillStyle = 'rgba(169,208,255,' + (.9 * L).toFixed(3) + ')'; c.fillRect(x0, y0 + sh - lh, sp.w, 2);
        }
      }
      c.globalAlpha = 1;
      /* petites plaques de repère fixées sous le rayon */
      for (i = 0; i < 9; i++) {
        x0 = ((i * 281 + ri * 97 + dx * .9) % (W + 160) + (W + 160)) % (W + 160) - 80;
        c.fillStyle = 'rgba(125,180,255,.22)'; c.fillRect(x0, base + 10, 26, 8);
        c.fillStyle = 'rgba(7,9,13,.55)'; c.fillRect(x0 + 3, base + 12.5, 12, 3);
      }
      c.fillStyle = '#1b2434'; c.fillRect(0, base, W, 6);
      c.fillStyle = 'rgba(125,180,255,.16)'; c.fillRect(0, base, W, 1);
      g = c.createLinearGradient(0, base + 6, 0, base + 40); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, base + 6, W, 34);
    }
    /* échelle de bibliothèque sur son rail, qui glisse lentement avec le défilement */
    var lx = W * .82 - Y * 16, rungs, ry;
    c.globalAlpha = .55;
    c.fillStyle = '#1d2638'; c.fillRect(0, H * .045, W, 5);
    c.fillStyle = 'rgba(125,180,255,.18)'; c.fillRect(0, H * .045, W, 1);
    c.fillStyle = '#222d42'; c.fillRect(lx, H * .045, 5, H * .6); c.fillRect(lx + 46, H * .045, 5, H * .6);
    rungs = Math.floor(H * .6 / 34);
    for (ry = 1; ry <= rungs; ry++) { c.fillRect(lx + 5, H * .045 + ry * 34, 41, 4); }
    c.fillStyle = 'rgba(125,180,255,.2)'; c.fillRect(lx - 3, H * .045 - 3, 57, 3);
    c.globalAlpha = 1;
    /* faisceaux de lumière bleutée qui tombent des rails */
    c.globalCompositeOperation = 'lighter';
    for (i = 0; i < 3; i++) {
      xn = W * (.18 + i * .32) - Y * 10 * (i + 1) * .5;
      g = c.createLinearGradient(xn, 0, xn + W * .14, H);
      g.addColorStop(0, 'rgba(125,180,255,.075)'); g.addColorStop(1, 'rgba(125,180,255,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(xn, 0); c.lineTo(xn + W * .09, 0); c.lineTo(xn + W * .3, H); c.lineTo(xn + W * .1, H); c.closePath(); c.fill();
    }
    /* lueur diffuse autour du panneau actif, puis vignette */
    g = c.createRadialGradient(wall.cx * W, H * .6, 0, wall.cx * W, H * .6, Math.max(W, H) * .6);
    g.addColorStop(0, 'rgba(3,122,255,' + (.2 * wall.env).toFixed(3) + ')'); g.addColorStop(1, 'rgba(3,122,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'source-over';
    g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .8);
    g.addColorStop(0, 'rgba(7,9,13,0)'); g.addColorStop(1, 'rgba(7,9,13,.7)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }

  /* ======================================================================= le plateau (scène 3) */
  var MS = {}, bars = [], barBase = [];
  if (st) {
    [].slice.call(st.querySelectorAll('.mi-msg-u, .mi-cap-a')).forEach(function (m) {
      var k = m.getAttribute('data-k'), t = m.querySelector('.t'), g = m.querySelector('.g');
      if (k && t && g) MS[k] = { t: t, full: g.textContent, n: -1 };
    });
    bars = [].slice.call(st.querySelectorAll('.mi-bars i'));
    barBase = bars.map(function (b) { return parseFloat(b.style.getPropertyValue('--b')) || .5; });
  }
  var tm = st && st.querySelector('[data-k="tm"]');
  function typed(k, p) {
    var m = MS[k]; if (!m) return;
    var n = Math.round(m.full.length * clamp(p));
    if (m.n === n) return;
    m.n = n; m.t.textContent = m.full.slice(0, n);
  }
  function setVars(o) { for (var k in o) put(st, '--' + k, typeof o[k] === 'number' ? o[k].toFixed(3) : o[k]); }
  var B6 = [0, .17, .34, .555, .745, 2];
  var lay = { k: 1, x: 0, y: 0, wide: true, legH: 0, lw: 0, pw: 340, tw: 1132 };

  function layout() {
    var B = P.barre ? P.barre.offsetHeight : 60, phone = W < 700;
    var pad = Math.min(56, Math.max(20, W * .034));
    if (lay.lw !== W + 'x' + H) { lay.lw = W + 'x' + H; lay.legH = bas.offsetHeight; }
    var top = B + (phone ? 54 : 14), bot = H - lay.legH - 14 - 14 - 10;
    var availH = Math.max(200, bot - top);
    lay.wide = W >= 1000;
    /* fenêtre large mais basse : les panneaux s'élargissent (jusqu'à 470) pour que le texte reste lisible à l'échelle réduite */
    lay.pw = 340;
    if (lay.wide && availH / 484 < (W - 2 * pad) / 1132) lay.pw = Math.round(Math.max(340, Math.min(470, ((W - 2 * pad) / (availH / 484) - 112) / 3)));
    lay.tw = 3 * lay.pw + 112;
    lay.k = Math.max(.5, Math.min(lay.wide ? (W - 2 * pad) / lay.tw : (W - 2 * pad) / 340, availH / 484, 1.5));
    lay.y = top + (availH - 484 * lay.k) / 2;
    lay.x = (W - lay.tw * lay.k) / 2;
  }

  var T3 = { q: [.025, .045], qt: [.05, .145], mic: [.15, .2], press: [.19, .215], vo: [.225, .285], ans: [.35, .365], at: [.37, .53],
    s1: [.6, .63], s2: [.645, .675], s3: [.69, .72], f1: [.57, .62], f2: [.76, .8], row: [.79, .83], act: [.85, .89], e1: [.84, .865], e2: [.875, .9], e3: [.91, .935], all: [.93, .985] };
  function iv(k, p) { return sm(T3[k][0], T3[k][1], p); }

  function plateau(Y) {
    var p = seg(4.0, 7.8, Y), i;
    layout();
    var A = sm(.555, .605, p), Bm = sm(.745, .795, p), all = iv('all', p);
    var w1 = 1 - A, w2 = A * (1 - Bm), w3 = A * Bm;
    var a1 = lerp(.4 + .6 * w1, 1, all), a2 = lerp(.4 + .6 * w2, 1, all), a3 = lerp(.4 + .6 * w3, 1, all);
    /* voix : la question (Léo), puis la réponse (Inès) ; le niveau suit le défilement */
    var gate = sm(.268, .285, p) * (1 - sm(.335, .345, p)) * .6 + sm(.345, .36, p) * (1 - sm(.535, .55, p)) * .95;
    var lv = gate * (.62 + .38 * Math.abs(Math.sin(p * 260)));
    var vo = iv('vo', p), press = iv('press', p) * (1 - sm(.215, .24, p));
    setVars({ a1: a1, a2: a2, a3: a3, q: iv('q', p), vo: vo, mic: clamp(iv('mic', p) * .6 + press * .6 + sm(.215, .24, p) * .4), lv: lv, ans: iv('ans', p),
      s1: iv('s1', p), s2: iv('s2', p), s3: iv('s3', p), f1: iv('f1', p), f2: iv('f2', p), row: iv('row', p), act: iv('act', p), e1: iv('e1', p), e2: iv('e2', p), e3: iv('e3', p) });
    typed('q', seg(T3.qt[0], T3.qt[1], p)); typed('a', seg(T3.at[0], T3.at[1], p));
    for (i = 0; i < bars.length; i++) put(bars[i], '--b', (barBase[i] * (.35 + .65 * Math.abs(Math.sin(i * .8 + p * 190)))).toFixed(2));
    if (tm) { var sec = Math.round(seg(.225, .56, p) * 31); var tx = '00:' + (sec < 10 ? '0' : '') + sec; if (tm.textContent !== tx) tm.textContent = tx; }

    /* caméra : large = cadre centré ; étroit = le panneau actif au centre */
    var idx = w2 + 2 * w3, cxp, tx0;
    if (lay.wide) { tx0 = lay.x; cxp = (lay.x + (lay.pw / 2 + (lay.pw + 56) * idx) * lay.k) / W; }
    else { tx0 = W / 2 - (170 + 396 * idx) * lay.k; cxp = .5; }
    put(cadre, '--pw', lay.pw + 'px');
    if (cadre.classList.contains('mi-bas') !== (lay.pw > 340)) cadre.classList.toggle('mi-bas', lay.pw > 340);
    if (cadre.classList.contains('mi-etroit') === lay.wide) cadre.classList.toggle('mi-etroit', !lay.wide);
    put(cadre, '--k', lay.k.toFixed(3));
    put(cadre, 'transform', 'translate3d(' + tx0.toFixed(1) + 'px,' + lay.y.toFixed(1) + 'px,0) scale(' + lay.k.toFixed(4) + ')');
    /* légendes : la précédente sort avant que la suivante entre */
    legs.forEach(function (lg, k) {
      var a0 = B6[k], a1_ = B6[k + 1];
      var ent = k === 0 ? 1 : sm(a0 + .006, a0 + .022, p), sor = k === 4 ? 0 : sm(a1_ - .022, a1_ - .006, p);
      put(lg, '--lo', (ent * (1 - sor)).toFixed(3));
      put(lg, '--ly', (ent < 1 ? (1 - ent) * 14 : -sor * 12).toFixed(1) + 'px');
    });
    put(regle, '--p', p.toFixed(4));
    put(num3, '--fill', p.toFixed(3));
    wall.env = clamp(.16 + .8 * lv + .22 * seg(.03, .145, p) * (1 - vo) + .3 * iv('act', p) * (1 - all * .5));
    wall.cx = cxp;
    return p;
  }

  /* ======================================================================= image */
  var last = { W: 0, H: 0 };
  function frame(s) {
    var rM = monde.getBoundingClientRect();
    var vis = rM.bottom > -20 && rM.top < s.vh + 20;
    if (vis) monde_(s, rM);
    if (pinned) fin_(s);
  }
  function monde_(s, rM) {
    W = cv.clientWidth || s.vw; H = cv.clientHeight || s.vh;
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    var Y = pinned ? -rM.top / H : 0;
    api.Y = Y;
    if (!pinned) root.style.setProperty('--mi-h1', s1.offsetHeight + 'px');
    wall.t = Y;
    if (pinned) {
      var p1 = seg(0, .7, Y);
      put(s1, '--s1p', p1.toFixed(3));
      if (!venue) put(ecran, '--on', intro.t.toFixed(3));
      /* scène 2 : les trois îlots se rejoignent, puis un trait relie chacun */
      var p2 = seg(1.75, 3.0, Y);
      put(isles, '--j', sm(.08, .62, p2).toFixed(3)); put(isles, '--j2', sm(.64, .9, p2).toFixed(3));
      put(num2, '--fill', p2.toFixed(3));
      put(num2, '--no', '1');
      /* niveau de la paroi hors scène 3 */
      var env = .2 + .1 * sm(0, 1.5, Y) + .3 * sm(.6, .9, p2) * (1 - sm(3.2, 3.9, Y));
      var cx = .72;
      if (Y >= 3.3) plateau(Y);
      else { wall.env = env; wall.cx = cx; wall.idle = 1; }
      if (Y >= 3.3 && Y < 4.0) { wall.env = lerp(env, wall.env, sm(3.3, 4.0, Y)); }
      wall.env *= intro.t;
      wall.t = Y;
    } else {
      wall.env = .38; wall.cx = .72; wall.t = 2.2;
    }
    if (pinned || last.W !== W || last.H !== H || !api.drawnFlat) { draw(Y); if (!pinned && ready) api.drawnFlat = true; }
    last.W = W; last.H = H;
    if (pinned) scene45(s);
  }

  /* scènes 4 et 5 : les fiches arrivent, les fenêtres se posent, la rangée de dos se déroule */
  function scene45(s) {
    var H0 = s.vh, r4 = s4.getBoundingClientRect(), r5 = s5.getBoundingClientRect();
    if (r4.bottom > -40 && r4.top < H0 + 40) {
      var ent = clamp((H0 - r4.top) / H0);
      put(doc.getElementById('mi-rang'), '--cp', sm(0, .22, ent).toFixed(3));
      put(doc.getElementById('mi-w2'), '--d2', sm(.3, .62, ent).toFixed(3));
      put(doc.getElementById('mi-w1'), '--d1', sm(.4, .74, ent).toFixed(3));
      put(doc.getElementById('mi-w3'), '--d3', sm(.62, .92, ent).toFixed(3));
      put(doc.getElementById('mi-w2'), '--par', ((clamp((H0 - r4.top) / (H0 + r4.height)) - .5) * -60).toFixed(1) + 'px');
      [].slice.call(doc.getElementById('mi-fiches').children).forEach(function (li, k) { put(li, '--in', sm(.16 + k * .08, .36 + k * .08, ent).toFixed(3)); });
    }
    if (r5.bottom > -40 && r5.top < H0 + 40) put(doc.getElementById('mi-mur'), '--rise', (.15 + .85 * sm(.05, .8, clamp((H0 - r5.top) / H0))).toFixed(3));
  }
  function fin_() {}

  /* ======================================================================= ouverture */
  function ouvrir() {
    root.classList.remove('mi-attente');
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
    var ref = doc.referrer.replace(location.origin, '').split('?')[0];
    venue = /^\/?(#.*)?$/.test(ref) && doc.referrer.indexOf(location.origin) === 0;
    ready = !!ctx;
    if (pinned && !P.reduced) {
      root.classList.add('mi-attente');
      intro.t = 0;
    }
    offFrame = P.on(frame);
    var go = false;
    function once() { if (go || dead) return; go = true; ouvrir(); }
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
    root.classList.remove('mi-attente');
  };
}
