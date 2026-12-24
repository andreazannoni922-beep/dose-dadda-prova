// teatro.js · «Senza filtri»: il Teatro Carani dentro il filtro Flames.
// Nasce dal motore approvato delle poltrone (corsa/v7/posto/js/poltrone.js): stessa sala vera, stessi 328 posti, stesse camere, stesso velluto.
// Cosa cambia: tutta la sala passa nel filtro Flames (sito/js/fuoco.js: nero, bianco e nero contrastato, contorni rossi che bruciano, grana),
// gli unici veri e a colori sono loro due sul palco, e la luce che muove la mano brucia via il filtro dalle poltrone.
import * as THREE from '../vendor/three/build/three.module.js';

const { lerp, clamp, smoothstep: liscia } = THREE.MathUtils, V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const casuale = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const OCCHIO = 1.22, AVANTI = .26, LATO = (y) => lerp(4.6, 7.2, liscia(-y, 4, 12));
const morbida = (t) => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;

const RUMORE = /* glsl */`float h3(vec3 p){ p = fract(p*.3183099 + .1); p *= 17.; return fract(p.x*p.y*p.z*(p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3. - 2.*f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
const TONO = /* glsl */`vec3 tono(vec3 c){ c = clamp(c, 0., 12.); vec3 s = c/(1. + max(c - .62, 0.)*1.15); return mix(s, vec3(1.) - exp(-s*1.02), smoothstep(.5, 1.6, s)); }
float luma(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }`;

// i filmati di loro due, come fossero il palco: misura del piano in metri, quota della base, dove sta il ledwall dentro il quadro (sinistra, destra, alto, basso)
export const TAGLI = {
  quadro: { w: 10.4, h: 8.32, z: .93, led: [.031, .976, .223, .733], sfuma: [.012, .035] },
  telefono: { w: 5.6, h: 9.956, z: -1.30, led: [0, 1, .113, .505], sfuma: [.05, .02] },
};

// una curva come le cubic-bezier del CSS, per i movimenti di camera
const curva = (x1, y1, x2, y2) => (x) => { let t = x; for (let i = 0; i < 7; i++) { const a = 1 - t, f = 3 * a * a * t * x1 + 3 * a * t * t * x2 + t * t * t - x, g = 3 * a * a * x1 + 6 * a * t * (x2 - x1) + 3 * t * t * (1 - x2); t = clamp(t - f / Math.max(1e-3, g), 0, 1); } const a = 1 - t; return 3 * a * a * t * y1 + 3 * a * t * t * y2 + t * t * t; };

/** canvas = la tela · calma = riduci movimento · suPasso = chiamata a ogni fotogramma, prima di muovere · suMomento(nome) = tappe dell'ingresso */
export async function avvia(canvas, { base = './', piccolo = false, calma = false, posto = 'G9', taglio = 'quadro', suSopra = () => {}, suArrivo = () => {}, suScelto = () => {}, suZona = () => {}, suPasso = () => {}, suMomento = () => {} } = {}) {
  const leggi = (f, t) => fetch(base + f).then((r) => { if (!r.ok) throw new Error(f); return r[t](); });
  const tex = (f) => leggi(f, 'blob').then((b) => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then((b) => { const t = new THREE.Texture(b); t.flipY = false; t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
  const LOD = ['alta', 'media', 'bassa'];
  const [info, pose, sedie, capo, corpo, salaT, fotoSala, ...pol] = await Promise.all([leggi('poltrona.json', 'json'), leggi('pose.json', 'json'), leggi('sedia.json', 'json'), leggi('sala.json', 'json'), leggi('sala.bin', 'arrayBuffer'), tex('sala.webp'), tex('sala-foto.webp'), ...LOD.map((l) => leggi(`poltrona-${l}.bin`, 'arrayBuffer'))]);

  const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.info.autoReset = false;
  const scena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .05, 80); cam.up.set(0, 0, 1); scena.background = new THREE.Color(0, 0, 0);
  const U = { uT: { value: 0 }, uSala: { value: 0 }, uSu: { value: 0 }, uTetto: { value: 0 }, uVia: { value: 0 }, uMira: { value: V(0, -6.5, .6) }, uPool: { value: new THREE.Vector2(1.7, 0) } };

  // ───────── luci: il palco in controluce (disegna i bordi delle poltrone), un taglio dall'alto, e il fascio che segue la mano
  const spot = (c, e, p, t, a, pen, ombra) => { const l = new THREE.SpotLight(c, e, 0, a, pen, 1.4); l.position.copy(p); l.target.position.copy(t); if (ombra) { l.castShadow = true; l.shadow.mapSize.set(ombra, ombra); l.shadow.camera.near = 1; l.shadow.camera.far = 34; l.shadow.bias = -.0006; l.shadow.normalBias = .02; } scena.add(l, l.target); return l; };
  const contro = spot('#ffe6d2', 0, V(.4, 2.2, 8.6), V(0, -9.5, .2), .95, .7, piccolo ? 1024 : 2048), alto = spot('#ffe2c4', 0, V(-3, -15.5, 11.5), V(0, -6, .5), .95, .9, 0), mano = spot('#ffdcb8', 0, V(0, -11, 9.5), V(0, -6.5, .6), .24, .85, piccolo ? 0 : 1024);
  const emi = new THREE.HemisphereLight('#ffdcc0', '#3a1410', .1); emi.position.set(0, 0, 1); scena.add(emi);
  { const e = new THREE.Scene(), pan = (c, i, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); }; e.background = new THREE.Color('#080303'); pan('#ffd8a8', 9, 2, 6, 4, 3, 1.2); pan('#ff4a2a', 3, -7, 2, 1, 1.5, 4); pan('#ffe8cc', 4, 1, -5, 6, 4, 1); const g = new THREE.PMREMGenerator(r); scena.environment = g.fromScene(e, .03).texture; g.dispose(); }

  // ───────── poltrone
  const geo = (b, l) => { const { v, i } = info[l], g = new THREE.BufferGeometry(), ib = new THREE.InterleavedBuffer(new Float32Array(b, 0, v * 5), 5); g.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0));
    const n = new Int8Array(b, 0, v * 20), nn = new Int8Array(v * 4), cc = new Uint8Array(v * 4), c0 = new Uint8Array(b, 0, v * 20); for (let k = 0; k < v; k++) for (let j = 0; j < 4; j++) { nn[k * 4 + j] = n[k * 20 + 12 + j]; cc[k * 4 + j] = c0[k * 20 + 16 + j]; }
    g.setAttribute('normal', new THREE.BufferAttribute(nn, 4, true)); g.attributes.normal.itemSize = 4; g.setAttribute('aDati', new THREE.BufferAttribute(cc, 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.slice(v * 20, v * 20 + i * 2)), 1)); return g; };
  const vel = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .8, envMapIntensity: .5 });
  vel.onBeforeCompile = (s) => { s.uniforms.uSu = U.uSu;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aDati; attribute vec3 aSeme; varying vec4 vD; varying vec3 vO; varying vec2 vS; varying float vLuce;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD = aDati; vO = position; vS = aSeme.xy; vLuce = aSeme.z*smoothstep(.2, .95, position.z);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vD; varying vec3 vO; varying vec2 vS; varying float vLuce; float gVel; float gPelo; uniform float uSu;\n${RUMORE}`)
      .replace('#include <color_fragment>', `float mt = vD.g*2.55; float ott = step(.5, mt)*step(mt, 1.5), fer = step(1.5, mt); gVel = 1. - ott - fer; float gr = n3(vO*7. + vS.x*31.), gf = n3(vO*vec3(420.)); gPelo = smoothstep(.25, .8, gr*.75 + n3(vO*22. + 9.)*.25); gPelo = mix(gPelo, .6, .78*uSu);
        vec3 rosso = mix(vec3(.175, .0040, .0075), vec3(.290, .0085, .0115), gPelo)*(.86 + .28*gf)*(.92 + .16*vS.y); diffuseColor.rgb = rosso*gVel + vec3(.78, .50, .17)*ott + vec3(.014)*fer; diffuseColor.rgb *= mix(.35, 1., vD.r);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(.86, .42, fer), .26, ott);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = ott;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += ott*vec3(.115, .060, .014)*vD.r*smoothstep(3., .4, vViewPosition.z) + vLuce*gVel*vec3(.62, .020, .014)*(.35 + .65*gPelo)*.40;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 q = vO*340.; float a = n3(q); vec3 g = vec3(n3(q + vec3(.6,0,0)) - a, n3(q + vec3(0,.6,0)) - a, n3(q + vec3(0,0,.6)) - a); float vic = 1. - smoothstep(1.2, 4., vViewPosition.z); normal = normalize(normal - .12*vic*gVel*g); }')
      // il velluto: la luce radente accende il pelo ai bordi
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= mix(1., .16, gVel);')
      .replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', `reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
        { float nv = clamp(dot(geometryNormal, geometryViewDir), 0., 1.), w = clamp(dot(geometryNormal, directLight.direction)*.5 + .5, 0., 1.); float pelo = pow(1. - nv, 2.6)*(.35 + .9*gPelo); reflectedLight.directDiffuse += directLight.color*w*w*pelo*gVel*vec3(.46, .022, .018)*.58*vD.r; }`));
  };
  const posti = []; for (const n of Object.keys(sedie.posti)) { const [x, y, a] = sedie.posti[n]; posti.push({ n, f: V(x, y, 0), a }); } for (const g of ['g1', 'g2']) sedie[g].forEach(([x, y, z, a], i) => posti.push({ n: `${g}-${i}`, f: V(x, y, z), a, g }));
  const N = posti.length, rnd = casuale(29); posti.forEach((p) => { p.s = rnd(); p.t = rnd(); p.q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), p.a); p.pos = V(); p.alza = 0; p.luce = 0; });
  const mazzi = pol.map((b, k) => { const m = new THREE.InstancedMesh(geo(b, LOD[k]), vel, N); m.geometry.setAttribute('aSeme', new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3)); m.frustumCulled = false; m.receiveShadow = true; m.count = 0; scena.add(m); return m; });
  const ombre = new THREE.InstancedMesh(mazzi[2].geometry, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), N); const ombreM = new THREE.InstancedMesh(mazzi[2].geometry, ombre.material, 90); for (const o of [ombre, ombreM]) { o.frustumCulled = false; o.castShadow = true; o.onBeforeRender = () => { o.count = 0; }; scena.add(o); }
  let vicine = 0; ombre.onBeforeShadow = (a, b, c, sc) => { ombre.count = sc === mano.shadow.camera ? 0 : N; }; ombreM.onBeforeShadow = (a, b, c, sc) => { ombreM.count = sc === mano.shadow.camera ? vicine : 0; }; contro.shadow.autoUpdate = false; const vetro = new THREE.Frustum(), sfera = new THREE.Sphere(V(), .95), pv = new THREE.Matrix4();
  const M4 = new THREE.Matrix4(), uno = V(1, 1, 1), tA = V(), tB = V(), d = V();
  const scelta = { modo: 'eroe', posto: posti.findIndex((p) => p.n === posto), sopra: -1, su: 0, da0: 0, t: 1, dur: 2, via: 0, zona: null };
  function muovi(tutte) {
    const cont = [0, 0, 0]; let mosse = tutte; vicine = 0; vetro.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (let i = 0; i < N; i++) { const s = posti[i]; s.pos.copy(s.f); if (s.alza > .001) s.pos.z += s.alza; if (s.g && cam.aspect < 1 && scelta.su > .02) s.pos.z += 60 * scelta.su; if (s.g && s.f.y < -9 && (scelta.via || scelta.su > .02)) s.pos.z += 9 * (scelta.via || scelta.su * scelta.su);
      const dist = tutte ? 0 : s.pos.distanceTo(cam.position), k = tutte ? 2 : dist < (piccolo ? 1.8 : 3.2) ? 0 : dist < (piccolo ? 5 : 8) ? 1 : 2, m = mazzi[k];
      if (s.pos.z !== s.z0) { mosse = true; s.z0 = s.pos.z; } M4.compose(s.pos, s.q, uno); ombre.setMatrixAt(i, M4); if (mano.castShadow && vicine < 90 && Math.hypot(s.pos.x - U.uMira.value.x, s.pos.y - U.uMira.value.y) < U.uPool.value.x + 1.6) ombreM.setMatrixAt(vicine++, M4); sfera.center.copy(s.pos); sfera.center.z += .5; if (!tutte && !vetro.intersectsSphere(sfera)) continue; m.setMatrixAt(cont[k], M4); m.geometry.attributes.aSeme.setXYZ(cont[k], s.s, s.t, s.luce); cont[k]++; }
    if (mosse) { ombre.instanceMatrix.needsUpdate = true; contro.shadow.needsUpdate = true; } ombreM.instanceMatrix.needsUpdate = true; mazzi.forEach((m, k) => { m.count = cont[k]; m.instanceMatrix.needsUpdate = true; m.geometry.attributes.aSeme.needsUpdate = true; });
  }

  // ───────── la sala: geometria vera + fotogramma fotorealistico proiettato dalla camera con cui e' nato
  const A = (() => { const c = new THREE.PerspectiveCamera(), q = pose.cam[150]; c.matrixWorld.set(...q.m.flat()); c.matrixWorldInverse.copy(c.matrixWorld).invert(); const n = .2, f = 60; c.projectionMatrix.set(2 / q.fx, 0, 0, 0, 0, 2 / q.fy, 0, 0, 0, 0, -(f + n) / (f - n), -2 * f * n / (f - n), 0, 0, -1, 0); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false;
    const rt = new THREE.WebGLRenderTarget(2048, 1152, { minFilter: 1003, magFilter: 1003 }); rt.depthTexture = new THREE.DepthTexture(2048, 1152, THREE.UnsignedIntType); return { c, rt, vp: new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse) }; })();
  const PV = { tA: { value: fotoSala }, zA: { value: A.rt.depthTexture }, mA: { value: A.vp }, ...U };
  const matSala = (tipo) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...PV, luce: { value: salaT } }, defines: { [tipo]: 1 },
    vertexShader: 'varying vec3 vW; varying vec3 vC; varying vec2 vU; attribute vec3 color; void main(){ vW = (modelMatrix*vec4(position, 1.)).xyz; vC = color; vU = uv; gl_Position = projectionMatrix*viewMatrix*vec4(vW, 1.); }',
    fragmentShader: `varying vec3 vW; varying vec3 vC; varying vec2 vU; uniform sampler2D luce, tA, zA; uniform mat4 mA; uniform float uSala, uSu, uTetto, uVia; uniform vec3 uMira; uniform vec2 uPool; ${RUMORE}
      vec4 pro(sampler2D t, sampler2D z, mat4 m, vec3 w, float b){ vec4 c = m*vec4(w, 1.); vec3 n = c.xyz/c.w; vec2 u = n.xy*.5 + .5; vec2 e = smoothstep(vec2(0.), vec2(.05), u)*smoothstep(vec2(0.), vec2(.05), 1. - u); float v = 0.; float lz = .4*60./(60.2 - n.z*59.8);
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { float q = texture2D(z, u + vec2(i, j)*vec2(1./1024., 1./576.)).r*2. - 1.; v += step(lz, 2.*.2*60./(60.2 - q*59.8) + b); } return vec4(texture2D(t, u).rgb, step(0., c.w)*e.x*e.y*smoothstep(.45, 1., v/9.)); }
      void main(){
      #ifdef TEX
        vec3 b = texture2D(luce, vU).rgb;
      #else
        vec3 b = vC;
      #endif
        if (uVia > .001) { float orlo = n3(vW*1.3)*.7 + n3(vW*4.7)*.3 - .5; if ((vW.z > 2.45 && vW.y < mix(-26., -9.6, uVia) + orlo*1.7) || (uTetto > .5 && vW.y < 1.3 && vW.z > mix(17., 6.3, uSu) + orlo*1.5)) discard; }
        float palco = smoothstep(1.9, 2.3, vW.y), fronte = smoothstep(-1.6, -1.2, vW.y)*(1. - smoothstep(1.06, 1.12, vW.z))*step(abs(vW.x), 7.6), tavole = smoothstep(.02, .06, vW.y)*smoothstep(1.13, 1.145, vW.z)*(1. - smoothstep(1.155, 1.17, vW.z));
        vec4 a = pro(tA, zA, mA, vW, .22); float pav = smoothstep(.04, .10, vW.z)*(1. - fronte)*(1. - tavole); vec3 sala = mix(b*mix(vec3(.40, .33, .29), vec3(.62, .50, .43), fronte)*(1. - .55*tavole), a.rgb, a.a*pav), pal = vec3(.0060, .0042, .0036) + b*.02;
        // la sala si spegne verso l'alto e verso il fondo: la luce viene dal palco. Dove arriva il fascio della mano torna la sala vera
        float giu = (1. - uTetto*uSu*smoothstep(3.4, 6.4, vW.z)*step(vW.y, 1.3))*mix(.45, 1., smoothstep(-15., 0., vW.y))*mix(1., .55, smoothstep(6., 12., vW.z))*mix(1., .20 + .80*exp(-max(abs(vW.x) - 5.6, 0.)*.85), smoothstep(-3.2, -.6, vW.y)*smoothstep(1.2, 1.6, vW.z)), f = smoothstep(1.2, .5, length(vW - uMira)/uPool.x)*uPool.y;
        gl_FragColor = vec4(mix(sala*(uSala*giu + f*1.1), pal, palco), 1.); }` });
  const lin = new Float32Array(256).map((_, i) => { const v = i / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }), sala = new THREE.Group(); scena.add(sala);
  for (const [k, e] of Object.entries(capo.gruppi)) { const t = k.endsWith('_t'), g = new THREE.BufferGeometry(); let o = e.o; const p = new Uint16Array(corpo.slice(o, o + e.v * 8)); o += e.v * 8; const pos = new Float32Array(e.v * 3); for (let i = 0; i < e.v; i++) for (let c = 0; c < 3; c++) pos[i * 3 + c] = e.lo[c] + p[i * 4 + c] / 65535 * (e.hi[c] - e.lo[c]);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); if (t) g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(corpo.slice(o, o + e.v * 4)), 2, true)); else { const b = new Uint8Array(corpo, o, e.v * 4), c = new Float32Array(e.v * 3); for (let i = 0; i < e.v; i++) for (let j = 0; j < 3; j++) c[i * 3 + j] = lin[b[i * 4 + j]]; g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
    o += e.v * 4; let ix = new Uint32Array(corpo.slice(o, o + e.i * 4));
    // via dal palco: il sipario chiuso, le quinte, le tre poltroncine e il ledwall di prova. Al loro posto ci sono loro due
    if (k.startsWith('palco')) { const dentro = (i, x, y0, y1, z0, z1) => Math.abs(pos[i * 3]) < x && pos[i * 3 + 1] > y0 && pos[i * 3 + 1] < y1 && pos[i * 3 + 2] > z0 && pos[i * 3 + 2] < z1, via = (i) => dentro(i, 5.8, 1.5, 2.03, 1.16, 9.45) || dentro(i, 20, 2.04, 12, 1.165, 14), dietro = (i) => pos[i * 3 + 1] > 2.02, f = []; for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i], ix[i + 1], ix[i + 2]], zz = [a, b, c].map((q) => pos[q * 3 + 2]), piede = Math.max(...zz) - Math.min(...zz) > .06; if (!(via(a) && via(b) && via(c)) && !(piede && dietro(a) && dietro(b) && dietro(c))) f.push(a, b, c); } ix = new Uint32Array(f); }
    g.setIndex(new THREE.BufferAttribute(ix, 1)); const me = new THREE.Mesh(g, matSala(t ? 'TEX' : 'VER')); me.frustumCulled = false; me.name = k; sala.add(me); }
  // il sipario, raccolto ai lati
  const teli = [-1, 1].map((l) => { const g = new THREE.PlaneGeometry(5.7, 8.4, 150, 20); g.rotateX(PI / 2); g.translate(l * 2.85, 1.72, 5.33); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...PV, uL: { value: l } },
    vertexShader: 'uniform float uL, uT; varying vec3 vW; varying float vO; void main(){ vec3 p = position; vW = p; float d = p.x - 5.72*uL, alto = clamp((p.z - 1.17)/8.2, 0., 1.); float pieghe = sin(d*9.)*.5 + sin(d*15.7 + 1.)*.3; p.x = 5.72*uL + d*.20 + .012*sin(alto*4. + uT*.7 + uL)*(1. - alto); p.y += pieghe*.22 + .02*sin(d*2. + uT*.8)*(1. - alto); vO = .74 + .40*pieghe; gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.); }',
    fragmentShader: 'varying vec3 vW; varying float vO; uniform sampler2D tA; uniform mat4 mA; uniform float uSala; void main(){ vec4 c = mA*vec4(vW, 1.); vec2 u = c.xy/c.w*.5 + .5; vec3 a = texture2D(tA, u).rgb; if (vW.z < 1.3) a = mix(texture2D(tA, u + vec2(0., .012)).rgb, a, .3); gl_FragColor = vec4(a*uSala*1.25*vO, 1.); }' })); m.frustumCulled = false; scena.add(m); return m; });

  // ───────── loro due: il filmato vivo e' il palco. Bordi sciolti nel nero, base sotto il filo del palcoscenico
  const nero = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); nero.needsUpdate = true;
  const PALCO_Y = 3.2, tg = { ...TAGLI[taglio] }, loro = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { v: { value: nero }, sf: { value: new THREE.Vector2(...tg.sfuma) } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
    fragmentShader: 'uniform sampler2D v; uniform vec2 sf; varying vec2 u; void main(){ vec3 c = texture2D(v, u).rgb; c = mix(c/12.92, pow((c + .055)/1.055, vec3(2.4)), step(.04045, c)); float f = smoothstep(0., sf.x, u.x)*smoothstep(0., sf.x, 1. - u.x)*smoothstep(0., sf.y, 1. - u.y); gl_FragColor = vec4(c*f, 2.); }' }));
  loro.rotation.set(PI / 2, 0, 0); loro.frustumCulled = false; scena.add(loro); const mettiLoro = () => { loro.scale.set(tg.w, tg.h, 1); loro.position.set(0, PALCO_Y, tg.z + tg.h / 2); }; mettiLoro();

  // ───────── i due seguipersona: coni di luce che partono dagli angoli dell'arco e arrivano dove guarda la mano
  const cono = new THREE.CylinderGeometry(.09, 1, 1, 48, 1, true); cono.translate(0, -.5, 0); cono.rotateX(-PI / 2);
  const fari = [-1, 1].map((l) => { const m = new THREE.Mesh(cono, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uI: { value: 0 }, c: { value: new THREE.Color('#ffe9d6') }, uT: U.uT, uP: { value: V(5.2, 1.15, 9) } },
      vertexShader: 'varying vec3 vN; varying vec3 vP; varying float l; varying vec3 vW; void main(){ l = position.z; vec4 w = modelMatrix*vec4(position, 1.); vW = w.xyz; vec4 v = viewMatrix*w; vP = v.xyz; vN = normalMatrix*vec3(normal.xy, 0.); gl_Position = projectionMatrix*v; }',
      fragmentShader: `varying vec3 vN; varying vec3 vP; varying float l; varying vec3 vW; uniform float uI, uT; uniform vec3 c, uP; ${RUMORE} void main(){ vec3 g = cameraPosition + (vW - cameraPosition)*(3.2 - cameraPosition.y)/max(.01, vW.y - cameraPosition.y); float lib = 1. - .88*smoothstep(uP.x + .4, uP.x - .1, abs(g.x))*smoothstep(uP.y - .6, uP.y + .2, g.z)*step(.01, vW.y - cameraPosition.y); float f = abs(dot(normalize(vN), normalize(vP))); float fu = .45 + 1.1*n3(vW*.6 + vec3(uT*.08, -uT*.14, uT*.05)); float r1 = clamp(1. - l, 0., 1.), a = pow(clamp(f, 0., 1.), 2.6)*(pow(r1, 2.2)*1.1 + .16)*smoothstep(1., .82, l)*fu*smoothstep(.15, 2.6, -vP.z); gl_FragColor = vec4(c*a*uI*lib, 1.); }` })); m.position.set(l * 5.3, -.6, 9.4); m.frustumCulled = false; m.renderOrder = 5; scena.add(m); return m; });

  // ───────── dopo il disegno: 1) i contorni e la bruciatura, 2) il filtro, 3) il bagliore, 4) la pellicola
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qS = new THREE.Scene().add(quad), qC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false;
  const pass = (f, u) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 u; ' + f }), HF = { type: THREE.HalfFloatType, depthBuffer: false }, v2 = () => new THREE.Vector2();
  const RT = { l: new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), c: new THREE.WebGLRenderTarget(4, 4, HF), q: new THREE.WebGLRenderTarget(4, 4, HF), b1: new THREE.WebGLRenderTarget(4, 4, HF), b2: new THREE.WebGLRenderTarget(4, 4, HF), b3: new THREE.WebGLRenderTarget(4, 4, HF), b4: new THREE.WebGLRenderTarget(4, 4, HF) };
  RT.m = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); RT.m.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const sfoca = 'uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = texture2D(t, u).rgb*.1964; c += (texture2D(t, u + d*1.41).rgb + texture2D(t, u - d*1.41).rgb)*.2969; c += (texture2D(t, u + d*3.29).rgb + texture2D(t, u - d*3.29).rgb)*.0945; c += (texture2D(t, u + d*5.2).rgb + texture2D(t, u - d*5.2).rgb)*.0104; gl_FragColor = vec4(c, 1.); }';
  const F = {
    // r = contorno, g = quanto scotta, b = quanto e' vero (1 = fuori dal filtro), a = il filo di brace al bordo
    linee: pass(`uniform sampler2D t, z; uniform vec2 px; uniform mat4 inv; uniform vec3 occhio, uMira, piano; uniform vec4 quale; uniform vec2 uPool, nf; uniform float uT, spes, fronte, uLoro, uSu, vero;
      ${RUMORE} ${TONO}
      float D(vec2 q){ return texture2D(z, q).r; } float L(vec2 q){ return pow(luma(tono(texture2D(t, q).rgb)), .4545); }
      void main(){
        vec2 o = px*spes; float d0 = D(u);
        float dl = D(u + vec2(-o.x, 0.)), dr = D(u + vec2(o.x, 0.)), du = D(u + vec2(0., o.y)), dd = D(u + vec2(0., -o.y)), a1 = D(u + o), a2 = D(u - o), a3 = D(u + vec2(o.x, -o.y)), a4 = D(u + vec2(-o.x, o.y));
        float zv = nf.x*nf.y/(nf.y - d0*(nf.y - nf.x)), k = (nf.y - nf.x)/(nf.x*nf.y)*zv, lap = (max(dl + dr - 2.*d0, du + dd - 2.*d0) + .7*max(a1 + a2 - 2.*d0, a3 + a4 - 2.*d0))*k;   // 1/z e' lineare sui piani: niente righe false su muri e pavimento, e la riga sta solo dalla parte vicina
        float sag = smoothstep(.035, .11, lap);
        vec2 p2 = px*spes*1.15; float tl = L(u + vec2(-p2.x, p2.y)), tc = L(u + vec2(0., p2.y)), tr = L(u + p2), ml = L(u + vec2(-p2.x, 0.)), mr = L(u + vec2(p2.x, 0.)), bl = L(u - p2), bc = L(u + vec2(0., -p2.y)), br = L(u + vec2(p2.x, -p2.y));
        float g = length(vec2((tr + 2.*mr + br) - (tl + 2.*ml + bl), (tl + 2.*tc + tr) - (bl + 2.*bc + br))), lu = smoothstep(.16, .50, g);
        vec4 q = inv*vec4(u*2. - 1., d0*2. - 1., 1.); vec3 w = q.xyz/q.w;
        // il fuoco corre lungo i contorni: rumore fermo nella sala, che sale piano
        float n1 = n3(w*vec3(1.5, 1.5, 1.9) + vec3(0., 0., -uT*.42)), n2 = n3(w*vec3(5.2) + vec3(uT*.2, 0., -uT*1.1)), vivo = n1*.68 + n2*.32;
        float e = max(sag, lu*.85)*step(d0, .99999); e *= mix(.30, 1.25, smoothstep(.24, .66, vivo))*(.86 + .28*fract(sin(dot(floor(gl_FragCoord.xy/5.), vec2(12.99, 78.23)) + floor(uT*9.))*43758.5));
        float kl = step(abs(w.y - 3.2), .05)*step(abs(w.x), piano.x)*step(piano.y, w.z)*step(w.z, piano.z), lon = distance(w, vec3(0., 1., 2.4)) + (n1 - .5)*2.6, acceso = max(kl, smoothstep(fronte, fronte - .7, lon)), miccia = exp(-abs(lon - fronte)*1.5)*step(lon, fronte + .5)*(1. - kl); e = max(e*acceso, miccia*max(sag, lu*.6)); e *= kl > .5 ? smoothstep(.02, .16, min(piano.x - abs(w.x), min(w.z - piano.y, piano.z - w.z))) : 1. - step(3.05, w.y); e *= mix(1., .55, smoothstep(7., 17., zv))*(1. - .35*uSu)*mix(1., smoothstep(-17.9, -16.9, w.y)*smoothstep(11.4, 10.4, w.z), uSu);
        // la pozza di luce della mano: una palla nella sala, col bordo che brucia
        vec3 qd = w - uMira; float n = n3(w*2.3 + vec3(0., 0., -uT*.6))*.62 + n3(w*7.1 + vec3(uT*.3, 0., -uT*1.2))*.26 - .44, m = 1. - length(qd*vec3(1., 1., .75))/uPool.x + n*.62 - uSu*3.*max(smoothstep(1.2, 1.7, w.z), smoothstep(-2.4, -1.8, w.y)); float ks = smoothstep(0., .06, m)*uPool.y, gm = clamp(length(vec2(dFdx(m), dFdy(m))), .0012, .03), an = (exp(-pow((m/gm + 1.)/(1.5*spes), 2.)) + .16*exp(-abs(m)*16.))*uPool.y;
        // la poltrona sotto la mano e' sempre vera, tutta intera
        vec3 qs = abs(w - quale.xyz); float kp = quale.w*step(qs.x, .30)*step(qs.y, .42)*step(w.z, quale.z + 1.2); ks = max(ks, kp); an *= 1. - kp;
        // il palco: loro due non hanno filtro
        if (kl > .5) { if (uLoro > .999) { ks = 1.; an = 0.; } else { float b = uLoro*1.42 - .16 - (n3(w*vec3(.9, 1., 1.3))*.62 + n3(w*4.1 + 5.)*.28 + n3(w*13.)*.10), gb = clamp(length(vec2(dFdx(b), dFdy(b))), .0008, .05); ks = smoothstep(0., .03, b); an = (exp(-pow((b/gb + 1.)/(1.8*spes), 2.)) + .17*exp(-abs(b)*17.))*step(.002, uLoro); } }
        // il finale: la sala intera brucia via il filtro, dal palco fino al tuo posto
        if (vero > .01) { float bv = (vero - lon - (n3(w*1.9)*.7 + n3(w*6.)*.3 - .5)*1.6), gv = clamp(length(vec2(dFdx(bv), dFdy(bv))), .002, .2); ks = max(ks, smoothstep(0., .12, bv)); an = max(an, (exp(-pow((bv/gv + 1.)/(1.6*spes), 2.)) + .16*exp(-abs(bv)*3.))*(1. - kl)); }
        float caldo = clamp(smoothstep(.50, .80, vivo)*.75 + exp(-max(-m, 0.)*2.6)*.85*uPool.y + miccia*2., 0., 1.);
        gl_FragColor = vec4(clamp(e, 0., 1.)*(1. - ks), caldo, ks > .001 ? .5 + .5*ks : .5*(1. - max(max(exp(-max(-m, 0.)*2.4)*.82*uPool.y, 1. - acceso), .62*smoothstep(1.2, 2.2, -w.y)*smoothstep(1.7, 2.6, w.z)*smoothstep(3.4, 4.6, abs(w.x)))), an); }`,
      { t: { value: RT.m.texture }, z: { value: RT.m.depthTexture }, px: { value: v2() }, inv: { value: new THREE.Matrix4() }, occhio: { value: V() }, uMira: U.uMira, uPool: U.uPool, uT: U.uT, uSu: U.uSu, piano: { value: V() }, quale: { value: new THREE.Vector4(0, 0, 0, 0) }, nf: { value: new THREE.Vector2(cam.near, cam.far) }, spes: { value: 1.2 }, fronte: { value: 99 }, uLoro: { value: 1 }, vero: { value: 0 } }),
    filtro: pass(`uniform sampler2D t, li; uniform vec2 px; uniform float grigi, forza; ${TONO}
      void main(){ vec4 l = texture2D(li, u); float e = l.r*.25; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) if (i != 0 || j != 0) e += texture2D(li, u + vec2(i, j)*px).r*((i == 0 || j == 0) ? .125 : .0625); e = min(1., e*1.45);
        vec4 q = texture2D(t, u); vec3 s = mix(tono(q.rgb), min(q.rgb, vec3(1.)), clamp(q.a - 1., 0., 1.)); float vero = clamp(l.b*2. - 1., 0., 1.), arso = clamp(1. - l.b*2., 0., 1.), y = pow(dot(s, vec3(.52, .40, .08)), .4545)*(1. - .74*arso), bw = pow(smoothstep(.05, .80, y), 1.12); vec3 f = vec3(1., .955, .92)*pow(bw, 2.2)*grigi*(1. - .75*smoothstep(0., .9, l.a));
        vec3 rosso = mix(vec3(.50, .0215, .0140), vec3(1.55, .235, .045), l.g*l.g); f = max(f, rosso*e*forza);
        gl_FragColor = vec4(mix(f, s, vero) + vec3(1.9, .34, .06)*l.a, 1.); }`, { t: { value: RT.m.texture }, li: { value: RT.l.texture }, px: { value: v2() }, grigi: { value: .8 }, forza: { value: 1 } }),
    lum: pass('uniform sampler2D t; void main(){ vec3 c = min(texture2D(t, u).rgb, vec3(6.)); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c*smoothstep(.30, 1.5, l), 1.); }', { t: { value: RT.c.texture } }),
    sfo: pass(sfoca, { t: { value: null }, d: { value: v2() } }),
    fin: pass(`uniform sampler2D t, li, b, b2, primo; uniform vec4 copre, st[18]; uniform vec2 px; uniform float uT, vela, piede, cima, scala, strap; float h(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
      vec3 quadro(vec2 u){ float k = clamp(texture2D(li, u).b*2. - 1., 0., 1.); vec3 s = texture2D(t, u).rgb + (texture2D(b, u).rgb*.42 + texture2D(b2, u).rgb*.34)*mix(1., .30, k); vec2 v = u - .5; s *= 1. - dot(v, v)*.42; s *= 1. - piede*smoothstep(cima, .06, u.y); s = min(s, 1.)*vela;
        s = mix(s*12.92, 1.055*pow(max(s, vec3(1e-5)), vec3(1./2.4)) - .055, step(.0031308, s)); return s + (h(floor(gl_FragCoord.xy/scala) + fract(uT*24.)*91.) - .5)*mix(.062, .018, k); }
      void main(){ if (strap <= 0.) { gl_FragColor = vec4(quadro(u), 1.); return; }
        float dx = 0., p = 0., lato = 1.; for (int i = 0; i < 18; i++) { vec4 s = st[i]; if (u.y >= s.x && u.y < s.y) { p = clamp((strap*1.05 - abs(s.x + s.y - 1.)*.35 - s.z*.15)*1.9, 0., 1.); dx = s.w*p*p*p*1.2 + (h(vec2(float(i)*1.7, floor(uT*20.))) - .5)*(.004 + .016*smoothstep(0., .1, strap))*(1. - p); lato = sign(s.w); } }
        float x = u.x - dx, fuori = max(-x, x - 1.); vec2 w = (u - .5)*(1. - .05*(1. - strap)*(1. - strap)) + .5; vec3 film = texture2D(primo, copre.xy + w*copre.zw).rgb*mix(.45, 1., smoothstep(.15, .8, strap)), c = fuori > 0. ? film : quadro(vec2(x, u.y));
        gl_FragColor = vec4(mix(c, vec3(.878, .267, .173), step(abs(fuori), px.x*1.6*scala)*step(.0001, p)*step(p, .9999)), 1.); }`, { t: { value: RT.c.texture }, li: { value: RT.l.texture }, b: { value: RT.b2.texture }, b2: { value: RT.b4.texture }, primo: { value: nero }, copre: { value: new THREE.Vector4(0, 0, 1, 1) }, px: { value: v2() }, strap: { value: 0 }, st: { value: (() => { const R = casuale(11), s = []; for (let y = 0; s.length < 18;) { const a = s.length > 16 ? 1.001 : Math.min(1.001, y + .014 + R() * .095); s.push(new THREE.Vector4(y, a, R(), (R() < .5 ? -1 : 1) * (.8 + R() * .8))); y = a; } return s; })() }, uT: U.uT, vela: { value: 1 }, piede: { value: .5 }, cima: { value: .4 }, scala: { value: 1 } }) };
  const dis = (m, rt) => { quad.material = m; r.setRenderTarget(rt); r.render(qS, qC); };

  // ───────── camere
  // l'apertura: camera in bolla (le colonne dell'arco restano dritte), dietro le file, con loro due grandi in mezzo e le poltrone sotto
  const EROE = { quadro: { x: 0, y: -12.2, z: 1.46, orizzonte: .625, largo: (a) => Math.min(.94, 1.1 / a) }, telefono: { x: .72, y: -12.2, z: 1.62, orizzonte: .60, largo: (a) => Math.min(1.04, 1.04 - (a - .60) * 1.3) } };
  const punt = { x: 0, y: 0, sx: 0, sy: 0, on: 0, t: -99 }, staz = { pos: V(), q: new THREE.Quaternion(), fov: 50, sh: 0, sx: 0, sh0: 0, sx0: 0 }, da = { pos: V(), q: new THREE.Quaternion(), fov: 50, sh: 0, sx: 0 }, aM = new THREE.Matrix4(), raggio = new THREE.Raycaster();
  let dpr = 1, resa = 1, utile = 0, primo = null, W = 0, H = 0, tempo = 0, ultimo = 0, ema = 16, conta = 0, preparato = false, fermoTempo = false;
  const inquadraPrimo = () => { if (!primo) return; const { w, h, fuoco: [fx, fy] } = primo, a = W / H; let ww = w, hh = w / a; if (hh > h) { hh = h; ww = h * a; } F.fin.uniforms.copre.value.set((w - ww) * fx / w, 1 - ((h - hh) * fy + hh) / h, ww / w, hh / h); };
  const misura = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (w === W && h === H && misura.d === resa) return false; W = w; H = h; misura.d = resa; if (!w || !h) return false; dpr = Math.min(clamp(devicePixelRatio || 1, piccolo ? 1 : 1.5, 2), Math.sqrt((piccolo ? 1.7e6 : 4.2e6) / (w * h))) * resa; inquadraPrimo(); U.uTetto.value = w < h ? 1 : 0; r.setPixelRatio(dpr); r.setSize(w, h, false); const x = Math.round(w * dpr), y = Math.round(h * dpr); for (const k of ['m', 'l', 'c']) RT[k].setSize(x, y); for (const k of ['q', 'b1', 'b2']) RT[k].setSize(x >> 2, y >> 2); RT.b3.setSize(x >> 4, y >> 4); RT.b4.setSize(x >> 4, y >> 4); F.linee.uniforms.px.value.set(1 / x, 1 / y); F.filtro.uniforms.px.value.set(1 / x, 1 / y); F.fin.uniforms.px.value.set(1 / x, 1 / y); F.linee.uniforms.spes.value = Math.max(1, dpr * .72); F.fin.uniforms.scala.value = Math.max(1, dpr); cam.aspect = w / h; return true; };
  const largoF = (f) => 2 * Math.atan(Math.tan(f * PI / 360) * Math.pow(clamp(1.7 / cam.aspect, 1, 3), .62)) * 180 / PI, guarda = (o, x, y, z, su = V(0, 0, 1)) => { aM.lookAt(o.pos, tA.set(x, y, z), su); o.q.setFromRotationMatrix(aM); };
  const alta = () => utile ? Math.min(1, utile / H) : 1;
  const stEroe = (o) => { const e = EROE[taglio], D = PALCO_Y - e.y; o.pos.set(e.x, e.y, e.z); guarda(o, e.x, PALCO_Y, e.z); const mezzo = tg.w / (2 * D * e.largo(cam.aspect)); o.fov = 2 * Math.atan(mezzo / cam.aspect) * 180 / PI; o.sh = .5 - e.orizzonte * alta(); o.sx = -e.x / D / (2 * mezzo); };
  const stSeduto = (o, i) => { const f = posti[i].f; o.pos.set(clamp(f.x, -LATO(f.y), LATO(f.y)), f.y + AVANTI, f.z + OCCHIO); guarda(o, lerp(f.x, 0, .85), 3, lerp(3.55, 3.15, liscia(f.y, -8, -3))); const a = liscia(f.y, -9, -2.9); o.fov = cam.aspect < .8 ? lerp(56, 78, a) : largoF(lerp(50, 64, a)); o.sh = (cam.aspect < .8 ? .13 : .06) + (1 - alta()) / 2; o.sx = 0; };
  const stAlto = (o) => { const st = cam.aspect < 1, z = st && scelta.zona; o.sh = (st ? .12 : .075) + (1 - alta()) / 2; o.sx = 0; if (z) { o.pos.set(z.x, z.y - 7.2, 10.4); guarda(o, z.x, z.y + .2, .5); o.fov = 40; return; } o.pos.set(0, st ? -27 : -25.4, st ? 24.5 : 14.4); guarda(o, 0, st ? -5.6 : -6.6, st ? 0 : 1); o.fov = st ? clamp(2 * Math.atan(.30 / cam.aspect) * 180 / PI, 52, 70) : Math.max(49, 2 * Math.atan(.74 / cam.aspect) * 180 / PI); };
  const stazione = (o) => scelta.modo === 'eroe' ? stEroe(o) : scelta.modo === 'alto' ? stAlto(o) : stSeduto(o, scelta.posto);
  const sposta = (s, x) => { if (Math.abs(s) + Math.abs(x) > .0005) cam.setViewOffset(W, H, x * W, s * H, W, H); else if (cam.view) cam.clearViewOffset(); };
  const vola = (modo, dur) => { if (calma) dur = .001; fin.meta = 0; da.pos.copy(cam.position); da.q.copy(cam.quaternion); da.fov = cam.fov; da.sh = staz.sh0; da.sx = staz.sx0; scelta.modo = modo; scelta.da0 = scelta.su; scelta.t = 0; scelta.dur = dur; scelta.sopra = -1; };
  const tutta = () => { scelta.zona = null; punt.on = 0; suZona(false); vola('alto', 1.1); }, dallAlto = (dur = 1.9) => { scelta.zona = null; if (cam.aspect < 1) punt.on = 0; suZona(false); vola('alto', dur); }, siediti = (n, dur) => { const i = typeof n === 'number' ? n : posti.findIndex((q) => q.n === n); if (i < 0) return; scelta.posto = i; punt.on = 0; vola('seduto', dur || (scelta.modo === 'eroe' ? 1.7 : 2.3)); suScelto(posti[i].n); }, eroe = (dur = 1.7) => { scelta.zona = null; vola('eroe', dur); };

  // l'ingresso: incollati a loro due, nel filtro. Il filtro brucia via e, nello stesso gesto, la camera arretra sopra le file e si siede; intanto i contorni si accendono dal palco verso di te
  const INIZIO = { quadro: { D: 6.4, largo: 7.7, z: 3.1, base: 1.72 }, telefono: { D: 6.2, largo: 4.25, z: 2.9, base: 1.2 } }, FINE = { quadro: { largo: 4.2, z: 4.75 }, telefono: { largo: 1.72, z: 5.08 } };
  const ing = { t: 1, dur: 3.05, v: 1, detto: true, attesa: 0 }, usc = { x: 0, meta: 0 }, fin = { r: 0, meta: 0 }, arretra = curva(.55, 0, .12, 1), sq = new THREE.Quaternion(), dritta = () => { aM.lookAt(tA.set(0, 0, 0), tB.set(0, 1, 0), d.set(0, 0, 1)); return sq.setFromRotationMatrix(aM); };
  function ingresso(dt) {
    ing.t = Math.min(1, ing.t + dt * ing.v / (ing.dur + ing.attesa)); const s = ing.t * (ing.dur + ing.attesa) - ing.attesa, I = INIZIO[taglio], lg = Math.max(I.largo, Math.min(5.6, tg.h - .6) * cam.aspect * .62) * (.955 + .045 * liscia(s, -ing.attesa, .5)), oz = 1 - (I.z - I.base) * cam.aspect / lg, p = arretra(clamp((s - .22) / 2.6, 0, 1)), l = F.linee.uniforms, m1 = Math.tan(cam.fov * PI / 360) * cam.aspect, Dh = PALCO_Y - cam.position.y;
    const D = lerp(I.D, Dh, p), mezzo = Math.exp(lerp(Math.log(lg), Math.log(2 * m1 * Dh), p)) / (2 * D), ex = EROE[taglio].x * p; cam.position.set((cam.position.x - EROE[taglio].x) * p + ex, PALCO_Y - D, lerp(I.z, cam.position.z, p)); cam.fov = 2 * Math.atan(mezzo / cam.aspect) * 180 / PI;
    sq.copy(cam.quaternion); cam.quaternion.copy(dritta()).slerp(sq.clone(), 1); staz.sh0 = lerp(.5 - oz * alta(), staz.sh0, p); staz.sx0 = -ex / D / (2 * mezzo);
    l.uLoro.value = liscia(s, .26, .86); l.fronte.value = s >= 2.75 ? 99 : lerp(2.2, 21, clamp((s - .55) / 2.2, 0, 1) ** 1.25); luci.fascio = liscia(s, 2.0, 2.8);
    if (!ing.detto && s > 1.72) { ing.detto = true; suMomento('scritte'); } if (ing.t >= 1) { l.uLoro.value = 1; l.fronte.value = 99; luci.fascio = 1; suMomento('fine'); }
  }
  // l'uscita: la camera passa in mezzo a loro due ed entra nel ledwall, che si strappa sul primo fotogramma del film
  const ero = { pos: V(), q: new THREE.Quaternion(), fov: 50, sh: 0, sx: 0 };
  function esce() {
    const E = FINE[taglio], s = clamp(usc.x / .80, 0, 1), k = s * s * (3 - 2 * s); stEroe(ero); const D0 = PALCO_Y - cam.position.y, m1 = Math.tan(ero.fov * PI / 360) * cam.aspect, De = E.largo / (2 * m1), D = D0 * (De / D0) ** k, p = clamp((D0 - D) / (D0 - De), 0, 1);
    cam.position.set(cam.position.x * (1 - p), PALCO_Y - D, lerp(cam.position.z, E.z, p)); sq.copy(cam.quaternion); cam.quaternion.copy(sq.clone().slerp(dritta(), p)); cam.fov = lerp(cam.fov, ero.fov, p); staz.sh0 = lerp(staz.sh0, (1 - alta()) / 2, p); staz.sx0 *= 1 - p;
  }

  // la poltrona sotto la mano: la scatola piu' vicina lungo lo sguardo; dall'alto vale anche toccare il corridoio
  const suolo = new THREE.Plane(V(0, 0, 1), -.55), colpo = V(), HX = .275, HY = .30, HZ = .97;
  const scatola = (o, v, f) => { let a = 0, b = 60; for (const [p, q, lo, hi] of [[o.x, v.x, f.x - HX, f.x + HX], [o.y, v.y, f.y - HY, f.y + HY], [o.z, v.z, .1, HZ]]) { if (Math.abs(q) < 1e-6) { if (p < lo || p > hi) return -1; continue; } let t0 = (lo - p) / q, t1 = (hi - p) / q; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); b = Math.min(b, t1); if (a > b) return -1; } return a; };
  const sotto = () => { raggio.setFromCamera({ x: punt.x, y: -punt.y }, cam); const o = raggio.ray.origin, v = raggio.ray.direction; let m = 60, chi = -1; for (let i = 0; i < N; i++) { const q = posti[i]; if (q.g || (scelta.modo === 'seduto' && i === scelta.posto)) continue; const t = scatola(o, v, q.f); if (t > .35 && t < m) { m = t; chi = i; } } if (chi < 0 && scelta.modo === 'alto' && raggio.ray.intersectPlane(suolo, colpo)) { let l0 = 1.35; for (let i = 0; i < N; i++) { const q = posti[i]; if (q.g) continue; const l = Math.hypot(q.f.x - colpo.x, (q.f.y - colpo.y) * .8); if (l < l0) { l0 = l; chi = i; } } } return chi; };
  // dove finisce la luce: sulla poltrona, sul pavimento, sul muro. Sul palco no: li' c'e' gia' il vero
  const dove = V(), arriva = () => { const o = raggio.ray.origin, v = raggio.ray.direction; let t = 99; const prova = (k, dentro) => { if (k > .4 && k < t) { tB.copy(o).addScaledVector(v, k); if (!dentro || dentro(tB)) t = k; } }; if (v.z < -.001) prova((.45 - o.z) / v.z); for (const s of [-1, 1]) { prova((s * 7.2 - o.x) / v.x, (p) => p.y < .6 && ((p.z > 4.1 && p.z < 5.7) || (p.z > 8 && p.z < 9.6))); prova((s * 9.3 - o.x) / v.x); } if (v.y > 0) { const k = (.45 - o.y) / v.y; tB.copy(o).addScaledVector(v, k); if (k < t && Math.abs(tB.x) < 5.5 && tB.z > 1.15 && tB.z < 9.6) return false; prova(k); } if (v.z > .001) prova((12.6 - o.z) / v.z); if (t > 60) return false; dove.copy(o).addScaledVector(v, t); return true; };

  let seduta = 0; const mira = V(0, -6.5, .6), meta = V(0, -6.5, .6), pool = { r: 1.5, f: 0 };
  function scegli(dt) {
    scelta.t = Math.min(1, scelta.t + dt / scelta.dur); const e = morbida(scelta.t), alt = scelta.modo === 'alto'; scelta.su = alt ? Math.max(scelta.da0, liscia(e, 0, .30)) : Math.min(scelta.da0, 1 - liscia(e, .66, .98));
    stazione(staz); cam.position.lerpVectors(da.pos, staz.pos, e); if (scelta.modo === 'seduto') { cam.position.z += Math.sin(e * PI) * .5; cam.position.y -= Math.sin(e * PI) * .9 * (1 - e); } cam.quaternion.slerpQuaternions(da.q, staz.q, liscia(e, 0, 1)); cam.fov = lerp(da.fov, staz.fov, e); staz.sh0 = lerp(da.sh, staz.sh, e); staz.sx0 = lerp(da.sx, staz.sx, e);
    // la mano sposta la testa, e la camera respira sempre
    punt.sx += ((punt.on ? punt.x : 0) - punt.sx) * (1 - Math.exp(-dt * 3)); punt.sy += ((punt.on ? punt.y : 0) - punt.sy) * (1 - Math.exp(-dt * 3)); const vivo = e * (scelta.modo === 'eroe' ? 1 : .35);
    cam.position.x += (punt.sx * .42 + Math.sin(tempo * .31) * .10) * vivo; cam.position.z += (-punt.sy * .10 + Math.sin(tempo * .43 + 1) * .025) * vivo; cam.position.y += Math.sin(tempo * .24) * .10 * vivo;
    if (scelta.modo === 'eroe') cam.rotateY(Math.atan2(cam.position.x - staz.pos.x, PALCO_Y - staz.pos.y) * e * .92); else { cam.rotateY(-punt.sx * (alt ? .03 : .10) * e); cam.rotateX(-punt.sy * (alt ? .02 : .05) * e); }
    if (scelta.t >= 1 && scelta.avvisa) { scelta.avvisa = false; if (!alt) suArrivo(posti[scelta.posto].n); }
    if (ing.t < 1) ingresso(dt); usc.x += (usc.meta - usc.x) * (1 - Math.exp(-dt * 11)); if (Math.abs(usc.meta - usc.x) < .0008) usc.x = usc.meta; if (usc.x > 0) esce(); F.fin.uniforms.strap.value = clamp((usc.x - .60) / .40, 0, 1);
    sposta(staz.sh0, staz.sx0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();

    // la luce: segue la mano; se la mano non c'e' (o sta sul palco) passa da sola sulle file
    const attiva = punt.on && scelta.t > .6 && ing.t >= 1 && usc.meta < .04 && !fin.meta, v = attiva ? sotto() : -1; if (v !== scelta.sopra) { scelta.sopra = v; suSopra(v < 0 ? null : posti[v].n); }
    let mia = false; if (attiva) { raggio.setFromCamera({ x: punt.x, y: -punt.y }, cam); if (v >= 0) { meta.set(posti[v].f.x, posti[v].f.y, .62); mia = true; } else if (arriva()) { meta.copy(dove); mia = true; } }
    if (!mia) { const k = tempo * .42, st = cam.aspect < 1; if (alt) meta.set(Math.sin(k * 1.1) * (st ? 4 : 5.8), -8.6 + Math.sin(k * .71 + 1) * 5, .6); else if (scelta.modo === 'seduto') { const f = posti[scelta.posto].f; meta.set(f.x * .5 + Math.sin(k) * 3.4, Math.min(-3, f.y + 3.2 + Math.sin(k * .63) * 1.1), .6); } else meta.set((st ? 1.1 : 0) + Math.sin(k) * (st ? 1.7 : 4.2), (st ? -7.4 : -6.6) + Math.sin(k * .57 + .6) * 1.8, .6); }
    mira.lerp(meta, 1 - Math.exp(-dt * (mia ? 9 : 2.4))); const rv = alt ? 2.35 : mia ? 1.45 : 1.7; pool.r += (rv - pool.r) * (1 - Math.exp(-dt * 4)); pool.f += (1 - pool.f) * (1 - Math.exp(-dt * 2.2)); U.uMira.value.copy(mira); const acc = pool.f * luci.fascio * (1 - clamp(usc.x * 3, 0, 1)) * (1 - clamp(fin.r / 8, 0, 1)); U.uPool.value.set(pool.r, acc);
    mano.position.set(mira.x * .55, mira.y - 4.6, 9.6); mano.target.position.copy(mira); mano.angle = Math.atan(pool.r * 1.25 / mano.position.distanceTo(mira)); mano.intensity = luci.mano * acc * (alt ? .85 : scelta.modo === 'seduto' ? (cam.aspect < .8 ? .5 : .72) : 1); mano.shadow.camera.far = 16;
    fari.forEach((m, i) => { d.copy(mira); d.z = Math.max(0, d.z - .5); m.lookAt(d); const l = m.position.distanceTo(d); m.scale.set(pool.r * .8, pool.r * .8, l * 1.02); m.material.uniforms.uP.value.set(tg.w / 2, 1.15, tg.z + tg.h); m.material.uniforms.uI.value = luci.raggi * acc * (1 - .85 * scelta.su); m.visible = m.material.uniforms.uI.value > .003; });
    const k1 = 1 - Math.exp(-dt * 10); for (let i = 0; i < N; i++) { const q = posti[i], su = i === v; q.alza += ((su ? (alt ? .8 : .10) : 0) - q.alza) * k1; q.luce += ((su ? 1.6 : 0) - q.luce) * k1; }
    const Q = F.linee.uniforms.quale.value; if (v >= 0) { const f = posti[v].f; Q.set(f.x, f.y, posti[v].alza, Math.min(1, Q.w + dt * 8)); } else Q.w = Math.max(0, Q.w - dt * 6);
  }
  const luci = { mano: 760, fascio: 1, raggi: .12, sala: .26, salaVera: .62, contro: 460 };
  function stato(dt) {
    U.uT.value = tempo; scegli(dt); U.uSu.value = scelta.su; if (scelta.t >= 1) scelta.via = 0; U.uVia.value = scelta.via || Math.min(1, scelta.su * 2.5);
    U.uSala.value = luci.sala * lerp(1, .8, scelta.su); contro.intensity = luci.contro * lerp(1, .5, scelta.su); alto.intensity = lerp(60, 150, scelta.su); emi.intensity = lerp(.22, .55, scelta.su);
    fin.r = fin.meta ? Math.min(34, fin.r + dt * (3 + fin.r * .9)) : Math.max(0, fin.r - dt * 40); F.linee.uniforms.vero.value = fin.r; const fv = liscia(fin.r, 1, 18); U.uSala.value = lerp(U.uSala.value, luci.salaVera, fv); contro.intensity *= 1 + .5 * fv; emi.intensity = lerp(emi.intensity, .5, fv);
    const l = F.linee.uniforms; l.inv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); l.occhio.value.copy(cam.position); l.piano.value.set(tg.w / 2, Math.max(1.15, tg.z), tg.z + tg.h); { const st = cam.aspect < .8, sed = scelta.modo === 'seduto' && !fin.meta ? 1 : 0; seduta += (sed - seduta) * (1 - Math.exp(-dt * 4)); F.fin.uniforms.piede.value = lerp(st ? .86 : .66, .35, scelta.su); F.fin.uniforms.cima.value = lerp(.40, st ? .68 : .52, seduta); }
  }
  function disegna(rt = null) {
    r.info.reset(); r.shadowMap.needsUpdate = true; r.setRenderTarget(RT.m); r.render(scena, cam); dis(F.linee, RT.l); dis(F.filtro, RT.c); dis(F.lum, RT.q);
    const s = F.sfo.uniforms, bl = (a, b, w, h, x, y) => { s.t.value = a.texture; s.d.value.set(x / w, y / h); dis(F.sfo, b); }, q = RT.q, e = RT.b3; bl(q, RT.b1, q.width, q.height, 1, 0); bl(RT.b1, RT.b2, q.width, q.height, 0, 1); bl(RT.b2, e, e.width, e.height, .6, 0); bl(e, RT.b4, e.width, e.height, 0, 1); bl(RT.b4, e, e.width, e.height, 1.6, 0); bl(e, RT.b4, e.width, e.height, 0, 1.6); dis(F.fin, rt);
  }
  // la profondita' vista dal proiettore: dice dove la foto della sala vale e dove qualcosa la copriva
  function* passiPrepara() { const buio = new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide }), spe = [...fari, loro, ...teli]; muovi(true); scena.overrideMaterial = buio; ombre.visible = false; const vis = spe.map((o) => o.visible); spe.forEach((o) => { o.visible = false; });
    const sip = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 8.4), buio); sip.rotation.x = PI / 2; sip.position.set(0, 1.72, 5.33); scena.add(sip); const om = r.shadowMap.enabled; r.shadowMap.enabled = false; r.setRenderTarget(A.rt); r.clear(); r.render(scena, A.c); scena.remove(sip); sip.geometry.dispose(); yield; r.shadowMap.enabled = om; scena.overrideMaterial = null; r.setRenderTarget(null); ombre.visible = true; spe.forEach((o, i) => { o.visible = vis[i]; });
    muovi(); disegna(RT.q); preparato = true; yield; }
  const prepara = () => { for (const _ of passiPrepara()); };
  canvas.addEventListener('webglcontextrestored', () => { preparato = false; });
  let cala = 0, pieno = 1, basta = false;
  function fotogramma(ora) {
    const dt = Math.min(.05, (ora - ultimo) / 1000 || .016); ultimo = ora; if (!fermoTempo && !calma) tempo += dt; misura(); if (!W || !H) return; suPasso(dt); if (!preparato) prepara(); stato(dt); muovi(); disegna();
    ema += (dt * 1000 - ema) * .06; if (++conta > 50 && !fermoTempo) { conta = 0;   // meno punti solo se serve davvero: col risparmio energetico il telefono sta a 30 al secondo comunque, e allora si torna nitidi
      if (cala) { if (ema > cala * .92) { resa = pieno; basta = true; } cala = 0; } if (!basta && ema > 21 && resa > .5) { cala = ema; pieno = resa; resa = Math.max(.5, resa - .16); } }
  }
  const ac = new AbortController(), S = { signal: ac.signal };
  const qui = (e) => { const b = canvas.getBoundingClientRect(); punt.x = (e.clientX - b.left) / b.width * 2 - 1; punt.y = (e.clientY - b.top) / b.height * 2 - 1; punt.on = 1; punt.t = tempo; };
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') qui(e); }, S); canvas.addEventListener('pointerleave', () => { punt.on = 0; }, S); canvas.addEventListener('pointercancel', () => { punt.on = 0; }, S);
  let dito = 0; const molla = () => { clearTimeout(dito); dito = setTimeout(() => { punt.on = 0; }, 1400); }; canvas.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { qui(e); molla(); } }, S); canvas.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') { qui(e); molla(); } }, S);
  canvas.addEventListener('click', (e) => { qui(e); if (scelta.t < .7 || ing.t < 1 || usc.meta > .04 || fin.meta) return; if (cam.view) { cam.updateProjectionMatrix(); } const v = sotto(); if (scelta.modo === 'alto' && cam.aspect < 1 && !scelta.zona) { if (v >= 0) { const f = posti[v].f; scelta.zona = { x: clamp(f.x, -5.6, 5.6), y: clamp(f.y, -15.5, -5) }; suZona(true); vola('alto', 1.1); } } else if (v >= 0) { scelta.avvisa = true; siediti(v); } else if (scelta.modo === 'alto' && scelta.zona) tutta(); }, S);
  let anello = 0; const giro = (o) => { anello = requestAnimationFrame(giro); fotogramma(o); };
  misura(); stEroe(staz); staz.sh0 = staz.sh; staz.sx0 = staz.sx; cam.position.copy(staz.pos); cam.quaternion.copy(staz.q); cam.fov = staz.fov;
  return { N, posti, cam, luci, EROE, tg, mettiLoro, F, U, scelta, pool, mira, contro, info: () => ({ ms: +ema.toFixed(1), dpr, tri: r.info.render.triangles, modo: scelta.modo, posto: posti[scelta.posto].n }),
    /** l'ingresso; salta() lo chiude in un attimo */
    entra: (attesa = 0) => { Object.assign(ing, { t: 0, v: 1, detto: false, attesa }); luci.fascio = 0; pool.f = 1; }, salta: () => { if (ing.t < 1) ing.v = 9; }, dentro: () => ing.t >= 1,
    /** l'uscita, da 0 a 1; secco = senza rincorsa */
    esci: (x, secco) => { usc.meta = clamp(x, 0, 1); if (secco) usc.x = usc.meta; }, uscita: () => usc.x, primo: (img, fuoco = [.5, .5]) => { const x = new THREE.Texture(img); x.colorSpace = THREE.NoColorSpace; x.generateMipmaps = false; x.minFilter = THREE.LinearFilter; x.needsUpdate = true; r.initTexture(x); F.fin.uniforms.primo.value = x; primo = { w: img.naturalWidth || img.width, h: img.naturalHeight || img.height, fuoco }; inquadraPrimo(); },
    /** il finale: dal posto scelto, la sala intera brucia via il filtro */
    finale: ({ posto: n, dur = 2.2 } = {}) => { const i = n ? posti.findIndex((q) => q.n === n) : scelta.posto; if (i >= 0) scelta.posto = i; punt.on = 0; vola('seduto', dur); fin.meta = 1; },
    /** porta la stessa tela dentro un altro contenitore: niente si ricarica */
    sposta: (el, prima = null) => { el.insertBefore(canvas, prima); misura(); }, taglia: (nome) => { taglio = nome; Object.assign(tg, TAGLI[nome]); loro.material.uniforms.sf.value.set(...tg.sfuma); mettiLoro(); }, distruggi: (persa) => { cancelAnimationFrame(anello); anello = 0; ac.abort(); if (persa) return; scena.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); Object.values(RT).forEach((x) => x.dispose()); A.rt.dispose(); r.dispose(); r.forceContextLoss(); },
    dallAlto, tutta, eroe, siediti: (n) => { scelta.avvisa = true; siediti(n); }, fermo: () => scelta.t >= 1, puntatore: (x, y, o = 1) => { punt.x = x; punt.y = y; punt.on = o; punt.t = tempo; },
    // loro due: prima la fotografia, poi il filmato appena gira davvero
    filma: (sorgente) => { let t; if (sorgente instanceof HTMLVideoElement) t = new THREE.VideoTexture(sorgente); else { t = new THREE.Texture(sorgente); t.needsUpdate = true; } t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; loro.material.uniforms.v.value = t; },
    utile: (h) => { utile = h; },
    dove: (n) => { const i = posti.findIndex((q) => q.n === n); if (i < 0) return null; tA.copy(posti[i].f); tA.z = 1.02 + posti[i].alza; tA.project(cam); return { x: (tA.x * .5 + .5) * W, y: (.5 - tA.y * .5) * H }; },
    passo: (dt) => { tempo += dt; fermoTempo = true; misura(); if (!preparato) prepara(); stato(dt); muovi(); disegna(); }, vivi: () => { fermoTempo = false; if (!anello) { ultimo = performance.now(); giro(ultimo); } }, ferma: () => { cancelAnimationFrame(anello); anello = 0; },
    scalda: async () => { const pausa = () => new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 0))); misura(); for (const x of [fotoSala, salaT]) { await pausa(); r.initTexture(x); } r.setRenderTarget(RT.m); await r.compileAsync(scena, cam); for (const [k, m] of Object.entries(F)) { quad.material = m; r.setRenderTarget(k === 'fin' ? null : RT.q); await r.compileAsync(qS, qC); } r.setRenderTarget(null); await pausa(); for (const _ of passiPrepara()) await pausa(); } };
}
