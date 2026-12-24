// sala.js · il Teatro Carani dietro il manifesto strappato: la platea vista dall'alto e la vista da ogni poltrona.
// Sala vera (geometria e foto), 328 posti veri. La sala resta nel filtro Flames; a colori ci sono solo lo schermo gigante e le poltrone sotto la mano.
// Lo schermo gigante mostra lo stesso filmato del manifesto, all'inizio nella stessa posizione: quando la carta si strappa loro due sono già lì, poi la camera arretra e sale sopra le file.
// Safari: mai pow() di negativi, mai smoothstep con i bordi al contrario.
let THREE, lerp, clamp, liscia; const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const casuale = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const OCCHIO = 1.22, AVANTI = .26, LATO = (y) => lerp(4.6, 7.2, liscia(-y, 4, 12));
// metri del Carani: x = destra, y = verso il palco, z = su. Lo schermo sta a y 3.2, il bordo del palco a y 0, la fila A a y -2.95; il pavimento del palco è a 1.15 e le tende si aprono a 5 m dal centro
const LED = 3.2, PAV = 1.15, TENDA = 5, VICINO = 3;
// loro due sullo schermo, in metri: altezza di una testa, quota degli occhi, distanza tra i due, larghezza e base delle lettere. Dall'alto la mantovana copre gli ultimi due metri: lì stanno più bassi
const COMP = [{ testa: 2.2, occhi: 6.4 }, { testa: 2, occhi: 6.08, passo: 4.25, lett: 8.2, base: 1.5 }, { testa: 2.35, occhi: 7.84, passo: 4.7, lett: 9, base: 1.62 }];

