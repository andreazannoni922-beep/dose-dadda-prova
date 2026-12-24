// mano.js · la striscia strappata segue la mano
// Molla morbida; la pendenza segue la velocità, come se la carta fosse tirata dal punto dove hai il dito; tenendo premuto si apre di più.
// Se nessuno la muove passa da sola, piano, da un'altezza all'altra (occhi, bocche, mani). Mai più stretta di «minimo».
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), dolce = (t) => t * t * (3 - 2 * t);

/**
 * el = dove si ascolta la mano · rif = rispetto a cosa si misura (se la tela sborda dalla sezione, la tela) · campo() → [su, giù, fine] punti tra cui può stare il centro; sotto «fine» (le scritte, i bottoni) la mano non conta e la striscia torna sulle facce · giro() → [[y, secondi, quanto], …] le soste quando va da sola («quanto» allarga lo strappo in quella sosta, di suo 1) · pendenza = un numero o una funzione · apertura() → punti a riposo · morbida = la corsa è corta: invece di fermarsi di colpo ai due capi, la striscia segue la mano sempre meno (più il numero è alto, più è lenta)
 * fino() → fin dove arriva lo strappo, da 0 a 1 (1 = tutta la larghezza): se è meno, il rotolo di carta resta fermo lì
 * restituisce { passo(t, dt, stampa) da chiamare prima di ogni disegno, strappa(), salta(), libera(si) }
 */
export function segueMano(el, { rif = el, campo, giro, apertura, minimo = 90, pendenza = -.022, morbida = 0, fino = () => 1, calma = false, signal } = {}) {
  let W = 1, H = 1, mx = 0, my = 0, dentro = false, preme = false, mossa = -1e9, sosta = 0, tSosta = 0, y = null, vy = 0, ap = 0, va = 0, pe = null, vp = 0, gx = 0, go = 0, al = 0, ingresso = null, ascolta = true;
  const S = { passive: true, signal }, dove = (x, yy) => { const r = rif.getBoundingClientRect(); W = r.width; H = r.height; mx = x - r.left; my = yy - r.top; if (!dentro) gx = mx; dentro = true; mossa = performance.now(); };
  el.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') dove(e.clientX, e.clientY); }, S); el.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') { dentro = preme = false; mossa = performance.now() - 900; } }, S);
  el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' && !e.target.closest('a,button,select')) preme = true; }, S); addEventListener('pointerup', () => { preme = false; }, S);
  const tocco = (e) => { const q = e.touches[0]; if (q) dove(q.clientX, q.clientY); }, via = () => { dentro = preme = false; mossa = performance.now(); };
  el.addEventListener('touchstart', (e) => { tocco(e); preme = !e.target.closest('a,button,select'); }, S); el.addEventListener('touchmove', tocco, S); el.addEventListener('touchend', via, S); el.addEventListener('touchcancel', via, S);
  const molla = (x, v, a, k, c, dt) => { const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; for (let i = 0; i < n; i++) { v += (k * (a - x) - c * v) * h; x += v * h; } return [x, v]; };
  return {
    passo(t, ms, stampa) {
      const s = stampa.striscia, dt = Math.min(.05, ms / 1000), [su, giu, fine = 1e9] = campo(), tutto = fino(), base = Math.max(minimo, apertura()), G = giro(), pende = typeof pendenza === 'function' ? pendenza() : pendenza; pe ??= pende; W = rif.clientWidth; H = rif.clientHeight; if (y === null) { y = G[0][0]; ap = base; tSosta = t; }
      const mano = ascolta && !calma && (dentro || t - mossa < 1500) && !ingresso && my < fine; if (!mano && !calma && !ingresso && t - tSosta > G[sosta % G.length][1] * 1000) { sosta++; tSosta = t; } if (mano) { tSosta = t; sosta = 0; }
      const resp = calma ? 0 : Math.sin(t * .00061) * 3.2 + Math.sin(t * .00107 + 1) * 1.8, m0 = (su + giu) / 2, m1 = Math.max(.5, (giu - su) / 2), meta = (mano && morbida ? m0 + m1 * Math.tanh((my - m0) / (m1 * morbida)) : lim(mano ? my : G[sosta % G.length][0], su, giu)) + resp; [y, vy] = calma ? [meta, 0] : mano ? molla(y, vy, meta, 120, 17, dt) : molla(y, vy, meta, 7, 5.6, dt);
      const tira = lim(vy / 2400, -.15, .15) * lim((mx - W / 2) / (W / 2), -1, 1); [pe, vp] = molla(pe, vp, pende + (mano ? tira : Math.sin(t * .00043) * .007), 85, 13, dt);
      const largo = base * (mano ? 1 : G[sosta % G.length][2] || 1) * (1 + Math.min(.32, Math.abs(vy) / 3600)) + (preme && mano ? H * .26 : 0); [ap, va] = molla(ap, va, largo, 74, 11.5, dt); gx += (mx - gx) * (1 - Math.exp(-dt * 9)); go += ((mano && dentro ? preme ? 34 : morbida ? 20 : 13 : 0) - go) * (1 - Math.exp(-dt * 6)); al += (Math.min(1, Math.abs(vy) / 900 + (preme && mano ? .7 : 0)) - al) * (1 - Math.exp(-dt * 7));
      s.y = y; s.pendenza = pe; s.apertura = Math.max(minimo * .98, ap); s.x = gx; s.gonfia = go; s.alza = al;
      if (ingresso) { const k = (t - (ingresso.da ??= t) - ingresso.attesa) / ingresso.durata; if (k >= 1) { s.avanza = tutto; ap = s.apertura; va = 420; ingresso.fatto?.(); ingresso = null; } else { const e = lim(k); s.avanza = k <= 0 ? 0 : (e < .5 ? 2 * e * e : 1 - (2 - 2 * e) ** 2 / 2) * tutto; s.apertura = Math.max(60, base * (.74 + .26 * dolce(e))); s.alza = 1 - e * .4; ap = s.apertura; } } else s.avanza = tutto;
      stampa.mano(mano && dentro ? mx : -1e4, mano && dentro ? my : -1e4);
    },
    /** l'ingresso: dopo «attesa» la striscia si strappa da sinistra a destra */
    strappa: ({ attesa = 500, durata = 640 } = {}) => new Promise((fatto) => { ingresso = { attesa, durata, fatto }; }), salta() { if (ingresso) { ingresso.fatto?.(); ingresso = null; } }, libera(si) { ascolta = si; }, get y() { return y; }, get ingresso() { return !!ingresso; },
  };
}

