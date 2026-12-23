// Gli oggetti della storia: ognuno è una funzione di distanza disegnata dal vivo, e passare da uno all'altro è mescolare due funzioni.
// Tecnica di "Kilo" (Profitize Build): marcia dei raggi, lacca lucida, studio fotografico solo nel riflesso, sfera a metà strada quando la forma cambia.
import * as THREE from 'three';

export const FORME = { biglietto: 0, palla: 1, coppia: 2, torcia: 3, ufo: 4 };
const V = `out vec2 vP; uniform vec2 uMezzo; in vec3 position; in vec2 uv; void main() { vP = (uv * 2. - 1.) * uMezzo; gl_Position = vec4(position.xy * 2., 0., 1.); }`;
const F = `precision highp float; precision highp int;
in vec2 vP; out vec4 esce;
uniform int uA, uB, uPassi; uniform float uK, uT, uPx, uLuce, uOmbra; uniform vec2 uSep; uniform vec3 uFondo; uniform mat3 uR, uR1, uR2;
const float PH = 1.618034, CAM = 5.4;
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float rbox(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float cil(float r, float x, float R, float h, float s) { vec2 d = vec2(r - R, abs(x) - h) + s; return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - s; }
float rumore(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 a = vec4(0., 57., 113., 170.) + dot(i, vec3(1., 57., 113.)); a = mix(fract(sin(a) * 43758.5453), fract(sin(a + 1.) * 43758.5453), f.x); vec2 b = mix(a.xz, a.yw, f.y); return mix(b.x, b.y, f.z); }

// pallone: 12 pentagoni e 20 esagoni. x = quanto si è dentro a un pentagono, y = distanza dalla cucitura
vec2 facce(vec3 n) { vec3 a = abs(n); float p5 = max(max(dot(a, vec3(0., 1., PH)), dot(a, vec3(1., PH, 0.))), dot(a, vec3(PH, 0., 1.))) / 1.902113 / 2.32744;
  float i = 1. / PH, s = 1.7320508 * 2.26728, m = -1., q = -1., h; 
  h = dot(a, vec3(1.)) / s; m = h; h = dot(a, vec3(i, 0., PH)) / s; q = max(q, min(m, h)); m = max(m, h); h = dot(a, vec3(PH, i, 0.)) / s; q = max(q, min(m, h)); m = max(m, h); h = dot(a, vec3(0., PH, i)) / s; q = max(q, min(m, h)); m = max(m, h);
  h = dot(a, vec3(-i, 0., PH)) / s; q = max(q, min(m, h)); m = max(m, h); h = dot(a, vec3(PH, -i, 0.)) / s; q = max(q, min(m, h)); m = max(m, h); h = dot(a, vec3(0., PH, -i)) / s; q = max(q, min(m, h)); m = max(m, h);
  return vec2(p5 - m, p5 > m ? p5 - m : m - max(q, p5)); }
float palla(vec3 p) { float l = length(p), d = l - .93; if (d > .08) return d; vec2 f = facce(p / l); return d + .021 * (1. - smoothstep(0., .011, f.y)) - .012 * smoothstep(0., .05, f.y); }

float telefono(vec3 p) { vec2 q = abs(p.xy) - vec2(.44, .88) + .13; float d2 = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .13; vec2 w = vec2(d2, abs(p.z) - .052) + .02; float d = min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .02;
  d = min(d, rbox(p - vec3(-.2, .62, -.075), vec3(.17, .17, .025), .05)); d = min(d, rbox(p - vec3(.445, .3, 0.), vec3(.012, .13, .02), .01)); return d; }
float scatola(vec3 p) { float d = rbox(p, vec3(.68, .5, .56), .022); if (d > .05) return d; float nastro = step(abs(p.z), .115) * step(-.12, p.y); d -= .008 * nastro * smoothstep(.115, .108, abs(p.z)); return d + .014 * smoothstep(.012, .0, abs(p.z)) * step(.4, p.y) * (1. - nastro) + .012 * smoothstep(.012, 0., abs(abs(p.x) - .672)) * 0.; }
float coppia(vec3 p) { return min(telefono(uR1 * (p + vec3(uSep, 0.))), scatola(uR2 * (p - vec3(uSep, 0.)))); }

float torcia(vec3 p) { float r = length(p.yz), a = atan(p.z, p.y), x = p.x;
  float z = smoothstep(.27, .25, abs(x + .42)), g = abs(fract((a * 2.864789 + x * 13.)) - .5) + abs(fract((a * 2.864789 - x * 13.)) - .5);
  float d = cil(r, x + .32, .168 + z * .012 * smoothstep(.2, .7, g), .52, .02);
  d = min(d, cil(r, x + .87, .188, .055, .02)); d = min(d, cil(r, x + .1, .185, .03, .01));
  float t = clamp((x - .16) / .34, 0., 1.), co = (r - mix(.168, .335, t * t * (3. - 2. * t))) * .86; d = min(d, max(co, abs(x - .33) - .18));
  float te = cil(r, x - .66, .352 - .014 * smoothstep(.55, .95, cos(a * 9.)), .175, .022); te = max(te, -cil(r, x - .86, .292, .1, .01)); d = min(d, te); d = min(d, cil(r, x - .7, .295, .055, .004));
  return min(d, rbox(p - vec3(.02, .178, 0.), vec3(.055, .022, .04), .016)); }

float gobba(float r) { float a = sqrt(max(2.89 - r * r, 0.)) - 1.4378, b = r < .47 ? .13 + .47 * sqrt(1. - r * r / .2209) : 0.; return max(a, b); }
float ufo(vec3 p) { float r = length(p.xz), a = atan(p.z, p.x), su = length(p + vec3(0., 1.4378, 0.)) - 1.7, giu = length(p - vec3(0., 1.02, 0.)) - 1.365, d = -smin(-su, -giu, .1);
  vec3 q = (p - vec3(0., .13, 0.)) / vec3(.47); float cu = (length(q) - 1.) * .47; d = smin(d, cu, .09);
  float on = cos(a * 34.), bo = cil(r, p.y + .005 - .012 * on, .965 + .012 * on, .034, .03); d = smin(d, bo, .07); if (d > .09) return d;
  for (int j = 0; j < 4; j++) { float R = j == 0 ? .13 : j == 1 ? .29 : j == 2 ? .60 : .77, n = j == 0 ? 4. : j == 1 ? 8. : j == 2 ? 14. : 18., s = 6.2831853 / n, id = floor(a / s + .5 + float(j) * .37), fa = (id - float(j) * .37) * s, h = fract(sin(id * 12.9 + float(j) * 78.2) * 43758.5), Rj = R + (h - .5) * .07; if (h < .12) continue;
    float c = cos(fa), e = sin(fa); vec3 v = vec3(p.x * c + p.z * e - Rj, p.y - gobba(Rj) - .004, -p.x * e + p.z * c); float ro = (h - .5) * 2.4, cr = cos(ro), sr = sin(ro); v.xz = mat2(cr, -sr, sr, cr) * v.xz; float pend = j == 1 ? .78 : j == 0 ? .28 : .42; v.y += v.x * pend * cr; v /= vec3(.043, .019, .025); float l = length(v); d = min(d, (l - 1.) * .019 * 1.1); }
  return d; }
float biglietto(vec3 p) { float d = rbox(p, vec3(.95, .534, .008), .006); return max(d, .026 - length(vec2(p.x, abs(p.y) - .534))); }

float forma(int i, vec3 p) { if (i == 2) return coppia(p); vec3 q = uR * p; return i == 0 ? biglietto(q) : i == 1 ? palla(q) : i == 3 ? torcia(q) : ufo(q); }
float mappa(vec3 p) { if (uK <= 0.) return forma(uA, p); if (uK >= 1.) return forma(uB, p);
  float d = mix(forma(uA, p), forma(uB, p), uK), m = 4. * uK * (1. - uK), s = smin(length(p - vec3(uSep, 0.)), length(p + vec3(uSep, 0.)), .4) - .6;
  return mix(d, s, m * .8) + m * .03 * sin(p.x * 6. + uT * 8.) * sin(p.y * 5. - uT * 6.) * sin(p.z * 5. + uT * 5.); }

struct Pelle { vec3 c; float r, m; vec3 e; };             // colore, ruvidità, metallo, luce propria
const vec3 AV = vec3(.80, .74, .67), NE = vec3(.013, .011, .010);
Pelle pelle(int i, vec3 p) {
  if (i == 2) { vec3 a = uR1 * (p + vec3(uSep, 0.)), b = uR2 * (p - vec3(uSep, 0.)); if (telefono(a) < scatola(b)) {
      vec2 q = abs(a.xy) - vec2(.405, .845) + .1; float d2 = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .1; if (a.z < .04 || d2 > 0.) return Pelle(a.z < -.09 ? NE : AV, .16, 0., vec3(0.));
      vec2 u = a.xy - vec2(.0, .06); float tr = max(-u.x - .1, dot(vec2(abs(u.y), u.x), vec2(.8, .6)) - .12) - .035, li = max(abs(a.y + .62) - .012, abs(a.x) - .3), fa = max(li, a.x - .04), pt = length(a.xy - vec2(.04, -.62)) - .032;
      vec3 e = vec3(.92, .86, .78) * smoothstep(.006, -.006, tr) + vec3(.3) * smoothstep(.004, -.004, li); e = mix(e, vec3(.85, .06, .03), smoothstep(.004, -.004, min(fa, pt))); return Pelle(NE, .05, 0., e * uLuce); }
    float na = step(abs(b.z), .115) * step(-.12, b.y); return Pelle(na > .5 ? vec3(.62, .47, .30) : vec3(.36, .205, .098) * (.9 + .1 * rumore(b * vec3(3., 40., 3.))), na > .5 ? .5 : .95, 0., vec3(.030, .014, .005) * uLuce); }
  vec3 q = uR * p;
  if (i == 0) return Pelle(AV, .35, 0., vec3(0.));
  if (i == 1) { vec2 f = facce(normalize(q)); float n = smoothstep(-.0015, .0015, f.x); vec3 c = mix(AV * (.93 + .07 * rumore(q * 9.)), NE, n); return Pelle(mix(vec3(.05, .04, .035), c, smoothstep(.002, .008, f.y)), mix(.2, .14, n), 0., vec3(0.)); }
  if (i == 3) { float r = length(q.yz); if (q.x > .71 && r < .293 && q.x < .79) { float l = r / .29; return Pelle(vec3(.5), .1, 0., vec3(1., .86, .62) * uLuce * (2.4 - 1.5 * l * l + 3. * exp(-l * l * 9.))); }
    bool me = abs(q.x + .1) < .035 || abs(q.x - .5) < .02 || (abs(q.x - .02) < .06 && q.y > .19) || q.x > .815; if (me) return Pelle(vec3(.62, .57, .52), .2, 1., vec3(0.)); return Pelle(NE * 1.3, .22, 0., vec3(0.)); }
  float r = length(q.xz), a = atan(q.z, q.x), n = rumore(q * 7.) * .6 + rumore(q * 19.) * .4, h = r < .99 ? gobba(r) : 0.; bool seme = q.y > .06 && q.y > h + .0065 - (r > .4 && r < .5 ? .08 : 0.) * 0. && ufoSeme(q);
  if (seme) return Pelle(vec3(.86, .72, .48), .3, 0., vec3(0.));
  vec3 cr = mix(vec3(.60, .27, .075), vec3(.30, .075, .012), smoothstep(-.02, .5, q.y + (n - .5) * .2)); cr = mix(cr, vec3(.70, .37, .13), smoothstep(.1, .0, abs(q.y)) * smoothstep(.8, .97, r) * .8); cr = mix(cr, cr * .55, smoothstep(.72, .9, n) * step(0., q.y));
  float s = 6.2831853 / 16., g = (fract(a / s) - .5) * s * .8; float lu = length(vec2(g, (q.y + .115) * 1.15)); vec3 e = vec3(1., .72, .36) * uLuce * 3. * smoothstep(.044, .030, lu) * step(.6, r) * step(q.y, 0.);
  return Pelle(cr, .2, 0., e); }

vec3 studio(vec3 d) { vec3 c = mix(uFondo * .22, uFondo * .95 + .012, smoothstep(-.7, .7, d.y)); vec3 bi = vec3(1., .965, .91);
  c += bi * 1.5 * smoothstep(.58, .86, d.y);
  if (d.z > .02) { vec2 w = d.xy / d.z - vec2(-.95, .72); vec2 k = smoothstep(vec2(.46, .56), vec2(.41, .51), abs(w)); c += bi * 3.1 * k.x * k.y; }
  c += bi * 2.1 * smoothstep(.10, .03, abs(d.x - .9)) * smoothstep(.75, .45, abs(d.y)) + bi * 1.1 * smoothstep(.09, .03, abs(d.x + .95)) * smoothstep(.7, .4, abs(d.y));
  if (d.z < 0.) c += bi * 2.2 * smoothstep(.22, .1, abs(d.x - .62)) * smoothstep(.9, .5, abs(d.y - .1)) + bi * 1.8 * smoothstep(.2, .1, abs(d.x + .6)) * smoothstep(.9, .5, abs(d.y)); return c; }
vec3 normale(vec3 p, float e) { vec2 k = vec2(1., -1.) * e; return normalize(k.xyy * mappa(p + k.xyy) + k.yyx * mappa(p + k.yyx) + k.yxy * mappa(p + k.yxy) + k.xxx * mappa(p + k.xxx)); }
vec3 srgb(vec3 c) { c = max(c, 0.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
void main() {
  vec3 ro = vec3(0., 0., CAM), rd = normalize(vec3(vP, -CAM)); float px = uPx / CAM, pz = (uK > 0. && uK < 1.) ? .72 : .9;
  vec2 lim = uSep + 1.16; float t = CAM - 1.35, fine = CAM + 1.5, mi = 1e3, tm = t; bool dentro = false;
  if (abs(vP.x) < abs(uSep.x) + 1.24 && abs(vP.y) < abs(uSep.y) + 1.24) for (int i = 0; i < uPassi; i++) { float d = mappa(ro + rd * t), q = d / (px * t); if (q < mi) { mi = q; tm = t; } if (q < .35) { dentro = true; tm = t; break; } t += d * pz; if (t > fine) break; }
  float cop = dentro ? 1. : clamp(1.35 - mi, 0., 1.); vec4 o = vec4(0.);
  if (cop > .003) { vec3 p = ro + rd * tm, n = normale(p, max(.0012, px * tm * .7)), v = -rd, r = reflect(rd, n);
    Pelle a = pelle(uA, p); if (uK > 0.) { Pelle b = pelle(uB, p); float k = smoothstep(.2, .8, uK); a = Pelle(mix(a.c, b.c, k), mix(a.r, b.r, k), mix(a.m, b.m, k), mix(a.e, b.e, k)); }
    float oc = 0., pe = 1.; for (int i = 1; i < 5; i++) { float h = .035 * float(i * i) * .8; oc += (h - mappa(p + n * h)) * pe; pe *= .62; } float ao = clamp(1. - 1.5 * oc, 0., 1.);
    vec3 L = normalize(vec3(-.55, .75, .62)); float om = 1., s = .05; for (int i = 0; i < 9; i++) { float d = mappa(p + n * .01 + L * s); om = min(om, 9. * d / s); s += clamp(d, .05, .22); if (om < .02) break; } om = clamp(om, 0., 1.);
    float nl = max(dot(n, L), 0.), nv = max(dot(n, v), 0.), fr = mix(.045, .62, pow(1. - nv, 5.));
    vec3 cielo = mix(uFondo * .55 + .03, vec3(.62, .59, .55), .5 + .5 * n.y), dif = a.c * (cielo * ao + vec3(1.55, 1.46, 1.33) * nl * om);
    vec3 rif = studio(r); if (a.r > .15) rif = mix(rif, (studio(normalize(r + vec3(.09, .05, 0.))) + studio(normalize(r - vec3(.09, .05, 0.))) + studio(normalize(r + vec3(-.05, .09, 0.))) + studio(normalize(r + vec3(.05, -.09, 0.)))) * .25, clamp((a.r - .1) * 5., 0., 1.));
    rif *= mix(.35, 1., ao) ; vec3 c = mix(dif + rif * fr * (1. - a.r * .8), rif * a.c * 1.25, a.m) + a.e; c = c / (1. + max(max(c.r, c.g), c.b) * .18) * 1.1; o = vec4(srgb(c) * cop, cop); }
  if (uOmbra > 0. && o.a < 1.) { float s = 0.; for (int i = 0; i < 2; i++) { vec2 c = (i == 0 ? uSep : -uSep) + vec2(0., -1.12); vec2 q = (vP - c) / vec2(1.05, .13); s = max(s, exp(-dot(q, q) * 1.6)); } o.a += (1. - o.a) * s * uOmbra * smoothstep(uMezzo_y(), uMezzo_y() - .14, abs(vP.y)) * smoothstep(1.26 + abs(uSep.x), .62 + abs(uSep.x), abs(vP.x)); }
  esce = o; }`;

