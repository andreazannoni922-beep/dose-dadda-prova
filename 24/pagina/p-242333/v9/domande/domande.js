// DOMANDE: la versione approvata da Andrea (corsa/v8/regia/prova-domande), portata in pagina com'è. Foto, titolo e domande sono nel codice della pagina e si leggono anche senza questo file.
// Qui c'è solo ciò che si muove: le linee della voce, la corda sopra la domanda che si apre, il foglio con la data che rimpicciolisce fino a essere quello che Fede Salva ha in mano.
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, dolce = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const crea = (tag, classe) => { const e = document.createElement(tag); if (classe) e.className = classe; return e; };

/* misure della foto approvata, 840 x 2170 */
const BOCCA = [478, 262], TAGLIO = 1005, z = (x, y) => [390 + x * 3 / 11, 585 + y * 3 / 11];
const LARGA = [z(604, 428), z(1188, 334), z(1046, 676), z(520, 748)], ALTA = [z(690, 412), z(1060, 352), z(848, 925), z(566, 980)];     // dove sta la pagina sul foglio che ha in mano: larga sul computer, alta sul telefono, sempre fuori dalle dita

/* sul telefono: il bordo strappato davanti alla vita di Fede, a quota TAGLIO della foto. Punti [x, y] su 640 che si ripetono, scritti da strumenti/orlo.py */
const ORLO = /*orlo*/[[0,0.5],[60,1.4],[89,5.3],[161,9.5],[220,1.5],[304,0.8],[365,5.6],[396,1.7],[416,6.3],[432,3.9],[447,4.2],[461,1.9],[524,5.2],[537,7.6],[577,3.3],[601,-3.3],[640,0.5]]/*fine orlo*/;

/* quattro angoli: la matrice che porta il rettangolo w x h sui punti p (alto sinistra, alto destra, basso destra, basso sinistra) */
function omografia(w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) { const a1 = x1 - x2, a2 = x3 - x2, b1 = y1 - y2, b2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, D = a1 * b2 - a2 * b1, g = (sx * b2 - a2 * sy) / D, k = (a1 * sy - sx * b1) / D; return [(x1 - x0 + g * x1) / w, (x3 - x0 + k * x3) / h, x0, (y1 - y0 + g * y1) / w, (y3 - y0 + k * y3) / h, y0, g / w, k / h, 1]; }
const per = (a, b) => [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const r = (i / 3 | 0) * 3, c = i % 3; return a[r] * b[c] + a[r + 1] * b[c + 3] + a[r + 2] * b[c + 6]; });
function inversa([a, b, c, d, e, f, g, h, i]) { const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C; return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map((v) => v / D); }
const css3d = ([a, b, c, d, e, f, g, h]) => `matrix3d(${a},${d},0,${g},${b},${e},0,${h},0,0,1,0,${c},${f},0,1)`;

