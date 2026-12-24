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
const LEMBO_F = RUM + `varying vec3 vN;varying vec2 vM;varying vec4 vE;uniform vec3 uC;uniform float uS,uU,uP;
float piega(vec2 p){return .7*abs(2.*n(vec2(p.x*.8+p.y*.6,p.y*.8-p.x*.6)*vec2(.0052,.013)+uS)-1.)+.3*abs(2.*n(vec2(p.x*.55-p.y*.83,p.x*.83+p.y*.55)*vec2(.011,.026)+uS*1.7)-1.);}
void main(){vec2 q=vM/uU;
 float t=min(vE.x,vE.y)/uU-(.4+4.2*n(vec2(q.x*.09,uS))+2.2*n(vec2(q.x*.47,uS+7.)));
 float f=min(vE.z,vE.w)/uU-(3.+15.*n(vec2(q.y*.055,uS+3.))+6.*n(vec2(q.y*.31,uS+5.)));
 float e=min(t,f),a=smoothstep(-.45,.55,e);if(a<.02)discard;
 vec3 N=normalize(vN);bool fronte=N.z>0.;if(!fronte)N=-N;
 vec2 g=vec2(piega(q+vec2(2.,0.))-piega(q-vec2(2.,0.)),piega(q+vec2(0.,2.))-piega(q-vec2(0.,2.)))/4.;
 N=normalize(N+vec3(-g*uP,0.));
 float l=dot(N,normalize(vec3(-.42,-.58,.7))),lit=clamp(.46+.77*l,.44,1.16);
 float gr=h(floor(vM*1.6)),fi=.55*n(vec2(q.x*.05+q.y*.03,q.y*.8+uS))+.45*n(q*.42);
 vec3 carta=vec3(.937,.910,.886)*(.9+.13*fi+.05*(gr-.5));
 carta=mix(carta,uC,.08*smoothstep(.42,.85,n(q*.011+uS))+.015);
 vec3 col=fronte?uC*(.93+.12*(gr-.5)+.06*fi):carta;
 float lab=1.-smoothstep(1.2,2.4+8.*n(vec2(q.x*.07+q.y*.07,uS+11.)),e);
 col=mix(col,vec3(.985,.972,.952)*(.9+.14*n(q*.7)),lab*.92);
 col*=lit;col*=mix(vec3(1.),vec3(1.06,.975,.95),clamp((1.-lit)*1.5,0.,1.));gl_FragColor=vec4(col*a,a);}`;
const OMBRA_V = `precision highp float;attribute vec2 aP;attribute vec4 aE;varying vec4 vE;uniform vec2 uR;void main(){vE=aE;gl_Position=vec4(aP.x/uR.x*2.-1.,1.-aP.y/uR.y*2.,0.,1.);}`;
const OMBRA_F = `precision highp float;varying vec4 vE;uniform float uK;void main(){float b=vE.w,a=uK*smoothstep(-b,b,vE.x)*smoothstep(-b,b,vE.y)*vE.z;gl_FragColor=vec4(0.,0.,0.,a);}`;
const BORDO_V = `precision highp float;attribute vec2 aP;attribute vec4 aE;attribute float aH;varying vec4 vE;varying float vH;uniform vec2 uR;void main(){vE=aE;vH=aH;gl_Position=vec4(aP.x/uR.x*2.-1.,1.-aP.y/uR.y*2.,0.,1.);}`;
const BORDO_F = RUM + `varying vec4 vE;varying float vH;uniform float uU;
void main(){float q=vE.y/uU,D=vE.x/uU,s=vE.z,H=vH/uU,sot=smoothstep(0.,16.,H);
 float gro=n(vec2(q*.017,s)),med=n(vec2(q*.08,s+3.)),fin=n(vec2(q*.45,s+6.));
 float den=-(1.4+44.*gro*gro*gro*med+7.*med*fin),fuo=.5+2.6*fin*med+1.8*n(vec2(q*1.6,s+9.))+6.*smoothstep(.74,.97,n(vec2(q*.6+D*.25,s+12.)));
 den=max(den,-H*.55-.2);fuo*=.25+.75*sot;
 float bi=smoothstep(den-.4,den+.8,D)*(1.-smoothstep(fuo-.5,fuo+.6,D));
 vec3 c=vec3(.972,.955,.932)*(.8+.16*n(vec2(q*.34,D*.9+s))+.1*n(vec2(q*1.3,D*1.7)));c*=mix(.8,1.,smoothstep(den,den+3.5,D));
 float o=max(0.,D-1.),om=vE.w>0.?.62*exp(-o/9.)+.2*exp(-o/26.):.34*exp(-o/4.5)+.1*exp(-o/15.);om*=step(0.,D)*(1.-smoothstep(30.,45.,D))*sot;
 gl_FragColor=vec4(c*bi,bi+(1.-bi)*om);}`;

