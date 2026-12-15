/* Lumière d’ambiance — main.js
   Amélioration progressive : la page est complète sans ce script (bandes statiques, une palette par site).
   Ce script ajoute « Le changement de tirage » : un canvas WebGL2 fixe (un triangle plein viewport, un programme)
   dessine l’écran qui change de site et la lumière d’ambiance ; le défilement reste natif, il est seulement lu.

   Sections du fichier :
     1. Liens factices, en-tête, barre téléphone (valent aussi sans WebGL)
     2. Couleurs (OKLab) et palettes lues dans le HTML
     3. Shaders (deux passes : champ de lumière basse résolution, puis composition)
     4. Moteur : textures, boucle, synchronisation DOM, replis
*/
(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

  /* ---------------------------------------------------------------- 1. Interface hors scène */

  // Pages hors prototype : on garde le vrai chemin mais on ne navigue pas.
  $$('[data-noop]').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));

  // Bouton d’en-tête : contour tant qu’un autre bouton plein est visible (héros ou clôture), plein sinon.
  const headBook = $('#head-book');
  const seen = { hero: false, close: false };
  const syncHead = () => headBook && headBook.classList.toggle('btn--outline', seen.hero || seen.close);
  if ('IntersectionObserver' in window) {
    const watch = (el, key, margin) => {
      if (!el) return;
      new IntersectionObserver(([e]) => { seen[key] = e.isIntersecting; syncHead(); }, { rootMargin: margin })
        .observe(el);
    };
    watch($('#hero-book'), 'hero', '-72px 0px 0px 0px');
    watch($('#close-book'), 'close', '0px 0px 0px 0px');
    // Barre fixe téléphone : disparaît quand #reserver entre à l’écran (et reste cachée en dessous).
    const closing = $('#reserver');
    if (closing) {
      new IntersectionObserver(([e]) => {
        document.body.classList.toggle('is-closing', e.isIntersecting || e.boundingClientRect.top < 0);
      }, { rootMargin: '0px 0px -52px 0px' }).observe(closing);
    }
  }

  /* ---------------------------------------------------------------- 2. Couleurs */

  const toLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const toSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

  function hexToLab(hex) {
    const n = parseInt(hex.replace('#', ''), 16);
    const r = toLin(((n >> 16) & 255) / 255), g = toLin(((n >> 8) & 255) / 255), b = toLin((n & 255) / 255);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
  }
  function labToRgb([L, a, b]) {
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const lin = [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
    return lin.map((v) => Math.round(clamp(toSrgb(clamp(v))) * 255));
  }
  const mixLab = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  const css = (rgb) => `rgb(${rgb[0]} ${rgb[1]} ${rgb[2]})`;
  const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const smootherstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); };

  // Les palettes vivent dans le HTML (style inline --g, --i, --a de chaque fiche) : une seule source.
  const fiches = $$('[data-site]');
  const pal = fiches.map((el) => ({
    g: hexToLab(el.style.getPropertyValue('--g').trim()),
    i: hexToLab(el.style.getPropertyValue('--i').trim()),
    a: hexToLab(el.style.getPropertyValue('--a').trim()),
  }));
  const SLATE = hexToLab('#141F25'), PAPER = hexToLab('#F2F3EE');
  const TR0 = 0.4, TR1 = 0.6;   // la transition occupe le cinquième central de chaque intervalle

  /** Palette continue : s dans [0,3] (site courant + avancement), e = sortie de scène dans [0,1]. */
  function paletteAt(s, e) {
    const a = Math.min(Math.floor(s), pal.length - 1);
    const b = Math.min(a + 1, pal.length - 1);
    const tr = smootherstep(TR0, TR1, s - a);
    let g = mixLab(pal[a].g, pal[b].g, tr);
    let i = mixLab(pal[a].i, pal[b].i, tr);
    // L’accent passe par l’encre (A, encre, B) : jamais de teinte intermédiaire boueuse sur le bouton.
    let c = tr < 0.5 ? mixLab(pal[a].a, i, tr * 2) : mixLab(i, pal[b].a, tr * 2 - 1);
    if (e > 0) { g = mixLab(g, SLATE, e); i = mixLab(i, PAPER, e); c = mixLab(c, PAPER, e); }
    const m = mixLab(i, g, 0.15); // texte atténué : 85 % encre, 15 % fond
    return { a, b, tr, ground: labToRgb(g), ink: labToRgb(i), accent: labToRgb(c), muted: labToRgb(m) };
  }

  /* ---------------------------------------------------------------- 3. Shaders */

  const VERT = `#version 300 es
void main() {
  vec2 v = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0);
}`;

  // Passe 1 : champ de lumière à 1/8 de résolution. Chaque point reçoit la moyenne pondérée (noyau gaussien large)
  // des couleurs de toute la capture, jamais la couleur du bord le plus proche : pas de traînée, pas de bande.
  const FRAG_LIGHT = `#version 300 es
precision highp float;
uniform sampler2D uA;
uniform sampler2D uB;
uniform vec2  uRes;      // canvas, px physiques
uniform vec2  uFbo;      // cible de cette passe, px
uniform vec4  uRect;     // écran : x, y (depuis le haut), largeur, hauteur
uniform float uTr;
out vec4 o;
const int NX = 10;
const int NY = 6;
vec3 toLin(vec3 c) { return pow(c, vec3(2.2)); }
void main() {
  vec2 g = gl_FragCoord.xy / uFbo;
  vec2 p = vec2(g.x * uRes.x, (1.0 - g.y) * uRes.y);
  float sig = 0.22 * uRect.z;
  float inv = 1.0 / (2.0 * sig * sig);
  vec3 acc = vec3(0.0), avg = vec3(0.0);
  float ws = 0.0;
  for (int j = 0; j < NY; j++) {
    for (int i = 0; i < NX; i++) {
      vec2 uv = (vec2(float(i), float(j)) + 0.5) / vec2(float(NX), float(NY));
      vec3 c = textureLod(uA, uv, 6.0).rgb;
      if (uTr > 0.001) c = mix(c, textureLod(uB, uv, 6.0).rgb, uTr);
      c = toLin(c);
      vec2 dv = p - (uRect.xy + uv * uRect.zw);
      float w = exp(-dot(dv, dv) * inv);
      acc += c * w; ws += w; avg += c;
    }
  }
  vec3 loc = acc / (ws + 1e-12);
  vec3 col = mix(loc, avg / float(NX * NY), 0.3);
  // La lumière garde la teinte de la capture : l’intensité suit sa clarté à la puissance 0,6 (un site sombre éclaire moins).
  float m = max(col.r, max(col.g, col.b));
  col *= pow(m + 0.02, -0.4);
  col = max(vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))) + (col - dot(col, vec3(0.2126, 0.7152, 0.0722))) * 1.7, 0.0);
  o = vec4(sqrt(clamp(col, 0.0, 1.0)), 1.0);   // codage racine : précision dans les basses valeurs
}`;

  // Passe 2 : fond, halo (champ de lumière, atténué vers le texte et sous l’en-tête, plafonné en luminance), écran.
  const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uA;      // site sortant (unité 0)
