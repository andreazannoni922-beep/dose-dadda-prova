// Il palco del Flames in 3D (Three.js): traliccio, ledwall con il video vero nel filtro Flames, fasci di luce
// volumetrici nella foschia, pavimento lucido che riflette, la folla in controluce con le mani alzate.
// Lo scroll muove la camera su un binario: dal fondo del pubblico fin dentro il ledwall (camera rail del corso di Tony,
// "una camera per atto" approvato da Andrea). Bloom, grana e vignetta come in pellicola.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

const CARBONE = 0x0e0b0a;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ledwall: video vero → bianco e nero contrastato, contorni rossi, più la scritta "25.000" che si accende
const LED_FRAG = /* glsl */`
uniform sampler2D uVid, uTxt; uniform vec2 uTexel; uniform float uTime, uTxtOn, uBoost;
varying vec2 vUv;
float L(vec2 p){ return dot(texture2D(uVid, p).rgb, vec3(.2126, .7152, .0722)); }
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 uv = vUv; vec2 o = uTexel * 1.4;
  float gx = L(uv + vec2(o.x, 0.)) - L(uv - vec2(o.x, 0.)), gy = L(uv + vec2(0., o.y)) - L(uv - vec2(0., o.y));
  float e = smoothstep(.06, .22, length(vec2(gx, gy)));
  float l = L(uv); float k = smoothstep(.05, .85, l);
  vec3 col = vec3(k) * vec3(1., .96, .92);
  col = mix(col, vec3(.95, .25, .14), e * .85);
  col = mix(col, vec3(1., .5, .25), smoothstep(.82, 1., l) * .5);
  // i led: una griglia fine che si vede solo da vicino
  vec2 g = fract(uv * vec2(320., 180.)); float led = smoothstep(.0, .18, g.x) * smoothstep(1., .82, g.x) * smoothstep(.0, .18, g.y) * smoothstep(1., .82, g.y);
  col *= .72 + .28 * led;
  // la scritta 25.000 sopra il video, rossa che si accende a scatti come un ledwall
  vec4 t = texture2D(uTxt, uv);
  float flick = step(.2, h(vec2(floor(uTime * 14.), 1.)));
  col = mix(col * (1. - uTxtOn * .82), vec3(.92, .86, .82), t.a * uTxtOn * mix(.8, .95, flick));
  col += (h(uv * 900. + uTime) - .5) * .05;
  gl_FragColor = vec4(col * uBoost, 1.);
}`;

