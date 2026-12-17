// @ts-nocheck -- near-verbatim port of refonte/parcours/projets/flashscore/flashscore.js (imperative DOM code, kept as is)
/* FLASHSCORE : ce que le défilement fait avancer
   --------------------------------------------------------------------------
   Rien ne tourne sans PROJET.pinned : en mouvement réduit, avec ?flat ou sans JavaScript, la page reste dans son
   état final, lisible. Une seule boucle (celle du socle), appelée au défilement ou au redimensionnement ; chaque
   scène ne lit et n'écrit que si elle est à l'écran. Aucune animation tourne au repos.
   1 Ouverture, 4 et 5 : rien ici, elles sont à plat.
   2 Le besoin : les pages des matchs s'empilent (la première est déjà là).
   3 L'outil   : volets (le premier est déjà ouvert, les autres jusqu'à 0,25), barres (0,33-0,60), glissement vers la feuille (0,64-0,92). */
export function demarrer(P) {
  var PJ = window.PROJET;
  if (!P || !PJ || !PJ.pinned) return undefined;
  var dead = false;
  var doc = document, seg = PJ.seg, sm = PJ.sm, put = PJ.put;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || doc).querySelectorAll(s)); };

  /* ---------- éléments ---------- */
  var s2 = $('#besoin'), pgs = $$('.fs-pg');
  var s3 = $('#outil'), pan = $('#fs-pan'), tab = $('#fs-tab'), scan = $('#fs-scan');
  var lgs = $$('#fs-lgs .fs-lg'), trs = $$('#fs-feuille tbody tr'), vols = $$('.fs-vol'), pas = $$('.fs-pa');
  var geo = null, geoKey = '';

  /* ---------- géométrie des glissements (tableau vers feuille), mesurée une fois par taille de fenêtre ---------- */
  function rel(r, o) { return { l: r.left - o.left, t: r.top - o.top, w: r.width, h: r.height }; }
  function mesurer() {
    var o = pan.getBoundingClientRect(), g = [];
    for (var i = 0; i < lgs.length; i++) {
      var a = rel(lgs[i].querySelector('.fs-grs').getBoundingClientRect(), o);
      var ns = $$('td.n', trs[i]), r0 = ns[0].getBoundingClientRect(), r1 = ns[ns.length - 1].getBoundingClientRect();
      var b = rel({ left: r0.left, top: r0.top, width: r1.right - r0.left, height: r0.height }, o);
      var sy = Math.min(1, (b.h * .6) / a.h);
      g.push({ dx: b.l - a.l, dy: b.t + (b.h - a.h * sy) / 2 - a.t, sx: b.w / a.w, sy: sy });
      put(vols[i], 'left', a.l + 'px'); put(vols[i], 'top', a.t + 'px'); put(vols[i], 'width', a.w + 'px'); put(vols[i], 'height', a.h + 'px');
    }
    var tb = tab.getBoundingClientRect(), h0 = lgs[0].getBoundingClientRect(), hN = lgs[lgs.length - 1].getBoundingClientRect();
    geo = { g: g, y0: h0.top - tb.top, y1: hN.bottom - tb.top };
  }

  /* ---------- scène 2 ---------- */
  function scene2() {
    var p = P.prog(s2);
    for (var i = 0; i < pgs.length; i++) put(pgs[i], '--on', (i ? sm(i * .19 - .17, i * .19, p) : 1).toFixed(3));
  }

  /* ---------- scène 3 ---------- */
  var A0 = -.07, B0 = .33, C0 = .64;
  function scene3(s) {
    var p = P.prog(s3), i, f;
    var key = s.vw + 'x' + s.vh;
    if (!geo || key !== geoKey) { geoKey = key; mesurer(); }
    var narrow = s.vw < 900;
    for (i = 0; i < lgs.length; i++) {
      var o = sm(A0 + i * .05, A0 + i * .05 + .07, p);
      var x = sm(B0 + i * .04, B0 + i * .04 + .07, p);
      var c = B0 + i * .04 + .035, sc = Math.max(0, 1 - Math.abs(p - c) / .05);
      f = sm(C0 + i * .035, C0 + i * .035 + .1, p);
      put(lgs[i], '--o', o.toFixed(3));
      put(lgs[i], '--x', x.toFixed(3));
      put(lgs[i], '--sc', sc.toFixed(3));
      put(lgs[i], '--d', sm(.45, 1, f).toFixed(3));
      put(trs[i], '--f', sm(.8, 1, f).toFixed(3));
      var g = geo.g[i], v = vols[i];
      if (f <= 0 || f >= 1) { put(v, 'opacity', '0'); }
      else {
        var lift = Math.sin(Math.PI * f) * (narrow ? 10 : 26);
        put(v, 'transform', 'translate(' + (g.dx * f).toFixed(1) + 'px,' + (g.dy * f - lift).toFixed(1) + 'px) scale(' + (1 + (g.sx - 1) * f).toFixed(3) + ',' + (1 + (g.sy - 1) * f).toFixed(3) + ')');
        put(v, 'opacity', (Math.min(1, f * 14) * (1 - sm(.86, 1, f))).toFixed(3));
        put(v, '--f', f.toFixed(2));
      }
    }
    /* balayage : un trait lime descend le long des lignes pendant l'extraction */
    var sp = seg(B0 - .02, B0 + .3, p);
    put(scan, '--sv', (sp > 0 && sp < 1 ? Math.min(1, sp * 10, (1 - sp) * 10) : 0).toFixed(3));
    put(scan, '--sy', (geo.y0 + sp * (geo.y1 - geo.y0)).toFixed(1) + 'px');
    put(pan, '--sw', sm(C0 - .01, C0 + .1, p).toFixed(3));
    /* étapes */
    var act = p < B0 - .03 ? 0 : p < C0 - .02 ? 1 : 2;
    for (i = 0; i < pas.length; i++) pas[i].classList.toggle('on', i === act);
  }

  function visible(el, s) { var r = el.getBoundingClientRect(); return r.bottom > -40 && r.top < s.vh + 40; }
  var off = P.on(function (s) {
    if (visible(s2, s)) scene2();
    if (visible(s3, s)) scene3(s);
  });
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { if (dead) return; geo = null; P.refresh(); });
  return function arreter() { dead = true; if (off) off(); };
}
