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
  T.cambia = cl(passa(S0[0], S0[0].dir > 0 ? 130 : 20), .2, .94);
  // da che punto dello strappo, in quel posto dello schermo, si vede il manifesto di sotto: lo chiede il muro per il logo, che deve cambiare colore in quel momento
  T.scopre = (x, y) => passa(S0.find((s) => y < val(s.giu, x)) || S0[n - 1], x);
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
    // dove un bordo finisce, o comincia una lingua sottile, l'ombra e la fibra si assottigliano piano: niente tagli netti
    for (let i = 1; i < nS; i++) { const e = esp[i], h = alt[i]; for (let j = 1; j <= M; j++) h[j] = Math.min(h[j], e[j] !== e[j - 1] ? 0 : h[j - 1] + dx * .42); for (let j = M - 1; j >= 0; j--) h[j] = Math.min(h[j], e[j] !== e[j + 1] ? 0 : h[j + 1] + dx * .42); }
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
  T.cambia = .78; T.spinta = (p) => { const z = (tel ? .045 : .075) * li(p / .085) * (1 - li((p - .1) / .3)); return z > .0002 ? `scale(${(1 + z).toFixed(4)})` : ''; };
  // i pezzi del centro volano via verso chi guarda
  const quanti = tel ? 2 : 4, volo = [...Array(quanti)].map((_, i) => ({ p: mix(.1, .19, i / quanti), th: via + (i + r() * .7) * PI2 / quanti, v: mix(.8, 1.35, r()), z: mix(900, 2300, r()), l: mix(.6, 1.2, r()) }));
  T.brandelli = (p0, p1, stacca) => volo.forEach((b) => { const c = Math.cos(b.th), s = Math.sin(b.th), R = Math.min(W, H) * .17; if (p0 < b.p && p1 >= b.p) stacca({ x: cx + c * R, y: cy + s * R, vx: c * 1150 * b.v * u, vy: s * 1150 * b.v * u - 320 * u, vz: b.z * u, l: b.l }); });
}

