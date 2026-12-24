// Sguardi. La struttura (bersaglio, molla a tempo, ascolti passivi con un solo segnale) viene da mouse-scrub/js/video-scrub.js
// https://github.com/sohail-fabtech/mouse-scrub · MIT © 2026 Sohail Khan. Al posto di video.currentTime si disegnano le due teste, ognuna per conto suo.
// Qui disegna dentro la tela del film (stesso contesto WebGL), in una texture 1280x720 che il film tratta come una ripresa qualunque.
// Entra sulla posa 69 (ultimo fotogramma di tuffo-*.mp4), esce sulla posa 127 (primo fotogramma di patty-*.mp4): misurate, combaciano. Chi torna indietro da Space Patty rientra dalla 127.
export function creaSguardi(gl, base) {
const FPS = 30, MOLLA = .12, S = [1280, 720], ENTRA = 69, ESCE = 127;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---- disegno: fondo fermo + due toppe con i bordi sfumati, un solo disegno per fotogramma ----
const VS = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`;
const FS = `#version 300 es
precision highp float; out vec4 o; uniform sampler2D fondo, foglioD, foglioG;
uniform vec4 toppa[2]; uniform vec4 celle[2]; uniform float misto[2]; uniform vec4 occhi, iride;
vec3 cella(int k, vec2 l, vec2 c){ vec2 p=c*toppa[k].zw+clamp(l,vec2(.5),toppa[k].zw-.5);
  if(k==0) return textureLod(foglioD,p/vec2(textureSize(foglioD,0)),0.).rgb; return textureLod(foglioG,p/vec2(textureSize(foglioG,0)),0.).rgb; }
float peso(vec2 l, vec2 c){ float d=length((l-c)/vec2(12.5,7.5)); return smoothstep(1.,.42,d); }
void main(){ vec2 s=gl_FragCoord.xy; vec3 c=textureLod(fondo,s/vec2(1280.,720.),0.).rgb;
  for(int k=0;k<2;k++){ vec2 l=s-toppa[k].xy, b=min(l,toppa[k].zw-l); float a=clamp(min(b.x,b.y)/20.,0.,1.); if(a<=0.) continue;
    if(k==0) l-=iride.xy*max(peso(l,occhi.xy),peso(l,occhi.zw));
    vec3 t=mix(cella(k,l,celle[k].xy),cella(k,l,celle[k].zw),misto[k]); c=mix(c,t,a*a*(3.-2.*a)); }
  o=vec4(c,1.); }`;
let pr, posto = {}, foto = [], fogli = [], tela, fbo;
const nuova = (u, img) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, ...(img ? [gl.RGBA, gl.UNSIGNED_BYTE, img] : [S[0], S[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null]));
  for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.activeTexture(gl.TEXTURE0); return x; };
const U = n => posto[n] ??= gl.getUniformLocation(pr, n), NOMI = ['fondo.webp', 'dose.webp', 'dadda.webp'];
const insieme = gl.getExtension('KHR_parallel_shader_compile'), giro = () => new Promise(requestAnimationFrame);
function compila() { posto = {}; pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(pr, h); gl.deleteShader(h); } gl.linkProgram(pr); }
/** un foglio delle teste (5-6 milioni di punti) sale a strisce, una per giro: nessun fotogramma del film salta */
async function sale(u, img) { const w = img.width, h = img.height, x = gl.createTexture(), lega = () => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, x); }; lega(); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.activeTexture(gl.TEXTURE0);
  for (let y = 0; y < h; y += 512) { await giro(); if (gl.isContextLost()) return; lega(); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, w, Math.min(512, h - y), gl.RGBA, gl.UNSIGNED_BYTE, img); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); gl.activeTexture(gl.TEXTURE0); } return true; }
function prepara() { if (!gl.getProgramParameter(pr, gl.LINK_STATUS) && !gl.isContextLost()) console.error(gl.getProgramInfoLog(pr));
  foto.forEach((f, i) => { if (!fogli[i]) nuova(4 + i, f); }); fogli = []; tela = nuova(7, null); fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tela, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.useProgram(pr); ['fondo', 'foglioD', 'foglioG'].forEach((n, i) => gl.uniform1i(U(n), 4 + i)); gl.uniform4fv(U('toppa'), [...J.dose.toppa, ...J.dadda.toppa]); gl.activeTexture(gl.TEXTURE0); }

// ---- una testa: una strada di fotogrammi veri, percorsa sempre alla velocità vera della ripresa ----
// t = fotogrammi veri lungo la strada. Le zone dicono dove si può stare fermi (mai su occhi chiusi).
class Testa {
  constructor(d, salta = []) { this.d = d; this.f = d.fotogrammi; this.t = 0; this.verso = 1;
    let t = 0; this.via = []; this.f.forEach((q, i) => { if (salta.some(r => q.n >= r[0] && q.n <= r[1])) return; const p = this.via.at(-1); if (p) t += salta.some(r => p.n < r[0] && q.n > r[1]) ? 2 : q.n - p.n; this.via.push({ n: q.n, i, t }); }); }
  tDi(n) { let m = this.via[0]; for (const v of this.via) if (Math.abs(v.n - n) < Math.abs(m.n - n)) m = v; return m.t; }
  mostra(t) { let k = 0; while (k < this.via.length - 2 && this.via[k + 1].t <= t) k++; const A = this.via[k], B = this.via[k + 1]; const x = clamp((t - A.t) / (B.t - A.t), 0, 1);
    return B.t - A.t <= 1 ? [x < .5 ? A.i : B.i, A.i, 0] : [A.i, B.i, x]; }
  mostraN(n) { let k = 0; while (k < this.f.length - 2 && this.f[k + 1].n <= n) k++; const A = this.f[k], B = this.f[k + 1], x = clamp((n - A.n) / (B.n - A.n), 0, 1); return B.n - A.n <= 1 ? [x < .5 ? k : k + 1, k, 0] : [k, k + 1, x]; }   // qualunque fotogramma, anche fuori strada
  cella(i) { return [i % this.d.col, Math.floor(i / this.d.col)]; } }

let J, D, G, pronto = false, prima = 0, esce = 0, meta = ESCE;
const st = {}, azzera = () => Object.assign(st, { zD: 'lente', zG: 'lattine', nD: 'lente', palp: null, tD: 0, tG: 0, ix: 0, iy: 0, sbircia: -1, riarmo: 0, ferma: 0, solo: 0, passo: 0, soloX: 0, batti: 3 }); azzera();
const ZD = { sinistra: [18, 42], lente: [57, 95], destra: [109, 149] }, ZG = { via: [4, 24], lattine: [40, 76], soffitto: [127, 149] };
const contro = { sinistra: 'via', lente: 'lattine', destra: 'soffitto' };
const dentro = { sinistra: u => 1 - clamp((-u - .24) / .76, 0, 1), lente: u => clamp((u + .24) / .48, 0, 1), destra: u => clamp((u - .24) / .76, 0, 1) };   // dove stare dentro la zona
function zona(u, ora) { if (ora === 'lente') return u < -.24 ? 'sinistra' : u > .24 ? 'destra' : 'lente'; if (ora === 'sinistra') return u > .24 ? 'destra' : u > -.16 ? 'lente' : ora; return u < -.24 ? 'sinistra' : u < .16 ? 'lente' : ora; }
function giraDaSolo(dt) { st.solo -= dt; if (st.solo <= 0) { const P = [[0, 2.2], [-.8, 1.4], [0, 1.6], [.7, 1.8]]; const [u, s] = P[st.passo++ % 4]; st.soloX = u; st.solo = s * (.75 + Math.random() * .5); } return [st.soloX, st.soloX ? .15 : 0]; }

// porta una testa verso la sua zona; dentro la zona respira avanti e indietro coi fotogrammi veri
function muovi(q, z, dt, fine) { const a = q.tDi(z[0]), b = q.tDi(z[1]); let v = FPS * dt;
  if (q.t < a || q.t > b) { const su = q.t < a, passo = (su ? a - q.t : q.t - b) > 40 ? 2 : q.passo, f = q.ferme.find(f => su ? q.t >= f[0] && q.t < f[1] : q.t > f[0] && q.t <= f[1]);   // nei tratti quasi fermi si corre fino al bordo, le girate si vedono tutte
    if (su) q.t = Math.min(a, f ? Math.min(f[1], q.t + v * 10) : q.t + v * passo); else q.t = Math.max(b, f ? Math.max(f[0], q.t - v * 10) : q.t - v * passo); return false; }
  if (fine != null) { const m = a + (b - a) * fine + Math.sin(performance.now() * .0019) * 4; const d = (clamp(m, a, b) - q.t) * (1 - Math.exp(-dt / MOLLA)); q.t += clamp(d, -v * 3, v * 3); return true; }
  q.t += q.verso * v * .4; if (q.t >= b) { q.t = b; q.verso = -1; } if (q.t <= a) { q.t = a; q.verso = 1; } return true; }
const verso = (q, n, v) => { const m = q.tDi(n), d = m - q.t; q.t += clamp(d, -v, v); return Math.abs(m - q.t) < .01; };

/** un fotogramma. mano = { x, y (verso degli occhi di Dose, da -1 a 1), quando (ms), c (c'e' mai stata) } */
function disegna(now, mano) {
  const dt = Math.min(.1, Math.max(0, (now - prima) / 1000)); prima = now; const e = now - mano.quando, vivo = mano.c && e < 4000; let mD, mG, u = 0, v = 0, fermaD = true, fatto = false;
  if (esce) {                                                            // se ne vanno: Dadda col naso al soffitto, Dose gli va dietro con gli occhi
    const p = FPS * dt * (esce > 1 ? 3.4 : 2.1), a = verso(G, meta, p), b = verso(D, meta, p); mD = D.mostra(D.t); mG = G.mostra(G.t); fatto = a && b; st.palp = null; st.sbircia = -1;
  } else {
    [u, v] = vivo ? [mano.x, mano.y] : giraDaSolo(dt); if (vivo) st.solo = 0, st.passo = 0;
    // decide, con il tempo di reazione di una persona: Dadda 60 ms, Dose 100 ms
    const z = zona(u, st.nD); if (z !== st.nD) { st.nD = z; st.tD = now + 100; st.tG = now + 60; } if (now > st.tG) st.zG = contro[st.nD]; if (now > st.tD) st.zD = st.nD;
    // battito vero di palpebre: 96→101→96, solo quando ti guarda
    if (st.zD !== 'lente') st.palp = null; fermaD = st.palp == null ? muovi(D, ZD[st.zD], dt, dentro[st.zD](u)) : true;
    st.batti -= dt; if (st.batti < 0 && fermaD && st.palp == null && st.zD === 'lente') { st.batti = 2.4 + Math.random() * 3.2; st.palp = 0; }
    if (st.palp != null) { const fine = D.tDi(96); if (D.t < fine) { D.t = Math.min(fine, D.t + FPS * dt * 10); mD = D.mostra(D.t); } else { st.palp += dt * FPS; mD = D.mostraN(clamp(st.palp < 5 ? 96 + st.palp : 106 - st.palp, 96, 101)); if (st.palp > 9) st.palp = null; } }
    mD ??= D.mostra(D.t);
    // la sbirciata: se lo punti e stai fermo 2,5 s Dadda guarda in camera, appena ti muovi scappa
    st.ferma = vivo && e > 60 ? st.ferma + dt : 0;
    if (st.sbircia < 0 && vivo && st.zG === 'lattine' && st.ferma > 2.5 && now > st.riarmo && G.t > G.tDi(70) - 40) st.sbircia = 0;
    if (st.sbircia >= 0) { st.sbircia += dt * FPS; const via = e < 60 && st.sbircia > 6 || st.sbircia > 60; const n = 78 + (st.sbircia < 18 ? st.sbircia : 9 + 9 * Math.cos((st.sbircia - 18) * .12)); if (via) { st.sbircia = -1; st.riarmo = now + 8000; G.t = G.tDi(97); } mG = G.mostraN(n); }
    if (st.sbircia < 0) { muovi(G, ZG[st.zG], dt); mG = G.mostra(G.t); }
  }
  // le iridi: qualche punto, solo per seguire anche dentro la zona e in verticale
  const molla = 1 - Math.exp(-dt / .07), q = D.f[mD[0]], ap = clamp(1 - q.chiusi * 3, 0, 1); const mx = esce ? 0 : st.zD === 'lente' ? 3.6 * clamp(u / .24, -1, 1) : st.zD === 'sinistra' ? 2.2 * clamp((u + .55) / .4, -1, 1) : 0, my = esce ? 0 : 2.2 * v;
  st.ix += (mx * (fermaD ? 1 : .2) - st.ix) * molla; st.iy += (my - st.iy) * molla;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, S[0], S[1]); gl.disable(gl.BLEND); gl.useProgram(pr);
  gl.uniform4fv(U('celle'), [...D.cella(mD[0]), ...D.cella(mD[1]), ...G.cella(mG[0]), ...G.cella(mG[1])]); gl.uniform1fv(U('misto'), [mD[2], mG[2]]); gl.uniform4f(U('occhi'), ...q.o1, ...q.o2); gl.uniform4f(U('iride'), st.ix * ap, st.iy * ap, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return fatto;
}
const carico = (async () => { J = await (await fetch(base + 'sguardi.json')).json(); foto = await Promise.all(NOMI.map(async f => { const b = await (await fetch(base + f)).blob(); try { return await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); } catch { const i = new Image(); i.src = base + f; await i.decode(); return i; } }));
  for (let i = 0; i < 3; i++) if (await sale(4 + i, foto[i])) fogli[i] = 1; compila(); do await giro(); while (insieme && !gl.isContextLost() && !gl.getProgramParameter(pr, insieme.COMPLETION_STATUS_KHR)); prepara();
  D = new Testa(J.dose); G = new Testa(J.dadda, [[78, 96], [117, 119]]); D.passo = 1.5; G.passo = 2; D.ferme = Object.values(ZD).map(z => z.map(n => D.tDi(n))); G.ferme = Object.values(ZG).map(z => z.map(n => G.tDi(n))); pronto = true; })().catch(e => console.warn('sguardi', e));
return { carico, disegna, st, get pronto() { return pronto; }, get tex() { return tela; },
  entra(da = ENTRA) { azzera(); esce = 0; prima = performance.now(); if (pronto) { D.t = D.tDi(da); G.t = G.tDi(da); } }, esci(forte, dove = ESCE) { esce = forte ? 2 : Math.max(1, esce); meta = dove; }, rifai() { if (pronto) { compila(); prepara(); } }, via() { if (!pronto) return; pronto = false; gl.deleteTexture(tela); gl.deleteFramebuffer(fbo); gl.deleteProgram(pr); }, get esce() { return esce; } };
}
