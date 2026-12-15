/* L'établi : un seul objet, la pièce sur le tapis. Aucune dépendance. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const SEQ = ['multilingue', 'saas', 'crm', 'automatisation'];
  const NAMES = {
    crm: ['outils métier et CRM', 'Lead Generation CRM'],
    saas: ['SaaS et applications IA', 'Notifai'],
    multilingue: ['sites et plateformes multilingues', 'Phoenix Oasis'],
    automatisation: ['automatisation et workflows IA', 'Attio Bridge']
  };

  const hero = $('#besoin'), heroIn = $('#hero-in'), plate = $('#plate'), info = $('#info');
  const pieces = $$('.piece', plate), infos = $$('.info-it', info), switches = $$('.sw');
  const NS = 'http://www.w3.org/2000/svg';

  /* ---------- 1. Tracés communs des épures (construction, ancrages, cotes) ---------- */
  const el = (name, attrs, parent) => {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  const line = (p, x1, y1, x2, y2, dl, cls = 'd') => el('line', { x1, y1, x2, y2, pathLength: 1, class: cls, style: `--dl:${dl}s` }, p);

  pieces.forEach((piece, pi) => {
    const svg = $('svg', piece), cons = $('.cons', svg), wire = $('.wire', svg), cotes = $('.cotes', svg);
    const kind = cotes.dataset.kind;
    // construction : traits qui débordent du cadre
    [[10, 40, 790, 40], [10, 440, 790, 440], [70, 0, 70, 500], [710, 0, 710, 500], [10, 240, 790, 240], [390, 0, 390, 500]]
      .forEach((l, i) => line(cons, ...l, (i * 0.07).toFixed(2)));
    line(cons, 70, 40, 710, 440, 0.5); line(cons, 710, 40, 70, 440, 0.55);
    el('circle', { cx: 390, cy: 240, r: 120, pathLength: 1, class: 'd', style: '--dl:.6s' }, cons);
    // cadre de la pièce
    el('rect', { x: 70, y: 40, width: 640, height: 400, pathLength: 1, class: 'fr d', style: '--dl:.3s', fill: 'none' }, svg);
    // épure filaire existante : tracé progressif
    $$('*', wire).forEach((n, i) => { n.setAttribute('pathLength', 1); n.classList.add('d'); n.style.setProperty('--dl', (0.9 + i * 0.06).toFixed(2) + 's'); });
    // cotes
    if (kind === 'px') {
      line(cotes, 70, 472, 350, 472, 1.2); line(cotes, 430, 472, 710, 472, 1.2);
      line(cotes, 70, 462, 70, 482, 1.2); line(cotes, 710, 462, 710, 482, 1.2);
      const t = el('text', { x: 390, y: 476, 'text-anchor': 'middle' }, cotes); t.textContent = '1440';
      line(cotes, 756, 40, 756, 215, 1.3); line(cotes, 756, 265, 756, 440, 1.3);
      line(cotes, 746, 40, 766, 40, 1.3); line(cotes, 746, 440, 766, 440, 1.3);
      const v = el('text', { x: 760, y: 240, 'text-anchor': 'middle', transform: 'rotate(90 760 240)' }, cotes); v.textContent = '900';
    } else {
      line(cotes, 70, 472, 300, 472, 1.2); line(cotes, 480, 472, 710, 472, 1.2);
      line(cotes, 70, 462, 70, 482, 1.2); line(cotes, 710, 462, 710, 482, 1.2);
      line(cotes, 700, 466, 710, 472, 1.2); line(cotes, 700, 478, 710, 472, 1.2);
      const t = el('text', { x: 390, y: 476, 'text-anchor': 'middle' }, cotes); t.textContent = 'Sens du flux';
    }
    // points d'ancrage : sommets carrés, milieux avec poignées
    const A = el('g', {}, svg);
    [[70, 40], [710, 40], [70, 440], [710, 440]].forEach(([x, y], i) => el('rect', { x: x - 3.5, y: y - 3.5, width: 7, height: 7, class: 'anch pop', style: `--dl:${1.3 + i * 0.08}s` }, A));
    [[390, 40, 1, 0], [390, 440, 1, 0], [70, 240, 0, 1], [710, 240, 0, 1]].forEach(([x, y, dx, dy], i) => {
      const dl = 1.5 + i * 0.08;
      line(A, x - dx * 26, y - dy * 26, x + dx * 26, y + dy * 26, dl, 'anch-l d');
      el('circle', { cx: x, cy: y, r: 3.5, class: 'anch pop', style: `--dl:${dl}s` }, A);
    });
    piece.dataset.i = pi;
  });
  // les nœuds des outils apparaissent pendant le tracé
  const style = document.createElement('style');
  style.textContent = '.is-shown .node{animation:nodein .6s cubic-bezier(.3,.8,.3,1) both}.is-shown .node:nth-child(1){animation-delay:.9s}.is-shown .node:nth-child(2){animation-delay:1.15s}.is-shown .node:nth-child(3){animation-delay:1.4s}@keyframes nodein{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){.is-shown .node{animation:none!important}}';
  document.head.appendChild(style);

  /* ---------- 2. Interrupteurs : seul un geste les change ---------- */
  const state = { on: null, hover: null, ghost: 0, shown: null };
  const pulse = { x: 0, y: 0, t: -1e9 };
  const linkEl = $('#link');
  // trait de liaison : de l'interrupteur actif (ou survolé) au cadre de la plaque
  function placeLink() {
    if (!linkEl) return;
    const need = state.on || state.hover;
    const sw = need && switches.find(x => x.dataset.need === need);
    if (!sw || getComputedStyle(linkEl).display === 'none') { linkEl.classList.remove('on', 'soft'); return; }
    const b = $('.bench', hero).getBoundingClientRect(), t = $('.sw-track', sw).getBoundingClientRect(), f = $('.piece.is-shown .frame', plate) || $('.frame', plate), fr = f.getBoundingClientRect();
    const x1 = t.right - b.left + 6, x2 = fr.left - b.left;
    if (x2 - x1 < 10) { linkEl.classList.remove('on', 'soft'); return; }
    linkEl.style.left = x1 + 'px'; linkEl.style.width = (x2 - x1) + 'px'; linkEl.style.top = (t.top + t.height / 2 - b.top - 1) + 'px';
    const wasOn = linkEl.classList.contains('on');
    linkEl.classList.toggle('soft', !state.on);
    if (state.on && !wasOn) { linkEl.classList.remove('on'); void linkEl.offsetWidth; }
    linkEl.classList.toggle('on', !!state.on);
    if (!state.on) linkEl.classList.add('soft'), (linkEl.style.opacity = '');
  }
  window.addEventListener('resize', () => placeLink());
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => placeLink());
  const live = (txt) => { const s = $('#contact-need'); if (!s) return; if (txt) { s.textContent = txt; s.hidden = false; } else { s.hidden = true; } };

  function render() {
    const want = state.on || state.hover || (reduce.matches ? SEQ[0] : SEQ[state.ghost]);
    const changed = want !== state.shown;
    state.shown = want;
    plate.dataset.show = want;
    plate.dataset.on = state.on ? 'true' : 'false';
    pieces.forEach(p => p.classList.toggle('is-shown', p.dataset.need === want));
    infos.forEach(i => {
      const target = state.on ? i.dataset.need === state.on : i.classList.contains('info-idle');
      i.classList.toggle('is-current', target);
    });
    switches.forEach(s => s.setAttribute('aria-checked', String(s.dataset.need === state.on)));
    hero.classList.toggle('powered', !!state.on);
    if (!state.on) pieces.forEach(p => p.classList.remove('fire'));
    placeLink();
    $$('.rec').forEach(r => r.classList.toggle('mine', !!state.on && r.dataset.need === state.on));
    if (state.on) live(`Votre besoin : ${NAMES[state.on][0]}. Réalisation associée : ${NAMES[state.on][1]}.`); else live('');
    return changed;
  }
  function fire(need) {
    const p = pieces.find(x => x.dataset.need === need);
    if (!p || reduce.matches) return;
    p.classList.remove('fire'); void p.offsetWidth; p.classList.add('fire');
    // les cotes comptent jusqu'à leur valeur pendant le balayage
    $$('.cotes text', p).forEach(t => {
      if (!t.dataset.end) t.dataset.end = t.textContent;
      const end = parseInt(t.dataset.end, 10);
      if (!end) return;
      const t0 = performance.now();
      const step = (now) => {
        const k = clamp((now - t0) / 1500);
        t.textContent = String(Math.round(end * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    // la lumière du tapis s'allume autour de la plaque
    const pr = plate.getBoundingClientRect(), mr = mat.getBoundingClientRect();
    pulse.x = pr.left - mr.left + pr.width / 2; pulse.y = pr.top - mr.top + pr.height / 2; pulse.t = performance.now();
    kick();
  }
  switches.forEach(s => {
    s.addEventListener('click', () => {
      const n = s.dataset.need;
      state.on = state.on === n ? null : n;
      state.hover = n;
      render();
      if (state.on) fire(n);
      if (navigator.vibrate && window.matchMedia('(pointer:coarse)').matches) navigator.vibrate(state.on ? 12 : 6);
    });
    s.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { state.hover = s.dataset.need; render(); } });
    s.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && state.hover === s.dataset.need) { state.hover = null; render(); } });
    s.addEventListener('focus', () => { if (s.matches(':focus-visible')) { state.hover = s.dataset.need; render(); } });
    s.addEventListener('blur', () => { if (state.hover === s.dataset.need) { state.hover = null; render(); } });
  });

  // au repos, les épures se tracent l'une après l'autre
  let cycle = 0;
  const heroVisible = () => window.scrollY < window.innerHeight * 0.9;
  function startCycle() {
    stopCycle();
    if (reduce.matches) return;
    cycle = setInterval(() => {
      if (state.on || state.hover || document.hidden || !heroVisible()) return;
      state.ghost = (state.ghost + 1) % SEQ.length;
      render();
    }, 5200);
  }
  function stopCycle() { clearInterval(cycle); cycle = 0; }
  render();
  startCycle();
  reduce.addEventListener?.('change', () => { render(); startCycle(); kick(); });

  /* ---------- 3. Le tapis (canvas) : grille, règles, lumière qui dérive ---------- */
  const mat = $('#mat'), ctx = mat.getContext('2d');
  let W = 0, H = 0, dpr = 1, base, bright, tmp, tctx;
  const R = 420;
  const LINE = '143,179,217';
  function layer(isBright) {
    const c = document.createElement('canvas');
    c.width = W * dpr; c.height = H * dpr;
    const g = c.getContext('2d'); g.scale(dpr, dpr);
    if (!isBright) {
      g.fillStyle = '#0b2038'; g.fillRect(0, 0, W, H);
      const gr = g.createRadialGradient(W * .65, H * .55, 0, W * .65, H * .55, Math.max(W, H) * .8);
      gr.addColorStop(0, 'rgba(24,60,98,.55)'); gr.addColorStop(1, 'rgba(11,32,56,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    }
    const S = 24;
    const lines = (step, a) => {
      g.strokeStyle = `rgba(${LINE},${a})`; g.lineWidth = 1; g.beginPath();
      for (let x = 0; x <= W; x += step) { g.moveTo(x + .5, 0); g.lineTo(x + .5, H); }
      for (let y = 0; y <= H; y += step) { g.moveTo(0, y + .5); g.lineTo(W, y + .5); }
      g.stroke();
    };
    lines(S, isBright ? .38 : .1);
    lines(S * 5, isBright ? .8 : .24);
    if (!isBright) {
      // règles sur les bords gauche et bas, comme un tapis de découpe
      g.fillStyle = `rgba(${LINE},.55)`; g.strokeStyle = `rgba(${LINE},.5)`; g.font = '9px "Spline Sans Mono",monospace';
      g.beginPath();
      for (let i = 0, y = H; y > 0; i++, y -= S) { const long = i % 5 === 0; g.moveTo(0, y + .5); g.lineTo(long ? 14 : 7, y + .5); if (long && i) g.fillText(String(i * 2).padStart(2, '0'), 18, y + 3); }
      for (let i = 0, x = 0; x < W; i++, x += S) { const long = i % 5 === 0; g.moveTo(x + .5, H); g.lineTo(x + .5, H - (long ? 14 : 7)); if (long && i) g.fillText(String(i * 2).padStart(2, '0'), x - 6, H - 18); }
      g.stroke();
      // rapporteur : arcs et rayons depuis l'angle bas gauche
      g.strokeStyle = `rgba(${LINE},.16)`;
      [220, 340].forEach(r => { g.beginPath(); g.arc(0, H, r, -Math.PI / 2, 0); g.stroke(); });
      for (let a = 15; a < 90; a += 15) { g.beginPath(); g.moveTo(0, H); g.lineTo(Math.cos(a * Math.PI / 180) * 340, H - Math.sin(a * Math.PI / 180) * 340); g.stroke(); }
    }
    return c;
  }
  function build() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = mat.clientWidth; H = mat.clientHeight;
    if (!W || !H) return;
    mat.width = W * dpr; mat.height = H * dpr;
    base = layer(false); bright = layer(true);
    tmp = document.createElement('canvas'); tmp.width = tmp.height = 2 * R * dpr; tctx = tmp.getContext('2d');
    draw(performance.now());
  }
  const ptr = { x: 0, y: 0, t: -1e9 };
  const light = { x: 0, y: 0, init: false };
  function draw(t) {
    if (!base) return;
    const tt = reduce.matches ? 0 : t;
    const dx = W * (W > 800 ? .66 : .5) + Math.sin(tt / 3300) * W * (W > 800 ? .2 : .28);
    const dy = H * .55 + Math.cos(tt / 2500) * H * .22;
    const active = performance.now() - ptr.t < 2500;
    const mr = active ? mat.getBoundingClientRect() : null;
    const mx = active ? ptr.x - mr.left : 0, my = active ? ptr.y - mr.top : 0;
    const tx = active ? dx * .35 + mx * .65 : dx, ty = active ? dy * .35 + my * .65 : dy;
    if (!light.init) { light.x = tx; light.y = ty; light.init = true; }
    light.x += (tx - light.x) * .08; light.y += (ty - light.y) * .08;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, mat.width, mat.height);
    ctx.drawImage(base, 0, 0);
    // zone éclairée : la grille « vive » découpée par un dégradé radial
    tctx.setTransform(1, 0, 0, 1, 0, 0);
    tctx.globalCompositeOperation = 'source-over';
    tctx.clearRect(0, 0, tmp.width, tmp.height);
    tctx.drawImage(bright, (light.x - R) * dpr, (light.y - R) * dpr, 2 * R * dpr, 2 * R * dpr, 0, 0, 2 * R * dpr, 2 * R * dpr);
    tctx.globalCompositeOperation = 'destination-in';
    tctx.scale(dpr, dpr);
    const g = tctx.createRadialGradient(R, R, 0, R, R, R);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.45, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    tctx.fillStyle = g; tctx.fillRect(0, 0, 2 * R, 2 * R);
    ctx.drawImage(tmp, (light.x - R) * dpr, (light.y - R) * dpr);
    ctx.globalCompositeOperation = 'lighter';
    const gl = ctx.createRadialGradient(light.x * dpr, light.y * dpr, 0, light.x * dpr, light.y * dpr, R * 1.1 * dpr);
    gl.addColorStop(0, 'rgba(120,170,230,.10)'); gl.addColorStop(1, 'rgba(120,170,230,0)');
    ctx.fillStyle = gl; ctx.fillRect(0, 0, mat.width, mat.height);
    ctx.globalCompositeOperation = 'source-over';
    // allumage : une lueur jaune se propage depuis la plaque
    const k = 1 - (performance.now() - pulse.t) / 1800;
    if (k > 0 && !reduce.matches) {
      const rr = (1 - k) * Math.max(W, H) * .5 + 120;
      const gp = ctx.createRadialGradient(pulse.x * dpr, pulse.y * dpr, 0, pulse.x * dpr, pulse.y * dpr, rr * dpr);
      gp.addColorStop(0, `rgba(255,208,40,${(.2 * k).toFixed(3)})`); gp.addColorStop(.6, `rgba(255,208,40,${(.07 * k).toFixed(3)})`); gp.addColorStop(1, 'rgba(255,208,40,0)');
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gp; ctx.fillRect(0, 0, mat.width, mat.height); ctx.globalCompositeOperation = 'source-over';
    }
    // réticule : sous le texte, dans le tapis
    if (active && !reduce.matches) {
      ctx.fillStyle = 'rgba(169,200,234,.34)';
      ctx.fillRect(0, Math.round(my * dpr), mat.width, 1);
      ctx.fillRect(Math.round(mx * dpr), 0, 1, mat.height);
    }
  }
  let raf = 0, timer = 0, lastT = 0, inView = true;
  const shouldRun = () => !reduce.matches && !document.hidden && inView && heroVisible();
  function loop(t) {
    raf = 0;
    if (!shouldRun()) return;
    draw(t); lastT = t;
    // dessin à environ 30 images par seconde : on attend avant de redemander une image
    timer = setTimeout(() => { timer = 0; if (shouldRun()) raf = requestAnimationFrame(loop); }, 18);
  }
  function kick() { if (!raf && !timer && shouldRun()) raf = requestAnimationFrame(loop); else if (!shouldRun() && reduce.matches) draw(0); }
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { inView = es[0].isIntersecting; kick(); }).observe(mat);
  document.addEventListener('visibilitychange', kick);
  let rt = 0;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { build(); kick(); }, 120); });
  build(); kick();

  /* ---------- 4. Nomenclature : lignes dépliables ---------- */
  const recs = $$('.rec');
  function setOpen(rec, open) {
    rec.classList.toggle('open', open);
    $('.rec-btn', rec).setAttribute('aria-expanded', String(open));
  }
  recs.forEach(rec => {
    $('.rec-btn', rec).addEventListener('click', () => {
      const will = !rec.classList.contains('open');
      recs.forEach(r => r !== rec && setOpen(r, false));
      setOpen(rec, will);
    });
  });
  function openById(id, scroll) {
    const rec = $('#project-' + id) || $('#' + id);
    if (!rec || !rec.classList.contains('rec')) return false;
    recs.forEach(r => setOpen(r, r === rec));
    if (scroll) setTimeout(() => window.scrollTo({ top: rec.getBoundingClientRect().top + window.scrollY - 84, behavior: reduce.matches ? 'auto' : 'smooth' }), 60);
    return true;
  }
  $$('[data-open]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); openById(a.dataset.open, true); history.replaceState(null, '', '#project-' + a.dataset.open); }));
  const fromHash = () => { const m = location.hash.match(/^#project-(.+)$/); if (m) openById(m[1], true); };
  window.addEventListener('hashchange', fromHash);
  if (location.hash) fromHash();

  // apparition des lignes au défilement (un seul passage)
  const list = $('#rec-list');
  if ('IntersectionObserver' in window && !reduce.matches) {
    const io = new IntersectionObserver(es => {
      es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    recs.forEach((r, i) => { r.style.setProperty('--rd', ((i % 4) * 0.06).toFixed(2) + 's'); io.observe(r); });
    list.classList.add('armed');
  }

  /* ---------- 5. Événements liés au défilement ---------- */
  const top = $('#top'), ops = $('#deroule'), opsFill = $('#ops-fill'), opItems = $$('.op'), contact = $('#contact'), ctitle = $('#contact-title');
  const themed = [$('#contact'), $('#deroule'), $('#realisations'), $('#besoin')];
  let tick = false, lastTheme = '', lastP = -1;
  function update() {
    tick = false;
    const vh = window.innerHeight, y = window.scrollY;
    // 5.1 ouverture recouverte par le papier
    const p = clamp(y / vh);
    if (p !== lastP) { lastP = p; heroIn.style.setProperty('--p', reduce.matches ? 0 : p.toFixed(3)); }
    heroIn.inert = y > vh * 1.02;
    // 5.2 thème de la barre
    for (const s of themed) {
      const r = s.getBoundingClientRect();
      if (r.top <= 40 && r.bottom > 40) {
        const th = s.dataset.theme;
        if (th !== lastTheme) { lastTheme = th; top.dataset.theme = th; xh.classList.toggle('ink', th !== 'dark'); }
        break;
      }
    }
    // 5.3 gamme : la ligne s'allume au défilement, les opérations aussi
    const r = ops.getBoundingClientRect(), tot = r.height - vh;
    if (tot > 0 && r.top < vh && r.bottom > 0 && !reduce.matches) {
      const f = clamp((-r.top / tot - 0.04) / 0.8);
      ops.style.setProperty('--o', f.toFixed(3));
      [0.02, 0.36, 0.68].forEach((th, i) => opItems[i].classList.toggle('lit', f >= th));
    }
    // 5.4 titre du contact : le trait devient plein
    const tr = ctitle.getBoundingClientRect();
    if (tr.top < vh * 1.1 && !reduce.matches) contact.style.setProperty('--c', clamp((vh * 0.92 - tr.top) / (vh * 0.42)).toFixed(3));
    kick();
  }
  const onScroll = () => { if (!tick) { tick = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  /* ---------- 6. Réticule : coordonnées dans les marges, traits sous le texte ---------- */
  const xh = $('#xh'), xx = $('#xh-x'), xy = $('#xh-y'), xhh = $('.xh-h', xh), xhv = $('.xh-v', xh);
  let px = 0, py = 0, pend = false, ptarget = null;
  const fine = window.matchMedia('(pointer:fine)').matches;
  const TEXT = 'h1,h2,h3,h4,p,li,a,button,dt,dd,figcaption,label,span,strong,em,small';
  const overText = (x, y) => { const e = document.elementFromPoint(clamp(x, 0, window.innerWidth - 1), clamp(y, 0, window.innerHeight - 1)); return !!(e && e.closest && e.closest(TEXT)); };
  function paintX() {
    pend = false;
    const inHero = window.scrollY < window.innerHeight * 0.6;
    const onText = !!(ptarget && ptarget.closest && ptarget.closest(TEXT));
    xh.classList.toggle('inhero', inHero);
    xh.classList.toggle('txt', onText);
    xh.classList.toggle('hot', !!(ptarget && ptarget.closest && ptarget.closest('a,button')));
    xhh.style.transform = `translate3d(0,${py}px,0)`;
    xhv.style.transform = `translate3d(${px}px,0,0)`;
    xx.style.transform = `translate3d(${clamp(px - 20, 6, window.innerWidth - 56)}px,0,0)`;
    xy.style.transform = `translate3d(0,${clamp(py - 8, 6, window.innerHeight - 30)}px,0)`;
    xx.classList.toggle('off', overText(px, window.innerHeight - 14));
    xy.classList.toggle('off', overText(window.innerWidth - 40, py));
    xx.textContent = `X${String(Math.round(px)).padStart(4, '0')}`;
    xy.textContent = `Y${String(Math.round(py)).padStart(4, '0')}`;
  }
  if (fine) {
    window.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      px = e.clientX; py = e.clientY; ptr.x = px; ptr.y = py; ptr.t = performance.now(); ptarget = e.target;
      xh.classList.add('on');
      if (!pend) { pend = true; requestAnimationFrame(paintX); }
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => xh.classList.remove('on'));
  }

  update();
})();
