// storia.js · i quattro manifesti della loro storia. Le persone le stampa creaStampa (../stampa/stampa.js) sopra i fermi <img>: stessa posizione, decisa dal CSS.
// creaStoria(radice, { muro, base, clip, primi }) → { distruggi }.   muro: true = si accendono e si spengono con gli eventi «mf-vista» e «mf-via»; altrimenti da soli quando si vedono
import { creaStampa } from '../stampa/stampa.js';
const caso = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }, lim = (v) => Math.min(1, Math.max(0, v)), dolce = (t) => t * t * (3 - 2 * t);
/* il bordo strappato delle etichette: lo stesso della striscia dell'apertura (../stampa/stampa.js, «bordo» e «fibra»), con la fibra bianca irregolare, il suo spessore e la grana. Ogni etichetta ha il suo disegno */
const onda = (x, s) => { const i = Math.floor(x), f = dolce(x - i); return (caso(i + s * 57.3) * (1 - f) + caso(i + 1 + s * 57.3) * f) * 2 - 1; };
export const orlo = (x, s) => 7.5 * onda(x / 118, s) + 3.4 * onda(x / 36, s + 31) + 1.9 * onda(x / 10.7, s + 67) + onda(x / 3.6, s + 103);
const fibra = (x, s) => { const q = .5 + .5 * onda(x / 83, s + 139); return 2.4 + 8 * q * q + 2.8 * Math.abs(onda(x / 7.7, s + 151)) + 1.3 * Math.abs(onda(x / 2.1, s + 163)); };
function strappa(e, seme) {
  const L = e.offsetWidth; if (!L) return; const u = innerWidth <= 760 ? .7 : 1, k = Math.min(devicePixelRatio || 1, 2), w = Math.round(L * k), h = Math.round(40 * k); let c = e.querySelector('.st-orlo'); if (c && c.width === w) return;
  const t = document.createElement('canvas'); t.className = 'st-orlo'; t.width = w; t.height = h; t.setAttribute('aria-hidden', 'true'); const x = t.getContext('2d'), I = x.createImageData(w, h), D = I.data; let r = seme * 7919 + 11; const n = () => (r = (r * 16807) % 2147483647) / 2147483647 - .5;
  for (let i = 0; i < w; i++) { const X = i / k / u, y0 = (15 + orlo(X, seme)) * u * k, f = fibra(X, seme) * u * k, riga = n() * .05; for (let j = Math.max(0, Math.floor(y0 - 2)); j < h; j++) { const a = Math.min(1, Math.max(0, j - y0 + n() * 1.6 * k + .5)); if (!a) continue; const d = j - y0 - f + n() * k, p = (j * w + i) * 4; let R = 239, G = 232, B = 226;
    if (d < 0) { const m = (1 + riga + n() * .09) * (.72 + .28 * dolce(lim((j - y0) / (3.4 * k)))); R = 250 * m; G = 246 * m; B = 241 * m; } else { const m = 1 - .16 * Math.exp(-d / (2.2 * k)); R *= m; G *= m; B *= m; }
    D[p] = R; D[p + 1] = G; D[p + 2] = B; D[p + 3] = a * 255; } }
  x.putImageData(I, 0, 0); c?.remove(); e.prepend(t); e.classList.add('st-fib');
}
/* molla: arriva, supera di poco e si ferma */
const molla = (t) => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-5.2 * t) * Math.cos(9.4 * t);