// fascio di luce volumetrico: un cono aperto, più forte al centro e vicino alla testa, che svanisce in fondo
const BEAM_VERT = /* glsl */`varying float vLen; varying vec3 vN; varying vec3 vV;
void main(){ vLen = uv.y; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const BEAM_FRAG = /* glsl */`uniform vec3 uCol; uniform float uI; varying float vLen; varying vec3 vN; varying vec3 vV;
void main(){ float f = pow(abs(dot(vN, vV)), 1.6); float a = f * pow(vLen, 1.8) * uI; gl_FragColor = vec4(uCol * a, a); }`;

// grana, vignetta e una leggera aberrazione: la pellicola
const FILM = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uAb: { value: .0015 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: /* glsl */`uniform sampler2D tDiffuse; uniform float uTime, uAb; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main(){ vec2 d = (vUv - .5) * uAb;
    vec3 c = vec3(texture2D(tDiffuse, vUv + d).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - d).b);
    c += (h(vUv * 1100. + fract(uTime * 7.)) - .5) * .06;
    vec2 q = vUv - .5; c *= 1. - dot(q, q) * .9;
    gl_FragColor = vec4(c, 1.); }`,
};

function trussSegment(len, mat) {
  // traliccio quadrato: 4 correnti + diagonali, lungo l'asse Y
  const g = new THREE.Group(), s = .22, r = .022;
  const chord = new THREE.CylinderGeometry(r, r, len, 6);
  for (const [x, z] of [[-s, -s], [s, -s], [s, s], [-s, s]]) { const m = new THREE.Mesh(chord, mat); m.position.set(x, len / 2, z); g.add(m); }
  const n = Math.max(2, Math.round(len / .5)), dl = Math.hypot(.5, s * 2), diag = new THREE.CylinderGeometry(r * .6, r * .6, dl, 4);
  for (let i = 0; i < n; i++) for (const side of [0, 1, 2, 3]) {
    const m = new THREE.Mesh(diag, mat), y = (i + .5) * (len / n), a = side * Math.PI / 2;
    m.position.set(Math.cos(a) * s * (side % 2 ? 0 : 1) + (side === 1 ? s : side === 3 ? -s : 0) * 0, y, 0);
    const px = side === 0 ? s : side === 2 ? -s : 0, pz = side === 1 ? s : side === 3 ? -s : 0;
    m.position.set(px, y, pz);
    m.rotation.set(side % 2 ? (i % 2 ? .9 : -.9) : 0, 0, side % 2 ? 0 : (i % 2 ? .9 : -.9));
    g.add(m);
  }
  return g;
}

export async function startPalco(canvas, opts = {}) {
  const coarse = matchMedia('(pointer: coarse)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !coarse, powerPreference: 'high-performance' }); } catch { return null; }
  renderer.setClearColor(CARBONE, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .82;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0a0706, .042);
  const camera = new THREE.PerspectiveCamera(42, 1, .1, 120);

  // ── il video vero sul ledwall ──
  const video = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, crossOrigin: 'anonymous', src: opts.video || 'media/s4.mp4' });
  video.play().catch(() => {});
  const vtex = new THREE.VideoTexture(video); vtex.colorSpace = THREE.SRGBColorSpace;
  // la scritta 25.000 col font del sito
  await document.fonts.load('900 200px "Schibsted Grotesk"').catch(() => {});
  const tc = Object.assign(document.createElement('canvas'), { width: 1600, height: 900 }), tg = tc.getContext('2d');
  tg.fillStyle = '#fff'; tg.textAlign = 'center'; tg.textBaseline = 'middle';
  if (innerWidth / innerHeight < 1) {   // telefono in verticale: si vede solo il centro del ledwall, la scritta sta lì
    tg.font = '900 160px "Schibsted Grotesk", Arial, sans-serif'; tg.fillText('25.000', 800, 385);
    tg.font = '800 44px "Schibsted Grotesk", Arial, sans-serif'; tg.fillText('PERSONE IN', 800, 530); tg.fillText('QUATTRO SERATE', 800, 585);
  } else {
    tg.font = '900 400px "Schibsted Grotesk", Arial, sans-serif'; tg.fillText('25.000', 800, 400);
    tg.font = '800 74px "Schibsted Grotesk", Arial, sans-serif'; tg.fillText('PERSONE IN QUATTRO SERATE', 800, 700);
  }
  const ttex = new THREE.CanvasTexture(tc);
  const ledMat = new THREE.ShaderMaterial({ fragmentShader: LED_FRAG,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    uniforms: { uVid: { value: vtex }, uTxt: { value: ttex }, uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) }, uTime: { value: 0 }, uTxtOn: { value: 0 }, uBoost: { value: 1 } }, toneMapped: false });
  const LW = 8, LH = 4.5, LY = 3.9, LZ = -1.2;
  const led = new THREE.Mesh(new THREE.PlaneGeometry(LW, LH), ledMat); led.position.set(0, LY, LZ); scene.add(led);
  const ledFrame = new THREE.Mesh(new THREE.BoxGeometry(LW + .25, LH + .25, .2), new THREE.MeshStandardMaterial({ color: 0x050404, roughness: .6 }));
  ledFrame.position.set(0, LY, LZ - .12); scene.add(ledFrame);

  // ── palco e traliccio ──
  const metal = new THREE.MeshStandardMaterial({ color: 0x8a8580, metalness: .9, roughness: .38 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(14, 1.1, 6.5), new THREE.MeshStandardMaterial({ color: 0x0b0909, roughness: .55, metalness: .2 }));
  deck.position.set(0, .55, -2.4); scene.add(deck);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(14, .04, .04), new THREE.MeshBasicMaterial({ color: 0xe0442c, toneMapped: false }));
  edge.position.set(0, 1.11, .85); scene.add(edge);                                    // il filo rosso sul bordo del palco
  const TX = 6.2, TH = 9;
  for (const x of [-TX, TX]) { const t = trussSegment(TH, metal); t.position.set(x, 1.1, -1.4); scene.add(t); }
  const top = trussSegment(TX * 2 + .5, metal); top.rotation.z = Math.PI / 2; top.position.set(TX + .25, 1.1 + TH, -1.4); scene.add(top);

  // ── luci: fasci volumetrici dal traliccio + una luce calda dal ledwall ──
  const beams = [];
  const beamGeo = new THREE.CylinderGeometry(.06, 1.6, 16, 32, 1, true); beamGeo.translate(0, -8, 0);
  const cols = [0xffffff, 0xe0442c, 0xffe2c4, 0xe0442c, 0xffffff, 0xe0442c, 0xffe2c4, 0xffffff];
  cols.forEach((c, i) => {
    const m = new THREE.ShaderMaterial({ vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uCol: { value: new THREE.Color(c) }, uI: { value: .55 } } });
    const b = new THREE.Mesh(beamGeo, m), x = -TX + .6 + i * ((TX * 2 - 1.2) / (cols.length - 1));
    b.position.set(x, 1.1 + TH - .3, -1.2); scene.add(b);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(.16, .2, .32, 12), new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
    head.position.copy(b.position); scene.add(head);
    beams.push({ b, m, ph: i * .9, x });
  });
  scene.add(new THREE.AmbientLight(0x2a1d1a, .18));
  const ledLight = new THREE.PointLight(0xffd9c2, 40, 18, 1.8); ledLight.position.set(0, LY, LZ + 1.4); scene.add(ledLight);
  const rimL = new THREE.SpotLight(0xe0442c, 220, 40, .5, .6, 1.4); rimL.position.set(-7, 9, -3); rimL.target.position.set(0, 0, 6); scene.add(rimL, rimL.target);
  const rimR = new THREE.SpotLight(0xffe7d6, 160, 40, .5, .6, 1.4); rimR.position.set(7, 9, -3); rimR.target.position.set(0, 0, 8); scene.add(rimR, rimR.target);

  // ── pavimento lucido (riflette ledwall e fasci) con un velo scuro per renderlo "bagnato", non uno specchio ──
  const refl = new Reflector(new THREE.PlaneGeometry(60, 60), { textureWidth: coarse ? 512 : 1024, textureHeight: coarse ? 512 : 1024, color: 0x6a6462 });
  refl.rotation.x = -Math.PI / 2; refl.position.y = 0; scene.add(refl);
  const wet = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: CARBONE, roughness: .9, transparent: true, opacity: .78 }));
  wet.rotation.x = -Math.PI / 2; wet.position.y = .01; scene.add(wet);

  // ── la folla in controluce: teste, spalle e mani alzate (instanced, ondeggiano a tempo) ──
  const dark = new THREE.MeshBasicMaterial({ color: 0x020101 });   // pura silhouette in controluce
  const nP = coarse ? 260 : 520, people = [];
  const head = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 10, 8), dark, nP);
  const body = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.2, .55, 4, 8), dark, nP);
  const arm = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.035, .6, 3, 6), dark, nP * 2);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3(), E = new THREE.Euler();
  for (let i = 0; i < nP; i++) {
    const z = 2.4 + Math.random() * 11.5, x = (Math.random() - .5) * (8 + z * .9), hgt = 1.55 + Math.random() * .3;
    people.push({ x, z, hgt, ph: Math.random() * 6.28, up: Math.random() < .45, up2: Math.random() < .25, sp: .8 + Math.random() * .6 });
  }
  scene.add(head, body, arm);
  const placePeople = (t) => {
    let ai = 0;
    people.forEach((p, i) => {
      const bob = Math.abs(Math.sin(t * 2.1 * p.sp + p.ph)) * .09;
      P.set(p.x, p.hgt - .62 + bob, p.z); M.compose(P, Q.identity(), S); body.setMatrixAt(i, M);
      P.set(p.x, p.hgt + .1 + bob, p.z); M.compose(P, Q, S); head.setMatrixAt(i, M);
      for (const side of [-1, 1]) {
        const raised = side < 0 ? p.up : p.up2;
        const sw = Math.sin(t * 2.1 * p.sp + p.ph + side) * .25;
        E.set(0, 0, raised ? side * (-.25 + sw * .5) : side * 2.9); Q.setFromEuler(E);
        P.set(p.x + side * .2 + (raised ? side * .08 : 0), p.hgt - .05 + bob + (raised ? .38 : -.2), p.z);
        M.compose(P, Q, S); arm.setMatrixAt(ai++, M);
      }
    });
    head.instanceMatrix.needsUpdate = body.instanceMatrix.needsUpdate = arm.instanceMatrix.needsUpdate = true;
  };

  // ── binario della camera: dal fondo del pubblico, sopra le teste, fino dentro il ledwall ──
  const rail = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.2, 2.25, 20), new THREE.Vector3(1.6, 2.7, 15.5), new THREE.Vector3(-2.4, 3.8, 10),
    new THREE.Vector3(1.4, 4.6, 6.2), new THREE.Vector3(0, 4.1, 3.2), new THREE.Vector3(0, LY, LZ + 1.25),
  ], false, 'centripetal');
  const look = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 3.2, 0), new THREE.Vector3(0, 3.6, -1), new THREE.Vector3(.4, 3.9, -1.2), new THREE.Vector3(0, LY, LZ)]);

  // ── pellicola ──
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), coarse ? .55 : .7, .55, .82); composer.addPass(bloom);
  const film = new ShaderPass(FILM); composer.addPass(film);
  composer.addPass(new OutputPass());

  const api = { p: 0, visible: false, mx: 0, my: 0 };
  new IntersectionObserver((es) => es.forEach((e) => { api.visible = e.isIntersecting; if (e.isIntersecting) video.play().catch(() => {}); else video.pause(); }), { rootMargin: '15% 0px' }).observe(canvas);
  addEventListener('pointermove', (e) => { api.mx = e.clientX / innerWidth - .5; api.my = e.clientY / innerHeight - .5; }, { passive: true });
  const tmp = new THREE.Vector3(), tgt = new THREE.Vector3();
  let mx = 0, my = 0, last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    if (!api.visible) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000;
    const dpr = Math.min(devicePixelRatio || 1, coarse ? 1.25 : 1.5), w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); composer.setPixelRatio(dpr); composer.setSize(w, h);
      bloom.resolution.set(w * dpr / 2, h * dpr / 2);
    }
    const p = api.p;
    // camera sul binario, con il respiro di una ripresa a mano e un filo di mouse
    rail.getPointAt(Math.min(.999, p), tmp); look.getPointAt(Math.min(.999, p), tgt);
    mx += (api.mx - mx) * (1 - Math.exp(-dt * 3)); my += (api.my - my) * (1 - Math.exp(-dt * 3));
    const hand = 1 - smooth(.8, 1, p);
    camera.position.set(tmp.x + Math.sin(t * .7) * .06 * hand + mx * .6 * hand, tmp.y + Math.sin(t * 1.1) * .04 * hand - my * .3 * hand, tmp.z);
    camera.lookAt(tgt.x + mx * .8 * hand, tgt.y - my * .4 * hand, tgt.z);
    // stringendo sul ledwall la lente si chiude un poco: dentro lo schermo
    camera.fov = 42 - smooth(.78, 1, p) * 12; camera.aspect = w / h;
    // telefoni in verticale: la camera si allarga per tenere il palco in quadro
    if (w / h < 1) camera.fov += (1 - w / h) * 26 * (1 - smooth(.85, 1, p));
    camera.updateProjectionMatrix();
    // fasci che spazzano la folla; si accendono di più quando il ledwall mostra il numero
    const txt = smooth(.42, .52, p) * (1 - smooth(.86, .93, p));
    beams.forEach((o, i) => {
      o.b.rotation.z = Math.sin(t * .55 + o.ph) * .55 + (o.x / TX) * -.25;
      o.b.rotation.x = .35 + Math.sin(t * .4 + o.ph * 1.3) * .3;
      o.m.uniforms.uI.value = (.42 + txt * .3) * (.85 + .15 * Math.sin(t * 6 + o.ph * 3));
    });
    ledMat.uniforms.uTime.value = t; ledMat.uniforms.uTxtOn.value = txt;
    ledMat.uniforms.uBoost.value = .95 - smooth(.86, 1, p) * .1;
    film.uniforms.uTime.value = t; film.uniforms.uAb.value = .0012 + smooth(.82, 1, p) * .002;
    placePeople(t);
    composer.render();
  }
  requestAnimationFrame(frame);
  return api;
}