/* ── MORSI: il manifesto viene mangiato, un morso alla volta, da in alto a destra a in basso a sinistra. Ogni morso è un arco di denti ── */
function morsi(T, r) {
  const { W, H, tel, u } = T, alto = H > W * 1.05;
  // dove finisce ogni morso (in frazioni dello schermo) e da dove arriva la bocca: da fuori, o dal morso di prima. Il primo sta tutto sul bordo destro, più piccolo: è quello che spiega gli altri
  const B = (alto ? [[1, .26, 1.6, .2], [.72, .11, 1, .22], [.23, .16, .72, .11], [.76, .48, 1.6, .46], [.23, .5, .76, .48], [.77, .84, 1.6, .8], [.24, .85, .77, .84]] : [[1, .41, 1.32, .34], [.83, .16, 1, .36], [.84, .78, 1.32, .8], [.52, .28, .83, .16], [.47, .79, .84, .78], [.17, .17, .52, .28], [.14, .7, .47, .79]])
    .map((b, i) => ({ x: (b[0] + (i ? (r() - .5) * .02 : 0)) * W, y: T.su + (b[1] + (r() - .5) * .02) * T.vh, x0: b[2] * W, y0: T.su + b[3] * T.vh, g: [.84, .95, 1, 1, 1, 1.02, 1.05][i], t: [.005, .17, .325, .48, .625, .765, .9][i], k: 0, D: [], sm: r() * 900 }));
  // larghi quanto basta perché alla fine non resti niente
  let R0 = 0; for (let i = 0; i <= 24; i++) for (let j = 0; j <= 24; j++) { let m = 1e9; for (const b of B) m = Math.min(m, Math.hypot(b.x - W * i / 24, b.y - H * j / 24) / b.g); R0 = Math.max(R0, m); }
  B.forEach((b) => { b.R = R0 * b.g * 1.01; const giro = r() * PI2, n = Math.round(PI2 * b.R / (cl(b.R * .215, 20, 92) * 1.7)); let a = 0; const pesi = [...Array(n)].map(() => mix(.8, 1.22, r())), tot = pesi.reduce((x, y) => x + y); pesi.forEach((w) => { const l = w / tot * PI2; b.D.push([giro + a + l / 2, l * b.R / 1.7 * mix(.97, 1.05, r()), mix(-.02, .03, r())]); a += l; }); });
  let archi = [], fatto = -1;
  // il contorno di tutti i morsi insieme: di ogni cerchio restano solo gli archi che nessun altro copre, messi in fila
  function contorno() {
    const C = []; B.forEach((b) => { if (b.k <= 0) return; const s = mix(.3, 1, b.k), x = mix(b.x0, b.x, b.k), y = mix(b.y0, b.y, b.k), R = b.R * s; C.push([x, y, R, b.sm]); b.D.forEach((d, j) => { const q = R * (1 + d[2]); C.push([x + Math.cos(d[0]) * q, y + Math.sin(d[0]) * q, d[1] * s, b.sm + j * 7.7]); }); });
    archi = []; const perInizio = new Map();
    C.forEach((c, i) => {
      const V = []; for (let j = 0; j < C.length; j++) { if (j === i) continue; const e = C[j], dx = e[0] - c[0], dy = e[1] - c[1], d = Math.hypot(dx, dy); if (d >= c[2] + e[2]) continue; if (d + c[2] <= e[2]) return; if (d + e[2] <= c[2]) continue; const f = Math.atan2(dy, dx), h = Math.acos(cl((c[2] * c[2] + d * d - e[2] * e[2]) / (2 * c[2] * d), -1, 1)); let a = f - h; a = ((a % PI2) + PI2) % PI2; V.push([a, a + 2 * h, j]); }
      if (!V.length) { archi.push({ c, i, a: 0, b: PI2, da: -1, a_: -1 }); return; } V.sort((p, q) => p[0] - q[0]);
      // si uniscono i tratti coperti, anche a cavallo dello zero
      const U = []; for (const v of V) { const l = U[U.length - 1]; if (l && v[0] <= l[1]) { if (v[1] > l[1]) { l[1] = v[1]; l[3] = v[2]; } } else U.push([v[0], v[1], v[2], v[2]]); }
      while (U.length > 1 && U[U.length - 1][1] - PI2 >= U[0][0]) { const l = U[U.length - 1], f = U.shift(); if (f[1] + PI2 > l[1]) { l[1] = f[1] + PI2; l[3] = f[3]; } } if (U.length === 1 && U[0][1] - U[0][0] >= PI2) return;
      U.forEach((v, k) => { const w = U[(k + 1) % U.length], b = w[0] + (k + 1 === U.length ? PI2 : 0); if (b - v[1] > .0005) { const A = { c, i, a: v[1], b, da: v[3], a_: w[2] }; archi.push(A); perInizio.set(i * 1000 + v[3], A); } });
    });
    for (const A of archi) { A.poi = A.a_ < 0 ? A : perInizio.get(A.a_ * 1000 + A.i) || null; A.visto = false; A.P = campiona(A); }
  }
  const dentro = (x, y, m) => x > -m && x < W + m && y > -m && y < H + m;
  function campiona(A) {
    const [x, y, R, s] = A.c, len = (A.b - A.a) * R, xm = x + Math.cos((A.a + A.b) / 2) * R, ym = y + Math.sin((A.a + A.b) / 2) * R; A.vede = dentro(xm, ym, len * .6 + 60); const N = Math.max(2, Math.ceil(len / (A.vede ? 7 * u + 3 : 60))), P = [];
    for (let i = 0; i <= N; i++) { const a = mix(A.a, A.b, i / N), q = a * R, w = Math.min(1, Math.min(i, N - i) / N * len / (12 * u)), k = R + w * (spez(q / (23 * u), s) * 4.4 * u + spez(q / (6 * u), s + 3) * 2.2 * u), co = Math.cos(a), si = Math.sin(a); P.push([x + co * k, y + si * k, co, si, q, Math.min(i, N - i) / N * len]); }
    return P;
  }
  T.posa = (p) => { T.p = p; T.lembi.length = 0; B.forEach((b) => { const v = cl((p - b.t) / .09); b.k = v <= 0 ? 0 : 1 - Math.pow(1 - v, 2.4); }); const f = B.map((b) => b.k.toFixed(4)).join(); if (f !== fatto) { fatto = f; contorno(); } };
  T.poligono = () => {
    const e = 3000, P = [px(-e, -e), px(W + e, -e), px(W + e, H + e), px(-e, H + e), px(-e, -e)]; archi.forEach((A) => { A.visto = false; });
    for (const A0 of archi) { if (A0.visto) continue; const Q = []; let A = A0; while (A && !A.visto) { A.visto = true; for (let i = 0; i < A.P.length - (A.poi === A ? 0 : 1); i++) Q.push(px(A.P[i][0], A.P[i][1])); A = A.poi; } if (Q.length > 2) P.push(...Q, Q[0], px(-e, -e)); }
    return 'polygon(evenodd,' + P.join(',') + ')';
  };
  // la fibra: il vuoto sta dentro i cerchi, la carta fuori
  T.bordi = (v) => {
    const den = 34 * Math.max(u, .62), fuo = 46 * u + 6;
    for (const A of archi) {
      if (!A.vede) continue; const s = A.c[3] % 97, S = (a, D) => v(a[0] - a[2] * D, a[1] - a[3] * D, D, a[4], s, -(a[2] * LUCE[0] + a[3] * LUCE[1]), 6 * u + a[5] * .9);
      for (let i = 1; i < A.P.length; i++) { const a = A.P[i - 1], b = A.P[i]; S(a, -den); S(b, -den); S(a, fuo); S(a, fuo); S(b, -den); S(b, fuo); }
      // sulla punta fra due denti l'ombra gira
      const z = A.poi; if (z && z !== A) { const a = A.P[A.P.length - 1], b = z.P[0], f0 = Math.atan2(-a[3], -a[2]); let df = Math.atan2(-b[3], -b[2]) - f0; df = Math.atan2(Math.sin(df), Math.cos(df)); const n = Math.max(1, Math.ceil(Math.abs(df) / .5)); for (let i = 0; i < n; i++) { const t1 = f0 + df * i / n, t2 = f0 + df * (i + 1) / n, q = (t, D) => v(a[0] + Math.cos(t) * D, a[1] + Math.sin(t) * D, D, a[4], s, Math.cos(t) * LUCE[0] + Math.sin(t) * LUCE[1], 6 * u); q(t1, 0); q(t1, fuo); q(t2, fuo); } }
    }
  };
  // la bocca tira: il foglio, fermo a sinistra, le va dietro un attimo e torna a posto
  T.perno = [0, T.su + T.vh * .5]; T.spinta = (p) => { let f = 0; for (const b of B) { const k = (p - b.t) / .15; if (k > 0 && k < 1) f += Math.sin(Math.PI * Math.pow(k, .6)) * (1 - k * .3); } return f > .01 ? `scale(${(1 + f * (alto ? .018 : .012)).toFixed(4)})` : ''; };
  T.chiude = 620; T.alza = 1;
  T.scopre = (x, y) => { for (let i = 1; i < 100; i++) if (B.some((b) => { const v = cl((i / 100 - b.t) / .09), k = 1 - Math.pow(1 - v, 2.4), s = mix(.3, 1, k), X = x - mix(b.x0, b.x, k), Y = y - mix(b.y0, b.y, k), R = b.R * s; return v > 0 && (Math.hypot(X, Y) < R || b.D.some((d) => Math.hypot(X - Math.cos(d[0]) * R * (1 + d[2]), Y - Math.sin(d[0]) * R * (1 + d[2])) < d[1] * s)); })) return i / 100; return 1; };          // dentro un morso, o dentro uno dei suoi denti
  T.cambia = tel ? .5 : T.scopre(W - 110, T.su + 42);          // sul computer il bottone in alto a destra se ne va appena lì sotto arriva la data, che ha il suo
  // a ogni morso si stacca un boccone, che se ne va dalla parte della bocca, e qualche briciola
  const cade = []; B.forEach((b, i) => { const giu = r() < .5 ? 1 : -1; for (let j = 0; j < (tel ? 1 : 2); j++) cade.push({ p: b.t + .03 + j * .012, b, a: (j ? -giu : giu) * mix(.2, .9, r()), v: mix(.75, 1.25, r()), l: j ? mix(.4, .6, r()) : mix(.9, 1.25, r()), q: j ? .75 : .5 }); });
  T.brandelli = (p0, p1, stacca) => cade.forEach((c) => { if (p0 >= c.p || p1 < c.p) return; const { b } = c, f = Math.atan2(b.y0 - b.y, b.x0 - b.x) + c.a, x = b.x - Math.cos(f) * b.R * c.q * .5, y = b.y - Math.sin(f) * b.R * c.q * .5; if (dentro(x, y, 60)) stacca({ x, y, vx: Math.cos(f) * 760 * c.v * u, vy: (Math.sin(f) * 420 * c.v - 420) * u, l: c.l, tozzo: 1 }); });
}

