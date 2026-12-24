// palco.js · le tre figure di carta sul palco del Carani e i fari. Lo usa sala.js.
// Dose e Dadda seduti nelle poltrone rosse, Fede Salva in piedi di lato coi fogli: sagome da manifesto, stampate con la stessa scala di toni della pagina, bordo di carta strappata chiaro, spessore, ombra e riflesso a terra.
// Tre fogli fermi: la forma della carta sta in teatro/figure.webp, i toni di Dose e Dadda in teatro/loro.webp, quelli di Fede in teatro/fede.webp. Si rifanno con posti/strumenti/figure.py. Vivono come vive un cartone: dondolano appena, un faro ci passa sopra e l'ombra lo segue.
// I volti non si toccano: solo tinta, contrasto, grana e scontorno. Safari: mai pow() di negativi, mai smoothstep con i bordi al contrario.

/** metri per ogni unità (500 = dai capelli a terra): seduti 1,30 m dalla testa a terra e Fede 1,80, ingranditi del 12% */
export const GRANDI = 1.12, UM = 1.30 * GRANDI / 500, UF = 1.80 * GRANDI / 1024, TERRA = 552, CIMA = TERRA * UM, MEZZO = [220, 220, 168];
/** dove stanno, in metri dal centro: larghi sul computer, stretti sul telefono in piedi. x, y (verso lo schermo), quanto sono girati */
export const POSE = { largo: [[-.16, 1.0, .07], [1.36, 1.0, -.09], [-2.32, .80, .13]], stretto: [[-.02, 1.0, .04], [1.12, 1.0, -.07], [-1.20, .92, .08]] };

/** la carta stampata, uguale per le figure e per il loro riflesso. Vuole attorno RUMORE */
export const CARTA = /* glsl */`uniform sampler2D tavola, fedeT, loroT; uniform vec4 Fg[3]; uniform float fari, bolle, gs, passa;
  vec3 linC(vec3 c){ return mix(c/12.92, pow((max(c, vec3(0.)) + .055)/1.055, vec3(2.4)), step(.04045, c)); }
  vec3 scalaT(float g){ vec3 c = mix(vec3(14., 11., 10.), vec3(21., 12., 11.), clamp(g/.30, 0., 1.)); c = mix(c, vec3(74., 20., 16.), clamp((g - .30)/.13, 0., 1.)); c = mix(c, vec3(194., 47., 34.), clamp((g - .43)/.17, 0., 1.)); c = mix(c, vec3(238., 90., 62.), clamp((g - .60)/.22, 0., 1.)); c = mix(c, vec3(246., 185., 162.), clamp((g - .82)/.11, 0., 1.)); return linC(mix(c, vec3(239., 232., 226.), clamp((g - .93)/.07, 0., 1.))/255.); }
  // dal punto in metri (x dal centro, z da terra) al punto del ritaglio
  vec2 punto(int k, vec2 l){ return k == 2 ? vec2(l.x/${UF.toFixed(6)} + ${MEZZO[2]}., 1030. - l.y/${UF.toFixed(6)}) : vec2(l.x/${UM.toFixed(6)} + (k == 0 ? ${MEZZO[0]}. : ${MEZZO[1]}.), ${TERRA}. - l.y/${UM.toFixed(6)}); }
  vec2 tav(int k, vec2 q){ return k == 2 ? vec2((440. + (q.x + 60.)*.268357)/563., (q.y + 60.)*.268357/307.) : vec2(clamp(q.x*.5, .5, 219.5) + float(k)*220., min(q.y*.5, 299.5))/vec2(563., 307.); }
  // quanto c'è carta: la distanza dal bordo più lo strappo. st = quanto è fine il dettaglio che si può vedere
  float foglio(int k, vec2 q, float st){ if (k < 2 && (q.x < 0. || q.x > 440. || q.y < 0.)) return 0.; float un = k == 2 ? ${(UF / UM).toFixed(4)} : 1., d = (textureLod(tavola, tav(k, q), 0.).r - .5)*80.; if (d < -30.) return 0.; vec2 r = q*un + float(k)*91.; d += 13. + (n3(vec3(r*.040, 1.)) - .5)*13. + (n3(vec3(r*.15, 2.)) - .5)*7. + (n3(vec3(r*.55, 3.)) - .5)*3.5; return clamp(d/max(st*un, 1.) + .5, 0., 1.)*step(q.y, k == 2 ? 1030. : ${TERRA}.); }
  vec3 stampaF(int k, vec2 q, float st, vec2 px){
    float g = 1., gr = (n3(vec3(px/gs/.78, bolle)) - .5)*.23;
    if (k == 2) { vec2 u = q/vec2(339., 1024.); if (u.x > .004 && u.x < .996 && u.y > .002 && u.y < .998) g = textureLod(fedeT, u, max(log2(max(st, 1.)) - .35, 0.)).r; }
    else { vec2 u = q/vec2(440., 600.); if (u.x > .004 && u.x < .996 && u.y > .003 && u.y < .997) g = textureLod(loroT, vec2((u.x + float(k))*.5, u.y), max(log2(max(st*1.7, 1.)) - .45, 0.)).r; }
    g = clamp(g + gr*(1. - abs(g - .5))*step(g, .985), 0., 1.); return scalaT(g)*mix(1., .93 + .09*n3(vec3(q*.35, 5.)), step(.985, g)); }`;