export function creaStoria(radice, { muro = false, qui = new URL('./', import.meta.url).href, clip = new URL('../manifesti/clip/', import.meta.url).href, primi = new URL('../stampa/primi/', import.meta.url).href } = {}) {
  const fine = new AbortController(), { signal } = fine, fermo = matchMedia('(prefers-reduced-motion:reduce)').matches, $ = (s) => radice.querySelector(s), vive = [];
  /* etichette strappate */
  const E = [...radice.querySelectorAll('.st-strappo')], quieto = window.requestIdleCallback || ((f) => setTimeout(f, 60)); let ritardo = 0; const taglia = () => { clearTimeout(ritardo); ritardo = setTimeout(() => E.forEach((e, i) => quieto(() => { if (!signal.aborted) strappa(e, i + 2); }, { timeout: 1500 })), 120); };          // una alla volta, quando il telefono è libero
  const misura = new ResizeObserver(taglia); E.forEach((e) => misura.observe(e));
  /* parole legate al gesto */
  const giu = $('#st-squadra .st-giu'), parole = [...radice.querySelectorAll('#st-tubo .st-t span')];
  const gesti = {
    campo: (t) => { if (giu) { const k = molla(lim((t - .3) / .78)); giu.style.transform = k >= 1 ? '' : `rotate(${(1 - k) * 4}deg) translateY(${(1 - k) * .10}em)`; } },                          // la terza riga e' a terra finche' lui non lo tira su
    tubo: (t) => { const su = innerWidth / innerHeight <= .8 || innerWidth <= 760, k = dolce(lim((t - 1.95) / .8)); parole.forEach((p, i) => { p.style.transform = k ? `translate3d(0,${k * (su ? -.10 : .10)}em,0) scale(${1 - k * .06})` : ''; p.style.transformOrigin = su ? '0 0' : i ? '100% 100%' : '0 100%'; }); },
  };
  /* una tela per persona, che nasce poco prima di servire e muore quando il manifesto e' lontano: mai piu' di tre manifesti accesi, anche sui telefoni vecchi */
  for (const img of radice.querySelectorAll('.st-chi')) vive.push({ img, casa: img.parentElement, sez: img.closest('.mf'), nome: img.dataset.clip, s: null, tela: null });
  const S = [...new Set(vive.map((v) => v.sez))];
  function nasce(v) {
    if (v.s) return v.s; const tela = v.tela = document.createElement('canvas'); tela.className = 'st-tela'; tela.setAttribute('aria-hidden', 'true'); v.img.after(tela);
    const posa = () => { const a = v.img.getBoundingClientRect(), b = tela.getBoundingClientRect(); return [{ x: a.left - b.left, y: a.top - b.top, h: a.height }]; };
    const s = v.s = creaStampa(tela, { clip: v.nome, base: clip, fondo: null, posa, primo: { pc: `${primi}${v.nome}.webp`, tel: `${primi}${v.nome}-tel.webp` }, suTempo: fermo ? undefined : gesti[v.nome], caduta: () => { v.casa.classList.remove('viva'); setTimeout(() => { if (v.s !== s) return; const c = v.acceso; muore(v); if (c) setTimeout(() => { if (v.acceso && !v.s && !signal.aborted) nasce(v).accendi({ salita: false }); }, 900); }); } });          // persa la scheda video si vede subito l'immagine ferma, e la tela si rifà
    s.pronta.then((ok) => { if (ok && v.s === s) requestAnimationFrame(() => v.casa.classList.add('viva')); }); return s;
  }
  function muore(v) { if (!v.s) return; v.casa.classList.remove('viva'); v.s.distruggi(); v.tela.remove(); v.s = v.tela = null; }
  const di = (sez) => vive.filter((v) => v.sez === sez), sgombra = (sez) => { const i = S.indexOf(sez); vive.forEach((v) => { if (Math.abs(S.indexOf(v.sez) - i) > 1) muore(v); }); };
  /* chi fa un gesto solo (la mano, il tubo, il morso) aspetta fermo sulla prima posa finche' il manifesto sopra non e' mezzo strappato, poi parte. Chi rientra lo rivede dall'inizio. Mai dal nero: il manifesto sotto si vede gia' mentre quello sopra si apre */
  let lungi = null; const unGesto = (v) => !['auto', 'mag'].includes(v.nome), dai = (sez, su) => { if (su) sgombra(sez); di(sez).forEach((v) => { v.acceso = su; if (su) { const s = nasce(v); s.accendi({ salita: false }); if (muro && unGesto(v)) s.pausa(); } else { v.s?.spegni(); v.s?.riavvolgi(); if (lungi?.(v)) muore(v); } }); };
  if (muro && !fermo) { S.forEach((sez) => { sez.addEventListener('mf-strappo', () => { sez.strappato = true; }, { signal }); sez.addEventListener('mf-intero', () => { sez.strappato = false; }, { signal }); }); addEventListener('mf-cambia', (e) => { const sez = S.find((s) => s.id === e.detail.id); if (sez && !sez.strappato) di(sez).forEach((v) => v.s?.accendi({ salita: false })); }, { signal }); }
  /* chi sta accanto al manifesto che si guarda è pronto, gli altri lasciano la scheda video: dalle domande in giù non resta acceso niente */
  let ora = '', conto = 0; if (muro && !fermo) addEventListener('mf-cambia', (e) => { const id = e.detail.id || ''; if (id === ora) return; ora = id; const T = [...radice.querySelectorAll('.mf')], i = T.findIndex((m) => m.id === id), presso = (v) => i >= 0 && Math.abs(T.indexOf(v.sez) - i) <= 1;
    lungi = (v) => !presso(v); vive.forEach((v) => { if (!presso(v) && !v.acceso) muore(v); }); clearTimeout(conto); conto = setTimeout(() => (window.requestIdleCallback || setTimeout)(() => { if (ora === id && !signal.aborted) vive.forEach((v) => { if (presso(v) && !v.s) nasce(v).carica(); }); }), 700); }, { signal });
  if (fermo) return { vive, distruggi() { fine.abort(); misura.disconnect(); } };          // riduci movimento: restano le stampe ferme, gia' nel momento giusto
  if (muro) for (const sez of S) { sez.addEventListener('mf-vista', () => dai(sez, true), { signal }); sez.addEventListener('mf-via', () => dai(sez, false), { signal }); sez.addEventListener('mf-pronto', () => di(sez).forEach((v) => nasce(v).carica()), { signal }); }
  else { const o = new IntersectionObserver((L) => L.forEach((e) => dai(e.target, e.isIntersecting)), { threshold: .12 }); S.forEach((s) => o.observe(s)); signal.addEventListener('abort', () => o.disconnect()); }
  return { vive, distruggi() { fine.abort(); misura.disconnect(); vive.forEach(muore); } };
}
