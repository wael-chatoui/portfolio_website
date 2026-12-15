/* Brassage. Un seul état (data-need sur body), un seul rendu idempotent (render), une seule fonction d'entrée (setNeed).
   Les contenus sont dans le HTML (lisibles sans JS). Ici : les besoins, leur réalisation principale, la composition SVG
   des deux besoins sans capture, puis le cordon (Verlet sur canvas 2D) et ses repli. */
'use strict';

/* ---------- données : les 4 besoins ---------- */
const NEEDS = {
  crm: { primary: 'leads', flux: 'crm', composition: {
    steps: [['Ce qui arrive', 'Scrapers Google Maps, ESN et PME'], ['Ce que fait l’outil', 'Scoring Gemini'], ['Ce que vous obtenez', 'Stockage Supabase et tableau de suivi']] } },
  saas: { primary: 'notifai', flux: 'saas' },
  multilingue: { primary: 'phoenix', flux: 'multilingue' },
  automatisation: { primary: 'attio', flux: 'automatisation', composition: {
    steps: [['Ce qui arrive', 'Extension navigateur'], ['Ce que fait l’outil', 'API Go et PostgreSQL, gestion des doublons'], ['Ce que vous obtenez', 'Fiches Attio']] } },
};
const ORDER = ['crm', 'saas', 'multilingue', 'automatisation'];
const SITES = ['notifai', 'phoenix', 'miria', 'nikolife'];

