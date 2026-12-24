// apertura.js · il primo manifesto della pagina: Dose e Dadda giganti, stampati in nero e carta sul rosso Flames, che ridono e parlano.
// Una striscia strappata all'altezza degli occhi fa vedere sotto loro due a colori veri: è il «senza filtri». La striscia segue la mano.
// Scorrendo verso i posti il manifesto si apre in due lungo quella striscia (evento «mf-passo» del muro): metà su, metà giù con le scritte.
import { creaStampa } from '../../stampa/stampa.js';
import { segueMano } from '../../stampa/mano.js';
import { creaPlatea } from './platea.js';

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), dolce = (t) => t * t * (3 - 2 * t), corre = (v) => v * v * (1.7 - .7 * v);
/** rete lenta o risparmio dati: filmato piccolo, e la sala si prepara solo quando la mano arriva sul bottone. Safari non dice com'è la rete: si guarda quanto ci hanno messo i file già arrivati */
const rete = navigator.connection, lenta = () => { if (rete?.saveData || /2g|3g/.test(rete?.effectiveType || '')) return true; let b = 0, ms = 0; for (const e of performance.getEntriesByType('resource')) if (e.transferSize > 2e4) { b += e.transferSize; ms += e.responseEnd - e.requestStart; } return ms > 200 && b * 8 / ms < 1500; };

/**
 * La pellicola. Dentro la striscia il filmato è ingrandito più di due volte e la pelle sembra cera: qui riprende il suo contorno (mai fuori dai valori dei punti vicini, quindi niente aloni) e la grana del cinema,
 * la stessa del finale, 24 volte al secondo. Niente reti neurali e niente ritocchi ai volti. Si posa sopra il disegno del motore, nella stessa tela e nello stesso istante, solo dove il manifesto è strappato: la carta resta carta.
 */
