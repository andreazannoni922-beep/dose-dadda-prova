// strappo.js · lo strappo dell'ultimo manifesto: uno solo, enorme, da bordo a bordo. La carta è quella del muro (../muro/carta.js: piega vera, fibra, ombre); qui c'è solo la forma di questo strappo e chi copre che cosa.
// Quando parte, il manifesto com'è in quel momento diventa una fotografia («foglio»): da lì in poi è carta, e sotto la tela viva è già tutta a colori veri. Una piega attraversa lo schermo da destra a sinistra (prima esce Dadda, poi Dose):
// davanti alla piega c'è ancora la fotografia, dietro ci sono loro. Il lembo chiaro con le parole è un foglio incollato sopra, già strappato da quando entra: qui non si tocca, il manifesto si strappa lungo il suo bordo.
// Senza WebGL per il ricciolo resta il taglio: si vede lo stesso il manifesto che se ne va.
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, li = (t) => { t = lim(t); return t * t * (3 - 2 * t); };
const px = (x, y) => x.toFixed(1) + 'px ' + y.toFixed(1) + 'px';

/** passa per i punti dati senza mai tornare indietro */
function corsa(P) { const n = P.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0])); for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] * .4 : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])); return (t) => { if (t <= P[0][0]) return P[0][1]; if (t >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (t > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], u = (t - P[i][0]) / h, a = 1 - u; return (1 + 2 * u) * a * a * P[i][1] + u * a * a * h * m[i] + u * u * (3 - 2 * u) * P[i + 1][1] - u * u * a * h * m[i + 1]; }; }

/* il bordo del pezzo rosso che resta in alto: lo stesso conto dello shader della stampa (../stampa/stampa.js: caso, onda, bordo), così il foglio si strappa proprio lungo quella linea */
const dado = (i, j) => { const s = (1234567 + Math.imul(((j & 255) * 256 + (i & 255)) * 3 + 1, 0x6D2B79F5)) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return Math.floor(((x ^ (x >>> 14)) >>> 0) / 16777216) / 255; };
const onda = (x, s) => { const i = Math.floor(x), j = Math.floor(s), f = li(x - i), g = li(s - j); return mix(mix(dado(i, j), dado(i + 1, j), f), mix(dado(i, j + 1), dado(i + 1, j + 1), f), g) * 2 - 1; };
const bordo = (x, s) => 7.5 * onda(x / 118, s) + 3.4 * onda(x / 36, s + 31) + 1.9 * onda(x / 10.7, s + 67) + onda(x / 3.6, s + 103);

/**
 * palco = .fi-palco · tela = la tela della stampa · lembo = .fi-lembo, foglia = .fi-carta (la carta del lembo) · aperta() → la striscia tutta aperta { y, apertura, pendenza }: il suo bordo di sopra è quello del pezzo rosso che resta
 * restituisce { fotografa(), posa(q, t), via(), pronta, stato, distruggi }
 */
