// La carta che si strappa: ricciolo visto da dietro, fibra bianca sui bordi, ombre, brandelli. WebGL 1, senza estensioni.
// Il foglio si piega davvero: angolo che cresce lungo la striscia (Yourpeel, tape.ts), luce e pieghe della carta da Torn & Taped, strappo a rumore da Sky Tear.
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, li = (t) => { t = cl(t); return t * t * (3 - 2 * t); };
const RUM = `precision highp float;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
`;
const PROSP = `uniform vec2 uR;uniform float uD;vec4 schermo(vec3 p){vec2 c=uR*.5;vec2 s=c+(p.xy-c)*(uD/(uD-p.z));return vec4(s.x/uR.x*2.-1.,1.-s.y/uR.y*2.,clamp(-p.z/900.,-1.,1.),1.);}
`;
const LEMBO_V = `precision highp float;attribute vec3 aP,aN;attribute vec2 aM;attribute vec4 aE;varying vec3 vN;varying vec2 vM;varying vec4 vE;${PROSP}
void main(){vN=aN;vM=aM;vE=aE;gl_Position=schermo(aP);}`;
const LEMBO_F = RUM + `varying vec3 vN;varying vec2 vM;varying vec4 vE;uniform vec3 uC,uT;uniform vec2 uL;uniform float uS,uU,uP;uniform vec4 uF;uniform sampler2D uI;
float piega(vec2 p){float a=2.*n(vec2(p.x*.8+p.y*.6,p.y*.8-p.x*.6)*vec2(.0042,.0088)+uS)-1.,b=2.*n(vec2(p.x*.5-p.y*.86,p.x*.86+p.y*.5)*vec2(.0075,.015)+uS*1.7)-1.;return .72*sqrt(a*a+.006)+.28*sqrt(b*b+.01);}
void main(){vec2 q=vM/uU;
 float t=min(vE.x,vE.y)/uU-(.4+4.2*n(vec2(q.x*.09+q.y*.05,uS))+2.2*n(vec2(q.x*.47+q.y*.31,uS+7.)))*uT.x;
 float fr=3.+15.*n(vec2(q.y*.055+q.x*.02,uS+3.))+6.*n(vec2(q.y*.31+q.x*.11,uS+5.)),f=min(vE.z/uU-fr*uT.y,vE.w/uU-fr*uT.z);
 if(uF.w>.5){t=min(min(vM.x,uF.x-vM.x),min(vM.y,uF.y-vM.y))/uU;f=vE.z/uU-fr*uT.y;}                              // un foglio intero, o mezzo: i lati sono tagliati netti, la fibra c'è solo dove si è strappato
 float e=min(t,f),a=smoothstep(-.45,.55,e);if(a<.02)discard;
 vec3 N=normalize(vN);bool fronte=N.z>0.;if(!fronte)N=-N;
 vec2 w=q+vec2(n(q*.006+uS),n(q*.006+uS+9.))*130.,g=vec2(piega(w+vec2(2.5,0.))-piega(w-vec2(2.5,0.)),piega(w+vec2(0.,2.5))-piega(w-vec2(0.,2.5)))/5.;
 N=normalize(N+vec3(-g*uP*2.1,0.));
 float l=dot(N,normalize(vec3(-.42,-.58,.7)));if(uF.w>.5&&!fronte)l=l*.6+.42;float lit=clamp(uL.x+(.02+uL.y-uL.x)*l,uL.x,uL.y);
 // il rovescio: quasi bianco e caldo come il foglio che Fede tiene in mano. Impasto a nuvole, fibre corte e storte (mai righe dritte), qua e là il rosso della stampa che passa
 vec2 sto=vec2(n(q*.10+uS+2.),n(q*.10+uS+8.));float gr=h(floor(vM*1.6)),fi=.5*n(q*.045+uS)+.3*n(q*.19+sto)+.2*n(q*.62),pe=smoothstep(.80,1.,1.-abs(2.*n(q*.21+sto*3.4)-1.))*smoothstep(.35,.75,n(q*.07+uS+5.));
 vec3 carta=vec3(.957,.931,.906)*(.955+.075*fi+.028*(gr-.5)-.030*pe);
 carta=mix(carta,vec3(.80,.27,.20),.085*smoothstep(.45,.95,n(q*.0085+uS+1.)));
 vec3 st=texture2D(uI,vM/uF.xy).rgb;carta*=mix(vec3(1.),min(st/uC,vec3(1.)),.125*uF.w);                                     // davanti la stampa vera, dietro la si intravede attraverso la carta
 if(uF.w>.5&&fronte){lit=mix(.82,1.,smoothstep(0.,.8,N.z))*clamp(.93+.12*l,.86,1.04);st=mix(uC,st,smoothstep(.04,.3,N.z));}
 vec3 col=fronte&&uF.w>.5?st*(1.+.05*(gr-.5)):fronte?uC*(.93+.12*(gr-.5)+.06*fi):carta;bool dietro=!fronte;
 float lab=1.-smoothstep(1.2,2.4+8.*n(vec2(q.x*.07+q.y*.07,uS+11.)),uF.w>.5?f:e);
 col=mix(col,vec3(.985,.972,.952)*(.9+.14*n(q*.7)),lab*.92);
 if(dietro){float s=clamp((lit-.46)/.6,0.,1.),b=1.-s;col*=mix(vec3(.800,.742,.700),vec3(1.035,1.03,1.025),s);col=mix(col,vec3(.80,.31,.23),.34*step(1.-.17*b*b*b,gr));}   // l'ombra non va mai verso il grigio: scalda, e nel buio esce la grana rossa delle figure
 else{col*=lit;col*=mix(vec3(1.),vec3(1.12,.962,.915),clamp((1.-lit)*1.5,0.,1.));}gl_FragColor=vec4(min(col,vec3(1.))*a,a);}`;