const frag = F.replace('float biglietto(vec3 p)', `bool ufoSeme(vec3 p) { float a = atan(p.z, p.x); for (int j = 0; j < 4; j++) { float R = j == 0 ? .13 : j == 1 ? .29 : j == 2 ? .60 : .77, n = j == 0 ? 4. : j == 1 ? 8. : j == 2 ? 14. : 18., s = 6.2831853 / n, id = floor(a / s + .5 + float(j) * .37), fa = (id - float(j) * .37) * s, h = fract(sin(id * 12.9 + float(j) * 78.2) * 43758.5), Rj = R + (h - .5) * .07; if (h < .12) continue; float c = cos(fa), e = sin(fa); vec2 v = vec2(p.x * c + p.z * e - Rj, -p.x * e + p.z * c); float ro = (h - .5) * 2.4, cr = cos(ro), sr = sin(ro); v = mat2(cr, -sr, sr, cr) * v; v.x *= j == 1 ? 1.25 : 1.06; if (length(v / vec2(.041, .0235)) < 1.) return true; } return false; }\nfloat biglietto(vec3 p)`).replaceAll('uMezzo_y()', 'uAlto').replace('uniform vec2 uSep;', 'uniform vec2 uSep; uniform float uAlto;');

export function creaOggetti(renderer, { piccolo }) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, generateMipmaps: false }), cam = new THREE.Camera(), sc = new THREE.Scene();
  const u = Object.fromEntries(Object.entries({ uMezzo: new THREE.Vector2(1.3, 1.3), uAlto: 1.3, uA: 0, uB: 1, uK: 0, uT: 0, uPx: .01, uLuce: 1, uOmbra: .3, uPassi: piccolo ? 64 : 88, uSep: new THREE.Vector2(), uFondo: new THREE.Color(), uR: new THREE.Matrix3(), uR1: new THREE.Matrix3(), uR2: new THREE.Matrix3() }).map(([k, value]) => [k, { value }]));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: V, fragmentShader: frag, uniforms: u, depthTest: false, depthWrite: false, blending: THREE.NoBlending })); m.frustumCulled = false; sc.add(m);
  // il quadro finito, steso nella scena della pagina
  const quadro = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture }, o: { value: 1 } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D t; uniform float o; void main() { gl_FragColor = texture2D(t, u) * o; }', transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }));
  quadro.frustumCulled = false; quadro.renderOrder = 40; quadro.visible = false;
  const M4 = new THREE.Matrix4(), E = new THREE.Euler(), gira = (dove, [x, y, z]) => { M4.makeRotationFromEuler(E.set(x, y, z, 'YXZ')).transpose(); dove.value.setFromMatrix4(M4); };
  // se il computer non ce la fa si disegna più piccolo; se rimpicciolire non cambia nulla (browser a 30 fotogrammi, risparmio energetico) si torna nitidi
  const LIV = [1, .78, .6, .46], PR = renderer.getPixelRatio(), NIT = Math.max(PR, 1.4); let liv = 0, lento = 0, medio = 0, conto = 0, prova = null, bloccato = false;
  return { quadro, compila: () => renderer.compileAsync(sc, cam), get livello() { return liv; },
    /** r = raggio in pixel; a, b, k = forme e mescolanza; giro/giro1/giro2 = rotazioni; sep = distanza fra i due corpi (in raggi) */
    disegna({ a, b, k, r, sep, giro, giro1, giro2, luce, ombra, fondo, tempo, dt, opaco }) {
      medio += (dt - medio) * .08; if (prova && ++conto > 45) { if (medio > prova * .88) { liv = 0; bloccato = true; } prova = null; }
      if (!bloccato && !prova) { if (dt > .026) { if (++lento > 24 && liv < LIV.length - 1 && NIT * LIV[liv + 1] >= .78) { prova = medio; conto = 0; liv++; lento = 0; } } else lento = Math.max(0, lento - .5); }
      const mx = 1.26 + Math.abs(sep[0]), my = 1.3 + Math.abs(sep[1]), q = NIT * LIV[liv], w = Math.min(2400, Math.ceil(mx * 2 * r * q)), h = Math.min(2400, Math.ceil(my * 2 * r * q));
      if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
      u.uMezzo.value.set(mx, my); u.uAlto.value = my; u.uA.value = a; u.uB.value = b; u.uK.value = k; u.uT.value = tempo; u.uPx.value = 2 * mx / w; u.uLuce.value = luce; u.uOmbra.value = ombra; u.uSep.value.set(sep[0], sep[1]); u.uFondo.value.setRGB(...fondo.map((v) => v / 255), THREE.SRGBColorSpace);
      gira(u.uR, giro); gira(u.uR1, giro1); gira(u.uR2, giro2);
      const prima = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.setRenderTarget(prima);
      quadro.visible = true; quadro.scale.set(mx * 2 * r, my * 2 * r, 1); quadro.material.uniforms.o.value = opaco;
    } };
}