function pellicola(tela, { forza = .06, taglio = .7 } = {}) {
  let gl = null, p = null, u = null, caso = null, sotto = null, sw = 0, sh = 0;
  const FS = `#version 300 es
precision highp float;precision highp sampler2D;uniform sampler2D t,n;uniform vec4 S,FA,FB,O,D;uniform vec3 G;uniform vec2 R;out vec4 o;
vec2 foglio(vec2 x,vec4 f,vec2 c){x-=c+f.xy;return vec2(x.x*f.z+x.y*f.w,-x.x*f.w+x.y*f.z)+c;}
void main(){ivec2 q=ivec2(gl_FragCoord.xy-O.xy);vec4 c=texelFetch(t,q,0);vec2 x=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/O.z,W=R/O.z,xa=foglio(x,FA,vec2(W.x*.5,0.)),xb=foglio(x,FB,W*vec2(.5,1.));
 float z=(x.x-G.x)/G.z,la=S.y*.5+G.y*exp(-z*z),e=min(xa.y-(S.x+S.z*(xa.x-W.x*.5)-la),S.x+S.z*(xb.x-W.x*.5)+la-xb.y),m=smoothstep(-6.,10.,e)*step(x.x,S.w)*c.a;
 if(m<=0.){o=c;return;}
 vec2 d=vec2(O.w)/vec2(textureSize(t,0)),v=(vec2(q)+.5)/vec2(textureSize(t,0));vec3 a=textureLod(t,v+d*vec2(1.,0.),0.).rgb,b=textureLod(t,v-d*vec2(1.,0.),0.).rgb,f=textureLod(t,v+d*vec2(0.,1.),0.).rgb,g=textureLod(t,v-d*vec2(0.,1.),0.).rgb,h=(a+b+f+g)*.25;
 vec3 k=clamp(c.rgb+(c.rgb-h)*D.z*m,min(c.rgb,min(min(a,b),min(f,g))),max(c.rgb,max(max(a,b),max(f,g))));
 float l=dot(k,vec3(.299,.587,.114)),y=(textureLod(n,(gl_FragCoord.xy+D.xy)/256.,0.).r-.5)*D.w*m;o=vec4(clamp(k*(1.+y*1.1*(1.-.4*l))+y*.06,0.,c.a),c.a);}`;
  const prepara = () => {
    gl = tela.getContext('webgl2'); if (!gl || gl.isContextLost()) return false; p = gl.createProgram();
    for (const [k, s] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}'], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('pellicola', gl.getProgramInfoLog(p), gl.getAttachedShaders(p).map((x) => gl.getShaderInfoLog(x)).join('\n')); return false; }
    u = Object.fromEntries(['t', 'n', 'S', 'FA', 'FB', 'O', 'G', 'D', 'R'].map((n) => [n, gl.getUniformLocation(p, n)]));
    // 256x256 punti a caso, appena ammorbiditi: un granello è largo un punto e mezzo dello schermo
    const N = 256, a = new Float32Array(N * N), b = new Float32Array(N * N); let s = 90817; const r = () => { s = (s + 0x6D2B79F5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    for (let i = 0; i < a.length; i++) a[i] = Math.sqrt(-2 * Math.log(1 - r() * .99999)) * Math.cos(6.2831853 * r()); let q = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) b[y * N + x] = a[y * N + x] * .56 + .22 * (a[y * N + ((x + 1) & 255)] + a[y * N + ((x + 255) & 255)]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = a[y * N + x] = b[y * N + x] * .56 + .22 * (b[((y + 1) & 255) * N + x] + b[((y + 255) & 255) * N + x]); q += v * v; }
    q = 32 / Math.sqrt(q / a.length); const o = new Uint8Array(N * N); for (let i = 0; i < o.length; i++) o[i] = lim(127.5 + a[i] * q, 0, 255);
    const piano = (n, giro) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, giro], [gl.TEXTURE_WRAP_T, giro]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    caso = piano(4, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, N, N, 0, gl.RED, gl.UNSIGNED_BYTE, o); sotto = piano(5, gl.CLAMP_TO_EDGE); gl.useProgram(p); gl.uniform1i(u.t, 5); gl.uniform1i(u.n, 4); return true;
  };
  /** st = la striscia, fg = i due fogli, W H = misure in punti, alta = altezza della persona più grande in punti */
  return (st, fg, W, H, alta) => {
    if (gl === false || (!gl && !prepara())) { gl = false; return; } if (st.apertura < 1 || st.avanza <= 0) return;
    const w = tela.width, h = tela.height, K = w / W, pende = Math.abs(st.pendenza) * W / 2, la = st.apertura / 2 + st.gonfia, su = st.y - pende - la + fg.alto[1] - Math.abs(Math.sin(fg.alto[2])) * W, giu = st.y + pende + la + fg.basso[1] + Math.abs(Math.sin(fg.basso[2])) * W;
    const y0 = Math.floor(lim(su - 12, 0, H) * K), y1 = Math.min(h, Math.ceil(lim(giu + 12, 0, H) * K)), a = y1 - y0; if (a < 2) return; const piede = h - y1, k = Math.floor(performance.now() / 41.7), f = (q) => [q[0], q[1], Math.cos(q[2]), Math.sin(q[2])];
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, sotto); if (sw !== w || sh < a || sh > a * 3 + 64) { sw = w; sh = Math.min(h, Math.ceil(a / 64) * 64); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, sw, sh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, piede, w, a); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, caso); gl.useProgram(p); gl.viewport(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, piede, w, a);
    gl.uniform4f(u.S, st.y, st.apertura, st.pendenza, st.avanza >= 1 ? 1e5 : -80 + (W + 160) * st.avanza); gl.uniform3f(u.G, st.x, st.gonfia, Math.max(90, W * .13)); gl.uniform4fv(u.FA, f(fg.alto)); gl.uniform4fv(u.FB, f(fg.basso)); gl.uniform2f(u.R, w, h);
    gl.uniform4f(u.O, 0, piede, K, lim(alta * K / 1080 * 1.1, 1, 3.4)); gl.uniform4f(u.D, (k * 97) % 256, (k * 57) % 256, taglio, forza / .1255 * (K > 1.4 ? 1 : .8)); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); gl.activeTexture(gl.TEXTURE3);
  };
}

