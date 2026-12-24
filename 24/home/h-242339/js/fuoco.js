// Il filtro Flames per qualsiasi sorgente (video, foto, fotogrammi di una sequenza): B/N contrastato, contorni rossi
// che sfarfallano come brace, grana. In più, rispetto a filtro.js:
//   · torcia: sotto il cursore (o il dito) tornano i colori veri, con un bordo di brace (Hover Ink);
//   · colore: un valore 0–1 che riporta i colori su tutta l'immagine (le porte della home, l'hover);
//   · fetta: disegna solo una parte della sorgente, così un video diviso in più pannelli resta un solo film (Waitlist Hero).
//
//   const f = fuoco(canvas, sorgente, { torch: true, crop: [x, y, w, h] in 0–1, colore: 0 });
//   f.set(sorgente) cambia sorgente · f.colore = 0.5 · f.draw() ridisegna subito.

const FRAG = `precision highp float;
uniform sampler2D uSrc; uniform vec2 uTexel, uCover; uniform vec4 uCrop; uniform float uTime, uScale, uColore, uEdge;
uniform vec3 uTorch; uniform vec2 uRes; uniform float uAlpha;
varying vec2 v;
const vec3 RED = vec3(.690, .149, .118);
const vec3 EMBER = vec3(1., .42, .16);
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float luma(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
float L(vec2 uv){ return luma(texture2D(uSrc, uv).rgb); }
void main(){
  vec2 uv = uCrop.xy + ((v - .5) * uCover + .5) * uCrop.zw;
  vec3 c = texture2D(uSrc, uv).rgb;
  vec2 o = uTexel * 1.3;
  float tl = L(uv + vec2(-o.x, o.y)), tc = L(uv + vec2(0., o.y)), tr = L(uv + vec2(o.x, o.y));
  float ml = L(uv + vec2(-o.x, 0.)), mr = L(uv + vec2(o.x, 0.));
  float bl = L(uv + vec2(-o.x, -o.y)), bc = L(uv + vec2(0., -o.y)), br = L(uv + vec2(o.x, -o.y));
  float gx = (tr + 2. * mr + br) - (tl + 2. * ml + bl), gy = (tl + 2. * tc + tr) - (bl + 2. * bc + br);
  vec2 p = gl_FragCoord.xy / uScale;
  float e = smoothstep(.22, .62, length(vec2(gx, gy))) * uEdge;
  e *= .78 + .44 * hash(floor(p / 6.) + floor(uTime * 12.) * .37);
  float bw = pow(smoothstep(.03, .78, luma(c)), .95);
  vec3 col = max(vec3(bw), RED * e * 1.3);
  // torcia: cerchio morbido che riporta il colore, con un anello di brace che sfarfalla
  float d = distance(gl_FragCoord.xy, uTorch.xy);
  float wob = (hash(floor(gl_FragCoord.xy / 4.) + floor(uTime * 16.)) - .5) * uTorch.z * .12;
  float t = 1. - smoothstep(uTorch.z * .55, uTorch.z + wob, d);
  float ring = smoothstep(uTorch.z * .7, uTorch.z, d + wob) * (1. - smoothstep(uTorch.z, uTorch.z * 1.12, d + wob));
  float k = max(uColore, t);
  col = mix(col, c, k);
  col = mix(col, EMBER, ring * .85 * step(.5, uTorch.z / max(uTorch.z, 1.)));
  col += (hash(p + fract(uTime * 24.) * 91.) - .5) * .07;
  vec2 q = v - .5; col *= 1. - dot(q, q) * .35;
  gl_FragColor = vec4(col * uAlpha, uAlpha);
}`;

const coarse = matchMedia('(pointer: coarse)').matches;

