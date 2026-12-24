// I modi di strappare un manifesto. Ognuno dice quattro cose: quanta carta resta attaccata (un clip-path solo), quali lembi si piegano, quali bordi mostrano la fibra, che cosa vola via.
// Qui c'è solo la geometria, decisa dal numero del manifesto: è uguale avanti e indietro e senza tela funziona lo stesso. La carta la disegna carta.js.
export const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, li = (t) => { t = cl(t); return t * t * (3 - 2 * t); };
const PI2 = Math.PI * 2, caso = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const h1 = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const spez = (x, s) => { const i = Math.floor(x); return mix(h1(i, s), h1(i + 1, s), x - i) - .5; };             // rumore a spigoli: la carta si strappa a tratti dritti
const onda = (x, s) => { const i = Math.floor(x); return mix(h1(i, s), h1(i + 1, s), li(x - i)) - .5; };
const px = (x, y) => x.toFixed(1) + 'px ' + y.toFixed(1) + 'px', LUCE = [.6, .8];                                  // la luce viene da in alto a sinistra: le ombre vanno di qua

// una curva che passa per i punti dati senza mai tornare indietro: strattoni e resistenze dello strappo
function corsa(P) {
  const n = P.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] * .4 : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return (t) => {
    if (t <= P[0][0]) return P[0][1]; if (t >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (t > P[i + 1][0]) i++;
    const h = P[i + 1][0] - P[i][0], u = (t - P[i][0]) / h, a = 1 - u;
    return (1 + 2 * u) * a * a * P[i][1] + u * a * a * h * m[i] + u * u * (3 - 2 * u) * P[i + 1][1] - u * u * a * h * m[i + 1];
  };
}

/* un lembo è un pezzo di carta che si piega lungo una retta: (x,y) sulla piega, n verso la carta già staccata, a lungo la piega.
   lim(D) dice da dove a dove arriva la carta a distanza D dalla piega; fin(x,y) quanto manca al suo bordo in fondo; il resto è la forma del ricciolo */
const LEMBO = () => ({ x: 0, y: 0, nx: 0, ny: 1, ax: 1, ay: 0, ta: 0, tb: 0, lung: 0, seme: 0, amp: .13, apre: 1, orlo: [1, 1, 1], luce: [.44, 1.16], fin: null });

export function taglia(W, H, seme, tipo = 'strisce', opz = {}) {
  const T = { W, H, seme, tipo, tel: W < 760, u: Math.min(W, H) / 900, su: opz.su || 0, vh: opz.vh || H, p: 0, brandelli() {}, bordi() {}, lembi: [], gonfio: null };
  const r = caso(seme * 7919 + 17), c = opz.centro || [W * .5, T.su + T.vh * .45]; T.cx = c[0]; T.cy = c[1];
  (TIPI[tipo] || strisce)(T, r); return T;
}

