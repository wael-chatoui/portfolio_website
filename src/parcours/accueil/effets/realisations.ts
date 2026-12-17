// @ts-nocheck -- near-verbatim port of the "30-REGISTRE" block of refonte/parcours/main.js (imperative DOM code, kept as is)
/* REGISTRE : lignes-liens vers les présentations, ancres #project-<id>, apparition au défilement, remplissage du compteur.
   demarrerRealisations(P) renvoie stop(). */

/* 30-REGISTRE : lignes-liens vers les présentations, ancres #project-<id>, apparition au défilement, remplissage du « 08 » */
export function demarrerRealisations(P: any): () => void {
  var sec = document.getElementById('realisations');
  if (!sec) return function () {};
  P = P || {};
  var alive = true, stops = [], timers = [], io = null;
  function later(fn, ms) { timers.push(setTimeout(function () { if (alive) fn(); }, ms)); }
  function stop() {
    alive = false;
    stops.forEach(function (f) { f(); }); stops = [];
    timers.forEach(clearTimeout); timers = [];
    if (io) io.disconnect();
  }
  var reduced = P.reduced != null ? P.reduced : matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rows = [].slice.call(sec.querySelectorAll('.rg-row'));
  var list = sec.querySelector('#rg-list');

  function barreH(){ var b = document.getElementById('barre'); return b ? b.offsetHeight : 0; }

  function fromHash(){
    var m = location.hash.match(/^#(project-[\w-]+)$/);
    var row = m && document.getElementById(m[1]);
    if (!row || rows.indexOf(row) < 0) return;
    function caler(){
      var m = parseFloat(getComputedStyle(row).scrollMarginTop) || (barreH() + 8);
      window.scrollTo({ top: Math.max(0, row.getBoundingClientRect().top + window.pageYOffset - m), behavior: 'auto' });
    }
    later(caler, 60);
    if (!reduced) later(caler, 700); /* après les images chargées en différé */
  }
  addEventListener('hashchange', fromHash);
  stops.push(function () { removeEventListener('hashchange', fromHash); });
  if (/^#project-/.test(location.hash) && !(window.TRANSITION && window.TRANSITION.restaure)) fromHash();

  /* apparition : filet qui se trace puis glissement, délais échelonnés */
  var head = sec.querySelector('.rg-head');
  if (!reduced && !(window.TRANSITION && (window.TRANSITION.retour || window.TRANSITION.restaure)) && 'IntersectionObserver' in window && list) {
    io = new IntersectionObserver(function(es){
      es.forEach(function(e){
        if (!e.isIntersecting) return;
        e.target.classList.add('seen');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px 18% 0px', threshold: 0 });
    rows.forEach(function(r, i){ r.style.setProperty('--rd', ((i % 3) * 0.08).toFixed(2) + 's'); io.observe(r); });
    if (head) { head.classList.add('armed'); io.observe(head); }
    list.classList.add('armed');
  }

  /* gros « 08 » en contour qui se remplit à mesure que la tête de planche monte */
  var gros = sec.querySelector('#rg-gros');
  if (gros) {
    if (reduced) gros.style.setProperty('--fill', '1');
    else if (P.on) stops.push(P.on(function(s){
      var r = gros.getBoundingClientRect();
      if (r.bottom < -50 || r.top > s.vh + 50) return;
      var f = P.clamp((s.vh * 0.95 - r.top) / (s.vh * 0.55));
      gros.style.setProperty('--fill', f.toFixed(3));
    }));
  }
  return stop;
}
