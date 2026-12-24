// Il muro: manifesti veri (HTML) uno sull'altro. Scorri e quello in alto si strappa a strisce e scopre quello sotto.
// La carta che resta è un solo clip-path; riccioli, fibra e ombre stanno su una tela trasparente ai clic: se la tela non c'è, lo strappo funziona lo stesso.
import { creaCarta } from './carta.js';

const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, li = (t) => t * t * (3 - 2 * t);
const caso = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const h1 = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const spez = (x, s) => { const i = Math.floor(x); return mix(h1(i, s), h1(i + 1, s), x - i) - .5; };             // rumore a spigoli: la carta si strappa a tratti dritti
const onda = (x, s) => { const i = Math.floor(x); return mix(h1(i, s), h1(i + 1, s), li(x - i)) - .5; };

// una curva che passa per i punti dati senza mai tornare indietro: strattoni e resistenze dello strappo
function corsa(P) {
  const n = P.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] * .4 : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return (t) => {
    if (t <= 0) return 0; if (t >= 1) return 1; let i = 0; while (t > P[i + 1][0]) i++;
    const h = P[i + 1][0] - P[i][0], u = (t - P[i][0]) / h, a = 1 - u;
    return cl((1 + 2 * u) * a * a * P[i][1] + u * a * a * h * m[i] + u * u * (3 - 2 * u) * P[i + 1][1] - u * u * a * h * m[i + 1]);
  };
}

/* ── come si strappa un manifesto: strisce, versi, tempi, bordi. Tutto deciso dal numero del manifesto, così è uguale avanti e indietro ── */
export function taglia(W, H, seme) {
  const r = caso(seme * 7919 + 17), tel = W < 760, n = tel ? 6 : 5, dx = tel ? 5 : 8, m = Math.round(W * .13 + 40), M = Math.ceil((W + 2 * m) / dx), u = Math.min(W, H) / 900;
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
  let dir = r() < .5 ? -1 : 1; const strisce = [];
  for (let i = 0; i < n; i++) {
    if (i) dir = r() < .82 ? -dir : dir; const t0 = ordine[i] / (n - 1) * .36 + (ordine[i] ? r() * .05 : 0), dur = mix(.5, .62, r()), a = mix(.13, .24, r()), b = mix(.09, .17, r());
    strisce.push({ su: curve[i], giu: curve[i + 1], dir, t0, t1: Math.min(1, t0 + dur), g: corsa([[0, 0], [a, b], [a + mix(.12, .2, r()), b + mix(.03, .07, r())], [mix(.62, .7, r()), mix(.5, .6, r())], [1, 1]]), inc: (r() < .5 ? -1 : 1) * mix(.1, .3, r()), seme: r() * 100, r: r(), q: r(), da: -m * .36, a: W + m * .5, h: pesi[i] / tot * H });
  }
  const fine = Math.max(...strisce.map((s) => s.t1)); strisce.forEach((s) => { s.t1 = s.t1 / fine; s.t0 = s.t0 / fine; });
  // lingue di carta che restano attaccate un attimo: fette sottili tolte al bordo di una striscia, che si staccano dopo
  const conLingue = []; let lingue = 0;
  strisce.forEach((s, i) => {
    conLingue.push(s); if (i === n - 1) return; const giu = strisce[i + 1], madre = r() < .5 ? s : giu, len = mix(.12, .3, r()) * W + 40, xs = mix(.06, .94, r()) * (W - len), hs = mix(.02, .042, r()) * H, dopo = passa(madre, madre.dir > 0 ? xs + len : xs) + .03;
    if (dopo > .84 || lingue > (tel ? 2 : 3)) return; lingue++; const c = Float32Array.from(s.giu), sp = r() * 900, verso = madre.dir;
    for (let j = 0; j <= M; j++) { const v = (j * dx - m - xs) / len; if (v <= 0 || v >= 1) continue; const k = verso > 0 ? v : 1 - v, tri = k < .3 ? k / .3 : (1 - k) / .7, hh = hs * tri * (1 + spez(v * 9, sp) * .9); c[j] += madre === s ? -hh : hh; }
    const L = { dir: madre.dir, t0: dopo, t1: Math.min(1, dopo + mix(.12, .2, r())), g: (t) => t * t * (2.2 - 1.2 * t), inc: (r() - .5) * .5, seme: r() * 100, r: r(), q: r(), da: xs - 14, a: xs + len + 14, h: hs, lingua: true };
    if (madre === s) { L.su = c; L.giu = s.giu; s.giu = c; } else { L.su = s.giu; L.giu = c; giu.su = c; } conLingue.push(L);
  });
  return { W, H, m, dx, M, u, tel, strisce: conLingue, seme };
}
function passa(s, x) { for (let i = 0; i <= 60; i++) { const f = s.dir > 0 ? mix(s.da, s.a, s.g(i / 60)) : mix(s.a, s.da, s.g(i / 60)); if (s.dir > 0 ? f >= x : f <= x) return mix(s.t0, s.t1, i / 60); } return 1; }

