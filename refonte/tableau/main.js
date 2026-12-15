(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
let reduce = mqReduce.matches;
const root = document.documentElement;

/* ---------- données ---------- */
const NEEDS = {
  crm: { n: '01', sw: 'sw-1', rgb: '255,138,61', name: 'Lead Generation CRM', kind: 'OUTIL INTERNE', tex: 'schemaCrm', project: 'leads',
    steps: [['Ce qui arrive', 'Une nouvelle demande'], ['Ce que fait l’outil', 'Un dossier partagé'], ['Ce que vous obtenez', 'Une prochaine action claire']] },
  saas: { n: '02', sw: 'sw-2', rgb: '183,156,255', name: 'Notifai', tex: 'notifai', project: 'notifai' },
  multilingue: { n: '03', sw: 'sw-3', rgb: '255,194,26', name: 'Phoenix Oasis', tex: 'phoenix', project: 'phoenix' },
  automatisation: { n: '04', sw: 'sw-4', rgb: '62,224,198', name: 'Attio Bridge', kind: 'OUTIL INTERNE', tex: 'schemaAttio', project: 'attio',
    steps: [['Ce qui arrive', 'Une source identifiée'], ['Ce que fait l’outil', 'Une transformation contrôlée'], ['Ce que vous obtenez', 'Une mise à jour dans votre outil']] }
};
const PHOTOS = { notifai: '../assets/projects/notifai.jpg', phoenix: '../assets/projects/phoenix.jpg', miria: '../assets/projects/miria.jpg', nikolife: '../assets/projects/nikolife.jpg' };
const IDLE_CYCLE = ['notifai', 'phoenix', 'miria', 'nikolife'];

const SITES = { notifai: 'notifai.fr', phoenix: 'becomephoenix.com', miria: 'miria.ai', nikolife: 'nikolife-rent.com' };
const hero = $('#top'), canvas = $('#gl'), screenEl = $('#screen');
const chip = $('#chip'), chipT = $('#chip-t'), fbImg = $('#screen-img');
function setChip(key) { if (chipT && SITES[key]) chipT.textContent = SITES[key]; }
let heroVisible = true;
const api = window.__tableau = { need: null, lit: 0, running: false, frames: 0, gl: false };

/* ======================================================================
   WebGL : la pièce, le filament, la poussière, l’écran et sa lumière
   ====================================================================== */
const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D uA; uniform sampler2D uB;
uniform vec2 uRes; uniform vec2 uCrop; uniform vec4 uRect; uniform float uT, uMix, uLit, uDpr, uBloom, uBoot;
out vec4 o;
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
vec3 samp(vec2 uv, float lod){ uv = (uv-.5)*uCrop+.5; return mix(textureLod(uB,uv,lod).rgb, textureLod(uA,uv,lod).rgb, uMix); }
float lum(vec3 c){ return dot(c, vec3(.2126,.7152,.0722)); }
float dustLayer(vec2 p, float scale, float seed){
  p.y += uT*7.*uDpr*(seed*.3+.7); p.x += sin(uT*.15+seed)*20.*uDpr;
  vec2 g = p/(scale*uDpr); vec2 id = floor(g); vec2 f = fract(g);
  float r = hash(id+seed);
  vec2 pos = .5 + .32*vec2(sin(uT*(.25+r*.4)+r*40.), cos(uT*(.2+r*.35)+r*21.));
  float d = length(f-pos)*scale;
  float tw = .5+.5*sin(uT*(.7+r*1.4)+r*60.);
  return step(.5,r)*tw*smoothstep(1.7,.2,d);
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y);
  vec2 c = uRect.xy+uRect.zw*.5;
  vec2 q = clamp(p, uRect.xy, uRect.xy+uRect.zw);
  vec2 dv = p-q; float d = length(dv);
  float lodBase = max(0., log2(1440./uRect.z));
  float breath = .72+.28*sin(uT*1.1)*sin(uT*.37+1.);
  vec3 room = vec3(.026,.029,.037) + vec3(.012,.014,.02)*(p.y/uRes.y);
  float idle = 1.-uLit;
  /* lueur du filament en veille : la seule source faible de la pièce */
  vec2 tc = (p-c)/uRes.y;
  float halo = exp(-dot(tc*vec2(.75,1.),tc*vec2(.75,1.))*2.4);
  vec3 tung = vec3(1.,.62,.28);
  vec3 col = room + tung*halo*.05*breath*idle;
  /* rai de lumière en diagonale (veille) */
  vec2 bd = normalize(vec2(-.55,.84));
  vec2 bp = p-vec2(uRes.x*.82,-40.*uDpr);
  float along = dot(bp,bd), across = dot(bp,vec2(-bd.y,bd.x))/uRes.y;
  float beam = exp(-across*across*38.)*smoothstep(-100.,200.,along)*smoothstep(uRes.y*1.5,uRes.y*.3,along);
  col += tung*beam*.05*breath*idle;
  /* lumière projetée par l’écran : issue des vrais pixels, floutée avec la distance */
  float lod = clamp(lodBase+3.+log2(1.+d/(26.*uDpr)), 3., 9.);
  vec3 sp = samp((q-uRect.xy)/uRect.zw, lod);
  float k = exp(-d/(.44*uRes.y))*.62;
  float eff = uLit*(.45+.55*uBloom) + .34*idle;
  vec3 spill = sp*k*eff;
  float cap = mix(.5,.17,smoothstep(0.,260.*uDpr,d));
  float L = lum(spill); spill *= min(1., cap/max(L,1e-4));
  col += spill;
  /* reflet sur la surface, sous l’écran */
  float bot = uRect.y+uRect.w, gap = 12.*uDpr;
  if(p.y>bot+gap && p.x>uRect.x && p.x<uRect.x+uRect.z){
    float k2 = (p.y-bot-gap)/(uRect.w*.3);
    if(k2<1.){
      float ux = (p.x-uRect.x)/uRect.z;
      vec3 rf = samp(vec2(ux, 1.-(p.y-bot)/uRect.w), lodBase+1.6);
      col += rf*(1.-k2)*(1.-k2)*mix(.2,.34,uLit)*smoothstep(0.,.1,ux)*smoothstep(1.,.9,ux)*step(900.*uDpr,uRes.x);
    }
  }
  /* poussière : visible dans la lueur faible, puis dans la lumière de l’écran */
  float dl = (dustLayer(p,64.,1.)+dustLayer(p,120.,7.)*.8+dustLayer(p,38.,3.)*.5);
  vec3 dustC = tung*(beam*.9+halo*.55)*idle*.6 + (sp/max(lum(sp),.05))*k*eff*1.2;
  col += dl*dustC*.55;
  float grain = hash(gl_FragCoord.xy+fract(uT)*91.)-.5;
  /* écran */
  if(d<=0.){
    vec2 uv = (p-uRect.xy)/uRect.zw;
    float sharp = lodBase;
    float gl2 = step(.93,hash(vec2(floor(uv.y*70.),floor(uT*24.))))*(1.-uBoot)*step(uBoot,.99);
    vec3 img = samp(uv+vec2(gl2*.025,0.), sharp);
    img = mix(vec3(lum(img)), img, 1.14);
    float bright = mix(.76,1.,uLit);
    // veille : l’écran reste net, à faible luminance, comme un écran en veille dans le noir
    vec3 glass = img*bright*mix(.94,1.,breath);
    glass *= 1.-.14*idle*smoothstep(.2,.9,length((p-c)/uRect.zw*vec2(1.,1.)));
    float scan = .97+.03*sin(p.y/uDpr*2.2);
    vec3 lit = glass*scan;
    lit += (hash(p)-.5)*.02;
    float edge = smoothstep(0.,14.*uDpr,min(min(p.x-uRect.x,uRect.x+uRect.z-p.x),min(p.y-uRect.y,uRect.y+uRect.w-p.y)));
    lit *= mix(.86,1.,edge);
    lit += vec3(.9,.95,1.)*.5*smoothstep(.2,0.,abs(uBoot-.1))*step(uBoot,.99);
    col = lit;
  }
  col += grain*.012;
  o = vec4(col,1.);
}`;

let gl = null, prog = null, U = {}, tex = {}, dummy = null;
const glState = { cur: 'notifai', prev: 'notifai', mix: 1, idleT0: 0, idleIdx: 0, shown: null };
let bloom = 1, boot = 1, litDone = 0, touchT = 0, lit = 0, anim = null, raf = 0, lastDraw = 0, glReady = false, timer = 0;
let rect = [0, 0, 1, 1], W = 1, H = 1, dpr = 1;

function initGL() {
  gl = /[?&]nogl/.test(location.search) ? null : canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return false;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(o)); return null; } return o; };
  const v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS);
  if (!v || !f) return false;
  prog = gl.createProgram(); gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog)); return false; }
  gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  ['uA', 'uB', 'uRes', 'uCrop', 'uRect', 'uT', 'uMix', 'uLit', 'uDpr', 'uBloom', 'uBoot'].forEach(n => U[n] = gl.getUniformLocation(prog, n));
  gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1);
  dummy = makeTex(null);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); glReady = false; });
  return true;
}
function makeTex(src) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([8, 9, 12, 255]));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
function addTex(key, src) { if (!gl) return; tex[key] = makeTex(src); kick(); }

function loadPhotos() {
  const order = ['notifai', 'phoenix', 'miria', 'nikolife'];
  const next = i => {
    if (i >= order.length) return;
    const im = new Image(); im.decoding = 'async';
    if (i === 0) im.fetchPriority = 'high';
    im.onload = () => { addTex(order[i], im); next(i + 1); };
    im.onerror = () => next(i + 1);
    im.src = PHOTOS[order[i]];
  };
  next(0);
}

/* schémas de principe, dessinés comme des panneaux allumés (textes >= 10 px même à 350 px de large) */
const schemaUrl = {}, schemaCv = {};
function drawSchema(key, need) {
  const c = document.createElement('canvas'); c.width = 1440; c.height = 900;
  const g = c.getContext('2d');
  const col = `rgb(${need.rgb})`;
  g.fillStyle = '#08090b'; g.fillRect(0, 0, 1440, 900);
  g.strokeStyle = 'rgba(255,255,255,.045)'; g.lineWidth = 1;
  for (let x = 0; x <= 1440; x += 60) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 900); g.stroke(); }
  for (let y = 0; y <= 900; y += 60) { g.beginPath(); g.moveTo(0, y); g.lineTo(1440, y); g.stroke(); }
  g.textBaseline = 'alphabetic';
  g.font = '500 44px "Martian Mono", monospace'; g.letterSpacing = '2px'; g.fillStyle = col;
  g.fillText(need.name.toUpperCase(), 70, 100);
  g.textAlign = 'right'; g.fillStyle = '#c4cad0'; g.fillText('OUTIL INTERNE', 1370, 100); g.textAlign = 'left';
  g.strokeStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(70, 134); g.lineTo(1370, 134); g.stroke();
  const ys = [262, 470, 678], wx = 150;
  g.save(); g.shadowColor = col; g.shadowBlur = 40; g.strokeStyle = col; g.lineWidth = 6;
  g.beginPath(); g.moveTo(wx, ys[0]); g.lineTo(wx, ys[2]); g.stroke(); g.restore();
  need.steps.forEach((s, i) => {
    const y = ys[i];
    g.save(); g.strokeStyle = col; g.globalAlpha = .28; g.lineWidth = 2; g.beginPath(); g.moveTo(wx, y); g.lineTo(1370, y); g.stroke(); g.restore();
    g.save(); g.shadowColor = col; g.shadowBlur = 60; g.fillStyle = col; g.beginPath(); g.arc(wx, y, 30, 0, 7); g.fill(); g.restore();
    g.fillStyle = '#08090b'; g.beginPath(); g.arc(wx, y, 13, 0, 7); g.fill();
    g.font = '500 44px "Martian Mono", monospace'; g.letterSpacing = '2px'; g.fillStyle = col; g.fillText(s[0].toUpperCase(), 250, y - 40);
    let size = 70; g.letterSpacing = '0px';
    do { g.font = `700 ${size}px "Schibsted Grotesk", sans-serif`; size -= 2; } while (g.measureText(s[1]).width > 1100 && size > 46);
    g.fillStyle = '#f6f4ee'; g.fillText(s[1], 250, y + 36);
  });
  g.font = '400 42px "Martian Mono", monospace'; g.letterSpacing = '2px'; g.fillStyle = '#b4bcc3';
  g.fillText('SCHÉMA DE PRINCIPE', 70, 850);
  schemaCv[key] = c;
  if (gl) addTex(key, c); else schemaUrl[key] = c.toDataURL('image/jpeg', .9);
}
function refreshFallback() { if (!gl && api.need) { const n = NEEDS[api.need]; const u = PHOTOS[n.tex] || schemaUrl[n.tex]; if (u && fbImg) fbImg.src = u; } }
async function buildSchemas() {
  try { await Promise.all([document.fonts.load('500 44px "Martian Mono"'), document.fonts.load('700 66px "Schibsted Grotesk"'), document.fonts.ready]); } catch (e) {}
  drawSchema('schemaCrm', NEEDS.crm);
  drawSchema('schemaAttio', NEEDS.automatisation);
  if (!gl && api.need) refreshFallback();
}

function sizeGL() {
  if (!gl) return;
  const r = hero.getBoundingClientRect();
  dpr = Math.min(window.devicePixelRatio || 1, innerWidth < 700 ? 1.5 : 2);
  const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  gl.viewport(0, 0, w, h);
  W = w; H = h;
  const s = screenEl.getBoundingClientRect();
  rect = [(s.left - r.left) * dpr, (s.top - r.top) * dpr, s.width * dpr, s.height * dpr];
  kick();
}

const FLICK = [[0, 0], [.07, .75], [.12, .1], [.22, .9], [.29, .25], [.37, 1], [.46, .55], [.58, 1]];
function flick(t) {
  if (t >= FLICK[FLICK.length - 1][0]) return 1;
  for (let i = 1; i < FLICK.length; i++) if (t <= FLICK[i][0]) { const a = FLICK[i - 1], b = FLICK[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); }
  return 1;
}
function startOn(key, now) {
  glState.prev = glState.cur = key; glState.mix = 1; glState.shown = key;
  anim = { kind: 'on', t0: now || performance.now(), dur: reduce ? 280 : 1500, from: lit };
}
function showTexture(key) {
  const now = performance.now();
  if (key === null) {
    glState.shown = null;
    if (lit > 0) anim = { kind: 'off', t0: now, dur: reduce ? 200 : 300, from: lit, then: () => { glState.idleT0 = performance.now(); glState.cur = glState.prev = IDLE_CYCLE[glState.idleIdx]; glState.mix = 1; setChip(glState.cur); } };
    kick(); return;
  }
  if (lit > 0.01 && glState.shown !== key) {
    glState.shown = key;
    anim = { kind: 'off', t0: now, dur: reduce ? 120 : 150, from: lit, then: () => startOn(key) };
  } else startOn(key, now);
  kick();
}

function canRun() { return glReady && heroVisible && !document.hidden; }
function kick() { if (!raf && canRun()) { clearTimeout(timer); timer = 0; api.running = true; raf = requestAnimationFrame(tick); } }
function later(ms) { raf = -1; timer = setTimeout(() => { timer = 0; raf = requestAnimationFrame(tick); }, ms); }
function tick(now) {
  raf = 0;
  if (!canRun()) { api.running = false; return; }
  const continuous = !reduce;
  let animating = false;
  if (anim) {
    animating = true;
    const t = clamp((now - anim.t0) / anim.dur);
    if (anim.kind === 'off') lit = anim.from * (1 - t);
    else if (reduce) { lit = Math.max(anim.from, t); bloom = 1; boot = 1; }
    else {
      const sec = t * anim.dur / 1000;
      lit = Math.max(0, flick(sec));
      boot = clamp(sec / .9);
      bloom = smooth(.25, 1.2, sec) * (1 + .18 * Math.exp(-Math.pow((sec - .95) / .22, 2)));
    }
    if (t >= 1) { if (anim.kind === 'on') { bloom = 1; boot = 1; litDone = now; } lit = anim.kind === 'on' ? 1 : 0; const f = anim.then; anim = null; if (f) f(); }
  }
  // cycle de veille
  if (!glState.shown && lit === 0 && !reduce) {
    const T = (now - glState.idleT0) / 1000;
    if (T > 6.5) {
      glState.idleT0 = now; glState.idleIdx = (glState.idleIdx + 1) % IDLE_CYCLE.length;
      glState.prev = glState.cur; glState.cur = IDLE_CYCLE[glState.idleIdx]; glState.mix = 0;
      setChip(glState.cur);
    }
    if (glState.mix < 1) glState.mix = smooth(0, 1, clamp((now - glState.idleT0) / 2400));
  }
  lastDraw = now;
  draw(now);
  if (animating) raf = requestAnimationFrame(tick);
  else if (continuous) {
    // allumé et immobile depuis 1,5 s : on gèle l’image (elle repart au survol)
    if (glState.shown && lit >= 1 && now - litDone > 1500 && now - touchT > 1500) api.running = false;
    else later(24);
  }
  else api.running = false;
}
function draw(now) {
  const a = tex[glState.cur] || tex.notifai || dummy, b = tex[glState.prev] || a;
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b);
  gl.uniform2f(U.uRes, W, H); gl.uniform2f(U.uCrop, 1, Math.min(1, (1.6 * rect[3]) / rect[2])); gl.uniform4f(U.uRect, rect[0], rect[1], rect[2], rect[3]);
  gl.uniform1f(U.uT, reduce ? 2.4 : now / 1000); gl.uniform1f(U.uMix, glState.mix); gl.uniform1f(U.uLit, lit); gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uBloom, bloom); gl.uniform1f(U.uBoot, boot);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  api.lit = lit; api.frames++;
  hero.style.setProperty('--glow', lit.toFixed(3));
}

if (initGL()) {
  glReady = true; api.gl = true;
  glState.idleT0 = performance.now();
  sizeGL(); loadPhotos(); buildSchemas();
  new ResizeObserver(sizeGL).observe(hero); new ResizeObserver(sizeGL).observe(screenEl);
  addEventListener('resize', sizeGL);
  new IntersectionObserver(es => { heroVisible = es[0].isIntersecting; if (heroVisible) { sizeGL(); kick(); } }, { threshold: 0 }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  hero.addEventListener('pointerenter', () => { touchT = performance.now(); kick(); });
  if (document.fonts) document.fonts.ready.then(sizeGL);
} else {
  hero.classList.add('nogl');
  buildSchemas();
  let fbIdx = 0, fbT = 0;
  const fbShow = key => { const u = PHOTOS[key] || schemaUrl[key]; if (u && fbImg) fbImg.src = u; };
  const fbCycle = () => { clearInterval(fbT); fbT = 0; if (api.need || reduce || document.hidden || !heroVisible) return; fbT = setInterval(() => { fbIdx = (fbIdx + 1) % IDLE_CYCLE.length; fbShow(IDLE_CYCLE[fbIdx]); setChip(IDLE_CYCLE[fbIdx]); }, 6500); };
  api.fbCycle = fbCycle; api.fbShow = fbShow;
  new IntersectionObserver(es => { heroVisible = es[0].isIntersecting; fbCycle(); }, { threshold: 0 }).observe(hero);
  document.addEventListener('visibilitychange', fbCycle);
  fbCycle();
}
mqReduce.addEventListener('change', e => { reduce = e.matches; kick(); });

/* ======================================================================
   Interrupteurs : seul un geste change le besoin
   ====================================================================== */
const switches = $$('.sw');
const items = $$('.cap-item');
const live = $('#live');
function choose(id, viaUser) {
  const was = api.need;
  const next = (id === was) ? null : id;
  api.need = next;
  switches.forEach(b => b.setAttribute('aria-checked', String(b.dataset.need === next)));
  hero.dataset.need = next || '';
  if (next) hero.style.setProperty('--lit-rgb', NEEDS[next].rgb);
  items.forEach(it => it.classList.toggle('on', it.dataset.for === (next || '')));
  $$('.rec').forEach(r => r.classList.toggle('is-lit', !!next && r.dataset.need === next));
  const n = next && NEEDS[next];
  live.textContent = n ? `Interrupteur ${n.n} allumé : ${n.name}.` : 'Tous les interrupteurs sont éteints. La pièce est en veille.';
  const lbl = n ? (n.steps ? `Écran allumé : schéma de principe de ${n.name}. ` + n.steps.map(x => x[0] + ' : ' + x[1]).join(' ; ') + '.' : `Écran allumé : capture du site ${n.name}.`) : 'Écran de la pièce. En veille, il fait défiler les sites en production.';
  screenEl.setAttribute('aria-label', lbl);
  if (fbImg) fbImg.alt = gl ? '' : (n ? lbl : '');
  hero.classList.toggle('lit', !!n);
  sizeGL();
  if (gl) showTexture(n ? n.tex : null);
  else {
    if (n) { const u = PHOTOS[n.tex] || schemaUrl[n.tex]; if (u && fbImg) fbImg.src = u; }
    else if (fbImg) { fbImg.src = PHOTOS[IDLE_CYCLE[0]]; setChip(IDLE_CYCLE[0]); }
    if (api.fbCycle) api.fbCycle();
  }
  recall(n);
  if (viaUser && navigator.vibrate && matchMedia('(pointer:coarse)').matches) navigator.vibrate(next ? [14, 40, 10] : 8);
}
const recallEl = $('#need-recall');
const cMosaic = $('#c-mosaic'), cShot = $('#c-shot'), cCap = $('#c-cap');
function figure(n) {
  if (!cShot) return;
  const u = n && (PHOTOS[n.tex] || (schemaCv[n.tex] && schemaCv[n.tex].toDataURL('image/jpeg', .85)));
  if (!u) { cShot.hidden = true; cMosaic.hidden = false; cCap.textContent = 'Quatre sites en production'; return; }
  cShot.src = u; cShot.alt = PHOTOS[n.tex] ? `Capture d’écran du site ${n.name}` : `Schéma de principe de ${n.name}`;
  cShot.hidden = false; cMosaic.hidden = true;
  cCap.textContent = `Réalisation associée\u00a0: ${n.name}`;
}
function recall(n) {
  if (!recallEl) return;
  figure(n);
  if (!n) { recallEl.hidden = true; recallEl.textContent = ''; return; }
  const sw = $('#' + n.sw + '-t').textContent;
  recallEl.hidden = false;
  recallEl.innerHTML = 'Votre besoin&nbsp;: <strong></strong>. Réalisation associée&nbsp;: <strong></strong>.';
  const st = recallEl.querySelectorAll('strong'); st[0].textContent = sw; st[1].textContent = n.name;
}
switches.forEach(b => b.addEventListener('click', () => choose(b.dataset.need, true)));
// ne jamais changer le besoin au défilement : aucun écouteur de scroll n’appelle choose().

/* ---------- registre ---------- */
function setOpen(li, open) {
  li.classList.toggle('open', open);
  $('.rec-btn', li).setAttribute('aria-expanded', String(open));
}
$$('.rec').forEach(li => {
  if ($('.rec-btn', li).getAttribute('aria-expanded') === 'true') li.classList.add('open');
  $('.rec-btn', li).addEventListener('click', () => setOpen(li, !li.classList.contains('open')));
});
$$('[data-open]').forEach(a => a.addEventListener('click', () => { const li = $('#project-' + a.dataset.open); if (li) setOpen(li, true); }));

/* ---------- contact : dernier interrupteur ---------- */
const contact = $('#contact'), swLast = $('#sw-last');
function setLast(on, user) {
  swLast.setAttribute('aria-checked', String(on));
  contact.classList.remove('is-on'); void contact.offsetWidth;
  contact.classList.toggle('is-on', on);
  contact.classList.toggle('is-off', !on);
  $('strong', swLast).textContent = on ? 'Éteindre la pièce' : 'Allumer la pièce';
  if (user && navigator.vibrate && matchMedia('(pointer:coarse)').matches) navigator.vibrate(on ? [14, 40, 10] : 8);
}
swLast.addEventListener('click', () => { autoDone = true; setLast(swLast.getAttribute('aria-checked') !== 'true', true); });
// à l’arrivée par le défilement, la section s’allume d’elle-même, une seule fois
let autoDone = false;
new IntersectionObserver((es, ob) => {
  if (es[0].isIntersecting && !autoDone) { autoDone = true; ob.disconnect(); setLast(true, false); }
}, { threshold: 0.3 }).observe($('.contact-grid'));

/* ======================================================================
   Événements liés au défilement : plafonnier, iris, circuit
   ====================================================================== */
const bascule = $('#bascule'), lightLayer = $('#bascule-light'), tube = $('#tube');
const iris = $('#iris'), irisDark = $('#iris-dark');
const circuit = $('#circuit'), wireFill = $('#wire-fill'), steps = $$('.step');
const TUBE = [[0, 0], [.1, 0], [.12, .9], [.15, .08], [.2, 1], [.23, .15], [.3, 1], [.33, .45], [.4, 1], [1, 1]];
function tubeAt(p) {
  for (let i = 1; i < TUBE.length; i++) if (p <= TUBE[i][0]) { const a = TUBE[i - 1], b = TUBE[i]; const t = (p - a[0]) / (b[0] - a[0]); return reduce ? (p > .35 ? 1 : 0) : a[1] + (b[1] - a[1]) * t; }
  return 1;
}
function progressOf(el) {
  const r = el.getBoundingClientRect();
  return clamp(-r.top / (r.height - innerHeight));
}
let ticking = false, cursorSync = null;
function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
function update() {
  ticking = false;
  const vh = innerHeight;
  // plafonnier
  const bp = progressOf(bascule);
  const flood = smooth(.4, .85, bp);
  tube.style.setProperty('--tube', tubeAt(bp * 1).toFixed(3));
  lightLayer.style.setProperty('--o', (50 - 50 * flood).toFixed(2) + '%');
  tube.style.display = flood > .95 ? 'none' : '';
  // iris
  const ip = progressOf(iris);
  const R = Math.hypot(innerWidth, vh) / 2 * 1.04 * smooth(0, .5, ip);
  irisDark.style.setProperty('--r', R.toFixed(1) + 'px');
  irisDark.style.setProperty('--io', smooth(0, .55, ip).toFixed(3));
  // circuit
  const cr = circuit.getBoundingClientRect();
  const probe = vh * .6;
  if (cursorSync) cursorSync();
  wireFill.style.setProperty('--wf', clamp(probe - cr.top, 0, cr.height) + 'px');
  steps.forEach(s => { const r = s.getBoundingClientRect(); s.classList.toggle('on', r.top + r.height / 2 < probe + 20); });
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
update();

/* ---------- curseur : un simple point, l’état est porté par l’interrupteur ---------- */
(function cursor() {
  if (!matchMedia('(pointer:fine)').matches || mqReduce.matches) return;
  const cur = $('#cur');
  let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y, raf2 = 0, ready = false;
  const hot = el => !!(el && el.closest && el.closest('a,button,[role=switch]'));
  const sync = () => { if (!ready) return; cur.classList.toggle('big', hot(document.elementFromPoint(x, y))); };
  cursorSync = sync;
  const step = () => {
    raf2 = 0;
    cx += (x - cx) * .3; cy += (y - cy) * .3;
    cur.style.transform = `translate(${cx.toFixed(1)}px,${cy.toFixed(1)}px)`;
    if (Math.abs(x - cx) > .3 || Math.abs(y - cy) > .3) raf2 = requestAnimationFrame(step);
  };
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    x = e.clientX; y = e.clientY;
    if (!ready) { ready = true; cx = x; cy = y; cur.classList.add('on'); root.classList.add('has-cur'); }
    cur.classList.toggle('big', hot(e.target));
    if (!raf2) raf2 = requestAnimationFrame(step);
  }, { passive: true });
  addEventListener('click', () => setTimeout(sync, 30));
  document.addEventListener('pointerleave', () => cur.classList.remove('on'));
  document.addEventListener('pointerenter', () => ready && cur.classList.add('on'));
})();

})();
