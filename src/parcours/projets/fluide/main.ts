// @ts-nocheck -- imperative DOM code driven by the scroll, same family as the other presentations' main.ts
/* FLUIDE : la carte du carnet, la semaine et la lumière, scènes 1 à 3 sur une même scène épinglée
   --------------------------------------------------------------------------
   Dépend de window.PARCOURS (socle), window.PROJET (projet) et window.TRANSITION.prete (facultatif).
   demarrer(P) est lancé après l'hydratation par useDemarrage ; il renvoie la fonction d'arrêt.
   MONDE   Y = défilement du monde en hauteurs d'écran.
           scène 1 [0 ; 1,6]   (épinglée jusqu'à 0,6)   la carte se redresse, le « 380 » se remplit
           scène 2 [1,6 ; 4,2] (épinglée de 1,6 à 3,2)  la carte se plie dans la séance du lundi, la semaine change
           scène 3 [4,2 ; 8,8] (épinglée de 4,2 à 7,8)  la carte revient : une série est modifiée, le volume se recalcule
   Tout dépend de Y : aucune boucle au repos. Sans épinglage (?flat, mouvement réduit) rien n'est animé :
   les cartes statiques rendues par la page suffisent.
   Aucun texte ici : tout vient du DOM rendu par la page (chiffres compris, sauf les nombres de la démo). */