/* dove è arrivato lo strappo di ogni striscia a p (0 attaccato, 1 via tutto) */
export function posa(T, p) {
  for (const s of T.strisce) { const k = cl((p - s.t0) / (s.t1 - s.t0)); s.k = k; s.F = s.dir > 0 ? mix(s.da, s.a, s.g(k)) : mix(s.a, s.da, s.g(k)); s.yc = (val(T, s.su, s.F) + val(T, s.giu, s.F)) / 2; if (s === T.strisce[0]) s.yc = Math.max(s.yc, 0); s.tan = Math.tan(s.inc); }
}
export const val = (T, c, x) => { const f = cl((x + T.m) / T.dx, 0, T.M - .001), i = f | 0; return mix(c[i], c[i + 1], f - i); };
const inizio = (T, s, y) => s.dir > 0 ? (s.k >= 1 ? T.W + T.m : s.F + (y - s.yc) * s.tan) : -T.m, finisce = (T, s, y) => s.dir > 0 ? T.W + T.m : s.k >= 1 ? -T.m : s.F + (y - s.yc) * s.tan;

/* la carta ancora attaccata: un poligono solo, giù per il lato sinistro e su per il destro */
export function poligono(T) {
  const P = [], S = T.strisce, n = S.length, W = T.W, m = T.m, dx = T.dx, passo = 1;
  const metti = (x, y) => P.push(cl(x, -m, W + m).toFixed(1) + 'px ' + y.toFixed(1) + 'px');
  const lungo = (c, x0, x1) => { const v = x1 > x0 ? 1 : -1, lo = Math.min(x0, x1), hi = Math.max(x0, x1), i0 = Math.ceil((lo + m) / dx), i1 = Math.floor((hi + m) / dx); if (v > 0) for (let i = i0; i <= i1; i += passo) metti(i * dx - m, c[cl(i, 0, T.M)]); else for (let i = i1; i >= i0; i -= passo) metti(i * dx - m, c[cl(i, 0, T.M)]); };
  const lato = (f, s, giu) => { const N = s.lingua ? 2 : 7, xm = f(T, s, s.yc), a = val(T, s.su, xm), b = val(T, s.giu, xm), out = []; for (let i = 0; i <= N; i++) { const y = mix(a, b, i / N), x = f(T, s, y); out.push([x + (i && i < N && s.k > 0 && s.k < 1 ? spez(i * 1.7, s.seme) * 16 * T.u : 0), i === 0 ? val(T, s.su, x) : i === N ? val(T, s.giu, x) : y]); } return giu ? out : out.reverse(); };
  for (let i = 0; i < n; i++) { const L = lato(inizio, S[i], true); L.forEach((q) => metti(q[0], q[1])); if (i < n - 1) lungo(S[i].giu, L[L.length - 1][0], lato(inizio, S[i + 1], true)[0][0]); }
  for (let i = n - 1; i >= 0; i--) { const L = lato(finisce, S[i], false); L.forEach((q) => metti(q[0], q[1])); if (i > 0) lungo(S[i].su, L[L.length - 1][0], lato(finisce, S[i - 1], false)[0][0]); }
  return 'polygon(' + P.join(',') + ')';
}
/* per ogni colonna, chi è ancora attaccato sopra e sotto ogni bordo: +1 resta la carta sopra, −1 resta quella sotto */
export function esposti(T) {
  const S = T.strisce, n = S.length, out = T.esp || (T.esp = S.map(() => new Int8Array(T.M + 1))); out.alt = out.alt || S.map(() => new Float32Array(T.M + 1));
  for (let j = 0; j <= T.M; j++) { const x = j * T.dx - T.m; let su = null, prima = 0; for (let i = 0; i < n; i++) { out[i][j] = 0; const s = S[i], alta = s.giu[j] - s.su[j]; if (alta < 1) continue; const y1 = s.su[j], y2 = s.giu[j], a1 = x > inizio(T, s, y1) && x < finisce(T, s, y1), a2 = x > inizio(T, s, y2) && x < finisce(T, s, y2); if (su !== null) { out[i][j] = su === a1 ? 0 : su ? 1 : -1; out.alt[i][j] = su ? prima : alta; } su = a2; prima = alta; } }
  return out;
}