/* ── STRISCE: la carta viene via a strisce larghe tutto lo schermo, ognuna col suo verso e il suo momento ── */
function strisce(T, r) {
  const { W, H, tel, u } = T, n = tel ? 6 : 5, dx = tel ? 5 : 8, m = Math.round(W * .13 + 40), M = Math.ceil((W + 2 * m) / dx);
  const val = (c, x) => { const f = cl((x + m) / dx, 0, M - .001), i = f | 0; return mix(c[i], c[i + 1], f - i); };
  const pesi = (tel ? [1.1, .62, 1.35, .8, 1.25, .7] : [1.2, .6, 1.45, .82, 1.1]).map((v) => v * mix(.82, 1.2, r())); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pesi[i], pesi[j]] = [pesi[j], pesi[i]]; }
  const tot = pesi.reduce((a, b) => a + b), amp = cl(H * .021, 10, 22), curve = [new Float32Array(M + 1).fill(-60)]; let y = 0;
  for (let i = 1; i < n; i++) {
    y += pesi[i - 1] / tot * H; const c = new Float32Array(M + 1), s = r() * 900, pend = (r() - .5) * .07;
    for (let j = 0; j <= M; j++) { const x = j * dx - m; c[j] = y + pend * (x - W / 2) + onda(x / (W * .19 + 60), s) * amp * 2.4 + spez(x / 57, s + 5) * amp * .95 + spez(x / 17, s + 9) * amp * .34; }
    curve.push(c);
  }
  curve.push(new Float32Array(M + 1).fill(H + 60));
  // verso, inclinazione del ricciolo, partenza e strattoni di ogni striscia
  const ordine = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ordine[i], ordine[j]] = [ordine[j], ordine[i]]; }
  let dir = r() < .5 ? -1 : 1; const S0 = [];
  for (let i = 0; i < n; i++) {
    if (i) dir = r() < .82 ? -dir : dir; const t0 = ordine[i] / (n - 1) * .36 + (ordine[i] ? r() * .05 : 0), dur = mix(.5, .62, r()), a = mix(.13, .24, r()), b = mix(.09, .17, r());
    S0.push({ su: curve[i], giu: curve[i + 1], dir, t0, t1: Math.min(1, t0 + dur), g: corsa([[0, 0], [a, b], [a + mix(.12, .2, r()), b + mix(.03, .07, r())], [mix(.62, .7, r()), mix(.5, .6, r())], [1, 1]]), inc: (r() < .5 ? -1 : 1) * mix(.1, .3, r()), seme: r() * 100, r: r(), q: r(), da: -m * .36, a: W + m * .5, h: pesi[i] / tot * H });
  }
  const fine = Math.max(...S0.map((s) => s.t1)); S0.forEach((s) => { s.t1 = s.t1 / fine; s.t0 = s.t0 / fine; });
  const passa = (s, x) => { for (let i = 0; i <= 60; i++) { const f = s.dir > 0 ? mix(s.da, s.a, s.g(i / 60)) : mix(s.a, s.da, s.g(i / 60)); if (s.dir > 0 ? f >= x : f <= x) return mix(s.t0, s.t1, i / 60); } return 1; };
  // lingue di carta che restano attaccate un attimo: fette sottili tolte al bordo di una striscia, che si staccano dopo
  const S = []; let lingue = 0;
  S0.forEach((s, i) => {
    S.push(s); if (i === n - 1) return; const giu = S0[i + 1], madre = r() < .5 ? s : giu, len = mix(.12, .3, r()) * W + 40, xs = mix(.06, .94, r()) * (W - len), hs = mix(.02, .042, r()) * H, dopo = passa(madre, madre.dir > 0 ? xs + len : xs) + .03;
    if (dopo > .84 || lingue > (tel ? 2 : 3)) return; lingue++; const c = Float32Array.from(s.giu), sp = r() * 900, verso = madre.dir;
    for (let j = 0; j <= M; j++) { const v = (j * dx - m - xs) / len; if (v <= 0 || v >= 1) continue; const k = verso > 0 ? v : 1 - v, tri = k < .3 ? k / .3 : (1 - k) / .7, hh = hs * tri * (1 + spez(v * 9, sp) * .9); c[j] += madre === s ? -hh : hh; }
    const L = { dir: madre.dir, t0: dopo, t1: Math.min(1, dopo + mix(.12, .2, r())), g: (t) => t * t * (2.2 - 1.2 * t), inc: (r() - .5) * .5, seme: r() * 100, r: r(), q: r(), da: xs - 14, a: xs + len + 14, h: hs, lingua: true };
    if (madre === s) { L.su = c; L.giu = s.giu; s.giu = c; } else { L.su = s.giu; L.giu = c; giu.su = c; } S.push(L);
  });
  const nS = S.length, inizio = (s, y) => s.dir > 0 ? (s.k >= 1 ? W + m : s.F + (y - s.yc) * s.tan) : -m, finisce = (s, y) => s.dir > 0 ? W + m : s.k >= 1 ? -m : s.F + (y - s.yc) * s.tan;
  S.forEach((s) => {
    const ca = Math.cos(s.inc), sa = Math.sin(s.inc), L = s.L = Object.assign(LEMBO(), { nx: -s.dir * ca, ny: s.dir * sa, ax: sa, ay: ca, seme: s.seme, passoOnda: s.h * .34 + 30 * u });
    const trova = (c, y0, D) => { let t = (y0 - L.y) / ca; for (let q = 0; q < 2; q++) t += (val(c, L.x + L.nx * D + sa * t) - (L.y + L.ny * D + ca * t)) / ca; return t; };
    L.lim = (D) => { L.ta = trova(s.su, s.su0, D); L.tb = trova(s.giu, s.giu0, D); }; L.fin = (x) => s.dir > 0 ? x - s.da : s.a - x;
  });
  const inOrdine = [...S].sort((a, b) => a.t0 - b.t0), esp = S.map(() => new Int8Array(M + 1)), alt = S.map(() => new Float32Array(M + 1));
  T.posa = (p) => {
    T.p = p; T.lembi.length = 0;
    for (const s of S) { const k = cl((p - s.t0) / (s.t1 - s.t0)); s.k = k; s.F = s.dir > 0 ? mix(s.da, s.a, cl(s.g(k))) : mix(s.a, s.da, cl(s.g(k))); s.su0 = val(s.su, s.F); s.giu0 = val(s.giu, s.F); s.yc = (s.su0 + s.giu0) / 2; if (s === S[0]) s.yc = Math.max(s.yc, 0); s.tan = Math.tan(s.inc); }
    for (const s of inOrdine) if (s.k > 0 && s.k < 1) {
      // si stacca stretto (R1), sale verso chi guarda, si apre in un arco largo e in punta si riarriccia: verso < 0 mostra la stampa, verso > 0 rotola sotto
      const L = s.L; L.x = s.F; L.y = s.yc; L.lung = s.dir > 0 ? s.F - s.da : s.a - s.F; L.R1 = s.lingua ? cl(s.h * .3, 5 * u, 14 * u) : cl(s.h * .15, 13 * u, 34 * u) * mix(.8, 1.2, s.r); L.tha = mix(1.95, 2.45, s.q); L.thb = mix(2.95, 3.5, s.r);
      L.l1 = (s.lingua ? s.h * 2.4 : mix(1.05, 2.1, s.r) * s.h + 90 * u) * mix(.5, 1, li(s.k * 2.2)); L.verso = s.q < .6 ? -1 : 1; L.giro = L.verso < 0 ? mix(1.5, 2.5, s.r) : 2.4; L.R2 = (s.lingua ? s.h * .5 : cl(s.h * .3, 24 * u, 70 * u)) * mix(.8, 1.2, s.q); L.fase = s.k * 8; T.lembi.push(L);
    }
  };
  /* la carta ancora attaccata: un poligono solo, giù per il lato sinistro e su per il destro */
  T.poligono = () => {
    const P = [], metti = (x, y) => P.push(px(cl(x, -m, W + m), y));
    const lungo = (c, x0, x1) => { const v = x1 > x0 ? 1 : -1, i0 = Math.ceil((Math.min(x0, x1) + m) / dx), i1 = Math.floor((Math.max(x0, x1) + m) / dx); if (v > 0) for (let i = i0; i <= i1; i++) metti(i * dx - m, c[cl(i, 0, M)]); else for (let i = i1; i >= i0; i--) metti(i * dx - m, c[cl(i, 0, M)]); };
    const lato = (f, s, giu) => { const N = s.lingua ? 2 : 7, xm = f(s, s.yc), a = val(s.su, xm), b = val(s.giu, xm), out = []; for (let i = 0; i <= N; i++) { const y = mix(a, b, i / N), x = f(s, y); out.push([x + (i && i < N && s.k > 0 && s.k < 1 ? spez(i * 1.7, s.seme) * 16 * u : 0), i === 0 ? val(s.su, x) : i === N ? val(s.giu, x) : y]); } return giu ? out : out.reverse(); };
    for (let i = 0; i < nS; i++) { const L = lato(inizio, S[i], true); L.forEach((q) => metti(q[0], q[1])); if (i < nS - 1) lungo(S[i].giu, L[L.length - 1][0], lato(inizio, S[i + 1], true)[0][0]); }
    for (let i = nS - 1; i >= 0; i--) { const L = lato(finisce, S[i], false); L.forEach((q) => metti(q[0], q[1])); if (i > 0) lungo(S[i].su, L[L.length - 1][0], lato(finisce, S[i - 1], false)[0][0]); }
    return 'polygon(' + P.join(',') + ')';
  };
  /* la fibra: per ogni colonna, chi è ancora attaccato sopra e sotto ogni bordo (+1 resta la carta sopra, −1 quella sotto) */
  T.bordi = (v) => {
    for (let j = 0; j <= M; j++) { const x = j * dx - m; let su = null, prima = 0; for (let i = 0; i < nS; i++) { esp[i][j] = 0; const s = S[i], alta = s.giu[j] - s.su[j]; if (alta < 1) continue; const y1 = s.su[j], y2 = s.giu[j], a1 = x > inizio(s, y1) && x < finisce(s, y1), a2 = x > inizio(s, y2) && x < finisce(s, y2); if (su !== null) { esp[i][j] = su === a1 ? 0 : su ? 1 : -1; alt[i][j] = su ? prima : alta; } su = a2; prima = alta; } }
    const den = 34 * u + 4, fuo = 48 * u + 6;
    for (let i = 1; i < nS; i++) { const c = S[i].su, e = esp[i], H1 = alt[i], s = S[i].seme, p = (j, l, D) => { const x = j * dx - m; v(x, c[j] + l * D, D, x, s, l, H1[j]); }; for (let j = 0; j < M; j++) { const l = e[j]; if (!l || e[j + 1] !== l) continue; p(j, l, -den); p(j + 1, l, -den); p(j, l, fuo); p(j, l, fuo); p(j + 1, l, -den); p(j + 1, l, fuo); } }
  };
  // qualche pezzo si stacca del tutto e cade: solo andando avanti, solo dalle strisce grandi
  T.brandelli = (p0, p1, stacca) => S.forEach((s) => { if (s.lingua || s.q < .5) return; const c = s.t0 + (s.t1 - s.t0) * (.4 + s.r * .3); if (p0 < c && p1 >= c && s.F > 0 && s.F < W) stacca({ x: s.F, y: s.yc + (s.r - .5) * s.h * .5, dir: s.dir }); });
}