/* ── FOGLIO: la pagina di un calendario a strappo. Una mano prende l'angolo in basso a destra, il foglio si gira tutto intero, si strappa dalla cima e se ne va in alto. Lassù resta un filo di carta, che poi viene via ── */
function foglio(T, r) {
  const { W, H, tel, u, su } = T, m = 60, corto = Math.min(W, H), cima = su + cl(H * .017, 10, 17), dx = tel ? 5 : 8, M = Math.ceil((W + 2 * m) / dx), sm = r() * 900;
  const filo = new Float32Array(M + 1).map((_, j) => { const x = j * dx - m; return cima + onda(x / (150 * u + 30), sm) * 13 * Math.max(u, .6) + spez(x / 31, sm + 5) * 9 * Math.max(u, .6) + spez(x / 9, sm + 9) * 4; });
  const L = Object.assign(LEMBO(), { seme: r() * 100, foglio: [W, H, cima], mar: 90, amp: .045, luce: [.62, 1.14], pieghe: 3.2, verso: -1, giro: .55, cono: .3, orlo: [0, .6, 0], fin: (x, y) => y - cima }), tira = corsa([[0, 0], [.07, .04], [.2, .2], [.45, .54], [.57, .62], [.67, .675], [.85, .89], [1, 1]]);
  // la carta lungo una retta parallela alla piega: quella dentro i quattro lati del foglio
  L.lim = (D) => { let a = -1e6, b = 1e6; const taglio = (o, v, min, max) => { if (Math.abs(v) < 1e-5) return; const s = (min - o) / v, t = (max - o) / v; a = Math.max(a, Math.min(s, t)); b = Math.min(b, Math.max(s, t)); }; taglio(L.x + L.nx * D, L.ax, 0, W); taglio(L.y + L.ny * D, L.ay, su, H); if (b < a) a = b = (a + b) / 2; L.ta = a; L.tb = b; };
  let d = 1e9, xt = 1e9, via = 0;
  T.posa = (p) => {
    T.p = p; const g = tira(p), f = mix(tel ? .74 : .8, tel ? 1.36 : 1.4, li(g / .85)), nx = L.nx = Math.cos(f), ny = L.ny = Math.sin(f), R = L.R1 = corto * (tel ? .15 : .118) * mix(.4, 1, li(g / .3)), max = W * nx + H * ny;
    d = mix(max, su * ny - R * 1.2 - 110 * u, g); L.ax = -ny; L.ay = nx; L.x = nx * d; L.y = ny * d; L.lung = max - d; via = li((p - .86) / .14); xt = (d - cima * ny) / nx;
    L.tha = mix(2.2, 2.55, li(g / .3)); L.thb = L.tha + .38; L.R2 = corto * .3; L.l1 = Math.max(40 * u, L.lung - L.tha * R - L.giro * L.R2); L.passoOnda = corto * .24; L.fase = p * 5; T.lembi = p > 0 && p < 1 ? [L] : [];
  };
  const alto = (j) => filo[cl(j, 0, M)] - via * (cima - su + 44);
  T.poligono = () => {
    const A = [-m, -m], R = [A, [W + m, -m], [W + m, H + m], [-m, H + m]], P = [], s = (q) => q[0] * L.nx + q[1] * L.ny - d - 1.5;
    R.forEach((q, i) => { const z = R[(i + 1) % 4], a = s(q), b = s(z); if (a <= 0) P.push(q); if ((a <= 0) !== (b <= 0)) { const k = a / (a - b); P.push([mix(q[0], z[0], k), mix(q[1], z[1], k)]); } });
    if (xt < W + m) { P.push(A, [W + m, -m]); for (let j = M; j >= 0; j--) { P.push([j * dx - m, alto(j)]); if (j * dx - m < xt - 40) break; } P.push([Math.max(-m, xt - 60), -m]); }
    return 'polygon(' + (P.length > 2 ? P : [A, A, A]).map((q) => px(q[0], q[1])).join(',') + ')';
  };
  // la fibra del filo rimasto in cima, dove il foglio si è già staccato
  T.bordi = (v) => { const den = 26 * u + 5, fuo = 34 * u + 6, p = (j, D) => { const x = j * dx - m; v(x, alto(j) + D, D, x, sm % 97, LUCE[1], Math.max(0, alto(j) - su)); }; for (let j = Math.max(0, Math.floor((xt + m) / dx)); j < M; j++) { p(j, -den); p(j + 1, -den); p(j, fuo); p(j, fuo); p(j + 1, -den); p(j + 1, fuo); } };
  T.chiude = 560; T.cambia = H < 480 ? .785 : .815;
}

