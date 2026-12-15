(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOut = t => 1 - Math.pow(1 - t, 4);
const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
let reduce = mqReduce.matches;
const root = document.documentElement;
const NB = ' ';

/* ---------- données ---------- */
const NEEDS = {
  crm:   { name: 'Lead Generation CRM', rec: 'leads', card: 'card-crm' },
  saas:  { name: 'Notifai', rec: 'notifai', tex: 'notifai', dom: 'notifai.fr' },
  multi: { name: 'Phoenix Oasis', rec: 'phoenix', tex: 'phoenix', dom: 'becomephoenix.com' },
  auto:  { name: 'Attio Bridge', rec: 'attio', card: 'card-auto' }
};
const PAPER = [238, 237, 233];
const texOf = n => n && (n.tex || (n.card ? 'card' : null));
const PHOTOS = { notifai: '../assets/projects/notifai.jpg', phoenix: '../assets/projects/phoenix.jpg', miria: '../assets/projects/miria.jpg', nikolife: '../assets/projects/nikolife.jpg' };
const DOMAINS = { notifai: 'notifai.fr', phoenix: 'becomephoenix.com', miria: 'miria.ai', nikolife: 'nikolife-rent.com' };
const IDLE = ['notifai', 'phoenix', 'miria', 'nikolife'];
const HOLD = 5200, FADE = 1500;

const stage = $('#stage'), canvas = $('#gl'), screenEl = $('#screen'), fbImg = $('#screen-img'), screenView = $('#screen-view');
const fHead = $('.f-head'), chip = $('#chip'), chipDom = $('#chip-dom'), fCount = $('#f-count'), fName = $('#f-name');
const api = window.__dc = { need: null, running: false, frames: 0, gl: false, accent: null };

/* ---------- couleur du site allumé, tirée des pixels de la capture ---------- */
const accents = {};
function accentOf(img) {
  const c = document.createElement('canvas'); c.width = 48; c.height = 30;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, 48, 30);
  const d = g.getImageData(0, 0, 48, 30).data;
  const bins = Array.from({ length: 12 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
  let r2 = 0, g2 = 0, b2 = 0;
  const hsv = (R, G, B) => { const mx = Math.max(R, G, B), mn = Math.min(R, G, B), dd = mx - mn; let h = 0; if (dd) { h = mx === R ? ((G - B) / dd + 6) % 6 : mx === G ? (B - R) / dd + 2 : (R - G) / dd + 4; } return [h * 60, mx ? dd / mx : 0, mx]; };
  for (let i = 0; i < d.length; i += 4) {
    const R = d[i] / 255, G = d[i + 1] / 255, B = d[i + 2] / 255;
    r2 += R; g2 += G; b2 += B;
    const [h, s, v] = hsv(R, G, B);
    if (s < .25 || v < .35) continue;
    const bn = bins[Math.floor(h / 30) % 12], k = 1;
    bn.w += k; bn.r += R * k; bn.g += G * k; bn.b += B * k;
  }
  const n = d.length / 4;
  const best = bins.reduce((m, x) => x.w > m.w ? x : m, bins[0]);
  const [R, G, B] = best.w > 8 ? [best.r / best.w, best.g / best.w, best.b / best.w] : [r2 / n, g2 / n, b2 / n];
  let [h, sv] = hsv(R, G, B);
  const s = Math.min(sv, .62) * .9, L = .72;
  const f = (n2) => { const k = (n2 + h / 30) % 12, a = s * Math.min(L, 1 - L); return Math.round(255 * (L - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return `rgb(${f(0)}, ${f(8)}, ${f(4)})`;
}
function tintOf(rgb) {
  const m = rgb.match(/\d+/g).map(Number), w = [244, 243, 239], k = .42;
  return `rgb(${m.map((v, i) => Math.round(v * k + w[i] * (1 - k))).join(', ')})`;
}
function setAccent(key) {
  const tex = key && NEEDS[key].tex, a = tex && accents[tex];
  if (a) { root.style.setProperty('--accent', a); root.style.setProperty('--tint', tintOf(a)); api.accent = a; }
  else { root.style.removeProperty('--accent'); root.style.removeProperty('--tint'); api.accent = null; }
}

/* ======================================================================
   WebGL : l’écran et la lumière qu’il projette sur la page
   ====================================================================== */
const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D uA; uniform sampler2D uB;
uniform vec2 uRes; uniform vec2 uCrop; uniform vec4 uRect; uniform vec4 uW;
uniform float uMix, uBright, uSpill, uFlash, uDpr, uCard; uniform vec2 uShift;
out vec4 o;
const vec3 BG = vec3(11.,11.,12.)/255.;
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
vec3 samp(vec2 uv, float lod){
  float x = (uv.x-.5)*uCrop.x+.5, y = uv.y*uCrop.y;
  /* fondu en séquence : l'ancienne capture s'éteint, puis la nouvelle entre ; jamais deux sites superposés */
  vec3 b = textureLod(uB,vec2(x+uShift.y,y),lod).rgb, a = textureLod(uA,vec2(x+uShift.x,y),lod).rgb;
  return uMix < .5 ? b*(1.-smoothstep(0.,.46,uMix)) : a*smoothstep(.54,1.,uMix);
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y);
  vec2 lo = uRect.xy, hi = uRect.xy+uRect.zw;
  vec2 q = clamp(p, lo, hi);
  /* distance pondérée : la lumière part des bords et ne gagne pas le texte à gauche ni au-dessus */
  float dx = p.x < lo.x ? (lo.x-p.x)*uW.x : (p.x > hi.x ? (p.x-hi.x)*uW.y : 0.);
  float dy = p.y < lo.y ? (lo.y-p.y)*uW.z : (p.y > hi.y ? (p.y-hi.y)*uW.w : 0.);
  float d = length(vec2(dx,dy));
  bool outside = p.x < lo.x || p.x > hi.x || p.y < lo.y || p.y > hi.y;
  float lodBase = max(0., log2(1440.*uCrop.x/uRect.z) - .35);
  vec3 col = BG;
  if(outside){
    float R = .075*min(uRes.x, uRes.y*1.25);
    float k = exp(-d/R) * (1.-smoothstep(1.5*R, 3.6*R, d));
    float lod = clamp(lodBase+4.2+log2(1.+d/(30.*uDpr)), 4.2, 8.);
    vec3 sp = samp((q-uRect.xy)/uRect.zw, lod);
    float L = dot(sp, vec3(.2126,.7152,.0722));
    vec3 hue = sp/max(L,.04);
    float peak = min(L*.5, .13);
    col += hue*peak*k*uSpill*(smoothstep(0., 60.*uDpr, uRes.y-p.y)*.6+.4);
  } else {
    vec2 uv = (p-uRect.xy)/uRect.zw;
    vec3 img = samp(uv, lodBase);
    float dim = 1.-smoothstep(.62,1.,uBright);
    img = mix(img, vec3(.1,.1,.105), uCard);   /* fiche des outils internes : dalle sombre, la lumière reste neutre */
    img = pow(img, vec3(1.+.8*dim));          /* au repos : assombri et contrasté, pas voilé */
    col = img*uBright + vec3(.85,.92,1.)*uFlash*uBright;
  }
  col += (hash(gl_FragCoord.xy)+hash(gl_FragCoord.yx+7.)-1.)/255.;
  o = vec4(col,1.);
}`;

let gl = null, U = {}, tex = {}, dummy = null, glReady = false;
function initGL() {
  gl = /[?&]nogl/.test(location.search) ? null : canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return false;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(o)); return null; } return o; };
  const v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS);
  if (!v || !f) return false;
  const prog = gl.createProgram(); gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog)); return false; }
  gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  ['uA', 'uB', 'uRes', 'uCrop', 'uRect', 'uW', 'uMix', 'uBright', 'uSpill', 'uFlash', 'uDpr', 'uCard', 'uShift'].forEach(n => U[n] = gl.getUniformLocation(prog, n));
  gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1);
  dummy = makeTex(null);
  const pc = document.createElement('canvas'); pc.width = pc.height = 8; const pg = pc.getContext('2d'); pg.fillStyle = `rgb(${PAPER})`; pg.fillRect(0, 0, 8, 8); tex.card = makeTex(pc);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); glReady = false; api.gl = false; toFallback(); });
  return true;
}
function makeTex(src) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([11, 11, 12, 255]));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}

/* ---------- état du moteur ---------- */
const E = { cur: 'notifai', prev: 'notifai', mix: 1, bright: .58, spill: 0, flash: 0 };
const REST = { bright: .58, spill: 0 };
const LIT = { bright: 1, spill: 1 }, LIT_CARD = { bright: .95, spill: .5 };
const mqPhone = matchMedia('(max-width: 860px)');
let anim = null, fade = null, raf = 0, idleTimer = 0, idleIdx = 0, visible = true;
let rect = [0, 0, 1, 1], W = 1, H = 1, dpr = 1, crop = [1, 1], shift = 0;
/* au repos, le titre de Miria est calé à gauche : sa fenêtre part du bord gauche, les autres sont centrées */
const shiftFor = k => (!api.need && k === 'miria') ? .03 + crop[0] / 2 - .5 : 0;

function loadPhotos() {
  IDLE.forEach((k, i) => {
    const im = new Image(); im.decoding = 'async'; if (i === 0) im.fetchPriority = 'high';
    im.onload = () => {
      try { accents[k] = accentOf(im); } catch (e) {}
      if (gl) tex[k] = makeTex(im);
      if (api.need && NEEDS[api.need].tex === k) setAccent(api.need);
      kick();
    };
    im.src = PHOTOS[k];
  });
}

function sizeGL() {
  const r = stage.getBoundingClientRect();
  const top = scrollY, h = Math.round(r.bottom + top);
  root.style.setProperty('--hero-h', h + 'px');
  if (!gl) return;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.round(innerWidth * dpr)), hh = Math.max(1, Math.round(h * dpr));
  if (canvas.width !== w || canvas.height !== hh) { canvas.width = w; canvas.height = hh; }
  gl.viewport(0, 0, w, hh);
  W = w; H = hh;
  const s = screenEl.getBoundingClientRect();
  rect = [s.left * dpr, (s.top + top) * dpr, s.width * dpr, s.height * dpr];
  const a = s.width / Math.max(1, s.height);
  if (api.need) { crop = a > 1.6 ? [1, 1.6 / a] : [a / 1.6, 1]; shift = 0; }
  else { const fx = Math.min(1, a / 1.6); crop = [fx, Math.min(1, fx * 1.6 / a)]; shift = 0; } /* au repos : fenêtre centrée sur le titre du site (Miria, dont le titre est calé à gauche, part du bord gauche) */
  kick();
}

function tween(to, dur, opts = {}) {
  anim = { t0: performance.now(), dur: reduce ? 1 : dur, from: { bright: E.bright, spill: E.spill }, to, boot: !!opts.boot, then: opts.then, lag: opts.lag || 0 };
  kick();
}
function canRun() { return glReady && visible && !document.hidden; }
function kick() { if (!raf && canRun()) { api.running = true; raf = requestAnimationFrame(tick); } }
function tick(now) {
  raf = 0;
  if (!canRun()) { api.running = false; return; }
  let busy = false;
  if (anim) {
    const t = clamp((now - anim.t0) / anim.dur), s = t * anim.dur / 1000;
    if (anim.boot) {
      E.bright = anim.from.bright + (anim.to.bright - anim.from.bright) * easeOut(clamp(s / .55));
      E.flash = reduce ? 0 : Math.exp(-Math.pow((s - .1) / .07, 2)) * .32;
      E.spill = anim.from.spill + (anim.to.spill - anim.from.spill) * smooth(.15, 1, t);
    } else {
      const e = easeOut(t);
      E.bright = anim.from.bright + (anim.to.bright - anim.from.bright) * e;
      E.spill = anim.from.spill + (anim.to.spill - anim.from.spill) * e;
      E.flash = 0;
    }
    if (t >= 1) { E.bright = anim.to.bright; E.spill = anim.to.spill; E.flash = 0; const f = anim.then; anim = null; if (f) f(); }
    else busy = true;
    if (anim && anim.boot && !reduce) busy = true;
  }
  if (fade) {
    const t = clamp((now - fade.t0) / fade.dur);
    E.mix = smooth(0, 1, t);
    if (t >= 1) { E.mix = 1; E.prev = E.cur; fade = null; scheduleIdle(); } else busy = true;
  }
  draw();
  if (busy || anim || fade) raf = requestAnimationFrame(tick); else api.running = false;
}
function draw() {
  const a = tex[E.cur] || dummy, b = tex[E.prev] || a;
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b);
  gl.uniform2f(U.uRes, W, H); gl.uniform2f(U.uCrop, crop[0], crop[1]); gl.uniform4f(U.uRect, rect[0], rect[1], rect[2], rect[3]);
  if (mqPhone.matches) gl.uniform4f(U.uW, 1.6, 1.6, 5, 1.3); else gl.uniform4f(U.uW, 3.4, 1, 3.2, 1);
  gl.uniform1f(U.uMix, E.mix); gl.uniform1f(U.uBright, E.bright); gl.uniform1f(U.uSpill, E.spill); gl.uniform1f(U.uFlash, E.flash); gl.uniform1f(U.uDpr, dpr); gl.uniform2f(U.uShift, shiftFor(E.cur), shiftFor(E.prev)); gl.uniform1f(U.uCard, E.cur === 'card' ? 1 : 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  api.frames++; api.lit = E.spill;
}

/* ---------- repos : les quatre sites passent lentement, sans boucle entre deux passages ---------- */
function setChipSite(k) { chipDom.textContent = DOMAINS[k]; }
function scheduleIdle() {
  clearTimeout(idleTimer); idleTimer = 0;
  if (api.need || reduce || document.hidden || !visible) return;
  idleTimer = setTimeout(nextIdle, HOLD);
}
function nextIdle() {
  idleTimer = 0;
  if (api.need || reduce || document.hidden || !visible) return;
  idleIdx = (idleIdx + 1) % IDLE.length;
  const k = IDLE[idleIdx]; setChipSite(k);
  if (gl) { E.prev = E.cur; E.cur = k; E.mix = 0; fade = { t0: performance.now(), dur: FADE }; kick(); }
  else { fbImg.src = PHOTOS[k]; scheduleIdle(); }
}

/* ---------- repli sans WebGL2 : la capture reste affichée ---------- */
function toFallback() { root.classList.add('nogl'); fbImg.alt = ''; scheduleIdle(); }

/* ---------- allumer / éteindre ---------- */
function screenTo(key) {
  const n = key && NEEDS[key], k = texOf(n);
  clearTimeout(idleTimer); idleTimer = 0; fade = null;
  if (!gl) {
    root.classList.toggle('nogl-lit', !!n && !!n.tex); root.classList.toggle('nogl-dark', !!n && !n.tex);
    root.classList.toggle('nogl-card', !!n && !n.tex);
    if (n && n.tex) fbImg.src = PHOTOS[n.tex]; else if (!key) { idleIdx = 0; fbImg.src = PHOTOS[IDLE[0]]; setChipSite(IDLE[0]); scheduleIdle(); }
    return;
  }
  if (!key) { // retour au repos
    E.cur = E.prev = IDLE[idleIdx]; E.mix = 1; setChipSite(IDLE[idleIdx]);
    tween(REST, 520, { then: scheduleIdle });
    return;
  }
  const swap = () => { E.cur = E.prev = k; E.mix = 1; tween(n.tex ? LIT : LIT_CARD, 900, { boot: true }); };
  if (E.bright > .02 || E.spill > .02) tween({ bright: 0, spill: 0 }, reduce ? 1 : 150, { then: swap }); else swap();
}

/* ======================================================================
   Bascules : seul un geste change le besoin
   ====================================================================== */
const needs = $$('.need');
const live = $('#live');
const realsNeed = $('#reals-need'), cNeed = $('#c-need');
const cShot = $('#c-shot'), cImg = $('#c-img');
const titleOf = k => $('.tt', $('#need-' + k)).textContent;

function choose(key) {
  const next = key === api.need ? null : key;
  api.need = next;
  needs.forEach(b => b.setAttribute('aria-checked', String(b.dataset.need === next)));
  stage.dataset.need = next || '';
  const n = next && NEEDS[next];
  stage.classList.toggle('has-need', !!n);
  root.classList.toggle('need-on', !!n);
  stage.classList.toggle('is-card', !!n && !!n.card);
  setAccent(next);
  /* fiche */
  $$('.f').forEach(f => { f.hidden = f.dataset.for !== next; });
  $$('.card', screenEl).forEach(c => { c.hidden = !n || c.id !== n.card; });
  fHead.hidden = !!n && !n.tex; fCount.hidden = !!next; fName.hidden = !n || !n.tex;
  if (n) fName.textContent = n.name;
  chip.hidden = !!n && !n.dom;
  if (n && n.dom) chipDom.textContent = n.dom;
  const lbl = !n ? 'Quatre sites en production défilent à l’écran.' : n.tex ? `Capture du site ${n.name}.` : 'Écran allumé sur la fiche de l’outil interne.';
  screenView.setAttribute('aria-label', lbl);
  live.textContent = n ? `Besoin choisi${NB}: ${titleOf(next)}. Réalisation${NB}: ${n.name}.` : 'Aucun besoin choisi.';
  screenTo(next);
  layoutScreen();
  sizeGL();
  reals(n);
  contact(n);
  keepVisible(next);
}

/* hauteur de l’écran : toute la colonne au repos, la première ligne après un choix */
function layoutScreen() {
  const tr = $('.top-r', stage), rule = $('.rule', stage), last = needs[needs.length - 1];
  if (!tr || mqPhone.matches || !root.classList.contains('js')) return;
  const t = tr.getBoundingClientRect().top;
  stage.style.setProperty('--sh-on', Math.round(rule.getBoundingClientRect().top - t) + 'px');
  stage.style.setProperty('--sh-card', Math.round(needs[2].getBoundingClientRect().top - t) + 'px');
  stage.style.setProperty('--sh-rest', Math.round(last.getBoundingClientRect().top - t) + 'px');
}
/* téléphone : les bascules ne bougent pas ; la bascule touchée reste dans la fenêtre par sécurité */
function keepVisible(key) {
  if (!mqPhone.matches || !key) return;
  setTimeout(() => {
    const b = $('#need-' + key), rb = b.getBoundingClientRect();
    if (rb.top < 0 || rb.bottom > innerHeight) b.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  }, 300);
}

/* ---------- réalisations ---------- */
const recList = $('#recs'), more = $('#voir-autres');
const recs = $$('.rec', recList), defaultOrder = recs.slice();
let expanded = false;
function reals(n) {
  expanded = false;
  const linked = n ? recs.find(r => r.dataset.id === n.rec) : null;
  const list = linked ? [linked, ...defaultOrder.filter(r => r !== linked)] : defaultOrder;
  const shown = linked ? [linked] : defaultOrder.filter(r => r.dataset.live);
  list.forEach(r => { recList.appendChild(r); r.hidden = !shown.includes(r); r.classList.toggle('linked', r === linked); $('details', r).open = r === linked; });
  const rest = list.length - shown.length;
  more.textContent = `Voir les ${rest} autres réalisations`;
  more.hidden = false;
  realsNeed.hidden = !n;
  if (n) realsNeed.textContent = `Votre besoin${NB}: ${titleOf(api.need)}`;
}
more.addEventListener('click', () => {
  expanded = true; more.hidden = true;
  let first = null;
  recs.forEach(r => { if (r.hidden) { r.hidden = false; first = first || r; } });
  if (first) $('summary', first).focus({ preventScroll: true });
});

/* ---------- contact ---------- */
const contactEl = $('#contact'), lamp = $('#lamp'), coords = $('.coords'), cL = $('.c-l'), cR = $('.c-r');
function contact(n) {
  cNeed.hidden = !n;
  if (n) cNeed.textContent = `Votre besoin${NB}: ${titleOf(api.need)}. Réalisation la plus proche${NB}: ${n.name}.`;
  cShot.hidden = !(n && n.tex);
  (n && n.tex ? cL : cR).appendChild(coords);
  if (n && n.tex) { cImg.src = PHOTOS[n.tex]; cImg.alt = `Capture du site ${n.name}`; }
}
function setLamp(on) {
  lamp.setAttribute('aria-checked', String(on));
  contactEl.classList.toggle('lit', on);
}
lamp.addEventListener('click', () => { autoDone = true; setLamp(lamp.getAttribute('aria-checked') !== 'true'); });
let autoDone = false;
new IntersectionObserver((es, ob) => {
  if (es[0].isIntersecting && !autoDone) { autoDone = true; ob.disconnect(); setLamp(true); }
}, { threshold: 0.35 }).observe($('.c-grid'));

needs.forEach(b => b.addEventListener('click', () => choose(b.dataset.need)));
// aucun écouteur de défilement ne change le besoin : seule une bascule appelle choose().

/* ---------- démarrage ---------- */
if (initGL()) {
  glReady = true; api.gl = true;
  loadPhotos(); sizeGL();
  tween(REST, 1);
  scheduleIdle();
} else {
  root.classList.add('nogl');
  loadPhotos(); sizeGL(); scheduleIdle();
}
const roAll = new ResizeObserver(() => { layoutScreen(); sizeGL(); });
[stage, $('.top-l'), $('.top-r'), needs[0].parentElement, fHead].forEach(e => roAll.observe(e));
new ResizeObserver(sizeGL).observe(screenEl);
addEventListener('resize', () => { layoutScreen(); sizeGL(); });
new IntersectionObserver(es => {
  visible = es[0].isIntersecting;
  if (visible) { sizeGL(); kick(); scheduleIdle(); } else { clearTimeout(idleTimer); idleTimer = 0; }
}, { threshold: 0 }).observe(stage);
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(idleTimer); idleTimer = 0; } else { kick(); scheduleIdle(); } });
if (document.fonts) document.fonts.ready.then(() => { layoutScreen(); sizeGL(); });
layoutScreen(); requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('ready')));
mqReduce.addEventListener('change', e => { reduce = e.matches; scheduleIdle(); });
reals(null); contact(null);
})();
