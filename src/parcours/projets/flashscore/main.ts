// @ts-nocheck -- near-verbatim port of refonte/parcours/projets/flashscore/flashscore.js (imperative DOM code, kept as is)
/* FLASHSCORE : ce que le défilement fait avancer
   --------------------------------------------------------------------------
   Dépend de ../../socle.js (window.PARCOURS) et de ../projet.js (window.PROJET). Rien ne tourne sans PROJET.pinned :
   en mouvement réduit, avec ?flat ou sans JavaScript, la page reste dans son état final, lisible.
   Une seule boucle (celle du socle), appelée au défilement ou au redimensionnement ; chaque scène ne lit
   et n'écrit que si elle est à l'écran. Aucune animation tourne au repos.
   1 Ouverture : faisceaux qui s'inclinent, tableau qui monte, volets du bandeau, balayage sur l'écran.
   2 Le besoin : cartes de match qui défilent, pages tête-à-tête qui s'empilent, onglets qui s'ajoutent, lumière du stade qui monte.
   3 L'outil   : volets (0,03-0,36), statistiques (0,38-0,66), glissement vers la feuille (0,68-0,97) ; le stade s'éclaire avec la minute.
   4 Livré     : la chaîne se trace, les cinq stations se posent. */
export function demarrer(P) {
  var PJ = window.PROJET;
  if (!P || !PJ || !PJ.pinned) return undefined;
  var dead = false;
  var doc = document, seg = PJ.seg, sm = PJ.sm, put = PJ.put;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || doc).querySelectorAll(s)); };

  /* ---------- éléments ---------- */
  var s1 = $('#ouverture'), c1 = $('#fs-c1'), ticks = $$('.fs-tk'), balai = $('#fs-balai');
  var s2 = $('#besoin'), c2 = $('#fs-c2'), c3 = $('#fs-c3'), fond2 = $('#fs-fond2'), ogs = $$('.fs-og'), pgs = $$('.fs-pg');
  var s3 = $('#outil'), pan = $('#fs-pan'), tab = $('#fs-tab'), scan = $('#fs-scan'), feu = $('#fs-feu');
  var lgs = $$('.fs-lg'), trs = $$('#fs-feuille tbody tr'), vols = $$('.fs-vol'), pas = $$('.fs-pa');
  var minEl = $('#fs-min');
  var s4 = $('#livre'), chaine = $('#fs-chaine'), sts = $$('.fs-st'), formuleB = $('#fs-formule-b');

  var minute = '';
  var geo = null, geoKey = '';

  /* ---------- géométrie des glissements (tableau vers feuille), mesurée une fois par taille de fenêtre ---------- */
  function rel(r, o) { return { l: r.left - o.left, t: r.top - o.top, w: r.width, h: r.height }; }
  function mesurer() {
    var o = pan.getBoundingClientRect(), g = [];
    for (var i = 0; i < lgs.length; i++) {
      var a = rel(lgs[i].querySelector('.fs-grs').getBoundingClientRect(), o);
      var ns = $$('td.n', trs[i]), r0 = ns[0].getBoundingClientRect(), r1 = ns[ns.length - 1].getBoundingClientRect();
      var b = rel({ left: r0.left, top: r0.top, width: r1.right - r0.left, height: r0.height }, o);
      g.push({ a: a, dx: (b.l + b.w / 2) - (a.l + a.w / 2), dy: (b.t + b.h / 2) - (a.t + a.h / 2), sx: b.w / a.w, sy: Math.min(1, (b.h * .7) / a.h) });
      put(vols[i], 'left', a.l + 'px'); put(vols[i], 'top', a.t + 'px'); put(vols[i], 'width', a.w + 'px'); put(vols[i], 'height', a.h + 'px');
    }
    var tb = tab.getBoundingClientRect(), r0 = lgs[0].getBoundingClientRect(), rN = lgs[lgs.length - 1].getBoundingClientRect();
    geo = { g: g, y0: r0.top - tb.top, y1: rN.bottom - tb.top };
  }

  /* ---------- scène 1 ---------- */
  function scene1(s) {
    var p = P.prog(s1);
    put(c1, '--w', p.toFixed(3));
    for (var i = 0; i < ticks.length; i++) put(ticks[i], '--o', sm(.16 + i * .17, .3 + i * .17, p).toFixed(3));
    put(balai, '--sb', sm(.1, .95, p).toFixed(3));
  }

  /* ---------- scène 2 ---------- */
  function scene2(s) {
    var p = P.prog(s2);
    put(fond2, '--m', (.08 + p * .8).toFixed(3));
    /* la lumière du stade monte avec l'attente : du crépuscule vers les pleins feux */
    put(c2, '--mn', (.3 + p * .22).toFixed(3));
    var n = ogs.length;
    for (var i = 0; i < n; i++) put(ogs[i], '--on', sm(.06 + i * .09, .16 + i * .09, p).toFixed(3));
    for (i = 0; i < pgs.length; i++) put(pgs[i], '--on', sm(.1 + i * .12, .26 + i * .12, p).toFixed(3));
  }

  /* ---------- scène 3 ---------- */
  var A0 = .03, B0 = .38, C0 = .68;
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
      }
    }
    /* balayage : une bande lime descend le long des lignes pendant l'extraction */
    var sp = seg(B0 - .02, B0 + .3, p);
    put(scan, '--sv', (sp > 0 && sp < 1 ? Math.min(1, sp * 10, (1 - sp) * 10) : 0).toFixed(3));
    put(scan, '--sy', (geo.y0 - 22 + sp * (geo.y1 - geo.y0 - 24)).toFixed(1) + 'px');
    put(feu, '--lit', sm(C0 - .04, C0 + .06, p).toFixed(3));
    put(pan, '--sw', sm(C0 - .01, C0 + .1, p).toFixed(3));
    /* horloge : 0 à 90 minutes sur toute la scène */
    put(c3, '--mn', (.52 + p * .48).toFixed(3));
    var m = String(Math.round(p * 90)); if (m.length < 2) m = '0' + m;
    if (m !== minute) { minute = m; minEl.textContent = m; }
    /* étapes */
    var act = p < .355 ? 0 : p < .665 ? 1 : 2;
    var ss = [seg(0, .355, p), seg(.355, .665, p), seg(.665, .98, p)];
    for (i = 0; i < pas.length; i++) {
      pas[i].classList.toggle('on', i === act);
      put(pas[i], '--s', ss[i].toFixed(3));
    }
  }

  /* ---------- scène 4 ---------- */
  function scene4(s) {
    var r = chaine.getBoundingClientRect();
    var lp = seg(s.vh * .92, s.vh * .45, r.top);
    put(chaine, '--lp', lp.toFixed(3));
    for (var i = 0; i < sts.length; i++) put(sts[i], '--sh', sm(i * .16, i * .16 + .3, lp).toFixed(3));
    var rs = s4.getBoundingClientRect();
    put(formuleB, '--cb', seg(s.vh, 0, rs.top).toFixed(3));
  }

  function visible(el, s) { var r = el.getBoundingClientRect(); return r.bottom > -40 && r.top < s.vh + 40; }
  var off = P.on(function (s) {
    if (visible(s1, s)) scene1(s);
    if (visible(s2, s)) scene2(s);
    if (visible(s3, s)) scene3(s);
    if (visible(s4, s)) scene4(s);
  });
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { if (dead) return; geo = null; P.refresh(); });
  return function arreter() { dead = true; if (off) off(); };
}
