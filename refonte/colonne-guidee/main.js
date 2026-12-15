(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
let reduce = mqReduce.matches;
mqReduce.addEventListener('change', e => { reduce = e.matches; cycle(); });

/* ---------- données ---------- */
const SITES = {
  notifai: { dom: 'notifai.fr', rgb: '183,156,255' },
  phoenix: { dom: 'becomephoenix.com', rgb: '255,194,26' },
  miria: { dom: 'miria.ai', rgb: '224,232,242' },
  nikolife: { dom: 'nikolife-rent.com', rgb: '43,234,99' }
};
const ORDER = ['notifai', 'phoenix', 'miria', 'nikolife'];
const NEUTRAL = '243,243,240';
const NEEDS = {
  1: { proj: 'Lead Generation CRM', site: null, row: 'leads' },
  2: { proj: 'Notifai', site: 'notifai', row: 'notifai' },
  3: { proj: 'Phoenix Oasis', site: 'phoenix', row: 'phoenix' },
  4: { proj: 'Attio Bridge', site: null, row: 'attio' }
};

const root = document.documentElement;
const stage = $('#stage'), canvas = $('#gl'), screen = $('#screen'), frame = $('.frame', screen);
const imgs = $$('img', frame);
const switches = $$('.sw[data-need]');
const fiches = $$('.fiche'), sheets = $$('.sheet'), capL = $('#cap-l');
const dom = $('#dom'), count = $('#count'), live = $('#live');
const api = window.__colonne = { need: null, lit: 0, running: false, frames: 0, gl: false };

/* ======================================================================
   Lumière : le halo vient des vrais pixels de la capture.
   Aucune boucle continue : on dessine pendant l’allumage, puis on s’arrête.
   ====================================================================== */
const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D uT; uniform vec2 uRes; uniform vec4 uRect; uniform float uLit, uS, uFlat;
out vec4 o;
float lum(vec3 c){ return dot(c, vec3(.2126,.7152,.0722)); }
vec2 map(vec2 uv){ float a = uRect.z/uRect.w; return a >= 1.6 ? vec2(uv.x, uv.y*1.6/a) : vec2(.5+(uv.x-.5)*a/1.6, uv.y); }
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y);
  vec2 q = clamp(p, uRect.xy, uRect.xy+uRect.zw);
  vec2 dv = (p-q)/uS;
  /* la lumière s'étale surtout sur les côtés ; elle meurt vite au-dessus (titre) et en dessous (bascules) */
  float sy = dv.y < 0. ? 8. : 5.;
  float d = length(vec2(dv.x, dv.y*sy));
  float R = 300.;
  float fall = pow(clamp(1.-d/R, 0., 1.), 2.4);
  vec2 uq = (q-uRect.xy)/uRect.zw;
  uq = mix(uq, vec2(.5), .15);
  vec3 sp = textureLod(uT, map(uq), 6.5).rgb;
  vec3 g = vec3(lum(sp));
  sp = mix(g, sp, 1.5);
  sp = max(sp, 0.);
  sp *= clamp(.5/max(lum(sp),.04), .8, 2.2);
  sp = mix(sp, vec3(.92,.92,.9), uFlat);
  vec3 c = sp*fall*mix(.42,.34,uFlat)*uLit;
  c += (hash(gl_FragCoord.xy)-.5)/255.*step(.002,lum(c));
  o = vec4(c,1.);
}`;
let gl = null, U = {}, tex = {}, glReady = false, visible = true, lit = 0, anim = null, raf = 0, curSite = null, S = .5;
let rect = [0, 0, 1, 1], flat = false;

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
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  ['uT', 'uRes', 'uRect', 'uLit', 'uS', 'uFlat'].forEach(n => U[n] = gl.getUniformLocation(prog, n));
  gl.uniform1i(U.uT, 0);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); glReady = false; });
  return true;
}
function makeTex(img) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
function loadTextures() {
  imgs.forEach(im => {
    const go = () => { try { tex[im.dataset.site] = makeTex(im); } catch (e) {} if (curSite === im.dataset.site) kick(); };
    if (im.complete && im.naturalWidth) go(); else im.addEventListener('load', go, { once: true });
  });
}
function sizeGL() {
  if (!gl) return;
  const r = stage.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width * S)), h = Math.max(1, Math.round(r.height * S));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  gl.viewport(0, 0, w, h);
  const f = frame.getBoundingClientRect();
  rect = [(f.left - r.left) * S, (f.top - r.top) * S, f.width * S, f.height * S];
  if (lit > 0 || anim) kick();
}
function draw() {
  const t = tex[curSite || 'notifai'];
  if (!t || rect[2] < 2 || rect[3] < 2) { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return; }
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.uniform2f(U.uRes, canvas.width, canvas.height);
  gl.uniform4f(U.uRect, rect[0], rect[1], rect[2], rect[3]);
  gl.uniform1f(U.uLit, lit); gl.uniform1f(U.uS, S); gl.uniform1f(U.uFlat, flat ? 1 : 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  api.lit = lit; api.frames++;
}
const canRun = () => glReady && visible && !document.hidden;
function kick() {
  if (!glReady) return;
  if (!anim) { if (canRun()) { sizeRectOnly(); draw(); } return; }
  if (!raf && canRun()) { api.running = true; raf = requestAnimationFrame(tick); }
}
function sizeRectOnly() {
  const r = stage.getBoundingClientRect(), f = frame.getBoundingClientRect();
  rect = [(f.left - r.left) * S, (f.top - r.top) * S, f.width * S, f.height * S];
}
const easeOut = t => 1 - Math.pow(1 - t, 3);
function tick(now) {
  raf = 0;
  if (!canRun()) { api.running = false; return; }
  if (anim) {
    const t = clamp((now - anim.t0) / anim.dur);
    lit = anim.from + (anim.to - anim.from) * easeOut(t);
    draw();
    if (t >= 1) { const f = anim.then; lit = anim.to; anim = null; draw(); if (f) f(); }
  }
  if (anim) raf = requestAnimationFrame(tick); else api.running = false;
}
function setLit(to, dur, then) {
  if (!glReady) { lit = to; if (then) then(); return; }
  if (reduce || dur <= 0) { anim = null; lit = to; if (canRun()) { sizeRectOnly(); draw(); } if (then) then(); return; }
  anim = { from: lit, to, t0: performance.now(), dur, then };
  kick();
}
if (initGL()) {
  glReady = true; api.gl = true;
  sizeGL(); loadTextures();
  new ResizeObserver(sizeGL).observe(stage);
  new ResizeObserver(sizeGL).observe(frame);
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) { sizeGL(); kick(); } }, { threshold: 0 }).observe(stage);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { sizeGL(); kick(); } });
  if (document.fonts) document.fonts.ready.then(sizeGL);
} else {
  stage.classList.add('nogl');
}

/* hauteur de l’écran : l’écran entier, les bascules et la place de la fiche tiennent dans la fenêtre */
const switchesEl = $('#switches');
let lastW = 0, lastH = 0;
function fit(force) {
  if (!force && innerWidth === lastW && Math.abs(innerHeight - lastH) < 90) return;
  lastW = innerWidth; lastH = innerHeight;
  const op = $('.opening'), fr = frame.getBoundingClientRect(), sw = switchesEl.getBoundingClientRect();
  const topPage = fr.top + scrollY;
  const wide = innerWidth >= 880;
  if (wide) {
    /* l’écran garde le ratio 16:10 de la capture ; la fiche se pose à sa droite */
    const below = sw.bottom - fr.bottom;
    const avail = innerHeight - topPage - below - 16;
    const maxH = (op.getBoundingClientRect().width - 40 - 250) / 1.6;
    const h = Math.round(Math.min(maxH, Math.max(220, avail)));
    op.style.setProperty('--sw', Math.round(h * 1.6) + 'px');
    frame.style.setProperty('--h', h + 'px');
  } else {
    op.style.removeProperty('--sw');
    const w = fr.width, below = sw.bottom - fr.bottom;
    const avail = innerHeight - topPage - below - 14;
    const h = Math.round(Math.min(w / 1.6, Math.max(Math.max(120, w * .4), avail)));
    frame.style.setProperty('--h', h + 'px');
  }
}
fit(true);
addEventListener('resize', () => fit(false));
if (document.fonts) document.fonts.ready.then(() => fit(true));

/* ======================================================================
   Veille : les quatre sites passent lentement, sans bruit
   ====================================================================== */
let idleIdx = 0, idleTimer = 0, stageVisible = true;
function showImg(key) { imgs.forEach(i => { const on = i.dataset.site === key; i.classList.toggle('on', on); i.alt = on ? `Capture du site ${SITES[key].dom}` : ''; }); }
function cycle() {
  clearInterval(idleTimer); idleTimer = 0;
  if (api.need || reduce || document.hidden || !stageVisible) return;
  idleTimer = setInterval(() => {
    idleIdx = (idleIdx + 1) % ORDER.length;
    showImg(ORDER[idleIdx]);
    setTimeout(() => { if (!api.need) dom.textContent = SITES[ORDER[idleIdx]].dom; }, 450);
  }, 5600);
}
new IntersectionObserver(es => { stageVisible = es[0].isIntersecting; cycle(); }, { threshold: 0 }).observe(screen);
document.addEventListener('visibilitychange', cycle);

/* ======================================================================
   Une bascule à la fois : seul un geste change le besoin
   ====================================================================== */
const rows = $$('.row'), rowsEl = $('#rows'), more = $('#autres'), moreWrap = $('#more-wrap');
const your = $('#your'), yourNeed = $('#your-need');
let expanded = false;

function setRow(li, open) {
  const b = $('.row-btn', li);
  b.setAttribute('aria-expanded', String(open)); li.classList.toggle('open', open);
}
function layoutRows() {
  const n = api.need ? NEEDS[api.need] : null;
  rows.forEach((li, i) => {
    const linked = !!n && li.dataset.row === n.row;
    li.style.order = linked ? -1 : i;
    li.hidden = !(expanded || (n ? linked : !!li.dataset.first));
    li.classList.toggle('linked', linked);
    setRow(li, linked);
  });
  const hiddenCount = rows.filter(li => li.hidden).length;
  more.textContent = `Voir les ${hiddenCount} autres réalisations`;
  moreWrap.hidden = expanded || hiddenCount === 0;
  more.setAttribute('aria-expanded', String(expanded));
}
rows.forEach(li => $('.row-btn', li).addEventListener('click', e => setRow(li, e.currentTarget.getAttribute('aria-expanded') !== 'true')));
more.addEventListener('click', () => { expanded = true; layoutRows(); });

/* contact */
const contact = $('#contact'), lumiere = $('#lumiere');
const recall = $('#recall'), recallNeed = $('#recall-need'), recallProj = $('#recall-proj'), recallImg = $('#recall-img');
function setLumiere(on) { lumiere.setAttribute('aria-checked', String(on)); contact.dataset.lit = String(on); }
let autoDone = false;
lumiere.addEventListener('click', () => { autoDone = true; setLumiere(lumiere.getAttribute('aria-checked') !== 'true'); });
new IntersectionObserver((es, ob) => {
  if (es[0].isIntersecting && !autoDone) { autoDone = true; ob.disconnect(); setLumiere(true); }
}, { threshold: 0.35 }).observe($('.cta', contact));

function setAccent(rgb) { root.style.setProperty('--acc', `rgb(${rgb})`); }

let scrollTimer = 0;
/* défilement doux seulement si la fiche est hors fenêtre ; la bascule touchée ne sort jamais de la fenêtre */
function reveal() {
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => {
    const f = $('.fiche.on'), sw = $('.sw[aria-checked=true]');
    if (!f || !sw) return;
    const need = f.getBoundingClientRect().bottom - (innerHeight - 16);
    if (need <= 2) return;
    const room = sw.getBoundingClientRect().top - 10;
    const by = Math.min(need, room);
    if (by > 2) scrollBy({ top: by, behavior: reduce ? 'auto' : 'smooth' });
  }, 60);
}

function choose(key) {
  const prev = api.need;
  const next = key === prev ? null : key;
  api.need = next;
  const n = next && NEEDS[next];
  switches.forEach(b => b.setAttribute('aria-checked', String(b.dataset.need === next)));
  stage.dataset.need = next || '';
  fiches.forEach(f => f.classList.toggle('on', !!next && f.dataset.need === next));
  sheets.forEach(f => f.classList.toggle('on', !!next && f.dataset.need === next));
  const name = next ? $('.sw-name', $(`#besoin-${next}`)).textContent : '';
  const siteKey = n && n.site;
  const isTool = !!next && !siteKey;
  count.hidden = !!next;
  capL.classList.toggle('off', isTool);

  /* écran et lumière */
  const wasLit = lit > 0.01 || (anim && anim.to === 1);
  if (siteKey) {
    setAccent(SITES[siteKey].rgb);
    dom.textContent = SITES[siteKey].dom;
    screen.classList.remove('flat'); screen.classList.add('lit');
    const light = () => {
      flat = false; curSite = siteKey; showImg(siteKey);
      screen.classList.remove('boot'); void screen.offsetWidth; screen.classList.add('boot');
      sizeRectOnly(); setLit(1, 900);
    };
    if (wasLit && curSite !== siteKey && !reduce) setLit(0, 140, light); else light();
  } else if (isTool) {
    setAccent(NEUTRAL);
    imgs.forEach(i => { i.classList.remove('on'); i.alt = ''; });
    screen.classList.remove('boot'); screen.classList.add('lit', 'flat');
    flat = true; sizeRectOnly();
    setLit(1, 900);
  } else {
    setAccent(NEUTRAL);
    screen.classList.remove('lit', 'boot', 'flat');
    setLit(0, 260, () => { flat = false; });
    showImg(ORDER[idleIdx]); dom.textContent = SITES[ORDER[idleIdx]].dom;
  }
  cycle();

  /* réalisations, contact */
  expanded = false;
  layoutRows();
  /* besoin sans site : la ligne « Votre besoin » est déjà dans la bascule allumée et dans le rappel du contact ; on la retire ici pour ne pas surcharger la fenêtre */
  your.hidden = !next || isTool; yourNeed.textContent = name;
  recall.hidden = !next;
  if (next) {
    recallNeed.textContent = name; recallProj.textContent = n.proj;
    if (siteKey) { recallImg.src = $(`img[data-site="${siteKey}"]`, frame).getAttribute('src'); recallImg.hidden = false; } else recallImg.hidden = true;
  }
  live.textContent = next ? `${name} : ${n.proj}.` : 'Aucun besoin choisi.';
  if (next) reveal();
}
switches.forEach(b => b.addEventListener('click', () => choose(b.dataset.need)));
// aucun écouteur de défilement n’appelle choose() : le besoin ne change que par une bascule.

layoutRows();
curSite = 'notifai';
})();
