(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const outExpo = t => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(t)));
const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
let reduce = mqReduce.matches;
const root = document.documentElement;
const NB = ' ';

/* ---------- données ---------- */
const PHOTOS = { notifai: '../assets/projects/notifai.jpg', phoenix: '../assets/projects/phoenix.jpg', miria: '../assets/projects/miria.jpg', nikolife: '../assets/projects/nikolife.jpg' };
const SITES = { notifai: 'notifai.fr', phoenix: 'becomephoenix.com', miria: 'miria.ai', nikolife: 'nikolife-rent.com' };
const IDLE = ['notifai', 'phoenix', 'miria', 'nikolife'];
const NEEDS = {
  crm: { name: 'Outils métier et CRM', tool: 'Lead Generation CRM', project: 'leads', tex: 'panel' },
  saas: { name: 'SaaS et applications IA', tool: 'Notifai', project: 'notifai', tex: 'notifai', site: 'notifai' },
  multilingue: { name: 'Sites et plateformes multilingues', tool: 'Phoenix Oasis', project: 'phoenix', tex: 'phoenix', site: 'phoenix' },
  automatisation: { name: 'Automatisation et workflows IA', tool: 'Attio Bridge', project: 'attio', tex: 'panel' }
};
const NEUTRAL = { accent: '#f4f4f0', ink: '#070709', bg: '#efeeea' };
const COLORS = { notifai: { h: 255, s: .9 }, phoenix: { h: 42, s: .9 } };
const palette = {};
function hsl2rgb(h, s, l) {
  const f = n => { const k = (n + h / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [f(0), f(8), f(4)];
}
function toPalette(h, s) {
  s = clamp(s, .4, .85);
  return { h, s, accent: `hsl(${h.toFixed(0)} ${(s * 100).toFixed(0)}% 68%)`, ink: '#070709', bg: `hsl(${h.toFixed(0)} ${(clamp(s * .4, .2, .32) * 100).toFixed(0)}% 91%)` };
}
Object.keys(COLORS).forEach(k => palette[k] = toPalette(COLORS[k].h, COLORS[k].s));
// la couleur de chaque site est lue dans les pixels de sa capture
function sampleColor(key, img) {
  try {
    const c = document.createElement('canvas'); c.width = 32; c.height = 20;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 32, 20);
    const d = g.getImageData(0, 0, 32, 20).data;
    let x = 0, y = 0, w = 0, sa = 0;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255;
      const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), v = mx, sat = mx ? (mx - mn) / mx : 0;
      if (sat < .12 || v < .2) continue;
      let h; const dd = mx - mn;
      if (mx === r) h = ((gg - b) / dd) % 6; else if (mx === gg) h = (b - r) / dd + 2; else h = (r - gg) / dd + 4;
      h *= Math.PI / 3; const wt = sat * sat * v;
      x += Math.cos(h) * wt; y += Math.sin(h) * wt; w += wt; sa += sat * wt;
    }
    if (w < 1) return;
    const h = ((Math.atan2(y, x) * 180 / Math.PI) + 360) % 360;
    palette[key] = toPalette(h, sa / w);
    if (api.need && NEEDS[api.need].site === key) applyColors(api.need);
  } catch (e) { /* on garde la valeur par défaut */ }
}

const hero = $('#top'), canvas = $('#gl'), screenEl = $('#screen');
const shotA = $('#shot-a'), shotB = $('#shot-b'), chipD = $('#chip-d'), chipS = $('#chip-s');
const api = window.__ecran = { need: null, lit: 0, running: false, frames: 0, gl: false };
let heroVisible = true;

/* ======================================================================
   WebGL : l’écran, et la lumière qui en déborde (échantillonnée sur les pixels)
   ====================================================================== */