export function creaStrappo(palco, { tela, lembo, foglia, aperta }) {
  // la forma del ricciolo. dir: -1 da destra a sinistra (la luce della carta viene da sinistra: così la curva va in ombra e si vede tonda) · segno 1: parte l'angolo in basso · tha, thb: di quanto si ribalta · dritto e lungo: quanta carta pende
  const P = { dir: -1, segno: 1, luce: [-.4, 1.25], inc: [.34, .10], raggio: .16, giro: 2.6, pieghe: 7, amp: .12, onda: .3, cono: .22, buio: .66, tha: [2, 2.9], thb: .6, R2: .17, verso: 1, dritto: .16, lungo: 9 };
  const nuova = (c, dopo) => { const e = Object.assign(document.createElement('canvas'), { className: c }); e.setAttribute('aria-hidden', 'true'); dopo.after(e); return e; };
  const foglio = nuova('fi-foglio', tela.parentElement), sopra = nuova('fi-ricciolo', lembo), piccola = document.createElement('canvas'), x2 = foglio.getContext('2d', { alpha: false });
  let carta = null, W = 0, H = 0, u = 1, yb = 0, orlo = [[0, 0], [1, 0]], cresta = [0, 0], F1 = 1, su = 0, giu = 0, q = 0, visto = false, vivo = true, taglia = '', attesa = 0;
  const T = { u: 1, col: [.690, .149, .118], stampa: piccola, lembi: [], gonfio: null, alza: 0, bordi() {} };
  const L = { x: 0, y: 0, nx: -1, ny: 0, ax: 0, ay: 1, ta: 0, tb: 0, lung: 0, seme: 23.7, amp: .05, apre: 1, orlo: [0, 1, 0], mar: 0, luce: [.60, 1.13], pieghe: 3.4, verso: -1, giro: .8, cono: .22, tl: 1, t0: 0, fase: 0, buio: 1, foglio: [1, 1, 0], fin: null, lim: null };
  // il bordo del lembo, dagli stessi punti del CSS
  const alto = (x) => { let i = 1; while (i < orlo.length - 1 && orlo[i][0] < x) i++; const a = orlo[i - 1], b = orlo[i]; return mix(a[1], b[1], lim((x - a[0]) / Math.max(1e-3, b[0] - a[0]))); };
  const cima = (x) => { const k = lim(x / 4, 0, cresta.length - 1.001), i = Math.floor(k); return mix(cresta[i], cresta[i + 1], k - i); }, fascia = () => { const S = aperta(); return S.y - S.apertura / 2; };
  L.lim = (D) => { L.ta = (su - L.y - L.ny * D) / L.ay; L.tb = (giu - L.y - L.ny * D) / L.ay; };
  L.fin = (x, y) => Math.min(yb + alto(x) - y + 9 * F1, y - cima(x) + 13 * F1);          // la carta mangia da sé la larghezza della fibra: qui gliela si ridà, così i due bordi combaciano dove la piega comincia
  // un attimo di resistenza, poi cede e corre via
  const tira = corsa([[0, 0], [.10, .035], [.2, .115], [.45, .42], [.8, .83], [1, 1]]);

  function misura() {
    const w = palco.clientWidth, h = palco.clientHeight; if (w === W && h === H && taglia) return; W = w; H = h; u = T.u = Math.min(W, H) / 900; F1 = Math.max(u, .62); yb = lembo.offsetTop; L.foglio = [W, H, 0];
    sopra.style.maskImage = sopra.style.webkitMaskImage = `linear-gradient(#000 ${yb + 20 * F1}px,transparent ${yb + 62 * F1}px)`;          // l'ombra della piega sulla carta chiara si vede appena
    taglia = getComputedStyle(foglia).clipPath; orlo = [...taglia.matchAll(/([\d.]+)px ([\d.]+)px/g)].map((m) => [+m[1], +m[2]]).filter((p, i, a) => !i || p[0] > a[i - 1][0]); if (orlo.length < 2) orlo = [[0, 0], [W, 0]];
    const S = aperta(), m = lim(W / 900, .62, 1.15); cresta = Array.from({ length: Math.ceil(W / 4) + 2 }, (_, k) => S.y - S.apertura / 2 + S.pendenza * (k * 4 - W / 2) + bordo(k * 4, 13 + S.y / 170) * m); su = Math.min(...cresta) - 16 * F1; giu = yb + Math.max(...orlo.map((p) => p[1])) + 12 * F1;
    carta?.misura(W, H);
  }
  async function accende() { if (carta || !vivo) return; try { const { creaCarta } = await import('../muro/carta.js'); if (!vivo) return; carta = creaCarta(sopra); } catch (e) { console.warn('finale: strappo senza ricciolo', e.message); } if (carta) { carta.misura(W, H); let n = 0; const scalda = () => { if (!vivo || q > 0) return; if (!carta.pronta) { if (n++ < 90) setTimeout(scalda, 60); return; } piega(.4); T.lembi = [L]; piccola.width = piccola.height = 2; carta.scalda(T); T.lembi = []; }; setTimeout(scalda, 120); } }

  /** dove sta la piega: g = quanta strada ha fatto */
  function piega(q) {
    const dir = P.dir, g = tira(q), corto = Math.min(W, H), tel = W < 760, inc = P.segno * mix(P.inc[0], P.inc[1], li(g / .75)), ca = Math.cos(inc), sa = Math.sin(inc), R = L.R1 = corto * P.raggio * (tel ? 1.2 : 1) * mix(.34, 1, li(g / .28)), mezzo = (fascia() + yb) / 2, fuori = Math.abs(Math.tan(inc)) * (H * .5) + R * 1.5 + 30, F = mix(-fuori * .35, W + fuori, g);
    L.nx = -dir * ca; L.ny = sa; L.ax = dir * sa; L.ay = ca; L.luce = P.luce; L.giro = P.giro; L.pieghe = P.pieghe; L.amp = P.amp; L.cono = P.cono; L.buio = P.buio; L.x = dir > 0 ? F : W - F; L.y = mezzo;
    L.verso = P.verso; L.lung = Math.max(0, Math.min(F / ca + 60, W * P.lungo)); L.tha = mix(P.tha[0], P.tha[1], li(g / .3)); L.thb = L.tha + P.thb; L.R2 = corto * P.R2; L.l1 = P.dritto ? corto * P.dritto : Math.max(30 * u, L.lung - L.tha * R - L.giro * L.R2); L.passoOnda = corto * P.onda; L.fase = q * 4; L.tl = yb - fascia(); L.t0 = -L.tl / 2; L.lung += 1;
    return g;
  }
  const bordoX = (y) => L.x + (y - L.y) * L.ax / L.ay;          // dove la piega incontra una certa altezza

  /** la fotografia del manifesto intero, presa dalla tela appena disegnata */
  function fotografa() {
    misura(); if (foglio.width !== tela.width || foglio.height !== tela.height) { foglio.width = tela.width; foglio.height = tela.height; } x2.drawImage(tela, 0, 0);
    const s = Math.min(1, 1400 / Math.max(W, H)); piccola.width = Math.round(W * s); piccola.height = Math.round(H * s); piccola.getContext('2d', { alpha: false }).drawImage(foglio, 0, 0, piccola.width, piccola.height); piccola.v = (piccola.v || 0) + 1; carta?.prepara(T);
  }

  /** q: 0 manifesto intero, 1 strappato via. t in millisecondi */
  function posa(n, t) {
    q = n; const dentro = q > 0 && q < 1; if (dentro !== visto) {
      visto = dentro; clearTimeout(attesa); sopra.style.display = dentro ? 'block' : 'none'; Object.assign(foglio.style, { transition: 'none', opacity: 1 }); if (dentro) foglio.style.display = 'block';
      // finito lo strappo la fotografia non serve più e si libera la memoria. Se il foglio è appena tornato al suo posto, prima sfuma: sotto loro due si sono mossi, e così non fanno un salto
      else { carta?.pulisci(); const via = () => { foglio.style.display = 'none'; foglio.width = foglio.height = 0; }; if (q > 0) via(); else { foglio.style.clipPath = 'none'; foglio.getBoundingClientRect(); Object.assign(foglio.style, { transition: 'opacity .2s linear', opacity: 0 }); attesa = setTimeout(via, 230); } }
    }
    if (!dentro) return;
    misura(); piega(q); const dir = P.dir, a = bordoX(-20), b = bordoX(H + 20), m = 60;
    foglio.style.clipPath = dir > 0 ? `polygon(${px(a - 1.5, -20)},${px(W + m, -20)},${px(W + m, H + 20)},${px(b - 1.5, H + 20)})` : `polygon(${px(a + 1.5, -20)},${px(-m, -20)},${px(-m, H + 20)},${px(b + 1.5, H + 20)})`;
    if (carta?.viva && carta.pronta) { T.lembi = L.lung > 4 ? [L] : []; try { carta.disegna(T, t / 1000); } catch (e) { console.warn('finale: ricciolo spento', e.message); carta = null; } }
  }
  foglio.style.display = sopra.style.display = 'none';
  return { P, fotografa, posa, misura, accende, get q() { return q; }, L, T, stato: () => ({ q: +q.toFixed(3), carta: !!carta?.viva, W, H, yb, punti: orlo.length }), distruggi() { vivo = false; clearTimeout(attesa); carta?.distruggi(); foglio.remove(); sopra.remove(); } };
}