export function creaPalco({ THREE, U, RUMORE, PAV, fede, loro, tavola }) {
  const tx = (i, mip) => { const t = new THREE.Texture(i); Object.assign(t, { flipY: false, colorSpace: THREE.NoColorSpace, generateMipmaps: !!mip, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, anisotropy: mip ? 4 : 1, needsUpdate: true }); return t; };
  const P = { loroT: { value: tx(loro, true) }, tavola: { value: tx(tavola) }, fedeT: { value: tx(fede, true) }, Fg: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 1, 0, 0)) }, fari: { value: 0 }, bolle: { value: 0 }, gs: { value: 1 }, passa: { value: 9 } }, sopra = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  // ───────── le figure: una tavola di cartone spessa quattro centimetri, che si alza da terra come nei libri con le figure in rilievo
  const figure = [0, 1, 2].map((k) => { const w = k === 2 ? .98 : 1.24, h = k === 2 ? 1090 * UF : 606 * UM, g = new THREE.PlaneGeometry(w, h, 1, 1); g.translate(k === 2 ? .04 : 0, h / 2, 0);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...sopra, side: THREE.DoubleSide, uniforms: { ...P, uT: U.uT }, defines: { K: k },
      vertexShader: `uniform vec4 Fg[3]; varying vec2 vL; varying vec3 vV; void main(){ vec4 f = Fg[K]; float a = (1. - f.w)*1.5708, ca = cos(f.z), sa = sin(f.z); vL = position.xy; vec3 l = vec3(position.x, position.y*sin(a), position.y*cos(a)); vec3 w = vec3(f.x + l.x*ca - l.y*sa, f.y + l.x*sa + l.y*ca, ${PAV.toFixed(2)} + .012 + l.z); vec3 v = w - cameraPosition; v = vec3(v.x*ca + v.y*sa, -v.x*sa + v.y*ca, v.z); vV = vec3(v.x, v.y*cos(a) - v.z*sin(a), v.y*sin(a) + v.z*cos(a)); gl_Position = projectionMatrix*viewMatrix*vec4(w, 1.); }`,
      fragmentShader: `varying vec2 vL; varying vec3 vV; ${RUMORE} ${CARTA}
        void main(){ if (Fg[K].w < .01) discard; vec2 q = punto(K, vL); float st = length(vec2(length(dFdx(q)), length(dFdy(q))))*.7071, c = foglio(K, q, st), sp = 0.; vec3 col = vec3(0.);
          if (c < .995) { vec2 s = vV.xz/max(abs(vV.y), .12)*sign(vV.y); for (int i = 1; i <= 4; i++) sp = max(sp, foglio(K, punto(K, vL + s*.040*float(i)/4.), st)); }
          if (max(c, sp) < .004) discard;
          if (c > .004) col = stampaF(K, q, st, gl_FragCoord.xy); vec3 bordo = vec3(.40, .33, .29); col = mix(bordo, col, c/max(max(c, sp), .001));
          // i fari dall'alto: la testa e il petto in piena luce, le gambe meno; il rosso dello schermo resta attorno
          float z = vL.y, luce = mix(.60, 1.06, smoothstep(.10, 1.05, z)), fa = (Fg[K].x + vL.x - passa + (z - .8)*.35)/.42; luce *= 1. + .26*exp(-fa*fa); col *= mix(vec3(.10, .035, .030), vec3(1., .965, .92)*luce, fari); gl_FragColor = vec4(col, max(c, sp)); }` })); m.frustumCulled = false; m.renderOrder = k === 2 ? 3 : 2; m.name = 'figura' + k; return m; });

  // ───────── i fari: coni di luce con un velo di polvere. Ognuno è un ritaglio che guarda sempre la camera; si somma a quello che c'è dietro
  const F = []; for (let k = 0; k < 3; k++) F.push({ a: [0, -1.9, 10.2], b: [0, 1.0, PAV], r: [.10, k === 2 ? .72 : .95], i: 1, c: [1, .47, .28], f: k - 1 });
  for (const l of [-1, 1]) for (const [x, y, bx, i] of [[5.1, 2.7, 1.2, .5], [3.1, 2.9, 3.6, .42]]) F.push({ a: [l * x, y, 9.3], b: [l * -bx * .4, .5, PAV], r: [.08, .85], i, c: [1, .17, .09], f: l * 2 });
  const nF = F.length, A = (n) => new Float32Array(nF * 4 * n), at = { aA: A(3), aB: A(3), aR: A(4), aC: A(3), position: A(3) }, ix = []; F.forEach((f, i) => { for (let v = 0; v < 4; v++) { const o = i * 4 + v; at.position.set([v % 2 ? 1 : -1, v >> 1, 0], o * 3); at.aA.set(f.a, o * 3); at.aB.set(f.b, o * 3); at.aR.set([...f.r, f.i, f.f], o * 4); at.aC.set(f.c, o * 3); } const o = i * 4; ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); });
  const gF = new THREE.BufferGeometry(); for (const n in at) gF.setAttribute(n, new THREE.BufferAttribute(at[n], n === 'aR' ? 4 : 3)); gF.setIndex(new THREE.BufferAttribute(new Uint16Array(ix), 1));
  const raggi = new THREE.Mesh(gF, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { fari: P.fari, uT: U.uT, forza: { value: 1 } },
    vertexShader: `attribute vec3 aA, aB, aC; attribute vec4 aR; uniform float fari, uT; varying vec3 vW, vC, vS; void main(){ float t = position.y; vec3 b = aB; b.x += (1. - fari)*aR.w*2.6 + sin(uT*.23 + aR.w*2.1)*.10; vec3 p = mix(aA, b, t), v = p - cameraPosition; float r = mix(aR.x, aR.y*mix(.25, 1., fari), t); vec3 s = normalize(cross(b - aA, v)); p += s*r*position.x; vW = p; vS = vec3(position.x*r, r, t); vC = aC*aR.z; gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.); }`,
    fragmentShader: `varying vec3 vW, vC, vS; uniform float fari, uT, forza; ${RUMORE} void main(){ float s = vS.x/max(vS.y, .001), e = max(1. - s*s, 0.); e = smoothstep(0., .62, e)*(.42 + .58*e*e); float velo = .42 + .80*n3(vW*vec3(.9, .9, .7) + vec3(uT*.10, 0., uT*.06))*(.55 + .75*n3(vW*4.3 + vec3(-uT*.16, uT*.07, uT*.11)));
      float d = length(vW - cameraPosition), i = e*velo*(.30/(vS.y + .22))*mix(1., .16, smoothstep(.55, .95, vS.z))*mix(.42, 1., smoothstep(5., 15., d))*smoothstep(1.2, 4., d)*smoothstep(0., .06, vS.z)*mix(1., .20, smoothstep(6.7, 7.6, vW.z)); gl_FragColor = vec4(vC*i*.26*fari*forza, 0.); }` })); raggi.frustumCulled = false; raggi.renderOrder = 5; raggi.name = 'raggi';

  /** il pavimento del palco, da sommare al riflesso dello schermo: pozze di luce, ombre, e il riflesso delle tre figure */
  const PAVIMENTO = /* glsl */`vec3 figureATerra(vec3 w, vec3 d, vec3 c, float riga, float fre){ float om = 0., poz = 0.; vec3 r = c; for (int k = 0; k < 3; k++) { vec4 f = Fg[k]; if (f.w < .02) continue; vec2 q = w.xy - f.xy; float la = k == 2 ? .34 : .56, t = (f.y - w.y)/max(.02, d.y);
      if (t > 0. && abs(q.x) < 3.) { vec2 l = vec2(q.x + d.x*t, -d.z*t/max(f.w, .2)); if (abs(l.x) < .8 && l.y < 2.2) { vec2 z = punto(k, l); float a = foglio(k, z, 9.); if (a > .01) r = mix(r, stampaF(k, z, 9., vec2(3.7, 9.1))*fari*(.30 + .70*fre)*.34*exp(-l.y/.85)*riga, a); } }
      float s = max(q.y, 0.); q.x -= clamp((f.x - passa)*.16, -.42, .42)*s; om = max(om, f.w*exp(-q.x*q.x/(la*la*(1. + s*.9)))*smoothstep(-.05, .05, q.y)*exp(-s/1.15)*.92); om = max(om, f.w*exp(-pow(abs(q.x/la), 4.) - q.y*q.y/.010)*.85); poz += exp(-(q.x*q.x/(k == 2 ? .42 : .80) + (q.y + .10)*(q.y + .10)/.42)); }
    return r*(1. - .85*om) + vec3(.42, .215, .150)*min(poz, 1.25)*fari*riga*(1. - om)*.62; }`;
  return { figure, raggi, U: P, PAVIMENTO,
    tutte: [...figure, raggi],
    /** alza[k] = da 0 (stesa a terra) a 1 (in piedi, può passare un poco oltre) */
    metti(nome, alza, fari, t, scala, vento = 1) { POSE[nome].forEach(([x, y, a], k) => { const q = t * .55 + k * 2.3, su = alza[k]; P.Fg.value[k].set(x, y, a + (Math.sin(q) * .040 + Math.sin(q * 2.3 + 1) * .014) * vento, su > .9 ? su - (.010 + .010 * Math.sin(q * 1.31 + k)) * vento * Math.min(1, (su - .9) * 10) : su); }); P.passa.value = Math.sin(t * .42 - 1.2) * 3.4; P.fari.value = fari; P.bolle.value = Math.floor(t * 10) * 7.3; P.gs.value = scala; const b = gF.attributes.aB, a = gF.attributes.aA; for (let k = 0; k < 3; k++) if (b.array[k * 12] !== Math.fround(POSE[nome][k][0])) { for (let v = 0; v < 4; v++) { const o = (k * 4 + v) * 3; b.array[o] = POSE[nome][k][0]; b.array[o + 1] = POSE[nome][k][1]; a.array[o] = POSE[nome][k][0] * 1.7; } b.needsUpdate = a.needsUpdate = true; } },
    prepara(r) { r.initTexture(P.loroT.value); r.initTexture(P.tavola.value); r.initTexture(P.fedeT.value); } };
}
