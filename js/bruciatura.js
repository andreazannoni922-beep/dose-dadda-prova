// Passaggio fra le pagine: quando si apre una pagina, un velo carbone brucia via dal centro dei rumori con il bordo di brace;
// quando si clicca un link verso un'altra pagina del sito, il fuoco richiude lo schermo e poi si cambia pagina.

const FRAG = `precision mediump float;
uniform vec2 uRes; uniform float uTh, uTime;
const vec3 CARB = vec3(.055, .043, .039), RED = vec3(.690, .149, .118);
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1.)), f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.07 + 13.7; a *= .5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = vec2(uv.x * uRes.x / uRes.y, uv.y) * 2.2;
  float f = fbm(p + vec2(0., -uTime * .3)) * .9 + noise(p * 10. + uTime * 2.) * .1;
  float th = uTh;
  float cover = smoothstep(th - .015, th + .015, f);                      // 1 = ancora coperto
  float rim = smoothstep(th - .05, th, f) * (1. - smoothstep(th, th + .03, f));
  float charz = smoothstep(th, th + .08, f) * (1. - smoothstep(th + .08, th + .2, f));
  vec3 col = CARB + RED * .12 * step(.5, fract(f * 9.)) * (1. - charz);    // il velo ha le sue onde rosse
  col *= 1. - charz * .4;
  vec3 fire = mix(RED * 1.4, vec3(1., .45, .12), rim);
  float a = max(cover, rim);
  col = mix(col, fire * 1.3, rim);
  float spark = step(.993, hash(floor(gl_FragCoord.xy / 3.) + floor(uTime * 20.))) * smoothstep(th - .15, th, f) * (1. - cover);
  col += vec3(1., .6, .25) * spark; a = max(a, spark);
  gl_FragColor = vec4(col * a, a);
}`;

export function startBruciatura() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:60;pointer-events:none;background:#0e0b0a';
  document.documentElement.append(cv);
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true });
  if (!gl || reduce) { cv.remove(); return; }
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return; }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(pr, 'uRes'), uTh = gl.getUniformLocation(pr, 'uTh'), uTime = gl.getUniformLocation(pr, 'uTime');
  const size = () => { cv.width = Math.round(innerWidth * .6); cv.height = Math.round(innerHeight * .6); gl.viewport(0, 0, cv.width, cv.height); };
  size(); addEventListener('resize', size);

  // th: -0.05 = tutto coperto, 1.05 = tutto scoperto (il rumore sta fra 0 e 1)
  function run(from, to, ms, done) {
    cv.style.display = 'block';
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      gl.uniform2f(uRes, cv.width, cv.height); gl.uniform1f(uTime, now / 1000); gl.uniform1f(uTh, from + (to - from) * e);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      cv.style.background = 'transparent';
      if (k < 1) requestAnimationFrame(step); else done?.();
    };
    requestAnimationFrame(step);
  }
  // niente velo all'apertura (Andrea, 31/10: "leva il preloader"): la pagina si vede subito.
  // Il fuoco resta solo quando si clicca un link verso un'altra pagina.
  const hide = () => { cv.style.display = 'none'; cv.style.background = 'transparent'; };
  hide();
  addEventListener('pageshow', hide);

  // i link verso altre pagine del sito chiudono lo schermo nel fuoco prima di partire
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const url = new URL(a.getAttribute('href'), location.href);
    if (url.origin !== location.origin || !/\.html$|\/$|^\/[a-z0-9-]+$/.test(url.pathname)) return;
    if (url.pathname === location.pathname) return;                      // stesso documento: niente bruciatura
    e.preventDefault();
    run(1.05, -.05, 600, () => { location.href = url.href; });
  });
}