/* ── «togli il filtro con la mano»: la carta stampata si strappa dove passi e sotto c'è la scena vera ──
 * Una pianta larga del manifesto (una casella ogni «passo» punti) dice, per ogni casella: quanto è dentro o fuori dal buco (punti, più = dentro), da quando è aperta, quanto è lontana dalle scritte. Il disegno (fibra, lembi, ombre) lo fa lo shader di stampa.js («STRACCI»).
 * tipo: 'striscia' (un rotolo che corre e una coda lunga) · 'giu' (la coda cade in basso, come un manifesto che si scolla) · 'morso' (a bocconi) · 'raggi' (si sfonda e si spacca a stella)
 * larga(W, H) → mezza larghezza dello strappo, in punti · limiti(W, H) → { scena: [x0, y0, x1, y1], veti: [[x0, y0, x1, y1], …] } fin dove c'è la scena e dove non si strappa mai (scritte, bottoni) · brano(b) → un pezzo che si stacca: { x, y, vx, vy, l }
 */
export function creaStracci({ tipo = 'striscia', larga = (W, H) => Math.min(W, H) * .085, limiti = () => ({}), brano = () => {}, seme = 1, bordo = 11, lembo = 30, fibra = 1, margine = 26 } = {}) {
  const LONTANO = 84, ROT = 5, ora = () => performance.now() / 1000, R = new Float32Array(ROT * 8); let W = 0, H = 0, w = 0, h = 0, passo = 7, misure = 1, D = null, V = null, A = null, B = 12, T0 = ora(), t = 0, versione = 0, caldo = 0, segni = [], tratti = [], mano = null, mossa = -9, fatti = 0, copione = null, conta = seme * 17.3, vuoto = true;
  const cas = (n) => { const s = Math.sin(n * 127.1 + seme * 31.7) * 43758.5453; return s - Math.floor(s); }, lisco = (x, s = 0) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return cas(i + s * 57) * (1 - k) + cas(i + 1 + s * 57) * k; };
  const fuori = (r, x, y) => { const dx = Math.max(r[0] - x, x - r[2]), dy = Math.max(r[1] - y, y - r[3]); return dx > 0 || dy > 0 ? Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) : Math.max(dx, dy); };
  function pulisci() { if (D) for (let i = 0; i < D.length; i += 4) { D[i] = -LONTANO; D[i + 1] = -30; D[i + 3] = 1; } segni = []; tratti = []; mano = null; copione = null; fatti = 0; vuoto = true; R.fill(0); T0 = ora(); t = 0; caldo = 0; versione++; }
  function misura(W1, H1) {
    if (W1 !== W || H1 !== H || !D) { W = W1; H = H1; passo = Math.max(5, Math.sqrt(W * H / 26000)); w = Math.ceil(W / passo) + 1; h = Math.ceil(H / passo) + 1; D = new Float32Array(w * h * 4); V = new Float32Array(w * h); pulisci(); } B = Math.max(7, larga(W, H)); misure = lim(Math.min(W, H) / 820, .56, 1.25);
    const L = limiti(W, H), s = L.scena || [0, 0, W, H], q = L.veti || []; for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) { const x = (i + .5) * passo, y = (j + .5) * passo; let v = 999; for (const r of q) v = Math.min(v, fuori(r, x, y)); D[k * 4 + 2] = Math.min(v, 200); const orlo = (lisco(x / 74 + y / 91, 3) - .5) * 16; V[k] = Math.min(-fuori(s, x, y) - bordo * 1.5 + orlo, v - margine + orlo); } versione++;
  }
  const mette = (x0, y0, x1, y1, f) => { const a = Math.max(0, Math.floor((x0 - LONTANO) / passo)), b = Math.min(w - 1, Math.ceil((x1 + LONTANO) / passo)), c = Math.max(0, Math.floor((y0 - LONTANO) / passo)), d = Math.min(h - 1, Math.ceil((y1 + LONTANO) / passo)); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const k = j * w + i, v = Math.min(f((i + .5) * passo, (j + .5) * passo), V[k]), p = D[k * 4]; if (v > p) { D[k * 4] = v; if (p < -16) D[k * 4 + 1] = t; } } vuoto = false; };
  let O = null; const ombra = () => {
    const n = w * h, g = Math.max(1, Math.round(13 * misure / passo)), l = 1 / (2 * g + 1); if (O?.length !== n * 2) O = new Float32Array(n * 2); for (let k = 0; k < n; k++) O[k] = lim(.5 - D[k * 4] / 12);
    for (let giro = 0; giro < 2; giro++) {
      for (let j = 0; j < h; j++) { const o = j * w; let s = 0; for (let i = -g; i <= g; i++) s += O[o + lim(i, 0, w - 1)]; for (let i = 0; i < w; i++) { O[n + o + i] = s * l; s += O[o + Math.min(w - 1, i + g + 1)] - O[o + Math.max(0, i - g)]; } }
      for (let i = 0; i < w; i++) { let s = 0; for (let j = -g; j <= g; j++) s += O[n + lim(j, 0, h - 1) * w + i]; for (let j = 0; j < h; j++) { O[j * w + i] = s * l; s += O[n + Math.min(h - 1, j + g + 1) * w + i] - O[n + Math.max(0, j - g) * w + i]; } }
    } for (let k = 0; k < n; k++) D[k * 4 + 3] = O[k];
  };
  const linea = (s, q) => { const a = s.r0 * q, b = s.r1 * q, dx = s.x1 - s.x0, dy = s.y1 - s.y0, L = dx * dx + dy * dy || 1, m = Math.max(a, b); mette(Math.min(s.x0, s.x1) - m, Math.min(s.y0, s.y1) - m, Math.max(s.x0, s.x1) + m, Math.max(s.y0, s.y1) + m, (x, y) => { const u = lim(((x - s.x0) * dx + (y - s.y0) * dy) / L); return a + (b - a) * u - Math.hypot(x - s.x0 - dx * u, y - s.y0 - dy * u); }); };
  // un boccone: un arco pieno con i segni dei denti; o una stella, per la carta sfondata da dietro
  const raggi = (u, s) => { const i = Math.floor(u) % s.punte, f = u - Math.floor(u), a = cas(i + s.n * 7), b = cas((i + 1) % s.punte + s.n * 7), k = Math.abs(f - .5) * 2; return (a * (1 - f) + b * f) * .55 + .45 * k * k * (f < .5 ? .4 + .6 * a : .4 + .6 * b); };          // punte aguzze, una diversa dall'altra
  const tondo = (s, q) => { const r = s.r0 * q; mette(s.x0 - r * 1.35, s.y0 - r * 1.35, s.x0 + r * 1.35, s.y0 + r * 1.35, (x, y) => { const dx = x - s.x0, dy = (y - s.y0) * (s.piatto || 1), a = Math.atan2(dy, dx), l = Math.hypot(dx, dy); return (s.punte ? r * (.74 + .46 * raggi((a + 3.1416) / 6.2832 * s.punte, s)) : r - r * .11 * Math.abs(Math.sin(a * s.denti + s.n))) - l; }); };
  const segna = (s) => { s.t = t; s.d ||= .26; segni.push(s); caldo = Math.max(caldo, t + 1.3); };

  /* un tratto: la punta che strappa, col suo rotolo di carta. «lungo» è quanta carta ha già tirato via */
  const nuovo = (x, y, r = 1) => { const p = { x, y, ux: x, uy: y, lungo: 0, v: 0, dx: 1, dy: 0, r: 0, largo: r, n: conta++, rot: -1, picco: 0, gia: 0 }; tratti.push(p); return p; };
  const largo = (p) => B * p.largo * Math.min(1, .16 + p.lungo / (B * 1.5)) * (.74 + .52 * lisco(p.lungo / (B * 1.25), p.n)) * (.86 + .34 * Math.min(1, p.v / 2200));
  function tira(p, x, y, dt) {
    const dx = x - p.x, dy = y - p.y, l = Math.hypot(dx, dy); p.x = x; p.y = y; const v = l / Math.max(dt, .001); p.v += (v - p.v) * Math.min(1, dt * 26); p.picco = Math.max(p.picco * Math.exp(-dt * 7), p.v); const sx = x - p.ux, sy = y - p.uy, q = Math.hypot(sx, sy); if (q < Math.min(9, B * .22)) return;
    p.lungo += q; const kk = Math.min(1, q / 26); p.dx += (sx / q - p.dx) * kk; p.dy += (sy / q - p.dy) * kk; const m = Math.hypot(p.dx, p.dy) || 1; p.dx /= m; p.dy /= m;
    if (tipo === 'morso') { const r = B * 1.12 * p.largo * (.8 + .4 * cas(p.n + p.lungo)); if (p.gia === 0 || Math.hypot(x - p.gx, y - p.gy) > r * .92) { boccone(x, y, r, p); p.gx = x; p.gy = y; p.gia++; } }
    else { const r = largo(p); segna({ x0: p.ux, y0: p.uy, r0: p.r || 3, x1: x, y1: y, r1: r }); p.r = r; if (tipo === 'raggi' && p.lungo - p.gia > B * 1.1) { p.gia = p.lungo; const lato = cas(p.n + p.gia) < .5 ? -1 : 1, a = Math.atan2(p.dy, p.dx) + lato * (.7 + .7 * cas(p.gia)), g = B * (1.1 + 1.1 * cas(p.gia + 3)); segna({ x0: x, y0: y, r0: r * .62, x1: x + Math.cos(a) * g, y1: y + Math.sin(a) * g, r1: 2, d: .34 }); } }
    p.ux = x; p.uy = y;
  }
  const boccone = (x, y, r, p) => { segna({ tondo: 1, x0: x, y0: y, r0: r, x1: x, y1: y, denti: 5 + Math.round(3 * cas(conta)), n: conta++, d: .17 }); if (dentro(x, y) > -r * .3) brano({ x, y, vx: (p?.dx || (cas(conta) - .5) * 2) * 260, vy: -120 - 200 * cas(conta + 2), l: lim(r / 62, .5, 1.3) }); };
  const dentro = (x, y) => { const i = Math.floor(x / passo), j = Math.floor(y / passo); return i < 0 || j < 0 || i >= w || j >= h ? -99 : V[j * w + i]; };
  /* la mano si è fermata, o ha girato di colpo: la carta continua a strapparsi per inerzia, sempre più stretta. Più veloce andavi, più va lungo */
  const lascia = (p) => { if (p.via) return; const v = Math.min(p.picco, 4200); p.via = true; p.vx = p.dx * v; p.vy = p.dy * v; p.v0 = Math.max(v, 1); p.r0 = p.largo; p.corsa = v > 260 && tipo !== 'morso'; if (!p.corsa) p.fine = true; };
  function coda(p, dt) {
    const k = Math.exp(-dt * (tipo === 'giu' ? 4.6 : 6)); p.vx *= k; p.vy *= k; if (tipo === 'giu') { p.vy += 2300 * dt * (B / 70); } const g = (lisco(p.lungo / 60, p.n + 9) - .5) * dt * 7, vx = p.vx - p.vy * g, vy = p.vy + p.vx * g; p.vx = vx; p.vy = vy; p.eta = (p.eta || 0) + dt; const v = Math.hypot(vx, vy), f = tipo === 'giu' ? 1 - p.eta / .62 : v / p.v0; p.largo = p.r0 * Math.sqrt(lim(f)); if (f <= .06 || (p.eta > .2 && dentro(p.x, p.y) < -30)) { p.fine = true; return; } tira(p, p.x + vx * dt, p.y + vy * dt, dt);
  }
  /* i rotoli: la carta tolta si arrotola davanti alla punta. Finito lo strappo si stacca e cade */
  const rotoli = []; function rotola(p, dt) {
    if (tipo === 'morso') return; if (!p.q) { if (p.lungo < B * .7) return; const vecchi = rotoli.filter((q) => q.fermo); if (rotoli.length >= ROT) { if (vecchi[0]) vecchi[0].muore = true; return; } p.q = { r: 0, n: p.n * 3.7 % 50 }; rotoli.push(p.q); } const q = p.q; q.x = p.x; q.y = p.y; q.dx = p.dx; q.dy = p.dy; q.giro = p.lungo; q.hw = Math.max(p.r * 1.06, 5); q.meta = Math.min(B * .36, 4 + Math.sqrt(p.lungo) * .62) * Math.min(1, p.r / (B * .55)); if (p.fine || dentro(p.x, p.y) < 4) { q.fermo = q.muore = true; if (!p.fine) p.q = null; }
  }
  function mano1(dt) {
    const m = mano; if (!m) return; if (t - mossa > .11 || m.esce) { if (m.p) { lascia(m.p); m.p = null; } if (m.esce) mano = null; else { m.ax = m.x; m.ay = m.y; } return; } const k = 1 - Math.exp(-dt * 30);
    if (!m.p) { if (Math.hypot(m.x - m.ax, m.y - m.ay) < 12) return; m.p = nuovo(m.ax, m.ay); m.px = m.ax; m.py = m.ay; } const p = m.p; m.px += (m.x - m.px) * k; m.py += (m.y - m.py) * k; const ex = m.px - p.x, ey = m.py - p.y, l = Math.hypot(ex, ey);
    if (l > 5 && p.lungo > B && (ex * p.dx + ey * p.dy) / l < -.15) { lascia(p); m.p = nuovo(p.x, p.y); m.p.lungo = B * .5; return; } tira(p, m.px, m.py, dt);          // la mano torna indietro: quello strappo se ne va per conto suo e ne comincia un altro
  }
  /* da solo: [{ dopo, da: [x, y], a: [x, y], v (punti al secondo), largo, cresce: [quanto, secondi] } oppure { dopo, morde: [x, y], r }] tutto già in punti */
  function recita(dt) { if (!copione) return; for (const c of copione) { if (c.via || t < c.dopo) continue; c.via = true; if (c.morde) { boccone(c.morde[0], c.morde[1], c.r, null); if (c.cresce) segna({ tondo: 1, x0: c.morde[0], y0: c.morde[1], r0: c.r * c.cresce[0], x1: 0, y1: 0, denti: 6, n: conta++, da: 1 / c.cresce[0], d: c.cresce[1], piano: 1 }); } else if (c.sfonda) { segna({ tondo: 1, x0: c.sfonda[0], y0: c.sfonda[1], r0: c.r, x1: 0, y1: 0, punte: c.punte || 11, piatto: c.piatto, n: conta++, da: c.da ?? .1, d: c.dura || .34, piano: c.piano }); if (!c.piano) for (let i = 0; i < 3; i++) brano({ x: c.sfonda[0] + (i - 1) * c.r * .4, y: c.sfonda[1], vx: (i - 1) * 420, vy: -260, l: .8 }); } else { const p = nuovo(c.da[0], c.da[1], c.largo || 1); p.meta = c.a; p.vel = c.v; } } }
  function guida(p, dt) { const dx = p.meta[0] - p.x, dy = p.meta[1] - p.y, l = Math.hypot(dx, dy), v = p.vel * (.35 + .65 * dolce(lim(p.lungo / (B * 2)))); if (l < v * dt * 1.5) { p.meta = null; p.picco = Math.max(p.picco, p.vel * .8); return lascia(p); } const o = (lisco(p.lungo / 95, p.n + 4) - .5) * .7, c = Math.cos(o), s = Math.sin(o); tira(p, p.x + (dx * c - dy * s) / l * v * dt, p.y + (dy * c + dx * s) / l * v * dt, dt); }

  return {
    misura, pulisci, get versione() { return versione; }, get dati() { return D; }, get pianta() { return [w, h, passo]; }, rotoli: R, get bordo() { return bordo * misure; }, get lembo() { return lembo * misure; }, get fibra() { return fibra * misure; }, seme, get tempo() { return t; }, get vuoto() { return vuoto; }, get toccato() { return fatti > 0; },
    /** la mano, in punti della tela */
    muovi(x, y) { if (!D) return; mossa = ora() - T0; fatti++; if (!mano) mano = { x, y, ax: x, ay: y, px: x, py: y, p: null }; mano.x = x; mano.y = y; mano.esce = false; }, lascia() { if (mano) mano.esce = true; },
    daSolo(c) { copione = c && c.map((e) => ({ ...e, dopo: e.dopo + t })); }, basta() { copione = null; segni = segni.filter((s) => !s.piano); },
    /** da chiamare a ogni giro: dice se c'è qualcosa di nuovo da disegnare */
    passo(dt = .016) {
      if (!D) return false; t = ora() - T0; if (t > 24 && !segni.some((s) => !s.piano) && !tratti.length) { for (let i = 1; i < D.length; i += 4) D[i] = Math.max(-30, D[i] - 16); segni.forEach((s) => { s.t -= 16; }); copione?.forEach((c) => { c.dopo -= 16; }); mossa -= 16; caldo -= 16; T0 += 16; t -= 16; versione++; }
      dt = Math.min(dt, .04); recita(dt); mano1(dt); for (const p of tratti) { if (p.via && !p.fine) coda(p, dt); else if (p.meta) guida(p, dt); rotola(p, dt); if (p.fine && p.lungo > B * 1.5) brano({ x: p.x, y: p.y, vx: p.dx * Math.min(700, p.v0 * .3), vy: p.dy * 200 - 160, l: lim(p.lungo / (B * 6), .45, 1.1) }); } tratti = tratti.filter((p) => !p.fine);
      let c = false; for (const s of segni) { const e = t - s.t, k = lim(e / s.d); if (s.piano && !(k >= 1) && e - (s.u || 0) < .07) continue; s.u = e; const da = s.da ?? .34, q = da + (1 - da) * (s.piano ? k : 1 - (1 - k) ** 3); (s.tondo ? tondo : linea)(s, q); c = true; if (k >= 1) s.via = true; } if (c) { segni = segni.filter((s) => !s.via); ombra(); }
      for (let i = rotoli.length - 1; i >= 0; i--) { const q = rotoli[i]; q.r += ((q.muore ? 0 : q.meta) - q.r) * (1 - Math.exp(-dt * 16)); if (q.muore && q.r < .8) rotoli.splice(i, 1); } R.fill(0); rotoli.forEach((q, i) => { R.set([q.x, q.y, q.dx, q.dy, q.hw, q.r, q.giro, q.n], i * 8); }); const muove = rotoli.some((q) => !q.fermo || q.muore || Math.abs(q.r - q.meta) > .1);
      if (c || muove || t < caldo) { versione++; return true; } return false;
    },
  };
}
