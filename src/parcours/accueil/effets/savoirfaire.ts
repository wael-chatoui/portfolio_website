// @ts-nocheck -- imperative DOM code in the style of the other effect modules of the home
/* SAVOIR-FAIRE : la scène des cinq outils sur l'établi.
   Épinglée sur ordinateur (html.sc-pin et fenêtre > 760 px) : tout est calculé depuis la position de défilement dans #savoir-faire.
   Sinon (téléphone, ?flat, mouvement réduit) : une liste, où la ligne qui passe au milieu de l'écran s'allume (téléphone seulement).
   Variables CSS écrites : --e (pièce allumée), --lx (lampe), sur chaque outil --l (0 à 1) et data-lit, sur le chiffre --fill.
   Épinglée, elle donne ses arrêts au défilement (relais.etapes, effets/frein.ts) : un par savoir-faire, puis la page « Huit réalisations ».
   demarrerSavoirFaire(P, relais) renvoie stop(). */

export function demarrerSavoirFaire(P: any, relais: any): () => void {
  var doc = document, root = doc.documentElement;
  var sec = doc.getElementById('savoir-faire');
  if (!P || !sec) return function () {};
  var alive = true, stops = [];
  function stop() {
    if (!alive) return;
    alive = false;
    stops.forEach(function (f) { f(); }); stops = [];
    reset();
  }
  var piece = doc.getElementById('sf-piece'), scene = doc.getElementById('sf-scene'), flood = doc.getElementById('sf-flood');
  var nI = doc.getElementById('sf-i'), nC = doc.getElementById('sf-chiffre');
  var pas = [].slice.call(sec.querySelectorAll('.sf-pas'));
  var outils = [].slice.call(sec.querySelectorAll('.sf-outil'));
  var banc = sec.querySelector('.sf-banc');
  var mq = matchMedia('(min-width:761px)');
  var clamp = P.clamp, lerp = P.lerp, sm = P.smooth;
  var actif = -1, mode = '';   /* '' | 'pin' | 'liste' */
  var U0 = .02, UL = .78;      /* les cinq savoir-faire, dans la course épinglée (0 à 1) : leur début, leur longueur */

  function put(el, k, v) { var c = el.__c || (el.__c = {}); if (c[k] === v) return; c[k] = v; el.style.setProperty(k, v); }
  function reset() {
    ['--e', '--lx', '--fill'].forEach(function (k) { piece.style.removeProperty(k); scene.style.removeProperty(k); nC.style.removeProperty(k); });
    outils.forEach(function (o) { o.style.removeProperty('--l'); o.removeAttribute('data-lit'); o.__c = null; });
    pas.forEach(function (a) { a.classList.remove('on'); a.removeAttribute('aria-hidden'); });
    pas[0].classList.add('on');
    banc.style.removeProperty('--fp');
    flood.style.removeProperty('clip-path'); flood.style.removeProperty('visibility'); flood.setAttribute('data-theme', 'sombre');
    piece.__c = null; nC.__c = null; flood.__c = null; actif = -1;
  }
  function pasActif(i) {
    if (i === actif) return;
    actif = i;
    pas.forEach(function (a, j) { a.classList.toggle('on', j === i); a.setAttribute('aria-hidden', j === i ? 'false' : 'true'); });
    var n = '0' + (Math.min(i, 4) + 1);
    nI.textContent = n; nC.textContent = n;
  }

  function frame(s) {
    var vh = s.vh;
    var pinned = root.classList.contains('sc-pin');
    var m = !pinned ? '' : mq.matches ? 'pin' : 'liste';
    if (m !== mode) { reset(); mode = m; }
    if (!m) return;
    var r = sec.getBoundingClientRect();
    if (r.bottom < -80 || r.top > vh + 80) return;

    if (m === 'liste') {
      /* téléphone : la ligne la plus proche du milieu de l'écran s'allume */
      var best = -1, bd = 1e9;
      outils.forEach(function (o, i) {
        var b = o.getBoundingClientRect(), d = Math.abs(b.top + b.height / 2 - vh * .52);
        put(o, '--l', clamp(1 - d / (vh * .3)).toFixed(3));
        if (d < bd) { bd = d; best = i; }
      });
      var bb = banc.getBoundingClientRect();
      put(banc, '--fp', clamp((vh * .52 - bb.top) / bb.height).toFixed(3));
      outils.forEach(function (o, i) { var v = i === best && bd < vh * .3 ? '1' : '0'; if (o.getAttribute('data-lit') !== v) o.setAttribute('data-lit', v); });
      return;
    }

    /* épinglé : p va de 0 (le haut de la section touche le haut de l'écran, point de repos du lien de la barre) à 1.
       La pièce s'allume pendant que la section monte. Chaque savoir-faire garde un long palier net (environ 270 px de défilement), le passage au suivant est court. */
    var extra = sec.offsetHeight - vh;
    var p = clamp(-r.top / extra);
    var e = sm((vh - r.top) / (vh * .7));
    var u = clamp((p - U0) / UL) * 4;
    var k = Math.floor(Math.min(u, 3.9999)), f = u - k;
    var ue = u >= 4 ? 4 : k + sm((f - .42) / .16);
    var fi = sm((p - .82) / .05);          /* la ligne de conclusion : les cinq outils se rangent ensemble */
    var fl = sm((p - .89) / .11);            /* la lumière du plafonnier inonde la pièce : papier */
    var ia = Math.round(ue);
    put(piece, '--e', e.toFixed(3));
    outils.forEach(function (o, i) {
      var l = clamp(1 - Math.abs(ue - i) * 2.1);
      l = lerp(l, .42, fi) * e;
      put(o, '--l', l.toFixed(3));
      var v = i === ia && e > .6 && fi < .5 ? '1' : '0';
      if (o.getAttribute('data-lit') !== v) o.setAttribute('data-lit', v);
    });
    pasActif(ia);
    put(nC, '--fill', clamp((ue + 1) / 5 + fi).toFixed(3));
    /* la lampe suit l'outil éclairé, puis revient au milieu de l'établi */
    var sr = scene.getBoundingClientRect(), i0 = Math.min(4, Math.floor(ue)), i1 = Math.min(4, i0 + 1);
    var c0 = outils[i0].getBoundingClientRect(), c1 = outils[i1].getBoundingClientRect();
    var x0 = c0.left + c0.width / 2 - sr.left, x1 = c1.left + c1.width / 2 - sr.left;
    var lx = lerp(lerp(x0, x1, ue - i0), sr.width / 2, fi);
    put(piece, '--lx', lx.toFixed(1) + 'px');
    /* inondation */
    put(flood, 'clip-path', 'inset(' + (50 - 50 * fl).toFixed(2) + '% 0)');
    put(flood, 'visibility', fl > 0 ? 'visible' : 'hidden');
    var th = fl >= .94 ? 'papier' : 'sombre';
    if (flood.getAttribute('data-theme') !== th) flood.setAttribute('data-theme', th);
  }

  relais.etapes.push(function () {
    if (!root.classList.contains('sc-pin') || !mq.matches) return [];
    var haut = sec.getBoundingClientRect().top + window.pageYOffset, extra = sec.offsetHeight - window.innerHeight;
    return outils.map(function (o, i) { return haut + (i ? U0 + UL * i / 4 : 0) * extra; }).concat(haut + extra);
  });
  if (P.on) stops.push(P.on(frame));
  var onMq = function () { P.refresh(); };
  if (mq.addEventListener) { mq.addEventListener('change', onMq); stops.push(function () { mq.removeEventListener('change', onMq); }); }
  return stop;
}
