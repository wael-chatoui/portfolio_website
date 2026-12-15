/* Fusion : le branchement allume la pièce.
   Un seul geste (brancher la fiche) déclenche tout : LED, courant le long du cordon, shader WebGL2 qui révèle la capture
   depuis l’arrivée du cordon, et la page entière qui prend les couleurs du site. Une seule boucle requestAnimationFrame
   partage le même repère de temps entre le cordon (canvas 2D) et la lumière (WebGL2). */
(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const pinMQ = matchMedia('(min-width: 960px) and (min-height: 760px)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  // courbe cubic-bezier(.2,.8,.2,1)
  const ease = (() => {
    const x1 = .2, y1 = .8, x2 = .2, y2 = 1;
    const bx = (t) => 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t;
    const by = (t) => 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;
    return (x) => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let a = 0, b = 1, t = x;
      for (let i = 0; i < 18; i++) { t = (a + b) / 2; if (bx(t) < x) a = t; else b = t; }
      return by(t);
    };
  })();

  /* ------------------------------------------------------------------ couleurs (OKLab) */
  const hex2rgb = (h) => { h = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16) / 255); };
  const lin = (c) => (c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4));
  const gam = (c) => (c <= .0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - .055);
  const toLab = ([r, g, b]) => {
    r = lin(r); g = lin(g); b = lin(b);
    const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
    const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
    const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
  };
  const fromLab = ([L, a, b]) => {
    const l = Math.pow(L + .3963377774 * a + .2158037573 * b, 3);
    const m = Math.pow(L - .1055613458 * a - .0638541728 * b, 3);
    const s = Math.pow(L - .0894841775 * a - 1.291485548 * b, 3);
    return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map((c) => clamp(gam(c)));
  };
  const css = (rgb) => `rgb(${rgb.map((c) => Math.round(c * 255)).join(',')})`;
  const mkPal = (g, i, a) => ({ g: toLab(hex2rgb(g)), i: toLab(hex2rgb(i)), a: toLab(hex2rgb(a)) });
  const PAL = {
    rest: mkPal('#141F25', '#F2F3EE', '#BCC4C0'),
    notifai: mkPal('#1E1D3C', '#FBF8F1', '#B9A8F7'),
    phoenix: mkPal('#10281B', '#FAF0D2', '#F6B91A'),
    miria: mkPal('#1C252D', '#EAF0F4', '#A9BFD0'),
    nikolife: mkPal('#07140F', '#F2F6F3', '#2FE37A'),
    attio: mkPal('#141F25', '#F2F3EE', '#5FD99B'),
  };
  const mixPal = (p, q, t) => ({ g: p.g.map((v, k) => lerp(v, q.g[k], t)), i: p.i.map((v, k) => lerp(v, q.i[k], t)), a: p.a.map((v, k) => lerp(v, q.a[k], t)) });
  let curPal = PAL.rest;
  let curRGB = { g: fromLab(PAL.rest.g), i: fromLab(PAL.rest.i), a: fromLab(PAL.rest.a) };
  const metaTheme = $('meta[name=theme-color]');
  function applyPal(p) {
    curPal = p;
    curRGB = { g: fromLab(p.g), i: fromLab(p.i), a: fromLab(p.a) };
    const st = root.style;
    st.setProperty('--ground', css(curRGB.g));
    st.setProperty('--ink', css(curRGB.i));
    st.setProperty('--accent', css(curRGB.a));
    if (metaTheme) metaTheme.setAttribute('content', css(curRGB.g));
  }

  /* ------------------------------------------------------------------ données (lues dans le HTML : une seule source) */
  const recMap = {};
  $$('.rec').forEach((rec) => {
    const get = (label) => {
      const h = $$('h4', rec).find((x) => x.textContent.trim() === label);
      return h && h.nextElementSibling ? h.nextElementSibling.textContent.trim() : '';
    };
    const links = $('.rec-links', rec);
    const flow = $('.flow', rec);
    recMap[rec.dataset.id] = {
      el: rec,
      name: $('.rec-name', rec).textContent.trim(),
      desc: $('.rec-desc', rec).textContent.trim(),
      besoin: get('Le besoin'), real: get('Ma réalisation'), tech: get('Technologies'),
      links: links ? links.innerHTML : '',
      flow: flow ? flow.outerHTML : '',
    };
  });
  const sockets = $$('.socket');
  const NEED_TITLE = sockets.map((s) => $('.socket-title', s).textContent.trim());
  // Les 4 prises, puis la 5e entrée « libre » (Niko’ Life Rent n’appartient à aucun des quatre besoins).
  const ITEMS = [
    { tex: 'miria', text: 'miria', flow: 'leads', pal: 'miria', label: 'Capture d’écran du site Miria.ai',
      note: 'Site en ligne le plus proche, avec des workflows CRM. Le flux ci-dessous est celui de mon CRM interne, Lead Generation CRM.', extra: { href: '#project-leads', text: 'Voir Lead Generation CRM' } },
    { tex: 'notifai', text: 'notifai', flow: 'notifai', pal: 'notifai', label: 'Capture d’écran du site Notifai' },
    { tex: 'phoenix', text: 'phoenix', flow: 'phoenix', pal: 'phoenix', label: 'Capture d’écran du site Phoenix Oasis' },
    { tex: 'schema', text: 'attio', flow: 'attio', pal: 'attio', label: 'Schéma de principe d’Attio Bridge : entreprise consultée sur LinkedIn, extension Chrome, API Go et PostgreSQL, fiche Attio',
      note: 'Outil interne, sans site en ligne : l’écran montre le principe, pas une capture.' },
    { tex: 'nikolife', text: 'nikolife', flow: null, pal: 'nikolife', label: 'Capture d’écran du site Niko’ Life Rent', free: true },
  ];
  const REST_LABEL = 'Quatre sites en production, éteints : Notifai, Phoenix Oasis, Miria.ai, Niko’ Life Rent.';
  const TEX_IDX = { mosaic: 0, miria: 1, notifai: 2, phoenix: 3, schema: 4, nikolife: 5 };
  const SHOTS = { notifai: '../assets/projects/notifai.jpg', phoenix: '../assets/projects/phoenix.jpg', miria: '../assets/projects/miria.jpg', nikolife: '../assets/projects/nikolife.jpg' };
  const itemOf = (i) => (i < 0 ? null : ITEMS[i]);

  /* ------------------------------------------------------------------ éléments */
  const pinEl = $('#pin'), stageEl = $('#besoin'), screenEl = $('#screen'), infoIn = $('#info-in'), infoEl = $('#info');
  const live = $('#live'), unplugBtn = $('#unplug'), hint = $('#plug-hint'), hit = $('#plug-hit');
  const glCanvas = $('#gl'), cordCanvas = $('#cord');
  const radios = $$('input[name=besoin]');

  /* ------------------------------------------------------------------ état */
  let pin = false;          // mode épinglé (grand écran)
  let glOK = false;         // WebGL2 prêt
  let cur = -1;             // -1 repos, 0..3 prises, 4 libre
  let interacted = false;
  let anchorS = 0, anchorIdx = -1; // le défilement lit depuis ici, sans jamais contredire le choix
  let tl = null;            // chronologie du branchement en cours
  const S = { A: 0, B: 0, levA: .1, levB: .1, rev: 1, palFrom: PAL.rest, palTo: PAL.rest, origin: [0, 0] };
  const reduced = () => reduceMQ.matches;

  /* ------------------------------------------------------------------ panneau d’information */
  let infoTimer = 0;
  function infoHTML(i) {
    const it = ITEMS[i];
    const t = recMap[it.text];
    const f = it.flow ? recMap[it.flow] : null;
    const eyebrow = it.free ? 'Hors des quatre besoins : un site web' : `Besoin : ${NEED_TITLE[i]}`;
    let h = `<p class="info-eyebrow">${eyebrow}</p>`;
    h += `<div class="info-top"><h2 class="info-name">${t.name}</h2><div class="info-links">${t.links}</div></div>`;
    h += `<p class="info-desc">${it.note || t.desc}${it.extra ? ` <a class="text-link" href="${it.extra.href}">${it.extra.text}</a>` : ''}</p>`;
    if (t.besoin || t.real) {
      h += '<div class="info-cols">';
      if (t.besoin) h += `<div><h3>Le besoin</h3><p>${t.besoin}</p></div>`;
      if (t.real) h += `<div><h3>Ma réalisation</h3><p>${t.real}</p></div>`;
      h += '</div>';
    }
    if (t.tech) h += `<p class="info-tech"><span>Technologies</span>${t.tech}</p>`;
    if (f && f.flow) h += f.flow;
    return h;
  }
  function idleHTML() {
    return '<p class="info-idle"><strong>4 sites en production</strong> <span>Notifai, Phoenix Oasis, Miria.ai, Niko’ Life Rent. Choisissez un besoin pour voir le plus proche.</span></p>';
  }
  function renderInfo(i, instant) {
    clearTimeout(infoTimer);
    const write = () => {
      infoIn.innerHTML = i < 0 ? idleHTML() : infoHTML(i);
      infoEl.classList.remove('lit');
      infoIn.classList.remove('out');
      if (i >= 0) { if (instant || reduced()) infoEl.classList.add('lit'); else setTimeout(() => { if (cur === i) infoEl.classList.add('lit'); }, 260); }
    };
    if (instant || reduced()) { write(); return; }
    infoIn.classList.add('out');
    infoTimer = setTimeout(write, 200);
  }
  function setScreenLabel(i) {
    screenEl.setAttribute('aria-label', i < 0 ? REST_LABEL : ITEMS[i].label);
  }

  /* ------------------------------------------------------------------ liste des réalisations */
  const recs = $$('.rec');
  function setRecOpen(rec, open) {
    if (open) rec.setAttribute('data-open', 'true'); else rec.removeAttribute('data-open');
    const b = $('.rec-btn', rec); if (b) b.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function openRec(id, exclusive) {
    const rec = recMap[id] && recMap[id].el; if (!rec) return null;
    if (rec.hidden) setView('all');
    if (exclusive) recs.forEach((r) => setRecOpen(r, r === rec)); else setRecOpen(rec, true);
    return rec;
  }
  recs.forEach((rec) => {
    $('.rec-btn', rec).addEventListener('click', () => setRecOpen(rec, !rec.hasAttribute('data-open')));
    setRecOpen(rec, rec.dataset.id === 'notifai');
  });
  function setView(view) {
    let n = 0;
    recs.forEach((r) => { const ok = view === 'all' || r.dataset.kind === view; r.hidden = !ok; if (ok) n++; });
    $$('.views button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
    $('#reals-count').textContent = `${n} réalisation${n > 1 ? 's' : ''}`;
    $('#rec-empty').hidden = n > 0;
  }
  $$('.views button').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#project-"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(9);
    const rec = openRec(id, false);
    if (!rec) return;
    e.preventDefault();
    rec.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', '#project-' + id);
  });

  /* ------------------------------------------------------------------ sélection d’un besoin */
  const textures = {};            // sources 2D prêtes pour WebGL
  const layers = {};              // repli CSS
  function stageVisible() { const r = pinEl.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }
  function scrollS() { return Math.max(0, -stageEl.getBoundingClientRect().top); }
  const stepPx = () => innerHeight * .7;

  function go(i, o = {}) {
    if (i === cur) return;
    const user = !!o.user;
    cur = i;
    if (user) {
      interacted = true;
      anchorS = scrollS(); anchorIdx = i;
    }
    hint.classList.remove('on');
    radios.forEach((r, k) => { r.checked = k === i; });
    sockets.forEach((s, k) => { if (k !== i) s.classList.remove('lit'); });
    unplugBtn.hidden = i < 0;
    const now = performance.now();
    // ce que l’on voit maintenant devient « sortant »
    if (tl && S.rev > .5) { S.A = S.B; S.levA = S.levB; } else if (!tl) { S.A = S.B; S.levA = S.levB; }
    S.palFrom = curPal;
    const it = itemOf(i);
    S.B = TEX_IDX[it ? it.tex : 'mosaic'];
    S.levB = it ? 1 : .1;
    S.palTo = PAL[it ? it.pal : 'rest'];
    S.rev = 0;
    tl = { i, born: now, dockAt: null, swapped: false, lit: false, user, pulse: pin && !reduced() && i >= 0 && i <= 3, tex: it ? it.tex : 'mosaic' };
    plug.docked = false;
    plug.stage = 'approach';
    if (user && i >= 0) {
      const txt = it ? it.label : '';
      const nm = it ? recMap[it.text].name : '';
      if (i <= 3) {
        live.textContent = `${NEED_TITLE[i]} branché : ${nm} allumé.`;
        const need = $('#contact-need');
        need.textContent = `Besoin choisi : ${NEED_TITLE[i]}. Réalisation la plus proche : ${nm}.`;
        need.hidden = false;
      } else {
        live.textContent = `${nm} allumé. ${txt}`;
      }
    } else if (user && i < 0) {
      live.textContent = 'Débranché : la pièce est éteinte.';
      $('#contact-need').hidden = true;
    }
    cordLit.frac = 0;
    if (user && !pin && i >= 0) setTimeout(() => {
      const r = screenEl.getBoundingClientRect();
      if (r.top < 64 || r.bottom > innerHeight - 90) screenEl.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' });
    }, 120);
    wake();
  }

  function updateTL(now) {
    if (!tl) return false;
    const t = now - tl.born;
    if (tl.dockAt == null) {
      if (!pin) tl.dockAt = tl.born;
      else if (plug.docked || (cur === 4 || cur < 0) && t > 420 && plug.settled || t > 1500) tl.dockAt = now;
      else if (reduced()) tl.dockAt = now;
    }
    if (tl.dockAt == null) return true;
    if (!tl.docked) {
      tl.docked = true;
      if (cur >= 0 && cur <= 3) sockets[cur].classList.add('lit');
      tlStart();
    }
    const pulseDur = 420;
    const pT = tl.pulse ? clamp((now - tl.dockAt) / pulseDur) : 1;
    cordLit.frac = cur >= 0 && cur <= 3 ? pT : 0;
    const revStart = tl.dockAt + (tl.pulse ? pulseDur * .8 : 0);
    const dur = reduced() ? 220 : (pin ? 900 : 700);
    const k = clamp((now - revStart) / dur);
    S.rev = reduced() ? k : ease(k);
    if (now >= revStart && !tl.swapped) {
      tl.swapped = true;
      renderInfo(cur, false);
      setScreenLabel(cur);
      setLayers(cur);
      const it = itemOf(cur);
      if (it) { openRec(it.text, true); screenEl.classList.add('lit'); } else screenEl.classList.remove('lit');
    }
    applyPal(mixPal(S.palFrom, S.palTo, S.rev));
    if (k >= 1) { S.A = S.B; S.levA = S.levB; tl = null; return false; }
    return true;
  }
  function tlStart() { /* point d’accroche (accroche sonore exclue : la page reste silencieuse) */ }

  function snap() {           // état final immédiat (changement de mode, chargement)
    tl = null;
    const it = itemOf(cur);
    S.A = S.B = TEX_IDX[it ? it.tex : 'mosaic']; S.levA = S.levB = it ? 1 : .1; S.rev = 1;
    S.palFrom = S.palTo = PAL[it ? it.pal : 'rest'];
    applyPal(S.palTo);
    renderInfo(cur, true); setScreenLabel(cur); setLayers(cur);
    screenEl.classList.toggle('lit', !!it);
    sockets.forEach((s, k) => s.classList.toggle('lit', k === cur));
    cordLit.frac = cur >= 0 && cur <= 3 ? 1 : 0;
    unplugBtn.hidden = cur < 0;
  }

  radios.forEach((r, k) => r.addEventListener('change', () => { if (r.checked) go(k, { user: true }); }));
  unplugBtn.addEventListener('click', () => { go(-1, { user: true }); });

  /* ------------------------------------------------------------------ repli CSS : images empilées dans l’écran */
  function buildLayers() {
    const mosaic = document.createElement('div'); mosaic.className = 'layer mosaic on';
    ['notifai', 'phoenix', 'miria', 'nikolife'].forEach((k) => { const im = new Image(); im.src = SHOTS[k]; im.alt = ''; im.decoding = 'async'; mosaic.appendChild(im); });
    screenEl.appendChild(mosaic); layers.mosaic = mosaic;
    Object.keys(SHOTS).forEach((k) => {
      const d = document.createElement('div'); d.className = 'layer'; d.dataset.tex = k;
      const im = new Image(); im.src = SHOTS[k]; im.alt = ''; im.decoding = 'async'; d.appendChild(im);
      screenEl.appendChild(d); layers[k] = d;
    });
    const sc = document.createElement('div'); sc.className = 'layer schema'; sc.dataset.tex = 'schema';
    screenEl.appendChild(sc); layers.schema = sc;
  }
  function setLayers(i) {
    const it = itemOf(i);
    const key = it ? it.tex : 'mosaic';
    Object.keys(layers).forEach((k) => layers[k].classList.toggle('on', k === key));
  }

  /* ------------------------------------------------------------------ cordon et fiche (canvas 2D) */
  const N = 26, PLUG_LEN = 56;
  const cctx = cordCanvas.getContext('2d');
  const rope = Array.from({ length: N }, () => ({ x: 0, y: 0, px: 0, py: 0 }));
  const cordLit = { frac: 0 };
  const plug = {
    x: 0, y: 0, vx: 0, vy: 0,        // pointe de la fiche
    dirx: 0, diry: 1,                // direction libre (suit le cordon)
    k: 0,                            // 0 pendue, 1 alignée sur la prise
    seg: 30, docked: false, settled: true, stage: 'approach',
    dragging: false, offx: 0, offy: 0, init: false, near: -1, wiggled: false,
  };
  const geo = { ax: 0, ay: -30, rx: 0, ry: 0, jacks: [], top: 0, h: 0, vw: 1, vh: 1, dpr: 1, vis: false };

  function measure() {
    const pr = pinEl.getBoundingClientRect();
    geo.top = pr.top; geo.h = pr.height; geo.vis = pr.bottom > 0 && pr.top < innerHeight;
    geo.jacks = $$('.jack').map((j) => { const r = j.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    const sr = screenEl.getBoundingClientRect();
    geo.screen = sr;
    const jx = geo.jacks.length ? geo.jacks[0].x : sr.left - 80;
    geo.ax = jx + Math.min(76, (sr.left - jx) * .55);
    geo.ay = pr.top - 30;
    geo.rx = geo.ax + 2; geo.ry = pr.top + pr.height * .36;
  }

  function resizeCanvases() {
    geo.vw = innerWidth; geo.vh = innerHeight;
    geo.dpr = Math.min(devicePixelRatio || 1, 2);
    cordCanvas.width = Math.round(geo.vw * geo.dpr); cordCanvas.height = Math.round(geo.vh * geo.dpr);
    geo.gs = Math.min(devicePixelRatio || 1, 1.5);
    glCanvas.width = Math.round(geo.vw * geo.gs); glCanvas.height = Math.round(geo.vh * geo.gs);
  }

  function initRope() {
    measure();
    const at = cur >= 0 && cur <= 3 && geo.jacks[cur];
    plug.x = at ? at.x : geo.rx; plug.y = at ? at.y : geo.ry; plug.vx = plug.vy = 0; plug.dirx = at ? -1 : 0; plug.diry = at ? 0 : 1; plug.k = at ? 1 : 0; plug.stage = 'insert';
    const ex = plug.x + (at ? PLUG_LEN : 0), ey = plug.y - (at ? 0 : PLUG_LEN);
    rope.forEach((p, i) => { const t = i / (N - 1); p.x = p.px = lerp(geo.ax, ex, t); p.y = p.py = lerp(geo.ay, ey, t); });
    plug.seg = Math.hypot(ex - geo.ax, ey - geo.ay) * 1.05 / (N - 1);
    plug.init = true;
  }

  function targetFor() {
    // pointe visée : la prise (arrivée en deux temps pour le petit « clic ») ou la position de repos
    if (cur >= 0 && cur <= 3 && !plug.dragging) {
      const j = geo.jacks[cur];
      return plug.stage === 'approach' ? { x: j.x + 18, y: j.y, k: 1 } : { x: j.x, y: j.y, k: 1 };
    }
    return { x: geo.rx, y: geo.ry, k: 0 };
  }

  function nearestJack(x, y) {
    let best = -1, bd = 80;
    geo.jacks.forEach((j, i) => { const d = Math.hypot(j.x - x, j.y - y); if (d < bd) { bd = d; best = i; } });
    return best;
  }

  function stepPlug(dt) {
    let busy = false;
    const tg = targetFor();
    if (plug.dragging) {
      // la fiche suit le pointeur ; elle s’aligne sur la prise quand elle approche
      const n = nearestJack(plug.x, plug.y);
      if (n !== plug.near) { sockets.forEach((s, k) => s.classList.toggle('near', k === n)); plug.near = n; }
      plug.k += ((n >= 0 ? .85 : 0) - plug.k) * (1 - Math.exp(-dt * 12));
      plug.vx = plug.vy = 0;
      plug.settled = false;
      return true;
    }
    if (reduced()) { plug.x = tg.x; plug.y = tg.y; plug.vx = plug.vy = 0; plug.k = tg.k; plug.stage = 'insert'; }
    else {
      const kk = 260, cc = 21;      // ressort légèrement sous-amorti : la fiche s’enfonce avec un petit rebond
      const sub = 3, h = dt / sub;
      for (let s = 0; s < sub; s++) {
        plug.vx += ((tg.x - plug.x) * kk - plug.vx * cc) * h;
        plug.vy += ((tg.y - plug.y) * kk - plug.vy * cc) * h;
        plug.x += plug.vx * h; plug.y += plug.vy * h;
      }
      plug.k += (tg.k - plug.k) * (1 - Math.exp(-dt * 11));
    }
    const d = Math.hypot(tg.x - plug.x, tg.y - plug.y), sp = Math.hypot(plug.vx, plug.vy);
    if (cur >= 0 && cur <= 3) {
      if (plug.stage === 'approach' && d < 9) plug.stage = 'insert';
      plug.docked = plug.stage === 'insert' && d < 2.2 && sp < 40;
    } else plug.docked = false;
    plug.settled = d < 1.5 && sp < 25 && Math.abs(plug.k - tg.k) < .02;
    if (!plug.settled) busy = true;
    return busy;
  }

  function stepRope(dt) {
    // direction effective de la fiche
    const ux = plug.dirx, uy = plug.diry;
    let dx = lerp(ux, -1, plug.k), dy = lerp(uy, 0, plug.k);
    const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    plug.cx = dx; plug.cy = dy;
    const ex = plug.x - dx * PLUG_LEN, ey = plug.y - dy * PLUG_LEN;
    const dist = Math.hypot(ex - geo.ax, ey - geo.ay);
    const wantSeg = Math.max(4, (dist * 1.045 + 26) / (N - 1));
    plug.seg += (wantSeg - plug.seg) * (1 - Math.exp(-dt * 8));
    const sub = 2, h = dt / sub; let energy = 0;
    for (let s = 0; s < sub; s++) {
      for (let i = 1; i < N - 1; i++) {
        const p = rope[i];
        const vx = (p.x - p.px) * .96, vy = (p.y - p.py) * .96;
        p.px = p.x; p.py = p.y;
        p.x += vx; p.y += vy + 1400 * h * h;
        energy += Math.abs(vx) + Math.abs(vy);
      }
      rope[0].x = rope[0].px = geo.ax; rope[0].y = rope[0].py = geo.ay;
      rope[N - 1].x = rope[N - 1].px = ex; rope[N - 1].y = rope[N - 1].py = ey;
      for (let it = 0; it < 16; it++) {
        for (let i = 0; i < N - 1; i++) {
          const a = rope[i], b = rope[i + 1];
          const ddx = b.x - a.x, ddy = b.y - a.y, dd = Math.hypot(ddx, ddy) || 1e-4;
          const diff = (dd - plug.seg) / dd * .5;
          const mx = ddx * diff, my = ddy * diff;
          if (i > 0) { a.x += mx; a.y += my; }
          if (i + 1 < N - 1) { b.x -= mx; b.y -= my; }
        }
        rope[0].x = geo.ax; rope[0].y = geo.ay; rope[N - 1].x = ex; rope[N - 1].y = ey;
      }
    }
    // direction libre = prolongement du dernier tronçon
    const a = rope[N - 3], b = rope[N - 1];
    let fx = b.x - a.x, fy = b.y - a.y; const fl = Math.hypot(fx, fy);
    if (fl > .01) { fx /= fl; fy /= fl; plug.dirx = lerp(plug.dirx, fx, .35); plug.diry = lerp(plug.diry, fy, .35); const l = Math.hypot(plug.dirx, plug.diry) || 1; plug.dirx /= l; plug.diry /= l; }
    return energy > 1.6;
  }

  function drawCord() {
    const W = geo.vw, H = geo.vh, d = geo.dpr;
    cctx.setTransform(d, 0, 0, d, 0, 0);
    cctx.clearRect(0, 0, W, H);
    if (!pin || !geo.vis) return;
    const fade = clamp(geo.top + geo.h > 0 ? (geo.top + geo.h) / (H * .55) : 0);
    cctx.globalAlpha = fade;
    const ink = curRGB.i.map((c) => Math.round(c * 255)).join(',');
    const acc = css(curRGB.a);
    cctx.lineCap = 'round'; cctx.lineJoin = 'round';
    const path = () => {
      cctx.beginPath(); cctx.moveTo(rope[0].x, rope[0].y);
      for (let i = 1; i < N - 1; i++) { const m = { x: (rope[i].x + rope[i + 1].x) / 2, y: (rope[i].y + rope[i + 1].y) / 2 }; cctx.quadraticCurveTo(rope[i].x, rope[i].y, m.x, m.y); }
      cctx.lineTo(rope[N - 1].x, rope[N - 1].y);
    };
    path(); cctx.strokeStyle = 'rgba(0,0,0,.35)'; cctx.lineWidth = 11; cctx.stroke();
    path(); cctx.strokeStyle = `rgba(${ink},.30)`; cctx.lineWidth = 8; cctx.stroke();
    path(); cctx.strokeStyle = `rgba(${ink},.20)`; cctx.lineWidth = 3; cctx.stroke();
    // courant : le cordon s’éclaire depuis la prise vers l’arrivée
    const lit = cordLit.frac;
    if (lit > 0) {
      const upto = Math.round((N - 1) * (1 - lit));   // index où le front s’arrête
      cctx.save(); cctx.shadowColor = acc; cctx.shadowBlur = 14; cctx.strokeStyle = acc; cctx.lineWidth = 2.5;
      cctx.beginPath(); cctx.moveTo(rope[N - 1].x, rope[N - 1].y);
      for (let i = N - 2; i >= upto; i--) cctx.lineTo(rope[i].x, rope[i].y);
      cctx.stroke(); cctx.restore();
      if (lit < 1) {
        const fp = rope[Math.max(0, upto)];
        const g = cctx.createRadialGradient(fp.x, fp.y, 0, fp.x, fp.y, 18);
        g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.35, acc); g.addColorStop(1, 'rgba(0,0,0,0)');
        cctx.fillStyle = g; cctx.beginPath(); cctx.arc(fp.x, fp.y, 18, 0, 7); cctx.fill();
      }
    }
    // fiche
    const ang = Math.atan2(plug.cy, plug.cx);
    cctx.save(); cctx.translate(plug.x, plug.y); cctx.rotate(ang); cctx.scale(1.12, 1.12);
    const body = `rgba(${ink},.9)`;
    const rr = (x, y, w, h, r) => { cctx.beginPath(); cctx.roundRect ? cctx.roundRect(x, y, w, h, r) : cctx.rect(x, y, w, h); };
    cctx.shadowColor = 'rgba(0,0,0,.45)'; cctx.shadowBlur = 10; cctx.shadowOffsetY = 3;
    rr(-50, -6, 16, 12, 4); cctx.fillStyle = `rgba(${ink},.38)`; cctx.fill();
    rr(-38, -12.5, 30, 25, 6); cctx.fillStyle = body; cctx.fill();
    cctx.shadowColor = 'transparent';
    rr(-34, -10, 22, 4, 2); cctx.fillStyle = 'rgba(255,255,255,.55)'; cctx.fill();
    rr(-9, -7.5, 5, 15, 1.5); cctx.fillStyle = '#9aa5a2'; cctx.fill();
    rr(-5, -5.5, 5.5, 11, 3); cctx.fillStyle = '#d6dcd9'; cctx.fill();
    cctx.beginPath(); cctx.arc(-24, 3, 2.6, 0, 7); cctx.fillStyle = plug.docked || (cur >= 0 && cur <= 3 && plug.k > .9) ? '#34D07C' : 'rgba(0,0,0,.35)'; cctx.fill();
    cctx.restore();
    cctx.globalAlpha = 1;
    // zone de saisie et aide
    const hx = plug.x - plug.cx * PLUG_LEN * .5, hy = plug.y - plug.cy * PLUG_LEN * .5;
    hit.style.transform = `translate(${hx}px,${hy}px)`;
    hint.style.transform = `translate(${plug.x + 30}px,${plug.y - 8}px)`;
  }

  /* glisser la fiche */
  hit.addEventListener('pointerdown', (e) => {
    if (!pin) return;
    e.preventDefault();
    hit.setPointerCapture(e.pointerId);
    plug.dragging = true; hit.classList.add('grab');
    plug.offx = plug.x - e.clientX; plug.offy = plug.y - e.clientY;
    interacted = true; hint.classList.remove('on');
    wake();
  });
  hit.addEventListener('pointermove', (e) => {
    if (!plug.dragging) return;
    plug.x = e.clientX + plug.offx; plug.y = e.clientY + plug.offy;
    wake();
  });
  const endDrag = (e) => {
    if (!plug.dragging) return;
    plug.dragging = false; hit.classList.remove('grab');
    const n = nearestJack(plug.x, plug.y);
    sockets.forEach((s) => s.classList.remove('near')); plug.near = -1;
    try { hit.releasePointerCapture(e.pointerId); } catch (_) { /* déjà relâché */ }
    if (n >= 0) {
      if (n === cur) { plug.stage = 'approach'; plug.docked = false; } else go(n, { user: true });
    }
    plug.stage = 'approach';
    wake();
  };
  hit.addEventListener('pointerup', endDrag);
  hit.addEventListener('pointercancel', endDrag);

  /* ------------------------------------------------------------------ WebGL2 : l’écran et la lumière */
  let gl = null, prog = null, U = {}, texObjs = [];
  const VS = '#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}';
  const FS = `#version 300 es
precision highp float;
uniform sampler2D uA; uniform sampler2D uB;
uniform vec2 uRes; uniform vec4 uRect; uniform vec2 uOrigin;
uniform float uR; uniform float uSoft; uniform float uLevA; uniform float uLevB;
uniform float uRadius; uniform float uFall; uniform float uRim; uniform vec3 uAccent; uniform float uFade; uniform float uPx;
out vec4 o;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float sdr(vec2 p, vec2 b, float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){
  vec2 f = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 c = uRect.xy + uRect.zw*.5;
  float sd = sdr(f-c, uRect.zw*.5, uRadius);
  // champ de révélation : un cercle qui s’élargit depuis l’arrivée du cordon, bord légèrement bruité
  float d = distance(f, uOrigin) + (vn(f/(70.*uPx))-.5)*uSoft*1.6;
  float m = uFade > .5 ? uR : 1. - smoothstep(uR-uSoft, uR+uSoft, d);
  // halo : la couleur moyenne de la capture déborde de l’écran
  vec2 uvc = clamp((f-uRect.xy)/uRect.zw, .03, .97);
  vec3 gA = textureLod(uA, uvc, 7.6).rgb*uLevA;
  vec3 gB = textureLod(uB, uvc, 7.6).rgb*uLevB;
  vec3 g = mix(gA, gB, m);
  float lum = dot(g, vec3(.2126,.7152,.0722));
  g *= min(1., .34/max(lum,.001));
  float ga = exp(-max(sd,0.)/uFall)*.62;
  vec4 glow = vec4(g*ga, ga);
  vec2 uv = (f-uRect.xy)/uRect.zw;
  vec3 cA = texture(uA, uv).rgb*uLevA;
  vec3 cB = texture(uB, uv).rgb*uLevB;
  vec3 col = mix(cA, cB, m);
  float rim = exp(-pow((d-uR)/(16.*uPx),2.))*uRim*step(.001,uR)*(1.-uFade);
  col += uAccent*rim*.55;
  float e = clamp(.5-sd/ (1.2*uPx), 0., 1.);
  col = mix(col, vec3(.95), .16*(1.-smoothstep(0.,1.6*uPx,abs(sd+.8*uPx))));
  vec4 scr = vec4(col*e, e);
  o = scr + glow*(1.-scr.a);
}`;
  function compile(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function makeTex(source) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function loadImg(src) {
    return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
  }
  function wrapText(c, text, x, y, maxW, lh) {
    const words = text.split(' '); let line = '';
    words.forEach((w) => { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > maxW && line) { c.fillText(line, x, y); y += lh; line = w; } else line = t; });
    if (line) { c.fillText(line, x, y); y += lh; }
    return y;
  }
  // schéma de principe d’Attio Bridge : aucune capture n’existe pour cet outil, on montre honnêtement son flux (textes réels)
  function drawSchema() {
    const cv = document.createElement('canvas'); cv.width = 1440; cv.height = 900;
    const c = cv.getContext('2d');
    c.fillStyle = '#0f1a1f'; c.fillRect(0, 0, 1440, 900);
    c.strokeStyle = 'rgba(242,243,238,.05)'; c.lineWidth = 1;
    for (let x = 0; x <= 1440; x += 60) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 900); c.stroke(); }
    for (let y = 0; y <= 900; y += 60) { c.beginPath(); c.moveTo(0, y); c.lineTo(1440, y); c.stroke(); }
    const flow = $$('.node', recMap.attio.el).map((n) => ({ cap: $('.node-cap', n).textContent, title: $('.node-title', n).textContent, real: $('.node-real', n).textContent }));
    const bw = 400, gap = 60, x0 = 60;
    const F_T = '300 50px Archivo,Arial,sans-serif', F_R = '400 31px "Instrument Sans",Arial,sans-serif';
    const lines = (font, text) => { c.font = font; const out = []; let l = ''; text.split(' ').forEach((w) => { const t = l ? l + ' ' + w : w; if (c.measureText(t).width > bw - 68 && l) { out.push(l); l = w; } else l = t; }); if (l) out.push(l); return out; };
    const prep = flow.map((n) => ({ n, t: lines(F_T, n.title), r: lines(F_R, n.real) }));
    const bh = Math.max(...prep.map((q) => 125 + q.t.length * 56 + 20 + q.r.length * 40)) + 20;
    const y0 = Math.round((900 - bh) / 2) + 30;
    prep.forEach((q, i) => {
      const n = q.n, x = x0 + i * (bw + gap);
      c.fillStyle = 'rgba(242,243,238,.06)'; c.strokeStyle = 'rgba(242,243,238,.28)'; c.lineWidth = 2;
      c.beginPath(); c.roundRect(x, y0, bw, bh, 18); c.fill(); c.stroke();
      c.fillStyle = '#5FD99B'; c.beginPath(); c.arc(x + 34, y0 + 38, 7, 0, 7); c.fill();
      c.fillStyle = 'rgba(242,243,238,.7)'; c.font = '500 25px "Instrument Sans",Arial,sans-serif';
      c.textBaseline = 'alphabetic';
      c.fillText(n.cap.toUpperCase(), x + 54, y0 + 47);
      c.fillStyle = '#F2F3EE'; c.font = F_T;
      let y = y0 + 125; q.t.forEach((l) => { c.fillText(l, x + 34, y); y += 56; });
      c.fillStyle = 'rgba(242,243,238,.72)'; c.font = F_R;
      y += 20 - 0; q.r.forEach((l) => { c.fillText(l, x + 34, y); y += 40; });
      if (i < flow.length - 1) {
        const ax = x + bw + 8, ay = y0 + bh / 2;
        c.strokeStyle = '#5FD99B'; c.lineWidth = 3; c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + gap - 20, ay); c.stroke();
        c.beginPath(); c.moveTo(ax + gap - 20, ay - 9); c.lineTo(ax + gap - 6, ay); c.lineTo(ax + gap - 20, ay + 9); c.closePath(); c.fillStyle = '#5FD99B'; c.fill();
      }
    });
    c.fillStyle = 'rgba(242,243,238,.6)'; c.font = '500 28px "Instrument Sans",Arial,sans-serif';
    c.fillText('ATTIO BRIDGE · SCHÉMA DE PRINCIPE', 60, 150);
    return cv;
  }
  function drawMosaic(imgs) {
    const cv = document.createElement('canvas'); cv.width = 1440; cv.height = 900;
    const c = cv.getContext('2d'); c.fillStyle = '#141F25'; c.fillRect(0, 0, 1440, 900);
    const w = 715, h = 447;
    [[imgs.notifai, 0, 0], [imgs.phoenix, 725, 0], [imgs.miria, 0, 453], [imgs.nikolife, 725, 453]].forEach(([im, x, y]) => c.drawImage(im, x, y, w, h));
    return cv;
  }

  async function initGL() {
    try { await Promise.race([Promise.all([document.fonts.load('300 50px Archivo'), document.fonts.load('500 25px "Instrument Sans"'), document.fonts.load('400 31px "Instrument Sans"')]), new Promise((r) => setTimeout(r, 2500))]); } catch (_) { /* polices système */ }
    const imgs = {};
    await Promise.all(Object.keys(SHOTS).map(async (k) => { imgs[k] = await loadImg(SHOTS[k]); }));
    const schema = drawSchema();
    const mosaic = drawMosaic(imgs);
    // repli CSS du schéma
    const si = new Image(); si.alt = ''; si.src = schema.toDataURL('image/png'); layers.schema.appendChild(si);
    gl = glCanvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) return false;
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    ['uA', 'uB', 'uRes', 'uRect', 'uOrigin', 'uR', 'uSoft', 'uLevA', 'uLevB', 'uRadius', 'uFall', 'uRim', 'uAccent', 'uFade', 'uPx'].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });
    gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1);
    gl.disable(gl.BLEND);
    texObjs = [mosaic, imgs.miria, imgs.notifai, imgs.phoenix, schema, imgs.nikolife].map(makeTex);
    glCanvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); glOK = false; setMode(); });
    return true;
  }

  function drawGL() {
    if (!glOK || !pin || !geo.vis) return;
    const s = geo.gs, W = glCanvas.width, H = glCanvas.height, sr = geo.screen;
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texObjs[S.A]);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texObjs[S.B]);
    const ox = geo.ax * s, oy = clamp(geo.ay + 90, sr.top + 24, sr.top + 80) * s;
    const soft = 80 * s, rmax = Math.hypot(W, H) + soft * 2;
    gl.uniform2f(U.uRes, W, H);
    gl.uniform4f(U.uRect, sr.left * s, sr.top * s, sr.width * s, sr.height * s);
    gl.uniform2f(U.uOrigin, ox, oy);
    gl.uniform1f(U.uR, reduced() ? S.rev : S.rev * rmax);
    gl.uniform1f(U.uSoft, soft);
    gl.uniform1f(U.uLevA, S.levA); gl.uniform1f(U.uLevB, S.levB);
    gl.uniform1f(U.uRadius, 12 * s);
    gl.uniform1f(U.uFall, 330 * s);
    gl.uniform1f(U.uRim, S.rev > 0 && S.rev < 1 ? 1 - S.rev : 0);
    gl.uniform3f(U.uAccent, curRGB.a[0], curRGB.a[1], curRGB.a[2]);
    gl.uniform1f(U.uFade, reduced() ? 1 : 0);
    gl.uniform1f(U.uPx, s);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ------------------------------------------------------------------ boucle unique */
  let raf = 0, last = 0, idleAt = 0;
  function wake() { if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function frame(now) {
    raf = 0;
    const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now;
    let busy = false;
    if (pin) {
      measure();
      if (!plug.init) initRope();
      if (!plug.dragging && geo.vis) busy = stepPlug(dt) || busy;
      else if (plug.dragging) busy = stepPlug(dt) || busy;
      busy = (geo.vis ? stepRope(dt) : false) || busy;
      // scroll → prise
      scrollDrive();
    }
    busy = updateTL(now) || busy;
    if (pin) { drawGL(); drawCord(); }
    // rappel discret après 4 s sans geste
    if (pin && !interacted && cur === -1) {
      if (!idleAt) idleAt = now;
      if (!plug.wiggled && now - idleAt > 4000 && !reduced()) { plug.wiggled = true; plug.vx = 260; plug.vy = -40; }
      hint.classList.toggle('on', geo.vis);
      if (!plug.wiggled) busy = true;
    }
    if (busy || plug.dragging) raf = requestAnimationFrame(frame);
  }

  function scrollDrive() {
    if (!pin || !geo.vis || plug.dragging) return;
    const s = scrollS();
    const idx = clamp(anchorIdx + Math.round((s - anchorS) / stepPx()), -1, 4);
    if (idx !== cur && !(tl && tl.i === idx)) go(idx, { user: false });
  }

  /* ------------------------------------------------------------------ modes */
  function setMode() {
    const wasPin = pin;
    pin = pinMQ.matches;
    root.classList.toggle('pin', pin);
    root.classList.toggle('gl-on', pin && glOK);
    if (pin !== wasPin || true) {
      resizeCanvases();
      if (pin) { plug.init = false; }
      snap();
    }
    wake();
  }

  /* ------------------------------------------------------------------ déroulé : le câble se tend au défilement */
  const rail = $('#steps-rail'), cable = $('#cable-live'), stepEls = $$('.step', rail);
  function stepsUpdate() {
    const r = rail.getBoundingClientRect();
    const p = reduced() ? 1 : clamp((innerHeight * .8 - r.top) / (r.height + innerHeight * .1));
    cable.style.setProperty('--p', p.toFixed(3));
    stepEls.forEach((s, i) => s.classList.toggle('on', p > (i + .35) / (stepEls.length + .2)));
  }

  /* ------------------------------------------------------------------ branchements globaux */
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => { ticking = false; stepsUpdate(); if (pin) { measure(); wake(); } });
  }, { passive: true });
  addEventListener('resize', () => { resizeCanvases(); if (pin) plug.init = false; wake(); });
  addEventListener('resize', (() => { let t = 0; return () => { clearTimeout(t); t = setTimeout(() => { if (pinMQ.matches !== pin) setMode(); }, 120); }; })());
  pinMQ.addEventListener('change', setMode);
  reduceMQ.addEventListener('change', () => { snap(); wake(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  $$('.lang button').forEach((b) => b.addEventListener('click', () => { /* bascule visuelle uniquement dans le prototype */ $$('.lang button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }));

  /* ------------------------------------------------------------------ démarrage */
  buildLayers();
  setView('all');
  stepsUpdate();
  setMode();
  window.__fusion = true;
  initGL().then((ok) => { glOK = !!ok; setMode(); }).catch((err) => { console.warn('WebGL indisponible, repli CSS :', err && err.message); glOK = false; setMode(); });
  if (location.hash.startsWith('#project-')) openRec(location.hash.slice(9), false);
  /* la barre « Réserver un appel » se retire quand le bouton de contact est à l’écran */
  const phonebar = $('#phonebar'), contactBtn = $('.contact-act .btn');
  if (phonebar && contactBtn && 'IntersectionObserver' in window) {
    new IntersectionObserver((e) => phonebar.classList.toggle('away', e[0].isIntersecting), { rootMargin: '0px 0px -80px 0px' }).observe(contactBtn);
  }
})();
