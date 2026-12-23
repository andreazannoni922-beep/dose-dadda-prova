// Centinaia di biglietti in volo che, scorrendo, si siedono uno per uno in platea davanti a Dose e Dadda.
// Carta curva per esemplare, molla per ogni foglio e vortice inclinato vengono da "Nota" (Profitize Build).
import * as THREE from 'three';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const liscia = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, morbida = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const seme = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const RAP = 1705 / 959, TIPI = [[8, 8], [1032, 8], [8, 592], [1032, 592]], TW = 1000, TH = Math.round(TW / RAP);

// quattro facce: la foto, avorio, nero e il retro
function facciate(img, nomi, logo) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1184; const g = c.getContext('2d');
  const sagoma = (x, y) => { const r = 18, t = 26, m = x + TW / 2; g.beginPath(); g.moveTo(x + r, y); g.lineTo(m - t, y); g.arc(m, y, t, Math.PI, 0, true); g.lineTo(x + TW - r, y); g.arcTo(x + TW, y, x + TW, y + r, r); g.lineTo(x + TW, y + TH - r); g.arcTo(x + TW, y + TH, x + TW - r, y + TH, r); g.lineTo(m + t, y + TH); g.arc(m, y + TH, t, 0, Math.PI, true); g.lineTo(x + r, y + TH); g.arcTo(x, y + TH, x, y + TH - r, r); g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r); g.closePath(); };
  const scritte = (x, y, col, alto) => { const k = alto / 700; g.fillStyle = col; g.save(); g.translate(x, y); g.scale(k, k); for (const p of nomi[0]) g.fill(new Path2D(p)); g.restore(); };
  TIPI.forEach(([x, y], i) => { g.save(); sagoma(x, y); g.clip(); g.fillStyle = ['#241310', '#efe8e2', '#120e0c', '#e4dbd3'][i]; g.fillRect(x, y, TW, TH);
    if (i === 0) g.drawImage(img, x, y, TW, TH);
    if (i === 1 || i === 2) { const col = i === 1 ? '#9c1c18' : '#efe8e2', k = 139 / 700; g.fillStyle = col; g.save(); g.translate(x + 66, y + 251); g.scale(k, k); for (const p of nomi[0]) g.fill(new Path2D(p)); g.restore(); g.save(); g.translate(x + 66, y + 251); g.scale(k, k); for (const p of nomi[1]) g.fill(new Path2D(p)); g.restore(); }
    if (i === 3) { const w = 330, h = w * logo.height / logo.width; g.globalAlpha = .8; g.filter = 'brightness(0)'; g.drawImage(logo, x + (TW - w) / 2, y + (TH - h) / 2, w, h); g.filter = 'none'; g.globalAlpha = 1; }
    g.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}

export function creaPlatea({ img, nomi, logo, piccolo }) {
  const FILE = piccolo ? 7 : 10, LATO = piccolo ? 6 : 8, SEDUTI = FILE * LATO * 2, N = SEDUTI + (piccolo ? 20 : 60), rnd = seme(11);
  const geo = new THREE.PlaneGeometry(1, 1, 10, 2), aT = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), aC = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); aC.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aT', aT); geo.setAttribute('aC', aC);
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { t: { value: facciate(img, nomi, logo) }, uFondo: { value: new THREE.Color() }, uOp: { value: 1 } },
    vertexShader: `attribute vec4 aT, aC; varying vec2 vU, vP; varying vec3 vN; varying float vS; varying vec4 vR;
      void main() { vec3 p = position; float x = p.x, y = p.y; p.z += aC.x * x * x + aC.y * x * y + aC.z * sin(x * 7. + y * 2.); vec3 n = normalize(vec3(-(2. * aC.x * x + aC.y * y + aC.z * 7. * cos(x * 7. + y * 2.)), -(aC.y * x + aC.z * 2. * cos(x * 7. + y * 2.)), 1.));
        mat3 m = mat3(instanceMatrix); vN = normalize(m * (n / vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2])))); vU = uv; vP = position.xy; vR = aT; vS = aC.w; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform sampler2D t; uniform vec3 uFondo; uniform float uOp; varying vec2 vU, vP; varying vec3 vN; varying float vS; varying vec4 vR;
      void main() { bool davanti = gl_FrontFacing; vec2 u = davanti ? vU : vec2(1. - vU.x, vU.y); vec4 r = davanti ? vR : vec4(${((1032) / 2048).toFixed(6)}, ${(1 - (592 + TH) / 1184).toFixed(6)}, vR.zw); vec4 c = texture2D(t, r.xy + u * r.zw); if (c.a < .02) discard; vec3 n = normalize(vN) * (davanti ? 1. : -1.);
        float l = clamp(.42 + .70 * max(0., dot(n, normalize(vec3(-.35, .62, .72)))), 0., 1.12), h = pow(max(0., dot(reflect(vec3(0., 0., -1.), n), normalize(vec3(-.3, .75, .6)))), 22.) * .22;
        vec3 k = c.rgb * l + h; k *= mix(1., .58 + .42 * smoothstep(-.5, .35, vP.y), vS); gl_FragColor = vec4(mix(uFondo, k, vR.w > 0. ? 1. : 1.) * c.a * uOp, c.a * uOp); }`, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  const mesh = new THREE.InstancedMesh(geo, mat, N); mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.renderOrder = -10; mesh.visible = false;
  const V = [...Array(N)].map((_, i) => { const siede = i < SEDUTI, tipo = siede ? (rnd() < .74 ? 1 : rnd() < .6 ? 2 : 0) : (rnd() < .5 ? 1 : rnd() < .5 ? 0 : 2), [x, y] = TIPI[tipo]; aT.setXYZW(i, x / 2048, 1 - (y + TH) / 1184, TW / 2048, TH / 1184);
    const fila = Math.floor(i / (LATO * 2)), n = i % (LATO * 2), posto = n - LATO + .5; return { siede, fila, posto: posto + Math.sign(posto) * .72, ang: rnd() * 6.283, rag: .35 + Math.sqrt(rnd()) * .75, alto: (rnd() - .5), vel: (.10 + rnd() * .16), f: rnd() * 6.283, q0: new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - .5) * 2.2, (rnd() - .5) * 2.4, rnd() * 6.283)), asse: new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).normalize(), gira: (.25 + rnd() * .5) * (rnd() < .5 ? -1 : 1), piega: (rnd() - .4) * .55, tor: (rnd() - .5) * .4, molla: 60 + rnd() * 80, arco: .10 + rnd() * .22, mis: .6 + rnd() * .75, via: rnd(),
      parte: siede ? .02 + .62 * (.62 * (1 - fila / FILE) * 0 + .62 * (fila / FILE) + .38 * rnd()) : 9, s: 0, v: 0, su: 0 }; });
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), A = new THREE.Vector3(), Q = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler();
  const comp = (v, lim, k) => v >= lim + k ? v : lim + k * Math.exp((v - lim - k) / k);
  return { mesh, texture: mat.uniforms.t.value,
    /** nasce 0…1 = escono da dietro al film; posa 0…1 = si siedono; c = biglietto grande {x, y, w}; sala = dove sta la platea {x, su, giu, mezza}; testo = bordo destro delle parole */
    disegna({ nasce, posa, c, sala, testo, riparo, tempo, dt, w, h, px, py, fondo, opaco }) {
      mesh.visible = true; mat.uniforms.uOp.value = opaco; mat.uniforms.uFondo.value.setRGB(...fondo.map((v) => v / 255)); const S1 = 1.32, S0 = piccolo ? .62 : .5, u = sala.mezza / ((LATO + .72) * S1 * 1.06), passo = u * 1.06;
      for (let i = 0; i < N; i++) { const b = V[i], g = clamp((posa - b.parte) / .3); b.v += (b.molla * (g - b.s) - 2 * Math.sqrt(b.molla) * b.v) * dt; b.s += b.v * dt; const e = clamp(b.s), ep = morbida(e);
        // in volo: vortice inclinato attorno al biglietto grande
        const a = b.ang + b.vel * tempo + nasce * 1.1, rr = b.rag * c.w * lerp(.25, 1.02, nasce) * (piccolo ? 1.15 : 1), cx = Math.cos(a) * rr * 1.12, cz = Math.sin(a) * rr, cy = b.alto * c.w * .62 * nasce + Math.sin(tempo * .7 + b.f) * 9 + cz * .30 - cx * .22; const lon = 1500 / (1500 - cz * .9);
        A.set(c.x + cx * lon, c.y + cy * lon, cz * .4 - 420); let mis = c.w * .105 * b.mis * lon * liscia(0, .35, nasce - b.via * .3) * (piccolo ? 1.25 : 1);
        if (!b.siede) { const k = liscia(.05, .75, posa - b.via * .25); A.x += (Math.cos(a) * 1.3 + .4) * w * .5 * k; A.y += (Math.sin(b.f) - .35) * h * .7 * k; mis *= lerp(1, 1.7, k) * (1 - liscia(.6, .98, k)); }
        if (riparo > 0 && testo > 0) { const l = testo + mis * .6 + 14; A.x = lerp(A.x, comp(A.x, l, w * .05), riparo); }
        Q1.setFromAxisAngle(b.asse, b.gira * tempo + b.f); Q.copy(b.q0).multiply(Q1); let piega = b.piega, tor = b.tor, fr = .02 * Math.sin(tempo * 5 + b.f), om = 0; P.copy(A);
        if (b.siede) { const s = lerp(S0, S1, b.fila / (FILE - 1)), x = b.posto * passo * s, y = lerp(sala.su, sala.giu, (s - S0) / (S1 - S0)) + (b.posto / LATO) ** 2 * u * .5 * s * -1, tw = u * s * .95;
          const X = sala.x + x, d = Math.hypot(X - px, y - py), alza = px > -1e3 ? Math.exp(-((d / (u * 2.6)) ** 2)) * e : 0; b.su += (alza - b.su) * Math.min(1, dt * 9);
          const Y = y - b.su * u * .62 * s; P.set(lerp(A.x, X, ep), lerp(A.y, Y, ep) - Math.sin(Math.PI * e) * b.arco * h * .5, lerp(A.z, -420 + b.fila * 14, ep)); mis = lerp(mis, tw, ep);
          E.set(-.42 + b.su * .3, -b.posto / LATO * .30, 0); Q1.setFromEuler(E); Q.slerp(Q1, 1 - (1 - e) ** 2.4); const r = (1 - e) ** 2; piega = piega * r + .10 * (1 - r); tor *= r; fr = fr * r + .035 * Math.sin(Math.PI * e) * Math.sin(tempo * 9 + b.f); om = ep; }
        const sc = 1500 / (1500 - P.z); P.x = (P.x - w / 2) / sc; P.y = (h / 2 - P.y) / sc; mis /= sc; S.set(mis, mis / RAP, mis); M.compose(P, Q, S); mesh.setMatrixAt(i, M); aC.setXYZW(i, piega, tor, fr, om); }
      mesh.instanceMatrix.needsUpdate = true; aC.needsUpdate = true;
    } };
}
