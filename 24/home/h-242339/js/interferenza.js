// Interferenze rosse sui fondi neri: sagome a curve di livello di un rumore che scorre piano, solo a chiazze,
// con bande che ogni tanto scivolano di lato (come un segnale disturbato). Sta sotto i contenuti, sopra il carbone.
// Il mouse piega le linee vicino al cursore. Si spegne quando la pagina vira al rosso (Flames Cup).

const FRAG = `precision mediump float;
uniform vec2 uRes, uMouse; uniform float uTime, uGlitch, uAsp, uCardOn; uniform vec4 uCard;
const vec3 RED = vec3(.690, .149, .118), HOT = vec3(.878, .267, .173);
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1.)), f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= .5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = vec2(uv.x * uAsp, uv.y) * 2.4;
  // bande che scivolano: rare, brevi
  float seed = floor(uTime * 14.);
  float band = floor(gl_FragCoord.y / (14. + 46. * hash(vec2(seed, 3.1))));
  float on = step(1. - uGlitch * .4, hash(vec2(band, seed)));
  p.x += on * (hash(vec2(seed, band)) - .5) * .9;
  // il cursore piega le linee
  vec2 m = vec2(uMouse.x * uAsp, uMouse.y) * 2.4;
  vec2 dm = p - m; float d2 = dot(dm, dm);
  p += dm * .35 * exp(-d2 * 2.2);
  float f = fbm(p * 1.05 + vec2(uTime * .018, uTime * .035));
  float iso = abs(fract(f * 8. - uTime * .06) - .5);
  float line = 1. - smoothstep(.012, .05, iso);
  float patchy = smoothstep(.56, .74, fbm(p * .55 + vec2(-uTime * .025, 9.)));  // solo a chiazze, nette
  float near = exp(-d2 * 1.4);                                                  // vicino al mouse si accende di più
  float a = line * (patchy * .78 + near * .5);
  // righe di scansione dentro le chiazze: sembra un segnale disturbato, non una mappa
  float scan = step(.55, hash(vec2(floor(gl_FragCoord.y / 2.), floor(uTime * 6.)))) * patchy * .07;
  a += scan;
  a += on * (patchy * .55 + .08);                                               // la banda disturbata, più forte
  a *= .72 + .28 * hash(vec2(floor(uTime * 12.), floor(gl_FragCoord.y / 3.)));  // sfarfallio
  // onde attorno alla finestra del video: anelli ondulati che partono dal bordo e si spengono lontano
  if (uCardOn > .001) {
    vec2 cc = (uCard.xy + uCard.zw) * .5, he = (uCard.zw - uCard.xy) * .5;
    vec2 q = abs(gl_FragCoord.xy - cc) - he;
    float sd = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
    float px = uRes.y / 450.;                                                    // misure in proporzione allo schermo
    float wob = (noise(gl_FragCoord.xy / (38. * px) + uTime * .5) - .5) * 26. * px;
    float dd = sd + wob;
    float ring = abs(fract(dd / (13. * px) - uTime * .45) - .5);
    float rl = (1. - smoothstep(.05, .16, ring)) * exp(-max(dd, 0.) / (70. * px)) * step(0., sd);
    float edge = exp(-abs(dd) / (3. * px)) * step(-2. * px, sd);                 // il bordo stesso, acceso
    a += (rl * .85 + edge * .9) * uCardOn;
    near = max(near, (rl + edge) * uCardOn * .8);
  }
  vec3 col = mix(RED, HOT, near * .6 + on * .5) * a;
  gl_FragColor = vec4(col, a);
}`;

export function startInterferenza() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = document.createElement('style');
  // il fondo resta sul body (nel visualizzatore un body trasparente mostra il bianco dell'ospite):
  // la tela sta a z 0 e i contenuti salgono a z 1
  css.textContent = `.interf{position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;opacity:1;transition:opacity .6s}html.red .interf{opacity:0}
  main,footer{position:relative;z-index:1}`;
  document.head.append(css);
  const cv = document.createElement('canvas'); cv.className = 'interf'; cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) { cv.remove(); return; }
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); cv.remove(); return; }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(pr, n);
  const uRes = U('uRes'), uMouse = U('uMouse'), uTime = U('uTime'), uGlitch = U('uGlitch'), uAsp = U('uAsp'), uCard = U('uCard'), uCardOn = U('uCardOn');
  let card = [0, 0, 0, 0], cardOn = 0;

  const SCALE = .5;                                       // metà risoluzione: sono linee morbide, basta
  const size = () => { cv.width = Math.max(2, Math.round(innerWidth * SCALE)); cv.height = Math.max(2, Math.round(innerHeight * SCALE)); gl.viewport(0, 0, cv.width, cv.height); };
  size(); addEventListener('resize', size);

  let mx = .5, my = .5, tx = .5, ty = .5;
  addEventListener('pointermove', (e) => { tx = e.clientX / innerWidth; ty = 1 - e.clientY / innerHeight; }, { passive: true });
  let glitch = 0, nextGlitch = 1500, last = 0;
  function frame(now) {
    if (!reduce) requestAnimationFrame(frame);
    if (now - last < 32) return; last = now;              // ~30 fps
    if (now > nextGlitch) { glitch = 1; nextGlitch = now + 1400 + Math.random() * 2600; }
    glitch *= .82;
    mx += (tx - mx) * .08; my += (ty - my) * .08;
    gl.uniform2f(uRes, cv.width, cv.height); gl.uniform2f(uMouse, mx, my);
    gl.uniform1f(uTime, now / 1000); gl.uniform1f(uGlitch, reduce ? 0 : glitch); gl.uniform1f(uAsp, cv.width / cv.height);
    gl.uniform4f(uCard, card[0] * SCALE, cv.height - card[3] * SCALE, card[2] * SCALE, cv.height - card[1] * SCALE); gl.uniform1f(uCardOn, cardOn);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  requestAnimationFrame(frame);
  // la pagina dice dove sta la finestra del video (px dello schermo: sinistra, alto, destra, basso) e quanto è accesa
  return { card(l, t, r, b, on) { card = [l, t, r, b]; cardOn = on; } };
}