/* ── METÀ: due mani tirano dalla cima e il manifesto si apre in due. Lo strappo scende fra le due persone, si ferma sulla stretta di mano, cede: una metà se ne va a sinistra, l'altra a destra ── */
function meta(T, r) {
  const { W, H, tel, u, cx, cy } = T, m = 60, corto = Math.min(W, H), v = Math.max(u, .6), sm = r() * 900, larga = (y) => onda(y / (190 * u + 40), sm) * 30 * v, zero = larga(cy);
  const X = (y) => cx + larga(y) - zero, Xf = (y) => X(y) + spez(y / 41, sm + 5) * 17 * v + spez(y / 12, sm + 9) * 6 * v, ampio = 58 * v;
  // la punta corre, si impunta sulle mani, poi cede e arriva in fondo. Intanto le due metà si aprono in cima e, finito lo strappo, anche in basso
  const punta = corsa([[0, 0], [.03, cy * .04], [.09, cy * .4], [.13, cy * .47], [.21, cy * .9], [.33, cy * .985], [.38, cy * 1.16], [.52, H]]);
  const LATI = [-1, 1].map((s) => {
    const A = s < 0 ? cx : W - cx, mani = Math.min(cy * .56, A * .7), fondo = Math.min(H * .5, A * .94), rit = s < 0 ? 0 : .045, L = Object.assign(LEMBO(), { s, seme: r() * 100, foglio: [W, H, 0], orlo: [0, 1, 0], mar: 3, amp: .045, luce: s < 0 ? [.66, 1.16] : [.6, 1.02], pieghe: 3.2, verso: -1, giro: .5, tl: 1, t0: 0, buio: .78 });
    L.cima = corsa([[0, 0], [.03, mani * .05], [.09, mani * .36], [.13, mani * .43], [.21, mani * .7], [.33, mani], [.52, fondo], [.72 + rit, mix(fondo, A + m, .56) + H * .03], [.955 + rit, A + m + H * .1]]);
    L.basso = corsa([[.52 + rit * .5, 0], [.66 + rit, A * .2], [.8 + rit, A * .56], [.955 + rit, A + m]]);
    // la carta a distanza D dalla piega: dalla cima del foglio fino allo strappo, o al fondo
    L.lim = (D) => { const Px = L.x + L.nx * D, Py = L.y + L.ny * D; L.ta = -Py / L.ay; L.tb = Math.max(L.ta, Math.min((H - Py) / L.ay, (s * (Px - cx) + ampio) / Math.max(1e-4, -s * L.ax))); }; L.fin = (x, y) => s * (x - X(y)); return L;
  });
  let yt = 0;
  T.posa = (p) => {
    T.p = p; T.lembi.length = 0; yt = p >= .52 ? H : punta(p); const x0 = X(0), via = p >= .52; if (p <= 0) return;
    for (const L of LATI) {
      const s = L.s, ap = L.cima(p), bo = via ? L.basso(p) : 0, ax = X(yt) + s * bo - (x0 + s * ap), l = Math.hypot(ax, yt) || 1; L.x = x0 + s * ap; L.y = 0; L.ax = ax / l; L.ay = yt / l; L.nx = -s * L.ay; L.ny = s * L.ax; L.ap = ap; L.bo = bo;
      const g = li(p / .6), R = L.R1 = corto * (tel ? .06 : .04) * mix(.8, 2.1, g); L.lung = (ap + ampio) * L.ay; L.tha = mix(2.05, 2.5, li(p / .35)); L.thb = L.tha + .4; L.R2 = corto * .24; L.l1 = Math.max(20 * u, L.lung - L.tha * R - L.giro * L.R2); L.passoOnda = corto * .24; L.fase = p * 5; L.tl = l; L.cono = mix(-1.2, -.3, li((p - .3) / .5)); L.punta = 1 - li((p - .5) / .2); if (ap > 3) T.lembi.push(L);
    }
  };
  // davanti alla punta corre una fessura sottile
  const crepa = () => Math.min(H + m - yt, 74 * v * li(yt / (60 * v))), N = 9, w = (i) => i ? 4 * v * (1 - i / N) : -2.2;
  T.poligono = () => {
    const [a, b] = LATI, giu = H + m, P = [[-m, -m]], o = (L) => L.x - 2 * L.s / L.ay, su = (L) => [o(L) - L.ax / L.ay * m, -m], piede = (L) => [o(L) + L.ax / L.ay * giu, giu];          // due punti in più: fra la carta e la piega non resta un filo di luce
    if (T.p <= 0) return 'none';
    if (T.p >= .52) P.push(su(a), piede(a), [piede(a)[0], giu + 9], [piede(b)[0], giu + 9], piede(b), su(b)); else { const c = crepa(), Q = []; P.push(su(a)); for (let i = 0; i <= N; i++) { const y = yt + c * i / N, x = Xf(y) * (i ? 1 : 0) + (i ? 0 : X(y)); P.push([x - w(i), y]); Q.push([x + w(i), y]); } P.push(...Q.reverse(), su(b)); }
    P.push([W + m, -m], [W + m, giu + 20], [-m, giu + 20]); return 'polygon(' + P.map((q) => px(q[0], q[1])).join(',') + ')';
  };
  T.bordi = (f) => { if (T.p <= 0 || T.p >= .52) return; const c = crepa(), den = 15 * v, fuo = 20 * v; for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const q = (j, D) => { const y = yt + c * j / N; f((j ? Xf(y) : X(y)) + s * Math.max(0, w(j)) - s * D, y, D, y, sm % 97, -s * LUCE[0], 6 * (1 - j / N) + 1); }; q(i, -den); q(i + 1, -den); q(i, fuo); q(i, fuo); q(i + 1, -den); q(i + 1, fuo); } };
  // quando la stretta cede saltano via due pezzi
  const cade = [-1, 1].map((s) => ({ s, p: .355 + r() * .02, v: mix(.7, 1.2, r()), l: mix(.55, .95, r()) })); T.brandelli = (p0, p1, stacca) => cade.forEach((c) => { if (p0 < c.p && p1 >= c.p) stacca({ x: cx + c.s * 12 * u, y: cy, vx: c.s * 330 * c.v * v, vy: -420 * c.v * v, l: c.l, tozzo: 1 }); });
  T.chiude = 620; T.cambia = .5; T.scopre = () => cl(.26 + .82 * cx / W, .5, .92);          // sul logo passa la metà di sinistra che si piega: ci mette di più se la rottura è lontana
}

const TIPI = { strisce, sfonda, morsi, foglio, meta };
