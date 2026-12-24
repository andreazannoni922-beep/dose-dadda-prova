// Il manifesto della data. «28» e «GENNAIO» riempiono sempre il loro spazio, in larghezza e in altezza, senza che le aste orizzontali ingrassino.
// Lettere vere di Schibsted Grotesk 900 (./lettere.js), bordo appena irregolare come l'inchiostro sulla carta. Senza JavaScript restano i tracciati già scritti in pagina.
// Vive: la lettera sotto la mano si allarga e le altre le fanno posto; da sole, ogni tanto, passa un'onda. Ferme se non si vedono e con riduci movimento.
import { LETTERE as L, COPPIE as K } from './lettere.js';
const STRETTE = -62, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
for (const g of Object.values(L)) { const t = []; let p = 0; for (const [a, b] of g.z) { const A = Math.max(0, a), B = Math.min(1000, b); if (A > p) t.push(p, A, 0); t.push(A, B, 1); p = B; } if (p < 1000) t.push(p, 1000, 0); g.t = t; g.s = 0; for (let i = 0; i < t.length; i += 3) if (t[i + 2]) g.s += (t[i + 1] - t[i]) / 1000; }
const h1 = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); }, rum = (x, s) => { const i = Math.floor(x), f = x - i; return h1(i, s) * (1 - f) + h1(i + 1, s) * f - .5; };
export const larga = (w) => [...w].reduce((s, ch, i) => s + L[ch].a + (i < w.length - 1 ? K[w][i] + STRETTE : 0), 0) - L[w[0]].x0 - (L[w.at(-1)].a - L[w.at(-1)].x1);

/* una lettera alta H, larga s volte il disegno: ruvido 0 = il tracciato com'è nel carattere */
export function lettera(ch, s, H, ruvido = 1, seme = 1) {
  const g = L[ch], n = g.n, r = H / (1000 * s), k = r > 1 ? Math.pow(r, .35) : r, f = r > 1 ? (g.s < 1 ? (r - k * g.s) / (1 - g.s) : r) : r, N = (v) => +v.toFixed(1); let j = 0, X = 0, Y = 0, len = 0, out = '';
  const alza = (y) => { if (r <= 1) return y * r; if (y <= 0) return y * k; if (y >= 1000) return 1000 * r + (y - 1000) * k; let o = 0; for (let q = 0; q < g.t.length; q += 3) { const m = g.t[q + 2] ? k : f; if (y <= g.t[q + 1]) return o + (y - g.t[q]) * m; o += (g.t[q + 1] - g.t[q]) * m; } return o; }, gx = (q) => n[q] * s, gy = (q) => alza(n[q]) * s;
  const punto = (x, y, c = 'L') => { len += Math.hypot(x - X, y - Y); X = x; Y = y; const m = (a, b) => (rum(len / 5.5, seme + a) * 1.5 + rum(len / 34, seme + b) * 1.7) * ruvido; out += c + N(x + m(0, 3)) + ' ' + N(y + m(7, 9)); };
  const retta = (x, y) => { const x0 = X, y0 = Y, q = Math.max(1, Math.round(Math.hypot(x - x0, y - y0) / 6)); for (let i = 1; i <= q; i++) punto(x0 + (x - x0) * i / q, y0 + (y - y0) * i / q); };
  const curva = (cx, cy, x, y) => { if (!ruvido) { out += 'Q' + N(cx) + ' ' + N(cy) + ' ' + N(x) + ' ' + N(y); X = x; Y = y; return; } const x0 = X, y0 = Y, q = Math.max(3, Math.round((Math.hypot(cx - x0, cy - y0) + Math.hypot(x - cx, y - cy)) / 6)); for (let i = 1; i <= q; i++) { const t = i / q, u = 1 - t; punto(u * u * x0 + 2 * u * t * cx + t * t * x, u * u * y0 + 2 * u * t * cy + t * t * y); } };
  for (const o of g.o) { if (o === 'M') { len = 0; seme += 13; X = gx(j); Y = gy(j + 1); punto(X, Y, 'M'); j += 2; } else if (o === 'L') { ruvido ? retta(gx(j), gy(j + 1)) : punto(gx(j), gy(j + 1)); j += 2; } else if (o === 'Q') { curva(gx(j), gy(j + 1), gx(j + 2), gy(j + 3)); j += 4; } else if (o === 'q') { curva(gx(j), gy(j + 1), (gx(j) + gx(j + 2)) / 2, (gy(j + 1) + gy(j + 3)) / 2); j += 2; } else out += 'Z'; }
  return out;
}
/* dove sta ogni lettera se si allarga di d[i]: la parola resta larga uguale */
export function posti(w, s, d) {
  const A = [...w].map((ch) => L[ch].a), tot = A.reduce((a, b) => a + b), med = d ? A.reduce((a, v, i) => a + v * d[i], 0) / tot : 0, k0 = 1 + (d ? d[0] - med : 0); let x = -L[w[0]].x0 * s * k0;
  const out = A.map((a, i) => { const k = 1 + (d ? d[i] - med : 0), p = [x, k]; x += (a * k + (i < w.length - 1 ? K[w][i] + STRETTE : 0)) * s; return p; });
  const u = w.length - 1, fine = out[u][0] + L[w[u]].x1 * s * out[u][1], W = larga(w) * s, c = W / fine; return out.map(([a, k]) => [a * c, k * c]);
}

