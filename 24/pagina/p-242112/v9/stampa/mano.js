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
