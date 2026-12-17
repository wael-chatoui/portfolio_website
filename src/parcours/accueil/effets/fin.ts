// @ts-nocheck -- near-verbatim port of the "40-FIN" block of refonte/parcours/main.js (imperative DOM code, kept as is)
/* FIN : iris, circuit, allumage de la bande orange, pied de page animé. demarrerFin(P) renvoie stop(). */

/* 40-FIN : iris, circuit, allumage de la bande orange, pied de page animé. Fonction indépendante. */
export function demarrerFin(P: any): () => void {
  var doc = document, root = doc.documentElement;
  P = P || {};
  var alive = true, stops = [], timers = [], io = null;
  function later(fn, ms) { timers.push(setTimeout(function () { if (alive) fn(); }, ms)); }
  function stop() {
    alive = false;
    stops.forEach(function (f) { f(); }); stops = [];
    timers.forEach(clearTimeout); timers = [];
    if (io) io.disconnect();
    cancelAnimationFrame(loopRaf); cancelAnimationFrame(introRaf);
    loopOn = false;
  }
  var reduced = !!P.reduced;
  var clamp = P.clamp || function(v, a, b){ a = a == null ? 0 : a; b = b == null ? 1 : b; return v < a ? a : v > b ? b : v; };
  var smooth = P.smooth || function(t){ t = clamp(t); return t * t * (3 - 2 * t); };
  var easeOut = function(t){ return 1 - Math.pow(1 - t, 3); };
  var $ = function(s, c){ return (c || doc).querySelector(s); };
  var $$ = function(s, c){ return [].slice.call((c || doc).querySelectorAll(s)); };
  var sub = function(fn){ if (P.on) stops.push(P.on(fn)); else { addEventListener('scroll', function(){ fn({ y: pageYOffset, vh: innerHeight, vw: innerWidth }); }, { passive: true }); fn({ y: pageYOffset, vh: innerHeight, vw: innerWidth }); } };

  /* ----- iris + circuit ----- */
  var iris = $('#fn-iris'), dark = $('#fn-dark'), ring = $('#fn-ring');
  var circuit = $('#fn-circuit'), wire = $('#fn-wire-fill'), steps = $$('.fn-step');
  if (iris && dark && reduced) { iris.classList.add('fn-plat'); iris.setAttribute('data-theme', 'sombre'); }
  else if (iris && dark) {
    /* la feuille arrive en clair ; une fois bien entrée, la lumière bascule seule, en DUREE ms, quelle que soit la vitesse du geste.
       Elle ne reste jamais à moitié ouverte. La feuille redevient claire quand elle est repartie sous l'écran.
       Téléphone : un fondu au lieu du disque, plus court, car le titre se lit mal au milieu du fondu. */
    var DUREE = 1500, FONDU = 1100, SEUIL = .4, vue = -1, irisRaf = 0, irisT = 0, ecran = { vh: 1, vw: 1 }, themeOn = 'papier';
    var peint = function(){
      var e = smooth(vue), R = Math.hypot(ecran.vw, ecran.vh) / 2 * 1.04 * e;
      dark.style.setProperty('--r', R.toFixed(1) + 'px');
      dark.style.setProperty('--io', e.toFixed(3));
      if (ring) { ring.style.setProperty('--r', R.toFixed(1) + 'px'); ring.style.setProperty('--ro', (e > 0 && e < .98 ? Math.min(1, e * 8) * (1 - smooth((e - .8) / .18)) : 0).toFixed(3)); }
      var t = (ecran.vw < 900 ? e > .5 : R > ecran.vh * .5 + 20) ? 'sombre' : 'papier';
      if (t !== themeOn) { themeOn = t; iris.setAttribute('data-theme', t); if (P.refresh) P.refresh(); }
    };
    var avance = function(now){
      vue = Math.min(1, vue + Math.min(50, Math.max(0, now - irisT)) / (ecran.vw < 900 ? FONDU : DUREE)); irisT = now;
      peint();
      irisRaf = vue < 1 ? requestAnimationFrame(avance) : 0;
    };
    sub(function(s){
      var r = iris.getBoundingClientRect(), entree = r.top < SEUIL * s.vh;
      ecran = s;
      if (r.top > s.vh || r.bottom < 0 || vue < 0) { cancelAnimationFrame(irisRaf); irisRaf = 0; vue = entree ? 1 : 0; }   /* hors de l'écran, ou premier passage : rien à animer */
      else if (entree && vue < 1 && !irisRaf) { irisT = performance.now(); irisRaf = requestAnimationFrame(avance); }
      peint();
    });
    stops.push(function(){ cancelAnimationFrame(irisRaf); });
  }
  if (circuit && wire) {
    sub(function(s){
      var vh = s.vh, cr = circuit.getBoundingClientRect(), probe = vh * .6;
      var lastL = $('.fn-lamp', steps[steps.length - 1]), end = cr.height;
      if (lastL) { var lr = lastL.getBoundingClientRect(); end = lr.top + lr.height / 2 - cr.top; }
      wire.parentNode.style.setProperty('--wh', end.toFixed(1) + 'px');
      if (reduced) { wire.style.setProperty('--wp', 1); }
      else wire.style.setProperty('--wp', clamp((probe - cr.top) / end).toFixed(4));
      steps.forEach(function(st){
        var n = $('.fn-n', st);
        if (reduced) { st.classList.add('is-on'); if (n) n.style.setProperty('--fill', 1); return; }
        var r = st.getBoundingClientRect();
        st.classList.toggle('is-on', r.top + r.height / 2 < probe + 20);
        if (n) n.style.setProperty('--fill', clamp((probe - r.top) / (r.height * .8)).toFixed(3));
      });
    });
  }

  /* ----- bande orange : allumage scintillant, une seule fois ----- */
  var eng = $('#engagements');
  if (eng && !reduced) {
    eng.classList.add('fn-off');
    var lit = false;
    sub(function(s){
      if (lit) return;
      var r = eng.getBoundingClientRect();
      if (r.top < s.vh * .55 && r.bottom > 0) {
        lit = true;
        eng.classList.remove('fn-off'); void eng.offsetWidth; eng.classList.add('fn-on');
      }
    });
  }

  /* ----- pied de page ----- */
  var pied = $('#contact'), titre = pied && $('.fn-titre', pied), filet = $('#fn-filet'), bas = $('#fn-bas');
  var GLYPHS = '#$%*@>_(01';
  var items = pied ? $$('.scr', pied) : [];
  var played = false;
  function playFooter(){
    if (played) return; played = true;
    var anims = [];
    var ease = 'cubic-bezier(.16,1,.3,1)';
    $$('.fn-ln>span', pied).forEach(function(l, k){
      anims.push(l.animate(
        [{ opacity: 0, transform: 'translateY(.65em) scale(.96)', clipPath: 'inset(-10% -10% 110%)' }, { opacity: 1, transform: 'translateY(0) scale(1)', clipPath: 'inset(-10% -10% -10% -10%)' }],
        { duration: 900, delay: k * 120, easing: ease, fill: 'both' }));
    });
    if (filet) anims.push(filet.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 900, delay: 150, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'both' }));
    var img = $('.fn-photo img', pied), coins = $('.fn-photo-c', pied), nom = $('.fn-moi-n', pied);
    if (coins) anims.push(coins.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 380, easing: 'ease-out', fill: 'both' }));
    if (img) anims.push(img.animate([{ opacity: .2, clipPath: 'inset(0 0 100% 0)' }, { opacity: 1, clipPath: 'inset(0 0 0 0)' }], { duration: 950, delay: 480, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'both' }));
    if (nom) anims.push(nom.animate([{ opacity: 0, transform: 'translateY(.4em)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 700, easing: ease, fill: 'both' }));
    var t0 = performance.now();
    var its = items.map(function(el, k){ return { el: el, real: $('.scr-real', el), fx: $('.scr-fx', el), delay: 200 + k * 70, dur: 500, last: -1, str: '', done: false }; });
    function loop(now){
      var left = 0;
      for (var i = 0; i < its.length; i++) {
        var it = its[i];
        if (it.done) continue;
        var t = (now - t0 - it.delay) / it.dur;
        if (t >= 1) { it.done = true; it.fx.textContent = ''; it.el.classList.remove('is-fx'); continue; }
        left++;
        if (t <= 0) continue;
        var txt = it.real.textContent, n = txt.length, kk = Math.floor(easeOut(t) * n);
        var slot = Math.floor((now - t0) / 45);
        if (slot !== it.last) {
          it.last = slot;
          var gl = Math.min(n - kk, 4 + Math.floor(Math.random() * 3));
          var str = txt.slice(0, kk);
          for (var q = 0; q < gl; q++) str += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          it.str = str + '_';
        } else if (it.str.length < kk) it.str = txt.slice(0, kk) + '_';
        it.fx.textContent = it.str;
      }
      if (!alive) return;
      if (left) introRaf = requestAnimationFrame(loop);
      else later(function(){ pied.classList.add('fn-joue'); anims.forEach(function(a){ try { a.cancel(); } catch (e) {} }); later(syncLoop, 900); }, 60);
    }
    introRaf = requestAnimationFrame(loop);
  }
  var introRaf = 0;
  /* boucle : le balai traverse le pied de page ; à son passage les textes mono se brouillent puis se résolvent */
  var LOOP = 7600, TRAVEL = 5200, loopOn = false, loopRaf = 0, loopT0 = 0, visible = false, cyc = -1, wave = [];
  function scramble(it, t, now){
    var txt = it.real.textContent, n = txt.length, kk = Math.floor(easeOut(t) * n);
    var slot = Math.floor(now / 45);
    if (slot !== it.last) {
      it.last = slot;
      var gl = Math.min(n - kk, 4 + Math.floor(Math.random() * 3)), str = txt.slice(0, kk);
      for (var q = 0; q < gl; q++) str += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      it.str = str + '_';
    } else if (it.str.length < kk) it.str = txt.slice(0, kk) + '_';
    it.fx.textContent = it.str;
  }
  function loopFrame(now){
    loopRaf = 0;
    if (!loopOn) return;
    var W = pied.clientWidth, el = now - loopT0, c = Math.floor(el / LOOP), f = clamp((el % LOOP) / TRAVEL);
    var pad = pied.clientHeight * .15 + Math.min(320, Math.max(110, W * .17)) / 2 + 30;
    var x = -pad + (W + 2 * pad) * f;
    if (c !== cyc) {
      cyc = c;
      var left = pied.getBoundingClientRect().left;
      wave.forEach(function(w){ var r = w.el.getBoundingClientRect(); w.cx = r.left - left; w.hit = x >= w.cx; });
    }
    pied.style.setProperty('--bx', x.toFixed(1) + 'px');
    for (var i = 0; i < wave.length; i++) {
      var w = wave[i];
      if (!w.hit && x >= w.cx) { w.hit = true; w.t0 = now; w.last = -1; w.str = ''; w.el.classList.add('is-fx'); }
      if (w.t0) {
        var tt = (now - w.t0) / 520;
        if (tt >= 1) { w.t0 = 0; w.fx.textContent = ''; w.el.classList.remove('is-fx'); }
        else scramble(w, tt, now);
      }
    }
    loopRaf = requestAnimationFrame(loopFrame);
  }
  function syncLoop(){
    var on = played && visible && !doc.hidden && pied.classList.contains('fn-joue');
    if (on && !loopOn) {
      if (!wave.length) wave = items.map(function(el){ return { el: el, real: $('.scr-real', el), fx: $('.scr-fx', el), cx: 0, hit: true, t0: 0, last: -1, str: '' }; });
      loopOn = true; cyc = -1; loopT0 = performance.now() - TRAVEL; pied.classList.add('fn-boucle');
      loopRaf = requestAnimationFrame(loopFrame);
    } else if (!on && loopOn) {
      loopOn = false; cancelAnimationFrame(loopRaf); loopRaf = 0; pied.classList.remove('fn-boucle');
      wave.forEach(function(w){ w.t0 = 0; w.fx.textContent = ''; w.el.classList.remove('is-fx'); });
    }
  }
  if (pied && titre) {
    if (!reduced && titre.animate) {
      pied.classList.add('fn-pret');
      items.forEach(function(el){ el.classList.add('is-fx'); });
      sub(function(s){ if (!played && titre.getBoundingClientRect().top < s.vh * .75) playFooter(); });
      if ('IntersectionObserver' in window) { io = new IntersectionObserver(function(es){ visible = es[0].isIntersecting; syncLoop(); }, { threshold: 0 }); io.observe(pied); }
      else visible = true;
      doc.addEventListener('visibilitychange', syncLoop);
      stops.push(function(){ doc.removeEventListener('visibilitychange', syncLoop); });
    }
  }
  return stop;
}
