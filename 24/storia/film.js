// IL FILM «Non guarda mai in camera», a tutto schermo. Una tela sola, nessuna cornice, nessuno stacco: ogni filmato comincia dove finisce quello prima.
// IL FILM VA DA SOLO, CHI SCORRE LO SPINGE: un gesto = la scena dopo, con la sua rincorsa; in su = si riavvolge. Lo scorrimento non si blocca mai: quando la mano e' ferma
// la pagina si rimette di nascosto al punto della scena che si vede (il palco e' fermo, non si muove niente). Gli sguardi al tavolo: vedi sguardi.js.
// La regia «un elemento solo che va di scena in scena» viene da One Element Scroll di Codrops (Manoela Ilic, MIT), come in v6.
import { creaSguardi } from './sguardi.js';

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, tra = (v, a, b) => lim((v - a) / (b - a)), mixA = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const sine = t => .5 - .5 * Math.cos(Math.PI * lim(t)), quinta = t => { t = lim(t); return t * t * t * (t * (6 * t - 15) + 10); };

/* ── I NUMERI ── */
const F = 30, PRE = 12;                                                     // fotogrammi al secondo; tuffo-*.mp4 comincia 12 fotogrammi prima del tuffo, identici alla fine di vite.mp4
const COPRE = 49, PULITO = 78, SOTTO = .16;                                    // fango: al fotogramma 49 la manica copre tutto e si cambia filmato (vite.mp4 e' gia' a .16 s), al 78 la lente e' pulita
export const SCENE = ['prata', 'vite', 'telefono', 'scivolo', 'tavolo', 'patty', 'nero'];
const CORSA = 3.6, SOGLIE = [0, .55, 1.05, 1.6, 2.15, 2.75, 3.3];            // schermate di scorrimento: la sezione e' alta CORSA + 1 = 4,6 schermate
const GESTO = .03, ALTRO = .9, ASSORBE = 2.2, FERMO = 190, SALTO = 1.2, VEDE = .85, TORNA = .06;                   // un gesto comincia a 3 centesimi di schermata (anche una freccia della tastiera); ogni 9 decimi in piu' nello stesso gesto vale un'altra scena; un gesto troppo lungo si assorbe; piu' di una schermata in un colpo solo, o due in un quarto di secondo, non e' un gesto ma un salto (tasti Inizio e Fine, un'ancora) e si lascia passare; tornando su da sotto il film finito si riavvolge appena se ne vede un po' (15 centesimi)
const PALLA = 5.05, SQUILLA = 262 / F, ATTACCO = 376 / F, FINE_VITE = 388 / F, APRE = (PRE + 26) / F, TAVOLO = (PRE + 158) / F, POSA = (PRE + 182) / F, LUNA = 20 / F, SPUGNA = 200 / F, BUIO = 233 / F;
/** il primo fotogramma del film, per chi ci deve arrivare: file, da che rapporto larghezza/altezza vale, e quale parte tenere (come object-position) */
export const PRIMI = [{ file: 'primo.webp', da: 1.5, fuoco: [.5, 0] }, { file: 'primo-m.webp', da: .75, fuoco: [.5, .1] }, { file: 'primo-tel.webp', da: 0, fuoco: [.5, .7] }];
export const inquadra = (w, h) => PRIMI.find(p => w / h >= p.da);
// le parole: quale, in quale filmato, da quando a quando (secondi di filmato). Il titolo di ogni scena e' gia' dentro l'immagine
const PAROLE = [['prata', 'campo', 1.0, 5.35], ['dose1', 'vite', .75, 2.95], ['dose2', 'vite', 3.0, 5.05], ['dadda1', 'vite', 5.45, 7.0], ['dadda2', 'vite', 7.05, 8.52], ['tocco1', 'vite', 9.05, 12.25], ['tocco2', 'vite', 10.45, 12.25], ['patty1', 'patty', 1.2, 2.95], ['patty2', 'patty', 3.35, 5.25]];
// quanto corre il film: [filmato, da, a, passo suo, passo quando lo spingi]
const PASSI = [['campo', 0, 9, 1, 1.5], ['vite', 0, SQUILLA, .8, 6], ['vite', SQUILLA, 11.6, .92, 5], ['vite', 11.6, 99, 1, 1.9], ['tuffo', 0, (PRE + 29) / F, 1, 1.5], ['tuffo', (PRE + 29) / F, (PRE + 62) / F, .86, 4], ['tuffo', (PRE + 62) / F, (PRE + 96) / F, 1, 1.6], ['tuffo', (PRE + 96) / F, (PRE + 146) / F, 1, 3], ['tuffo', (PRE + 146) / F, 99, 1, 1.4],
  ['patty', 0, 45 / F, 1, 1.4], ['patty', 45 / F, 85 / F, .8, 5], ['patty', 85 / F, 98 / F, 1, 1.5], ['patty', 98 / F, 160 / F, .96, 6], ['patty', 160 / F, 171 / F, 1, 1.5], ['patty', 171 / F, 195 / F, 1, 5], ['patty', 195 / F, 99, 1, 1.35]];
// la riga nera fra le due vite e' una corda: a ogni squillo vibra. [fotogramma, quanto dura, quanto si sposta (punti su 1920)]
const SQUILLI = [[270, 14.5, 30], [293.5, 14, 25.5], [317, 14.5, 33.5], [340.5, 30, 29]], RISPONDE = 351, FASI = [[0, .7], [2.1, 4], [4.4, 1.9], [1.2, 5.3]], ONDE = 14;