const OMBRA_V = `precision highp float;attribute vec2 aP;attribute vec4 aE;varying vec4 vE;uniform vec2 uR;void main(){vE=aE;gl_Position=vec4(aP.x/uR.x*2.-1.,1.-aP.y/uR.y*2.,0.,1.);}`;
const OMBRA_F = `precision highp float;varying vec4 vE;uniform float uK;void main(){float b=vE.w,a=uK*smoothstep(-b,b,vE.x)*smoothstep(-b,b,vE.y)*vE.z;gl_FragColor=vec4(0.,0.,0.,a);}`;
const BORDO_V = `precision highp float;attribute vec2 aP;attribute vec4 aE;attribute float aH;varying vec4 vE;varying float vH;uniform vec2 uR;void main(){vE=aE;vH=aH;gl_Position=vec4(aP.x/uR.x*2.-1.,1.-aP.y/uR.y*2.,0.,1.);}`;
const BORDO_F = RUM + `varying vec4 vE;varying float vH;uniform float uU,uA;
void main(){float q=vE.y/uU,D=vE.x/uU,s=vE.z,H=vH/uU,sot=max(smoothstep(0.,16.,H),step(.5,uA));
 float gro=n(vec2(q*.017,s)),med=n(vec2(q*.08,s+3.)),fin=n(vec2(q*.45,s+6.));
 float den=-(1.4+44.*gro*gro*gro*med+7.*med*fin),fuo=.5+2.6*fin*med+1.8*n(vec2(q*1.6,s+9.))+6.*smoothstep(.74,.97,n(vec2(q*.6+D*.25,s+12.)));
 den=max(den,-H*.55-.2);fuo*=.25+.75*sot;
 float bi=smoothstep(den-.4,den+.8,D)*(1.-smoothstep(fuo-.5,fuo+.6,D));
 vec3 c=vec3(.985,.962,.932)*(.84+.14*n(vec2(q*.34,D*.9+s))+.09*n(vec2(q*1.3,D*1.7)));c*=mix(.8,1.,smoothstep(den,den+3.5,D));
 float o=max(0.,D-1.),om=mix(.34*exp(-o/4.5)+.1*exp(-o/15.),.62*exp(-o/9.)+.2*exp(-o/26.),smoothstep(-.35,.7,vE.w));om*=step(0.,D)*(1.-smoothstep(30.,45.,D))*sot;
 float al=uA*step(D,0.)*exp(D/13.)*smoothstep(-34.,-16.,D)*(.72+.56*n(vec2(q*.05,s+15.))),lu=max(0.,vE.w)*al*.17;om+=(.12+.5*max(0.,-vE.w))*al;                    // vicino allo strappo la carta è rialzata: prende luce da una parte e ombra dall'altra
 gl_FragColor=vec4(c*bi+(1.-bi)*lu,bi+(1.-bi)*min(1.,om+lu));}`;