const VS = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`, FS = `#version 300 es
precision highp float;out vec4 o;uniform vec2 R,M,B;uniform float K,HH,T,V,FE,OM,TA,S,OR;uniform mat3 I,J;uniform sampler2D dati,orlo;
const vec3 RED=vec3(.690,.149,.118),SCU=vec3(.455,.075,.060),HOT=vec3(.918,.300,.200),CARTA=vec3(.937,.910,.886);
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+17.1;a*=.5;}return v;}
float grana(vec2 p,float t){p-=.5;vec2 i=floor(p)+.5+t,f=fract(p);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float dato(vec2 u,float i){vec2 p=vec2(clamp(u.x,2.,838.)+840.*i,clamp(u.y,2.,2168.))-.5,f=fract(p),n=floor(p),f2=f*f,f3=f2*f,w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,g0=w0+w1,g1=1.-g0,a=n+w1/g0-.5,b=n+w3/g1+1.5;const vec2 D=vec2(2520.,2170.);
 return mix(mix(texture(dati,b/D).r,texture(dati,vec2(a.x,b.y)/D).r,g0.x),mix(texture(dati,vec2(b.x,a.y)/D).r,texture(dati,a/D).r,g0.x),g0.y);}
vec3 rampa(float g){                                               // la stampa Flames: gli stessi sette colori di strumenti/stampa/stampa.py
 vec3 c=mix(vec3(14.,11.,10.),vec3(21.,12.,11.),clamp(g/.30,0.,1.));c=mix(c,vec3(74.,20.,16.),clamp((g-.30)/.13,0.,1.));c=mix(c,vec3(194.,47.,34.),clamp((g-.43)/.17,0.,1.));
 c=mix(c,vec3(238.,90.,62.),clamp((g-.60)/.22,0.,1.));c=mix(c,vec3(246.,185.,162.),clamp((g-.82)/.11,0.,1.));return mix(c,vec3(239.,232.,226.),clamp((g-.93)/.07,0.,1.))/255.;}
void main(){vec2 x=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/K,q=x/HH,b=B/HH,m=M/HH;vec2 d=q-m;q+=d*.28*exp(-dot(d,d)*18.);float r=length((q-b)*vec2(.82,1.18));
 float giu=OR<-9e4?0.:step(OR+texture(orlo,vec2(x.x/640.,.5)).r*32.-16.,x.y);      // sotto lo strappo c'è un altro pezzo di manifesto: le linee non combaciano
 float f=fbm(q*2.1+vec2(T*.018,T*.035)+giu*vec2(3.7,1.9));
 float dir=smoothstep(-.15,.5,(q-b).x/(r+.001));                    // la voce va verso le domande
 float c=r*7.5+f*3.4-T*.10-V*1.6+giu*.45;float iso=abs(fract(c)-.5);float ln=1.-smoothstep(.035,.085,iso);
 float chiazza=smoothstep(.40,.66,fbm(q*1.25+vec2(-T*.02,9.)));float a=ln*(.22+.78*chiazza)*(.20+.80*dir)*smoothstep(.05,.22,r)*(1.-.45*smoothstep(.7,1.9,r));float vic=exp(-dot(d,d)*26.);
 vec3 k=mix(RED,SCU,a*.92);k=mix(k,HOT,ln*max(vic*.8,V*.75*exp(-pow((r-(1.-V)*1.7)/.16,2.))));k*=1.+(grana(x*.75,floor(T*12.))-.5)*.035;
 if(FE>0.){vec3 y=I*vec3(x,1.);vec2 u=y.xy/y.z;float pu=max(length(vec2(length(dFdx(u)),length(dFdy(u))))*.7071,1e-4);
  if(giu<.5&&u.x>-6.&&u.x<846.&&u.y>-6.&&u.y<mix(2168.,TA,step(1.,TA))){
   float al=clamp(.5+(dato(u,1.)-.5)*18./pu,0.,1.),ca=clamp(.5+(dato(u,2.)-.5)*18./pu,0.,1.),g=dato(u,0.);
   vec2 e=x/(2.*S);float t12=floor(T*12.);float gr=(noise(e+t12*vec2(17.,31.))+noise(e+t12*vec2(-13.,7.)+90.)-1.)*.15*(1.+.75*clamp(1.6-2.*S*K,0.,1.));g=clamp(g+gr*(1.-abs(g-.5)),0.,1.);
   vec3 fe=rampa(g),st=J*vec3(u,1.);st.xy/=st.z;float fuori=max(max(-st.x,st.x-1.),max(-st.y,st.y-1.));fe=mix(fe,mix(CARTA,fe,max(OM,smoothstep(.02,.34,fuori))),ca);k=mix(k,fe,al);}}
 o=vec4(k,1.);}`;

function programma(gl, fatto, no) {                               // compila senza fermare la pagina
  const par = gl.getExtension('KHR_parallel_shader_compile'), p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); } gl.linkProgram(p);
  const guarda = () => { if (gl.isContextLost()) return no('contesto perso'); if (par && !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR)) return requestAnimationFrame(guarda); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return no(gl.getAttachedShaders(p).map((x) => gl.getShaderInfoLog(x)).join('\n') || gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const q = gl.getActiveUniform(p, i).name; u[q] = gl.getUniformLocation(p, q); } gl.useProgram(p); fatto(u); }; guarda();
}

export async function creaDomande(el, { base = new URL('.', import.meta.url).href, prima, vai, fermo = matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
  const $ = (s) => el.querySelector(s), img = $('.do-fede'), testi = $('.do-testi'), righe = [...el.querySelectorAll('.do-l details')], stop = new AbortController(), { signal } = stop, mq = matchMedia('(max-width:760px),(max-aspect-ratio:13/20)');
  const ascolta = (o, e, f) => o.addEventListener(e, f, { signal, passive: true });

  /* ── le domande ── */
  { const w = document.createTreeWalker($('.do-l'), NodeFilter.SHOW_TEXT); while (w.nextNode()) w.currentNode.data = w.currentNode.data.replace(/(\d) (€|anni)/g, '$1\u00a0$2'); }      // «30 €» e «14 anni» non si spezzano a fine riga
  const moti = new Map(), corde = new Map(); let voce = -1e6, giraC = 0;
  const acceso = (d) => d.classList.contains('do-on');
  righe.forEach((d) => {
    d.removeAttribute('name'); const so = d.querySelector('summary'), p = d.querySelector('p'), r = crea('div', 'do-r'); p.replaceWith(r); r.append(p); if (/figlio/i.test(so.textContent) && !document.getElementById('figlio')) d.id = 'figlio';
    if (!fermo) { const c = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); for (const [k, v] of [['class', 'do-corda'], ['aria-hidden', 'true'], ['viewBox', '0 0 1000 28'], ['preserveAspectRatio', 'none']]) c.setAttribute(k, v); c.append(document.createElementNS('http://www.w3.org/2000/svg', 'path')); so.append(c); }
    so.addEventListener('click', (e) => { e.preventDefault(); acceso(d) ? chiudi(d) : apri(d); }, { signal }); d.addEventListener('focus', () => apri(d), { signal });
    d.addEventListener('toggle', () => { if (d.open && !moti.has(d)) d.classList.add('do-on'); }, { signal });      // aperta dal browser: ricerca nella pagina
  });
  function muovi(d, da, a) { moti.get(d)?.cancel(); const m = d.querySelector('.do-r').animate({ height: [da + 'px', a + 'px'] }, { duration: 450, easing: 'cubic-bezier(.2,.7,.2,1)', fill: a ? 'none' : 'both' }); moti.set(d, m); return m.finished.then(() => { if (moti.get(d) === m) moti.delete(d); return true; }, () => false); }
  function apri(d) {
    if (typeof d === 'number') d = righe[d]; if (!d || acceso(d)) return; if (!mq.matches) for (const e of righe) if (e !== d && acceso(e)) chiudi(e);       // sul telefono restano aperte: niente si sposta sotto il dito
    const r = d.querySelector('.do-r'), da = d.open ? r.offsetHeight : 0; d.classList.remove('do-chiude'); d.classList.add('do-on'); if (fermo) { d.open = true; return; }
    moti.set(d, moti.get(d) || { cancel() {} }); d.open = true; muovi(d, da, r.firstElementChild.offsetHeight); voce = performance.now(); corde.set(d, voce); d.classList.add('do-suona'); if (!giraC) giraC = requestAnimationFrame(girocorde); sveglia();
  }
  async function chiudi(d) { d.classList.remove('do-on'); if (fermo) { d.open = false; return; } d.classList.add('do-chiude'); const r = d.querySelector('.do-r'); if (await muovi(d, r.offsetHeight, 0)) { d.open = false; d.classList.remove('do-chiude'); r.getAnimations().forEach((m) => m.cancel()); } }
  function girocorde(t) { giraC = 0; for (const [d, t0] of corde) if (!corda(d, Math.max(0, t - t0))) { corde.delete(d); d.classList.remove('do-suona'); } if (corde.size) giraC = requestAnimationFrame(girocorde); }
  function corda(d, t) { const k = t / 1100; if (k >= 1) return false; const am = 11 * (1 - k) ** 1.6; let s = ''; for (let i = 0; i <= 120; i++) { const u = i / 120, pac = Math.exp(-(((u - (.1 + k * 1.1)) / .34) ** 2)); s += (i ? 'L' : 'M') + (u * 1000).toFixed(1) + ' ' + (14 + am * pac * (Math.sin(u * 52 - t * .045) * .62 + Math.sin(u * 97 + t * .03) * .38)).toFixed(2); } d.querySelector('.do-corda path').setAttribute('d', s); return true; }

  const aperte = () => righe.flatMap((d, i) => acceso(d) ? [i] : []), base0 = { apri, parti() {}, ferma() {}, stato: () => ({ viva: false, aperte: aperte() }), distruggi() { stop.abort(); } };
  if (fermo) return base0;

  /* ── la tela: nasce quando le domande sono a meno di una schermata e si libera quando sono a più di una schermata e mezza. Senza restano la foto e le linee ferme, al loro posto ── */
  let G = null, attivo = true, vicino = false; const sveglia = () => G?.sveglia();
  const nasce = () => { if (!G && attivo && !signal.aborted) G = grafica(); }, libera = () => { G?.distruggi(); G = null; };
  const guarda = (margine, f) => { const o = new IntersectionObserver((v) => f(v.at(-1).isIntersecting), { rootMargin: `${margine}% 0px` }); o.observe(el); return o; };
  // il muro dei manifesti resta fermo sullo schermo, quindi la distanza da sola inganna: conta anche quale manifesto c'è (<html data-mf>, lo scrive muro.js; vuoto = muro passato). Qui sotto l'ultimo manifesto (la data) sono già pronte
  let largo = false; const tocca = () => { const m = document.documentElement.dataset.mf; return m === undefined || ['', 'informazioni'].includes(m); }, decide = () => { if (!largo || !tocca()) libera(); else if (vicino) nasce(); };
  const occhi = [guarda(150, (si) => { largo = si; decide(); }), guarda(100, (si) => { vicino = si; decide(); })]; addEventListener('mf-cambia', decide, { signal });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && vicino && G?.perso) { libera(); nasce(); } }, { signal });          // il telefono toglie la grafica alle schede lasciate lì: tornando si rifà
  return { apri, parti() { attivo = true; if (G) G.parti(); else decide(); }, ferma() { attivo = false; G?.ferma(); }, stato: () => ({ viva: false, ...G?.stato(), aperte: aperte() }), distruggi() { stop.abort(); occhi.forEach((o) => o.disconnect()); cancelAnimationFrame(giraC); libera(); } };

  function grafica() {
  const stop = new AbortController(), { signal } = stop, ascolta = (o, e, f) => o.addEventListener(e, f, { signal, passive: true });
  const scena = crea('div', 'do-scena'), sonda = crea('div'), tela = crea('canvas', 'do-tela'), gl = tela.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false }); if (!gl) return null;
  scena.setAttribute('aria-hidden', 'true'); sonda.style.cssText = 'position:absolute;top:0;width:1px;height:100svh;visibility:hidden'; scena.append(sonda, tela);
  let u = null, viva = false, perso = false, pronta = false, resta = 0, lega = false, piegato = '', id = 0, visibile = false, p = 1, k = 1, W = 0, H = 0, HL = 0, D = 0, s = 1, X = 0, Y = 0, Qd = LARGA, ultimo = 0, py = NaN, mano = [-1e4, -1e4], T0 = 0;
  function misura() { W = el.clientWidth; H = sonda.offsetHeight || innerHeight; HL = tela.offsetHeight || H; D = lega ? .46 * H : 0; s = img.offsetWidth / 840; X = img.offsetLeft; Y = img.offsetTop - D; const a = dolce(.58, 1.6, W / H); Qd = LARGA.map((q, i) => [mix(ALTA[i][0], q[0], a), mix(ALTA[i][1], q[1], a)]); }
  /** la pagina a schermo intero che arriva sul foglio: una sola camera che si allontana. La foto e la pagina hanno sempre la stessa prospettiva, quindi restano attaccate */
  function angoli(p) {
    const q = Qd.map(([a, b]) => [X + a * s, Y + b * s]), area = Math.abs(q.reduce((t, [a, b], i) => { const [c, d] = q[(i + 1) % 4]; return t + a * d - c * b; }, 0)) / 2, S0 = Math.sqrt(W * H), S1 = Math.sqrt(area), e = mix(p, dolce(0, 1, p), .55), S = Math.exp(mix(Math.log(S0), Math.log(S1), e)), l = (S - S1) / (S0 - S1), f = dolce(0, .52, p);
    const cx = q.reduce((t, v) => t + v[0], 0) / 4, cy = q.reduce((t, v) => t + v[1], 0) / 4, ox = mix(cx, W / 2, l), oy = mix(cy, H / 2, l); return [[0, 0], [W, 0], [W, H], [0, H]].map(([a, b], i) => [ox + S * mix((a - W / 2) / S0, (q[i][0] - cx) / S1, f), oy + S * mix((b - H / 2) / S0, (q[i][1] - cy) / S1, f)]);
  }
  const pagina = () => prima?.() || null;
  function foglio(cima, A) {
    const P = pagina(), f = P?.foglio; if (!lega || !P?.piega) return;
    if (cima >= 0) { if (piegato !== '') { P.piega(''); piegato = ''; if (f) f.style.opacity = ''; } }
    else if (p < 1) { P.piega(css3d(omografia(f?.offsetWidth || W, f?.offsetHeight || H, A || angoli(p)))); piegato = 'm'; if (f) f.style.opacity = 1 - dolce(.84, .985, p); }
    else if (piegato !== null) { P.piega(null); piegato = null; if (f) f.style.opacity = ''; }
  }
  /** si lega alla pagina della data solo quando nessuno vede lo spostamento */
  function prova() { if (lega || !viva || !pagina()?.piega || pagina().foglio?.closest('.qu--piana') || el.getBoundingClientRect().top < H - 2) return; lega = true; el.classList.add('do-lega'); misura(); }
  function leggi() { const r = el.getBoundingClientRect(); p = lega ? lim(-r.top / Math.max(1, D)) : 1; el.classList.toggle('do-passa', viva && !perso && p < 1); el.classList.toggle('do-attesa', lega && p < .85); el.toggleAttribute('data-rosso', p > .22); return r; }
  function disegna(t, r) {
    const w = Math.round(W * k), h = Math.round(HL * k); if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; } gl.viewport(0, 0, w, h);
    const passa = lega && p < 1, A = passa ? angoli(p) : null; if (passa) resta = 4; else if (resta) resta--;      // la figura della tela resta sotto finché la foto vera non è a schermo: nessun lampo
    const figura = passa || resta || !pronta, y0 = Math.max(0, r.top), su = r.top + D - y0;        // quanto è salita la foto rispetto alla tela
    const F = passa ? per(omografia(1, 1, A), inversa(omografia(1, 1, Qd))) : [s, 0, X, 0, s, Y + su, 0, 0, 1], bz = F[6] * BOCCA[0] + F[7] * BOCCA[1] + F[8]; foglio(r.top, A);
    const V = Math.exp(-.001704 * (t - voce)); gl.uniform2f(u.R, w, h); gl.uniform1f(u.K, k); gl.uniform1f(u.HH, mq.matches ? H : Math.max(600, H)); gl.uniform1f(u.S, s); gl.uniform2f(u.M, mano[0], mano[1] - y0); gl.uniform2f(u.B, (F[0] * BOCCA[0] + F[1] * BOCCA[1] + F[2]) / bz, (F[3] * BOCCA[0] + F[4] * BOCCA[1] + F[5]) / bz); gl.uniform1f(u.T, (t - T0) / 1000 % 3600 + 4); gl.uniform1f(u.V, V < .01 ? 0 : V);
    gl.uniform1f(u.FE, figura ? 1 : 0); gl.uniform1f(u.OM, dolce(.80, .97, p)); gl.uniform1f(u.TA, mq.matches && passa ? TAGLIO : 0); gl.uniform1f(u.OR, mq.matches && !passa ? Y + su + TAGLIO * s : -1e5); if (figura) { gl.uniformMatrix3fv(u.I, true, inversa(F)); gl.uniformMatrix3fv(u.J, true, inversa(omografia(1, 1, Qd))); } gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function giro(t) { id = 0; if (!viva || !visibile || !attivo) return; id = requestAnimationFrame(giro); prova(); const r = leggi(); if (perso) { if (r.top !== py) foglio(py = r.top); return; } if (r.top === py && !resta && pronta && t - voce > 2800 && t - ultimo < 30) return; py = r.top; ultimo = t; disegna(t, r); }
  function desta() { if (!id && viva && visibile && attivo) id = requestAnimationFrame(giro); }
  function spento(perche) { viva = false; el.classList.remove('do-viva', 'do-passa', 'do-attesa', 'do-lega'); if (lega) { const P = pagina(); P?.piega?.(''); if (P?.foglio) P.foglio.style.opacity = ''; lega = false; } scena.remove(); el.toggleAttribute('data-rosso', true); if (perche) console.warn('domande', perche); }

  const vede = new IntersectionObserver(([e]) => { visibile = e.isIntersecting; if (visibile) desta(); else if (viva) { const r = leggi(); foglio(r.top); } }, { rootMargin: '4% 0px 4% 0px' });
  ascolta(window, 'scroll', () => { if (!viva) return; prova(); const r = leggi(); if (piegato !== '' && r.top >= 0) foglio(r.top); }); ascolta(window, 'resize', () => { if (!viva) return; misura(); py = NaN; desta(); });
  if (matchMedia('(hover:hover)').matches) ascolta(window, 'pointermove', (e) => { if (e.pointerType === 'mouse') mano = [e.clientX, e.clientY]; });
  // chi arriva dal menu o con la tastiera trova Fede già al suo posto
  const riposo = () => { if (lega && el.getBoundingClientRect().top > -D) vai?.({ getBoundingClientRect: () => ({ top: el.getBoundingClientRect().top + D + 1 }) }); };
  ascolta(el, 'focus', riposo); ascolta(testi, 'focusin', (e) => { if (e.target.matches(':focus-visible')) riposo(); });
  // il telefono può togliere la grafica a una scheda in secondo piano: restano la foto e le linee ferme, niente si sposta, e quando torna si riparte
  tela.addEventListener('webglcontextlost', (e) => { e.preventDefault(); perso = true; tela.style.visibility = 'hidden'; el.classList.remove('do-viva'); leggi(); }, { signal });
  tela.addEventListener('webglcontextrestored', () => prepara().then(() => { perso = false; tela.style.visibility = ''; el.classList.add('do-viva'); py = NaN; desta(); }, () => {}), { signal });

  async function foto() { const b = await (await fetch(base + 'fede-passaggio.webp')).blob(); try { return await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch { const i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); return i; } }
  async function prepara() {
    const [f, q] = await Promise.all([foto(), new Promise((si, no) => programma(gl, si, no))]); if (signal.aborted) return; u = q; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, f); f.close?.(); gl.uniform1i(u.dati, 0);
    const y = Uint8Array.from({ length: 640 }, (_, x) => { const i = ORLO.findIndex((p) => p[0] > x), [a, b] = [ORLO[i - 1], ORLO[i]]; return Math.round((mix(a[1], b[1], (x - a[0]) / (b[0] - a[0])) + 16) / 32 * 255); });
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 640, 1, 0, gl.RED, gl.UNSIGNED_BYTE, y); gl.uniform1i(u.orlo, 1);
  }
  img.loading = 'eager'; const vera = () => img.decode().then(() => { pronta = true; resta = 4; }, () => { pronta = true; }); img.complete ? vera() : img.addEventListener('load', vera, { once: true, signal });
  prepara().then(() => { if (signal.aborted) return; el.prepend(scena); viva = true; T0 = performance.now(); misura(); k = Math.min(devicePixelRatio || 1, 1.5); prova(); disegna(T0, leggi()); el.classList.add('do-viva'); vede.observe(el); }).catch((e) => { if (!signal.aborted) spento(e); });
  return { sveglia: desta, parti: desta, get perso() { return perso; }, ferma() { cancelAnimationFrame(id); id = 0; }, stato: () => ({ viva, perso, lega, p: +p.toFixed(3), k, foglio: piegato === null ? 'via' : piegato ? 'piegato' : 'intero' }), distruggi() { stop.abort(); vede.disconnect(); cancelAnimationFrame(id); if (viva) spento(); gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
  }
}