export function creaFilm(sez, { base = './', alFine = () => {}, allaScena = () => {}, scorri = y => scrollTo({ top: y, behavior: 'instant' }), daSola = false, apertura = null } = {}) {
  const $ = s => sez.querySelector(s), scena = $('.fi-scena'), tela = $('.fi-tela'), sonda = $('.fi-sonda'), B = Object.fromEntries([...sez.querySelectorAll('[data-b]')].map(e => [e.dataset.b, e]));
  const pila = perche => ({ parti() {}, ferma() {}, prepara() {}, distruggi() {}, stato: () => ({ vivo: false, perche, scena: null, finito: true }) });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return pila('meno movimento');
  const gl = tela.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); if (!gl) return pila('senza WebGL2');
  sez.classList.add('vivo');

  const st = { acceso: false, vista: false, finito: false, morto: false, fase: 'campo', k: 0, meta: -1, v: 1, S: 0, B: 0, gioco: 0, uscita: 0, rw: null, torna: 0, luce: 1, sopra: true, detto: false, davanti: !apertura, lente: false, tornato: false, casa: false, via: 0, fermo: false, dopo: 0, aspetta: 0, presa: apertura ? 0 : 1 }, mano = { x: 0, y: 0, c: false, quando: -1e9, dopo: 0, px: 0, py: 0 };

  /* ── LE MISURE ── */
  let W = 1, L = 1, H = 1, a = 1, dpr = 1, alto = false; const leggero = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 760;   // sul telefono clip da 900x1600
  /** la parte di un'immagine w x h che copre tutto lo schermo, tenendo il punto (fx, fy) */
  const copre = (w, h, fx = .5, fy = .5, r = a) => { let ww = w, hh = w / r; if (hh > h) { hh = h; ww = h * r; } return [(w - ww) * fx, (h - hh) * fy, ww, hh]; };
  const forma = nome => nome === 'vite' ? '' : nome === 'campo' ? (a >= 1.5 ? '-L' : a >= .75 ? '-M' : '-V') : alto ? '-V' : '-L', px = v => v.toFixed(1) + 'px';
  /* con l'apertura (gli occhiali) davanti: il palco del film sta gia' fermo sotto il suo, «testa» schermate prima; il suo palco resta fermo finche' la lente e' entrata, poi si passa la mano sullo stesso fotogramma */
  const ap = apertura && { palco: apertura.sez.querySelector('.oc-palco'), vede() {}, ...apertura }; let testa = 0;
  function misura() {
    W = scena.clientWidth; L = scena.offsetHeight; H = sonda.offsetHeight || innerHeight; a = W / L; alto = a < .85; dpr = Math.min(W < 760 ? 2.5 : 2, devicePixelRatio || 1); const punti = W * L * dpr * dpr; if (punti > 5.6e6) dpr *= Math.sqrt(5.6e6 / punti);
    if (ap) { const h = ap.sez.offsetHeight; ap.alto = ap.palco.offsetHeight || H; if (testa !== h / H - 1) { testa = h / H - 1; sez.style.marginTop = -h + 'px'; altezza(); } }
    const w = Math.round(W * dpr), h = Math.round(L * dpr); if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; } sez.classList.toggle('alto', alto); piazza();
  }

  /* ── LE RIPRESE: un <video> per tratto, fuori dalla pagina; nella tela arriva il fotogramma. Mai piu' di due che suonano insieme ── */
  const zitto = v => { if (!v.paused) v.pause(); };
  class Ripresa {
    constructor(nome) { this.nome = nome; this.v = null; this.media = 0; this.quando = 0; this.passo = 33; this.tex = this.prec = null; this.dim = [1, 1]; this.rate = 1; }
    get file() { const f = forma(this.nome); return `${base}clip/${this.nome}${f}${leggero && this.nome !== 'fango' && f !== '-M' && alto ? '-tel' : ''}.mp4`; }
    carica(t = 0) { const f = this.file; if (this.v && this.preso === f) return; this.scarica(true); const v = this.v = document.createElement('video'); v.muted = v.defaultMuted = v.playsInline = true; v.preload = 'auto'; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.disableRemotePlayback = true; this.preso = f; this.forma = forma(this.nome); this.arrivato = false; this.nuovo = false; this.rate = 1; v.src = f; v.load(); this.ascolta(v); if (t) this.vai(t); }
    ascolta(v) { if (v.requestVideoFrameCallback) { this.senza = null; const f = (o, m) => { if (this.v !== v) return; this.arriva(m.mediaTime); v.requestVideoFrameCallback(f); }; v.requestVideoFrameCallback(f); } else this.senza = -1; }
    arriva(t) { const n = performance.now(); this.passo = lim(n - this.quando, 16, 120); this.media = t; this.quando = n; this.nuovo = this.arrivato = true; }
    sente() { const v = this.v; if (v && this.senza != null && v.readyState > 1 && !v.seeking && v.currentTime !== this.senza) { this.senza = v.currentTime; this.arriva(v.currentTime); } }
    /** l'istante che si vede, reso liscio fra un fotogramma e l'altro: cosi' camera e parole si muovono a 60 e restano agganciate all'immagine */
    get t() { const v = this.v; return !v || v.paused || v.seeking ? this.media : this.media + Math.min(1.2 / F, (performance.now() - this.quando) / 1000) * v.playbackRate; }
    get pronta() { return !!this.v && this.v.readyState >= 3; }
    vai(t) { this.arrivato = false; this.media = t; if (this.v) this.v.currentTime = t + .004; }
    suona(rate = 1) { const v = this.v; if (!v) return; if (Math.abs(this.rate - rate) > .06 * this.rate || rate === 1 && this.rate !== 1) { this.rate = rate; v.playbackRate = rate; } if (v.paused && !v.ended) { const p = v.play(); p && p.catch(e => { if (e.name === 'NotAllowedError') rinuncia('video non permessi'); }); } }
    zitta() { if (this.v) zitto(this.v); }
    scarica(tieni) { const v = this.v; if (v) { zitto(v); v.removeAttribute('src'); v.load(); this.v = null; this.preso = null; } if (!tieni) { for (const n of ['tex', 'prec']) if (this[n]) { gl.deleteTexture(this[n]); this[n] = null; } } }
  }
  const FILA = ['campo', 'vite', 'tuffo', 'patty'], R = Object.fromEntries([...FILA, 'fango'].map(n => [n, new Ripresa(n)])), carica = (...n) => n.forEach(x => R[x].carica(x === st.fase ? R[x].t : 0)), libera = () => { const i = FILA.indexOf(st.fase === 'gioco' ? 'tuffo' : st.fase); FILA.forEach((n, j) => { if (Math.abs(i - j) > 1 && !(st.fase === 'gioco' && n === 'patty')) R[n].scarica(); }); if (i > 1) R.fango.scarica(); };
  let sguardi = null; const muro = { foto: null, tex: null, forma: null }, FG = { on: false, dati: null };

  /* ── LA TELA ── */
  const VS = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`;
  const CAPO = `#version 300 es
precision highp float; out vec4 o; uniform vec2 tela; uniform float grana, tempo, luce; uniform vec4 urto;
float caso(vec2 q){ q=fract(q*vec2(.1031,.1030)); q+=dot(q,q.yx+33.33); return fract((q.x+q.y)*q.x); }
vec2 qui(){ return vec2(gl_FragCoord.x,tela.y-gl_FragCoord.y); }
vec2 mosso(vec2 p){ vec2 c=tela*.5; p-=c+urto.yz; float s=sin(urto.x),k=cos(urto.x); return c+vec2(k*p.x+s*p.y,k*p.y-s*p.x)/urto.w; }
vec3 vede(sampler2D t,vec2 u,float inc){ vec2 e=1./vec2(textureSize(t,0)); u=clamp(u,e*.5,1.-e*.5); vec3 c=texture(t,u).rgb; if(inc>0.){ vec3 s=texture(t,u+vec2(e.x,0.)).rgb+texture(t,u-vec2(e.x,0.)).rgb+texture(t,u+vec2(0.,e.y)).rgb+texture(t,u-vec2(0.,e.y)).rgb; c=clamp(c+(c-s*.25)*inc,0.,1.); } return c; }
void fine(vec3 c){ c*=luce; float l=dot(c,vec3(.3,.59,.11)); c+=(caso(floor(qui()*.75)+tempo)-.5)*grana*(.3+2.8*l*(1.-l))*min(1.,l*30.); o=vec4(clamp(c,0.,1.),1.); }
`;
  const FS = CAPO + `uniform vec4 fin; uniform sampler2D t, prima; uniform float misto;
void main(){ vec2 u=fin.xy+mosso(qui())/tela*fin.zw; u.y=min(u.y,2.-u.y); vec3 c=vede(t,u,.28); if(misto>0.) c=mix(c,texture(prima,u).rgb,misto); fine(c); }`;
  // le due vite: ogni meta' ha la sua inquadratura, in mezzo la corda. Uno schermo solo, nessun bordo
  const FV = CAPO + `uniform vec3 qa, qb; uniform sampler2D t, prima; uniform float misto, inPiedi, meta, spessa, scala, nasce; uniform vec3 onda[${ONDE}]; uniform vec2 trema;