export function demarrer(P) {
  var PJ = window.PROJET, doc = document, root = doc.documentElement;
  var monde = doc.getElementById('fl-monde');
  if (!P || !PJ || !monde) return undefined;
  var dead = false, off = null, timers = [];
  var carteW = doc.getElementById('fl-carte-w'), carte = carteW.querySelector('.fl-carte');
  var lueur = doc.getElementById('fl-lueur'), num = doc.getElementById('fl-num'), sem = doc.getElementById('fl-sem');
  var ill1 = doc.getElementById('fl-ill1'), puces = doc.querySelector('.fl-puces'), s1txt = doc.querySelector('.fl-s1-txt');
  var s2txt = doc.querySelector('.fl-s2-txt'), chg = [].slice.call(doc.querySelectorAll('#fl-chg li'));
  var legs = [].slice.call(doc.querySelectorAll('.fl-s3 .fl-legs .fl-leg')), regle = doc.getElementById('fl-regle');
  var tuiles = {}; ['pect', 'dos', 'bras'].forEach(function (k) { tuiles[k] = doc.getElementById('fl-t-' + k); });
  var inRA = carte.querySelector('.fl-in-ra'), tot = carte.querySelector('.fl-tot');
  var v1s = [].slice.call(carte.querySelectorAll('.fl-v1'));
  var resS = [].slice.call(carte.querySelectorAll('.fl-res-s'));
  var pinned = PJ.pinned, clamp = P.clamp, lerp = P.lerp, sm = PJ.sm, seg = PJ.seg, put = PJ.put;
  var dec = P.en ? '.' : ',';
  var CW = 340, CH = 460;
  var s4 = doc.getElementById('livre');
  function setTxt(el, v) { v = String(v); if (el.__t !== v) { el.__t = v; el.textContent = v; } }
  function f(v) { return v.toFixed(3); }

  /* ----------------------------------------------------------------- image */
  function frame(s) {
    var rM = monde.getBoundingClientRect(), H = s.vh, W = s.vw;
    var visible = rM.bottom > -20 && rM.top < H + 20;
    if (visible && pinned) monde_(s, rM);
    if (pinned) scene4(s);
  }

  function monde_(s, rM) {
    var H = s.vh, W = s.vw, Y = -rM.top / H;
    var B = P.barre ? P.barre.offsetHeight : 60, narrow = W < 700, padX = Math.max(20, W * .034);
    var fit = Math.min(1, (H - B - 28) / CH, (W - 2 * padX) / CW);
    /* poses de repos de la carte : scène 1 et scène 3 */
    var h1, h3;
    if (!narrow) {
      h1 = { x: W * .72, y: B + (H - B) / 2 + 4, s: fit };
      h3 = { x: W * .7, y: B + (H - B) / 2 + 4, s: fit };
    } else {
      var pb = puces ? puces.getBoundingClientRect().bottom - s1txt.getBoundingClientRect().top : 360;
      var s1m = Math.min(1, (H - 14 - pb - 12) / CH, (W - 30) / CW);
      h1 = { x: W / 2, y: H - 14 - CH * s1m / 2, s: s1m };
      var s3m = Math.min(1, (H - B - 262) / CH, (W - 30) / CW);
      h3 = { x: W / 2, y: (B + H - 250) / 2, s: s3m };
    }

    /* la semaine : elle entre pendant que la carte se plie dans le lundi */
    var bo = sm(1.2, 1.8, Y) * (1 - (narrow ? sm(3.5, 3.95, Y) : sm(3.25, 3.6, Y)));
    put(sem, 'opacity', f(bo));
    put(sem, 'visibility', bo < .005 ? 'hidden' : 'visible');
    var p2 = seg(1.6, 3.2, Y);
    var th = sm(1.5, 2.2, Y);
    put(sem, '--th', f(th));
    var sw = sm(.34, .44, p2), ad = sm(.54, .64, p2), sh = sm(.76, .9, p2);
    var ro = { pect: 0, dos: 2, bras: 4 };
    Object.keys(tuiles).forEach(function (k) {
      var t = tuiles[k], o;
      put(t, '--row', f(ro[k] + sh));
      if (k === 'pect') { o = sm(1.5, 1.85, Y); put(t, '--sw', f(sw)); }
      else if (k === 'bras') o = ad;
      else o = clamp((th * 1.08 - (ro[k] + .5) / 7) * 9);
      put(t, '--o', f(o));
      put(t, '--k', f(k === 'bras' ? ad : clamp((th * 1.04 - (ro[k] + .5) / 7) * 14)));
      if (k === 'bras') put(t, '--bx', f((1 - ad) * 36));
    });

    /* le texte de la scène 2 : trois changements, un à la fois */
    var A = [.3, .5, .72], on = [];
    chg.forEach(function (li, i) {
      var o = i === 2 ? sm(A[i] - .04, A[i], p2) : sm(A[i] - .04, A[i], p2) * (1 - sm(A[i + 1] - .04, A[i + 1], p2));
      put(li, '--on', f(o));
    });
    put(s2txt, '--t2o', f(sm(1.3, 1.62, Y) * (1 - sm(3.3, 3.9, Y))));

    /* la carte */
    var pose, op, ry = 0, rx = 0, rz = 0, sc, x, y;
    var c1 = sm(0, .7, Y);
    var drift = sm(.6, 1.6, Y);
    x = h1.x; y = h1.y - (narrow ? 0 : 26) * drift + (1 - c1) * (narrow ? 0 : 34); sc = h1.s * lerp(.9, 1, c1);
    ry = lerp(-26, 0, c1); rx = lerp(9, 0, c1); rz = lerp(4, 0, c1);
    op = 1;
    var m = sm(1.25, 1.85, Y);
    if (m > 0) {
      var tr = tuiles.pect.getBoundingClientRect();
      var tx = tr.left + Math.min(tr.width, 200) * .25, ty = tr.top + tr.height / 2;
      x = lerp(x, tx, m); y = lerp(y, ty, m); sc = lerp(sc, .1, m); ry = lerp(ry, 0, m); rx = 0; rz = lerp(rz, 0, m);
      op = 1 - sm(1.5, 1.85, Y);
    }
    var r3 = sm(3.3, 3.85, Y);
    if (Y > 3.25) {
      var p3c = seg(4.2, 7.8, Y);
      x = h3.x; y = h3.y + (1 - r3) * 70; sc = h3.s * lerp(.94, 1, r3);
      ry = lerp(-10, 5, p3c) * r3 - (1 - r3) * 8; rx = (1 - r3) * 10; rz = 0;
      op = r3;
    }
    put(carteW, 'transform', 'translate3d(' + (x - CW / 2).toFixed(1) + 'px,' + (y - CH / 2).toFixed(1) + 'px,0) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) rotateZ(' + rz.toFixed(2) + 'deg) scale(' + sc.toFixed(4) + ')');
    put(carteW, 'opacity', f(op));
    put(carteW, 'visibility', op < .005 ? 'hidden' : 'visible');

    /* lumière et grand total */
    var lx = lerp(x, W * .72, bo * (1 - r3)), ly = lerp(y, H / 2, bo * (1 - r3));
    put(lueur, 'transform', 'translate3d(' + lx.toFixed(1) + 'px,' + ly.toFixed(1) + 'px,0)');
    put(lueur, 'opacity', f(lerp(.55, .85, c1) * (1 - .35 * bo)));
    var nO = 1 - sm(1.0, 1.5, Y);
    var nx = narrow ? h1.x - 50 * h1.s : h1.x - CW * h1.s / 2 - num.offsetWidth / 2 - 18;
    put(num, 'transform', 'translate3d(' + nx.toFixed(1) + 'px,' + (h1.y - 6 * drift + (narrow ? 8 : 44)).toFixed(1) + 'px,0) translate(-50%,-50%)');
    put(num, '--fill', f(sm(.05, .7, Y)));
    put(num, 'opacity', f(nO));
    put(ill1, 'opacity', f(sm(4.2, 4.6, Y) * (1 - sm(7.4, 7.8, Y))));

    /* scène 3 : une série modifiée, le volume se recalcule, on lit autrement, on suit, on comprend */
    var p3 = seg(4.2, 7.8, Y);
    if (Y > 3.25) {
      var typed = p3 < .095 ? '10' : p3 < .115 ? '1' : '12';
      setTxt(inRA, typed);
      var vt = Math.round(lerp(380, 420, sm(.12, .2, p3)));
      setTxt(tot, vt);
      v1s.forEach(function (b) { setTxt(b, vt - 180); });
      put(carte, '--foc', f(sm(.04, .07, p3) * (1 - sm(.21, .25, p3))));
      put(carte, '--dl', f(sm(.15, .18, p3) * (1 - sm(.27, .3, p3))));
      put(carte, '--fl', f(sm(.13, .15, p3) * (1 - sm(.15, .24, p3))));
      put(carte, '--tab', f(sm(.31, .37, p3)));
      put(carte, '--pg', f(sm(.52, .6, p3)));
      put(carte, '--g', f(sm(.58, .7, p3)));
      put(carte, '--lp', f(sm(.69, .71, p3) * (1 - sm(.73, .76, p3))));
      var sel = p3 < .7 ? 2 : p3 < .745 ? 0 : p3 < .79 ? 1 : 2;
      if (carte.dataset.sel !== String(sel)) carte.dataset.sel = String(sel);
    }
    put(carte, '--glow', f(.45 + .4 * sm(.1, .2, p3) * (Y > 3.25 ? 1 : 0)));
    var B6 = [0, .28, .52, .8, 2];
    legs.forEach(function (lg, k) {
      var a0 = B6[k], a1 = B6[k + 1];
      var ent = k === 0 ? sm(3.4, 3.85, Y) : sm(a0 - .012, a0 + .012, p3), sor = k === 3 ? 0 : sm(a1 - .012, a1 + .012, p3);
      put(lg, '--lo', f(ent * (1 - sor)));
      put(lg, '--ly', ((ent < 1 ? (1 - ent) * 14 : -sor * 12)).toFixed(1) + 'px');
    });
    put(regle, '--p', p3.toFixed(4));
    put(regle, 'opacity', f(sm(3.6, 4.0, Y)));
  }

  /* scène 4 : un téléphone sur le site tel qu'il est ; l'image change et défile, trois entrées se relaient */
  var legs4 = [].slice.call(doc.querySelectorAll('#fl-legs4 .fl-leg')), ims4 = [].slice.call(doc.querySelectorAll('#fl-tel .fl-tel-i'));
  var nums4 = [].slice.call(doc.querySelectorAll('.fl-n4')), tel = doc.getElementById('fl-tel'), regle4 = doc.getElementById('fl-regle4');
  function scene4(s) {
    var H0 = s.vh, r4 = s4.getBoundingClientRect();
    if (r4.bottom < -40 || r4.top > H0 + 40) return;
    var p = clamp(-r4.top / Math.max(1, r4.height - H0)), B4 = [0, .34, .67, 1];
    legs4.forEach(function (lg, k) {
      var a0 = B4[k], a1 = B4[k + 1];
      var ent = k === 0 ? 1 : sm(a0 - .012, a0 + .012, p), sor = k === 2 ? 0 : sm(a1 - .012, a1 + .012, p), o = ent * (1 - sor);
      put(lg, '--lo', f(o));
      put(lg, '--ly', ((ent < 1 ? (1 - ent) * 14 : -sor * 12)).toFixed(1) + 'px');
      put(ims4[k], '--lo', f(o));
      put(ims4[k], '--pan', f(seg(a0, a1, p)));
      put(nums4[k], '--lo', f(o));
    });
    put(tel, '--ry', lerp(-10, 7, p).toFixed(2) + 'deg');
    put(tel, '--rz', lerp(3, -1.5, p).toFixed(2) + 'deg');
    put(regle4, '--p', p.toFixed(4));
    put(regle4, 'opacity', f(sm(.0, .05, p)));
  }

  /* ----------------------------------------------------------------- ouverture */
  function ouvrir() {
    root.classList.remove('fl-attente');
    if (pinned && !P.reduced) { [carteW, lueur].forEach(function (e) { e.classList.add('fl-entre'); }); timers.push(setTimeout(function () { [carteW, lueur].forEach(function (e) { e.classList.remove('fl-entre'); }); }, 1800)); }
  }
  function start() {
    if (pinned && !P.reduced) {
      root.classList.add('fl-attente');
      var prete = window.TRANSITION && window.TRANSITION.prete;
      var wait = Promise.race([Promise.resolve(prete), new Promise(function (r) { timers.push(setTimeout(r, 420)); })]);
      var go = false;
      var once = function () { if (go || dead) return; go = true; ouvrir(); };
      timers.push(setTimeout(function () { wait.then(once, once); }, 60));
      timers.push(setTimeout(once, 2500));
    } else ouvrir();
    off = P.on(frame);
    P.refresh();
  }
  start();

  return function arreter() {
    dead = true;
    if (off) off();
    timers.forEach(clearTimeout);
    root.classList.remove('fl-attente');
  };
}
