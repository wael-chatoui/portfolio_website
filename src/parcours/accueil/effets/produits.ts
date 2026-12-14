// @ts-nocheck -- imperative DOM code in the style of the other effect modules of the home
/* PRODUITS : deux lignes, deux objets qui glissent depuis la gauche et se posent, une lueur qui passe de la ligne 1 à la ligne 2,
   un filet orange qui descend et se branche sur chaque rond, un compteur contour 00 à 02.
   Sous mouvement réduit ou ?flat : tout est posé. Ancres #project-motapli et #project-fluide gérées ici (retour d'une présentation).
   demarrerProduits(P) renvoie stop(). */

export function demarrerProduits(P: any): () => void {
  var sec = document.getElementById('produits');
  if (!P || !sec) return function () {};
  var alive = true, stops = [], timers = [];
  function later(fn, ms) { timers.push(setTimeout(function () { if (alive) fn(); }, ms)); }
  function stop() {
    alive = false;
    stops.forEach(function (f) { f(); }); stops = [];
    timers.forEach(clearTimeout); timers = [];
  }
  var root = document.documentElement;
  var reduced = P.reduced || !root.classList.contains('sc-pin');
  var mq = matchMedia('(min-width:761px)');
  var rows = [].slice.call(sec.querySelectorAll('.pd-row'));
  var liste = sec.querySelector('#pd-liste'), tete = sec.querySelector('.pd-tete'), stage = sec.querySelector('#pd-in');
  var gros = sec.querySelector('#pd-gros'), filet = sec.querySelector('#pd-filet'), lueur = sec.querySelector('#pd-lueur');
  var clamp = P.clamp, sm = P.smooth;
  var mode = '';   /* 'pin' | 'liste' */

  function barreH() { var b = document.getElementById('barre'); return b ? b.offsetHeight : 0; }
  function fromHash() {
    var m = location.hash.match(/^#(project-[\w-]+)$/);
    var row = m && document.getElementById(m[1]);
    if (!row || rows.indexOf(row) < 0) return;
    function caler() {
      var mt = parseFloat(getComputedStyle(row).scrollMarginTop) || (barreH() + 8);
      window.scrollTo({ top: Math.max(0, row.getBoundingClientRect().top + window.pageYOffset - mt), behavior: 'auto' });
    }
    later(caler, 60);
    if (!reduced) later(caler, 700);
  }
  addEventListener('hashchange', fromHash);
  stops.push(function () { removeEventListener('hashchange', fromHash); });
  if (/^#project-(motapli|fluide)$/.test(location.hash) && !(window.TRANSITION && window.TRANSITION.restaure)) fromHash();

  if (reduced) {
    rows.forEach(function (r) { r.style.setProperty('--r', '1'); });
    if (tete) tete.style.setProperty('--h', '1');
    if (gros) gros.style.setProperty('--fill', '1');
    if (liste) liste.style.setProperty('--fh', '0px');
    rows.forEach(function (r) { r.style.setProperty('--rt', '1'); });
    return stop;
  }

  var last = '';
  function sm2(a, b, v) { return sm((v - a) / (b - a)); }
  function reset() {
    last = '';
    sec.setAttribute('data-theme', 'sombre');
    if (stage) stage.style.removeProperty('--e');
    rows.forEach(function (r) { r.style.removeProperty('--rt'); });
  }
  function frame(s) {
    var vh = s.vh;
    var m = mq.matches ? 'pin' : 'liste';
    if (m !== mode) { reset(); mode = m; }
    var sr = sec.getBoundingClientRect();
    if (sr.bottom < -60 || sr.top > vh + 60) return;
    var h, rr, rt, e = 1, ly;
    if (m === 'pin') {
      /* p : 0 à 1 sur la piste, avec une avance d'un demi-écran avant l'épinglage */
      var extra = sec.offsetHeight - vh, pre = .5 * vh;
      var p = clamp((-sr.top + pre) / (extra + pre));
      e = sm((vh * .92 - sr.top) / (vh * .6));   /* le volet s'ouvre dès que la planche entre */
      h = sm2(.1, .22, p);
      rr = [sm2(.14, .46, p), sm2(.5, .82, p)];
      rt = [sm2(.22, .52, p), sm2(.58, .88, p)];
      ly = sm2(.46, .58, p);
    } else {
      h = tete ? sm((vh * .96 - tete.getBoundingClientRect().top) / (vh * .3)) : 1;
      rr = rows.map(function (row) { return sm((vh * .98 - row.getBoundingClientRect().top) / (vh * .28)); });
      rt = rr;
      ly = rr[1];
    }
    var lr = liste.getBoundingClientRect();
    var cs = rows.map(function (row) { var b = row.getBoundingClientRect(); return b.top + b.height / 2 - lr.top; });
    var c1 = cs[0], c2 = cs[cs.length - 1];
    var y = rr[0] < 1 ? rr[0] * c1 : c1 + rr[rr.length - 1] * (c2 - c1);
    var key = [e, h, rr[0], rr[1], rt[0], rt[1], c2].map(function (v) { return v.toFixed(3); }).join();
    if (key === last) return;
    last = key;
    if (m === 'pin') {
      stage.style.setProperty('--e', e.toFixed(3));
      var th = e > .5 ? 'sombre' : 'papier';
      if (sec.getAttribute('data-theme') !== th) sec.setAttribute('data-theme', th);
    }
    if (tete) tete.style.setProperty('--h', h.toFixed(3));
    rows.forEach(function (row, i) { row.style.setProperty('--r', rr[i].toFixed(3)); row.style.setProperty('--rt', rt[i].toFixed(3)); });
    liste.style.setProperty('--ly', ly.toFixed(3));
    liste.style.setProperty('--fh', c2.toFixed(1) + 'px');
    liste.style.setProperty('--fp', (c2 > 0 ? clamp(y / c2) : 0).toFixed(3));
    var n = (rr[0] > .5 ? 1 : 0) + (rr[1] > .5 ? 1 : 0);
    var txt = '0' + n;
    if (gros) {
      if (gros.textContent !== txt) gros.textContent = txt;
      gros.style.setProperty('--fill', ((rr[0] + rr[1]) / 2).toFixed(3));
    }
  }
  stops.push(P.on(frame));
  var onMq = function () { P.refresh(); };
  if (mq.addEventListener) { mq.addEventListener('change', onMq); stops.push(function () { mq.removeEventListener('change', onMq); }); }
  stops.push(reset);
  return stop;
}
