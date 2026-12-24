// Hero "Brace": film vero di Flames 2026 nel filtro Flames.
// Shader a tre passate preso da Undr Drift (celle → bagliore → principale), contorni rossi a tre scatti per inquadratura,
// fotogramma rosso a ogni taglio, torcia liquida da Hover Ink che riporta il colore.

const RED = [0.690, 0.149, 0.118]; // #B0261E

// tagli dei due film (cuts.json) e forza dei contorni per inquadratura: sulle riprese larghe del drone quasi spenti
const FILM = {
  d: { src: 'media/brace-d.mp4', cuts: [0, 2, 3, 4.5, 6, 7.5, 9, 10, 11.5, 13], dur: 14,
       edge: [.35, 1, .7, 1, .45, 1, 1, .7, 1, .35] },
  m: { src: 'media/brace-m.mp4', cuts: [0, 1.5, 2.5, 4, 5.5, 7, 8, 9, 10.5, 12, 13], dur: 14,
       edge: [1, 1, 1, .9, 1, 1, 1, .5, .9, 1, .35] },
};
const STEP_1 = 0.4, STEP_2 = 0.6;   // i tre scatti: colore vero → contorni su colore spento → filtro pieno
const RED_FRAME = 0.05;             // durata del fotogramma rosso al taglio
const CELL = 3;                     // lato della cella del raster, px CSS

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const VERT = `attribute vec2 a; varying vec2 v; void main(){ v = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;

// 1 · video → celle (media 3×3 per cella, come Undr Drift), in object-fit: cover
const FRAG_DOWN = `precision mediump float;
uniform sampler2D uVideo; uniform vec2 uGrid, uCover;
varying vec2 v;
void main(){
  vec3 acc = vec3(0.);
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
    vec2 uv = (v * uGrid + vec2(float(i), float(j)) / 3.) / uGrid;
    acc += texture2D(uVideo, (uv - .5) * uCover + .5).rgb;
  }
  gl_FragColor = vec4(acc / 9., 1.);
}`;

// 2 · bagliore: solo le celle più luminose (luci del palco), sfocate in due direzioni
const FRAG_BLUR = `precision mediump float;
uniform sampler2D uTex; uniform vec2 uDir; uniform float uThresh;
varying vec2 v;
float luma(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
vec3 tap(vec2 uv){ vec3 c = texture2D(uTex, uv).rgb; return uThresh > 0. ? c * smoothstep(uThresh, 1., luma(c)) : c; }
void main(){
  vec3 c = tap(v) * .227;
  c += (tap(v + uDir) + tap(v - uDir)) * .195;
  c += (tap(v + uDir * 2.) + tap(v - uDir * 2.)) * .122;
  c += (tap(v + uDir * 3.) + tap(v - uDir * 3.)) * .054;
  c += (tap(v + uDir * 4.) + tap(v - uDir * 4.)) * .016;
  gl_FragColor = vec4(c, 1.);
}`;

// 3 · principale: filtro Flames, scatti, taglio rosso, torcia, grana
const FRAG_MAIN = `precision highp float;
uniform sampler2D uVideo, uCells, uBloom, uTrail;
uniform vec2 uRes, uGrid, uCover, uTexel;
uniform float uScale, uTime, uStep, uEdgeK, uRedF, uGlitch, uIntro, uTorch, uBurn, uCardOn;
uniform vec4 uCard, uFit; uniform float uFitOn;
varying vec2 v;
const vec3 RED = vec3(${RED.join(',')});
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1.)), f.x), f.y); }
float luma(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.07 + 13.7; a *= .5; } return v; }
vec2 cover(vec2 uv){ return (uv - .5) * uCover + .5; }
float L(vec2 uv){ return luma(texture2D(uVideo, uv).rgb); }
void main(){
  vec2 p = gl_FragCoord.xy / uScale;
  vec2 uv = (v - .5) / mix(1.08, 1., uIntro) + .5;          // ingresso: 1.08 → 1
  if (uFitOn > .5) uv = mix(uFit.xy, uFit.zw, (gl_FragCoord.xy - uCard.xy) / max(uCard.zw - uCard.xy, vec2(1.)));   // il film si stringe con la finestra invece di restare tagliato

  // bande che scivolano di lato (taglio)
  float seed = floor(uTime * 24.);
  float bandH = 10. + 50. * hash(vec2(seed, 1.7));
  float band = floor(p.y / bandH);
  float on = step(1. - uGlitch * .5, hash(vec2(seed, band)));
  uv.x += on * (hash(vec2(band, seed)) - .5) * .09 * uGlitch;

  // bruciatura allo scroll: il campo di fuoco (rumore che sale piano); dove scende sotto la soglia il B/N brucia via
  vec2 bp = vec2(v.x * uRes.x / uRes.y, v.y) * 2.4;
  float field = fbm(bp + vec2(0., -uTime * .12)) * .9 + noise(bp * 9. + uTime) * .1;
  float bth = uBurn < .001 ? -1. : mix(.16, .86, uBurn);   // il rumore sta circa fra .2 e .8: la bruciatura usa tutta la corsa
  float rimZone = smoothstep(bth + .09, bth, field) * smoothstep(bth - .05, bth, field);          // solo sul bordo che brucia: dietro, la scena vera resta dritta
  uv += (vec2(noise(bp * 6. + uTime * 2.), noise(bp * 6. - uTime * 2.)) - .5) * rimZone * .018 * step(.001, uBurn);   // aria calda sul fronte

  vec2 vuv = cover(uv);
  vec3 orig = texture2D(uVideo, vuv).rgb;

  // contorni a piena risoluzione (Sobel)
  vec2 o = uTexel * 1.3;
  float tl = L(vuv + vec2(-o.x,  o.y)), tc = L(vuv + vec2(0.,  o.y)), tr = L(vuv + vec2( o.x,  o.y));
  float ml = L(vuv + vec2(-o.x,  0.)),                                  mr = L(vuv + vec2( o.x,  0.));
  float bl = L(vuv + vec2(-o.x, -o.y)), bc = L(vuv + vec2(0., -o.y)), br = L(vuv + vec2( o.x, -o.y));
  float gx = (tr + 2. * mr + br) - (tl + 2. * ml + bl);
  float gy = (tl + 2. * tc + tr) - (bl + 2. * bc + br);
  float e = smoothstep(.22, .62, length(vec2(gx, gy)) * uEdgeK);
  e *= .78 + .44 * hash(floor(p / 6.) + floor(uTime * 12.) * .37);   // brace: i contorni sfarfallano

  // niente contorni rossi sulla pelle (occhi e palpebre): la tinta si legge dalla cella, che è già sfocata
  { vec3 pc = texture2D(uCells, uv).rgb; float mx = max(pc.r, .001), pelle = smoothstep(.36, .5, pc.g / mx) * smoothstep(.93, .82, pc.g / mx) * smoothstep(.2, .32, pc.b / mx) * smoothstep(.88, .72, pc.b / mx) * smoothstep(.1, .25, pc.r); e *= 1. - pelle * .9; }

  // raster a rombi sulle celle (Undr Drift), con la curva B/N contrastata
  vec2 cc = uv * uGrid, cell = floor(cc), local = fract(cc) - .5;
  vec3 cellC = texture2D(uCells, (cell + .5) / uGrid).rgb;
  float lc = pow(smoothstep(.03, .78, luma(cellC)), .95);
  float d = abs(local.x) + abs(local.y);
  float aa = .9 / (${CELL.toFixed(1)} * uScale);
  float dia = 1. - smoothstep(lc * .7 - aa, lc * .7 + aa, d);
  float fine = pow(smoothstep(.03, .78, luma(orig)), .95);
  float bw = mix(fine, max(dia * (.45 + .55 * lc), fine * .55), .4);
  vec3 bloom = texture2D(uBloom, uv).rgb;
  vec3 flames = vec3(bw) + vec3(luma(bloom)) * .3;
  flames = max(flames, RED * e * 1.3);

  vec3 dim = mix(vec3(luma(orig)), orig, .32) * .8;
  vec3 half1 = max(dim, RED * e * .75);
  vec3 col = uStep < .5 ? orig : (uStep < 1.5 ? half1 : flames);

  // torcia liquida (Hover Ink): soglia con bordo che trema, anello rosso, dentro il colore vero
  float m = texture2D(uTrail, v).r * uTorch;
  float th = .40 + (noise(p / 22. + uTime * 1.6) - .5) * .09;
  float a = smoothstep(th, th + .06, m);
  vec2 pt = 3. / uRes; float gm = length(vec2(texture2D(uTrail, v + vec2(pt.x, 0.)).r - texture2D(uTrail, v - vec2(pt.x, 0.)).r, texture2D(uTrail, v + vec2(0., pt.y)).r - texture2D(uTrail, v - vec2(0., pt.y)).r)) * uTorch / 6.;
  float ring = smoothstep(9. * uScale, 0., max(th - m, 0.) / max(gm, .0004)) * smoothstep(.0008, .002, gm) * (1. - a);          // filo sottile: dove la torcia si spegne non resta una macchia rossa
  col = mix(col, orig * 1.06, a);
  col = mix(col, RED * 1.25, ring * .95);

  // il fuoco: i contorni rossi accendono per primi, il fronte ha un bordo di brace, dietro resta il colore vero
  if (uBurn > .001) {
    float f2 = field - e * .12;
    float burnt = smoothstep(bth, bth - .035, f2);
    float rim = smoothstep(bth + .05, bth, f2) * (1. - burnt);
    float charz = smoothstep(bth + .16, bth + .05, f2) * (1. - rim) * (1. - burnt);
    col *= 1. - charz * .55;                                                   // annerito prima del fuoco
    vec3 fire = mix(RED * 1.3, vec3(1., .4, .1), rim * rim * .85);
    col = mix(col, fire * (1.25 + .35 * noise(p / 5. + uTime * 8.)), rim);
    float spark = step(.992, hash(floor(p / 3.) + floor(uTime * 18.))) * smoothstep(bth + .2, bth, f2) * (1. - burnt);
    col += vec3(1., .6, .25) * spark;                                          // scintille davanti al fronte
    col = mix(col, orig * 1.04, burnt);
  }

  // taglio: un fotogramma rosso, con qualche banda dell'immagine
  col = mix(col, mix(RED, col * .5, on * .55), uRedF);

  // grana, vignetta, luminosità d'ingresso
  col += (hash(p + fract(uTime * 24.) * 91.) - .5) * .07;
  vec2 q = v - .5; col *= 1. - dot(q, q) * .35;
  col *= mix(.6, 1., uIntro);
  // la finestra di Rivivi: bordi ondulati e sfrangiati, accesi di rosso, come le onde dello sfondo
  if (uCardOn > .001) {
    vec2 cc = (uCard.xy + uCard.zw) * .5, he = (uCard.zw - uCard.xy) * .5;
    vec2 q = abs(gl_FragCoord.xy - cc) - he;
    float sd = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
    float k = uRes.y / 900.;
    float wob = (noise(gl_FragCoord.xy / (34. * k) + uTime * .55) - .5) * 30. * k + (noise(gl_FragCoord.xy / (8. * k) - uTime * 1.4) - .5) * 7. * k;
    float d = sd + wob * uCardOn;
    float alpha = 1. - smoothstep(-1.5 * k, 1.5 * k, d);
    float rim = exp(-abs(d) / (3.5 * k));
    col = mix(col, vec3(1., .36, .2), rim * .9 * uCardOn);
    float glow = exp(-max(d, 0.) / (12. * k)) * (1. - alpha) * uCardOn;
    gl_FragColor = vec4(col * alpha + RED * 1.3 * glow, max(alpha, glow));
    return;
  }
  gl_FragColor = vec4(col, 1.);
}`;

export function startBrace({ canvas, video, onCut, film: altro = null, giro = null }) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;

  const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const program = (frag) => { const p = gl.createProgram(); gl.attachShader(p, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, frag)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); }
    return { p, u }; };
  let P;
  try { P = { down: program(FRAG_DOWN), blur: program(FRAG_BLUR), main: program(FRAG_MAIN) }; }
  catch (err) { console.warn(err.message); return null; }

  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const tex = (filter = gl.LINEAR) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t; };
  const target = (w, h, filter) => { const t = tex(filter); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { t, f, w, h }; };

  const tVideo = tex(), tTrail = tex();
  let cells, blurA, blurB, grid = [1, 1];

  // scia della torcia: canvas 2D a 0.35× che sfuma del 3% a fotogramma (Hover Ink)
  const trail = document.createElement('canvas'), tc = trail.getContext('2d');
  const torch = { x: 0, y: 0, px: null, py: null, last: -1e9, auto: 0, sparks: [] };

  let W = 1, H = 1, dpr = 1;
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    W = canvas.clientWidth; H = canvas.clientHeight;
    if (!W || !H) { W = H = 0; return; }                 // pannello ancora chiuso: si rifà al primo resize
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    grid = [Math.ceil(W / CELL), Math.ceil(H / CELL)];
    for (const r of [cells, blurA, blurB]) if (r) { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); }
    cells = target(grid[0], grid[1], gl.NEAREST);
    blurA = target(grid[0], grid[1], gl.LINEAR); blurB = target(grid[0], grid[1], gl.LINEAR);
    trail.width = Math.max(2, Math.round(W * .35)); trail.height = Math.max(2, Math.round(H * .35));
    tc.fillStyle = '#000'; tc.fillRect(0, 0, trail.width, trail.height);
  }
  resize(); addEventListener('resize', resize);

  function paint(x, y, now, speed, raggio = 0) {
    const k = trail.width / W, r = raggio ? raggio * k : Math.max(W, H) * .055 * (1 + Math.min(speed / 45, 1) * .7) * k;
    const x1 = x * k, y1 = y * k, x0 = torch.px ?? x1, y0 = torch.py ?? y1;
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (r * .35)));
    for (let i = 1; i <= steps; i++) {
      const cx = x0 + (x1 - x0) * i / steps, cy = y0 + (y1 - y0) * i / steps;
      const g = tc.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.55, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      tc.fillStyle = g; tc.beginPath(); tc.arc(cx, cy, r, 0, Math.PI * 2); tc.fill();
    }
    torch.px = x1; torch.py = y1;
    // scintille: le gocce di Hover Ink, ma salgono
    if (speed > 6 && torch.sparks.length < 40 && Math.random() < .35)
      torch.sparks.push({ x: x1 + (Math.random() - .5) * r, y: y1 - r * .3, vx: (Math.random() - .5) * .6, vy: -(.6 + Math.random() * 1.2), life: 1, r: r * (.08 + Math.random() * .1) });
  }

  const move = (e) => { const b = canvas.getBoundingClientRect(); const x = e.clientX - b.left, y = e.clientY - b.top;
    const now = performance.now(); const speed = torch.px == null ? 0 : Math.hypot(x * trail.width / W - torch.px, y * trail.height / H - torch.py) / (trail.width / W);
    paint(x, y, now, speed); torch.last = now; };
  addEventListener('pointermove', move, { passive: true });
  addEventListener('pointerdown', move, { passive: true });

  function stepTrail(now, t) {
    tc.globalCompositeOperation = 'source-over';
    tc.fillStyle = 'rgba(0,0,0,.03)'; tc.fillRect(0, 0, trail.width, trail.height);
    // pilota automatico: se nessuno muove il mouse, la torcia gira da sola sul centro del film
    if (now - torch.last > 2600) {
      if (now - torch.last < 2700) { torch.px = null; torch.py = null; }
      const s = t * .32;
      const g = giro?.(t, W, H, lastShot, video.currentTime % film.dur - film.cuts[Math.max(0, lastShot)]);
      const x = g ? g[0] : W * (.5 + .26 * Math.sin(s * 1.3) + .06 * Math.sin(s * 3.1));
      const y = g ? g[1] : H * (.52 + .18 * Math.sin(s * 1.9 + 1.2));
      if (g && torch.px != null && Math.hypot(x * trail.width / W - torch.px, y * trail.height / H - torch.py) > trail.width * .12) { torch.px = torch.py = null; }          // da un viso all'altro la torcia si spegne e si riaccende, non striscia
      paint(x, y, now, g ? 0 : 8, g?.[2]);
    }
    for (const s of torch.sparks) { s.x += s.vx; s.y += s.vy; s.vy -= .02; s.life -= .022;
      tc.fillStyle = `rgba(255,255,255,${Math.max(0, s.life) * .9})`; tc.beginPath(); tc.arc(s.x, s.y, s.r, 0, Math.PI * 2); tc.fill(); }
    torch.sparks = torch.sparks.filter((s) => s.life > 0);
  }

  const film = (altro || FILM)[matchMedia('(max-aspect-ratio: 1/1)').matches ? 'm' : 'd'];
  video.src = film.src;

  let videoReady = false, introStart = null, lastShot = -1, frameNew = true;
  video.addEventListener('loadeddata', () => { videoReady = true; });
  if ('requestVideoFrameCallback' in video) { const cb = () => { frameNew = true; video.requestVideoFrameCallback(cb); }; video.requestVideoFrameCallback(cb); }

  // anche senza disegnare (scheda in secondo piano) i tagli devono far partire i testi
  function where() {
    const vt = video.currentTime % film.dur;
    let shot = 0; for (let i = 0; i < film.cuts.length; i++) if (vt >= film.cuts[i]) shot = i;
    if (shot !== lastShot) { if (giro) { tc.fillStyle = '#000'; tc.fillRect(0, 0, trail.width, trail.height); torch.px = torch.py = null; } if (lastShot !== -1 || shot > 0) onCut?.(shot); lastShot = shot; }
    return { shot, inShot: vt - film.cuts[shot] };
  }
  video.addEventListener('timeupdate', where);

  const draw = (prog, fbo, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, w, h); gl.useProgram(prog.p); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
  const state = { introDone: false, scroll: 0, pause: false, burn: 0, card: [0, 0, 0, 0], cardOn: 0, fit: null };   // fit: [centro x, centro y, larghezza] del pezzo di film che resta nella finestra, da 0 a 1, più quanto (0–1)

  function frame(now) {
    requestAnimationFrame(frame);
    if (!videoReady || !video.videoWidth || !W || state.pause) return;   // pause: il film è coperto dalla striscia
    if (introStart == null) introStart = now;
    const t = now / 1000;

    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    if (frameNew) { bind(0, tVideo); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video); frameNew = !('requestVideoFrameCallback' in video); }
    stepTrail(now, t);
    bind(3, tTrail); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, trail);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

    // in che inquadratura siamo, e da quanto
    const { shot, inShot } = where();
    const step = reduce ? 2 : inShot < STEP_1 ? 0 : inShot < STEP_2 ? 1 : 2;
    const redF = !reduce && shot > 0 && inShot < RED_FRAME ? 1 : 0;
    const glitch = reduce ? 0 : Math.max(0, 1 - inShot / .16);

    // aspect cover del video sul canvas
    const ca = W / H, va = video.videoWidth / video.videoHeight;
    const cov = ca > va ? [1, va / ca] : [ca / va, 1];

    bind(0, tVideo);
    gl.useProgram(P.down.p); gl.uniform1i(P.down.u.uVideo, 0); gl.uniform2f(P.down.u.uGrid, grid[0], grid[1]); gl.uniform2f(P.down.u.uCover, cov[0], cov[1]);
    draw(P.down, cells.f, cells.w, cells.h);

    gl.useProgram(P.blur.p); bind(1, cells.t); gl.uniform1i(P.blur.u.uTex, 1); gl.uniform2f(P.blur.u.uDir, 1 / grid[0], 0); gl.uniform1f(P.blur.u.uThresh, .55);
    draw(P.blur, blurA.f, blurA.w, blurA.h);
    bind(1, blurA.t); gl.uniform2f(P.blur.u.uDir, 0, 1 / grid[1]); gl.uniform1f(P.blur.u.uThresh, 0);
    draw(P.blur, blurB.f, blurB.w, blurB.h);

    const u = P.main.u; gl.useProgram(P.main.p);
    bind(0, tVideo); bind(1, cells.t); bind(2, blurB.t); bind(3, tTrail);
    gl.uniform1i(u.uVideo, 0); gl.uniform1i(u.uCells, 1); gl.uniform1i(u.uBloom, 2); gl.uniform1i(u.uTrail, 3);
    gl.uniform2f(u.uRes, canvas.width, canvas.height); gl.uniform2f(u.uGrid, grid[0], grid[1]);
    gl.uniform2f(u.uCover, cov[0], cov[1]); gl.uniform2f(u.uTexel, 1 / video.videoWidth, 1 / video.videoHeight);
    gl.uniform1f(u.uScale, dpr); gl.uniform1f(u.uTime, t); gl.uniform1f(u.uStep, step);
    gl.uniform1f(u.uEdgeK, film.edge[shot] ?? 1); gl.uniform1f(u.uRedF, redF); gl.uniform1f(u.uGlitch, glitch);
    const ip = reduce ? 1 : Math.min(1, (now - introStart) / 2400);
    gl.uniform1f(u.uIntro, 1 - Math.pow(1 - ip, 3));
    gl.uniform1f(u.uTorch, 1 - state.scroll);
    gl.uniform1f(u.uBurn, state.burn);
    const cd = state.card;   // [sinistra, alto, destra, basso] in px dello schermo → coordinate GL
    gl.uniform4f(u.uCard, cd[0] * dpr, (H - cd[3]) * dpr, cd[2] * dpr, (H - cd[1]) * dpr); gl.uniform1f(u.uCardOn, state.cardOn);
    const ft = state.fit; gl.uniform1f(u.uFitOn, ft ? 1 : 0);
    if (ft) { const [cx, cy, lw, k] = ft, w = Math.max(cd[2] - cd[0], 1), h = Math.max(cd[3] - cd[1], 1), lh = lw * va / (w / h), m = (a, b) => a + (b - a) * k, X = (x) => (x - .5) / cov[0] + .5, Y = (y) => (y - .5) / cov[1] + .5;
      gl.uniform4f(u.uFit, m(0, X(cx - lw / 2)), m(0, Y(1 - cy - lh / 2)), m(1, X(cx + lw / 2)), m(1, Y(1 - cy + lh / 2))); }
    draw(P.main, null, canvas.width, canvas.height);
  }
  requestAnimationFrame(frame);
  return { film, state, video };
}