/* ---------- utilitaires ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const EASE_IN = 'cubic-bezier(.2,.8,.2,1)';
const EASE_OUT = 'cubic-bezier(.4,0,.2,1)';
const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
const mqPhone = matchMedia('(max-width: 699px)');
const hero = $('#besoin'), body = document.body;
const sockets = $$('.socket'), radios = $$('.socket input');
const rows = $$('.rec'), recList = $('#rec-list');
const fluxRows = $$('.flux-row');
const viewer = $('#viewer'), stage = $('#stage'), compo = $('#compo'), info = $('#stage-info');
const live = $('#live');
const S = { need: null, view: 'all', epoch: 0 };
const nl = (s) => s.replace(/ ([:;?!])/g, ' $1');
const needLabel = (id) => $(`.socket[data-need="${id}"] .socket-title`).textContent;
const rec = (id) => document.getElementById('project-' + id);
const recText = (id, h4) => { const h = $$('h4', rec(id)).find((e) => e.textContent === h4); return h ? h.nextElementSibling.textContent : ''; };
const matchesNeed = (r, id) => id && r.dataset.needs.split(' ').includes(id);
const animOK = () => !mqReduce.matches;

/* ---------- viewer : mosaïque, grand + ruban, composition ---------- */
function flip(items, mutate, opts = {}) {
  const first = new Map(items.map((e) => [e, e.getBoundingClientRect()]));
  mutate();
  if (!opts.animate) return;
  items.forEach((e) => {
    if (e.hidden) return;
    const f = first.get(e), l = e.getBoundingClientRect();
    if (!l.width || !f.width) return;
    const dx = f.left - l.left, dy = f.top - l.top, sx = opts.noScale ? 1 : f.width / l.width, sy = opts.noScale ? 1 : f.height / l.height;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < .01 && Math.abs(sy - 1) < .01) return;
    e.animate([{ transformOrigin: '0 0', transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})` }, { transformOrigin: '0 0', transform: 'none' }],
      { duration: opts.duration || 420, easing: EASE_IN, delay: opts.delay || 0 });
  });
}

function renderViewer(id, animate) {
  const tiles = $$('.tile', stage).map((t) => t.querySelector('.tile-media'));
  const main = id && NEEDS[id].primary;
  const isSite = id && SITES.includes(main);
  const mode = !id ? 'mosaic' : isSite ? 'site' : 'compo';
  flip(tiles, () => {
    viewer.dataset.mode = mode;
    $$('.tile', stage).forEach((t) => t.classList.toggle('is-main', mode === 'site' && t.dataset.site === main));
    compo.hidden = mode !== 'compo';
    info.hidden = mode !== 'site';
    if (mode === 'site') {
      info.innerHTML = '';
      const n = el('p', 'si-name', $('.rec-name', rec(main)).textContent);
      const d = el('p', 'si-desc', $('.rec-desc', rec(main)).textContent);
      const a = el('a', 'si-link', 'Voir la réalisation'); a.href = '#project-' + main;
      info.append(n, d, a);
    }
    if (mode === 'compo') {
      compo.innerHTML = '';
      const name = $('.rec-name', rec(main)).textContent;
      const ol = el('ol');
      NEEDS[id].composition.steps.forEach(([cap, txt]) => { const li = el('li'); const w = el('div'); w.append(el('b', '', cap), el('span', '', txt)); li.append(w); ol.append(li); });
      const a = el('a', 'si-link', 'Voir la réalisation'); a.href = '#project-' + main;
      compo.append(el('p', 'c-name', name), el('p', 'c-desc', $('.rec-desc', rec(main)).textContent), ol, a);
    }
  }, { animate });
  if (animate && mode === 'compo') compo.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0)' }], { duration: 380, easing: EASE_IN, delay: 40 });
  const line = $('#viewer-line');
  if (!id) line.innerHTML = '<strong>4 sites en production</strong> <span>Choisissez un besoin pour voir le plus proche.</span>';
  else { line.innerHTML = '<strong>Le plus proche de ce besoin&nbsp;:</strong> <span></span>'; $('span', line).textContent = $('.rec-name', rec(main)).textContent + '.'; }
}
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }

/* ---------- flux ---------- */
const fluxList = $('.flux-list'), FLUX_ORDER = [...fluxRows];
function renderFlux(id, animate) {
  const target = id || 'crm';
  const order = [...FLUX_ORDER.filter((r) => r.dataset.need === target), ...FLUX_ORDER.filter((r) => r.dataset.need !== target)];
  const inView = animate && fluxList.getBoundingClientRect().top < innerHeight && fluxList.getBoundingClientRect().bottom > 0;
  flip(fluxRows, () => {
    order.forEach((r) => fluxList.append(r));
    fluxRows.forEach((r) => {
      const open = r.dataset.need === target, was = r.dataset.open === 'true';
      r.dataset.open = open;
      $('.flux-btn', r).setAttribute('aria-expanded', open);
      if (open && !was && animate) revealFlow(r, 120);
    });
  }, { animate: inView, noScale: true, duration: 380, delay: 80 });
}
function revealFlow(row, delay) {
  $$('.node', row).forEach((n, i) => n.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0)' }], { duration: 300, easing: EASE_IN, delay: delay + 160 + i * 70, fill: 'backwards' }));
  signal(row, delay + 360);
}
function signal(row, delay = 0) {
  if (!animOK()) return;
  const flow = $('.flow', row); if (!flow) return;
  $$('.signal', flow).forEach((s) => s.remove());
  const dot = el('span', 'signal'); flow.append(dot);
  const vertical = mqPhone.matches;
  const dist = vertical ? flow.offsetHeight - 20 : flow.offsetWidth - 16;
  if (vertical) { dot.style.left = '3px'; dot.style.top = '4px'; }
  dot.animate([{ transform: 'translate(0,0)' }, { transform: vertical ? `translateY(${dist}px)` : `translateX(${dist}px)` }], { duration: 1100, delay, easing: 'ease-in-out', fill: 'both' }).onfinish = () => dot.remove();
}

/* ---------- réalisations ---------- */
function visibleRows() { return rows.filter((r) => !r.hidden); }
function renderRecords(id, animate) {
  const prim = id && NEEDS[id].primary;
  const inView = animate && recList.getBoundingClientRect().top < innerHeight && recList.getBoundingClientRect().bottom > 0;
  const orig = rows;
  rows.forEach((r) => { r.hidden = !(S.view === 'all' || r.dataset.kind === S.view); });
  flip(visibleRows(), () => {
    const sorted = id ? [...orig.filter((r) => r.dataset.id === prim), ...orig.filter((r) => r.dataset.id !== prim && matchesNeed(r, id)), ...orig.filter((r) => !matchesNeed(r, id))] : orig;
    let sep = $('#rec-sep');
    if (!sep) { sep = el('li', 'rec-sep', 'Autres réalisations'); sep.id = 'rec-sep'; sep.setAttribute('role', 'presentation'); }
    sep.remove();
    sorted.forEach((r) => recList.append(r));
    if (id) { const firstOther = sorted.find((r) => !matchesNeed(r, id) && !r.hidden); if (firstOther) recList.insertBefore(sep, firstOther); }
    rows.forEach((r) => { r.classList.toggle('is-match', !!id && matchesNeed(r, id)); setRecOpen(r, id ? r.dataset.id === prim : r.dataset.id === 'notifai'); });
  }, { animate: inView, duration: 360, delay: 160 });
  updateCounts(id);
}
function setRecOpen(r, open) { r.dataset.open = open; $('.rec-btn', r).setAttribute('aria-expanded', open); }
function updateCounts(id) {
  const vis = rows.filter((r) => S.view === 'all' || r.dataset.kind === S.view);
  rows.forEach((r) => { r.hidden = !vis.includes(r); });
  const sep = $('#rec-sep'); if (sep) { const others = vis.some((r) => !matchesNeed(r, id)); const mine = vis.some((r) => matchesNeed(r, id)); sep.hidden = !(id && others && mine); }
  const n = id ? vis.filter((r) => matchesNeed(r, id)).length : vis.length;
  $('#reals-count').textContent = id ? `${n} ${n > 1 ? 'réalisations' : 'réalisation'} sur ${vis.length} pour ce besoin` : `${vis.length} ${vis.length > 1 ? 'réalisations' : 'réalisation'}`;
  $('#rec-empty').hidden = vis.length > 0;
}

/* ---------- rendu global ---------- */
function render(id, { animate = false, source = 'api' } = {}) {
  S.need = id;
  body.dataset.need = id || '';
  radios.forEach((r) => { r.checked = r.value === id; });
  sockets.forEach((s) => { s.classList.toggle('plugged', s.dataset.need === id); s.classList.remove('near'); });
  const lab = id ? needLabel(id) : '';
  $('#status-line').innerHTML = id ? nl('Besoin : ') + '<span></span>' : 'Aucun besoin choisi&nbsp;: tout est affiché.';
  if (id) $('#status-line span').textContent = lab;
  $('#reset').hidden = !id;
  const sd = $('#status-desc'); sd.hidden = !id; if (id) sd.textContent = $(`.socket[data-need="${id}"] .socket-desc`).textContent;
  renderViewer(id, animate);
  renderFlux(id, animate);
  renderRecords(id, animate);
  const prim = id && NEEDS[id].primary, p = rec(prim || 'notifai');
  $('#delivered-link').textContent = $('.rec-name', p).textContent; $('#delivered-link').href = '#' + p.id;
  $('#delivered-text').textContent = recText(p.dataset.id, 'Ma réalisation');
  const cn = $('#contact-need'); cn.hidden = !id; if (id) cn.textContent = nl('Besoin : ') + lab;
  const total = rows.length, n = id ? rows.filter((r) => matchesNeed(r, id)).length : total;
  live.textContent = id ? `Besoin choisi : ${lab}. ${n} ${n > 1 ? 'réalisations' : 'réalisation'} sur ${total}.` : `Aucun besoin choisi. ${total} réalisations affichées.`;
  if (source !== 'hash') { try { history.replaceState(null, '', id ? '#besoin=' + id : location.pathname + location.search); } catch (e) {} }
}

function setNeed(id, opts = {}) {
  const source = opts.source || 'api';
  S.epoch++;
  const animate = animOK() && !opts.instant;
  render(id, { animate, source });
  Cord.set(id, source, animate);
}

/* ---------- entrées : radios, flux, reset, vues, enregistrements ---------- */
let arrowKey = false, arrowTimer = 0;
radios.forEach((r) => {
  r.addEventListener('change', () => {
    if (!r.checked) return;
    if (arrowKey) { arrowKey = false; clearTimeout(arrowTimer); arrowTimer = setTimeout(() => setNeed(r.value, { source: 'key' }), 650); }   // les flèches choisissent, la pause (ou Entrée) valide
    else setNeed(r.value, { source: 'key' });
  });
  r.addEventListener('pointerdown', () => { arrowKey = false; });
  r.addEventListener('keydown', (e) => {
    if (e.key.startsWith('Arrow')) arrowKey = true;
    if (e.key === 'Enter') { e.preventDefault(); clearTimeout(arrowTimer); setNeed(r.value, { source: 'key' }); }
    if (e.key === 'Escape') { e.preventDefault(); clearTimeout(arrowTimer); setNeed(null, { source: 'key' }); }
  });
});
sockets.forEach((s) => s.addEventListener('click', (e) => { if (e.target.closest('.proof')) return; const r = $('input', s); if (r.checked && S.need === r.value) setNeed(r.value, { source: 'tap' }); }));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && S.need && !e.defaultPrevented && !e.target.closest('input,textarea')) setNeed(null, { source: 'key' }); });
$('#reset').addEventListener('click', () => { setNeed(null, { source: 'reset' }); $('input', $('.socket')).focus({ preventScroll: true }); });
fluxRows.forEach((r) => $('.flux-btn', r).addEventListener('click', () => { if (S.need !== r.dataset.need) setNeed(r.dataset.need, { source: 'flux' }); }));
$('#trace').addEventListener('click', () => signal($('.flux-row[data-open="true"]')));
$$('.rec-btn').forEach((b) => b.addEventListener('click', () => { const r = b.closest('.rec'); const open = r.dataset.open !== 'true'; rows.forEach((x) => setRecOpen(x, false)); setRecOpen(r, open); }));
$$('.views button').forEach((b) => b.addEventListener('click', () => {
  S.view = b.dataset.view; $$('.views button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  updateCounts(S.need);
}));
$$('[data-internal]').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));
$$('.lang button').forEach((b) => b.addEventListener('click', () => $$('.lang button').forEach((x) => x.setAttribute('aria-pressed', x === b))));
/* Atterrissage sur une réalisation : on replie et on ouvre d'abord (sans transition), puis on défile une fois la mise en page stable. */
function goRec(id, scroll = true) {
  const r = rec(id); if (!r || !r.classList.contains('rec')) return;
  if (r.hidden) { S.view = 'all'; $$('.views button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.view === 'all')); updateCounts(S.need); }
  recList.classList.add('no-anim');
  rows.forEach((x) => setRecOpen(x, false)); setRecOpen(r, true);
  void recList.offsetHeight;
  if (scroll) r.scrollIntoView({ block: 'start' });
  requestAnimationFrame(() => requestAnimationFrame(() => recList.classList.remove('no-anim')));
}
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[href^="#project-"]');
  if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault(); goRec(a.getAttribute('href').slice(9));            // l'URL garde son #besoin=…
});
function openFromHash() {
  const h = location.hash;
  if (h.startsWith('#project-')) goRec(h.slice(9));
  else if (h.startsWith('#besoin=')) { const id = h.slice(8); if (NEEDS[id] && id !== S.need) setNeed(id, { source: 'hash', instant: true }); }
}
addEventListener('hashchange', openFromHash);

/* barre haute et barre fixe : le bouton plein change de place quand #contact est visible */
new IntersectionObserver((en) => body.classList.toggle('at-contact', en[0].isIntersecting), { rootMargin: '0px 0px -35% 0px' }).observe($('#contact'));

/* =====================================================================
   Cordon. Verlet 22 segments, pas fixe 1/120, 14 itérations. Un canvas, une boucle rAF, endormi au repos.
   L'extrémité du cordon (le dos de la fiche) est toujours pilotée : chute au chargement, glisser, trajet
   lever / translation / descente, retour au repos. Le Verlet ne fait que draper le cordon derrière elle.
   Écart au brief : la longueur du cordon suit le besoin (enrouleur) au lieu de rester à 1,18 × la distance max.
   ===================================================================== */
const Cord = (() => {
  const N = 22, DT = 1 / 120, ITER = 14, SLATE = '#1A2A33', FACE = '#F7F8F6', CLOIS = '#BCC4C0', SHEATH = '#55606B', LED = '#0A6B3C';
  const cv = $('#cord'), ctx = cv.getContext && cv.getContext('2d');
  const priseEl = $('#prise'), bayEl = $('#bay'), handle = $('#handle');
  const root = document.documentElement;
  let mode = 'canvas';            // 'canvas' | 'static'
  let W = 0, H = 0, dpr = 1, G = null, K = 1, PL = 66, PW = 24, CW = 9, R = 4.5, LIFT = 56;
  const x = new Float32Array(N + 1), y = new Float32Array(N + 1), px = new Float32Array(N + 1), py = new Float32Array(N + 1);
  let len = 300, lenT = 300, ang = Math.PI, kinPos = { x: 0, y: 0 }, floorLive = 0;
  let tween = null, spring = null, drag = null, intro = null, hint = null, blend = null, introPending = false, plugId = null, touched = false;
  let raf = 0, last = 0, acc = 0, sleepN = 0, slow = 0, frames = 0, running = false, visible = true, idleT = 0;
  let svg = null;

  const dirv = () => ({ x: Math.cos(ang), y: Math.sin(ang) });
  const setMode = (m) => { mode = m; root.classList.toggle('nodrag', m !== 'canvas'); };

  function measure() {
    const hr = hero.getBoundingClientRect();
    const rel = (r) => ({ x: r.left - hr.left + r.width / 2, y: r.top - hr.top + r.height / 2 });
    const prise = rel(priseEl.getBoundingClientRect());
    const br = bayEl.getBoundingClientRect();
    const floor = br.top - hr.top, bayBottom = br.bottom - hr.top;
    const phone = mqPhone.matches;
    K = phone ? .8 : hr.width < 1100 ? .9 : hr.width < 1280 ? 1 : 1.08; PL = 66 * K; PW = 24 * K; CW = phone ? 7 : hr.width < 1100 ? 8 : 9; R = CW / 2;
    const jacks = {};
    sockets.forEach((s) => { jacks[s.dataset.need] = rel($('.jack', s).getBoundingClientRect()); });
    const restX = Math.max(prise.x - (phone ? 120 : 250), 16 + PL);
    G = { W: hr.width, H: hr.height, prise, floor, bayBottom, jacks, phone, rest: { x: restX, y: floor - PW / 2 - 1 } };
    LIFT = clamp(floor - prise.y - 24, 20, 56);
  }
  const plugEnd = (j) => ({ x: j.x, y: j.y - PL });                    // dos de la fiche quand la pointe est au centre de la prise
  const floorFor = (id) => (id && G.jacks[id].y > G.floor + 60) ? G.bayBottom - R : G.floor;
  const lenFor = (t, slack, k = 1.01) => Math.hypot(t.x - G.prise.x, t.y - G.prise.y) * k + slack;
  function bez(e, i) {                                                 // courbe de repos : du prise vers le bas, puis le long du bord de la baie, jusqu'au dos de la fiche
    const p = G.prise, fl = G.floor - R, t = i / N, u = 1 - t;
    const c1 = { x: p.x, y: p.y + Math.max(36, (Math.min(fl, e.y) - p.y) * 1.02) }, c2 = { x: e.x + clamp((p.x - e.x) * .3, 30, 100), y: fl };
    return { x: u * u * u * p.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * e.x, y: Math.min(u * u * u * p.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * e.y, floorLive - R) };
  }
  function arc(e) { let L = 0, a = bez(e, 0); for (let i = 1; i <= N; i++) { const b = bez(e, i); L += Math.hypot(b.x - a.x, b.y - a.y); a = b; } return L; }
  const lenPlug = (id) => { const f = floorLive; floorLive = floorFor(id); const L = arc(plugEnd(G.jacks[id])) * 1.004 + 2; floorLive = f; return L; };
  const lenRest = () => { const f = floorLive; floorLive = G.floor; const L = arc(G.rest) * 1.004 + 2; floorLive = f; return L; };

  function place(e) {                                                  // cordon posé sur la courbe de repos
    for (let i = 0; i <= N; i++) { const q = bez(e, i); x[i] = px[i] = q.x; y[i] = py[i] = q.y; }
  }
  function relax(n) { for (let i = 0; i < n; i++) step(DT, 0); }
  function settleAt(id) {                                              // pose immédiate (chargement avec hash, resize, réduction)
    const e = id ? plugEnd(G.jacks[id]) : G.rest;
    plugId = id; tween = spring = intro = hint = blend = null; introPending = false; kinPos = { x: e.x, y: e.y };
    ang = id ? Math.PI / 2 : Math.PI; len = lenT = id ? lenPlug(id) : lenRest(); floorLive = floorFor(id);
    place(e); relax(140);
  }
  function cleanAt(id) {                                               // à l'arrêt, le cordon se range en douceur dans sa pose propre (évite les boucles résiduelles)
    const sx = x.slice(), sy = y.slice(), a0 = ang, k0 = { ...kinPos }, l0 = len, f0 = floorLive;
    settleAt(id);
    const tx = x.slice(), ty = y.slice();
    x.set(sx); y.set(sy); px.set(sx); py.set(sy); ang = a0; kinPos = k0; len = l0; floorLive = f0; plugId = id;
    blend = { t0: performance.now(), dur: 420, fx: sx, fy: sy, tx, ty };
  }
  const introFrom = () => ({ x: G.rest.x + 70, y: G.prise.y + 16 });
  function introPos(t) {                                               // chute 900 ms, un rebond, la fiche se couche
    const a = introFrom(), b = G.rest, f = .56;
    const yy = t < f ? lerp(a.y, b.y, Math.pow(t / f, 2)) : t < .8 ? b.y - 15 * Math.sin(Math.PI * (t - f) / (.8 - f)) : b.y - 3.5 * Math.sin(Math.PI * (t - .8) / .2);
    const xx = lerp(a.x, b.x, 1 - Math.pow(1 - clamp(t / .62, 0, 1), 2));
    return { x: xx, y: yy };
  }
  function prePose() {                                                 // fiche suspendue sous la plaque du viewer, avant la chute
    const a = introFrom(); plugId = null; tween = spring = hint = null; kinPos = { ...a }; ang = Math.PI * .6;
    floorLive = G.floor; len = lenT = lenFor(a, 14); place(a); relax(40);
  }

  /* --- source de l'extrémité --- */
  const ease = (t) => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  function endTarget(dt, now) {
    if (drag) {
      const d = dirv(), m = 12;
      let ex = drag.px - d.x * PL / 2, ey = drag.py - d.y * PL / 2;
      const tip = { x: ex + d.x * PL, y: ey + d.y * PL };                       // la proximité se juge sur le pointeur, pas sur la position bornée
      ex = clamp(ex, m + PW / 2, G.W - m - PW / 2); ey = clamp(ey, G.prise.y + 6, G.bayBottom - PL);
      let best = null, bd = 1e9;
      for (const id of ORDER) { const j = G.jacks[id]; const dd = Math.hypot(tip.x - j.x, tip.y - j.y); if (dd < bd) { bd = dd; best = id; } }
      const rad = 76 * K;
      drag.near = bd < rad ? best : null;
      if (drag.near) { const k = 1 - clamp(bd / rad, 0, 1); ex = clamp(ex + (G.jacks[drag.near].x - tip.x) * .55 * k, m + PW / 2, G.W - m - PW / 2); }
      sockets.forEach((s) => s.classList.toggle('near', s.dataset.need === drag.near));
      kinPos = { x: ex, y: ey }; return;
    }
    if (intro) {
      const t = clamp((now - intro.t0) / intro.dur, 0, 1);
      kinPos = introPos(t);
      if (t >= 1) { intro = null; kinPos = { ...G.rest }; floorLive = G.floor; armHint(); cleanAt(null); }
      return;
    }
    if (tween) {
      const t = clamp((now - tween.t0) / tween.dur, 0, 1);
      const [a, b, c] = tween.pts;
      const f = t < .32 ? ease(t / .32) : 1, g = t < .32 ? 0 : ease((t - .32) / .68);
      kinPos = t < .32 ? { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f) } : { x: lerp(b.x, c.x, g), y: lerp(b.y, c.y, g) };
      if (t >= 1) { const done = tween; tween = null; spring = { x: c.x, y: c.y, vx: 0, vy: 0, to: done.end }; }
      return;
    }
    if (spring) {                                                      // ressort critique ω = 24
      const w = 24, ax = w * w * (spring.to.x - spring.x) - 2 * w * spring.vx, ay = w * w * (spring.to.y - spring.y) - 2 * w * spring.vy;
      spring.vx += ax * dt; spring.vy += ay * dt; spring.x += spring.vx * dt; spring.y += spring.vy * dt;
      kinPos = { x: spring.x, y: spring.y };
      if (Math.abs(spring.vx) + Math.abs(spring.vy) < 2 && Math.hypot(spring.to.x - spring.x, spring.to.y - spring.y) < .3) { kinPos = { ...spring.to }; spring = null; cleanAt(plugId); }
      return;
    }
    if (hint) {                                                        // une seule invite : la fiche se soulève et se repose
      const t = (now - hint.t0) / hint.dur;
      if (t >= 1) { hint = null; kinPos = { ...G.rest }; }
      else kinPos = { x: G.rest.x, y: G.rest.y - 9 * Math.sin(Math.PI * t) * (1 - .3 * t) };
    }
  }
  function step(dt, now) {
    endTarget(dt, now);
    len += clamp(lenT - len, -2600 * dt, 2600 * dt);
    const need = Math.hypot(kinPos.x - G.prise.x, kinPos.y - G.prise.y) * 1.005; if (len < need) { len = need; if (lenT < need) lenT = need; }
    const fT = floorFor(plugId); floorLive += clamp(fT - floorLive, -700 * dt, 700 * dt);
    const g = 2600 * dt * dt, seg = len / N;
    for (let i = 1; i < N; i++) {
      let vx = (x[i] - px[i]) * .988, vy = (y[i] - py[i]) * .988;
      const sp = Math.hypot(vx, vy); if (sp > 40) { vx *= 40 / sp; vy *= 40 / sp; }
      px[i] = x[i]; py[i] = y[i]; x[i] += vx; y[i] += vy + g;
    }
    if (blend) {
      const t = clamp((now - blend.t0) / blend.dur, 0, 1), e = ease(t);
      for (let i = 1; i < N; i++) { x[i] = px[i] = lerp(blend.fx[i], blend.tx[i], e); y[i] = py[i] = lerp(blend.fy[i], blend.ty[i], e); }
      if (t >= 1) blend = null;
    }
    x[N] = px[N] = kinPos.x; y[N] = py[N] = kinPos.y;
    for (let it = 0; it < ITER; it++) {
      x[0] = G.prise.x; y[0] = G.prise.y;
      for (let i = 0; i < N; i++) {
        const dx = x[i + 1] - x[i], dy = y[i + 1] - y[i]; const d = Math.hypot(dx, dy) || 1e-4; const k = (d - seg) / d;
        const wa = i === 0 ? 0 : .5, wb = i + 1 === N ? 0 : .5, s = wa + wb;
        x[i] += dx * k * (wa / s); y[i] += dy * k * (wa / s); x[i + 1] -= dx * k * (wb / s); y[i + 1] -= dy * k * (wb / s);
      }
      for (let i = 0; i < N - 1; i++) {                                // raideur de flexion : pas d'angle vif, le cordon fait des courbes larges
        const dx = x[i + 2] - x[i], dy = y[i + 2] - y[i]; const d = Math.hypot(dx, dy) || 1e-4, mn = seg * 1.88;
        if (d < mn) {
          const k = (mn - d) / d * .5, wa = i === 0 ? 0 : 1, wb = i + 2 === N ? 0 : 1, s2 = wa + wb; if (!s2) continue;
          x[i] -= dx * k * wa / s2; y[i] -= dy * k * wa / s2; x[i + 2] += dx * k * wb / s2; y[i + 2] += dy * k * wb / s2;
        }
      }
      for (let i = 1; i < N; i++) { const fl = floorLive - R; if (y[i] > fl) y[i] = fl; }
    }
    for (let i = 1; i < N; i++) if (y[i] >= floorLive - R - .01) px[i] = x[i] - (x[i] - px[i]) * .35;   // friction sur le bord de la baie
    const want = (drag || plugId) ? Math.PI / 2 : Math.PI;
    const dA = Math.atan2(Math.sin(want - ang), Math.cos(want - ang));
    ang += dA * (1 - Math.exp(-dt * (drag ? 26 : 15)));
  }
  function energy() { let e = 0; for (let i = 1; i < N; i++) { const a = x[i] - px[i], b = y[i] - py[i]; e += a * a + b * b; } return e + Math.abs(len - lenT) * .5 + Math.abs(floorLive - floorFor(plugId)); }

  /* --- rendu --- */
  function resize() { dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(G.W * dpr); cv.height = Math.round(G.H * dpr); }
  function rr(c, a, b, w, h, r) { c.beginPath(); c.moveTo(a + r, b); c.arcTo(a + w, b, a + w, b + h, r); c.arcTo(a + w, b + h, a, b + h, r); c.arcTo(a, b + h, a, b, r); c.arcTo(a, b, a + w, b, r); c.closePath(); }
  function drawPlug(c, lit) {                                          // repère local : origine au dos de la fiche, +x vers la pointe, 66 × 24 unités
    c.save();
    c.shadowColor = 'rgba(26,42,51,.18)'; c.shadowBlur = 6 * dpr; c.shadowOffsetY = 6 * dpr;
    c.fillStyle = SLATE; c.strokeStyle = SLATE; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-2, -5); c.lineTo(19, -9.5); c.lineTo(19, 9.5); c.lineTo(-2, 5); c.closePath(); c.fill(); c.stroke();   // gaine anti-traction
    rr(c, 18, -12, 28, 24, 5); c.fill();                                                                                                  // corps
    c.restore();
    c.fillStyle = 'rgba(247,248,246,.3)'; [3, 8, 13].forEach((o) => c.fillRect(o, -4 + o * .1, 1.4, 8 - o * .2));                       // nervures de la gaine
    c.fillStyle = 'rgba(247,248,246,.28)'; c.fillRect(21, -9.5, 22, 1.6);                                                                // reflet du corps
    c.fillStyle = 'rgba(247,248,246,.18)'; c.fillRect(21, 7.6, 22, 1.2);
    c.fillStyle = CLOIS; c.strokeStyle = 'rgba(26,42,51,.55)'; c.lineWidth = 1;
    rr(c, 46, -8, 5, 16, 1.5); c.fill(); c.stroke();                                                                                     // collerette
    rr(c, 51, -6, 9, 12, 2); c.fill(); c.stroke();                                                                                       // manchon
    c.fillStyle = 'rgba(26,42,51,.35)'; c.fillRect(55, -6, 1.2, 12);
    c.fillStyle = SHEATH; rr(c, 60, -3.6, 6, 7.2, 3); c.fill();                                                                            // pointe
    if (lit) { c.fillStyle = FACE; c.beginPath(); c.arc(32, 0, 4, 0, 7); c.fill(); c.fillStyle = LED; c.beginPath(); c.arc(32, 0, 2.6, 0, 7); c.fill(); }   // voyant
  }
  const plugCenter = () => { const d = dirv(); return { x: x[N] + d.x * PL / 2, y: y[N] + d.y * PL / 2 }; };
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, G.W, G.H);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const path = () => { ctx.beginPath(); ctx.moveTo(x[0], y[0]); for (let i = 1; i < N; i++) ctx.quadraticCurveTo(x[i], y[i], (x[i] + x[i + 1]) / 2, (y[i] + y[i + 1]) / 2); ctx.lineTo(x[N], y[N]); };
    ctx.save();
    ctx.shadowColor = 'rgba(26,42,51,.18)'; ctx.shadowBlur = 6 * dpr; ctx.shadowOffsetY = 6 * dpr;
    ctx.strokeStyle = SLATE; ctx.lineWidth = CW; path(); ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.strokeStyle = 'rgba(247,248,246,.32)'; ctx.lineWidth = 1.6; ctx.translate(0, -CW * .2); path(); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.translate(x[N], y[N]); ctx.rotate(ang); ctx.scale(K, K); drawPlug(ctx, !!plugId && !drag); ctx.restore();
    const c = plugCenter(); handle.style.transform = `translate(${c.x}px,${c.y}px)`;
  }

  /* --- boucle --- */
  function frame(t) {
    raf = 0; if (!running || !visible || mode !== 'canvas') return;
    const dtf = Math.min((t - last) / 1000, .05); const raw = t - last; last = t;
    if (frames++ > 40 && raw > 24) { if (++slow >= 20) { fallback(); return; } } else slow = 0;
    acc += dtf; let n = 0;
    while (acc >= DT && n++ < 12) { step(DT, t); acc -= DT; }
    draw();
    const busy = drag || tween || intro || hint || spring || blend;
    if (!busy && energy() < .3) sleepN++; else sleepN = 0;
    if (sleepN > 30) { running = false; return; }
    raf = requestAnimationFrame(frame);
  }
  function wake() { if (mode !== 'canvas' || !G) return; sleepN = 0; running = true; if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  /* --- invite unique --- */
  function armHint() {
    clearTimeout(idleT);
    if (touched || mqReduce.matches) return;
    idleT = setTimeout(() => { if (!touched && !S.need && !drag && !tween && !intro && mode === 'canvas') { hint = { t0: performance.now(), dur: 760 }; wake(); } }, 2500);
  }
  const touch = () => { touched = true; clearTimeout(idleT); hint = null; };
  addEventListener('pointerdown', touch, { capture: true, passive: true });
  addEventListener('keydown', touch, { capture: true, passive: true });

  /* --- API --- */
  function set(id, source, animate) {
    if (!G) return;
    touch(); intro = null; introPending = false; blend = null;
    if (mode === 'static') { staticDraw(id); return; }
    if (!animate) { settleAt(id); draw(); wake(); return; }
    const now = performance.now(), cur = { x: kinPos.x, y: kinPos.y };
    const e = id ? plugEnd(G.jacks[id]) : G.rest;
    plugId = id; lenT = id ? lenPlug(id) : lenRest();
    if (source === 'drag' && id) { tween = null; spring = { x: cur.x, y: cur.y, vx: 0, vy: 0, to: e }; }
    else {                                                             // lever, translation, descente (ressort)
      spring = null;
      const top = Math.max(Math.min(cur.y, e.y) - LIFT, G.prise.y + 6);
      const dist = Math.hypot(cur.x - e.x, cur.y - e.y);
      tween = { t0: now, dur: clamp(380 + dist * .5, 420, 760), pts: [{ x: cur.x, y: cur.y }, { x: cur.x, y: Math.min(cur.y, top) }, { x: e.x, y: top }], end: e };
    }
    wake();
  }
  function fallback() {
    setMode('static'); running = false; cancelAnimationFrame(raf); raf = 0; handle.classList.remove('on'); cv.style.display = 'none';
    ensureSvg(); staticDraw(S.need);
  }
  const PLUG_SVG = '<path d="M-2 -5 L19 -9.5 L19 9.5 L-2 5Z" fill="#1A2A33" stroke="#1A2A33" stroke-width="2" stroke-linejoin="round"/><rect x="18" y="-12" width="28" height="24" rx="5" fill="#1A2A33"/><rect x="46" y="-8" width="5" height="16" rx="1.5" fill="#BCC4C0"/><rect x="51" y="-6" width="9" height="12" rx="2" fill="#BCC4C0"/><rect x="60" y="-3.6" width="6" height="7.2" rx="3" fill="#55606B"/><rect x="21" y="-9.5" width="22" height="1.6" fill="#F7F8F6" fill-opacity=".28"/><g class="lit" hidden><circle cx="32" cy="0" r="4" fill="#F7F8F6"/><circle cx="32" cy="0" r="2.6" fill="#0A6B3C"/></g>';
  function ensureSvg() {
    if (svg) return;
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'cord-live'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
    svg.innerHTML = '<path fill="none" stroke="#1A2A33" stroke-linecap="round"/><g>' + PLUG_SVG + '</g>';
    hero.append(svg);
  }
  function staticDraw(id) {
    if (mode !== 'static' && !(mqReduce.matches)) return;
    if (!G) return; ensureSvg();
    svg.setAttribute('viewBox', `0 0 ${G.W} ${G.H}`);
    const e = id ? plugEnd(G.jacks[id]) : G.rest, a = id ? 90 : 180, p = G.prise;
    const fl = G.floor - R;
    const d = id
      ? `M${p.x} ${p.y} C${p.x} ${fl} ${e.x + 90} ${fl} ${e.x + 24} ${fl} S${e.x} ${fl - 8} ${e.x} ${e.y}`
      : `M${p.x} ${p.y} C${p.x} ${fl} ${p.x - 40} ${fl} ${(p.x + e.x) / 2} ${fl} S${e.x + 40} ${fl} ${e.x} ${e.y}`;
    const path = $('path', svg); path.setAttribute('d', d); path.setAttribute('stroke-width', CW);
    const gEl = $('g', svg); gEl.setAttribute('transform', `translate(${e.x} ${e.y}) rotate(${a}) scale(${K})`);
    $('.lit', svg).hidden = !id;
    cv.style.display = 'none'; $('#cord-static').style.display = 'none'; handle.classList.remove('on');
  }
  function enterStatic() { setMode('static'); running = false; cancelAnimationFrame(raf); raf = 0; clearTimeout(idleT); ensureSvg(); svg.style.display = ''; staticDraw(S.need); }
  function leaveStatic() { if (!ctx || mode === 'canvas') return; setMode('canvas'); if (svg) svg.style.display = 'none'; cv.style.display = ''; handle.classList.add('on'); frames = 0; slow = 0; resize(); settleAt(S.need); draw(); wake(); }

  function init() {
    $('#cord-static').style.display = 'none';
    measure();
    if (!ctx || mqReduce.matches) { setMode('static'); ensureSvg(); staticDraw(S.need); }
    else {
      setMode('canvas'); resize(); handle.classList.add('on');
      if (S.need) settleAt(S.need);
      else {                                                           // chargement : après les polices et le premier rendu, la fiche tombe
        prePose(); introPending = true; draw();
        const go = () => { if (!introPending) return; introPending = false; intro = { t0: performance.now(), dur: 900 }; wake(); };
        Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 900))]).then(() => requestAnimationFrame(() => setTimeout(go, 250)));
      }
      wake();
    }
    const repose = () => {
      measure();
      if (mode !== 'canvas') { staticDraw(S.need); return; }
      resize();
      if (introPending || intro) { const t0 = intro && intro.t0; prePose(); if (t0) intro = { t0, dur: 900 }; }
      else settleAt(S.need);
      draw(); wake();
    };
    let sz = '';
    new ResizeObserver(() => { const k = Math.round(hero.offsetWidth) + 'x' + Math.round(hero.offsetHeight); if (k === sz) return; sz = k; repose(); }).observe(hero);
    document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) wake(); else { cancelAnimationFrame(raf); raf = 0; } });
    new IntersectionObserver((en) => { visible = en[0].isIntersecting && !document.hidden; if (visible) wake(); else { cancelAnimationFrame(raf); raf = 0; } }).observe(hero);
    mqReduce.addEventListener('change', () => { if (mqReduce.matches) enterStatic(); else leaveStatic(); });
    mqPhone.addEventListener('change', repose);
  }

  /* --- glisser la fiche : poignée 60 px, Pointer Events, touch-action seulement sur la poignée --- */
  handle.addEventListener('pointerdown', (e) => {
    if (mode !== 'canvas') return;
    try { handle.setPointerCapture(e.pointerId); } catch (_) {} handle.classList.add('drag');
    const hr = hero.getBoundingClientRect(); const c = plugCenter();
    drag = { id: e.pointerId, ox: e.clientX - hr.left - c.x, oy: e.clientY - hr.top - c.y, px: c.x, py: c.y, near: null };
    tween = spring = intro = hint = blend = null; introPending = false; wake(); e.preventDefault();
  });
  handle.addEventListener('pointermove', (e) => {
    if (!drag) return; const hr = hero.getBoundingClientRect();
    drag.px = e.clientX - hr.left - drag.ox; drag.py = e.clientY - hr.top - drag.oy; wake();
  });
  const release = (e) => {
    if (!drag) return;
    const near = drag.near; drag = null; handle.classList.remove('drag');
    try { handle.releasePointerCapture(e.pointerId); } catch (_) {}
    sockets.forEach((s) => s.classList.remove('near'));
    S.epoch++; render(near, { animate: animOK(), source: 'drag' }); set(near, 'drag', true);
    // Le focus suit le choix (suite au clavier possible), sans anneau de focus après un geste au pointeur.
    if (near) { const r = $('#need-' + near); if (r) { r.classList.add('from-pointer'); r.focus({ preventScroll: true }); const off = () => { r.classList.remove('from-pointer'); r.removeEventListener('blur', off); r.removeEventListener('keydown', off); }; r.addEventListener('blur', off); r.addEventListener('keydown', off); } }
  };
  handle.addEventListener('pointerup', release); handle.addEventListener('pointercancel', release);

  return { init, set, wake, get mode() { return mode; }, debug: () => ({ G, len, lenT, kinPos, ang, mode, running, PL, PW }) };
})();

/* ---------- démarrage ---------- */
(function boot() {
  try {
    const m = location.hash.match(/^#besoin=(\w+)/);
    const id = m && NEEDS[m[1]] ? m[1] : null;
    render(id, { animate: false, source: 'hash' });
    Cord.init();
    if (mqPhone.matches) $$('.group').forEach((d) => { d.open = false; });
    if (location.hash.startsWith('#project-')) { goRec(location.hash.slice(9)); document.fonts && document.fonts.ready.then(() => goRec(location.hash.slice(9))); }
    window.__brassage = { Cord, S, setNeed };                              // posé en dernier : sans lui, la page revient en mode sans JS (voir index.html)
  } catch (err) {
    document.documentElement.classList.remove('js');
    console.error(err);
  }
})();