const GONFIO_V = `precision highp float;attribute vec2 aP,aQ;varying vec2 vQ;uniform vec2 uR;void main(){vQ=aQ;gl_Position=vec4(aP.x/uR.x*2.-1.,1.-aP.y/uR.y*2.,0.,1.);}`;
const GONFIO_F = RUM + `varying vec2 vQ;uniform float uK,uS;
float alt(vec2 q){float d=length(q);vec2 v=q/(d+.001);return exp(-d*d*1.15)*(1.-.22*abs(2.*n(v*2.3+uS+q*1.3)-1.)*smoothstep(.1,.8,d)-.16*n(v*6.+uS*2.+q*3.)*smoothstep(.15,.8,d));}
void main(){float h0=alt(vQ),e=.012;vec2 g=vec2(alt(vQ+vec2(e,0.))-h0,alt(vQ+vec2(0.,e))-h0)/e;float l=dot(g,vec2(.6,.8))*uK*smoothstep(2.4,1.6,length(vQ)),a=l>0.?min(l*.13,.15):min(-l*.85,.62);gl_FragColor=vec4(vec3(l>0.?a:0.),a);}`;

export function creaCarta(tela, { dprMax = 2 } = {}) {
  const gl = tela.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, stencil: false }); if (!gl) return null;
  // i programmi partono tutti insieme e si raccolgono dopo, a compilazione finita: chi scorre non aspetta mai la scheda video
  const insieme = gl.getExtension('KHR_parallel_shader_compile'), sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
  const prog = (v, f, at) => { const p = gl.createProgram(), V = sh(gl.VERTEX_SHADER, v), F = sh(gl.FRAGMENT_SHADER, f); gl.attachShader(p, V); gl.attachShader(p, F); at.forEach((a, i) => gl.bindAttribLocation(p, i, a[0])); gl.linkProgram(p); return { p, V, F, u: {}, at, passo: at.reduce((a, b) => a + b[1], 0) * 4, buf: gl.createBuffer() }; };
  const raccogli = (P) => { if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) { if (gl.isContextLost()) return; throw new Error(gl.getShaderInfoLog(P.V) || gl.getShaderInfoLog(P.F) || 'programma'); } for (let i = 0, N = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS); i < N; i++) { const k = gl.getActiveUniform(P.p, i).name; P.u[k] = gl.getUniformLocation(P.p, k); } };
  let L, O, B, G, idx, W = 0, H = 0, d = 1, viva = true, letti = false, vuota = null, stampa = null, stampata = null, versione;
  const C = 64, R = 10, FL = 12, vert = new Float32Array((C + 1) * (R + 1) * FL), OC = 12, OR = 5, ombra = new Float32Array((OC + 1) * (OR + 1) * 6), bordi = new Float32Array(3600 * 6 * 7);
  const griglia = (c, r) => { const I = []; for (let i = 0; i < c; i++) for (let j = 0; j < r; j++) { const a = i * (r + 1) + j, b = a + r + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } return new Uint16Array(I); };
  const N4 = 7, IL = griglia(C, R), IO = griglia(OC, OR), IB = griglia(N4, 1);
  function prepara() {
    letti = false;
    L = prog(LEMBO_V, LEMBO_F, [['aP', 3], ['aN', 3], ['aM', 2], ['aE', 4]]); O = prog(OMBRA_V, OMBRA_F, [['aP', 2], ['aE', 4]]); B = prog(BORDO_V, BORDO_F, [['aP', 2], ['aE', 4], ['aH', 1]]); G = prog(GONFIO_V, GONFIO_F, [['aP', 2], ['aQ', 2]]);
    idx = { l: gl.createBuffer(), o: gl.createBuffer(), b: gl.createBuffer() }; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx.b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, IB, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx.l); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, IL, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx.o); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, IO, gl.STATIC_DRAW);
    vuota = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, vuota); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); stampa = gl.createTexture(); stampata = null; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0); gl.disable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL);
  }
  const pronta = () => { if (letti) return true; if (insieme && [L, O, B, G].some((P) => !gl.getProgramParameter(P.p, insieme.COMPLETION_STATUS_KHR))) return false; try { [L, O, B, G].forEach(raccogli); return letti = true; } catch (e) { viva = false; console.warn('muro: carta spenta', e); return false; } };
  prepara(); tela.addEventListener('webglcontextlost', (e) => { e.preventDefault(); viva = false; }); tela.addEventListener('webglcontextrestored', () => { prepara(); viva = true; });
  const usa = (P, dati, n) => { gl.useProgram(P.p); gl.bindBuffer(gl.ARRAY_BUFFER, P.buf); gl.bufferData(gl.ARRAY_BUFFER, dati.subarray(0, n), gl.DYNAMIC_DRAW); let o = 0; P.at.forEach((a, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, a[1], gl.FLOAT, false, P.passo, o); o += a[1] * 4; }); for (let i = P.at.length; i < 4; i++) gl.disableVertexAttribArray(i); if (P.u.uR) gl.uniform2f(P.u.uR, W, H); };

  // la stampa del foglio, piccola: serve solo a intravederla da dietro
  function carica(S) { if (!S || S === stampata && S.v === versione) return; versione = S.v; gl.bindTexture(gl.TEXTURE_2D, stampa); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, S); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach((p) => gl.texParameteri(gl.TEXTURE_2D, p[0], p[1])); stampata = S; }
  const intero = (l) => { const f = l && l.foglio; gl.uniform4f(L.u.uF, f ? f[0] : 1, f ? f[1] : 1, f ? f[2] : 0, f ? 1 : 0); gl.bindTexture(gl.TEXTURE_2D, f && stampata ? stampa : vuota); };

  // il profilo del foglio che si piega: si alza dal muro, si ribalta, la punta si arriccia (apre: da 0 piatto a 1 tutto girato)
  const pr = { d: new Float32Array(C + 1), X: new Float32Array(C + 1), Z: new Float32Array(C + 1), t: new Float32Array(C + 1), a: new Float32Array(C + 1), b: new Float32Array(C + 1) };
  function profilo(l, u, tempo) {
    const { R1, tha, thb, l1, verso, giro, R2, apre } = l, dA = tha * R1, tot = Math.min(l.lung, dA + l1 + giro * R2); let x = 0, z = 0, th = 0, d0 = 0; pr.d[0] = pr.X[0] = pr.Z[0] = pr.t[0] = 0;
    for (let i = 1; i <= C; i++) {
      const v = i / C, dd = tot * (.4 * v + .6 * v * v), ds = dd - d0, m = d0 + ds / 2; d0 = dd;
      const k = apre * (m < dA ? 1 / R1 : m < dA + l1 ? (thb - tha) / l1 : verso / (R2 * (1 - .3 * (m - dA - l1) / (giro * R2))));
      const th2 = th + k * ds, on = m > dA ? l.amp * Math.sin((m - dA) / l.passoOnda + l.seme + l.fase + tempo * 5) * li((m - dA) / (120 * u)) : 0, tm = (th + th2) / 2 + on; th = th2;
      x += Math.cos(tm) * ds; z += Math.sin(tm) * ds; if (z < 2) z = 2; pr.d[i] = dd; pr.X[i] = x; pr.Z[i] = z; pr.t[i] = tm;
    }
    return tot;
  }
  const zs = new Float32Array(OC + 1), ra = new Float32Array(OC + 1), rb = new Float32Array(OC + 1);
  function lembo(l, u, tempo, col) {
    if (l.lung < 3) return; const { x, y, nx, ny, ax, ay } = l, tot = profilo(l, u, tempo); let o = 0;
    for (let i = 0; i <= C; i++) {
      const D = pr.d[i], X = pr.X[i], Z = pr.Z[i], ct = Math.cos(pr.t[i]), st = Math.sin(pr.t[i]); l.lim(D); pr.a[i] = l.ta; pr.b[i] = Math.max(l.ta, l.tb); const mar = l.mar || 0, a = l.ta - mar, lar = pr.b[i] - a + mar;
      for (let j = 0; j <= R; j++) {
        const v = j / R, t = a + lar * v, mx = x + nx * D + ax * t, my = y + ny * D + ay * t, dF = X - (l.foglio ? li(D / l.R1) : 1) * l.apre * (Math.sin(v * 4.1 + l.seme) * .6 + Math.sin(v * 9.7 + l.seme * 2.3) * .4) * Math.min(l.R1 * .8, 13 * u), nt = -(v - .5) * .34 * ct;                 // il centro si gonfia un poco, la piega non è mai dritta
        const con = 1 + (l.cono || 0) * ((l.tl ? cl((t - l.t0) / l.tl) : v) - .5), F = dF * con; vert[o++] = x + ax * t + nx * F; vert[o++] = y + ay * t + ny * F; vert[o++] = Z * con + Math.sin(v * 3.1416) * Math.min(Z * .1, 10 * u);                 // cono: la piega è più larga da una parte
        vert[o++] = -nx * st + ax * nt; vert[o++] = -ny * st + ay * nt; vert[o++] = ct; vert[o++] = mx; vert[o++] = my; vert[o++] = lar * v; vert[o++] = lar * (1 - v); vert[o++] = l.fin ? l.fin(mx, my) : 1e4; vert[o++] = tot - D + .01;
      }
    }
    // ombra: l'impronta del ricciolo, spostata dalla luce in alto a sinistra e più morbida dove il foglio è alto
    let x0 = 0, x1 = 0; for (let i = 0; i <= C; i++) { x0 = Math.min(x0, pr.X[i]); x1 = Math.max(x1, pr.X[i]); } zs.fill(0); ra.fill(1e9); rb.fill(-1e9);
    for (let i = 0; i <= C; i++) { const k = cl(Math.round((pr.X[i] - x0) / (x1 - x0 + .01) * (OC - 2)) + 1, 0, OC); zs[k] = Math.max(zs[k], pr.Z[i] / (1 + pr.Z[i] / (420 * u))); ra[k] = Math.min(ra[k], pr.a[i]); rb[k] = Math.max(rb[k], pr.b[i]); }
    for (let i = 2; i < OC; i++) if (!zs[i]) { zs[i] = zs[i - 1]; ra[i] = ra[i - 1]; rb[i] = rb[i - 1]; } zs[0] = zs[1]; ra[0] = ra[1]; rb[0] = rb[1]; zs[OC] = zs[OC - 1]; ra[OC] = ra[OC - 1]; rb[OC] = rb[OC - 1]; for (let k = 0; k < 2; k++) for (let i = 1; i < OC; i++) zs[i] = (zs[i - 1] + zs[i] * 2 + zs[i + 1]) / 4; let q = 0;
    for (let i = 0; i <= OC; i++) { const z = zs[i], b = 9 * u + z * .34, mar = b * 1.04, X = i === 0 ? x0 - mar : i === OC ? x1 + mar : mix(x0, x1, (i - 1) / (OC - 2)); for (let j = 0; j <= OR; j++) { const t = j === 0 ? ra[i] - mar : j === OR ? rb[i] + mar : mix(ra[i], rb[i], (j - 1) / (OR - 2)), f = l.tl ? cl((t - l.t0) / l.tl) : 0, co = l.tl ? 1 + l.cono * (f - .5) : 1, fo = 1 - f * (l.punta || 0), zz = z * co * fo; ombra[q++] = x + ax * t + nx * X * co + zz * .42 + 3; ombra[q++] = y + ay * t + ny * X * co + zz * .56 + 5; ombra[q++] = Math.min(X - x0, x1 - X); ombra[q++] = Math.min(t - ra[i], rb[i] - t); ombra[q++] = fo / (1 + z / (260 * u)); ombra[q++] = b; } }
    usa(O, ombra, q); gl.uniform1f(O.u.uK, .58 * (l.buio || 1)); gl.disable(gl.DEPTH_TEST); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx.o); gl.drawElements(gl.TRIANGLES, IO.length, gl.UNSIGNED_SHORT, 0);
    usa(L, vert, o); gl.uniform1f(L.u.uD, 1500 * Math.max(u, .6)); gl.uniform3fv(L.u.uC, col); gl.uniform3fv(L.u.uT, l.orlo); gl.uniform2f(L.u.uL, l.luce[0], l.luce[1]); gl.uniform1f(L.u.uS, l.seme); gl.uniform1f(L.u.uU, Math.max(u, .62)); gl.uniform1f(L.u.uP, l.pieghe || 9); intero(l);
    gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx.l); gl.drawElements(gl.TRIANGLES, IL.length, gl.UNSIGNED_SHORT, 0); gl.disable(gl.DEPTH_TEST);
  }
  // la fibra bianca lungo i bordi strappati: il taglio dà i triangoli, qui si colorano (D distanza dal bordo: meno verso la carta, più verso il vuoto)
  let nB = 0; const metti = (x, y, D, q, s, lato, h) => { if (nB > bordi.length - 7) return; bordi[nB++] = x; bordi[nB++] = y; bordi[nB++] = D; bordi[nB++] = q; bordi[nB++] = s; bordi[nB++] = lato; bordi[nB++] = h; };
  function orli(T) { nB = 0; T.bordi(metti); if (!nB) return; usa(B, bordi, nB); gl.uniform1f(B.u.uU, Math.max(T.u, .62)); gl.uniform1f(B.u.uA, T.alza || 0); gl.drawArrays(gl.TRIANGLES, 0, Math.floor(nB / 21) * 3); }
  // la carta spinta da dietro: luce e ombra di un rigonfiamento, solo dove il manifesto è ancora attaccato
  const anello = new Float32Array(24 * 6 * 4); let nG = 0; const tondo = (x, y, a, b) => { if (nG < anello.length - 3) { anello[nG++] = x; anello[nG++] = y; anello[nG++] = a; anello[nG++] = b; } };
  function gonfio(g) { nG = 0; g.anello(tondo); usa(G, anello, nG); gl.uniform1f(G.u.uK, g.k); gl.uniform1f(G.u.uS, 3.7); gl.drawArrays(gl.TRIANGLES, 0, nG / 4); }
  // pezzi staccati: pochi, piccoli, storti come un pezzetto strappato a mano; cadono girando o volano verso chi guarda. Davanti la stampa, dietro la carta
  const muovi = (b, dt) => { b.vy += b.g * dt; b.vx *= 1 - 1.4 * dt; b.vy *= 1 - .9 * dt; b.vz *= 1 - .8 * dt; b.x += (b.vx + Math.sin(b.ax * 1.3) * 70 * b.u) * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.ax += b.wx * dt; b.az += b.wz * dt; };
  // la caduta si calcola prima di partire: vero se il pezzo non passa mai sopra uno dei rettangoli vietati (i bottoni del manifesto sotto)
  function libera(b, no) { const c = { ...b }, D = 1500 * b.u; for (let t = 0; t < 160 && c.y < H + c.l && c.z < 1240 * b.u; t++) { muovi(c, 1 / 60); const k = D / Math.max(60, D - c.z), X = W / 2 + (c.x - W / 2) * k, Y = H / 2 + (c.y - H / 2) * k, R = .6 * Math.max(c.l, c.h) * k + 8; if (no.some((r) => X + R > r[0] && X - R < r[2] && Y + R > r[1] && Y - R < r[3])) return false; } return true; }
  const pezzi = [], brano = new Float32Array((N4 + 1) * 2 * FL); let tB = 0;
  function cadono(tempo, u) {
    const dt = Math.min(.04, Math.max(0, tempo - tB)); tB = tempo; if (!pezzi.length) return;
    for (let k = pezzi.length - 1; k >= 0; k--) {
      let b = pezzi[k]; muovi(b, dt); const basso = b.fino ?? H, resta = b.cala ? cl((basso - b.y) / (120 * u)) : 1; if (b.y > basso + b.l * 1.5 || resta < .03 || b.z > 1240 * u) { pezzi.splice(k, 1); continue; } if (resta < 1) b = { ...b, l: b.l * resta, h: b.h * resta };
      if (b.fino) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, tela.height - Math.round(b.fino * d), tela.width, Math.round(b.fino * d)); }
      const ca = Math.cos(b.az), sa = Math.sin(b.az), cx = Math.cos(b.ax), sx = Math.sin(b.ax); let o = 0;
      for (let i = 0; i <= N4; i++) { const w = i / N4 - .5, cur = b.cu * w * 2, px = b.l * (Math.sin(cur) / (b.cu * 2)), pz = b.l * ((1 - Math.cos(cur)) / (b.cu * 2)), al = b.h * b.f[i][0]; for (let j = 0; j < 2; j++) { const py = (j - .5) * al + b.h * b.f[i][1], nz = Math.cos(cur), n1 = -Math.sin(cur), Y = py * cx - pz * sx, Z = py * sx + pz * cx, NY = -nz * sx, NZ = nz * cx; brano[o++] = b.x + px * ca - Y * sa; brano[o++] = b.y + px * sa + Y * ca; brano[o++] = Z + b.z; brano[o++] = n1 * ca - NY * sa; brano[o++] = n1 * sa + NY * ca; brano[o++] = NZ; brano[o++] = b.s * 90 + w * b.l; brano[o++] = b.s * 40 + py; brano[o++] = j ? al : 0; brano[o++] = j ? 0 : al; brano[o++] = (w + .5) * b.l; brano[o++] = (.5 - w) * b.l; } }
      usa(L, brano, o); gl.uniform1f(L.u.uD, 1500 * u); gl.uniform3fv(L.u.uC, b.col); gl.uniform3f(L.u.uT, 1, 1, 1); gl.uniform2f(L.u.uL, .6, 1.14); gl.uniform1f(L.u.uS, b.s); gl.uniform1f(L.u.uU, Math.max(.5, u * .8)); gl.uniform1f(L.u.uP, 6); intero(null); gl.disable(gl.DEPTH_TEST); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx.b); gl.drawElements(gl.TRIANGLES, IB.length, gl.UNSIGNED_SHORT, 0); if (b.fino) gl.disable(gl.SCISSOR_TEST);
    }
  }
  return {
    get viva() { return viva; }, get pronta() { return viva && pronta(); }, get cadono() { return viva && letti && pezzi.length > 0; }, get persa() { return gl.isContextLost(); }, svuota() { pezzi.length = 0; },
    stacca(b, u, col, no = []) {
      if (pezzi.length > 8) return; const r = Math.random, g = b.l || 1, q = Math.max(u, .58), kS = .15 + .7 * r(), kG = .15 + .7 * r(), tri = (x, k) => Math.pow(x < k ? x / k : (1 - x) / (1 - k), .75);
      const f = [...Array(N4 + 1).keys()].map((i) => { const su = tri(i / N4, kS) * (.4 + .18 * r()), giu = tri(i / N4, kG) * (.4 + .18 * r()); return [Math.max(.05, su + giu), (giu - su) / 2]; });          // due profili diversi, sopra e sotto: un triangolo o un trapezio storto, mai una striscia
      const n = { x: b.x, y: b.y, z: 60 * u, u, g: 2700 * Math.max(u, .74), f, vx: b.vx ?? (b.dir || 1) * (140 + 340 * r()) * u, vy: b.vy ?? -(120 + 300 * r()) * u, vz: b.vz || 0, ax: r() * 6, az: r() * 6, wx: (3 + 4 * r()) * (r() < .5 ? -1 : 1), wz: (r() - .5) * 5, l: (52 + 44 * r()) * q * g, h: (40 + 30 * r()) * q * g * (b.tozzo ? 1.2 : 1), cu: .3 + .7 * r(), s: r() * 50, col, fino: b.fino, cala: b.cala };
      if (no.length) { const v = Math.sign(n.vx || 1) * Math.max(Math.abs(n.vx), 160 * u); if (!libera(n, no) && ![-1, 2, -2, 3.4, -3.4].some((k) => { n.vx = v * k; return libera(n, no); })) return; } pezzi.push(n);
    },
    misura(w, h) { W = w; H = h; d = Math.min(devicePixelRatio || 1, dprMax, Math.sqrt(3.4e6 / (w * h))); tela.width = Math.round(w * d); tela.height = Math.round(h * d); },
    pulisci() { if (viva) { gl.viewport(0, 0, tela.width, tela.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); } },
    disegna(T, tempo) {
      if (!viva || !pronta()) return; gl.viewport(0, 0, tela.width, tela.height); gl.disable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (T) { carica(T.stampa); if (T.gonfio) gonfio(T.gonfio); orli(T); T.lembi.forEach((l) => lembo(l, T.u, tempo, T.col)); } cadono(tempo, T ? T.u : Math.min(W, H) / 900);
    },
    prepara(T) { if (viva && T?.stampa) carica(T.stampa); },
    // un giro a vuoto con tutti i programmi, poi si pulisce: il primo strappo trova tutto già pronto
    scalda(T) { if (!viva || !pronta()) return false; pezzi.length = 0; this.stacca({ x: W * .5, y: H * .5 }, T.u, T.col); this.disegna(T, 0); gonfio({ k: .01, anello: (v) => [[0, 0], [9, 0], [0, 9]].forEach((q) => v(q[0], q[1], q[0] / 9, q[1] / 9)) }); pezzi.length = 0; this.pulisci(); gl.flush(); return true; },
    distruggi() { gl.getExtension('WEBGL_lose_context')?.loseContext(); }
  };
}