export function creaData(sez, { fermo = matchMedia('(prefers-reduced-motion: reduce)').matches, tendina = false } = {}) {
  const S = [...sez.querySelectorAll('svg[data-parola]')].map((v) => ({ v, w: v.dataset.parola, P: [...v.querySelectorAll('path')], W: 0, H: 0, s: 1, d: null, q: null, vel: null })), fine = new AbortController(), { signal } = fine;
  S.forEach((o) => { o.d = o.P.map(() => 0); o.vel = o.P.map(() => 0); });
  const scrivi = (o) => posti(o.w, o.s, o.d).forEach(([x, k], i) => { const b = o.b?.[i]; let t = `translate(${x.toFixed(2)} 0) scale(${k.toFixed(4)} 1)`; if (b) { const cx = (x + L[o.w[i]].a * o.s * k / 2).toFixed(1), cy = (o.H / 2).toFixed(1); t = `translate(${cx} ${cy}) rotate(${b.giro.toFixed(3)}) scale(${b.k.toFixed(4)}) translate(${-cx} ${-cy}) ` + t; } o.P[i].setAttribute('transform', t); });
  const misura = () => S.forEach((o) => { const W = o.v.clientWidth, H = o.v.clientHeight; if (W < 20 || H < 20 || (W === o.W && H === o.H)) return; o.W = W; o.H = H; o.s = W / larga(o.w); o.v.setAttribute('viewBox', `0 0 ${W} ${H}`); const r = cl(W / 900, .6, 1.25); [...o.w].forEach((ch, i) => o.P[i].setAttribute('d', lettera(ch, o.s, H, r, i * 29 + 1))); scrivi(o); });
  const oss = new ResizeObserver(misura); S.forEach((o) => oss.observe(o.v)); misura();

  // «Salva la data»: le due scelte prendono il posto del link. Si richiudono con Esc, con un tocco fuori, uscendo con il tasto Tab e dopo aver scelto; il fuoco non resta mai su qualcosa di coperto
  // (ad aprirla è il guscio della pagina; con tendina: true la apre lei)
  const cal = sez.querySelector('#cal'), btn = sez.querySelector('#salva'), aperta = (si) => { cal.hidden = !si; btn.setAttribute('aria-expanded', String(si)); }, chiudi = (torna) => { if (!cal || cal.hidden) return; torna ||= cal.contains(document.activeElement); aperta(false); if (torna) btn.focus({ preventScroll: true }); };
  if (tendina && cal && btn) { btn.addEventListener('click', () => { aperta(cal.hidden); if (!cal.hidden) cal.querySelector('a')?.focus({ preventScroll: true }); }, { signal }); cal.addEventListener('focusout', (e) => { if (e.relatedTarget && !cal.contains(e.relatedTarget)) aperta(false); }, { signal }); }
  cal?.addEventListener('click', () => setTimeout(chiudi, 350), { signal });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudi(true); }, { signal }); addEventListener('click', (e) => { if (!e.target.closest?.('#cal,#salva')) chiudi(); }, { signal });
  if (fermo) return { distruggi() { fine.abort(); oss.disconnect(); } };

  let raf = 0, prima = 0, mano = null, onda = -1, sveglio = false, timer = 0, strappo = false;
  const FORZA = .34, giro = (t) => {
    raf = 0; const dt = Math.min(.034, (t - prima) / 1000 || .016); prima = t; let moto = false; if (onda >= 0) { onda += dt / 1.5; if (onda > 1.6) onda = -1; else moto = true; }
    const base = sez.getBoundingClientRect();
    S.forEach((o) => {
      const b = o.v.getBoundingClientRect(), n = o.P.length, ora = posti(o.w, o.s, o.d);
      o.P.forEach((_, i) => {
        const cx = (ora[i][0] + L[o.w[i]].a * o.s * ora[i][1] / 2) / o.W; let m = 0;
        if (mano) { const dx = (mano.x - b.left) / b.width - cx, dy = mano.y < b.top ? b.top - mano.y : mano.y > b.bottom ? mano.y - b.bottom : 0; m = FORZA * Math.exp(-dx * dx * (n > 3 ? 26 : 5)) * Math.exp(-dy / 90); }
        else if (onda >= 0) { const v = (b.left + cx * b.width - base.left) / base.width, q = (onda - v * .9 - (o === S[0] ? 0 : .22)) / .16; m = .2 * Math.exp(-q * q); }
        if (strappo) { o.vel[i] = 0; o.d[i] *= Math.exp(-dt * 26); if (Math.abs(o.d[i]) < .0008) o.d[i] = 0; } else o.vel[i] += ((m - o.d[i]) * 150 - o.vel[i] * 17) * dt; o.d[i] += o.vel[i] * dt; if (Math.abs(o.vel[i]) > .0015 || Math.abs(m - o.d[i]) > .0008) moto = true;
      }); scrivi(o);
    });
    if (moto && sveglio) raf = requestAnimationFrame(giro);
  }, vai = () => { if (!raf && sveglio) { prima = performance.now(); raf = requestAnimationFrame(giro); } };
  const passa = () => { if (sveglio && !mano && !strappo) { onda = 0; vai(); } clearTimeout(timer); timer = setTimeout(passa, 6500); };
  const accendi = () => { if (sveglio) return; sveglio = true; clearTimeout(timer); timer = setTimeout(passa, 900); }, spegni = () => { sveglio = false; mano = null; onda = -1; clearTimeout(timer); }, murata = () => !!sez.closest('.mu-vivo');
  if (matchMedia('(hover:hover)').matches) { sez.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' || strappo) return; mano = { x: e.clientX, y: e.clientY }; vai(); }, { passive: true, signal }); sez.addEventListener('pointerleave', () => { mano = null; vai(); }, { signal }); }
  // nel muro si sveglia quando è il manifesto in vista; fuori dal muro quando entra nello schermo
  sez.addEventListener('mf-vista', accendi, { signal }); sez.addEventListener('mf-via', spegni, { signal });
  // mentre il foglio si stacca le lettere tornano al loro posto e stanno ferme: è carta stampata
  sez.addEventListener('mf-strappo', () => { strappo = true; mano = null; onda = -1; vai(); }, { signal }); sez.addEventListener('mf-intero', () => { strappo = false; }, { signal });
  sez.addEventListener('mf-ritratto', () => S.forEach((o) => { const v = o.d; o.d = o.P.map(() => 0); scrivi(o); o.d = v; }), { signal });
  /* CARATTERI MOBILI. Sotto il manifesto di Space Patty la carta ha solo l'impronta a secco dei caratteri; appena si scopre, i pezzi battono uno dopo l'altro: cadono, schiacciano, l'inchiostro si allarga e la carta sussulta. Meno di un secondo.
     Solo arrivando da sopra, dentro il muro. In ogni altro caso (salto dal menu, ritorno, niente effetti) la data è già stampata */
  const foglio = sez.querySelector('.dt-f'), CADE = .075, COLPI = [[0, .15], [.33, .40, .47, .54, .61, .68, .78]]; let secca = false, vista = !!sez.dataset.mu, dove = '', rafB = 0, t0B = 0, scade = 0;
  const cruda = (p) => { p.classList.remove('dt-cieca'); p.removeAttribute('opacity'); p.removeAttribute('stroke-width'); p.removeAttribute('stroke'); };
  const stampata = () => { clearTimeout(scade); cancelAnimationFrame(rafB); rafB = 0; if (!secca && !S[0].b) return; secca = false; foglio.style.translate = foglio.style.rotate = ''; S.forEach((o) => { o.b = null; o.P.forEach(cruda); scrivi(o); }); };
  const asciutta = () => { if (secca || rafB || vista || !murata()) return; secca = true; S.forEach((o) => o.P.forEach((p) => p.classList.add('dt-cieca'))); };
  const colpo = (now) => {
    const t = (now - t0B) / 1000; let resta = false, y = 0, g = 0;
    S.forEach((o, w) => { const u = cl(o.W / 900, .55, 1.3); o.b = o.P.map((p, i) => {
      const e = t - COLPI[w][i], v = h1(i + w * 9, 5) - .5; p.classList.toggle('dt-cieca', e < 0); if (e < 0) { resta = true; return { k: 1, giro: 0 }; } p.setAttribute('stroke', '#0e0b0a');
      if (e < CADE) { const q = e / CADE; resta = true; p.setAttribute('opacity', (.55 + .45 * q).toFixed(2)); return { k: 1 + .28 * (1 - q * q), giro: v * 9 * (1 - q) }; }
      const c = e - CADE, a = Math.exp(-c * 17); p.removeAttribute('opacity'); if (!w) { const f = Math.exp(-c * 13); y += 9 * u * f; g += .3 * f * (i % 2 ? -1 : 1); }          // il foglio lo smuovono solo i due numeri, con una spinta che si assesta: niente tremolio, le righe piccole si leggono
      if (c > .26) { p.removeAttribute('stroke-width'); return { k: 1, giro: 0 }; }
      resta = true; p.setAttribute('stroke-width', ((w ? 4 : 8) * u * (c < .05 ? c / .05 : 1 - (c - .05) / .21) ** 1.4).toFixed(2)); return { k: 1 - .035 * a * Math.cos(c * 40), giro: 0 };          // l'inchiostro schizza oltre il bordo e la carta se lo beve
    }); scrivi(o); });
    if (!resta) return stampata(); foglio.style.translate = `0 ${y.toFixed(2)}px`; foglio.style.rotate = `${g.toFixed(3)}deg`; rafB = requestAnimationFrame(colpo);
  };
  const batti = (dopo = 0) => { if (!secca || rafB) return; clearTimeout(scade); scade = setTimeout(stampata, dopo + 1700); t0B = performance.now() + dopo; if (sveglio) { clearTimeout(timer); timer = setTimeout(passa, dopo + 2400); } rafB = requestAnimationFrame(colpo); };
  addEventListener('mf-cambia', (e) => { dove = e.detail.id || ''; if (dove === sez.id) batti(innerWidth > innerHeight ? 370 : 230);          // il tempo che la carta sopra se ne vada
     else if (dove === 'st-patty') asciutta(); else stampata(); }, { signal });
  sez.addEventListener('mf-vista', () => { vista = true; if (secca) scade = setTimeout(batti, 1500); }, { signal }); sez.addEventListener('mf-via', () => { vista = false; stampata(); if (dove === 'st-patty') asciutta(); }, { signal });
  sez.addEventListener('mf-strappo', stampata, { signal }); sez.addEventListener('mf-ritratto', () => { if (rafB) S.forEach((o) => { o.b = null; o.P.forEach(cruda); }); else stampata(); }, { signal, capture: true });          // il ritratto si fa sempre a data stampata; se i caratteri stanno battendo, al giro dopo riprendono da dove erano
  const io = new IntersectionObserver(([e]) => { if (!murata()) e.isIntersecting ? accendi() : spegni(); }, { threshold: .4 }); io.observe(sez); if (murata() && sez.dataset.mu) accendi();
  document.addEventListener('visibilitychange', () => { if (document.hidden) spegni(); else if (!murata() || sez.dataset.mu) accendi(); }, { signal });
  return { onda: () => { onda = 0; accendi(); vai(); }, distruggi() { fine.abort(); oss.disconnect(); io.disconnect(); clearTimeout(timer); clearTimeout(scade); cancelAnimationFrame(raf); cancelAnimationFrame(rafB); } };
}