vec3 mezza(vec2 p,vec3 q,float x0){ vec2 u=(q.xy+p*q.z)/vec2(832.,1108.); u=clamp(u,vec2(.0012,.0009),vec2(.9988,.9991)); u=vec2(x0+u.x*.5,u.y); vec3 c=vede(t,u,.28); if(misto>0.) c=mix(c,texture(prima,u).rgb,misto); return c; }
void main(){ vec2 p=mosso(qui()); float lungo=inPiedi>.5?p.y/tela.y:p.x/tela.x, d=(inPiedi>.5?p.x:p.y)-meta, de=0., ri=0.;
  if(abs(d)>spessa+42.*scala||onda[0].z<=0.){ de=clamp(d-spessa+.5,0.,1.); ri=clamp(spessa+.5-abs(d),0.,1.); }
  else { float pancia=pow(sin(3.14159*clamp(lungo,0.,1.)),.9), due=sin(6.28318*lungo), cen=(lungo-.5)/nasce; pancia*=exp(-cen*cen); for(int i=0;i<${ONDE};i++){ float x=d-(onda[i].x*pancia+onda[i].y*due)*scala; de+=onda[i].z*clamp(x-spessa+.5,0.,1.); ri+=onda[i].z*clamp(spessa+.5-abs(x),0.,1.); } }
  vec3 c=vec3(0.); float s=1.-de-ri; if(s>0.) c+=mezza(p,qa,0.)*s; if(de>0.) c+=mezza(p+trema,qb,.5)*de; fine(c+vec3(.055,.043,.039)*ri); }`;
  // il tavolo: sotto le due teste vive, sopra il muro col titolo dipinto
  const FT = CAPO + `uniform vec4 fin, posto; uniform sampler2D vivo, muro;
void main(){ vec2 q=fin.xy+qui()/tela*fin.zw; float s=smoothstep(0.,64.,q.y); vec3 c=vec3(0.); if(s>0.) c+=vede(vivo,q/vec2(1920.,1080.),.55)*s; if(s<1.) c+=vede(muro,(q-posto.xy)/posto.zw,.12)*(1.-s); fine(c); }`;
  // il pallone, il fango e la manica: colore sopra, copertura sotto
  const FF = CAPO + `uniform vec4 fin; uniform sampler2D t;