const RUMORE = /* glsl */`float h3(vec3 p){ p = fract(p*.3183099 + .1); p *= 17.; return fract(p.x*p.y*p.z*(p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3. - 2.*f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
const TONO = /* glsl */`vec3 tono(vec3 c){ c = clamp(c, 0., 12.); vec3 s = c/(1. + max(c - .62, 0.)*1.15); return mix(s, vec3(1.) - exp(-s*1.02), smoothstep(.5, 1.6, s)); }
float luma(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }`;
const curva = (x1, y1, x2, y2) => (x) => { let t = x; for (let i = 0; i < 7; i++) { const a = 1 - t, f = 3 * a * a * t * x1 + 3 * a * t * t * x2 + t * t * t - x, g = 3 * a * a * x1 + 6 * a * t * (x2 - x1) + 3 * t * t * (1 - x2); t = clamp(t - f / Math.max(1e-3, g), 0, 1); } const a = 1 - t; return 3 * a * a * t * y1 + 3 * a * t * t * y2 + t * t * t; };

/**
 * canvas = la tela · dati = cartella con poltrone e sala · tre = indirizzo di three, qui la versione stretta di js/tre.js (si rifà con strumenti/tre.sh) · lettere = { w, h, tracciati: [[dx, dy, d], …] } i tracciati ufficiali su due righe · calma = riduci movimento
 * respiro(nome) = tra un pezzetto e l'altro della preparazione: chi la usa decide quando si va avanti (solo a riposo, o subito se si è già premuto)
 * suSopra(nome, daSola) = quale poltrona sta sotto la luce · suScelto([nomi]) = ci si siede · suArrivo([nomi]) = si è seduti · suZona(si) = telefono, si è avvicinata una zona · suPasso(dt) = a ogni fotogramma, prima di muovere
 */
export async function creaSala(canvas, { dati = './', tre = new URL('./tre.js', import.meta.url).href, piccolo = false, calma = false, lettere = null, respiro = () => new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 0))), suSopra = () => {}, suArrivo = () => {}, suScelto = () => {}, suZona = () => {}, suPasso = () => {} } = {}) {
  const leggi = (f, t) => fetch(dati + f).then((r) => { if (!r.ok) throw new Error(f); return r[t](); });
  // le due foto grandi: sul telefono a metà misura. Alla scheda video passano a strisce, mandarle intere fermerebbe la pagina
  const immagine = (f, w, h) => leggi(f, 'blob').then((b) => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(piccolo && { resizeWidth: w / 2, resizeHeight: h / 2, resizeQuality: 'high' }) })), strisce = [];
  const tex = (b) => { const t = new THREE.FramebufferTexture(b.width, b.height); Object.assign(t, { flipY: false, generateMipmaps: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, colorSpace: THREE.SRGBColorSpace, anisotropy: 8 }); strisce.push([t, b]); return t; };
  const LOD = ['alta', 'media', 'bassa'];
  const libreria = import(tre).then((m) => { THREE = m; ({ lerp, clamp, smoothstep: liscia } = m.MathUtils); });
  const [info, pose, sedie, capo, corpo, bSala, bFoto, ...pol] = await Promise.all([leggi('poltrona.json', 'json'), leggi('pose.json', 'json'), leggi('sedia.json', 'json'), leggi('sala.json', 'json'), leggi('sala.bin', 'arrayBuffer'), immagine('sala.webp', 2048, 2048), immagine('sala-foto.webp', 2560, 1440), ...LOD.map((l) => leggi(`poltrona-${l}.bin`, 'arrayBuffer'))]); await libreria; await respiro('contesto');

  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: true, stencil: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('webgl2'); await respiro('tela');
  const salaT = tex(bSala), fotoSala = tex(bFoto), r = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false, powerPreference: 'high-performance' }); r.debug.checkShaderErrors = false; r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.info.autoReset = false;
  const scena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .05, 80); cam.up.set(0, 0, 1); scena.background = new THREE.Color(0, 0, 0);
  const U = { uT: { value: 0 }, uSala: { value: 0 }, uSu: { value: 0 }, uTetto: { value: 0 }, uVia: { value: 0 }, uMira: { value: V(0, -6.5, .6) }, uPool: { value: new THREE.Vector2(1.7, 0) } };

  await respiro('luci');
  // ───────── luci: il palco in controluce (disegna i bordi delle poltrone), un taglio dall'alto, e il fascio che segue la mano
  const spot = (c, e, p, t, a, pen, ombra) => { const l = new THREE.SpotLight(c, e, 0, a, pen, 1.4); l.position.copy(p); l.target.position.copy(t); if (ombra) { l.castShadow = true; l.shadow.mapSize.set(ombra, ombra); l.shadow.camera.near = 1; l.shadow.camera.far = 34; l.shadow.bias = -.0006; l.shadow.normalBias = .02; } scena.add(l, l.target); return l; };
  const contro = spot('#ffe6d2', 0, V(.4, 2.2, 8.6), V(0, -9.5, .2), .95, .7, piccolo ? 1024 : 2048), alto = spot('#ffe2c4', 0, V(-3, -15.5, 11.5), V(0, -6, .5), .95, .9, 0), mano = spot('#ffdcb8', 0, V(0, -11, 9.5), V(0, -6.5, .6), .24, .85, piccolo ? 0 : 1024);
  const emi = new THREE.HemisphereLight('#ffdcc0', '#3a1410', .1); emi.position.set(0, 0, 1); scena.add(emi);

  // ───────── poltrone
  const geo = (b, l) => { const { v, i } = info[l], g = new THREE.BufferGeometry(), ib = new THREE.InterleavedBuffer(new Float32Array(b, 0, v * 5), 5); g.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0));
    const n = new Int8Array(b, 0, v * 20), nn = new Int8Array(v * 4), cc = new Uint8Array(v * 4), c0 = new Uint8Array(b, 0, v * 20); for (let k = 0; k < v; k++) for (let j = 0; j < 4; j++) { nn[k * 4 + j] = n[k * 20 + 12 + j]; cc[k * 4 + j] = c0[k * 20 + 16 + j]; }
    g.setAttribute('normal', new THREE.BufferAttribute(nn, 4, true)); g.attributes.normal.itemSize = 4; g.setAttribute('aDati', new THREE.BufferAttribute(cc, 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.slice(v * 20, v * 20 + i * 2)), 1)); return g; };
  const vel = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .8 });
  vel.onBeforeCompile = (s) => { s.uniforms.uSu = U.uSu;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aDati; attribute vec3 aSeme; varying vec4 vD; varying vec3 vO; varying vec2 vS; varying float vLuce;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD = aDati; vO = position; vS = aSeme.xy; vLuce = aSeme.z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vD; varying vec3 vO; varying vec2 vS; varying float vLuce; float gVel; float gPelo; float gAlto; uniform float uSu;\n${RUMORE}`)
      // il velluto della locandina: rosso scuro e mosso (da 77,37,36 a 149,56,52), la luce viene dall'alto e muore scendendo. La trama fine c'e' solo da vicino: da lontano farebbe le piastrelle
      .replace('#include <color_fragment>', `float mt = vD.g*2.55; float ott = step(.5, mt)*step(mt, 1.5), fer = step(1.5, mt); gVel = 1. - ott - fer; float vicino = 1. - smoothstep(1., 3.2, vViewPosition.z), gr = n3(vO*5.5 + vS.x*31.); gPelo = smoothstep(.22, .82, gr*.72 + n3(vO*17. + 9.)*.28); gPelo = mix(gPelo, .6, .6*uSu); gAlto = mix(.10, 1., smoothstep(.30, .92, vO.z)); gAlto = mix(gAlto, .55 + .45*gAlto, uSu);
        vec3 rosso = mix(vec3(.088, .0040, .0050), vec3(.235, .0105, .0115), gPelo)*mix(1., .80 + .40*n3(vO*420.), vicino)*(.90 + .20*vS.y); diffuseColor.rgb = rosso*gVel + vec3(.78, .50, .17)*ott + vec3(.014)*fer; diffuseColor.rgb *= mix(mix(.62, .35, vicino), 1., vD.r)*gAlto;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(.86, .42, fer), .26, ott);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = ott;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += ott*vec3(.115, .060, .014)*vD.r*smoothstep(3., .4, vViewPosition.z) + vLuce*gVel*vec3(.40, .012, .010)*(.25 + .75*gPelo)*gAlto*mix(.7, 1., vD.r);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 q = vO*340.; float a = n3(q); vec3 g = vec3(n3(q + vec3(.6,0,0)) - a, n3(q + vec3(0,.6,0)) - a, n3(q + vec3(0,0,.6)) - a); float vic = 1. - smoothstep(1.2, 4., vViewPosition.z); normal = normalize(normal - .12*vic*gVel*g); }')
      // la luce radente accende il pelo ai bordi
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= mix(1., .12, gVel);')
      .replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', `reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
        { float nv = clamp(dot(geometryNormal, geometryViewDir), 0., 1.), w = clamp(dot(geometryNormal, directLight.direction)*.5 + .5, 0., 1.); float pelo = pow(1. - nv, 2.6)*(.30 + .9*gPelo); reflectedLight.directDiffuse += directLight.color*w*w*pelo*gVel*vec3(.36, .024, .020)*.42*vD.r*gAlto; }`))
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = -1.;');   // -1 = poltrona: il filtro la disegna con una riga sola
  };
  const posti = []; for (const n of Object.keys(sedie.posti)) { const [x, y, a] = sedie.posti[n]; posti.push({ n, f: V(x, y, 0), a }); } for (const g of ['g1', 'g2']) sedie[g].forEach(([x, y, z, a], i) => posti.push({ n: `${g}-${i}`, f: V(x, y, z), a, g }));
  const N = posti.length, rnd = casuale(29); posti.forEach((p) => { p.s = rnd(); p.t = rnd(); p.q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), p.a); p.pos = V(); p.alza = 0; p.luce = 0; });
  const mazzi = []; for (const [k, b] of pol.entries()) { await respiro('poltrone ' + k); const m = new THREE.InstancedMesh(geo(b, LOD[k]), vel, N); m.geometry.setAttribute('aSeme', new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3)); m.frustumCulled = false; m.receiveShadow = true; m.count = 0; scena.add(m); mazzi.push(m); }
  const ombre = new THREE.InstancedMesh(mazzi[2].geometry, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), N); const ombreM = new THREE.InstancedMesh(mazzi[2].geometry, ombre.material, 90); const profondo = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); for (const o of [ombre, ombreM]) { o.frustumCulled = false; o.castShadow = true; o.customDepthMaterial = profondo; o.onBeforeRender = () => { o.count = 0; }; scena.add(o); }
  let vicine = 0; ombre.onBeforeShadow = (a, b, c, sc) => { ombre.count = sc === mano.shadow.camera ? 0 : N; }; ombreM.onBeforeShadow = (a, b, c, sc) => { ombreM.count = sc === mano.shadow.camera ? vicine : 0; }; contro.shadow.autoUpdate = false; const vetro = new THREE.Frustum(), sfera = new THREE.Sphere(V(), .95), pv = new THREE.Matrix4();
  const M4 = new THREE.Matrix4(), uno = V(1, 1, 1), tA = V(), tB = V(), d = V(), trova = (n) => posti.findIndex((p) => p.n === n);
  const scelta = { modo: 'led', posto: trova('I18'), scelti: [], sopra: -1, su: 1, da0: 1, comp: 0, comp0: 0, t: 1, dur: 1, zona: null };
  function muovi(tutte) {
    const cont = [0, 0, 0]; let mosse = tutte; vicine = 0; vetro.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (let i = 0; i < N; i++) { const s = posti[i]; s.pos.copy(s.f); if (s.alza > .001) s.pos.z += s.alza; if (s.g && scelta.su > .02) s.pos.z += 60 * scelta.su;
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
        float giu = (1. - uTetto*uSu*smoothstep(3.4, 6.4, vW.z)*step(vW.y, 1.3))*mix(.45, 1., smoothstep(-15., 0., vW.y))*mix(1., .55, smoothstep(6., 12., vW.z))*mix(1., .20 + .80*exp(-max(abs(vW.x) - 5.6, 0.)*.85), smoothstep(-3.2, -.6, vW.y)*smoothstep(1.2, 1.6, vW.z)), f = (1. - smoothstep(.5, 1.2, length(vW - uMira)/max(uPool.x, .001)))*uPool.y;
        gl_FragColor = vec4(mix(sala*(uSala*giu + f*1.1), pal, palco), 1.); }` });
  const lin = new Float32Array(256).map((_, i) => { const v = i / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }), sala = new THREE.Group(); scena.add(sala);
  for (const [k, e] of Object.entries(capo.gruppi)) { await respiro('muri ' + k); const t = k.endsWith('_t'), g = new THREE.BufferGeometry(); let o = e.o; const p = new Uint16Array(corpo.slice(o, o + e.v * 8)); o += e.v * 8; const pos = new Float32Array(e.v * 3), [lx, ly, lz] = e.lo, [sx, sy, sz] = e.hi.map((v, c) => (v - e.lo[c]) / 65535); for (let i = 0, j = 0, q = 0; i < e.v; i++, j += 3, q += 4) { pos[j] = lx + p[q] * sx; pos[j + 1] = ly + p[q + 1] * sy; pos[j + 2] = lz + p[q + 2] * sz; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); if (t) g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(corpo.slice(o, o + e.v * 4)), 2, true)); else { await respiro('colori ' + k); const b = new Uint8Array(corpo, o, e.v * 4), c = new Float32Array(e.v * 3); for (let i = 0, j = 0, q = 0; i < e.v; i++, j += 3, q += 4) { c[j] = lin[b[q]]; c[j + 1] = lin[b[q + 1]]; c[j + 2] = lin[b[q + 2]]; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
    o += e.v * 4; let ix = new Uint32Array(corpo.slice(o, o + e.i * 4));
    // via dal palco: il sipario chiuso, le quinte, le tre poltroncine e il ledwall di prova. Al loro posto ci sono loro due
    if (k.startsWith('palco')) { await respiro('palco'); const via = new Uint8Array(e.v), dietro = new Uint8Array(e.v); let n = 0; for (let i = 0; i < e.v; i++) { const x = Math.abs(pos[i * 3]), y = pos[i * 3 + 1], z = pos[i * 3 + 2]; via[i] = (x < 5.8 && y > 1.5 && y < 2.03 && z > 1.16 && z < 9.45) || (x < 20 && y > 2.04 && y < 12 && z > 1.165 && z < 14) ? 1 : 0; dietro[i] = y > 2.02 ? 1 : 0; } await respiro('palco 2');
      for (let i = 0; i < ix.length; i += 3) { const a = ix[i], b = ix[i + 1], c = ix[i + 2]; if (via[a] && via[b] && via[c]) continue; if (dietro[a] && dietro[b] && dietro[c]) { const za = pos[a * 3 + 2], zb = pos[b * 3 + 2], zc = pos[c * 3 + 2]; if (Math.max(za, zb, zc) - Math.min(za, zb, zc) > .06) continue; } ix[n++] = a; ix[n++] = b; ix[n++] = c; } ix = ix.slice(0, n); }
    g.setIndex(new THREE.BufferAttribute(ix, 1)); const me = new THREE.Mesh(g, matSala(t ? 'TEX' : 'VER')); me.frustumCulled = false; me.name = k; sala.add(me); }
  // il sipario, raccolto ai lati

  await respiro('schermo');
  // ───────── lo schermo gigante: riempie il boccascena da tenda a tenda. Lo stesso filmato del manifesto (colore nella metà sopra, sagoma sotto) sul rosso del ledwall, con le lettere ufficiali davanti ai corpi
  const nero = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); nero.needsUpdate = true; const v4 = () => new THREE.Vector4();
  // P = dove cadono le due celle (x sinistra, z in cima, larga, alta) · Fi = i loro ritagli nel filmato · Bu = da che quota a che quota i corpi si scuriscono dietro le lettere · Le = lettere (x sinistra, z base, larga, alta) · Ln = quanto è largo lo schermo e quanto è alto · Gw = mezza larghezza del chiarore
  const S = { film: { value: nero }, P: { value: [v4(), v4()] }, Fi: { value: [v4(), v4()] }, D: { value: new THREE.Vector2(1830, 1080) }, LV: { value: new THREE.Vector2(1.28, 1.34) }, Bu: { value: V(-5, -4, .46) }, Gw: { value: 6 }, Ln: { value: new THREE.Vector2(6.3, 9.77) }, scritta: { value: nero }, Le: { value: v4() }, on: { value: 0 }, faro: { value: new THREE.Vector4(0, 4, 1.25, 0) }, lume: { value: 1 } };
  const SCHERMO = /* glsl */`uniform sampler2D film, scritta; uniform vec4 P[2], Fi[2], Le, faro; uniform vec3 Bu; uniform vec2 D, LV, Ln; uniform float Gw, on, lume;
    vec3 li(vec3 c){ return mix(c/12.92, pow((max(c, vec3(0.)) + .055)/1.055, vec3(2.4)), step(.04045, c)); }
    // da vicino il filmato si legge nitido (Catmull-Rom), da lontano si fa la media di quattro punti
    vec3 nitido(vec2 p, vec2 a, vec2 b){ vec2 Q = D*vec2(1., 2.); p = clamp(p, a, b); vec2 c = floor(p - .5) + .5, f = p - c, w0 = f*(-.5 + f*(1. - .5*f)), w1 = 1. + f*f*(-2.5 + 1.5*f), w2 = f*(.5 + f*(2. - 1.5*f)), w3 = f*f*(-.5 + .5*f), w = w1 + w2, t0 = (c - 1.)/Q, t3 = (c + 2.)/Q, t = (c + w2/w)/Q;
      vec4 s = vec4(texture2D(film, vec2(t.x, t0.y)).rgb, 1.)*(w.x*w0.y) + vec4(texture2D(film, vec2(t0.x, t.y)).rgb, 1.)*(w0.x*w.y) + vec4(texture2D(film, t).rgb, 1.)*(w.x*w.y) + vec4(texture2D(film, vec2(t3.x, t.y)).rgb, 1.)*(w3.x*w.y) + vec4(texture2D(film, vec2(t.x, t3.y)).rgb, 1.)*(w.x*w3.y); return clamp(s.rgb/s.a, 0., 1.); }
    vec3 quadro(vec2 p, vec2 e, float fine){ float q = clamp(1. - abs(p.x)/Gw, 0., 1.), bu = mix(1., Bu.z, smoothstep(Bu.x, Bu.y, -p.y)); vec3 c = mix(vec3(.239, .020, .031), vec3(.369, .039, .051), q*q*(3. - 2.*q));
      for (int i = 0; i < 2; i++) { vec2 v = vec2(p.x - P[i].x, P[i].y - p.y)/P[i].zw; if (v.x <= 0. || v.y <= 0. || v.x >= 1. || v.y >= 1.) continue;
        vec2 a = Fi[i].xy*D + 2.5, b = (Fi[i].xy + Fi[i].zw)*D - 2.5, z = clamp((Fi[i].xy + v*Fi[i].zw)*D, a, b), g = e/P[i].zw*Fi[i].zw*D, Q = D*vec2(1., 2.), o = g*.25, r = vec2(o.x, -o.y); vec3 f; float m;
        if (fine > .5 && max(g.x, g.y) < 1.5) { f = nitido(z, a, b); m = texture2D(film, (z + vec2(0., D.y))/Q).g; }
        else { f = (texture2D(film, clamp(z + o, a, b)/Q).rgb + texture2D(film, clamp(z - o, a, b)/Q).rgb + texture2D(film, clamp(z + r, a, b)/Q).rgb + texture2D(film, clamp(z - r, a, b)/Q).rgb)*.25; m = (texture2D(film, (clamp(z + o, a, b) + vec2(0., D.y))/Q).g + texture2D(film, (clamp(z - r, a, b) + vec2(0., D.y))/Q).g)*.5; }
        c = mix(c, min(f*(i == 0 ? LV.x : LV.y), 1.)*bu, smoothstep(.30, .74, m)); }
      // le lettere salgono da sotto il bordo, tagliate dritte
      vec2 l = vec2(p.x - Le.x, p.y - Le.y + (1. - on)*Le.w*1.08)/Le.zw; float ls = texture2D(scritta, clamp(l, 0., 1.)).a; if (l.x > 0. && l.x < 1. && l.y > 0. && l.y < 1. && p.y > Le.y - .02) c = mix(c, vec3(.937, .910, .886), ls);
      return c; }
    vec3 schermo(vec2 p, float fine){ if (abs(p.x) > Ln.x || p.y > Ln.y) return vec3(0.); vec2 e = fine > .5 ? vec2(length(vec2(dFdx(p.x), dFdy(p.x))), length(vec2(dFdx(p.y), dFdy(p.y)))) : vec2(.03); return li(quadro(p, e, fine))*mix(1., mix(.84, 1.24, 1. - smoothstep(faro.z*.35, faro.z*1.35, length(p - faro.xy))), faro.w)*lume; }`;
  const VM = 'varying vec3 vW; void main(){ vW = (modelMatrix*vec4(position, 1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vW, 1.); }';
  const parete = new THREE.Mesh(new THREE.PlaneGeometry(26, 13), new THREE.ShaderMaterial({ uniforms: S, vertexShader: VM, fragmentShader: `varying vec3 vW; ${SCHERMO} void main(){ gl_FragColor = vec4(schermo(vW.xz, 1.), abs(vW.x) > Ln.x || vW.z > Ln.y ? 0. : 2.); }` }));
  parete.rotation.x = PI / 2; parete.position.set(0, LED, PAV + 6.5); parete.frustumCulled = false; scena.add(parete);
  // il pavimento del palco: nero lucido, riflette lo schermo e lo perde in un metro e mezzo
  const lucido = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 3.14), new THREE.ShaderMaterial({ uniforms: S, vertexShader: VM, fragmentShader: `varying vec3 vW; ${SCHERMO}
    void main(){ vec3 d = vW - cameraPosition; float t = (${LED.toFixed(2)} - vW.y)/max(.02, d.y), lon = ${LED.toFixed(2)} - vW.y, s = .010 + lon*.075; vec2 p = vec2(vW.x + d.x*t, ${PAV.toFixed(2)} - d.z*t);
      vec3 c = (schermo(p, 0.) + schermo(p + vec2(s*.4, s), 0.) + schermo(p + vec2(-s*.5, s*2.), 0.) + schermo(p + vec2(s*.8, s*.4), 0.) + schermo(p + vec2(-s*.7, s*1.4), 0.))*.2;
      float asse = abs(fract(vW.x/.152) - .5)*2., riga = 1. - .55*smoothstep(.955, .985, asse), fre = .20 + .80*pow(clamp(1. - abs(d.z)/length(d), 0., 1.), 3.);
      gl_FragColor = vec4(c*fre*exp(-lon/.95)*riga*1.15 + vec3(.0032, .0026, .0024)*riga, 2.); }` })); lucido.position.set(0, 1.63, PAV + .006); lucido.frustumCulled = false; scena.add(lucido);

  await respiro('sipario');
  // il sipario, raccolto ai lati: resta nel filtro, lo accende solo la luce dello schermo
  const teli = [-1, 1].map((l) => { const g = new THREE.PlaneGeometry(5.7, 8.4, 150, 20); g.rotateX(PI / 2); g.translate(l * 2.85, 1.72, 5.33); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uL: { value: l }, uT: U.uT, uSala: U.uSala, lume: S.lume },
    vertexShader: `uniform float uL, uT; varying vec3 vW; varying float vO; void main(){ vec3 p = position; float d = p.x - 5.72*uL, alto = clamp((p.z - 1.17)/8.2, 0., 1.), pieghe = sin(d*9.)*.5 + sin(d*15.7 + 1.)*.3; p.x = 5.72*uL + d*${((5.72 - TENDA) / 5.7).toFixed(4)} + .012*sin(alto*4. + uT*.7 + uL)*(1. - alto); p.y += pieghe*.16 + .02*sin(d*2. + uT*.8)*(1. - alto); vO = .5 + .62*pieghe; vW = p; gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.); }`,
    fragmentShader: `varying vec3 vW; varying float vO; uniform float uSala, lume; void main(){ float l = exp(-max(abs(vW.x) - ${TENDA.toFixed(2)}, 0.)*3.4)*lume, o = clamp(vO, 0., 1.); vec3 c = vec3(.050, .030, .028)*uSala*o + vec3(.60, .32, .28)*l*(.08 + .92*o*o); gl_FragColor = vec4(c*mix(1., .5, smoothstep(4., 9., vW.z)), 0.); }` })); m.frustumCulled = false; scena.add(m); return m; });

  // le lettere di fila, dipinte sul pavimento ai lati del corridoio: ci sono solo dall'alto
  await document.fonts?.load('900 118px "Schibsted Grotesk"').catch(() => {}); await respiro('segni');
  const segni = (() => { const c = document.createElement('canvas'), h = 14.6, x = c.getContext('2d'), righe = {}; c.width = 256; c.height = 3072; for (const n of Object.keys(sedie.posti)) righe[n[0]] = sedie.posti[n][1];
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 92px "Schibsted Grotesk", sans-serif'; for (const f in righe) { x.save(); x.translate(128, (-2.2 - righe[f]) / h * 3072); x.scale(1, 1.5); x.fillText(f, 0, 0); x.restore(); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, h), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: t }, o: { value: 0 } }, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D t; uniform float o; void main(){ gl_FragColor = vec4(vec3(.17, .155, .145), texture2D(t, u).a*o); }' })); m.position.set(0, -2.2 - h / 2, .06); m.frustumCulled = false; m.renderOrder = 4; m.visible = false; scena.add(m); return m; })();
  await respiro('lettere');
  // DOSE & DADDA per lo schermo, dai tracciati ufficiali. Attorno c'è un margine vuoto (ORLO), così ai bordi non resta un filo
  const ORLO = .012, alteL = lettere ? lettere.h / lettere.w : 1; if (lettere) { const c = document.createElement('canvas'), w = piccolo ? 1536 : 2048, m = w * ORLO, k = (w - 2 * m) / lettere.w, x = c.getContext('2d'); c.width = w; c.height = Math.ceil(lettere.h * k + 2 * m); x.setTransform(k, 0, 0, k, m, (c.height - lettere.h * k) / 2); x.fillStyle = '#fff'; for (const [dx, dy, p] of lettere.tracciati) { x.save(); x.translate(dx, dy); x.fill(new Path2D(p), 'evenodd'); x.restore(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; S.scritta.value = t; S.alta = c.height / c.width; }

  // la composizione sullo schermo: 0 = com'è sul manifesto (così lo strappo non cambia niente), 1 = dall'alto, 2 = da seduti. In mezzo scivolano
  const comp = COMP.map((c) => { const q = { P: [v4(), v4()], Bu: V(-4.9, -4, .5), Gw: 6, Le: v4() }; if (c.lett) { const h = c.testa * 3.72, a = h * 870 / 1080, b = h * 960 / 1080, w = c.lett / (1 - 2 * ORLO); q.P[0].set(-c.passo / 2 - .56 * a, c.occhi + .219 * h, a, h); q.P[1].set(c.passo / 2 - .46 * b, c.occhi - .1 + .266 * h, b, h); const cima = c.base + c.lett * alteL; q.Bu.set(-cima - .5, -cima + .5, .5); q.Le.set(-w / 2, c.base - w * ORLO, w, w * (S.alta || alteL)); } return q; }), Man = { W: 1, H: 1, su: 0, giu: 0, k: .007, z: 8 }; comp[0].Le.copy(comp[1].Le);
  /** il manifesto in punti: W, H, quanto la tela sborda sopra e sotto (su, giu), celle [{x,y,w,h,f}], buio [y0,y1,k], colore [a,b]. Da qui si ricava la camera di partenza, che lo ricalca */
  function manifesto({ W: w, H: h, su = 0, giu = 0, celle, buio, colore }) {
    const c = celle[0], q0 = comp[0], k = COMP[0].testa / (c.h / 3.72), z = COMP[0].occhi + (c.y + c.h * .219) * k; Object.assign(Man, { W: w, H: h, su, giu, k, z });
    celle.forEach((q, i) => { q0.P[i].set((q.x - w / 2) * k, z - q.y * k, q.w * k, q.h * k); S.Fi.value[i].set(...q.f); }); q0.Bu.set(-(z - buio[0] * k), -(z - buio[1] * k), buio[2]); q0.Gw = w * k / 2; S.LV.value.set(...colore);
  }
  const componi = (c) => { const a = comp[c < 1 ? 0 : 1], b = comp[c < 1 ? 1 : 2], q = c < 1 ? c : c - 1; for (let i = 0; i < 2; i++) S.P.value[i].lerpVectors(a.P[i], b.P[i], q); S.Bu.value.lerpVectors(a.Bu, b.Bu, q); S.Gw.value = lerp(a.Gw, b.Gw, q); S.Le.value.lerpVectors(a.Le, b.Le, q); S.Ln.value.set(lerp(13, 6.3, liscia(c, 0, .6)), lerp(14, 9.77, liscia(c, 0, .6))); };

  await respiro('passaggi');
  // ───────── dopo il disegno: 1) i contorni e la luce della mano, 2) il filtro, 3) il bagliore, 4) la grana
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qS = new THREE.Scene().add(quad), qC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false;
  const pass = (f, u) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 u; ' + f }), HF = { type: THREE.HalfFloatType, depthBuffer: false }, v2 = () => new THREE.Vector2(), tele = (o) => new THREE.WebGLRenderTarget(4, 4, o);
  const RT = { l: tele({ depthBuffer: false }), c: tele(HF), q: tele(HF), b1: tele(HF), b2: tele(HF), b3: tele(HF), b4: tele(HF), m: tele({ type: THREE.HalfFloatType, samples: 4 }) }; RT.m.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const sfoca = 'uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = texture2D(t, u).rgb*.1964; c += (texture2D(t, u + d*1.41).rgb + texture2D(t, u - d*1.41).rgb)*.2969; c += (texture2D(t, u + d*3.29).rgb + texture2D(t, u - d*3.29).rgb)*.0945; c += (texture2D(t, u + d*5.2).rgb + texture2D(t, u - d*5.2).rgb)*.0104; gl_FragColor = vec4(c, 1.); }';
  const PIANO = { inv: { value: new THREE.Matrix4() }, nf: { value: new THREE.Vector2(cam.near, cam.far) }, uMira: U.uMira, uPool: U.uPool, uT: U.uT, uSu: U.uSu, z: { value: RT.m.depthTexture }, px: { value: v2() } };
  const F = {
    // r = contorno, g = quanto scotta, b = quanto è vero (1 = fuori dal filtro, sotto .5 = quanto è in ombra attorno alla luce), a = il filo di brace al bordo. Nell'alfa della scena: 0 sala, -1 poltrone, 2 schermo
    linee: pass(`uniform sampler2D t, z; uniform vec2 px, uPool, nf; uniform mat4 inv; uniform vec3 uMira; uniform vec4 quali[3], scia[8]; uniform float uT, spes, uSu;
      ${RUMORE} ${TONO}
      float D(vec2 q){ return texture2D(z, q).r; } float L(vec2 q){ return pow(luma(tono(texture2D(t, q).rgb)), .4545); }
      void main(){
        vec4 s0 = texture2D(t, u); if (s0.a > 1.5) { gl_FragColor = vec4(0., 0., 1., 0.); return; }   // lo schermo è sempre vero, e non ha contorni
        float d0 = D(u), kz = nf.x*nf.y, zv = kz/(nf.y - d0*(nf.y - nf.x)), k = (nf.y - nf.x)/kz*zv, e = 0.; vec4 q = inv*vec4(u*2. - 1., d0*2. - 1., 1.); vec3 w = q.xyz/q.w; vec2 o = px*spes;
        float dl = D(u + vec2(-o.x, 0.)), dr = D(u + vec2(o.x, 0.)), du = D(u + vec2(0., o.y)), dd = D(u + vec2(0., -o.y));
        if (s0.a < -.5) {   // una poltrona: una riga sola, dove dietro allo schienale c'è almeno un palmo di vuoto. Più è lontana, più è sottile
          float r = clamp(k*(max(max(dl, dr), max(du, dd)) - d0), 0., .95), salto = zv*r/(1. - r); e = smoothstep(mix(.16, .24, uSu), .44, salto)*smoothstep(.34, .60, w.z)*mix(1.15, .50, smoothstep(6., 17., zv)*(1. - .4*uSu));
        } else {   // la sala: solo quello che incornicia il palco (arco, sipario, palchetti vicini). Il resto è nero
          float a1 = D(u + o), a2 = D(u - o), a3 = D(u + vec2(o.x, -o.y)), a4 = D(u + vec2(-o.x, o.y)), lap = (max(dl + dr - 2.*d0, du + dd - 2.*d0) + .7*max(a1 + a2 - 2.*d0, a3 + a4 - 2.*d0))*k; vec2 p2 = o*1.15;
          float tl = L(u + vec2(-p2.x, p2.y)), tc = L(u + vec2(0., p2.y)), tr = L(u + p2), ml = L(u + vec2(-p2.x, 0.)), mr = L(u + vec2(p2.x, 0.)), bl = L(u - p2), bc = L(u + vec2(0., -p2.y)), br = L(u + vec2(p2.x, -p2.y)), g = length(vec2((tr + 2.*mr + br) - (tl + 2.*ml + bl), (tl + 2.*tc + tr) - (bl + 2.*bc + br)));
          e = max(smoothstep(.035, .11, lap), smoothstep(.16, .50, g)*.8)*step(d0, .99999)*(1. - step(3.05, w.y))*smoothstep(-6.5, -2., w.y)*mix(1., step(abs(w.x), 7.)*step(w.z, 2.), uSu)*mix(1., .55, smoothstep(9., 17., zv)); }
        // il fuoco corre lungo i contorni: rumore fermo nella sala, che sale piano
        float n1 = n3(w*vec3(1.5, 1.5, 1.9) + vec3(0., 0., -uT*.42)), n2 = n3(w*vec3(5.2) + vec3(uT*.2, 0., -uT*1.1)), vivo = n1*.68 + n2*.32;
        e *= mix(.30, 1.25, smoothstep(.24, .66, vivo))*(.86 + .28*fract(sin(dot(floor(gl_FragCoord.xy/5.), vec2(12.99, 78.23)) + floor(uT*9.))*43758.5));
        // la luce della mano, nella platea: nasce piccola e cresce. Dall'alto ha il bordo irregolare e brucia; da seduti i colori veri escono dalla stampa a grana
        vec3 qd = w - uMira; float n = (n3(w*2.3 + vec3(0., 0., -uT*.6))*.62 + n3(w*7.1 + vec3(uT*.3, 0., -uT*1.2))*.26 - .44)*uSu, r = max(uPool.x, .001), m = 1. - length(qd*vec3(1., 1., .75))/r + n*.5 - 4.*max(1. - smoothstep(2.3, 2.7, -w.y), smoothstep(1.25, 1.6, w.z)), ks = mix(step(fract(sin(dot(floor(gl_FragCoord.xy/1.5), vec2(12.99, 78.23)))*43758.5)*.92 + .04, smoothstep(-.34, .62, m)), smoothstep(0., .07, m), uSu)*uPool.y;
        float em = m*r, gm = clamp(length(vec2(dFdx(em), dFdy(em))), .0005, .02), lar = max(.015, gm*1.3), eb = (em + lar*.7)/lar, an = (exp(-eb*eb) + .20*exp(-abs(em)*8.)*step(em, lar))*uPool.y*smoothstep(.02, .25, r)*uSu;
        // le poltrone sotto la mano e quelle scelte sono vere, tutte intere
        for (int i = 0; i < 3; i++) { vec3 qs = abs(w - quali[i].xyz); float kp = quali[i].w*step(qs.x, .30)*step(qs.y, .42)*step(w.z, quali[i].z + 1.2)*step(quali[i].z*.5 - .2, w.z)*step(s0.a, -.5); ks = max(ks, kp); an *= 1. - kp; }
        // dove la mano è passata i contorni restano roventi per un secondo
        float cal = 0.; for (int i = 0; i < 8; i++) if (scia[i].w > .01) { vec3 p = w - scia[i].xyz; cal += scia[i].w*exp(-dot(p, p)/.62); } cal = min(cal, 1.);
        float orlo = exp(-max(abs(w.x) - ${TENDA.toFixed(1)}, 0.)/.34)*step(1., w.y)*step(${PAV.toFixed(2)}, w.z), caldo = clamp(smoothstep(.50, .80, vivo)*.75 + exp(-max(-m, 0.)*2.6)*.85*uPool.y*step(.05, r) + cal*1.1 + orlo*.75, 0., 1.); e *= 1. + cal*.9;
        float arso = exp(-max(-m, 0.)*2.4)*.82*uPool.y*step(.05, r)*uSu; gl_FragColor = vec4(clamp(e, 0., 1.)*(1. - ks), caldo, ks > .001 ? .5 + .5*ks : .5*(1. - arso), an); }`,
      { t: { value: RT.m.texture }, ...PIANO, quali: { value: [v4(), v4(), v4()] }, scia: { value: Array.from({ length: 8 }, v4) }, spes: { value: 1.2 } }),
    // il filtro: inchiostro nero, rosso e carta con la stessa scala di toni dei manifesti (stampa = 1), oppure bianco e nero (stampa = 0); poi i contorni rossi. Lo schermo e le poltrone sotto la luce restano veri
    filtro: pass(`uniform sampler2D t, li, z; uniform vec2 px, nf; uniform mat4 inv; uniform float grigi, forza, uSu, uT, stampa, luceS, scala, piede, cima; ${RUMORE} ${TONO}
      float gr(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
      vec3 lin(vec3 c){ return mix(c/12.92, pow((max(c, vec3(0.)) + .055)/1.055, vec3(2.4)), step(.04045, c)); }
      vec3 rampa(float g){ vec3 c = mix(vec3(14., 11., 10.), vec3(21., 12., 11.), clamp(g/.30, 0., 1.)); c = mix(c, vec3(74., 20., 16.), clamp((g - .30)/.13, 0., 1.)); c = mix(c, vec3(194., 47., 34.), clamp((g - .43)/.17, 0., 1.)); c = mix(c, vec3(238., 90., 62.), clamp((g - .60)/.22, 0., 1.)); c = mix(c, vec3(246., 185., 162.), clamp((g - .82)/.11, 0., 1.)); return mix(c, vec3(239., 232., 226.), clamp((g - .93)/.07, 0., 1.))/255.; }
      void main(){ vec4 l = texture2D(li, u); float e = l.r*.25; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) if (i != 0 || j != 0) e += texture2D(li, u + vec2(i, j)*px).r*((i == 0 || j == 0) ? .125 : .0625); float ombra = piede*(1. - smoothstep(cima*.45, cima, u.y)); e = min(1., e*1.45)*(1. - .8*ombra);
        vec4 q = texture2D(t, u); float d0 = texture2D(z, u).r, z0 = nf.x*nf.y/(nf.y - d0*(nf.y - nf.x)), sed = step(q.a, -.5), led = clamp(q.a - 1., 0., 1.); vec4 qw = inv*vec4(u*2. - 1., d0*2. - 1., 1.); vec3 w = qw.xyz/qw.w;
        vec3 s = mix(tono(q.rgb), clamp(q.rgb, 0., 1.), led); float vero = clamp(l.b*2. - 1., 0., 1.), arso = clamp(1. - l.b*2., 0., 1.), y = pow(max(dot(s, vec3(.52, .40, .08)), 0.), .4545)*(1. - .74*arso), bw = pow(smoothstep(.05, .80, y), 1.12);
        // la luce dello schermo arrossa sipario, bordo del palco e prime due file
        float lontano = mix(1., mix(1., .36, smoothstep(5., 15., z0)*(1. - .6*uSu)), sed), ros = mix(max(exp(-max(abs(w.x) - ${TENDA.toFixed(1)}, 0.)/.55)*step(.9, w.y), .85*smoothstep(-2.2, -.6, w.y)*step(w.z, 1.35)*step(w.y, 1.)), .75*smoothstep(-4.4, -2.6, w.y), sed);
        vec3 f = vec3(1., .955, .92)*pow(bw, 2.2)*grigi*(1. - .75*smoothstep(0., .9, l.a))*lontano; f *= mix(vec3(1.), vec3(1.9, .20, .13), clamp(ros, 0., 1.));
        if (stampa > 0.) { float g = pow(clamp(dot(s, vec3(.50, .42, .08))*luceS*mix(1., lontano, .6)*(1. - .7*arso)*(1. - .965*ombra), .0004, 1.), .46); g = clamp(g + (gr(floor(gl_FragCoord.xy/scala/1.3) + floor(uT*10.)*17.) - .5)*.16*(1. - abs(g - .5)), 0., 1.); f = mix(f, lin(rampa(g)), stampa); }
        vec3 rosso = mix(vec3(.50, .0215, .0140), vec3(1.55, .235, .045), l.g*l.g); f = max(f, rosso*e*forza); gl_FragColor = vec4(mix(f, s*(1. - .66*ombra*sed), max(vero, led)) + vec3(1.9, .34, .06)*l.a*(1. - led), 1.); }`, { t: { value: RT.m.texture }, li: { value: RT.l.texture }, ...PIANO, grigi: { value: .8 }, forza: { value: 1 }, stampa: { value: 1 }, luceS: { value: 4 }, scala: { value: 1 }, piede: { value: 0 }, cima: { value: .4 } }),
    lum: pass('uniform sampler2D t; void main(){ vec3 c = min(texture2D(t, u).rgb, vec3(6.)); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c*smoothstep(.30, 1.5, l), 1.); }', { t: { value: RT.c.texture } }),
    sfo: pass(sfoca, { t: { value: null }, d: { value: v2() } }),
    // eff = 0 davanti allo schermo (identico al manifesto), 1 nella sala: bagliore, bordi e grana arrivano con la camera
    fin: pass(`uniform sampler2D t, li, b, b2; uniform float uT, scala, eff; float h(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
      vec3 enc(vec3 s){ return mix(s*12.92, 1.055*pow(max(s, vec3(1e-5)), vec3(1./2.4)) - .055, step(.0031308, s)); }
      void main(){ float k = clamp(texture2D(li, u).b*2. - 1., 0., 1.); vec3 s = texture2D(t, u).rgb + (texture2D(b, u).rgb*.42 + texture2D(b2, u).rgb*.34)*mix(1., .30, k)*eff; vec2 v = u - .5; s *= 1. - dot(v, v)*.42*eff;
        gl_FragColor = vec4(enc(min(s, 1.)) + (h(floor(gl_FragCoord.xy/scala) + fract(uT*24.)*91.) - .5)*mix(.062, .024, k)*eff, 1.); }`, { t: { value: RT.c.texture }, li: { value: RT.l.texture }, b: { value: RT.b2.texture }, b2: { value: RT.b4.texture }, uT: U.uT, scala: { value: 1 }, eff: { value: 1 } }) };
  const dis = (m, rt) => { quad.material = m; r.setRenderTarget(rt); r.render(qS, qC); };

  // ───────── camere
  const punt = { x: 0, y: 0, sx: 0, sy: 0, on: 0, t: -99 }, posa = () => ({ pos: V(), q: new THREE.Quaternion(), fov: 50, sh: 0, sx: 0 }), staz = { ...posa(), sh0: 0, sx0: 0 }, da = { ...posa(), modo: 'led', occhi: 0 }, aM = new THREE.Matrix4(), aQ = new THREE.Quaternion(), raggio = new THREE.Raycaster();
  let dpr = 1, resa = 1, W = 0, H = 0, tempo = 0, ultimo = 0, ema = 16, conta = 0, preparato = false, fermoTempo = false;
  // dove la pagina lascia libera la tela, in punti: mappa = il rettangolo della platea vista dall'alto, sotto = dove cominciano le parole quando si è seduti
  const zone = { mappa: null, sotto: 0 };
  const misura = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (w === W && h === H && misura.d === resa) return false; W = w; H = h; misura.d = resa; if (!w || !h) return false; dpr = Math.min(clamp(devicePixelRatio || 1, piccolo ? 1 : 1.5, 2), Math.sqrt((piccolo ? 1.7e6 : 4.2e6) / (w * h))) * resa; U.uTetto.value = w < h ? 1 : 0; r.setPixelRatio(dpr); r.setSize(w, h, false); const x = Math.round(w * dpr), y = Math.round(h * dpr); for (const k of ['m', 'l', 'c']) RT[k].setSize(x, y); for (const k of ['q', 'b1', 'b2']) RT[k].setSize(x >> 2, y >> 2); RT.b3.setSize(x >> 4, y >> 4); RT.b4.setSize(x >> 4, y >> 4); PIANO.px.value.set(1 / x, 1 / y); F.linee.uniforms.spes.value = Math.max(1, dpr * .72); F.fin.uniforms.scala.value = F.filtro.uniforms.scala.value = Math.max(1, dpr); cam.aspect = w / h; stAlto.k = ''; return true; };
  const guarda = (o, x, y, z) => { aM.lookAt(o.pos, tA.set(x, y, z), tB.set(0, 0, 1)); o.q.setFromRotationMatrix(aM); }, gradi = (f) => 2 * Math.atan(H / 2 / f) * 180 / PI, focale = (fov) => H / 2 / Math.tan(fov * PI / 360);
  // davanti allo schermo: un punto del manifesto cade sullo stesso punto della tela
  const stLed = (o) => { o.pos.set(0, LED - VICINO, Man.z - (H / 2 - Man.su) * Man.k); guarda(o, 0, LED, o.pos.z); o.fov = gradi(VICINO / Man.k); o.sh = o.sx = 0; };
  // dall'alto: schermo e platea interi nel rettangolo che lascia libero la pagina. Si guarda in giù quanto basta per riempirlo tutto: poco sul computer, di più sul telefono
  const VISTA = { giu: [26, 54], R: [24, 35] }, orli = []; { const e = { x: [9, -9], y: [9, -99] }; for (const p of posti) if (!p.g) { const f = p.f; orli.push(V(f.x - .3, f.y - .3, 0), V(f.x + .3, f.y - .3, 0), V(f.x - .3, f.y, 1), V(f.x + .3, f.y, 1)); } for (const x of [-TENDA, TENDA]) for (const z of [PAV, 8.4]) orli.push(V(x, LED, z)); }
  function stAlto(o) {
    const z = scelta.zona; if (z) { o.pos.set(z.x, z.y - 7.4, 10.2); guarda(o, z.x, z.y + .1, .5); o.fov = 40; o.sh = H ? (H / 2 - (zone.mappa ? (zone.mappa.y0 + zone.mappa.y1) / 2 : H * .4)) / H : 0; o.sx = 0; return; }
    const m = zone.mappa || { x0: W * .04, x1: W * .96, y0: H * .06, y1: H * .8 }, k = [W, H, m.x0, m.x1, m.y0, m.y1].join(); if (stAlto.k !== k) { stAlto.k = k; for (let i = 0; i <= 14; i++) { const a = i / 14, giu = lerp(VISTA.giu[0], VISTA.giu[1], a) * PI / 180, R = lerp(VISTA.R[0], VISTA.R[1], a), c = Math.cos(giu), s = Math.sin(giu), py = -5.4 - R * c, pz = 1 + R * s; let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      for (const p of orli) { const dy = p.y - py, dz = p.z - pz, d = dy * c - dz * s, X = p.x / d, Y = -(dz * c + dy * s) / d; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
      const fx = (m.x1 - m.x0) / (x1 - x0), fy = (m.y1 - m.y0) / (y1 - y0), f = Math.min(fx, fy); Object.assign(stAlto, { py, pz, f, sx: -((m.x0 + m.x1) / 2 - W / 2 - f * (x0 + x1) / 2) / W, sh: -((m.y0 + m.y1) / 2 - H / 2 - f * (y0 + y1) / 2) / H }); if (fy <= fx) break; } }
    o.pos.set(0, stAlto.py, stAlto.pz); guarda(o, 0, -5.4, 1); o.fov = gradi(stAlto.f); o.sh = stAlto.sh; o.sx = stAlto.sx; }
  // seduti: gli occhi di chi sta lì. Le loro facce stanno sempre tutte dentro, e sotto lo schermo si vedono le file davanti. Con due posti si sta appena dietro ai due schienali accesi
  const vicinanza = (i) => cam.aspect < .8 ? 1 : liscia(posti[i].f.y, -9, -2.9);
  function stSeduto(o, i) {
    const f = posti[i].f, due = scelta.scelti.length > 1, x = due ? (f.x + posti[scelta.scelti.find((j) => j !== i)].f.x) / 2 : f.x, st = cam.aspect < .8, a = vicinanza(i); o.pos.set(clamp(x, -LATO(f.y), LATO(f.y)), f.y + (due ? -1.75 : AVANTI), f.z + (due ? 1.6 : OCCHIO));
    const D = LED - o.pos.y, sotto = zone.sotto || H * .8, cima = (zone.mappa ? zone.mappa.y0 : 20) + (st ? -2 : 14), tT = Math.atan((lerp(9.3, 7.5, a) - o.pos.z) / D), tB = due ? Math.atan((f.z + .97 - o.pos.z) / (f.y - o.pos.y)) : Math.atan((PAV - o.pos.z) / D), p = tT * .36, alto = Math.tan(tT - p), q = alto + Math.tan(p - tB), giu = sotto - (due ? 30 : st ? 84 : 150), F = clamp((giu - cima) / q, focale(98), st ? W / 2 * D / lerp(5.05, 5.75, liscia(f.y, -5.5, -3)) : focale(50));
    const tx = lerp(x, 0, .85) - o.pos.x; guarda(o, o.pos.x + tx, 3, o.pos.z + Math.hypot(tx, 3 - o.pos.y) * Math.tan(p)); o.fov = gradi(F); o.sh = (H / 2 - F * alto - cima - Math.max(0, giu - cima - F * q) * .4) / H; o.sx = 0;
  }
  const stazione = (o) => scelta.modo === 'led' ? stLed(o) : scelta.modo === 'alto' ? stAlto(o) : stSeduto(o, scelta.posto);
  // dove cadono i loro occhi sulla tela (0 = in cima, 1 = in fondo) per una camera qualsiasi
  const occhiZ = (P) => (P[0].y - .219 * P[0].w + P[1].y - .266 * P[1].w) / 2, occhi = (pos, q, fov, sh, z) => { tB.set(0, LED, z).sub(pos).applyQuaternion(aQ.copy(q).invert()); return .5 - tB.y / -tB.z / Math.tan(fov * PI / 360) / 2 - sh; };
  const sposta = (s, x) => { if (Math.abs(s) + Math.abs(x) > .0005) cam.setViewOffset(W, H, x * W, s * H, W, H); else if (cam.view) cam.clearViewOffset(); };
  const volo = curva(.22, .30, .10, 1), strattone = curva(.34, 0, .14, 1);
  const vola = (modo, dur) => { if (calma) dur = .001; da.modo = scelta.modo; da.pos.copy(cam.position); da.q.copy(cam.quaternion); da.fov = cam.fov; da.sh = staz.sh0; da.sx = staz.sx0; da.occhi = occhi(da.pos, da.q, da.fov, da.sh, occhiZ(S.P.value)); scelta.modo = modo; scelta.da0 = scelta.su; scelta.comp0 = scelta.comp; scelta.t = 0; scelta.dur = dur; if (scelta.sopra >= 0) suSopra(null, true); scelta.sopra = -1; conta = -60; };
  const tutta = () => { scelta.zona = null; punt.on = 0; suZona(false); vola('alto', .8); }, dallAlto = (dur = 1.25) => { scelta.zona = null; if (cam.aspect < 1) punt.on = 0; suZona(false); vola('alto', dur); };
  /** ci si siede: n = un posto o due vicini */
  const siediti = (n, dur) => { const v = (Array.isArray(n) ? n : [n]).map((k) => typeof k === 'number' ? k : trova(k)).filter((i) => i >= 0); if (!v.length) return; const vicini = scelta.modo === 'seduto'; scelta.posto = v[0]; scelta.scelti = v.slice(0, 2); punt.on = 0; scelta.avvisa = true; vola('seduto', dur || (vicini ? 1 : 1.5)); suScelto(scelta.scelti.map((i) => posti[i].n)); };
  /** il posto accanto, nella stessa fila e senza passare il corridoio: prima quello a destra, poi quello a sinistra */
  const accanto = (n) => { const i = trova(n); if (i < 0) return null; const f = posti[i], k = +f.n.slice(1); for (const d of [1, -1]) { const j = trova(f.n[0] + (k + d)); if (j >= 0 && Math.abs(posti[j].f.x - f.f.x) < .8) return posti[j].n; } return null; };

  // ───────── la mano. La poltrona sotto: la scatola più vicina lungo lo sguardo; dall'alto vale anche toccare il corridoio
  const suolo = new THREE.Plane(V(0, 0, 1), -.55), colpo = V(), HX = .275, HY = .30, HZ = .97;
  const scatola = (o, v, f) => { let a = 0, b = 60; for (const [p, q, lo, hi] of [[o.x, v.x, f.x - HX, f.x + HX], [o.y, v.y, f.y - HY, f.y + HY], [o.z, v.z, .1, HZ]]) { if (Math.abs(q) < 1e-6) { if (p < lo || p > hi) return -1; continue; } let t0 = (lo - p) / q, t1 = (hi - p) / q; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); b = Math.min(b, t1); if (a > b) return -1; } return a; };
  const mia = (i) => scelta.modo === 'seduto' && scelta.scelti.includes(i);
  const sotto = () => { raggio.setFromCamera({ x: punt.x, y: -punt.y }, cam); const o = raggio.ray.origin, v = raggio.ray.direction; let m = 60, chi = -1; for (let i = 0; i < N; i++) { const q = posti[i]; if (q.g || mia(i)) continue; const t = scatola(o, v, q.f); if (t > .35 && t < m) { m = t; chi = i; } } if (chi < 0 && scelta.modo === 'alto' && raggio.ray.intersectPlane(suolo, colpo)) { let l0 = 1.35; for (let i = 0; i < N; i++) { const q = posti[i]; if (q.g) continue; const l = Math.hypot(q.f.x - colpo.x, (q.f.y - colpo.y) * .8); if (l < l0) { l0 = l; chi = i; } } } return chi; };
  // dove finisce la luce se sotto non c'è una poltrona: sullo schermo (occhio di bue), sul pavimento della platea, oppure su sipario, arco e muri (lì scaldano solo i contorni)
  const dove = V(), arriva = () => { const o = raggio.ray.origin, v = raggio.ray.direction; let t = 99, che = null; const prova = (k, nome, dentro) => { if (k > .4 && k < t) { tB.copy(o).addScaledVector(v, k); if (!dentro || dentro(tB)) { t = k; che = nome; } } };
    if (v.z < -.001) { prova((.45 - o.z) / v.z, 'sala', (p) => p.y < -2.4 && p.y > -17); prova((PAV - o.z) / v.z, 'muro', (p) => p.y >= 0 && p.y < LED); } if (v.y > 0) { prova((LED - o.y) / v.y, 'schermo', (p) => Math.abs(p.x) < TENDA && p.z > PAV && p.z < 9.6); prova((1.72 - o.y) / v.y, 'muro', (p) => Math.abs(p.x) >= TENDA && Math.abs(p.x) < 5.8 && p.z > PAV); prova((.1 - o.y) / v.y, 'muro', (p) => p.z < PAV || Math.abs(p.x) > 5.5 || p.z > 9.6); }
    for (const s of [-1, 1]) prova((s * 8.6 - o.x) / v.x, 'muro'); if (v.z > .001) prova((12.6 - o.z) / v.z, 'muro'); if (che) dove.copy(o).addScaledVector(v, t); return che; };

  // da sola, dopo tre secondi di mano ferma, la luce va a posarsi su una poltrona per volta: si alza e dice come si chiama
  const vicina = (x, y) => { let m = 9, chi = -1; posti.forEach((p, i) => { const l = Math.hypot(p.f.x - x, (p.f.y - y) * 1.4); if (!p.g && l < m) { m = l; chi = i; } }); return chi; };
  const GIRO = [[1.4, -8.9], [-2.6, -9.85], [3.6, -10.8], [-1.2, -11.75], [-4.4, -8.9], [2.2, -9.85]], gita = { i: 0, t: 0, chi: -1 };
  let seduta = 0, zonata = 0, pose0 = -1, calda = 0; const mira = V(1.4, -8.9, .6), meta = V(1.4, -8.9, .6), pool = { r: 0, meta: 0 }, luce = { x: 0, z: 4, w: 0 }, orma = V(), passi = [], luci = { mano: 1300, sala: .26, contro: 460, alto: 5, seduto: 3.8 };
  function scegli(dt) {
    scelta.t = Math.min(1, scelta.t + dt / scelta.dur); const led = scelta.modo === 'led', dal = da.modo === 'led' || led, e = (dal ? strattone : volo)(scelta.t), alt = scelta.modo === 'alto', st = cam.aspect < .8;
    scelta.su = alt ? Math.max(scelta.da0, liscia(e, 0, .45)) : led ? Math.max(scelta.da0, liscia(e, .5, .9)) : Math.min(scelta.da0, 1 - liscia(e, .45, .96)); scelta.comp = lerp(scelta.comp0, led ? 0 : alt ? 1 : 2 - vicinanza(scelta.posto), led ? liscia(e, .25, 1) : liscia(e, 0, .85)); S.on.value = 1 - Math.pow(1 - liscia(scelta.comp, .30, 1), 2); componi(scelta.comp);
    stazione(staz); if (dal) { const D0 = LED - da.pos.y, D1 = LED - staz.pos.y, D = lerp(D0, D1, e), s = Math.exp(lerp(Math.log(focale(da.fov) / D0), Math.log(focale(staz.fov) / D1), e)); cam.position.set(lerp(da.pos.x, staz.pos.x, e), LED - D, lerp(da.pos.z, staz.pos.z, e)); cam.fov = gradi(s * D); } else { cam.position.lerpVectors(da.pos, staz.pos, e); if (scelta.modo === 'seduto' && da.modo === 'alto') cam.position.z += Math.sin(e * PI) * .5; cam.fov = lerp(da.fov, staz.fov, e); }
    cam.quaternion.slerpQuaternions(da.q, staz.q, e); staz.sh0 = lerp(da.sh, staz.sh, e); staz.sx0 = lerp(da.sx, staz.sx, e);
    if (dal && e < 1) staz.sh0 += occhi(cam.position, cam.quaternion, cam.fov, staz.sh0, occhiZ(S.P.value)) - lerp(da.occhi, occhi(staz.pos, staz.q, staz.fov, staz.sh, occhiZ(comp[led ? 0 : alt ? 1 : 2].P)), e);
    // la mano sposta la testa, e la camera respira sempre
    punt.sx += ((punt.on ? punt.x : 0) - punt.sx) * (1 - Math.exp(-dt * 3)); punt.sy += ((punt.on ? punt.y : 0) - punt.sy) * (1 - Math.exp(-dt * 3)); const vivo = led ? 0 : (dal ? liscia(e, .7, 1) : e) * .35;
    cam.position.x += (punt.sx * .26 + Math.sin(tempo * .31) * .07) * vivo; cam.position.z += (-punt.sy * .10 + Math.sin(tempo * .43 + 1) * .025) * vivo; cam.position.y += Math.sin(tempo * .24) * .10 * vivo; if (vivo) { cam.rotateY(-punt.sx * (alt ? .022 : .10) * vivo / .35); cam.rotateX(-punt.sy * (alt ? .015 : .05) * vivo / .35); }
    if (scelta.t >= 1 && scelta.avvisa) { scelta.avvisa = false; if (scelta.modo === 'seduto') suArrivo(scelta.scelti.map((i) => posti[i].n)); }
    sposta(staz.sh0, staz.sx0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); F.fin.uniforms.eff.value = led ? 1 - liscia(e, .4, 1) : dal ? liscia(e, .1, .7) : 1;

    // cosa c'è sotto la mano
    const libera = !led && scelta.t > .6, attiva = punt.on && libera; let v = attiva ? sotto() : -1, che = v >= 0 ? 'poltrona' : attiva ? arriva() : null, sola = false; const ferma = tempo - punt.t > 3;
    if (che === 'poltrona') { meta.set(posti[v].f.x, posti[v].f.y, .62); pool.meta = 1; } else if (che === 'sala' && !ferma) { meta.copy(dove); meta.z = .5; pool.meta = 1; } else if ((che === 'schermo' || che === 'muro') && !ferma) pool.meta = 0;
    else if (!libera) pool.meta = led ? 0 : pool.meta;
    else if (ferma || punt.t < -50 || !punt.on) { sola = true; pool.meta = 1;
      if (scelta.modo === 'seduto') { const f = posti[scelta.posto].f, k = tempo * .42; meta.set(f.x * .5 + Math.sin(k) * 2.6, Math.min(-3.4, f.y + 3.2 + Math.sin(k * .63) * .9), .6); }
      else { if (gita.chi < 0) { gita.chi = scelta.zona ? vicina(scelta.zona.x, scelta.zona.y) : vicina(...GIRO[gita.i % GIRO.length]); gita.t = 0; } gita.t += dt; if (gita.t > 3.4) { gita.i++; gita.t = 0; const [x, y] = GIRO[gita.i % GIRO.length], z = scelta.zona; gita.chi = z ? vicina(z.x + x * .5, z.y + (y + 10) * .8) : vicina(x, y); } const f = posti[gita.chi].f; meta.set(f.x, f.y, .62); if (gita.t > .1 && mira.distanceTo(meta) < .16 && gita.t < 3.2) v = gita.chi; } }
    if (!sola) gita.chi = -1; if (v !== scelta.sopra) { scelta.sopra = v; suSopra(v < 0 ? null : posti[v].n, sola); }
    // la luce nasce piccola dove serve e cresce; non compare mai in trasparenza
    const largaP = (alt ? 1.35 : .95) * pool.meta; if (pool.r < .06 && pool.meta) mira.copy(meta); else mira.lerp(meta, 1 - Math.exp(-dt * (sola ? 3.4 : 11))); pool.r += (largaP - pool.r) * (1 - Math.exp(-dt * (largaP > pool.r ? 5.5 : 9))); if (pool.r < .004) pool.r = 0;
    U.uMira.value.copy(mira); U.uPool.value.set(pool.r, 1); const acc = clamp(pool.r / .7, 0, 1);
    mano.position.set(mira.x * .55, mira.y - 4.6, 9.6); mano.target.position.copy(mira); mano.angle = Math.atan(Math.max(.2, pool.r) * 1.5 / mano.position.distanceTo(mira)); mano.intensity = luci.mano * acc * (alt ? 1.05 : st ? .5 : .72); mano.shadow.camera.far = 16;
    // lo schermo sotto la mano: un occhio di bue
    const suS = che === 'schermo' && !ferma ? 1 : 0; if (suS) { if (luce.w < .03) { luce.x = dove.x; luce.z = dove.z; } luce.x += (dove.x - luce.x) * (1 - Math.exp(-dt * 12)); luce.z += (dove.z - luce.z) * (1 - Math.exp(-dt * 12)); } luce.w += (suS - luce.w) * (1 - Math.exp(-dt * 7)); S.faro.value.set(luce.x, luce.z, 1.5, luce.w);
    // la scia: dove la mano è passata i contorni restano roventi un secondo
    const qui = che === 'poltrona' || che === 'sala' ? mira : che === 'muro' && !ferma ? dove : null; if (qui && !sola && orma.distanceTo(qui) > .34) { orma.copy(qui); passi.unshift({ x: qui.x, y: qui.y, z: qui.z, w: 1 }); passi.length = Math.min(passi.length, 7); } calda += ((che === 'muro' && !ferma ? 1 : 0) - calda) * (1 - Math.exp(-dt * 9)); const Z = F.linee.uniforms.scia.value; Z[0].set(dove.x, dove.y, dove.z, che === 'muro' ? calda : calda * .5); for (let i = 0; i < 7; i++) { const p = passi[i]; if (p) { p.w = Math.max(0, p.w - dt); Z[i + 1].set(p.x, p.y, p.z, p.w * p.w); } else Z[i + 1].w = 0; }
    const k1 = 1 - Math.exp(-dt * 10), due = scelta.modo === 'seduto' && scelta.scelti.length > 1; for (let i = 0; i < N; i++) { const q = posti[i], su = i === v, sc = scelta.scelti.includes(i) && (alt || due); q.alza += ((su ? (alt ? .5 : .10) : sc ? (alt ? .42 : .05) : 0) - q.alza) * k1; q.luce += ((su ? 1 : sc ? 1.15 : 0) - q.luce) * k1; }
    const K = F.linee.uniforms.quali.value; if (v >= 0) { const f = posti[v].f; K[0].set(f.x, f.y, posti[v].alza, pose0 === v ? Math.min(1, K[0].w + dt * 9) : .2); } else K[0].w = Math.max(0, K[0].w - dt * 7); pose0 = v; for (let j = 0; j < 2; j++) { const i = scelta.scelti[j], su = i !== undefined && (alt || due); if (su) K[j + 1].set(posti[i].f.x, posti[i].f.y, posti[i].alza, Math.min(1, K[j + 1].w + dt * 6)); else K[j + 1].w = Math.max(0, K[j + 1].w - dt * 5); }
  }
  function stato(dt) {
    U.uT.value = tempo; scegli(dt); U.uSu.value = scelta.su; U.uVia.value = Math.min(1, scelta.su * 2.5); segni.material.uniforms.o.value = scelta.su * (scelta.modo === 'alto' ? 1 : .5); segni.visible = scelta.su > .05;
    U.uSala.value = luci.sala * lerp(1, .8, scelta.su); contro.intensity = luci.contro * lerp(1, .5, scelta.su); alto.intensity = lerp(60, 150, scelta.su); emi.intensity = lerp(.18, .45, scelta.su); PIANO.inv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
    seduta += ((scelta.modo === 'seduto' ? 1 : 0) - seduta) * (1 - Math.exp(-dt * 4)); zonata += ((scelta.zona && scelta.modo === 'alto' ? 1 : 0) - zonata) * (1 - Math.exp(-dt * 4)); F.filtro.uniforms.piede.value = Math.max(seduta, zonata); F.filtro.uniforms.cima.value = clamp(1 - (zone.sotto || H * .8) / H + .13, .1, .75); F.filtro.uniforms.luceS.value = lerp(luci.seduto, luci.alto, scelta.su);
  }
  function disegna(rt = null) {
    r.info.reset(); r.shadowMap.needsUpdate = true; r.setRenderTarget(RT.m); r.render(scena, cam); dis(F.linee, RT.l); dis(F.filtro, RT.c); dis(F.lum, RT.q);
    const s = F.sfo.uniforms, bl = (a, b, w, h, x, y) => { s.t.value = a.texture; s.d.value.set(x / w, y / h); dis(F.sfo, b); }, q = RT.q, e = RT.b3; bl(q, RT.b1, q.width, q.height, 1, 0); bl(RT.b1, RT.b2, q.width, q.height, 0, 1); bl(RT.b2, e, e.width, e.height, .6, 0); bl(e, RT.b4, e.width, e.height, 0, 1); bl(RT.b4, e, e.width, e.height, 1.6, 0); bl(e, RT.b4, e.width, e.height, 0, 1.6); dis(F.fin, rt);
  }
  /* la preparazione, un pezzetto per volta: ogni cosa si disegna una volta da sola su una tela minuscola, così la scheda video ha già forme e programmi al primo gesto. In mezzo, la profondità vista dal proiettore: dice dove la foto della sala vale e dove qualcosa la copriva */
  const buio = new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide }), chiuso = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 8.4), buio); chiuso.rotation.x = PI / 2; chiuso.position.set(0, 1.72, 5.33); chiuso.visible = false; scena.add(chiuso);
  function* passiPrepara() {
    const cose = []; scena.traverse((o) => { if (o.isMesh) cose.push(o); }); const vis = cose.map((o) => o.visible), solo = (f) => cose.forEach((o, i) => { o.visible = f(o, i); }), prima = () => solo((o, i) => vis[i]);
    muovi(true); yield 'fermo'; for (const x of cose) { solo((o) => o === x); r.setRenderTarget(RT.b4); r.render(scena, cam); prima(); yield 'forma ' + (x.name || x.geometry.type); }
    for (const [k, m] of Object.entries(F)) { dis(m, RT.q); yield 'passaggio ' + k; }
    solo((o) => o === chiuso || mazzi.includes(o) || o.parent === sala); scena.overrideMaterial = buio; r.setRenderTarget(A.rt); r.clear(); r.render(scena, A.c); scena.overrideMaterial = null; r.setRenderTarget(null); prima(); chiuso.visible = false; yield 'profondità';
    segni.visible = true; muovi(); disegna(RT.q); preparato = true;
  }
  const prepara = () => { for (const _ of passiPrepara()); };
  let cala = 0, pieno = 1, basta = false;
  function fotogramma(ora) {
    const dt = Math.min(.05, (ora - ultimo) / 1000 || .016); ultimo = ora; if (!fermoTempo && !calma) tempo += dt; else if (calma) tempo += dt * .0001; misura(); if (!W || !H) return; suPasso(dt); if (!preparato) prepara(); stato(dt); muovi(); disegna();
    ema += (dt * 1000 - ema) * .06; if (++conta > 50 && !fermoTempo) { conta = 0;   // meno punti solo se serve davvero: col risparmio energetico il telefono sta a 30 al secondo comunque, e allora si torna nitidi
      if (cala) { if (ema > cala * .92) { resa = pieno; basta = true; } cala = 0; } if (!basta && ema > 21 && resa > .5) { cala = ema; pieno = resa; resa = Math.max(.5, resa - .16); } }
  }
  const ac = new AbortController(), AS = { signal: ac.signal };
  const qui = (e) => { const b = canvas.getBoundingClientRect(); punt.x = (e.clientX - b.left) / b.width * 2 - 1; punt.y = (e.clientY - b.top) / b.height * 2 - 1; punt.on = 1; punt.t = tempo; };
  // col mouse la luce segue la freccia; col dito segue il dito, e quando una zona è avvicinata il dito la trascina
  let dito = 0, presa = null, strascico = 0; const molla = () => { clearTimeout(dito); dito = setTimeout(() => { punt.on = 0; }, 1400); };
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') return qui(e); if (presa && scelta.zona) { const k = 7.4 / focale(40) * 1.55, dx = e.clientX - presa.x, dy = e.clientY - presa.y; strascico += Math.abs(dx) + Math.abs(dy); scelta.zona.x = clamp(scelta.zona.x - dx * k, -6.4, 6.4); scelta.zona.y = clamp(scelta.zona.y + dy * k * 1.35, -15.2, -4); presa = { x: e.clientX, y: e.clientY }; punt.on = 0; punt.t = tempo; return; } qui(e); molla(); }, AS);
  canvas.addEventListener('pointerdown', (e) => { strascico = 0; if (e.pointerType !== 'mouse') { presa = { x: e.clientX, y: e.clientY }; qui(e); molla(); } }, AS); for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { presa = null; }, AS); canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') punt.on = 0; }, AS);
  canvas.addEventListener('click', (e) => { if (strascico > 12 && scelta.zona) return; qui(e); molla(); if (scelta.t < .7 || scelta.modo === 'led') return; const v = sotto(); if (scelta.modo === 'alto' && cam.aspect < .8 && !scelta.zona) { if (v >= 0) { const f = posti[v].f; scelta.zona = { x: clamp(f.x, -5.4, 5.4), y: clamp(f.y, -15, -4.6) }; suZona(true); vola('alto', .8); punt.on = 0; } } else if (v >= 0) siediti(v); else if (scelta.modo === 'alto' && scelta.zona) tutta(); }, AS);
  let anello = 0; const giro = (o) => { anello = requestAnimationFrame(giro); fotogramma(o); };
  const inizio = () => { scelta.modo = 'led'; scelta.zona = null; scelta.scelti = []; scelta.su = scelta.da0 = 1; scelta.comp = scelta.comp0 = 0; scelta.t = 1; da.modo = 'led'; punt.on = 0; punt.t = -99; pool.r = pool.meta = 0; seduta = 0; misura(); stLed(staz); staz.sh0 = staz.sx0 = 0; cam.position.copy(staz.pos); cam.quaternion.copy(staz.q); cam.fov = staz.fov; da.pos.copy(staz.pos); da.q.copy(staz.q); da.fov = staz.fov; da.sh = da.sx = 0; gita.chi = -1; };
  misura(); return { N, posti, scena, cam, luci, alto, F, U, S, scelta, pool, mira, comp, VISTA, info: () => ({ ms: +ema.toFixed(1), dpr: +dpr.toFixed(2), tri: r.info.render.triangles, modo: scelta.modo, posti: scelta.scelti.map((i) => posti[i].n), focale: Math.round(focale(cam.fov)) }),
    manifesto, zone: (z) => { Object.assign(zone, z); stAlto.k = ''; }, inizio, dallAlto, tutta, siediti, accanto, alLed: (dur = .7) => { scelta.zona = null; punt.on = 0; suZona(false); vola('led', dur); }, fermo: () => scelta.t >= 1, t: () => scelta.t,
    /** la mano, da fuori: x e y in punti dello schermo */
    mano: (x, y) => { const b = canvas.getBoundingClientRect(); punt.x = (x - b.left) / b.width * 2 - 1; punt.y = (y - b.top) / b.height * 2 - 1; punt.on = 1; punt.t = tempo; },
    /** il filmato del manifesto (o la sua prima immagine): lo stesso elemento, non se ne scarica un altro */
    film: (x) => { const v = S.film.value; if (v.image === x) return; if (v !== nero) v.dispose(); const t = x instanceof HTMLVideoElement ? new THREE.VideoTexture(x) : new THREE.Texture(x); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; S.film.value = t; S.D.value.set(x.videoWidth || x.naturalWidth, (x.videoHeight || x.naturalHeight) / 2); },
    dove: (n) => { const i = trova(n); if (i < 0) return null; tA.copy(posti[i].f); tA.z = 1.02 + posti[i].alza; tA.project(cam); return { x: (tA.x * .5 + .5) * W, y: (.5 - tA.y * .5) * H }; },
    passo: (dt) => { tempo += dt; fermoTempo = true; misura(); if (!preparato) prepara(); stato(dt); muovi(); disegna(); }, vivi: () => { fermoTempo = false; if (!anello) { ultimo = performance.now(); giro(ultimo); } }, ferma: () => { cancelAnimationFrame(anello); anello = 0; }, gira: () => !!anello,
    scalda: async () => {
      misura(); for (const [t, b] of strisce.splice(0)) { const alta = Math.max(16, Math.round((piccolo ? 6e5 : 1.6e6) / 4 / b.width)); for (let y = 0; y < b.height; y += alta) { await respiro('striscia'); const h = Math.min(alta, b.height - y), s = await createImageBitmap(b, 0, y, b.width, h); t.generateMipmaps = y + h >= b.height; r.copyTextureToTexture(new THREE.Vector2(0, y), { image: s }, t); s.close(); } b.close(); }
      await respiro('scritta'); r.initTexture(S.scritta.value); const attese = [], uno = (g, m) => new THREE.InstancedMesh(g, m, 1), compila = async (o, c = cam, x = scena, rt = RT.m) => { await respiro('materiale'); r.setRenderTarget(rt); attese.push(r.compileAsync(o, c, x)); r.setRenderTarget(null); };
      for (const o of [mazzi[0], ombre, sala.children[0], sala.children.find((m) => m.name.endsWith('_t')), parete, lucido, teli[0], segni, chiuso, uno(mazzi[2].geometry, buio), uno(mazzi[2].geometry, profondo)]) await compila(o); for (const [k, m] of Object.entries(F)) { const q = new THREE.Mesh(quad.geometry, m); await compila(q, qC, qS, k === 'fin' ? null : RT.q); }
      await respiro('attesa'); await Promise.all(attese); await respiro('primo'); for (const p of passiPrepara()) await respiro(p);
    },
    distruggi: (persa) => { cancelAnimationFrame(anello); anello = 0; ac.abort(); clearTimeout(dito); if (persa) return; scena.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); Object.values(RT).forEach((x) => x.dispose()); A.rt.dispose(); r.dispose(); r.forceContextLoss(); } };
}