/**
 * sezione = .ap · clip = cartella con loro.mp4, loro-tel.mp4 e clip.json · primi = cartella con i primi fotogrammi · dati = cartella della sala · subito = niente ingresso
 * tre = indirizzo di three.module.js · spenta = si crea senza accenderla (quando «Scegli il posto» si tocca più in basso e il manifesto non si è ancora visto)
 * restituisce { parti, ferma, apre(p), cedi(dove), riprendi(), manifesto(), lettere(), primo(), apriSala(posti), stato, distruggi, pronta, stampa, platea }. Se nella pagina c'è la sezione dei posti (.ps) la versione a finestra (platea) non si crea. Eventi sulla sezione: «ap-stato» { stato, aperta }, «ap-posto» { posti: ['I18', 'I19'] }
 */
export function creaAperturaManifesto(sezione, { clip = new URL('../clip/', import.meta.url).href, primi = new URL('../clip/primi/', import.meta.url).href, dati = new URL('../teatro/', import.meta.url).href, tre, subito = false, spenta = false } = {}) {
  const $ = (s) => sezione.querySelector(s), tela = $('.ap-tela'), figure = [$('.ap-dose'), $('.ap-dadda')], testi = $('.ap-testi'), calma = matchMedia('(prefers-reduced-motion: reduce)').matches, stop = new AbortController(), { signal } = stop;
  const alto = () => innerWidth / innerHeight <= .8, basso = () => !alto() && innerHeight <= 520; let W = 0, H = 0, cima = 0, lato = 0, celle = [];
  /** le misure sono quelle del CSS: le due <img> dicono dove stanno le persone, così la tela combacia e senza WebGL non cambia niente */
  function posa(w, h) { W = w; H = h; const r = tela.getBoundingClientRect(); celle = figure.map((f) => { const q = f.getBoundingClientRect(); return { x: q.left - r.left, y: q.top - r.top, h: q.height }; }); if (!testi.style.transform) { const q = testi.getBoundingClientRect(), z = $('.ap-let-2').getBoundingClientRect(); cima = q.top - r.top; lato = (z.width ? z.left : q.left) - r.left; } return celle; }
  /** telefono girato: le parole stanno a destra, e lo strappo si ferma col suo rotolo prima di loro */
  const fino = () => basso() ? lim((lato - 44 + 80) / (W + 160), .3) : 1;
  const testaH = () => celle[0].h / 2.75, largo = () => lim(testaH() * (alto() ? .62 : .56), 92, 250);
  /** la striscia non lascia mai i visi: [più in su, occhi, più in giù], il centro. In su si ferma all'attaccatura dei capelli, in giù a metà tra i due menti (Dose ha la testa più bassa), e resta staccata dalle scritte. Le frazioni sono lette sul filmato, su tutti i fotogrammi */
  const visi = () => { const [a, b] = celle, l = largo() / 2, y = (c, f) => c.y + c.h * f, o = (y(a, .245) + y(b, .258)) / 2, su = Math.max(y(a, .137), y(b, .136)) + l * .86, giu = Math.min((y(a, .397) + y(b, .412)) / 2 - l, y(b, .284) + l, basso() ? 1e9 : cima - 24 - l * 1.12); return giu > su ? [su, lim(o, su, giu), giu] : [(su + giu) / 2, (su + giu) / 2, (su + giu) / 2]; };
  /** da sola la striscia fa una corsa più corta, dentro la quale si vedono sempre insieme gli occhi di Dadda e la bocca di Dose: il bordo di sopra non scende sotto le sopracciglia di Dadda, quello di sotto non sale sopra le labbra di Dose. Dadda ha la testa più alta: per questo lo strappo pende verso destra, quanto serve */
  const sola = () => { const [a, b] = celle, l = largo() / 2, r = 7.5 * lim(W / 900, .62, 1.15) + 4, xa = a.x + a.h * .394, xb = b.x + b.h * .395, sotto = a.y + a.h * .366 - l + r, sopra = b.y + b.h * .211 + l - r, pe = lim((sopra - sotto - a.h * .02) / (xb - xa), -.13, -.022), su = sotto - pe * (xa - W / 2), giu = sopra - pe * (xb - W / 2); return { pe, su: Math.min(su, giu), giu: Math.max(su, giu) }; };
  const mano = segueMano(sezione, { rif: tela, signal, calma, minimo: 90, apertura: largo, pendenza: () => sola().pe, campo: () => { const [su, , giu] = visi(), q = sola(); return [Math.min(su, q.su), Math.max(giu, q.giu), basso() ? 1e9 : cima + 8]; }, morbida: 2.4, fino, giro: () => { const { su, giu } = sola(), o = (su + giu) / 2; return [[o, 3.4], [giu, 2.8, 1.1], [o, 2.6], [su, 2.4, 1.1]]; } });
  const buio = (w, h) => basso() ? [h * 2, h * 2 + 1, 1] : [cima - h * .10, cima + h * .10, .46];
  const grana = pellicola(tela), stampa = creaStampa(tela, {
    clip: 'loro', base: clip, fondo: 'rosso', alfa: true, posa, sotto: 'ledwall', primo: { pc: primi + 'loro.webp', tel: primi + 'loro-tel.webp' }, luce: [1.6, 1.55], colore: [1.03, .99], fermo: calma, tel: lenta() || undefined,
    buio, suTempo: () => grana(stampa.striscia, stampa.fogli, W, H, celle[0].h), voce: () => [[celle[0].x + celle[0].h * .405, celle[0].y + celle[0].h * .335], [celle[1].x + celle[1].h * .421, celle[1].y + celle[1].h * .364]],
    ogni: (t, dt, s) => { if (passo || ceduta) return; if (!platea?.passo(t, s)) mano.passo(t, dt, s); }, caduta: () => sezione.classList.remove('ap-viva'),
  });
  const manifesto = () => { const r = tela.getBoundingClientRect(); return { W: r.width, H: r.height, top: r.top, left: r.left, celle: stampa.celle, buio: buio(r.width, r.height), colore: [1.28, 1.34] }; };
  const primo = () => primi + (stampa.stato().tel ? 'loro-tel.webp' : 'loro.webp'), casa = sezione.closest('.mf'), conPosti = !!casa?.parentNode.querySelector(':scope>.ps');
  const platea = conPosti ? null : creaPlatea(sezione, { stampa, mano, manifesto, dati, tre, calma, lenta, signal, primo });

  /* ── il manifesto si apre in due: p da 0 (intero) a 1 (via). Lo comanda lo scorrimento, avanti e indietro. Sotto c'è la sala; finché non è pronta restano loro due a colori veri ── */
  let passo = 0, nato = null, ceduta = false; const intera = () => { stampa.fogli.alto = [0, 0, 0]; stampa.fogli.basso = [0, 0, 0]; stampa.fogli.sotto = 1; testi.style.transform = testi.style.transformOrigin = ''; };
  const scoperta = () => { const m = casa?.parentNode.querySelector(':scope>.mf[data-mu=sotto]'); return !m?.classList.contains('ps') || m.dataset.sala === 'si'; };
  function apre(p) {
    const s = stampa.striscia, F = stampa.fogli; if (p <= 0) { if (nato) { nato = null; passo = 0; intera(); Object.assign(s, { alza: 0 }); mano.libera(true); stampa.disegna(); } return null; }
    const m = manifesto(), { W, H, top, left } = m;
    if (!nato) { mano.salta(); if (mano.y === null) mano.passo(performance.now(), 16, stampa); mano.libera(false); nato = { y: s.y, ap: s.apertura, pe: s.pendenza }; const o = testi.getBoundingClientRect(); testi.style.transformOrigin = `${left + W / 2 - o.left}px ${top + H - o.top}px`; }
    passo = p; const presa = dolce(lim(p / .17)), a = corre(lim((p - .07) / .80)), b = corre(lim((p - .16) / .84)), ap = nato.ap * (1 + .55 * presa);
    Object.assign(s, { y: nato.y, apertura: ap, pendenza: nato.pe - .034 * presa, avanza: fino() + (1 - fino()) * dolce(lim(p / .12)), alza: presa, gonfia: 0 }); F.sotto = scoperta() ? 0 : 1;
    F.alto = [-W * .07 * a, -(nato.y + ap / 2 + W * .09 + 60) * a, -.17 * a]; F.basso = [W * .05 * b, (H - nato.y + ap / 2 + W * .065 + 60) * b, .12 * b];
    // telefono girato: le parole non stanno sulla metà che scende, è il rotolo che correndo a destra le spinge fuori
    testi.style.transform = basso() ? `translate3d(${Math.max(0, -80 + (W + 160) * s.avanza + 44 - lato).toFixed(2)}px,0,0)` : b ? `translate3d(${F.basso[0].toFixed(2)}px,${F.basso[1].toFixed(2)}px,0) rotate(${F.basso[2].toFixed(5)}rad)` : ''; return [top + nato.y - s.pendenza * W / 2, top + nato.y + s.pendenza * W / 2];
  }
  casa?.addEventListener('mf-passo', (e) => { if (!sezione.classList.contains('ap-viva') || stampa.stato().morto || calma) return; e.preventDefault(); const l = apre(e.detail.p); if (l) e.detail.linea = l; }, { signal });
  /** la tela con loro due a colori veri, senza carta: finché la sala non è pronta la prende la sezione dei posti (cedi), poi torna a casa (riprendi) */
  const cedi = (dove) => { if (ceduta || stampa.stato().morto || !sezione.classList.contains('ap-viva')) return false; ceduta = true; dove.append(tela); const via = 3 * innerHeight + 900; Object.assign(stampa.striscia, { y: innerHeight / 2, apertura: 120, pendenza: 0, avanza: 1, alza: 0, gonfia: 0 }); stampa.fogli.alto = [0, -via, 0]; stampa.fogli.basso = [0, via, 0]; stampa.fogli.sotto = 1; stampa.disegna(); stampa.accendi({ salita: false }); return true; };
  const riprendi = (accesa) => { if (!ceduta) return; ceduta = false; figure[1].after(tela); if (nato) { const p = passo; apre(p); } else { intera(); mano.passo(performance.now(), 16, stampa); } stampa.disegna(); if (!accesa) stampa.spegni(); };
  /** movimento ridotto: una fotografia. Si disegna una volta sola, e di nuovo solo se cambia la finestra */
  const fotografia = () => { stampa.disegna(); mano.passo(performance.now(), 16, stampa); if (stampa.disegna()) grana(stampa.striscia, stampa.fogli, W, H, celle[0].h); };
  const pronta = (async () => {
    if (!subito && !calma && !spenta) { const colla = sezione.apAttacco; if (colla) { mano.strappa({ attesa: 1e5, durata: 640 }); colla.then(() => { if (!passo && !signal.aborted) mano.strappa({ attesa: 140, durata: 640 }); }); } else mano.strappa({ attesa: 500, durata: 640 }); } if (spenta || calma) stampa.carica(); else stampa.accendi({ salita: false }); if (!await stampa.pronta || signal.aborted) return false;
    if (calma) { fotografia(); addEventListener('resize', () => requestAnimationFrame(fotografia), { signal, passive: true }); } requestAnimationFrame(() => requestAnimationFrame(() => sezione.classList.add('ap-viva'))); return true;
  })();
  if (platea) pronta.then((si) => { if (si && !platea.link()) setTimeout(() => platea.scalda(), subito ? 600 : 1500); });
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => mano.salta(), { signal, passive: true });
  return { stampa, mano, pronta, platea, apre, cedi, riprendi, manifesto, primo, lenta, lettere: () => { const s = $('.ap-let-2'); return { w: s.viewBox.baseVal.width, h: s.viewBox.baseVal.height, tracciati: [...s.querySelectorAll('path')].map((p) => [...(p.getAttribute('transform') || '').match(/-?[\d.]+/g).map(Number), p.getAttribute('d')]) }; },
    parti() { if (!platea?.aperta && !ceduta && !calma) stampa.accendi({ salita: false }); }, ferma() { if (!platea?.aperta && !ceduta) stampa.spegni(); }, apriSala: (posti) => platea?.apri(posti), stato: () => ({ ...stampa.stato(), passo, ceduta, striscia: { ...stampa.striscia }, sala: platea?.stato() }), distruggi() { stop.abort(); stampa.distruggi(); } };
}