export function creaCarta(tela, { dprMax = 2 } = {}) {
  const gl = tela.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, stencil: false }); if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const prog = (v, f, at) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); at.forEach((a, i) => gl.bindAttribLocation(p, i, a[0])); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, N = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < N; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p, u, at, passo: at.reduce((a, b) => a + b[1], 0) * 4, buf: gl.createBuffer() }; };
  let L, O, B, idx, W = 0, H = 0, d = 1, viva = true;
  const C = 64, R = 10, FL = 12, lembo = new Float32Array((C + 1) * (R + 1) * FL), OC = 12, OR = 5, ombra = new Float32Array((OC + 1) * (OR + 1) * 6), bordi = new Float32Array(2400 * 6 * 7);
  const griglia = (c, r) => { const I = []; for (let i = 0; i < c; i++) for (let j = 0; j < r; j++) { const a = i * (r + 1) + j, b = a + r + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } return new Uint16Array(I); };
  const IL = griglia(C, R), IO = griglia(OC, OR);
  function prepara() {
    L = prog(LEMBO_V, LEMBO_F, [['aP', 3], ['aN', 3], ['aM', 2], ['aE', 4]]); O = prog(OMBRA_V, OMBRA_F, [['aP', 2], ['aE', 4]]); B = prog(BORDO_V, BORDO_F, [['aP', 2], ['aE', 4], ['aH', 1]]);
    idx = { l: gl.createBuffer(), o: gl.createBuffer() }; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx.l); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, IL, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx.o); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, IO, gl.STATIC_DRAW);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0); gl.disable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL);
  }
  prepara(); tela.addEventListener('webglcontextlost', (e) => { e.preventDefault(); viva = false; }); tela.addEventListener('webglcontextrestored', () => { prepara(); viva = true; });
  const usa = (P, dati, n) => { gl.useProgram(P.p); gl.bindBuffer(gl.ARRAY_BUFFER, P.buf); gl.bufferData(gl.ARRAY_BUFFER, dati.subarray(0, n), gl.DYNAMIC_DRAW); let o = 0; P.at.forEach((a, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, a[1], gl.FLOAT, false, P.passo, o); o += a[1] * 4; }); for (let i = P.at.length; i < 4; i++) gl.disableVertexAttribArray(i); gl.uniform2f(P.u.uR, W, H); };

  // il profilo del foglio lungo la striscia: si alza dal muro, si ribalta, la punta si arriccia
  const prof = { d: new Float32Array(C + 1), X: new Float32Array(C + 1), Z: new Float32Array(C + 1), t: new Float32Array(C + 1) };
  function profilo(s, T, tempo, lung) {
    // si stacca stretto (R1), sale verso chi guarda, si apre in un arco largo e in punta si riarriccia: verso < 0 mostra la stampa, verso > 0 rotola sotto
    const u = T.u, R1 = s.lingua ? cl(s.h * .3, 5 * u, 14 * u) : cl(s.h * .15, 13 * u, 34 * u) * mix(.8, 1.2, s.r), tha = mix(1.95, 2.45, s.q), thb = mix(2.95, 3.5, s.r), dA = tha * R1, l1 = (s.lingua ? s.h * 2.4 : mix(1.05, 2.1, s.r) * s.h + 90 * u) * mix(.5, 1, li(s.k * 2.2)), verso = s.q < .6 ? -1 : 1, giro = verso < 0 ? mix(1.5, 2.5, s.r) : 2.4, R2 = (s.lingua ? s.h * .5 : cl(s.h * .3, 24 * u, 70 * u)) * mix(.8, 1.2, s.q), tot = Math.min(lung, dA + l1 + giro * R2);
    let x = 0, z = 0, th = 0, d0 = 0; prof.d[0] = prof.X[0] = prof.Z[0] = prof.t[0] = 0;
    for (let i = 1; i <= C; i++) {
      const v = i / C, dd = tot * (.4 * v + .6 * v * v), ds = dd - d0, m = d0 + ds / 2; d0 = dd;
      const k = m < dA ? 1 / R1 : m < dA + l1 ? (thb - tha) / l1 : verso / (R2 * (1 - .3 * (m - dA - l1) / (giro * R2)));
      const th2 = th + k * ds, on = m > dA ? .13 * Math.sin((m - dA) / (s.h * .34 + 30 * u) + s.seme + s.k * 8 + tempo * 5) * li((m - dA) / (120 * u)) : 0, tm = (th + th2) / 2 + on; th = th2;
      x += Math.cos(tm) * ds; z += Math.sin(tm) * ds; if (z < 2) z = 2; prof.d[i] = dd; prof.X[i] = x; prof.Z[i] = z; prof.t[i] = tm;
    }
    return { tot, R1 };
  }
  const val = (T, c, x) => { const f = cl((x + T.m) / T.dx, 0, T.M - .001), i = f | 0; return mix(c[i], c[i + 1], f - i); };
  function striscia(T, s, tempo, col) {
    const ca = Math.cos(s.inc), sa = Math.sin(s.inc), nx = -s.dir * ca, ny = s.dir * sa, ax = sa, ay = ca, lung = (s.dir > 0 ? s.F - s.da : s.a - s.F); if (lung < 3) return; const { tot, R1 } = profilo(s, T, tempo, lung);
    let o = 0; const su0 = val(T, s.su, s.F), giu0 = val(T, s.giu, s.F), alto = giu0 - su0;
    for (let i = 0; i <= C; i++) {
      const D = prof.d[i], X = prof.X[i], Z = prof.Z[i], ct = Math.cos(prof.t[i]), st = Math.sin(prof.t[i]);
      for (let j = 0; j <= R; j++) {
        const v = j / R; let t = (mix(su0, giu0, v) - s.yc) / ay, mx = 0, my = 0, a = 0, b = 0;
        for (let q = 0; q < 2; q++) { mx = s.F + nx * D + ax * t; my = s.yc + ny * D + ay * t; a = val(T, s.su, mx); b = val(T, s.giu, mx); t += (mix(a, b, v) - my) / ay; }
        mx = s.F + nx * D + ax * t; const dF = (Math.sin(v * 4.1 + s.seme) * .6 + Math.sin(v * 9.7 + s.seme * 2.3) * .4) * Math.min(R1 * .8, 13 * T.u), e = (b - a) * v, gobba = Math.sin(v * 3.1416) * Math.min(Z * .1, 10 * T.u);                 // il centro della striscia si gonfia un poco
        lembo[o++] = s.F + dF + ax * t + nx * X; lembo[o++] = s.yc + ay * t + ny * X; lembo[o++] = Z + gobba;
        lembo[o++] = -nx * st; lembo[o++] = -ny * st - (v - .5) * -.34 * -ct; lembo[o++] = ct;
        lembo[o++] = mx; lembo[o++] = my; lembo[o++] = e; lembo[o++] = b - a - e; lembo[o++] = (s.dir > 0 ? mx - s.da : s.a - mx); lembo[o++] = tot - D + .01;
      }
    }
    // ombra: l'impronta del ricciolo, spostata dalla luce in alto a sinistra e più morbida dove il foglio è alto
    let x0 = 0, x1 = 0; for (let i = 0; i <= C; i++) { x0 = Math.min(x0, -prof.X[i]); x1 = Math.max(x1, -prof.X[i]); } const zs = new Float32Array(OC + 1), mar = 60 * T.u; for (let i = 0; i <= C; i++) { const k = cl(Math.round((-prof.X[i] - x0) / (x1 - x0 + .01) * (OC - 2)) + 1, 0, OC); zs[k] = Math.max(zs[k], prof.Z[i]); } for (let i = 1; i < OC; i++) if (!zs[i]) zs[i] = zs[i - 1]; zs[0] = zs[1]; zs[OC] = zs[OC - 1]; for (let k = 0; k < 2; k++) for (let i = 1; i < OC; i++) zs[i] = (zs[i - 1] + zs[i] * 2 + zs[i + 1]) / 4; let q = 0;
    for (let i = 0; i <= OC; i++) { const X = i === 0 ? x0 - mar : i === OC ? x1 + mar : mix(x0, x1, (i - 1) / (OC - 2)), z = zs[i], b = 9 * T.u + z * .3; for (let j = 0; j <= OR; j++) { const t = j === 0 ? su0 - mar : j === OR ? giu0 + mar : mix(su0, giu0, (j - 1) / (OR - 2)), tt = (t - s.yc) / ay; ombra[q++] = s.F + ax * tt - nx * X + z * .42 + 3; ombra[q++] = s.yc + ay * tt - ny * X + z * .56 + 5; ombra[q++] = Math.min(X - x0, x1 - X); ombra[q++] = Math.min(t - su0, giu0 - t); ombra[q++] = 1 / (1 + z / (260 * T.u)); ombra[q++] = b; } }
    usa(O, ombra, q); gl.uniform1f(O.u.uK, .58); gl.disable(gl.DEPTH_TEST); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx.o); gl.drawElements(gl.TRIANGLES, IO.length, gl.UNSIGNED_SHORT, 0);
    usa(L, lembo, o); gl.uniform1f(L.u.uD, 1500 * Math.max(T.u, .6)); gl.uniform3fv(L.u.uC, col); gl.uniform1f(L.u.uS, s.seme); gl.uniform1f(L.u.uU, Math.max(T.u, .62)); gl.uniform1f(L.u.uP, 9);
    gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx.l); gl.drawElements(gl.TRIANGLES, IL.length, gl.UNSIGNED_SHORT, 0); gl.disable(gl.DEPTH_TEST);
  }
  function orli(T, E) {
    let o = 0, alt = null; const den = 34 * T.u + 4, fuo = 48 * T.u + 6, v = (j, c, lato, dist, s) => { const x = j * T.dx - T.m; bordi[o++] = x; bordi[o++] = c[j] + lato * dist; bordi[o++] = dist; bordi[o++] = x; bordi[o++] = s; bordi[o++] = lato; bordi[o++] = alt[j]; };
    T.strisce.forEach((s, i) => { if (!i) return; const e = E[i], c = s.su; alt = E.alt[i]; for (let j = 0; j < T.M; j++) { const l = e[j]; if (!l || e[j + 1] !== l || o > bordi.length - 40) continue; v(j, c, l, -den, s.seme); v(j + 1, c, l, -den, s.seme); v(j, c, l, fuo, s.seme); v(j, c, l, fuo, s.seme); v(j + 1, c, l, -den, s.seme); v(j + 1, c, l, fuo, s.seme); } });
    if (!o) return; usa(B, bordi, o); gl.uniform1f(B.u.uU, Math.max(T.u, .62)); gl.drawArrays(gl.TRIANGLES, 0, o / 7);
  }
  // brandelli: due o tre pezzi grandi, a forma di strappo, che cadono girando con il loro tempo; davanti la stampa, dietro la carta
  const pezzi = [], N4 = 7, brano = new Float32Array((N4 + 1) * 2 * FL), IB = griglia(N4, 1); let bIdx = null, tB = 0;
  function cadono(tempo, u) {
    const dt = Math.min(.04, Math.max(0, tempo - tB)); tB = tempo; if (!pezzi.length) return; if (!bIdx || !gl.isBuffer(bIdx)) { bIdx = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bIdx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, IB, gl.STATIC_DRAW); }
    for (let k = pezzi.length - 1; k >= 0; k--) {
      const b = pezzi[k]; b.vy += 2700 * u * dt; b.vx *= 1 - 1.4 * dt; b.vy *= 1 - .9 * dt; b.x += (b.vx + Math.sin(b.ax * 1.3) * 70 * u) * dt; b.y += b.vy * dt; b.ax += b.wx * dt; b.az += b.wz * dt; if (b.y > H + b.l) { pezzi.splice(k, 1); continue; }
      const ca = Math.cos(b.az), sa = Math.sin(b.az), cx = Math.cos(b.ax), sx = Math.sin(b.ax); let o = 0;
      for (let i = 0; i <= N4; i++) { const w = i / N4 - .5, cur = b.cu * w * 2, px = b.l * (Math.sin(cur) / (b.cu * 2)), pz = b.l * ((1 - Math.cos(cur)) / (b.cu * 2)), al = b.h * b.f[i][0]; for (let j = 0; j < 2; j++) { const py = (j - .5) * al + b.h * b.f[i][1], nz = Math.cos(cur), n1 = -Math.sin(cur), Y = py * cx - pz * sx, Z = py * sx + pz * cx, NY = -nz * sx, NZ = nz * cx; brano[o++] = b.x + px * ca - Y * sa; brano[o++] = b.y + px * sa + Y * ca; brano[o++] = Z + 60 * u; brano[o++] = n1 * ca - NY * sa; brano[o++] = n1 * sa + NY * ca; brano[o++] = NZ; brano[o++] = b.s * 90 + w * b.l; brano[o++] = b.s * 40 + py; brano[o++] = j ? al : 0; brano[o++] = j ? 0 : al; brano[o++] = (w + .5) * b.l; brano[o++] = (.5 - w) * b.l; } }
      usa(L, brano, o); gl.uniform1f(L.u.uD, 1500 * u); gl.uniform3fv(L.u.uC, b.col); gl.uniform1f(L.u.uS, b.s); gl.uniform1f(L.u.uU, Math.max(.5, u * .8)); gl.uniform1f(L.u.uP, 6); gl.disable(gl.DEPTH_TEST); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bIdx); gl.drawElements(gl.TRIANGLES, IB.length, gl.UNSIGNED_SHORT, 0);
    }
  }
  return {
    get viva() { return viva; }, get cadono() { return pezzi.length > 0; }, get persa() { return gl.isContextLost(); }, svuota() { pezzi.length = 0; },
    stacca(x, y, dir, u, col) { if (pezzi.length > 3) return; const r = Math.random, f = [...Array(N4 + 1).keys()].map((i) => [Math.max(.06, Math.pow(Math.sin(Math.PI * (i + .35) / (N4 + .7)), .62) * (.62 + .5 * r())), (r() - .5) * .3]); pezzi.push({ x, y, f, vx: dir * (140 + 340 * r()) * u, vy: -(120 + 300 * r()) * u, ax: r() * 6, az: r() * 6, wx: (3 + 4 * r()) * (r() < .5 ? -1 : 1), wz: (r() - .5) * 5, l: (120 + 130 * r()) * u, h: (58 + 52 * r()) * u, cu: .3 + .7 * r(), s: r() * 50, col }); },
    misura(w, h) { W = w; H = h; d = Math.min(devicePixelRatio || 1, dprMax, Math.sqrt(3.4e6 / (w * h))); tela.width = Math.round(w * d); tela.height = Math.round(h * d); },
    pulisci() { if (viva) { gl.viewport(0, 0, tela.width, tela.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); } },
    disegna(T, E, col, tempo) {
      if (!viva) return; gl.viewport(0, 0, tela.width, tela.height); gl.disable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (T) { orli(T, E); (T.ordine || (T.ordine = [...T.strisce].sort((a, b) => a.t0 - b.t0))).forEach((s) => { if (s.k > 0 && s.k < 1) striscia(T, s, tempo, col); }); } cadono(tempo, T ? T.u : Math.min(W, H) / 900);
    },
    distruggi() { gl.getExtension('WEBGL_lose_context')?.loseContext(); }
  };
}