uniform sampler2D uB;      // site entrant (unité 1)
uniform sampler2D uL;      // champ de lumière (unité 2)
uniform vec2  uRes;        // taille du canvas, px physiques
uniform vec4  uRect;       // écran : x, y (depuis le haut), largeur, hauteur, px physiques
uniform float uRadius;     // rayon de l’écran, px physiques
uniform float uTr;         // 0..1, avancement de la transition
uniform float uExpo;       // tirage de chargement : 3 -> 1
uniform float uSoft;       // largeur de lissage du champ de révélation
uniform float uLight;      // 1 = lumière d’ambiance, 0 = fond plat (GPU lent)
uniform float uFade;       // 1 = simple fondu à la place du champ de révélation (GPU lent)
uniform float uScreen;     // 1 = dessiner l’écran (bureau), 0 = lumière seule (téléphone)
uniform float uHead;       // bas de l’en-tête, px physiques
uniform float uCap;        // luminance relative maximale du fond éclairé
uniform float uFall;       // portée du halo, px physiques
uniform vec3  uGround;     // fond, sRGB 0..1
out vec4 o;

vec3 toLin(vec3 c) { return pow(c, vec3(2.2)); }
vec3 toSrgb(vec3 c) { return pow(max(c, 0.0), vec3(1.0 / 2.2)); }
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float sdBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
// Exposition en lumière linéaire ; identité à gain 1, compression douce des hautes lumières au-delà.
vec3 expose(vec3 srgb, float gain) {
  vec3 l = toLin(srgb) * gain;
  float ex = clamp((gain - 1.0) / 1.8, 0.0, 1.0);
  vec3 t = (1.0 - exp(-1.25 * l)) / (1.0 - exp(-1.25));
  return clamp(mix(l, t, ex), 0.0, 1.0);
}
float ign(vec2 v) { return fract(52.9829189 * fract(dot(v, vec2(0.06711056, 0.00583715)))); }

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 hs = uRect.zw * 0.5;
  float d = sdBox(p - (uRect.xy + hs), hs, uRadius);

  vec3 ground = toLin(uGround);
  vec3 col = ground;

  if (uLight > 0.5) {
    vec3 L = texture(uL, gl_FragCoord.xy / uRes).rgb;
    L *= L;
    float Ll = max(luma(L), 1e-4);
    vec3 hue = L / Ll;                                    // teinte de la capture, ramenée à une luminance de 1
    float dist = max(d, 0.0);
    // Halo : la clarté ne dépend que de la distance à l’écran, pour que la décroissance reste visible
    // même avec une capture très claire (sinon tout le fond sature au plafond et le halo devient un aplat).
    float I = exp(-pow(dist / uFall, 1.15));
    I *= 1.0 + 0.5 * sin(3.14159265 * uTr);
    I *= mix(0.3, 1.0, smoothstep(uRect.x - 0.6 * uRect.z, uRect.x + 0.04 * uRect.z, p.x));    // moins de lumière vers le texte, sans rideau
    I *= smoothstep(uHead, uHead + 0.2 * uRes.y, p.y);                                        // rien sous l’en-tête opaque
    float s = 0.5 + 0.55 * pow(Ll, 0.35);                 // un site sombre éclaire moins, sans jamais s’éteindre
    float room = max(uCap - luma(ground), 0.001);
    float Lt = room * min(1.0, (1.0 - exp(-s * I)) / 0.632);   // jamais au-dessus du plafond
    col = ground + hue * Lt;
  }

  if (uScreen > 0.5) {
    float a = 1.0 - smoothstep(-0.75, 0.75, d);
    if (a > 0.0) {
      vec2 uv = clamp((p - uRect.xy) / uRect.zw, 0.0, 1.0);
      vec3 cA = texture(uA, uv, -0.5).rgb;
      vec3 cB = texture(uB, uv, -0.5).rgb;
      float lB = luma(cB);
      float k = uTr * 1.6 - 0.3 + (lB - 0.5) * 0.6;
      float w = uFade > 0.5 ? uTr : smoothstep(0.5 - uSoft, 0.5 + uSoft, k);
      float gA = 1.0 + 1.8 * smoothstep(0.0, 0.5, uTr);
      float gB = 1.0 + 1.8 * (1.0 - smoothstep(0.5, 1.0, uTr));
      if (uFade > 0.5) { gA = 1.0; gB = 1.0; }
      vec3 scr = mix(expose(cA, gA * uExpo), expose(cB, gB * uExpo), w);
      col = mix(col, scr, a);
    }
  }

  // Tramage triangulaire contre les bandes de couleur
  float n = ign(gl_FragCoord.xy) + ign(gl_FragCoord.xy + 37.0) - 1.0;
  o = vec4(toSrgb(col) + n / 255.0, 1.0);
}`;

  /* ---------------------------------------------------------------- 4. Moteur */

  const canvas = $('#light');
  const slot = $('.slot');
  const outils = $('#outils');
  const rail = $$('.rail a');
  const capEl = $('[data-cap]');
  const headEl = $('.top');
  const mqDesk = matchMedia('(min-width: 1024px)');
  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');

  // Les captures sont montrées en entier (16:10, 1440×900), sans recadrage.
  let gl = null, prog = null, progL = null, U = {}, UL = {}, tex = [], imgs = [], fbo = null, fboTex = null, fboW = 0, fboH = 0;
  let lit = false, starting = false;
  let s = 0, sd = 0, e = 0, started = false;
  let raf = 0, prevT = 0, activeUntil = 0, lastScroll = 0;
  let expoStart = 0, expo = 1;
  let level = 0;               // 0 plein, 1 lumière coupée (fondu simple), 2 repli statique
  let slow = 0;
  const hist = [];
  let warmUntil = 0;     // les premières images (compilation, envoi des textures) ne comptent pas
  const SOFT = 0.05;      // largeur de lissage du champ de révélation
  let onStage = true;
  let curIdx = -1, canvasShown = true;

  const bezier = (x1, y1, x2, y2) => (x) => {  // cubic-bezier(0.2, 0.7, 0.2, 1)
    let t = x;
    for (let k = 0; k < 6; k++) {
      const cx = 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3 - x;
      const dx = 3 * x1 * (1 - t) ** 2 + 6 * (x2 - x1) * t * (1 - t) + 3 * (1 - x2) * t * t;
      if (Math.abs(dx) < 1e-6) break;
      t -= cx / dx;
    }
    t = clamp(t);
    return 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
  };
  const easeExpo = bezier(0.2, 0.7, 0.2, 1);

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    return sh;
  }

  function program(frag) {
    const pr = gl.createProgram();
    gl.attachShader(pr, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(pr, compile(gl.FRAGMENT_SHADER, frag));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    return pr;
  }
  const locs = (pr, names) => { const u = {}; names.forEach((n) => { u[n] = gl.getUniformLocation(pr, n); }); return u; };

  function buildGL() {
    gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('webgl2');
    progL = program(FRAG_LIGHT);
    prog = program(FRAG);
    UL = locs(progL, ['uA', 'uB', 'uRes', 'uFbo', 'uRect', 'uTr']);
    U = locs(prog, ['uA', 'uB', 'uL', 'uRes', 'uRect', 'uRadius', 'uTr', 'uExpo', 'uSoft', 'uLight', 'uFade', 'uScreen', 'uHead', 'uCap', 'uFall', 'uGround']);
    gl.useProgram(progL); gl.uniform1i(UL.uA, 0); gl.uniform1i(UL.uB, 1);
    gl.useProgram(prog); gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1); gl.uniform1i(U.uL, 2);
    tex = imgs.map((img) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    });
    fboTex = gl.createTexture();
    fbo = gl.createFramebuffer();
    fboW = fboH = 0;
  }

  // Cible du champ de lumière : 1/8 de la résolution du canvas, filtrée en bilinéaire à la composition.
  function sizeFbo(W, H) {
    const w = Math.max(8, Math.ceil(W / 8)), h = Math.max(8, Math.ceil(H / 8));
    if (w === fboW && h === fboH) return;
    fboW = w; fboH = h;
    gl.bindTexture(gl.TEXTURE_2D, fboTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fboTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /** Lit le défilement sans le contrôler : s continu dans [0,3], e = sortie de scène. */
  function measure() {
    const vh = window.innerHeight, mid = vh / 2;
    const c = fiches.map((el) => { const r = el.getBoundingClientRect(); return mid - (r.top + r.height / 2); });
    let v = 0;
    if (c[0] >= 0) {
      v = fiches.length - 1;
      for (let i = 0; i < fiches.length - 1; i++) {
        if (c[i] >= 0 && c[i + 1] < 0) { v = i + c[i] / (c[i] - c[i + 1]); break; }
      }
    }
    s = v;
    const top = outils.getBoundingClientRect().top;
    e = smoothstep(0, 1, clamp((0.7 * vh - top) / (0.7 * vh)));   // la sortie de scène commence quand #outils atteint 70 % de la hauteur
  }

  function nearestShot(desk) {
    if (desk) return slot.getBoundingClientRect();
    const vh = window.innerHeight;
    let best = null, bd = Infinity;
    $$('img[data-shot]').forEach((img) => {
      if (!img.offsetParent) return;
      const r = img.getBoundingClientRect();
      const dist = Math.abs(r.top + r.height / 2 - vh / 2);
      if (dist < bd) { bd = dist; best = r; }
    });
    return best || slot.getBoundingClientRect();
  }

  function applyDom(p) {
    const st = root.style;
    st.setProperty('--ground', css(p.ground));
    st.setProperty('--ink', css(p.ink));
    st.setProperty('--accent', css(p.accent));
    st.setProperty('--muted', css(p.muted));
    const idx = clamp(Math.round(sd), 0, fiches.length - 1);
    if (idx !== curIdx) {
      curIdx = idx;
      rail.forEach((a, k) => (k === idx ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
      if (capEl && rail[idx]) capEl.textContent = rail[idx].textContent;
    }
  }

  function draw(p) {
    const desk = mqDesk.matches;
    const dpr = Math.min(window.devicePixelRatio || 1, desk ? 2 : 1.5);
    const cw = canvas.clientWidth || window.innerWidth, ch = canvas.clientHeight || window.innerHeight;
    const W = Math.round(cw * dpr), H = Math.round(ch * dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const sx = W / cw, sy = H / ch;
    const r = nearestShot(desk);
    const rect = [Math.round(r.left * sx), Math.round(r.top * sy), Math.round(r.width * sx), Math.round(r.height * sy)];
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[p.a]);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[p.b]);

    // Passe 1 : champ de lumière
    if (level === 0) {
      sizeFbo(W, H);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, fboW, fboH);
      gl.useProgram(progL);
      gl.uniform2f(UL.uRes, W, H);
      gl.uniform2f(UL.uFbo, fboW, fboH);
      gl.uniform4f(UL.uRect, rect[0], rect[1], rect[2], rect[3]);
      gl.uniform1f(UL.uTr, p.tr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    // Passe 2 : composition
    gl.viewport(0, 0, W, H);
    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, fboTex);
    gl.uniform2f(U.uRes, W, H);
    gl.uniform4f(U.uRect, rect[0], rect[1], rect[2], rect[3]);
    gl.uniform1f(U.uRadius, 14 * sx);
    gl.uniform1f(U.uTr, p.tr);
    gl.uniform1f(U.uExpo, expo);
    gl.uniform1f(U.uSoft, SOFT);
    gl.uniform1f(U.uLight, level === 0 ? 1 : 0);
    gl.uniform1f(U.uFade, level >= 1 ? 1 : 0);
    gl.uniform1f(U.uScreen, desk ? 1 : 0);
    gl.uniform1f(U.uHead, headEl.offsetHeight * sy);
    gl.uniform1f(U.uCap, desk ? 0.066 : 0.05);
    gl.uniform1f(U.uFall, (desk ? 0.24 : 0.34) * rect[2]);
    gl.uniform3f(U.uGround, p.ground[0] / 255, p.ground[1] / 255, p.ground[2] / 255);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function tick(t) {
    raf = 0;
    if (!lit || document.hidden) { prevT = 0; return; }
    const contiguous = prevT && t - prevT < 100;
    const dt = contiguous ? Math.min(0.1, (t - prevT) / 1000) : 1 / 60;

    measure();
    // Au repos, la scène ne reste jamais au milieu d’un changement de tirage : si le défilement s’arrête dans la
    // fenêtre de transition, elle se termine seule vers le site le plus proche. Le défilement, lui, n’est jamais touché.
    const f = s - Math.floor(s);
    const inWindow = s < fiches.length - 1 && f > TR0 && f < TR1;
    const idle = t - lastScroll > 160;
    const st = inWindow && idle ? Math.floor(s) + (f < 0.5 ? TR0 : TR1) : s;
    if (!started) { sd = st; started = true; } else sd += (st - sd) * (1 - Math.exp(-dt * (inWindow && idle ? 6 : 9)));
    if (Math.abs(st - sd) < 0.002) sd = st;

    let animating = Math.abs(st - sd) > 0.002 || (inWindow && !idle);
    if (expoStart) {
      const k = clamp((t - expoStart) / 700);
      expo = 1 + 2 * (1 - easeExpo(k));
      if (k >= 1) { expoStart = 0; expo = 1; } else animating = true;
    }

    const p = paletteAt(sd, e);
    applyDom(p);

    // Hors scène (sortie terminée) : le canvas n’est plus dessiné.
    const off = e >= 0.999 && !animating;
    if (off === canvasShown) { canvasShown = !off; canvas.hidden = off; }
    if (!off) draw(p);

    // Mesure de repli : sur 30 images continues, au moins 25 dépassent 24 ms.
    if (contiguous && !off && t > warmUntil && (animating || t < activeUntil)) {
      hist.push(t - prevT > 24 ? 1 : 0);
      if (hist.length > 30) hist.shift();
      slow = hist.reduce((a, b) => a + b, 0);
      if (hist.length === 30 && slow >= 25) { hist.length = 0; slow = 0; degrade(); }
    } else if (!contiguous) { hist.length = 0; slow = 0; }
    prevT = t;

    if (animating || t < activeUntil) raf = requestAnimationFrame(tick);
    else prevT = 0;
  }

  function kick() {
    if (!lit) return;
    activeUntil = performance.now() + 140;
    if (!raf && !document.hidden) raf = requestAnimationFrame(tick);
  }

  function degrade() {
    level += 1;
    if (level >= 2) { deactivate(); return; }
    kick();
  }

  function deactivate() {
    lit = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0; prevT = 0;
    root.classList.remove('is-lit');
    ['--ground', '--ink', '--accent', '--muted'].forEach((n) => root.style.removeProperty(n));
    canvas.hidden = true; canvasShown = false;
    curIdx = -1; started = false;
  }

  function activate() {
    lit = true; started = false; curIdx = -1; slow = 0; hist.length = 0;
    canvas.hidden = false; canvasShown = true;
    root.classList.add('is-lit');
    expoStart = performance.now(); expo = 3; warmUntil = expoStart + 1200;
    kick();
  }

  async function start() {
    if (lit || starting || mqReduce.matches || level >= 2) return;
    starting = true;
    try {
      // Les textures viennent d’objets Image propres : les <img> du document restent en chargement différé
      // (repli statique, mouvement réduit), sans être téléchargées pour rien.
      imgs = fiches.map((f) => { const im = new Image(); im.decoding = 'async'; im.src = $('.site__shot img', f).currentSrc || $('.site__shot img', f).src; return im; });
      await Promise.all(imgs.map((im) => im.decode()));
      if (imgs.some((im) => !im.naturalWidth)) throw new Error('image');
      buildGL();
      activate();
    } catch (err) {
      deactivate(); // repli : bandes statiques
    }
    starting = false;
  }

  canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); deactivate(); });
  canvas.addEventListener('webglcontextrestored', () => { start(); });
  // Hors scène (sous #outils) le défilement ne relance pas la boucle.
  window.addEventListener('scroll', () => { lastScroll = performance.now(); if (onStage) kick(); }, { passive: true });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => { onStage = en.isIntersecting; kick(); }).observe($('.stage'));
  }
  window.addEventListener('resize', kick, { passive: true });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', kick, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(kick).observe(document.body);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; prevT = 0; } else kick(); });
  mqDesk.addEventListener('change', kick);
  mqReduce.addEventListener('change', () => { if (mqReduce.matches) deactivate(); else start(); });

  if (!mqReduce.matches && canvas && slot && outils && fiches.length === 4) {
    const go = () => start();
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
  }
})();