export function fuoco(canvas, src, o = {}) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: false });
  if (!gl) return null;
  const sh = (ty, s) => { const x = gl.createShader(ty); gl.shaderSource(x, s); gl.compileShader(x); return x; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a; varying vec2 v; void main(){ v = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); return null; }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
  const U = (n) => gl.getUniformLocation(pr, n);
  const u = { texel: U('uTexel'), cover: U('uCover'), crop: U('uCrop'), time: U('uTime'), scale: U('uScale'), colore: U('uColore'), edge: U('uEdge'), torch: U('uTorch'), res: U('uRes'), alpha: U('uAlpha') };
  gl.uniform1f(U('uAlpha'), 1);

  const api = { colore: o.colore || 0, edge: o.edge ?? 1, crop: o.crop || [0, 0, 1, 1], src, visible: false, dirty: true };
  const isVideo = (s) => s instanceof HTMLVideoElement;
  const size = (s) => isVideo(s) ? [s.videoWidth, s.videoHeight] : [s.naturalWidth || s.width, s.naturalHeight || s.height];
  const ready = (s) => s && (isVideo(s) ? s.readyState >= 2 : (s.complete !== false && size(s)[0] > 0));
  let uploaded = null;

  // torcia: segue il puntatore con un po' d'inerzia, il raggio cresce quando entri e si spegne quando esci
  const torch = { x: -999, y: -999, tx: -999, ty: -999, r: 0, rt: 0 };
  if (o.torch) {
    const host = o.torchHost || canvas;
    const move = (e) => { const b = canvas.getBoundingClientRect(); torch.tx = e.clientX - b.left; torch.ty = e.clientY - b.top; torch.rt = o.radius || Math.min(260, Math.max(150, b.width * .14)); if (torch.x < -500) { torch.x = torch.tx; torch.y = torch.ty; } };
    host.addEventListener('pointermove', move, { passive: true });
    host.addEventListener('pointerdown', move, { passive: true });
    host.addEventListener('pointerleave', () => { torch.rt = 0; });
    if (coarse) host.addEventListener('pointerup', () => setTimeout(() => { torch.rt = 0; }, 900));
  }

  new IntersectionObserver((es) => es.forEach((e) => {
    api.visible = e.isIntersecting;
    if (isVideo(api.src)) { if (api.visible && o.play !== false) api.src.play().catch(() => {}); else if (!o.keepPlaying) api.src.pause(); }
  }), { rootMargin: '15% 0px' }).observe(canvas);

  api.set = (s) => { api.src = s; api.dirty = true; uploaded = null; };
  api.draw = (now = performance.now()) => {
    const s = api.src;
    if (!ready(s)) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.5), W = canvas.clientWidth, H = canvas.clientHeight;
    if (!W || !H) return;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (isVideo(s) || uploaded !== s) {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); uploaded = s; } catch { return; }
    }
    const [sw, sh2] = size(s), cw = sw * api.crop[2], ch = sh2 * api.crop[3];
    const ca = W / H, va = cw / ch;
    const cov = ca > va ? [1, va / ca] : [ca / va, 1];
    gl.uniform2f(u.texel, 1 / sw, 1 / sh2); gl.uniform2f(u.cover, cov[0], cov[1]);
    // la fetta in coordinate della texture (y capovolta)
    gl.uniform4f(u.crop, api.crop[0], 1 - api.crop[1] - api.crop[3], api.crop[2], api.crop[3]);
    gl.uniform1f(u.time, now / 1000); gl.uniform1f(u.scale, dpr); gl.uniform1f(u.colore, api.colore); gl.uniform1f(u.edge, api.edge);
    gl.uniform2f(u.res, canvas.width, canvas.height);
    gl.uniform3f(u.torch, torch.x * dpr, (H - torch.y) * dpr, torch.r * dpr);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!api.visible) return;
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    torch.x += (torch.tx - torch.x) * (1 - Math.exp(-dt * 9)); torch.y += (torch.ty - torch.y) * (1 - Math.exp(-dt * 9));
    torch.r += (torch.rt - torch.r) * (1 - Math.exp(-dt * 6));
    if (o.manual) return;            // chi lo usa decide quando disegnare (sequenze legate allo scroll)
    api.draw(now);
  }
  requestAnimationFrame(frame);
  return api;
}

// Più immagini in un solo canvas (un solo contesto WebGL): ogni voce ha la sua sorgente, il suo rettangolo in px CSS
// dentro il canvas e il suo colore 0–1. Serve alle porte della home e agli anni delle Edizioni.
//   const m = fuocoMulti(canvas); m.items = [{ src, rect: [x, y, w, h], colore: 0, crop }]; m.draw();
export function fuocoMulti(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const sh = (ty, s) => { const x = gl.createShader(ty); gl.shaderSource(x, s); gl.compileShader(x); return x; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a; varying vec2 v; void main(){ v = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(pr, n);
  const u = { texel: U('uTexel'), cover: U('uCover'), crop: U('uCrop'), time: U('uTime'), scale: U('uScale'), colore: U('uColore'), edge: U('uEdge'), torch: U('uTorch'), res: U('uRes'), alpha: U('uAlpha') };
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const texs = new Map();
  const texFor = (img) => {
    let t = texs.get(img); if (t) return t;
    if (!(img.complete && img.naturalWidth)) return null;
    t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    texs.set(img, t); return t;
  };
  const api = { items: [], torch: [-999, -999, 0] };
  api.draw = (now = performance.now()) => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5), W = canvas.clientWidth, H = canvas.clientHeight;
    if (!W || !H) return;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST);
    for (const it of api.items) {
      const t = texFor(it.src); if (!t) continue;
      let [x, y, w, h] = it.rect; if (w < 1 || h < 1 || x > W || y > H || x + w < 0 || y + h < 0) continue;
      const px = Math.round(x * dpr), py = Math.round((H - y - h) * dpr), pw = Math.round(w * dpr), ph = Math.round(h * dpr);
      gl.viewport(px, py, pw, ph); gl.scissor(px, py, pw, ph);
      gl.bindTexture(gl.TEXTURE_2D, t);
      const crop = it.crop || [0, 0, 1, 1], sw = it.src.naturalWidth, sh2 = it.src.naturalHeight;
      const ca = w / h, va = (sw * crop[2]) / (sh2 * crop[3]);
      const cov = ca > va ? [1, va / ca] : [ca / va, 1];
      gl.uniform2f(u.texel, 1 / sw, 1 / sh2); gl.uniform2f(u.cover, cov[0] * (it.zoom || 1), cov[1] * (it.zoom || 1));
      gl.uniform4f(u.crop, crop[0], 1 - crop[1] - crop[3], crop[2], crop[3]);
      gl.uniform1f(u.time, now / 1000); gl.uniform1f(u.scale, dpr); gl.uniform1f(u.colore, it.colore || 0); gl.uniform1f(u.edge, it.edge ?? 1);
      gl.uniform2f(u.res, pw, ph); gl.uniform1f(u.alpha, it.alpha ?? 1);
      // gl_FragCoord è in pixel del canvas intero, quindi la torcia resta in coordinate del canvas
      gl.uniform3f(u.torch, api.torch[0] * dpr, (H - api.torch[1]) * dpr, api.torch[2] * dpr);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  };
  return api;
}