/* ── SFONDA: qualcuno arriva da dietro e buca il manifesto. Crepe a raggi, poi i lembi si aprono a stella e il buco cresce finché la carta non c'è più ── */
function sfonda(T, r) {
  const { W, H, tel, u, cx, cy } = T, n = tel ? 8 : 10, via = r() * PI2;
  const C = [...Array(n)].map((_, i) => { const th = via + (i + (r() - .5) * .6) * PI2 / n, c = Math.cos(th), s = Math.sin(th); return { th, c, s, sm: r() * 900, f: mix(.8, 1.2, r()), t: (r() - .5) * .05, L: mix(.62, 1.35, r()), bordo: Math.min(c > 0 ? (W - cx) / c : c < 0 ? -cx / c : 1e9, s > 0 ? (H - cy) / s : s < 0 ? -cy / s : 1e9), R: 0, RC: 0, A: [0, 0] }; });
  // una crepa va dritta verso il bordo ma a scatti, come fa la carta
  const punto = (c, R, w = 0) => { const o = (spez(R / (72 * u), c.sm) * 34 * u + spez(R / (21 * u), c.sm + 4) * 12 * u) * Math.min(1, R / (90 * u)) + w; return [cx + c.c * R - c.s * o, cy + c.s * R + c.c * o]; };
  const medio = C.reduce((a, c) => a + c.bordo, 0) / n; C.forEach((c) => { c.fin = c.bordo; });
  // alla fine il buco deve contenere tutto lo schermo: si allarga quanto basta perché ogni angolo ci stia dentro
  let serve = 1; [[0, 0], [W, 0], [W, H], [0, H]].forEach(([x, y]) => { for (let i = 0; i < n; i++) { const a = C[i], b = C[(i + 1) % n], ax = a.c * a.fin, ay = a.s * a.fin, bx = b.c * b.fin, by = b.s * b.fin, vx = x - cx, vy = y - cy, det = ax * by - ay * bx, s = (vx * by - vy * bx) / det, t = (ax * vy - ay * vx) / det; if (s >= 0 && t >= 0) serve = Math.max(serve, s + t); } });
  C.forEach((c) => { c.fin = c.fin * serve * 1.04 + 70 * u; }); const tondo = Math.min(W, H) * (tel ? .94 : .98);
  const foro = corsa([[0, 0], [.045, .004], [.085, .085], [.15, .25], [.21, .3], [.3, .322], [.62, .54], [.84, .75], [1, 1]]), crepe = corsa([[0, 0], [.03, .13], [.055, .2], [.085, .235], [.13, .33], [.2, .38], [.5, .5], [1, .6]]);
  const LL = C.map((a, i) => {
    const b = C[(i + 1) % n], L = Object.assign(LEMBO(), { seme: r() * 100, r: r(), q: r(), t: r() * .035, amp: .1, luce: [.6, 1.05] });
    // la carta fra due crepe: un triangolo irregolare con la punta al centro del buco
    L.lim = (D) => { const k = Math.max(0, 1 - D / L.lung), P = punto(a, a.R * k), Q = punto(b, b.R * k); L.ta = (P[0] - L.x) * L.ax + (P[1] - L.y) * L.ay; L.tb = (Q[0] - L.x) * L.ax + (Q[1] - L.y) * L.ay; }; return L;
  });
  const gonfio = { r: 1, k: 0, anello: (v) => { const g = gonfio.r, e = 2.4; for (let i = 0; i < n; i++) { const a = C[i], b = C[(i + 1) % n], q = [[a.A[0], a.A[1]], [b.A[0], b.A[1]], [cx + a.c * g * e, cy + a.s * g * e], [cx + b.c * g * e, cy + b.s * g * e]]; [0, 1, 2, 2, 1, 3].forEach((j) => v(q[j][0], q[j][1], (q[j][0] - cx) / g, (q[j][1] - cy) / g)); } } };
  T.posa = (p) => {
    T.p = p; T.lembi.length = 0; const forma = li((p - .16) / .7), k1 = li((p - .55) / .45);
    C.forEach((c) => { const q = cl(p + c.t * li(p / .1) * (1 - k1)), b = foro(q) * mix(c.f, 1, k1); c.R = b * mix(tondo * 1.12, c.fin, forma); c.RC = Math.max(c.R + (26 + 74 * c.L) * u * li(p / .05) * (1 - k1 * .6), crepe(p) * tondo * c.L * 1.15); c.A = punto(c, c.R); });
    T.gonfio = p < .3 ? gonfio : null; if (T.gonfio) { gonfio.r = mix(.16, .4, li(p / .1)) * Math.min(W, H); gonfio.k = li(p / .04) * (1 - li((p - .1) / .2)); }
    if (C[0].R < 3) return;
    LL.forEach((L, i) => {
      const a = C[i], b = C[(i + 1) % n], dx = b.A[0] - a.A[0], dy = b.A[1] - a.A[1], d = Math.hypot(dx, dy) || 1; L.ax = dx / d; L.ay = dy / d; L.x = (a.A[0] + b.A[0]) / 2; L.y = (a.A[1] + b.A[1]) / 2; L.nx = -L.ay; L.ny = L.ax; let h = (cx - L.x) * L.nx + (cy - L.y) * L.ny; if (h < 0) { L.nx = -L.nx; L.ny = -L.ny; h = -h; }
      if (h < 4) return; const len = L.lung = h, g = Math.min(len, 620 * u); L.apre = mix(.2, 1, li((p - .05 - L.t) / .1)); L.R1 = cl(g * .1, 6 * u, 40 * u) * mix(.85, 1.2, L.r); L.tha = mix(1.75, 2.35, L.q); L.thb = mix(2.6, 3.25, L.r); L.l1 = g * mix(.34, .5, L.r); L.verso = L.q < .62 ? -1 : 1; L.R2 = cl(g * .15, 10 * u, 84 * u); L.giro = L.verso < 0 ? 2.6 : 3.4; L.fase = p * 9; L.passoOnda = g * .3 + 24 * u; T.lembi.push(L);
    });
  };
  T.poligono = () => {
    const e = 3000, P = [px(-e, -e), px(W + e, -e), px(W + e, H + e), px(-e, H + e), px(-e, -e)], Q = [];
    C.forEach((c) => { const l = c.RC - c.R, w = Math.min(9 * u + 2, l * .09 + 1), N = Math.max(2, Math.ceil(l / (13 * u + 4))), giu = []; for (let i = 0; i <= N; i++) { const k = i / N, R = c.R + l * k, g = w * (1 - k) * .5; Q.push(px(...punto(c, R, -g))); giu.push(px(...punto(c, R, g))); } giu.reverse().slice(1).forEach((q) => Q.push(q)); });
    return 'polygon(evenodd,' + P.concat(Q, Q[0]).join(',') + ')';
  };
  // la fibra lungo le crepe che corrono avanti al buco
  T.bordi = (v) => C.forEach((c) => {
    const l = c.RC - c.R; if (l < 4) return; const w = Math.min(9 * u + 2, l * .09 + 1), N = Math.max(3, Math.ceil(l / (13 * u + 4))), den = 16 * u + 3, fuo = 22 * u + 4;
    for (const lato of [-1, 1]) { const nx = c.s * lato, ny = -c.c * lato, lu = nx * LUCE[0] + ny * LUCE[1]; let prima = null; for (let i = 0; i <= N; i++) { const k = i / N, R = c.R - 3 + (l + 3) * k, g = w * (1 - k) * .5, q = punto(c, R, lato * g), h = 7 * (1 - k) * (1 - k) + 1.2, ora = [q[0], q[1], R, h]; if (prima) { const s = (a, D) => v(a[0] + nx * D, a[1] + ny * D, D, a[2], c.sm % 97, lu, a[3]); s(prima, -den); s(ora, -den); s(prima, fuo); s(prima, fuo); s(ora, -den); s(ora, fuo); } prima = ora; } }
  });
  // prima di cedere il manifesto viene spinto verso chi guarda, poi torna giù
  T.spinta = (p) => 1 + (tel ? .045 : .075) * li(p / .085) * (1 - li((p - .1) / .3));
  // i pezzi del centro volano via verso chi guarda
  const quanti = tel ? 2 : 4, volo = [...Array(quanti)].map((_, i) => ({ p: mix(.1, .19, i / quanti), th: via + (i + r() * .7) * PI2 / quanti, v: mix(.8, 1.35, r()), z: mix(900, 2300, r()), l: mix(.6, 1.2, r()) }));
  T.brandelli = (p0, p1, stacca) => volo.forEach((b) => { const c = Math.cos(b.th), s = Math.sin(b.th), R = Math.min(W, H) * .17; if (p0 < b.p && p1 >= b.p) stacca({ x: cx + c * R, y: cy + s * R, vx: c * 1150 * b.v * u, vy: s * 1150 * b.v * u - 320 * u, vz: b.z * u, l: b.l }); });
}

const TIPI = { strisce, sfonda };