/* ── il muro: chi sta sopra, chi sta sotto, e lo strappo che segue lo scorrimento ── */
export function creaMuro(cont, { fermo = matchMedia('(prefers-reduced-motion: reduce)').matches, passo = .8, sosta = .34, chiude: CHIUDE = 350, scorri = null } = {}) {
  const palco = cont.querySelector('.mu-palco'), M = [...palco.querySelectorAll('.mf')], N = M.length, noto = (id) => M.findIndex((m) => m.id === id || m.contains(document.getElementById(id)));
  const fondo = (m) => m.dataset.fondo || 'rosso', stato = { attivo: 0, sotto: 1, p: 0, q: 0, vivo: !fermo, tela: false };
  if (fermo) { M.forEach((m) => { m.toggleAttribute('data-carta', fondo(m) === 'carta'); m.toggleAttribute('data-rosso', fondo(m) === 'rosso'); }); const o = new IntersectionObserver((es) => es.forEach((e) => e.target.dispatchEvent(new CustomEvent(e.isIntersecting ? 'mf-vista' : 'mf-via')))); M.forEach((m) => o.observe(m)); return { vai: (id) => { const i = noto(id); if (i >= 0) M[i].scrollIntoView({ behavior: 'auto' }); return i >= 0; }, stato: () => ({ ...stato }), distruggi: () => o.disconnect() }; }

  cont.classList.add('mu-vivo'); cont.style.setProperty('--mu-n', N); cont.style.setProperty('--mu-passo', passo); document.documentElement.style.setProperty('--mu-strappo', (passo * (1 - sosta)).toFixed(4));
  const tela = Object.assign(document.createElement('canvas'), { className: 'mu-tela' }); tela.setAttribute('aria-hidden', 'true'); palco.append(tela); let carta = null; try { carta = creaCarta(tela); } catch (e) { console.warn('muro: senza tela', e); } stato.tela = !!carta;
  const rgb = (m) => (getComputedStyle(m).backgroundColor.match(/[\d.]+/g) || [176, 38, 30]).slice(0, 3).map((v) => v / 255);
  let W = 0, H = 0, SU = 0, tagli = {}, pPrima = 0, aPrima = -1, q = 0, y0 = -1, verso = 1, mosso = -1e9, chiusura = null, presa = null, salto = null, raf = 0, t0 = 0, visti = new Set(), vivo = true, pulita = true;
  const taglio = (i) => tagli[i] || (tagli[i] = Object.assign(taglia(W, H, i + 1), { col: rgb(M[i]) }));
  function misura() { const w = palco.clientWidth, h = palco.clientHeight; if (w === W && h === H) return; W = w; H = h; SU = -parseFloat(getComputedStyle(palco).top) || 0; tagli = {}; carta?.misura(W, H); sveglia(); }
  const altezza = () => (cont.offsetHeight - H + SU) / N, leggi = () => cl(-cont.getBoundingClientRect().top / altezza(), 0, N);
  const daY = (y) => { const k = Math.min(N - 1, Math.floor(y)); return k + cl((y - k - sosta) / (1 - sosta)); };

  function mostra(a, b, p) {                                        // a sta sopra e si strappa di p, b sta sotto (b = N: la sezione dopo il muro)
    if (p <= .0004) p = 0; if (p >= .9996) { a = b; b = Math.min(N, a + 1); p = 0; } const chi = new Set(); if (a < N) chi.add(a); if (p > 0 && b < N) chi.add(b);
    M.forEach((m, i) => { const c = i === a ? 'sopra' : i === b ? 'sotto' : ''; if (m.dataset.mu !== c) m.dataset.mu = c; if (i !== a && m.style.clipPath) m.style.clipPath = ''; });
    chi.forEach((i) => { if (!visti.has(i)) M[i].dispatchEvent(new CustomEvent('mf-vista')); }); visti.forEach((i) => { if (!chi.has(i)) M[i].dispatchEvent(new CustomEvent('mf-via')); }); visti = chi;
    if (a < N && p > 0) { const T = taglio(a); posa(T, p); M[a].style.clipPath = poligono(T); if (carta) { if (a === aPrima && p > pPrima) brandelli(T, pPrima, p); carta.disegna(T, esposti(T), T.col, performance.now() / 1000); pulita = false; } } else { if (a < N && M[a].style.clipPath) M[a].style.clipPath = ''; if (carta?.cadono) carta.disegna(null, null, null, performance.now() / 1000); else if (!pulita) { carta?.pulisci(); pulita = true; } } pPrima = p; aPrima = a;
    const cima = p > .5 ? b : a, f = cima < N ? fondo(M[cima]) : ''; if (palco.dataset.cima !== f) { palco.dataset.cima = f; palco.toggleAttribute('data-carta', f === 'carta'); palco.toggleAttribute('data-rosso', f === 'rosso'); const R = document.documentElement; R.style.backgroundColor = getComputedStyle(cima < N ? M[cima] : cont.nextElementSibling?.firstElementChild || R).backgroundColor; }
    const nome = cima < N ? M[cima].id : ''; if (stato.cima !== nome) { stato.cima = nome; document.documentElement.dataset.mf = nome; dispatchEvent(new CustomEvent('mf-cambia', { detail: { id: nome || null, fondo: f } })); }
    if (p === 0 && a < N && b < N && M[b].dataset.pronto !== '1') { M[b].dataset.pronto = '1'; M[b].dispatchEvent(new CustomEvent('mf-pronto')); }
    if (p === 0 && a < N && !tagli[a]) setTimeout(() => { if (vivo && W && !tagli[a]) scalda(a); }, 120);
    stato.attivo = Math.min(a, N); stato.sotto = b; stato.p = p; cont.classList.toggle('mu-finito', a >= N);
  }
  // il taglio del prossimo strappo si prepara a pagina ferma; la prima volta si fa anche un disegno a vuoto, così la scheda video è già pronta
  let caldo = false; function scalda(a) { const T = taglio(a); if (caldo || !carta || !pulita) return; caldo = true; posa(T, .5); poligono(T); carta.stacca(-900, 0, 1, T.u, T.col); carta.disegna(T, esposti(T), T.col, 0); carta.svuota(); carta.pulisci(); }
  // qualche pezzo si stacca del tutto e cade: solo andando avanti, solo dalle strisce grandi
  function brandelli(T, p0, p1) { T.strisce.forEach((s) => { if (s.lingua || s.q < .5) return; const c = s.t0 + (s.t1 - s.t0) * (.4 + s.r * .3); if (p0 < c && p1 >= c && s.F > 0 && s.F < W) carta.stacca(s.F, s.yc + (s.r - .5) * s.h * .5, s.dir, T.u, T.col); }); }
  const est = (t) => 1 - Math.pow(1 - t, 3);
  function giro(t) {
    raf = 0; if (!vivo) return; const dt = Math.min(50, t - t0 || 16); t0 = t; const y = leggi(), g = daY(y);
    if (Math.abs(y - y0) > .0002) { if (y0 >= 0) { verso = y > y0 ? 1 : -1; mosso = t; } y0 = y; }
    if (!salto && Math.abs(g - q) > 1.35) salto = { da: Math.round(q), a: Math.round(g), t: t };
    let ancora = true;
    if (salto) { const s = cl((t - salto.t) / 640), k = s * s * (3 - 2 * s); if (salto.a > salto.da) mostra(salto.da, salto.a, k); else mostra(salto.a, salto.da, 1 - k); if (s >= 1) { q = salto.a; salto = null; presa = null; mosso = t; } }
    else {
      const f = g - Math.floor(g), mezzo = f > .001 && f < .999; let meta = g;
      if (t - mosso < 130) { chiusura = null; if (presa) { if (verso === presa.v && (presa.v > 0 ? g < presa.a : g > presa.a)) meta = presa.a; else presa = null; } }
      else if (mezzo) { if (!presa) { const k = Math.floor(g), a = verso > 0 ? (f > .16 ? k + 1 : k) : (f < .84 ? k : k + 1); presa = { a, v: a > g ? 1 : -1 }; chiusura = { da: q, a, t }; } meta = presa.a; } else presa = null;
      if (chiusura) { const s = cl((t - chiusura.t) / CHIUDE); q = mix(chiusura.da, chiusura.a, est(s)); if (s >= 1) { q = chiusura.a; chiusura = null; } } else { q += (meta - q) * (1 - Math.exp(-dt / 70)); if (Math.abs(meta - q) < .0008) q = meta; }
      const k = Math.min(N, Math.floor(q)); mostra(k, k + 1, q - k); stato.q = q; ancora = !!chiusura || Math.abs(meta - q) > 0 || t - mosso < 200 || (mezzo && !presa) || !!carta?.cadono;
    }
    if (ancora) sveglia();
  }
  function sveglia() { if (!raf && vivo) raf = requestAnimationFrame(giro); }
  function vai(id) { const i = noto(id); if (i < 0) return false; const y = scrollY + cont.getBoundingClientRect().top + altezza() * (i + (i ? .04 : 0)); if (Math.round(q) !== i) salto = { da: Math.round(q), a: i, t: performance.now() }; (scorri || ((v) => scrollTo({ top: v, behavior: 'instant' })))(y); sveglia(); return true; }
  const alFuoco = (e) => { const m = e.target.closest('.mf'); if (m && m.dataset.mu !== 'sopra') { palco.scrollTop = 0; vai(m.id); } };      // il tasto Tab entra in un manifesto coperto: il muro ci va
  const alClic = (e) => { const a = e.target.closest('a[href^="#"]'), id = a && a.getAttribute('href').slice(1); if (id && noto(id) >= 0 && !e.defaultPrevented) { e.preventDefault(); vai(id); } };
  const oss = new ResizeObserver(misura); oss.observe(palco); addEventListener('scroll', sveglia, { passive: true }); palco.addEventListener('focusin', alFuoco); addEventListener('click', alClic); misura(); y0 = leggi(); q = Math.round(daY(y0)); mostra(q, q + 1, 0); sveglia();
  return { vai, stato: () => ({ ...stato, id: M[stato.attivo]?.id || null }), distruggi() { vivo = false; oss.disconnect(); removeEventListener('scroll', sveglia); removeEventListener('click', alClic); palco.removeEventListener('focusin', alFuoco); carta?.distruggi(); tela.remove(); cont.classList.remove('mu-vivo', 'mu-finito'); document.documentElement.style.backgroundColor = ''; delete document.documentElement.dataset.mf; M.forEach((m) => { m.style.clipPath = ''; delete m.dataset.mu; }); } };
}