const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D uA; uniform sampler2D uB;
uniform vec2 uRes; uniform vec2 uCrop; uniform vec4 uRect; uniform vec3 uBg;
uniform float uMix, uLit, uOn, uDpr, uHalo; uniform vec3 uTint; uniform float uR;
out vec4 o;
vec3 samp(vec2 uv, float lod){ uv = uv*uCrop+(1.-uCrop)*vec2(.5,0.); return mix(textureLod(uB,uv,lod).rgb, textureLod(uA,uv,lod).rgb, uMix); }
float lum(vec3 c){ return dot(c, vec3(.2126,.7152,.0722)); }
float hash(vec2 v){ return fract(sin(dot(v, vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y);
  vec2 q = clamp(p, uRect.xy, uRect.xy+uRect.zw);
  float d = length(p-q);
  float lodBase = max(0., log2(1440./uRect.z));
  float R = uR;
  vec3 col = uBg;
  if(d > 0.){
    if(d < R){
      float lod = clamp(lodBase+4.5+log2(1.+d/(40.*uDpr)), 5., 9.);
      vec3 sp = samp((q-uRect.xy)/uRect.zw, lod);
      float l = lum(sp);
      vec3 tint = mix(vec3(l), sp, 2.6);
      tint /= max(max(tint.r, max(tint.g, tint.b)), .02);
      float level = clamp(l*1.1, .03, .17);
      float f = pow(1.-smoothstep(0., R, d), 2.2);
      float up = max(-(p.y-q.y)/d, 0.);
      float side = 1. - .75*up;
      col += mix(tint, uTint, .65)*level*f*side*uLit*uHalo;
    }
  } else {
    vec2 uv = (p-uRect.xy)/uRect.zw;
    vec3 img = samp(uv, lodBase);
    img = pow(img, vec3(mix(2., 1., smoothstep(.8, 1., uOn))));
    col = img*uOn;
  }
  col += (hash(gl_FragCoord.xy)-.5)/255.;
  o = vec4(col,1.);
}`;
let gl = null, U = {}, tex = {}, dummy = null, glReady = false;
let raf = 0, timer = 0, anim = null, idleTimer = 0;
const REST_ON = .42;
const st = { tint: [1, 1, 1], cur: 'notifai', prev: 'notifai', mix: 1, on: REST_ON, lit: 0, shown: null };
let W = 1, H = 1, dpr = 1, rect = [0, 0, 1, 1], crop = [1, 1];

function initGL() {
  if (/[?&]nogl/.test(location.search)) return false;
  gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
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
  ['uR', 'uTint', 'uA', 'uB', 'uRes', 'uCrop', 'uRect', 'uBg', 'uMix', 'uLit', 'uOn', 'uDpr', 'uHalo'].forEach(n => U[n] = gl.getUniformLocation(prog, n));
  gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1);
  gl.uniform3f(U.uBg, 7 / 255, 7 / 255, 9 / 255);
  dummy = makeTex(null);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); glReady = false; hero.classList.remove('gl'); });
  return true;
}
function makeTex(src) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([11, 11, 13, 255]));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}

/* fiche sans site : un écran qui s’allume d’une lumière blanche neutre et faible ; le texte est du HTML posé dessus */
function buildCards() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 36;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 36);
  gr.addColorStop(0, '#232328'); gr.addColorStop(1, '#17171a');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 36);
  if (gl) { tex.panel = makeTex(c); kick(); }
}

function loadPhotos() {
  const next = i => {
    if (i >= IDLE.length) return;
    const k = IDLE[i], im = new Image(); im.decoding = 'async';
    if (i === 0) im.fetchPriority = 'high';
    im.onload = () => { sampleColor(k, im); if (gl) { tex[k] = makeTex(im); kick(); } next(i + 1); };
    im.onerror = () => next(i + 1);
    im.src = PHOTOS[k];
  };
  next(0);
}

function sizeGL() {
  if (!gl || !glReady) return;
  const r = canvas.getBoundingClientRect();
  if (!r.width) return;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  let w = r.width * dpr, h = r.height * dpr;
  const k = Math.min(1, Math.sqrt(4.2e6 / (w * h))); dpr *= k; w = Math.round(r.width * dpr); h = Math.round(r.height * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  gl.viewport(0, 0, w, h); W = w; H = h;
  const s = screenEl.getBoundingClientRect();
  rect = [(s.left - r.left) * dpr, (s.top - r.top) * dpr, s.width * dpr, s.height * dpr];
  const ra = s.width / s.height, ta = 1.6;
  crop = ra > ta ? [1, ta / ra] : [ra / ta, 1];
  kick();
}

function canRun() { return glReady && heroVisible && !document.hidden; }
function kick() { if (!raf && canRun()) { api.running = true; raf = requestAnimationFrame(tick); } }
function tick(now) {
  raf = 0;
  if (!canRun()) { api.running = false; return; }
  let moving = false;
  if (anim) {
    const t = clamp((now - anim.t0) / anim.dur);
    anim.step(t, now);
    if (t >= 1) { const f = anim.done; anim = null; if (f) f(); } else moving = true;
  }
  draw();
  if (moving || anim) raf = requestAnimationFrame(tick); else api.running = false;
}
function draw() {
  const a = tex[st.cur] || tex.notifai || dummy, b = tex[st.prev] || a;
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b);
  gl.uniform2f(U.uRes, W, H); gl.uniform2f(U.uCrop, crop[0], crop[1]); gl.uniform4f(U.uRect, rect[0], rect[1], rect[2], rect[3]);
  gl.uniform1f(U.uMix, st.mix); gl.uniform1f(U.uLit, st.lit); gl.uniform1f(U.uOn, st.on); gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uHalo, st.cur === 'panel' ? .3 : 1); gl.uniform1f(U.uR, (matchMedia('(max-width:1000px)').matches ? 48 : 96) * dpr); gl.uniform3f(U.uTint, st.tint[0], st.tint[1], st.tint[2]);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  api.lit = st.lit; api.frames++;
}
function run(dur, step, done) { anim = { t0: performance.now(), dur, step, done }; kick(); }

/* veille : les quatre sites passent lentement, atténués */
function setChip(key) { if (chipD && SITES[key]) { chipD.textContent = SITES[key]; chipS.textContent = 'en ligne'; } }
let idleIdx = 0;
function scheduleIdle() {
  clearTimeout(idleTimer); idleTimer = 0;
  if (api.need || reduce || document.hidden || !heroVisible) return;
  idleTimer = setTimeout(() => {
    idleTimer = 0;
    if (api.need || document.hidden || !heroVisible) { scheduleIdle(); return; }
    idleIdx = (idleIdx + 1) % IDLE.length;
    const nk = IDLE[idleIdx];
    if (gl) {
      if (!tex[nk]) { scheduleIdle(); return; }
      st.prev = st.cur; st.cur = nk; st.mix = 0;
      let chipDone = false;
      run(1800, t => { st.mix = smooth(t); if (!chipDone && t > .5) { chipDone = true; setChip(nk); } }, () => { st.prev = st.cur; st.mix = 1; scheduleIdle(); });
    } else { fbShow(PHOTOS[nk]); setChip(nk); scheduleIdle(); }
  }, 6000);
}

/* repli sans WebGL2 : la capture elle-même, en fondu */
let fbOn = shotA;
function fbShow(src) {
  const nxt = fbOn === shotA ? shotB : shotA;
  nxt.removeAttribute('loading');
  nxt.src = src; nxt.classList.add('on'); fbOn.classList.remove('on'); fbOn = nxt;
}

/* ======================================================================
   Bascules : seul un geste change le besoin
   ====================================================================== */
const switches = $$('.sw'), live = $('#live');
function applyColors(id) {
  const n = id && NEEDS[id], p = (n && n.site && palette[n.site]) || NEUTRAL;
  root.style.setProperty('--accent', p.accent); root.style.setProperty('--accent-ink', p.ink);
  const c = $('#contact'); c.style.setProperty('--lit-bg', p.bg); c.style.setProperty('--lit-ink', '#0a0a0b');
}
function choose(id) {
  const next = id === api.need ? null : id;
  api.need = next;
  const n = next && NEEDS[next];
  switches.forEach(b => b.setAttribute('aria-checked', String(b.dataset.need === next)));
  hero.classList.toggle('lit', !!n);
  hero.dataset.site = n ? (n.site || '') : '';
  applyColors(next);
  { const p = n && n.site && palette[n.site]; st.tint = p ? hsl2rgb(p.h, .85, .62) : [1, 1, 1]; }
  // fiche et actions : une seule à la fois
  $$('.pane', hero).forEach(el => { el.hidden = !(n && el.dataset.for === next); });
  $('#rest').hidden = !!n;
  if (n && n.site) setChip(n.site);
  $$('.card', screenEl).forEach(el => { el.hidden = !(n && el.dataset.for === next); });
  screenEl.classList.toggle('is-card', !!n && !n.site);
  live.textContent = n ? `Besoin choisi : ${n.name}. Réalisation : ${n.tool}.` : 'Aucun besoin choisi. Les sites en production défilent à l’écran.';
  sizeGL();
  showScreen(n);
  renderReals(next);
  renderContact(next);
  if (next) keepInView(switches.find(b => b.dataset.need === next));
}
function showScreen(n) {
  clearTimeout(idleTimer); idleTimer = 0;
  if (!gl) {
    if (n) { if (n.site) fbShow(PHOTOS[n.tex]); }
    else { fbShow(PHOTOS[IDLE[idleIdx]]); setChip(IDLE[idleIdx]); scheduleIdle(); }
    return;
  }
  if (n) {
    if (!tex[n.tex]) { return; }
    const lit0 = st.lit, on0 = st.on;
    if (reduce) { st.cur = st.prev = n.tex; st.mix = 1; st.on = 1; st.lit = 1; kick(); return; }
    let swapped = false;
    run(900, (t, now) => {
      const el = t * 900;
      if (el < 120) { const k = el / 120; st.on = on0 + (.06 - on0) * k; st.lit = lit0 * (1 - .6 * k); }
      else {
        if (!swapped) { swapped = true; st.cur = st.prev = n.tex; st.mix = 1; }
        const k = (el - 120) / 780; st.on = .06 + .94 * outExpo(k * 1.15); st.lit = lit0 * .4 + (1 - lit0 * .4) * smooth(k);
      }
    }, () => { st.on = 1; st.lit = 1; });
  } else {
    const key = IDLE[idleIdx], lit0 = st.lit, on0 = st.on;
    st.cur = st.prev = tex[key] ? key : 'notifai'; st.mix = 1; setChip(key);
    if (reduce) { st.on = REST_ON; st.lit = 0; kick(); return; }
    // retour à la veille : on conserve l’image affichée un instant puis on revient au site courant
    run(500, t => { st.on = on0 + (REST_ON - on0) * smooth(t); st.lit = lit0 * (1 - smooth(t)); }, () => { st.on = REST_ON; st.lit = 0; scheduleIdle(); });
  }
}
switches.forEach(b => b.addEventListener('click', () => choose(b.dataset.need)));
// aucun écouteur de défilement n’appelle choose().

/* téléphone : la fiche est sous les bascules ; on la rend visible sans jamais sortir l’écran du champ */
function keepInView(btn) {
  if (!btn || !matchMedia('(max-width:1000px)').matches) return;
  requestAnimationFrame(() => {
    const vh = innerHeight, act = $('.pane:not([hidden]) .f-act', hero);
    const bottom = Math.max(btn.getBoundingClientRect().bottom, act ? act.getBoundingClientRect().bottom : 0);
    const room = Math.max(0, screenEl.getBoundingClientRect().top - 6);
    const dy = Math.min(bottom + 12 - vh, room);
    if (dy > 0) scrollBy({ top: dy, behavior: reduce ? 'auto' : 'smooth' });
  });
}

/* clavier : après un choix, Tab va à la fiche (qui précède les bascules dans le DOM), puis à la bascule suivante */
const FOCUSABLE = 'a[href],button';
function paneLinks() { const p = $('.pane:not([hidden])', hero); return p ? $$(FOCUSABLE, p) : []; }
switches.forEach(b => b.addEventListener('keydown', e => {
  if (e.key !== 'Tab' || e.shiftKey || b.getAttribute('aria-checked') !== 'true') return;
  const l = paneLinks(); if (!l.length) return;
  e.preventDefault(); l[0].focus();
}));
hero.addEventListener('keydown', e => {
  if (e.key !== 'Tab' || !api.need) return;
  const l = paneLinks(), i = l.indexOf(document.activeElement); if (i < 0) return;
  const cur = switches.find(b => b.dataset.need === api.need);
  if (e.shiftKey && i === 0) { e.preventDefault(); cur.focus(); }
  else if (!e.shiftKey && i === l.length - 1) { const nx = switches[switches.indexOf(cur) + 1]; e.preventDefault(); (nx || $('.row:not(.is-folded) .row-b')).focus(); }
});

/* ---------- réalisations ---------- */
const rowsEl = $('#rows'), moreBtn = $('#voir-autres'), moreP = moreBtn.parentElement;
const ALL = $$('.row');
function setOpen(li, open) { li.classList.toggle('open', open); $('.row-b', li).setAttribute('aria-expanded', String(open)); }
ALL.forEach(li => $('.row-b', li).addEventListener('click', () => setOpen(li, !li.classList.contains('open'))));
function renderReals(need) {
  const head = $('#reals-need');
  ALL.forEach(li => { setOpen(li, false); li.classList.remove('is-linked'); rowsEl.appendChild(li); });
  let shown, hiddenCount;
  if (need) {
    const first = $('#p-' + NEEDS[need].project);
    rowsEl.prepend(first); setOpen(first, true); first.classList.add('is-linked');
    shown = [first]; hiddenCount = ALL.length - 1;
    head.hidden = false; head.innerHTML = 'Votre besoin\u00a0: <b></b>'; $('b', head).textContent = NEEDS[need].name;
  } else {
    shown = ALL.filter(li => li.dataset.live); hiddenCount = ALL.length - shown.length;
    head.hidden = true; head.textContent = '';
  }
  ALL.forEach(li => li.classList.toggle('is-folded', !shown.includes(li)));
  moreBtn.textContent = `Voir les ${hiddenCount}${NB}autres réalisations`;
  moreBtn.setAttribute('aria-expanded', 'false'); moreP.hidden = false;
}
moreBtn.addEventListener('click', () => {
  const folded = $$('.row.is-folded', rowsEl);
  folded.forEach(li => li.classList.remove('is-folded'));
  moreBtn.setAttribute('aria-expanded', 'true'); moreP.hidden = true;
  if (folded[0]) $('.row-b', folded[0]).focus();
});

/* ---------- contact : la section s’allume d’elle-même, une bascule l’éteint ---------- */
const contact = $('#contact'), swL = $('#sw-lumiere'), recall = $('#c-recall'), fig = $('#c-fig'), cshot = $('#c-shot');
function setLight(on) { swL.setAttribute('aria-checked', String(on)); contact.classList.toggle('is-lit', on); }
function renderContact(id) {
  const n = id && NEEDS[id];
  recall.hidden = !n;
  recall.innerHTML = n ? 'Votre besoin\u00a0: <b></b>. Réalisation la plus proche\u00a0: <b></b>.' : '';
  if (n) { const bs = $$('b', recall); bs[0].textContent = n.name; bs[1].textContent = n.tool.replace(/ /g, '\u00a0'); }
  if (n && n.site) { cshot.src = PHOTOS[n.site]; cshot.alt = `Capture d’écran du site ${n.tool}`; fig.hidden = false; } else { fig.hidden = true; cshot.alt = ''; }
}
let auto = false;
swL.addEventListener('click', () => { auto = true; setLight(swL.getAttribute('aria-checked') !== 'true'); });
new IntersectionObserver((es, ob) => { if (es[0].isIntersecting && !auto) { auto = true; ob.disconnect(); setLight(true); } }, { threshold: .4 }).observe($('.contact-grid'));

/* ---------- démarrage ---------- */
renderReals(null); renderContact(null); applyColors(null);
if (initGL()) {
  glReady = true; api.gl = true; hero.classList.add('gl');
  sizeGL(); loadPhotos(); buildCards();
  const ro = new ResizeObserver(sizeGL); ro.observe(hero); ro.observe(screenEl);
  addEventListener('resize', sizeGL);
  new IntersectionObserver(es => { heroVisible = es[0].isIntersecting; if (heroVisible) { sizeGL(); kick(); scheduleIdle(); } }, { threshold: 0 }).observe(hero);
  if (document.fonts) document.fonts.ready.then(sizeGL);
} else {
  buildCards();
  IDLE.forEach(k => { const im = new Image(); im.onload = () => sampleColor(k, im); im.src = PHOTOS[k]; });
  new IntersectionObserver(es => { heroVisible = es[0].isIntersecting; scheduleIdle(); }, { threshold: 0 }).observe(hero);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { kick(); scheduleIdle(); } else { clearTimeout(idleTimer); idleTimer = 0; } });
mqReduce.addEventListener('change', e => { reduce = e.matches; scheduleIdle(); kick(); });
setChip('notifai');
scheduleIdle();
})();