void main(){ vec2 u=fin.xy+qui()/tela*fin.zw; vec2 e=.75/vec2(textureSize(t,0)); u.x=clamp(u.x,e.x,1.-e.x); float y=clamp(u.y*.5,e.y,.5-e.y); vec3 c=texture(t,vec2(u.x,y)).rgb; float k=clamp((texture(t,vec2(u.x,y+.5)).r-.022)*1.045,0.,1.); o=vec4(max(c-.012,0.)*step(.0001,k),k); }`;
  const programma = fs => { const q = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(q, h); gl.deleteShader(h); } gl.linkProgram(q); const c = {}; return { q, ok: false, u: n => c[n] ??= gl.getUniformLocation(q, n) }; };
  // i programmi si compilano di fianco, senza fermare la pagina: si usano quando sono pronti. I tre che servono dopo si scaldano con un punto solo, sotto il campo
  const insieme = gl.getExtension('KHR_parallel_shader_compile'), pronto = g => { if (g.ok || insieme && !gl.getProgramParameter(g.q, insieme.COMPLETION_STATUS_KHR)) return g.ok; if (!gl.getProgramParameter(g.q, gl.LINK_STATUS) && !gl.isContextLost()) console.error(gl.getProgramInfoLog(g.q)); return g.ok = true; };
  let freddi = []; const scalda = x => { const z = freddi.at(-1); if (!z || !pronto(z)) return; freddi.pop(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, x); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x); gl.viewport(0, 0, 1, 1); if (z === P.F) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } gl.useProgram(z.q); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.viewport(0, 0, tela.width, tela.height); };
  const trama = () => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; };
  let P = null, persa = false; const accendiTela = () => { P = { S: programma(FS), V: programma(FV), T: programma(FT), F: programma(FF) }; freddi = [P.T, P.V, P.F]; for (const r of Object.values(R)) { r.tex = r.prec = null; r.nuovo = !!r.v && r.v.readyState > 1; } muro.tex = null; }; accendiTela();
  const viaTela = e => { e.preventDefault(); persa = true; }, torna = () => { persa = false; accendiTela(); sguardi?.rifai(); }; tela.addEventListener('webglcontextlost', viaTela); tela.addEventListener('webglcontextrestored', torna);
  /** porta nella tela il fotogramma appena arrivato; quello di prima resta da parte per la scia */
  const versa = r => { r.sente(); if (!r.v || !r.nuovo || r.v.readyState < 2) return; const x = r.prec || trama(); r.prec = r.tex; r.tex = x; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, r.v); r.dim = [r.v.videoWidth, r.v.videoHeight]; r.vista = r.forma; r.nuovo = false; };
  const usa = (g, ora, urto) => { gl.useProgram(g.q); gl.uniform2f(g.u('tela'), tela.width, tela.height); gl.uniform1f(g.u('grana'), .055); gl.uniform1f(g.u('tempo'), Math.floor(ora / 42) % 97); gl.uniform1f(g.u('luce'), st.luce); const [r, x, y, z] = urto || [0, 0, 0, 1]; gl.uniform4f(g.u('urto'), r * Math.PI / 180, x * dpr, y * dpr, z * (1 + Math.abs(r) * .011)); }, lega = (n, x, g, nome) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(g.u(nome), n); }, tira = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  /** quando il film corre (avanti o indietro) i fotogrammi si legano l'uno all'altro, come in una scia */
  const legato = (r, ora) => (st.rw || r.rate > 1.55) && r.prec ? .72 * (1 - lim((ora - r.quando) / (r.passo * .9))) : 0;

  /* ── LE INQUADRATURE: che parte di ogni filmato si vede, a ogni istante ── */
  const chiavi = (c, t) => { let i = 0; while (i < c.length - 2 && c[i + 1][0] <= t) i++; const [x, y] = [c[i], c[i + 1]]; return mix(x[1], y[1], sine(tra(t, x[0], y[0]))); };
  const INSEGNA = [0, 24, 35, 35, 31, 24, 15, 7, 0, -6, -12, -17, -20, -21, -20, -18, -16, -14, -11, -7, -2, 3, 7, 10, 11, 11, 10, 6, -1, -9, -18, -27, -35, -42];   // campo: quanto si sposta l'insegna ogni 6 fotogrammi (misurato sulle clip): se lo schermo e' stretto il ritaglio la segue, cosi' non si taglia
  // conta solo quando lo schermo e' piu' largo del filmato largo o piu' tozzo di quello alto: che altezza tenere
  const FUOCO = { 'tuffo-L': [[0, .5], [28, .5], [40, .85], [70, .5], [200, .5]], 'patty-L': [[0, .5], [28, .5], [44, .3], [250, .3]], 'tuffo-V': [[PRE, .5], [PRE + 6, .5], [PRE + 24, .95], [PRE + 60, .95], [PRE + 78, .5], [PRE + 150, .5], [PRE + 170, .75], [PRE + 182, .75]], 'patty-V': [[0, .75], [8, .75], [18, .5], [28, .5], [44, .8], [250, .7]] };
  function finestra(r) { const [w, h] = r.dim, n = r.nome + r.vista; if (r.nome === 'campo') { const q = PRIMI.find(p => p.file === { '-L': 'primo.webp', '-M': 'primo-m.webp', '-V': 'primo-tel.webp' }[r.vista]).fuoco; let f = copre(w, h, ...q); if (ap && st.presa < 1 && ap.alto !== L) { const g = copre(w, h, ...q, W / ap.alto); g[3] *= L / ap.alto; f = mixA(g, f, quinta(st.presa)); } const i = lim(r.t * F / 6, 0, INSEGNA.length - 1.001), j = Math.floor(i); f[0] = lim(f[0] + .8 * mix(INSEGNA[j], INSEGNA[j + 1], i - j), 0, w - f[2]); return f; } return copre(w, h, .5, FUOCO[n] ? chiavi(FUOCO[n], r.t * F) : .5); }
  /** la finestra del gioco in punti della cucina (1920x1080, il muro sta sopra lo zero): dove comincia, dove si legge il titolo, dove si gioca */
  const largo = () => a > 1.68, stanza = () => alto ? '-V' : largo() ? '-W' : '-L';      // cucina-W: lo stesso titolo su due righe, cosi' anche sugli schermi larghi sta insieme alle facce
  const canone = () => { if (!alto) return copre(1920, 1080); const f = copre(1080, 1920, .5, .75), k = 1840 / 1920; return [442.5 + f[0] * k, -760 + f[1] * k, f[2] * k, f[3] * k]; };
  function cucina() {
    const c = canone(); if (alto) { const z = Math.max(1, 850 * 1840 / 1920 / c[2]), w = Math.max(c[2] * z * 1.02, 1545 * a), h = w / a, g = [lim(957 - w / 2, 290, 1630 - w), lim(c[1] + (c[3] - h) * .5, -1050, Math.min(1080 - h, -632)), w, h]; return { c, titolo: g, gioco: g }; }
    const conTeste = !largo(), hT = conTeste ? 1200 : Math.min(1080, 1920 / a), wT = Math.min(1920, hT * a), hG = lim(1080, 0, 1920 / a), wG = Math.max(1300, hG * a), hg = wG / a; return { c, titolo: [lim(960 - wT / 2, 0, 1920 - wT), conTeste ? -645 : -418 - .057 * hT, wT, wT / a], gioco: [lim(945 - wG / 2, 0, 1920 - wG), Math.min(-150, 1080 - hg - 60), wG, hg] };
  }
  const TITOLO = [.35, 1.45, 3.7, 4.75];                                      // solo sullo schermo largo: su al titolo, giu' al tavolo
  function guarda(ora) { const q = cucina(), g = st.gioco; let f = alto ? mixA(q.c, q.gioco, quinta(tra(g, 0, .95))) : mixA(mixA(q.c, q.titolo, quinta(tra(g, TITOLO[0], TITOLO[1]))), q.gioco, quinta(tra(g, TITOLO[2], TITOLO[3]))); const va = st.torna || st.uscita; if (va) { const e = quinta((ora - va) / (st.torna ? 430 : 620)); st.daDove ||= f; f = mixA(st.daDove, q.c, e); } return f; }
  /** le due vite: la corda si sposta per dare spazio prima a Dose e poi a Dadda, torna in mezzo per la telefonata, e alla fine le due meta' vanno dove comincia il tuffo */
  function duevite(t) {
    const lato = alto ? L : W, d1 = alto ? .57 : lim(Math.max(.56, .735 * L / W), .5, .66);
    const d0 = alto ? .5 : lim(1 - .7 * L / W, .42, .5), via = .45 + (.5 - d0) * 11;             // nelle finestre quasi quadrate si parte dalla parte di Dadda, larga quanto basta a leggere il suo nome per terra
    const D = mix(mix(mix(d0, d1, sine(tra(t, via, via + 1.05))), 1 - d1, sine(tra(t, 4.75, 5.8))), .5, sine(tra(t, 8.5, 9.2))), q = D * lato, oltre = 30 * W / (alto ? 1080 : 1920);
    const mezza = (x, y, w, h, cx, cy, z, dentro) => { const X0 = x - (dentro === 'sx' ? oltre : 0), Y0 = y - (dentro === 'su' ? oltre : 0), w1 = w + (dentro === 'dx' || dentro === 'sx' ? oltre : 0), h1 = h + (dentro === 'giu' || dentro === 'su' ? oltre : 0), s = z * Math.min(832 / w1, 1108 / h1); return [lim(cx - w1 * s / 2, 0, 832 - w1 * s) - X0 * s, lim(cy - h1 * s / 2, 0, 1108 - h1 * s) - Y0 * s, s]; };
    const bassa = !alto && L * Math.min(832 / ((1 - d1) * W + oltre), 1108 / L) < 890;            // finestre larghe e basse: nome per terra e testa insieme non ci stanno
    const viene = alto || bassa ? sine(tra(t, 1.05, 2.5)) : sine(tra(t, 4.6, 6.3)),              // si parte dal nome per terra e si sale al viso, che poi non esce piu': sul telefono e nelle finestre basse subito
      chiama = sine(tra(t, 8.5, 9.4)), ra = alto ? [0, 0, W, q] : [0, 0, q, L], rb = alto ? [0, q, W, L - q] : [q, 0, W - q, L];
    const sb = Math.min(832 / (rb[2] + (alto ? 0 : oltre)), 1108 / (rb[3] + (alto ? oltre : 0))), cb = alto ? 400 : Math.min(400, 92 + rb[2] * sb / 2), hb = sb * (rb[3] + (alto ? oltre : 0)), zb = lim(836 / hb, .74, .88);   // dopo i primi secondi la camera sale su di lui: le lettere per terra escono e la frase resta sul pulito
    let A = mezza(...ra, mix(430, 455, chiama), mix(500, alto ? 640 : 560, chiama), mix(1, .97, tra(t, 0, 8)), alto ? 'giu' : 'dx'), C = mezza(...rb, mix(mix(cb, 416, sine(tra(t, 4.75, 5.8))), 330, viene), mix(Math.max(640, 1080 - hb / 2), Math.min(836 - hb * zb / 2, 62 + hb * zb / 2), viene), mix(1, zb, viene), alto ? 'su' : 'sx');
    const e = sine(tra(t, 354 / F, ATTACCO)); if (e > 0) { const f = alto ? copre(1080, 1920) : copre(1920, 1080), m = alto ? 1.298 : 1.2019, s = f[2] / W / m, A1 = alto ? [f[0] / m, f[1] / m + 60, s] : [f[0] / m, f[1] / m + 110, s], C1 = alto ? [f[0] / m, (f[1] - 965) / m + 150, s] : [(f[0] - 920) / m, f[1] / m + 110, s];
      const verso = (x, y, r) => { const cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2, z = Math.exp(mix(Math.log(x[2]), Math.log(y[2]), e)); return [mix(x[0] + cx * x[2], y[0] + cx * y[2], e) - cx * z, mix(x[1] + cy * x[2], y[1] + cy * y[2], e) - cy * z, z]; }; A = verso(A, A1, ra); C = verso(C, C1, rb); }
    return { A, C, q };
  }
  const quantoSquilla = k => { let v = 0, n = -1; SQUILLI.forEach(([k0, d, A], i) => { if (k < k0 - .5) return; const u = k - k0; n = i; v = u <= d ? A * lim((u + 1) / 1.6) * (1 + .07 * Math.sin(u * 2.3 + 1.9 * i)) : A * Math.exp(-(u - d) / 3); }); if (k >= RISPONDE) v *= k < RISPONDE + 2 ? [.42, .1][Math.floor(k - RISPONDE)] : 0; return [v > .45 ? v : 0, n]; };
  const onde = new Float32Array(ONDE * 3); function corda(k) { const [v, n] = quantoSquilla(k); if (!v) { onde[2] = 0; return [0, 1]; } let tot = 0; for (let i = 0; i < ONDE; i++) { const t = k + (i + .5) / ONDE * .86, l = Math.exp(-((((t * 100 / F + .31 * n) % 1 - .5) / .13) ** 2)); onde[i * 3] = v * Math.sin(2 * Math.PI * 1.13 * t + FASI[n][0]); onde[i * 3 + 1] = v * .17 * Math.sin(2 * Math.PI * 2.31 * t + FASI[n][1]); onde[i * 3 + 2] = 1 + 7 * l; tot += 1 + 7 * l; } for (let i = 0; i < ONDE; i++) onde[i * 3 + 2] /= tot; const u = k - SQUILLI[n][0]; return [v, u < 1.5 ? .17 + .22 * Math.max(0, u) : 60]; }
  const scossa = f => { const S = FG.dati?.scossa; if (!S || f < S[0][0]) return null; const i = Math.min(S.length - 1, Math.floor(f) - S[0][0]), x = S[i], y = S[Math.min(S.length - 1, i + 1)], t = f - Math.floor(f), k = W / copre(1920, 1080)[2]; return [1, 2, 3, 4].map(j => mix(x[j], y[j], i === S.length - 1 ? 0 : t) * (j === 2 || j === 3 ? k : 1)); };

  function dipingi(ora) {
    if (persa) return; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, tela.width, tela.height); gl.disable(gl.BLEND); const f = st.fase;
    if (f === 'vite') {
      const r = R.vite; if (!r.tex || !pronto(P.V)) return; const t = r.t, g = P.V, q = duevite(t), k = t * F, [v, nasce] = corda(k), sc = W / (alto ? copre(1080, 1920) : copre(1920, 1080))[2] * dpr; usa(g, ora); lega(0, r.tex, g, 't'); const m = legato(r, ora); if (r.prec) lega(1, r.prec, g, 'prima'); gl.uniform1f(g.u('misto'), r.prec ? m : 0);
      gl.uniform3f(g.u('qa'), q.A[0], q.A[1], q.A[2] / dpr); gl.uniform3f(g.u('qb'), q.C[0], q.C[1], q.C[2] / dpr); gl.uniform1f(g.u('inPiedi'), alto ? 0 : 1); gl.uniform1f(g.u('meta'), q.q * dpr); gl.uniform1f(g.u('spessa'), 5 * sc); gl.uniform1f(g.u('scala'), sc); gl.uniform1f(g.u('nasce'), nasce); gl.uniform3fv(g.u('onda[0]'), onde); gl.uniform2f(g.u('trema'), v / 30 * .7 * Math.sin(k * 2.4) * sc, v / 30 * 1.75 * (Math.floor(k) % 2 ? 1 : -1) * sc); tira();
    } else if (f === 'gioco') {
      if (!sguardi?.pronto || !muro.tex || !pronto(P.T)) return; const g = P.T, q = guarda(ora); usa(g, ora); lega(0, sguardi.tex, g, 'vivo'); lega(1, muro.tex, g, 'muro'); gl.uniform4f(g.u('fin'), ...q); gl.uniform4f(g.u('posto'), ...(muro.forma === '-V' ? [285, -1060, 1350, 1100] : [0, -900, 1920, 940])); tira(); segue(q);
    } else {
      const r = R[f]; if (!r.tex || !pronto(P.S)) return; if (freddi.length) scalda(r.tex); const g = P.S, [x, y, w, h] = finestra(r), [vw, vh] = r.dim; usa(g, ora, f === 'campo' && FG.on ? scossa(R.fango.t * F) : null); lega(0, r.tex, g, 't'); if (r.prec) lega(1, r.prec, g, 'prima'); gl.uniform1f(g.u('misto'), legato(r, ora)); gl.uniform4f(g.u('fin'), x / vw, y / vh, w / vw, h / vh); tira();
    }
    st.dipinto = true;
    if (FG.on && R.fango.tex && pronto(P.F)) { const r = R.fango, g = P.F, D = FG.dati[r.vista === '-V' ? 'V' : 'L'], h = Math.min(D[3], D[2] / a), w = h * a, x = lim(FG.dati.centro[0] - w / 2, D[0], D[0] + D[2] - w), y = lim(FG.dati.centro[1] - h / 2, 0, D[3] - h); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); usa(g, ora); lega(0, r.tex, g, 't'); gl.uniform4f(g.u('fin'), (x - D[0]) / D[2], y / D[3], w / D[2], h / D[3]); tira(); }
  }

  /* ── LE PAROLE ── */
  const memoria = {}, uno = (k, x, fai) => { if (memoria[k] !== x) { memoria[k] = x; fai(x); } }, stile = (n, css) => B[n] && Object.assign(B[n].style, css);
  function piazza() {                                                        // dove stanno: ognuna nella meta' giusta, mai sui volti
    const m = Math.max(16, W * .04), d1 = alto ? .57 : lim(Math.max(.56, .735 * L / W), .5, .66), largo = (x, w) => ({ left: px(x + m), width: px(w - 2 * m) });
    if (alto) { for (const n of ['dose1', 'dose2']) stile(n, { ...largo(0, W), bottom: px(L * (1 - d1) + 16) }); stile('tocco1', { ...largo(0, W), bottom: px(L * .5 + 14) }); for (const n of ['dadda1', 'dadda2', 'tocco2']) stile(n, { ...largo(0, W), bottom: '' }); }
    else { for (const n of ['dose1', 'dose2']) stile(n, { ...largo(0, W * d1), bottom: '' }); for (const n of ['dadda1', 'dadda2']) stile(n, { ...largo(W * (1 - d1), W * d1), bottom: '' }); stile('tocco1', { ...largo(0, W / 2), bottom: '' }); stile('tocco2', { ...largo(W / 2, W / 2), bottom: '' }); }
  }
  /** «Prova a fargliela guardare.» sta sulle ante, fra il titolo e le teste, e si muove con la stanza */
  function segue(q) { const e = B.tavolo; if (!e) return; const k = W / q[2], x = alto ? Math.max(16, (600 - q[0]) * k) : (548 - q[0]) * k, y = ((alto ? -178 : -102) - q[1]) * k, corpo = Math.min((alto ? 800 : 850) * k, W - x - 16) / 9.6; uno('tav', `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`, v => e.style.transform = v); uno('tac', px(Math.round(corpo * 2) / 2), v => e.style.fontSize = v); }
  function scrivi() { const corre = st.meta > st.k || st.rw || st.torna || st.luce < .6, f = st.fase, t = f === 'gioco' ? st.gioco : R[f].t; for (const [n, q, da, al] of PAROLE) uno('b' + n, !corre && f === q && t >= da && t < al, v => B[n]?.classList.toggle('si', v)); uno('btavolo', !corre && f === 'gioco' && !st.uscita && t > (alto ? 1.7 : TITOLO[3] - .25), v => B.tavolo?.classList.toggle('si', v)); }

  /* ── CHI GUIDA ── */
  const accendi = fase => { st.fase = fase; for (const n of FILA) if (n !== fase) R[n].zitta(); libera(); }, spegniFango = () => { FG.on = false; R.fango.zitta(); };
  function tappa() { const f = st.fase; if (f === 'campo') return 0; if (f === 'gioco') return 4; const t = R[f].t; if (f === 'vite') return t < SQUILLA ? 1 : 2; if (f === 'tuffo') return t < (PRE + 3) / F ? 2 : t < TAVOLO ? 3 : 4; return t < LUNA ? 4 : t < SPUGNA ? 5 : 6; }
  const avanti = () => { st.rw = null; st.meta = Math.min(6, Math.max(st.k, st.meta) + 1); }, corsa = (f, t) => { const p = PASSI.find(p => p[0] === f && t >= p[1] && t < p[2]); return p ? [p[3], p[4]] : [1, 1.5]; };
  /** il passo del film: il suo, o quello della spinta, sempre con la sua inerzia */
  function passo(f, t, dt) { const [piano, forte] = corsa(f, t), v = st.meta > st.k ? forte : piano; st.v += (v - st.v) * (1 - Math.exp(-dt / (v > st.v ? .16 : .1))); return Math.abs(st.v - v) < .04 ? v : st.v; }
  const prendiMuro = () => { const f = stanza(); if (muro.chiesto === f) return; muro.chiesto = f; const i = new Image(); i.src = `${base}cucina${f}.webp`; i.decode().then(() => { if (muro.chiesto !== f) return; muro.foto = i; muro.tex = null; muro.fatta = f; }).catch(() => {}); }, versaMuro = () => { if (muro.tex || !muro.foto || persa) return; gl.activeTexture(gl.TEXTURE0); muro.tex = trama(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, muro.foto); muro.forma = muro.fatta; };
  let caldi = null; const scaldaSguardi = ora => { if (!sguardi?.pronto || caldi === P || persa) return; caldi = P; sguardi.entra(); sguardi.disegna(ora, mano); };   // i fogli delle teste entrano nella scheda grafica mentre si scivola, non quando servono
  function prepara() { carica('campo', 'fango'); if (!FG.dati && !FG.chiesti) { FG.chiesti = true; fetch(base + 'clip/fango.json').then(q => q.json()).then(d => FG.dati = d).catch(() => { FG.chiesti = false; }); } }
  function conduci(ora, dt) {
    if (st.rw) return riavvolge(ora); const f = st.fase, spinto = st.meta > st.k;
    if (f === 'campo' && st.casa) { R.campo.zitta(); versa(R.campo); }         // tornato all'inizio: aspetta che gli occhiali si riprendano il fotogramma
    else if (f === 'campo') {                                                 // sotto la manica il campo si ferma: mai tre video insieme
      const r = R.campo, G = R.fango; prepara(); carica('vite'); const t = r.t, coperto = FG.on && G.t * F >= COPRE - 6; if (coperto) r.zitta(); else r.suona(FG.on ? 1 : passo(f, t, dt)); versa(r); const pronti = R.vite.pronta && G.pronta && FG.dati;
      if (!FG.on && pronti && (t >= PALLA || spinto && t > .35)) { G.vai(0); G.nuovo = false; if (G.prec) G.prec = (gl.deleteTexture(G.prec), null); if (G.tex) G.tex = (gl.deleteTexture(G.tex), null); FG.on = true; G.suona(spinto ? 1.3 : 1); }
      if (FG.on) { versa(G); const n = G.t * F; if (coperto) R.vite.suona(.8); if (n >= COPRE && R.vite.pronta) { versa(R.vite); if (R.vite.tex) { st.v = .8; accendi('vite'); } } else if (n >= COPRE) G.zitta(); }
    } else if (f === 'vite') {
      const r = R.vite, q = R.tuffo, t = r.t; if (t > .5 || spinto) carica('tuffo'); if (t > 1.2) sguardi ||= creaSguardi(gl, base); prendiMuro(); if (FG.on) { versa(R.fango); if (!R.fango.v || R.fango.v.ended || R.fango.t > 2.76) spegniFango(); else R.fango.suona(1); }
      if (t >= ATTACCO - .08 && q.pronta) {                                   // qui i due filmati sono uguali: si passa quando sono sullo stesso fotogramma
        const d = (t - ATTACCO - q.t) * F; if (q.v.paused) q.suona(1); else q.suona(r.rate * (d > .4 ? 1.7 : d < -.4 ? .6 : 1)); versa(q); if (q.tex && q.arrivato && q.t > 0 && (Math.abs(d) < .7 || t >= FINE_VITE - .05 || r.v.ended)) { q.suona(1); st.v = 1; accendi('tuffo'); versa(q); return; }
      }
      versa(r); if (t >= FINE_VITE - .06 && !q.pronta) r.zitta(); else r.suona(passo(f, t, dt));
    } else if (f === 'tuffo') {
      const r = R.tuffo, t = r.t; carica('patty'); prendiMuro(); versaMuro(); scaldaSguardi(ora); versa(r); if (t >= POSA - .012 || r.v?.ended) { if (sguardi?.pronto && muro.tex) { sguardi.entra(); sguardi.disegna(ora, mano); entraGioco(); } } else r.suona(passo(f, t, dt));
    } else if (f === 'gioco') {
      const r = R.patty; carica('patty'); versaMuro(); if (st.torna) { if (sguardi.disegna(ora, mano) && ora - st.torna > 440) { st.torna = 0; accendi('tuffo'); versa(R.tuffo); riparti(3, POSA + INIZI.tuffo); } return; }
      const gioca = mano.c && ora - mano.quando < 3500 && mano.dopo > st.dal + 1200; st.gioco += gioca && st.gioco > (alto ? 6 : 8) ? 0 : dt; if (!st.uscita && (spinto || st.gioco > (alto ? 9 : 11.5))) { st.uscita = ora; st.daDove = null; sguardi.esci(spinto); }
      const q = guarda(ora), k = W / q[2], ex = (720 - q[0]) * k, ey = (355 - q[1]) * k, y = mano.py - scena.getBoundingClientRect().top; mano.x = lim((mano.px - ex) / (mano.px < ex ? ex : W - ex) / .85, -1, 1); mano.y = lim((y - ey) / (y < ey ? ey : L - ey) / .85, -1, 1);
      if (sguardi.disegna(ora, mano) && ora - st.uscita > 620 && r.pronta) { if (r.media > .2 && r.v.paused && !st.lascia) { r.vai(0); } st.lascia = true; r.suona(1); versa(r); if (r.arrivato && r.tex) { st.v = 1; accendi('patty'); } }
    } else {
      const r = R.patty, t = r.t; versa(r); if (!r.v?.ended) r.suona(passo(f, t, dt)); else if (!st.finito) st.finito = true; if (t >= BUIO && !st.detto) { st.detto = true; alFine(); }
    }
  }
  function entraGioco() { Object.assign(st, { gioco: 0, uscita: 0, torna: 0, daDove: null, lascia: false, dal: performance.now() }); accendi('gioco'); }

  /* ── INDIETRO: il film si riavvolge davvero, fotogramma per fotogramma, fino all'inizio della scena prima ── */
  const DOVE = [['campo', 0], ['vite', .5], ['vite', SQUILLA], ['tuffo', APRE], ['gioco', 0], ['patty', 40 / F], ['patty', SPUGNA]], STACCO = PALLA + COPRE / F, V0 = STACCO - SOTTO;
  const INIZI = { campo: 0, vite: V0, tuffo: V0 + ATTACCO, gioco: V0 + ATTACCO + POSA, patty: V0 + ATTACCO + POSA }, SOGLIA = { vite: STACCO, tuffo: INIZI.tuffo, patty: INIZI.patty }, lineare = (f, t) => INIZI[f] + (f === 'gioco' ? 0 : t);
  function riparti(k, da) {                                                  // da un punto della linea del tempo unica all'inizio della scena k
    const [f, t] = DOVE[k], al = lineare(f, t); st.rw = { k, da, al, g: da, nato: performance.now(), ms: lim(420 + (da - al) * 75, 520, 1500) }; const i = FILA.indexOf(st.fase); if (i > 0 && al < SOGLIA[st.fase]) { const p = FILA[i - 1]; R[p].carica({ campo: STACCO, vite: ATTACCO, tuffo: POSA }[p]); if (p !== 'tuffo') R.fango.carica(2); if (R[p].v && p !== 'campo') R[p].vai({ vite: ATTACCO, tuffo: POSA }[p]); }
  }
  function indietro() {
    if (st.torna) return; const k = Math.max(0, (st.rw ? st.rw.k : st.k) - 1); st.meta = -1; st.finito = st.detto = false; if (st.rw) return riparti(k, st.rw.g); if (st.fase === 'campo') return ricomincia();
    if (st.fase === 'gioco') { R.tuffo.carica(POSA); R.tuffo.vai(POSA); st.torna = performance.now(); st.uscita = 0; st.daDove = null; sguardi.esci(true, 69); return; }
    spegniFango(); R[st.fase].zitta(); riparti(k, lineare(st.fase, R[st.fase].t));
  }
  function casa() { const f = st.fase, da = st.rw ? st.rw.g : lineare(f, R[f].t); if (!st.rw) { spegniFango(); R[f].zitta(); } Object.assign(st, { meta: -1, finito: false, detto: false }); riparti(0, da); st.rw.casa = true; st.rw.ms = f === 'campo' ? 240 + R.campo.t * 45 : Math.min(st.rw.ms, 1200); }
  const cerca = (r, t) => { versa(r); if (r.v && !r.v.seeking && Math.abs(r.v.currentTime - t) > .02) { r.v.currentTime = t + .004; if (r.senza == null) r.media = t; } };
  function riavvolge(ora) {
    const w = st.rw, e = (ora - w.nato) / w.ms, g = w.g = mix(w.da, w.al, sine(e)), i = FILA.indexOf(st.fase);
    if (i > 0 && g < SOGLIA[st.fase] - 1e-6) { const p = R[FILA[i - 1]]; if (p.pronta && p.arrivato && (i > 1 || !FG.on || Math.abs(R.fango.media * F - COPRE) < 4 || (st.rw.copre ??= ora) < ora - 160)) { accendi(p.nome); versa(p); } }
    const f = st.fase, r = R[f], n = f === 'vite' ? COPRE + Math.max(0, g - STACCO) / .8 * F : Math.min(COPRE, (g - PALLA) * F); cerca(r, Math.max(f === 'vite' ? SOTTO : 0, f === 'campo' ? Math.min(g, 6.75) : g - INIZI[f]));
    if (i < 2 && R.fango.v && FG.dati) { FG.on = n > 0 && n < PULITO; if (FG.on) cerca(R.fango, n / F); }                    // anche il fango torna indietro: strisce, manica, macchia, pallone
    if (e < 1 || r.v?.seeking || f !== 'campo' && g < SOGLIA[f] - .001) return; st.rw = null; st.v = 1; if (f === 'campo') spegniFango();
    if (DOVE[w.k][0] === 'gioco' && sguardi?.pronto) { prendiMuro(); versaMuro(); sguardi.entra(f === 'patty' ? 127 : 69); sguardi.disegna(ora, mano); entraGioco(); }
  }
  function ricomincia() { spegniFango(); Object.assign(st, { rw: null, meta: -1, finito: false, detto: false, uscita: 0, torna: 0, gioco: 0 }); R.campo.carica(); if (R.campo.media > .05) R.campo.vai(0); accendi('campo'); }

  /* ── LO SCORRIMENTO ── */
  let gesto = null, dita = 0; const altezza = () => { const h = `calc(${((CORSA + st.B + testa) * 100).toFixed(2)}svh + 100lvh)`; if (sez.style.height !== h) sez.style.height = h; }, dove = () => -sez.getBoundingClientRect().top / H - testa;
  /** toglie l'allungo di nascosto quando chi scorre e' uscito: quello che si vede sotto il film non si sposta di un punto */
  const sgonfia = () => { if (!st.B) return; const sotto = dove() > 0, piede = () => sez.getBoundingClientRect().bottom, p = piede(); st.B = 0; altezza(); if (sotto && Math.abs(piede() - p) > .5) scorri(scrollY + piede() - p); st.S = dove(); };
  let ft = 0, fy = -1; const sgonfiaPoi = () => { clearTimeout(ft); if (st.morto || st.vista || !st.B) return; if (dita || Math.abs(scrollY - fy) > .5) { fy = scrollY; ft = setTimeout(sgonfiaPoi, 240); } else sgonfia(); };
  /* ── LA MANO FRA APERTURA E FILM: chi e' davanti. Restituisce true quando il film deve stare fermo sotto. Chi arriva a scatti di rotella ne ha ancora qualcuno in canna: per un secondo e mezzo non spingono ── */
  function passa(si) { st.davanti = si; st.dopo = si ? performance.now() + 1500 : 0; st.aspetta = 0; st.tornato = !si; sez.classList.toggle('dietro', !si); ap.palco.style.visibility = si ? 'hidden' : ''; ap.vede(!si); }
  function passaggio(S, dt, fine) {
    const ferma = !dita && !(gesto && performance.now() - gesto.ultimo <= FERMO), su = gesto?.v < 0;
    if (!st.davanti) {                                                         // davanti ci sono gli occhiali
      if (S > .03 - testa) prepara(); st.aspetta = S >= 0 ? st.aspetta + dt : 0;
      if (S > fine + .02) { passa(true); return true; }                         // un'ancora, il tasto Fine: l'apertura non insegue nessuno
      if (st.lente && !su || st.aspetta > 2.6) { ricomincia(); st.presa = 0; passa(true); parti(); return false; }
      if (st.tornato && su && ferma && S > .01 - testa) { scorri(scrollY - (S + testa) * H); st.S = dove(); }   // tornato agli occhiali con un gesto: la pagina si rimette in cima di nascosto e l'apertura se li toglie
      return true;
    }
    const via = S < -TORNA && su, ora = performance.now(); if (via && !st.casa) st.via = ora; st.casa = via; st.presa = lim(st.presa + (via ? -dt / .34 : dt / .7)); if (!via) return false; if (!st.acceso) { passa(false); return true; }
    const vicino = st.fase === 'campo' || st.fase === 'vite';                  // dal campo e dalle due vite il film si riavvolge nel fango fino al primo fotogramma, poi passa la mano; da piu' lontano la passa subito: gli occhiali hanno gia' pronta la stessa immagine. Mai un nero
    if (vicino && !st.rw?.casa && (st.fase === 'vite' || R.campo.t > .05 && R.campo.arrivato)) casa();
    if (!vicino || gesto.salto || ora - st.via > 2600 || st.fase === 'campo' && !st.rw && R.campo.arrivato && R.campo.media < .05 && (st.presa === 0 || ap.alto === L)) { ricomincia(); R.campo.zitta(); st.acceso = st.casa = false; st.luce = 1; if (st.B) { st.B = 0; altezza(); } if (st.k) { st.k = 0; allaScena(0, SCENE[0]); } passa(false); return true; }
    return false;
  }
  function decidi(ora, dt) {
    const S = dove(), d = S - st.S, da = S - d, fine = CORSA + st.B; st.S = S;
    if (Math.abs(d) > .0006) {                                                // chi arriva con la rincorsa, da sopra o da sotto un film non finito, entra e basta: la prima spinta e' quella dopo
      const v = d > 0 ? 1 : -1, tetto = fine + (v < 0 && st.finito ? VEDE : 0); if (!gesto || gesto.v !== v || ora - gesto.ultimo > FERMO) gesto = { v, somma: 0, spinte: da < -.002 || da > fine && !st.finito ? 1 : 0, quando: -1e9, salto: false, da, nato: ora }, v < 0 && da > fine && (st.meta = -1);
      if (Math.abs(d) > SALTO || Math.abs(S - gesto.da) > 2 && ora - gesto.nato < 260) gesto.salto = true; if (!gesto.salto) gesto.somma += Math.abs(lim(S, 0, tetto) - lim(da, 0, tetto)); gesto.ultimo = ora;
    }
    const dentro = S > (!ap ? -.01 : gesto?.v < 0 ? -TORNA : -testa - .01) && S < fine + .01;
    // chi scappa via dal film con un colpo solo, in giu' o in su, esce attraverso il buio: mai uno stacco. Chi torna da sotto, o si ferma a meta', lo ritrova acceso appena se ne vede meta'
    const lungo = gesto && ora - gesto.ultimo <= FERMO && gesto.somma > .5, fugge = lungo && gesto.v > 0 && !st.finito && st.k < 6, giu = 1 - sine((S - fine + (fugge ? .32 : -.5)) / .3), su = !ap && lungo && gesto.v < 0 && (st.k > 0 || st.rw) ? sine((S - .02) / .3) : 1;
    st.luce += (Math.min(giu, su) - st.luce) * (1 - Math.exp(-dt / .07)); if (st.luce > .996) st.luce = 1;
    if (ap && passaggio(S, dt, fine)) return;
    if (!st.acceso) { if (S > .02 && S < CORSA && !st.fermo) parti(); return; }
    if (!ap && S < -.03 && !st.sopra) { st.sopra = true; ricomincia(); st.acceso = false; R.campo.zitta(); if (st.B) { st.B = 0; altezza(); } if (st.k) { st.k = 0; allaScena(0, SCENE[0]); } return; } if (S > -.01) st.sopra = false;   // uscito da sopra: torna al primo fotogramma e aspetta che l'apertura gli ridia la mano
    const muove = gesto && ora - gesto.ultimo <= FERMO;
    if (muove && (dentro || gesto.v < 0 && st.finito && S > 0 && S < fine + VEDE) && !gesto.salto && gesto.somma >= GESTO + gesto.spinte * ALTRO && ora - gesto.quando > 420) { gesto.spinte++; gesto.quando = ora; if (gesto.v > 0) { if (!st.finito && ora > st.dopo) avanti(); } else if (st.k > 0 || st.rw) indietro(); }
    if (muove && dentro && !gesto.salto && gesto.v > 0) { const m = Math.max(st.k, st.meta), tetto = m >= 6 ? 99 : SOGLIE[m + 1] - .03, troppo = S - st.B - tetto; if (troppo > 0 && st.B < ASSORBE) { st.B = Math.min(ASSORBE, st.B + troppo); altezza(); } }
    if (!muove && !dita && !dentro) sgonfia();
    if (!muove && !dita && dentro) { if (gesto?.salto) { gesto = null; if (S < .02 && (st.k > 0 || st.rw)) return ricomincia(); } const al = st.finito ? CORSA : SOGLIE[st.torna ? 3 : st.rw ? st.rw.k : Math.max(st.k, st.meta)]; if (st.B || Math.abs(S - al) > .004) { if (st.B) { st.B = 0; altezza(); } scorri(scrollY + (al - dove()) * H); st.S = dove(); } }
  }

  /* ── IL GIRO ── */
  let giro = 0, prima = 0; const attivo = () => st.vista && !document.hidden && !st.morto;
  function gira(ora) {
    giro = 0; if (st.morto) return; const dt = Math.min(.1, Math.max(0, (ora - prima) / 1000)); prima = ora; decidi(ora, dt);
    if (st.acceso && st.davanti) { conduci(ora, dt); const k = tappa(); if (k !== st.k && !st.rw) { st.k = k; allaScena(k, SCENE[k]); } if (st.meta <= st.k) st.meta = -1; } else { if (R.campo.nuovo) st.dipinto = false; versa(R.campo); }
    if (st.davanti || !st.dipinto || freddi.length) dipingi(ora); scrivi(); if (attivo()) giro = requestAnimationFrame(gira);
  }
  const via = () => { if (!giro && attivo()) { prima = performance.now(); giro = requestAnimationFrame(gira); } }, smetti = () => { cancelAnimationFrame(giro); giro = 0; for (const r of Object.values(R)) r.zitta(); };
  function parti() { st.fermo = false; if (st.morto || st.acceso) return; st.acceso = true; prepara(); via(); }
  function ferma() { st.fermo = true; st.acceso = false; for (const r of Object.values(R)) r.zitta(); }
  function rinuncia(perche) { if (st.morto) return; distruggi(); Object.assign(st, { perche, acceso: false, finito: true }); }        // risparmio energetico o video vietati: restano foto a tutto schermo e parole
  function distruggi() { if (st.morto) return; st.morto = true; smetti(); spie.abort(); oss.disconnect(); for (const r of Object.values(R)) r.scarica(true); sez.classList.remove('vivo', 'alto', 'dietro'); sez.style.height = sez.style.marginTop = ''; if (ap) { ap.palco.style.cssText = ap.stile; ap.sez.style.zIndex = ''; if (st.davanti) ap.vede(true); } for (const e of Object.values(B)) { e.removeAttribute('style'); e.classList.remove('si'); } tela.removeEventListener('webglcontextlost', viaTela); tela.removeEventListener('webglcontextrestored', torna); gl.getExtension('WEBGL_lose_context')?.loseContext(); }
  const spie = new AbortController(), opz = { passive: true, signal: spie.signal };
  if (ap) { ap.stile = ap.palco.style.cssText; Object.assign(ap.palco.style, { position: 'fixed', left: 0, right: 0, top: 0 }); ap.sez.style.zIndex = 2; sez.classList.add('dietro'); ap.sez.addEventListener('infilati', () => { st.lente = true; }, opz); ap.sez.addEventListener('tolti', () => { st.lente = false; }, opz); }
  const tocca = (x, y) => { if (mano.c && Math.hypot(x - mano.px, y - mano.py) < 1.5) return; const n = performance.now(); Object.assign(mano, { px: x, py: y, c: true, quando: n, dopo: n }); };
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') tocca(e.clientX, e.clientY); }, opz); for (const n of ['touchstart', 'touchmove']) addEventListener(n, e => { if (n === 'touchstart' && !dita && gesto && !gesto.salto) gesto = null; dita = e.touches.length; tocca(e.touches[0].clientX, e.touches[0].clientY); }, opz);   // ogni dito che si appoggia e' un gesto nuovo, anche se arriva subito dopo l'altro: uno scorrimento corto = una scena for (const n of ['touchend', 'touchcancel']) addEventListener(n, e => { dita = e.touches.length; }, opz);
  let lw = innerWidth, rt = 0; function cambiaMisura() { misura(); for (const n of [...FILA, 'fango']) { const r = R[n]; if (r.v && r.preso !== r.file && !(n === 'fango' && FG.on)) r.carica(n === st.fase ? r.t : { patty: 0 }[n] || 0); } if (muro.chiesto && muro.chiesto !== stanza()) prendiMuro(); st.S = dove(); }
  addEventListener('resize', () => { if (innerWidth === lw && matchMedia('(pointer: coarse)').matches) return; lw = innerWidth; misura(); st.S = dove(); clearTimeout(rt); rt = setTimeout(cambiaMisura, 220); }, opz); document.addEventListener('visibilitychange', () => document.hidden ? smetti() : via(), opz);
  const oss = new IntersectionObserver(([e]) => { st.vista = e.isIntersecting && e.intersectionRatio > .002; if (st.vista) { if (daSola && e.intersectionRatio > .5) parti(); via(); } else { smetti(); sgonfiaPoi(); if (!st.acceso) st.luce = 1; } }, { threshold: [0, .01, .55] }); misura(); altezza(); st.S = dove(); oss.observe(scena); document.fonts?.ready.then(() => { if (!st.morto) misura(); });
  return { parti, ferma, prepara, distruggi, stato: () => ({ vivo: !st.morto, perche: st.perche, acceso: st.acceso, scena: st.morto ? null : SCENE[st.k], fase: st.fase, t: st.fase === 'gioco' ? st.gioco : R[st.fase].t, finito: st.finito, nero: st.detto, passo: st.v, spinta: st.meta, riavvolge: !!st.rw }), dentro: { get tappa() { return st.k; }, st, R, FG, mano, misura, avanti, indietro, duevite, get sguardi() { return sguardi; }, get gesto() { return gesto; } } };
}
