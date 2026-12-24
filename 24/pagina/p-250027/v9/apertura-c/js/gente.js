// gente.js · le persone sedute nei posti occupati. Lo usa sala.js, e si carica solo quando c'è almeno un posto occupato.
// Sono ombre: persone inventate, fotografate di spalle in controluce, diventate nere con un filo di luce sui bordi. La tavola sta in teatro/gente.webp e si rifà con posti/strumenti/gente.py (rosso = persona, verde = luce).
// Ogni poltrona ha sempre la stessa persona: altezza, corporatura, verso e postura vengono dal nome del posto. Si disegnano in una tela a parte, dalla più lontana alla più vicina, così i capelli restano morbidi anche davanti allo schermo; le nasconde la profondità della sala (schienali, bordo del palco).
// Safari: mai pow() di negativi, mai smoothstep con i bordi al contrario.

const COL = 6, RIG = 3, TANTE = COL * RIG;
// quanti punti (su 512) c'è di vuoto sopra i capelli, e quanto è alta da seduta quella persona: metri da terra alla cima dei capelli
const CIMA = [39, 49, 36, 39, 57, 54, 55, 98, 58, 77, 35, 38, 52, 43, 44, 36, 36, 36], ALTA = [1.33, 1.26, 1.32, 1.27, 1.31, 1.25, 1.30, 1.22, 1.29, 1.25, 1.37, 1.33, 1.26, 1.32, 1.25, 1.34, 1.21, 1.30], LARGA = [.50, .47, .48, .45, .52, .46, .49, .45, .50, .46, .54, .49, .46, .50, .46, .49, .46, .48];
const semi = (n) => { let h = 2166136261; for (const c of n) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h |= 0; h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

/** posti = l'elenco di sala.js · z = la profondità della sala · tavola = teatro/gente.webp già aperta */
export function creaGente({ THREE, U, posti, cam, z, tavola, RUMORE }) {
  const chi = posti.filter((p) => !p.g), N = chi.length, t = new THREE.Texture(tavola); Object.assign(t, { flipY: false, colorSpace: THREE.NoColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4, needsUpdate: true });
  // mai due uguali vicini: chi è già seduto accanto o davanti non si ripete
  const presi = new Map(); chi.forEach((p) => { const r = semi(p.n), f = p.n[0].charCodeAt(0), k = +p.n.slice(1), vicini = [presi.get(p.n[0] + (k - 1)), presi.get(p.n[0] + (k - 2)), presi.get(p.n[0] + (k - 3)), ...[-1, 0, 1].flatMap((d) => [1, 2].map((e) => presi.get(String.fromCharCode(f - e) + (k + d))))]; let c = 0; for (let i = 0; i < 12; i++) { c = Math.floor(r() * TANTE); if (!vicini.includes(c)) break; } presi.set(p.n, c);
    p.u = { c, verso: r() < .5 ? -1 : 1, alta: ALTA[c] + (r() - .5) * .10, larga: LARGA[c] * (.95 + r() * .10), x: (r() - .5) * .07, y: .10 + r() * .05, fase: r() * 50, qui: 0, ritardo: r() }; });
  const g = new THREE.PlaneGeometry(1, 1), aP = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), aQ = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); g.setAttribute('aP', aP); g.setAttribute('aQ', aQ);
  const V = { t: { value: t }, z, uT: U.uT, uSu: U.uSu, uMira: U.uMira, uPool: U.uPool, uOnda: U.uOnda, nf: { value: new THREE.Vector2(cam.near, cam.far) }, tela: { value: new THREE.Vector2(1, 1) } };
  const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: V, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    // aP = dove sta la cima dei capelli (x, y, z) e quanto è larga la figura, col segno del verso · aQ = quale persona, quanto vuoto c'è sopra i capelli, il suo tempo, quanto c'è (0-1)
    vertexShader: `attribute vec4 aP, aQ; uniform float uT, uSu; varying vec2 vU; varying vec3 vW; varying float vQui, vD; flat varying float vC;
      void main(){ float l = abs(aP.w), giu = 1.62, s = position.x, v = .5 - position.y, o = uT*.5 + aQ.z;
        // si muove appena: respira, ogni tanto si sposta sulla poltrona
        float dondola = (sin(o*.62) + .6*sin(o*1.37 + 2.))*.011, piega = (sin(o*.41 + 1.) + .5*sin(o*.93))*.014;
        vec3 q = vec3(aP.x, aP.y, aP.z), d = q - cameraPosition; float lon = length(d.xy); vec2 f = d.xy/max(lon, .001);
        // guarda verso il palco: di sbieco non si gira del tutto verso chi guarda
        float a = clamp(atan(f.x, max(f.y, .001)), -.62, .62); vec3 de = vec3(cos(a), -sin(a), 0.), av = vec3(sin(a), cos(a), 0.);
        float pitch = atan(-d.z, max(lon, .001)), cor = clamp(pitch, 0., 1.2)*mix(.62, .80, uSu); vec3 su = vec3(av.xy*sin(cor), cos(cor));
        float y = aQ.y*l - v*giu*l, x = s*l + dondola + piega*(y + .5)*2.;
        y -= (1. - aQ.w)*.16; vec3 base = q - vec3(0., 0., .34); vec3 w = base + de*x + su*(y + .34);
        vU = vec2(aP.w < 0. ? .5 - s : s + .5, v*giu); vC = aQ.x; vQui = aQ.w; vW = w; vD = length(d); gl_Position = projectionMatrix*viewMatrix*vec4(w, 1.); }`,
    fragmentShader: `uniform sampler2D t, z; uniform vec2 nf, tela, uPool; uniform vec3 uMira; uniform float uT, uSu, uOnda; varying vec2 vU; varying vec3 vW; varying float vQui, vD; flat varying float vC; ${RUMORE}
      float vera(float d){ return nf.x*nf.y/(nf.y - d*(nf.y - nf.x)); }
      void main(){ vec2 p = vec2(clamp(vU.x, .004, .996), min(vU.y, .985)), c = vec2(mod(vC, ${COL}.), floor(vC/${COL}. + .001)), u = (c + clamp(p, .006, .994))/vec2(${COL}., ${RIG}.);
        // chi sta a un palmo dal naso è fuori fuoco: l'occhio guarda il palco
        vec2 e = dFdx(vU)*vec2(384.), h = dFdy(vU)*vec2(384.); float lod = max(.5*log2(max(max(dot(e, e), dot(h, h)), 1e-6)), 0.); lod = max(lod, 1.9*(1. - smoothstep(.6, 1.9, vD))*(1. - uSu)); vec4 s = textureLod(t, u, min(lod, 4.));
        float a = s.r*vQui; if (a < .004) discard;
        // dietro agli schienali e al bordo del palco non si vede
        float mio = vera(gl_FragCoord.z), suo = vera(texture2D(z, gl_FragCoord.xy/tela).r); a *= smoothstep(-.045, .015, suo - mio); a *= smoothstep(.34, .70, vD); if (a < .004) discard;
        // la luce: rossa vicino allo schermo, più calda e più chiara dove cadono i fari; il lato verso il centro del palco prende di più
        // dall'alto sono piccole: il filo di luce si allarga, se no si perdono
        float palco = exp(-max(-2.6 - vW.y, 0.)/7.5), n = n3(vW*vec3(9., 9., 11.) + vec3(0., 0., -uT*.35)), lato = .72 + .56*clamp((p.x - .5)*sign(-vW.x)*2. + .5, 0., 1.);
        float g = min(s.g/max(s.r, .3), 1.), filo = mix(g*g, g*1.25, uSu)*(.55 + .75*n)*lato, riga = mix(smoothstep(.10, .62, g), smoothstep(.03, .26, g), uSu); vec3 l = vW - uMira; float mano = exp(-dot(l.xy, l.xy)/max(uPool.x*uPool.x*1.3, .001))*uPool.y*step(.05, uPool.x);
        float forza = mix(.50 + .75*palco, .95 + .55*palco, uSu)*(1. + .9*mano), ond = uOnda - vW.y, acc = mix(.04, 1., smoothstep(0., 2.6, ond));
        vec3 rosso = mix(vec3(.52, .030, .018), vec3(1.05, .26, .13), clamp(filo*1.25, 0., 1.)); vec3 col = vec3(.0046, .0034, .0031) + rosso*filo*riga*forza*acc*1.25 + vec3(.16, .020, .014)*g*(.22 + .5*mano)*acc;
        gl_FragColor = vec4(sqrt(max(col, vec3(0.)))*a, a); }` }), N); m.frustumCulled = false; m.count = 0; m.name = 'gente'; const scena = new THREE.Scene(); scena.add(m);
  const fila = chi.slice(); let quanti = 0;
  return { scena, m, U: V, chi, get quanti() { return quanti; },
    /** a ogni fotogramma: chi arriva sale piano al suo posto, chi se ne va scende; poi si mettono in ordine, dal più lontano */
    muovi(dt, w, h, via) { V.tela.value.set(w, h); const c = cam.position; let k = 0; for (const p of chi) { const o = p.u, meta = p.preso && !via.includes(p.n) ? 1 : 0; if (o.qui !== meta) { if (meta && o.attesa > 0) o.attesa -= dt; else o.qui += Math.sign(meta - o.qui) * Math.min(Math.abs(meta - o.qui), dt * (meta ? 1.9 : 3.2)); } if (!meta) o.attesa = .1 + o.ritardo * .9; p.d2 = (p.f.x - c.x) ** 2 + (p.f.y - c.y) ** 2; }
      fila.sort((a, b) => b.d2 - a.d2); for (const p of fila) { const o = p.u, q = o.qui; if (q < .004) continue; aP.setXYZW(k, p.f.x + o.x, p.f.y + o.y, p.f.z + o.alta, o.larga * o.verso); aQ.setXYZW(k, o.c, CIMA[o.c] / 512, o.fase, q * q * (3 - 2 * q)); k++; } quanti = m.count = k; aP.needsUpdate = aQ.needsUpdate = true; return k; },
    /** subito tutti al loro posto, senza ingresso */
    seduti() { for (const p of chi) { p.u.qui = p.preso ? 1 : 0; p.u.attesa = 0; } },
    libera() { g.dispose(); m.material.dispose(); t.dispose(); } };
}
