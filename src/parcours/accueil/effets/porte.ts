// @ts-nocheck -- imperative DOM code in the style of the other effect modules of the home
/* PORTE : l'écran du téléphone, « Encore mieux sur ordinateur », affiché une seule fois.
   Le script d'en-tête (head-script.ts) le montre (html.arr-porte) et le ferme au clic, même avant ce module.
   Ici : les lignes qui partent de l'écran d'ordinateur, l'affiche en miniature, le focus, le partage du lien. */

import { affiche, cadre, peint, ORANGE, POSES } from './lignes';

export function demarrerPorte(): () => void {
  var doc = document, root = doc.documentElement, porte = doc.getElementById('porte');
  if (!porte || !root.classList.contains('arr-porte')) return function () {};
  var stops = [], poste = doc.getElementById('porte-ecran'), go = doc.getElementById('porte-go'), lien = doc.getElementById('porte-lien');
  function on(cible, ev, fn, opts) { cible.addEventListener(ev, fn, opts); stops.push(function () { cible.removeEventListener(ev, fn, opts); }); }
  var autres = [].slice.call(doc.body.children).filter(function (e) { return e !== porte && !e.contains(porte) && !/^(SCRIPT|STYLE|LINK)$/.test(e.tagName) && !e.inert; });
  function libere() { autres.forEach(function (e) { e.inert = false; }); autres = []; }
  function stop() { stops.forEach(function (f) { f(); }); stops = []; libere(); }

  var mini = affiche(poste.querySelector('.arr-p'), poste.querySelector('canvas'));
  function dessine() {
    var c = porte.querySelector('.porte-c'), x = c.getContext('2d'), w = porte.clientWidth, h = porte.clientHeight, d = Math.min(2, window.devicePixelRatio || 1), b = poste.getBoundingClientRect(), k, o;
    c.width = w * d; c.height = h * d; c.style.width = w + 'px'; c.style.height = h + 'px'; x.scale(d, d); x.strokeStyle = ORANGE[1]; x.lineWidth = Math.max(1, w * .0036);
    for (k = 1; k < 46; k++) { o = 7 + w * (.02 * k + .0006 * k * k); x.beginPath(); x.roundRect(b.left - o, b.top - o, b.width + 2 * o, b.height + 2 * o + 34, o * .9 + 3); x.stroke(); }
    cadre(mini); peint(mini, Object.assign({}, POSES.temps, { w: mini.W, h: mini.H }));
  }
  dessine();
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { if (stops.length) dessine(); });
  autres.forEach(function (e) { e.inert = true; });
  porte.focus({ preventScroll: true });
  on(window, 'resize', dessine);
  on(window, 'keydown', function (e) { if (e.key === 'Escape') go.click(); });
  on(doc, 'arr:entre', stop);

  on(lien, 'click', function () {
    var url = lien.getAttribute('data-lien'), texte = lien.textContent;
    function courriel() { location.href = 'mailto:?subject=Wael%20Chatoui&body=' + encodeURIComponent(url); }
    if (navigator.share) navigator.share({ title: 'Wael Chatoui', url: url }).catch(function () { /* partage annulé */ });
    else if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { lien.textContent = lien.getAttribute('data-copie'); setTimeout(function () { lien.textContent = texte; }, 2600); }, courriel);
    else courriel();
  });
  return stop;
}
