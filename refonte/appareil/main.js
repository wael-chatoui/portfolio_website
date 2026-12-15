(() => {
  'use strict';
  const doc = document, root = doc.documentElement;
  root.classList.add('js');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const $ = (s, r = doc) => r.querySelector(s);
  const $$ = (s, r = doc) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const NB = ' ';

  /* ---------- données (reprises de la fusion) ---------- */
  const NEED = {
    crm:            { n: '01', label: 'Outils métier et CRM',            name: 'Lead Generation CRM', kind: 'schema', st: 'Outil interne' },
    saas:           { n: '02', label: 'SaaS et applications IA',         name: 'Notifai',             kind: 'img',    st: 'En production' },
    multilingue:    { n: '03', label: 'Sites et plateformes multilingues', name: 'Phoenix Oasis',     kind: 'img',    st: 'En production' },
    automatisation: { n: '04', label: 'Automatisation et workflows IA',  name: 'Attio Bridge',        kind: 'schema', st: 'Outil interne' }
  };
  // démonstration : les quatre sites en production défilent (cellule -> interrupteur éclairé en veille)
  const CELLS = [
    { v: 'saas', name: 'Notifai', st: 'En production', b: 'SaaS et applications IA', t: 'React, TypeScript, Node.js, PostgreSQL, AI / LLMs, Capacitor', sw: 1 },
    { v: 'multilingue', name: 'Phoenix Oasis', st: 'En production', b: 'Sites et plateformes multilingues', t: 'Next.js, TypeScript, Prisma, next-intl, AI / LLMs', sw: 2 },
    { v: 'x-miria', name: 'Miria.ai', st: 'En production', b: 'CRM, SaaS et IA', t: 'Next.js, TypeScript, Supabase, AI / LLMs, Stripe', sw: 0 },
    { v: 'x-nikolife', name: 'Niko’ Life Rent', st: 'En production', b: 'Site web', t: 'Next.js, TypeScript, TailwindCSS', sw: -1 }
  ];

  const sws = $$('.sw');
  const swWrap = $('#sws');
  const screen = $('#screen');
  const slot = $('#slot');
  const cv = $('#lcd');
  const ctx = cv.getContext('2d');
  const tag = $('#scr-tag');
  const mode = $('#scr-mode');
  const live = $('#live');
  const h1 = $('.h1');
  const stage = $('#stage');
  const hero = $('.hero');
  const curtain = $('#curtain');
  const top = $('#top');
  const reg = $('#realisations');
  const seq = $('#deroule');
  const seqGrid = $('#seq-grid');
  const pads = $$('.pad');
  const contact = $('#contact');
  const disc = $('#disc');
  const ring = $('#ring');
  const bigWrap = $('.bigbtn-wrap');

  let state = 'idle';
  let W = 0, H = 0;
  let sweep = null;
  let raf = 0;
  let heroVisible = true;
  let covered = false, flying = false, rw = 0, rh = 0;
  let lastHi = -1, boot = 0, bootPending = !RM;
  const ORANGE = '#FF5A1F', DK = '#0B0F0E';

  /* ---------- niveaux de pixels (matrice de points) ---------- */
  const cache = new Map();
  const mk = (w, h) => { const c = doc.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
  const imgOf = v => $(`.scr-img[data-v="${v}"]`);
  const ready = i => i && i.complete && i.naturalWidth > 0;
  function levels(v, w, h) {
    const key = v + '|' + w + '|' + h;
    if (cache.has(key)) return cache.get(key);
    const img = imgOf(v);
    if (!ready(img)) return null;
    const base = mk(w, h), bx = base.getContext('2d');
    const ir = img.naturalWidth / img.naturalHeight, r = w / h;
    let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0;
    if (ir > r) { sw = sh * r; sx = (img.naturalWidth - sw) / 2; } else { sh = sw / r; }
    bx.drawImage(img, sx, 0, sw, sh, 0, 0, w, h);
    const out = [base];
    [4, 8, 14].forEach(css => {
      const b = Math.max(2, Math.round(css * DPR));
      const cw = Math.ceil(w / b), ch = Math.ceil(h / b);
      const s = mk(cw, ch), sx2 = s.getContext('2d');
      sx2.drawImage(base, 0, 0, cw, ch);
      const o = mk(w, h), ox = o.getContext('2d');
      ox.fillStyle = DK; ox.fillRect(0, 0, w, h);
      let d = null;
      try { d = sx2.getImageData(0, 0, cw, ch).data; } catch (e) { d = null; }
      if (d) {
        const g = Math.max(1, Math.round(b * .14));
        for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
          const k = (y * cw + x) * 4;
          ox.fillStyle = `rgb(${d[k]},${d[k + 1]},${d[k + 2]})`;
          ox.fillRect(x * b + g, y * b + g, b - g * 2, b - g * 2);
        }
      } else { ox.imageSmoothingEnabled = false; ox.drawImage(s, 0, 0, cw, ch, 0, 0, cw * b, ch * b); }
      out.push(o);
    });
    cache.set(key, out);
    return out;
  }

  /* ---------- mosaïque de veille ---------- */
  function drawMosaic(c, t, x0, x1, scanX) {
    const g = Math.round(3 * DPR), cw = Math.floor((W - g) / 2), ch = Math.floor((H - g) / 2);
    const hi = Math.floor(t / 2600) % 4;
    c.save();
    c.beginPath(); c.rect(x0, 0, x1 - x0, H); c.clip();
    c.fillStyle = DK; c.fillRect(x0, 0, x1 - x0, H);
    const strip = Math.max(4, Math.round(8 * DPR));
    CELLS.forEach((cell, i) => {
      const cx = (i % 2) * (cw + g), cy = (i >> 1) * (ch + g);
      const lv = levels(cell.v, cw, ch);
      if (lv) {
        for (let sx = 0; sx < cw; sx += strip) {
          const gx = cx + sx;
          if (gx + strip < x0 || gx > x1) continue;
          const d = Math.abs(gx + strip / 2 - scanX);
          const L = d < 28 * DPR ? 3 : d < 58 * DPR ? 2 : d < 92 * DPR ? 1 : 0;
          c.drawImage(lv[L], sx, 0, Math.min(strip, cw - sx), ch, gx, cy, Math.min(strip, cw - sx), ch);
        }
      }
      if (i !== hi) { c.fillStyle = 'rgba(11,15,14,.34)'; c.fillRect(cx, cy, cw, ch); }
      else { c.strokeStyle = ORANGE; c.lineWidth = 2 * DPR; c.strokeRect(cx + DPR, cy + DPR, cw - 2 * DPR, ch - 2 * DPR); }
      c.font = `500 ${Math.round(10 * DPR)}px "Martian Mono",monospace`;
      const lab = cell.name.toUpperCase(), tw = c.measureText(lab).width + 16 * DPR;
      c.fillStyle = DK; c.fillRect(cx + 8 * DPR, cy + ch - 26 * DPR, tw, 18 * DPR);
      c.fillStyle = i === hi ? ORANGE : '#E4E6E2'; c.textBaseline = 'middle';
      c.fillText(lab, cx + 16 * DPR, cy + ch - 17 * DPR);
    });
    c.restore();
    return hi;
  }
  function scanLine(c, x) {
    c.save();
    const gr = c.createLinearGradient(x - 70 * DPR, 0, x, 0);
    gr.addColorStop(0, 'rgba(255,90,31,0)'); gr.addColorStop(1, 'rgba(255,90,31,.28)');
    c.fillStyle = gr; c.fillRect(x - 70 * DPR, 0, 70 * DPR, H);
    c.shadowColor = ORANGE; c.shadowBlur = 22 * DPR; c.fillStyle = ORANGE;
    c.fillRect(x - 1.5 * DPR, 0, 3 * DPR, H);
    c.restore();
  }

  /* ---------- instantané de l'écran avant bascule ---------- */
  function snapshot(view, t) {
    const s = mk(W, H), sx = s.getContext('2d');
    sx.fillStyle = DK; sx.fillRect(0, 0, W, H);
    if (view === 'idle') drawMosaic(sx, t, 0, W, -9999);
    else if (NEED[view].kind === 'img') { const lv = levels(view, W, H); if (lv) sx.drawImage(lv[3], 0, 0); }
    else {
      sx.fillStyle = 'rgba(228,230,226,.16)';
      const gp = 18 * DPR;
      for (let y = gp / 2; y < H; y += gp) for (let x = gp / 2; x < W; x += gp) sx.fillRect(x, y, DPR, DPR);
    }
    return s;
  }

  const ease = p => 1 - Math.pow(1 - p, 3);
  function shouldRun() { return !RM && !doc.hidden && heroVisible && !covered && !flying; }
  function kick() { if (!raf && W && (sweep || (state === 'idle' && shouldRun()))) raf = requestAnimationFrame(frame); }

  function setIdleReadout(i) {
    const c = CELLS[i];
    $('#i-nom').textContent = c.name; $('#i-st').textContent = c.st; $('#i-b').textContent = c.b; $('#i-t').textContent = c.t;
    sws.forEach((s, k) => { if (k === c.sw) s.dataset.demo = '1'; else s.removeAttribute('data-demo'); });
    $$('.mo-c').forEach((m, k) => m.classList.toggle('hi', k === i));
  }

  function frame(now) {
    raf = 0;
    if (!W) return;
    let again = false;
    if (sweep) {
      const p = clamp((now - sweep.t0) / sweep.dur), lx = ease(p) * (W + 140 * DPR) - 70 * DPR;
      ctx.clearRect(0, 0, W, H);
      if (lx < W) { ctx.drawImage(sweep.snap, lx, 0, W - lx, H, lx, 0, W - lx, H); }
      if (state === 'idle') { drawMosaic(ctx, now, 0, Math.max(0, Math.min(W, lx)), lx); }
      else if (NEED[state].kind === 'img') {
        const lv = levels(state, W, H), st = Math.max(4, Math.round(8 * DPR));
        if (lv) for (let x = Math.max(0, lx - 150 * DPR); x < Math.min(W, lx); x += st) {
          const d = lx - x, L = d < 50 * DPR ? 3 : d < 100 * DPR ? 2 : 1;
          ctx.drawImage(lv[L], x, 0, st, H, x, 0, st, H);
        }
      }
      scanLine(ctx, lx);
      if (p >= 1) { sweep = null; if (state !== 'idle') ctx.clearRect(0, 0, W, H); }
      again = true;
    } else if (state === 'idle') {
      let scanX = ((now / 5500) % 1) * (W + 160 * DPR) - 80 * DPR, x1 = W;
      if (bootPending) { scanX = -200; x1 = 0; }
      else if (boot) {
        // mise sous tension : un premier balayage allume l'écran de gauche à droite
        const bp = clamp((now - boot) / 1300);
        if (bp < 1) { scanX = ease(bp) * (W + 80 * DPR) - 20 * DPR; x1 = Math.min(W, Math.max(0, scanX)); } else boot = 0;
      }
      ctx.clearRect(0, 0, W, H);
      const hi = drawMosaic(ctx, now, 0, x1, scanX);
      scanLine(ctx, scanX);
      if (hi !== lastHi) { lastHi = hi; setIdleReadout(hi); }
      again = true;
    }
    if (again && (sweep || shouldRun())) raf = requestAnimationFrame(frame);
  }

  function drawStatic() {
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    if (state === 'idle') drawMosaic(ctx, 0, 0, W, -9999);
  }

  function resize() {
    const r = slot.getBoundingClientRect();
    rw = r.width; rh = r.height;
    const w = Math.round(r.width * DPR), h = Math.round(r.height * DPR);
    if (w === W && h === H) return;
    W = w; H = h; cv.width = W; cv.height = H; cache.clear();
    if (RM) drawStatic(); else if (state === 'idle') kick();
  }

  /* ---------- bascule des interrupteurs ---------- */
  function applyState(next, user) {
    const prev = state;
    if (prev === next) return;
    const now = performance.now();
    const snap = (!RM && W) ? snapshot(prev, now) : null;
    state = next; screen.dataset.state = next; boot = 0;
    sws.forEach(s => s.setAttribute('aria-checked', s.dataset.need === next ? 'true' : 'false'));
    $$('.scr-view', screen).forEach(v => v.classList.toggle('on', next !== 'idle' && v.dataset.v === next));
    $$('.rd').forEach(r => { const on = r.dataset.for === next; r.hidden = !on; r.classList.toggle('in', on && !RM); });
    const idle = next === 'idle';
    tag.textContent = idle ? 'En veille' : NEED[next].name;
    mode.textContent = idle ? 'sites en ligne' : 'votre choix';
    if (idle) { lastHi = -1; }
    else { sws.forEach(s => s.removeAttribute('data-demo')); }
    // registre, contact
    $$('.row').forEach(r => r.classList.toggle('lit', !idle && r.dataset.needs.split(' ').includes(next)));
    const led = $('.reg-note .row-led'), nt = $('#reg-note-t');
    led.classList.toggle('lit', !idle);
    nt.textContent = idle ? `Aucun besoin choisi${NB}: les voyants restent éteints.` : `Voyants allumés${NB}: réalisations liées à «${NB}${NEED[next].label}${NB}».`;
    const cn = $('#c-need');
    cn.hidden = idle;
    if (!idle) {
      $('#c-n1').textContent = `Votre besoin${NB}: ${NEED[next].label.replace(/ (\S+)$/, NB + '$1')}.`;
      $('#c-n2').textContent = `Réalisation associée${NB}: ${NEED[next].name}, ${NEED[next].st.toLowerCase()}.`;
    }
    live.textContent = idle ? 'Interrupteur éteint. L’écran revient en démonstration.' : `Interrupteur ${NEED[next].n} allumé${NB}: ${NEED[next].name}, ${NEED[next].st.toLowerCase()}.`;
    if (user) { h1.classList.add('pulse'); setTimeout(() => h1.classList.remove('pulse'), 420); if (navigator.vibrate) navigator.vibrate(12); }
    schedule();
    if (RM) { drawStatic(); if (!idle) ctx.clearRect(0, 0, W, H); return; }
    if (snap) { sweep = { snap, t0: now, dur: idle ? 1000 : 900 }; }
    kick();
  }
  sws.forEach(s => s.addEventListener('click', () => {
    const on = s.getAttribute('aria-checked') === 'true';
    applyState(on ? 'idle' : s.dataset.need, true);
  }));
  swWrap.addEventListener('keydown', e => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const i = sws.indexOf(doc.activeElement); if (i < 0) return;
    e.preventDefault(); sws[(i + (e.key === 'ArrowDown' ? 1 : sws.length - 1)) % sws.length].focus();
  });
  if (!RM) swWrap.setAttribute('data-demo', '');

  $$('.scr-img').forEach(i => i.addEventListener('load', () => { cache.clear(); if (RM) drawStatic(); else kick(); }));
  if ('ResizeObserver' in window) new ResizeObserver(() => { resize(); measure(); schedule(); }).observe(slot);
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(e => { heroVisible = e[e.length - 1].isIntersecting; kick(); }) : null;
  if (io) io.observe(slot);
  doc.addEventListener('visibilitychange', kick);

  /* ---------- registre ---------- */
  $$('.row-btn').forEach(b => b.addEventListener('click', () => {
    const row = b.closest('.row'), open = row.hasAttribute('data-open');
    $$('.row').forEach(r => { r.removeAttribute('data-open'); $('.row-btn', r).setAttribute('aria-expanded', 'false'); });
    if (!open) { row.setAttribute('data-open', 'true'); b.setAttribute('aria-expanded', 'true'); }
  }));

  /* ---------- événements liés au défilement (aucun ne touche au besoin choisi) ---------- */
  let scrR = null, seqW = 1000, seqH = 400, tick = false;
  function measure() {
    measureScr();
    seqW = seqGrid.offsetWidth; seqH = seqGrid.offsetHeight;
    seqGrid.style.setProperty('--w', seqW + 'px'); seqGrid.style.setProperty('--h', seqH + 'px');
  }
  let curtainP = 0;
  // position de l'écran au repos, recalculée à chaque fois : valable même après un saut de défilement
  function measureScr() {
    const r = slot.getBoundingClientRect(), off = Math.min(0, stage.getBoundingClientRect().bottom - innerHeight);
    scrR = { t: r.top - off, r: innerWidth - r.right, b: innerHeight - r.bottom + off, l: r.left };
  }
  function update() {
    tick = false;
    const vh = innerHeight, vw = innerWidth;
    // l'écran de l'appareil grandit jusqu'à prendre toute la page
    if (!RM) {
      const st = stage.getBoundingClientRect(), run = Math.max(1, stage.offsetHeight - vh);
      // l'écran ne commence à grandir qu'une fois le bas du héros entièrement passé (petits écrans) et un peu de marge
      const lead = Math.max(0, hero.offsetHeight - vh) + (vw <= 980 ? 0.35 : 0.15) * vh;
      const cp = clamp((-st.top - lead) / Math.max(1, run * 0.8 - lead));
      curtainP = cp;
      measureScr();
      if (scrR) {
        const e = cp * cp * (3 - 2 * cp), k = 1 - e;
        const off = Math.min(0, st.bottom - vh);
        if (cp > 0.002 && st.bottom > 0) {
          const wd = vw - (scrR.l + scrR.r) * k, hd = vh - (scrR.t + scrR.b) * k;
          const schema = state !== 'idle' && NEED[state].kind === 'schema';
          // schéma : tout le cadre reste visible (contain) ; captures : plein cadre (cover)
          const sc = vw <= 980 ? wd / rw : schema ? Math.min(wd / rw * 0.94, (hd - 340) / rh) : Math.max(wd / rw, hd / rh);
          const sty = screen.style;
          screen.classList.add('fly'); screen.classList.toggle('big', cp > 0.5);
          sty.left = (scrR.l * k).toFixed(1) + 'px'; sty.top = (scrR.t * k + off).toFixed(1) + 'px';
          sty.width = wd.toFixed(1) + 'px'; sty.height = hd.toFixed(1) + 'px';
          sty.borderRadius = (6 * k).toFixed(1) + 'px';
          sty.setProperty('--e', e.toFixed(3)); sty.setProperty('--sy', schema && vw > 980 ? (-hd * 0.14 * e).toFixed(1) + 'px' : '0px'); sty.setProperty('--rw', rw + 'px'); sty.setProperty('--rh', rh + 'px'); sty.setProperty('--s', sc.toFixed(4));
          curtain.style.visibility = 'visible';
          curtain.style.opacity = '1';
          curtain.style.setProperty('--dim', (clamp((cp - 0.15) / 0.65) * (schema ? 0.1 : 0.4)).toFixed(2));
          curtain.style.setProperty('--gr', clamp((cp - 0.2) / 0.5).toFixed(2));
          curtain.style.setProperty('--co', clamp((cp - 0.55) / 0.3).toFixed(2));
        } else {
          if (screen.classList.contains('fly')) { screen.classList.remove('fly', 'big'); screen.removeAttribute('style'); }
          curtain.style.visibility = 'hidden';
        }
      }
      hero.style.setProperty('--hf', (1 - clamp(cp / 0.4)).toFixed(2));
      const was = covered, wasF = flying; covered = cp >= 0.97; flying = cp > 0.02;
      hero.inert = cp >= 0.4;
      if ((was && !covered) || (wasF && !flying)) kick();
      // séquenceur
      const sr = seq.getBoundingClientRect(), sRun = Math.max(1, seq.offsetHeight - vh);
      const sp = clamp((-sr.top / sRun - 0.08) / 0.78);
      seqGrid.style.setProperty('--p', sp.toFixed(4));
      pads.forEach((p, i) => p.classList.toggle('lit', sp >= i / 3 + 0.012));
      // contact : le disque orange part du bouton
      const cr = contact.getBoundingClientRect(), cRun = Math.max(1, contact.offsetHeight - vh);
      const kp = clamp(-cr.top / cRun);
      const br = bigWrap.getBoundingClientRect(), pr = $('.contact-pin').getBoundingClientRect();
      const ex = clamp(kp / 0.55), R = ex * Math.hypot(vw, vh) * 1.1;
      disc.style.clipPath = `circle(${R.toFixed(0)}px at ${(br.left + br.width / 2 - pr.left).toFixed(0)}px ${(br.top + br.height / 2 - pr.top).toFixed(0)}px)`;
      ring.style.setProperty('--rot', (kp * 320).toFixed(1) + 'deg');
      // barre du haut : sombre pendant le registre
      top.dataset.theme = kp > 0.4 ? 'or' : (cp > 0.6 && reg.getBoundingClientRect().bottom > 44) ? 'dark' : 'light';
    }
  }
  function schedule() { if (!tick) { tick = true; requestAnimationFrame(update); } }
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', () => { resize(); measure(); schedule(); });

  /* ---------- curseur : un point sur les fonds nus, un anneau sur les commandes, rien sur du texte ---------- */
  if (FINE) {
    const cur = $('#cursor');
    let mx = -1, my = -1, pend = false;
    const aim = () => {
      pend = false;
      if (mx < 0) return;
      const el = doc.elementFromPoint(mx, my);
      const hit = sel => !!(el && el.closest && el.closest(sel));
      const ringed = hit('.sw,.bigbtn');
      cur.classList.toggle('big', ringed);
      cur.classList.toggle('txt', !ringed && hit('p,h1,h2,h3,h4,dd,dt,li,a,button,strong,.plate,.fine,.coords'));
    };
    const later = () => { if (!pend) { pend = true; requestAnimationFrame(aim); } };
    doc.addEventListener('mousemove', e => {
      mx = e.clientX; my = e.clientY;
      cur.style.transform = `translate(${mx}px,${my}px)`; cur.classList.add('show');
      later();
    }, { passive: true });
    addEventListener('scroll', later, { passive: true });
    doc.addEventListener('mouseleave', () => { mx = -1; cur.classList.remove('show'); });
  }

  /* ---------- départ ---------- */
  screen.dataset.state = 'idle';
  setIdleReadout(0);
  resize(); measure(); update();
  if (RM) drawStatic();
  const powerOn = () => { if (!bootPending) return; bootPending = false; boot = performance.now(); root.classList.add('on'); kick(); };
  addEventListener('load', () => { resize(); measure(); update(); powerOn(); kick(); });
  setTimeout(powerOn, 2500);
  kick();
})();
