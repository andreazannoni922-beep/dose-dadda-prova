// Il filtro Flames per qualsiasi video della pagina (blocco 25.000, footer): B/N contrastato, contorni rossi che
// sfarfallano come brace, grana. È la versione leggera dello shader dell'hero, senza tagli né torcia.

const FRAG = `precision highp float;
uniform sampler2D uVideo; uniform vec2 uRes, uTexel, uCover; uniform float uTime, uScale;
varying vec2 v;
const vec3 RED = vec3(.690, .149, .118);
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float luma(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
float L(vec2 uv){ return luma(texture2D(uVideo, uv).rgb); }
void main(){
  vec2 uv = (v - .5) * uCover + .5;
  vec3 c = texture2D(uVideo, uv).rgb;
  vec2 o = uTexel * 1.3;
  float tl = L(uv + vec2(-o.x, o.y)), tc = L(uv + vec2(0., o.y)), tr = L(uv + vec2(o.x, o.y));
  float ml = L(uv + vec2(-o.x, 0.)), mr = L(uv + vec2(o.x, 0.));
  float bl = L(uv + vec2(-o.x, -o.y)), bc = L(uv + vec2(0., -o.y)), br = L(uv + vec2(o.x, -o.y));
  float gx = (tr + 2. * mr + br) - (tl + 2. * ml + bl), gy = (tl + 2. * tc + tr) - (bl + 2. * bc + br);
  vec2 p = gl_FragCoord.xy / uScale;
  float e = smoothstep(.22, .62, length(vec2(gx, gy)));
  e *= .78 + .44 * hash(floor(p / 6.) + floor(uTime * 12.) * .37);
  float bw = pow(smoothstep(.03, .78, luma(c)), .95);
  vec3 col = max(vec3(bw), RED * e * 1.3);
  col += (hash(p + fract(uTime * 24.) * 91.) - .5) * .07;
  vec2 q = v - .5; col *= 1. - dot(q, q) * .35;
  gl_FragColor = vec4(col, 1.);
}`;

export function filtroFlames(canvas, video) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a; varying vec2 v; void main(){ v = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); return null; }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
  const U = (n) => gl.getUniformLocation(pr, n);
  const uRes = U('uRes'), uTexel = U('uTexel'), uCover = U('uCover'), uTime = U('uTime'), uScale = U('uScale');
  let visible = false;
  new IntersectionObserver((es) => es.forEach((e) => { visible = e.isIntersecting; if (visible) video.play().catch(() => {}); else video.pause(); }), { rootMargin: '20% 0px' }).observe(canvas);
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible || video.readyState < 2) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.5), W = canvas.clientWidth, H = canvas.clientHeight;
    if (!W || !H) return;
    if (canvas.width !== Math.round(W * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
    const ca = W / H, va = video.videoWidth / video.videoHeight;
    const cov = ca > va ? [1, va / ca] : [ca / va, 1];
    gl.uniform2f(uRes, canvas.width, canvas.height); gl.uniform2f(uTexel, 1 / video.videoWidth, 1 / video.videoHeight);
    gl.uniform2f(uCover, cov[0], cov[1]); gl.uniform1f(uTime, now / 1000); gl.uniform1f(uScale, dpr);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  requestAnimationFrame(frame);
  return gl;
}
