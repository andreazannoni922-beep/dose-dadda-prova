// storia.js · i quattro manifesti della loro storia. Le persone le stampa creaStampa (../stampa/stampa.js) sopra i fermi <img>: stessa posizione, decisa dal CSS.
// creaStoria(radice, { muro, base, clip, primi }) → { distruggi }.   muro: true = si accendono e si spengono con gli eventi «mf-vista» e «mf-via»; altrimenti da soli quando si vedono
import { creaStampa } from '../stampa/stampa.js'; import { creaStracci } from '../stampa/mano.js';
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

/* «togli il filtro con la mano»: ogni manifesto si strappa a modo suo. Le misure sono in parti della figura (x, y da 0 a 1 dentro .st-chi, h = la sua altezza), così la prima ferita cade sempre sulla parte più bella, su ogni schermo.
   da solo: «dopo» = secondi dall'arrivo · «cresce» = quante volte più grande diventa, piano, e in quanti secondi */
const STRAPPI = {
  // la pioggia: tagli lunghi e obliqui, uno accanto all'altro
  campo: { tipo: 'striscia', larga: (W, H) => Math.max(38, Math.min(W, H) * .082), seme: 2, bordo: 11, lembo: 30,
    solo: [{ dopo: 0, da: [.70, .02], a: [.40, .52], v: 2.1, largo: 1.15 }, { dopo: .30, da: [.84, .06], a: [.60, .58], v: 2.1, largo: 1.25 }, { dopo: .62, da: [.40, .30], a: [.16, .74], v: 1.9, largo: 1.35 }, { dopo: 3.2, da: [.62, .28], a: [.44, .66], v: 1.2, largo: 1.2 }] },
  // Dose in macchina: una fascia all'altezza degli occhi, come lo specchietto
  auto: { tipo: 'striscia', larga: (W, H) => Math.max(34, Math.min(W, H) * .10), seme: 7, bordo: 10, lembo: 30,
    solo: [{ dopo: 0, da: [1.0, .30], a: [.12, .32], v: 1.7, meta: .135 }, { dopo: 2.9, da: [.04, .52], a: [.62, .47], v: 1.0, meta: .13 }] },
  // Dadda in magazzino: la carta si scolla e viene giù a strisce
  mag: { tipo: 'giu', larga: (W, H) => Math.max(34, Math.min(W, H) * .105), seme: 3, bordo: 10, lembo: 32,
    solo: [{ dopo: .25, da: [.40, .02], a: [.42, .42], v: 1.5, largo: 1.25 }, { dopo: .60, da: [.70, .20], a: [.68, .46], v: 1.3, largo: 1.35 }, { dopo: 3.3, da: [.96, .04], a: [.94, .40], v: 1.1, largo: 1.1 }] },
  // il tubo: la carta si sfonda da dietro. Prima una crepa, poi, quando lui arriva davanti, il botto
  tubo: { tipo: 'raggi', larga: (W, H) => Math.max(40, Math.min(W, H) * .088), seme: 4, bordo: 9, lembo: 44, basso: true,
    solo: [{ dopo: 0, sfonda: [.5, .42], r: .20, punte: 9, dura: .30 }, { dopo: 1.45, sfonda: [.5, .44], r: .40, punte: 13, dura: .26 }, { dopo: 1.75, sfonda: [.47, .40], r: .60, da: .70, punte: 13, dura: .3 }, { dopo: 2.2, sfonda: [.47, .40], r: .68, da: .88, punte: 13, dura: 8, piano: 1 }] },
  // Space Patty: a morsi
  patty: { tipo: 'morso', larga: (W, H) => Math.max(44, Math.min(W, H) * .104), seme: 5, bordo: 9, lembo: 36,
    solo: [{ dopo: 0, morde: [.31, .52], r: .165, cresce: [1.3, 9] }, { dopo: .26, morde: [.375, .30], r: .18, cresce: [1.3, 10] }, { dopo: .52, morde: [.235, .155], r: .15, cresce: [1.35, 9] }, { dopo: 3.4, morde: [.60, .36], r: .19, cresce: [1.3, 9] }, { dopo: 3.7, morde: [.50, .16], r: .13, cresce: [1.4, 9] }] },
};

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
  /* dove si può strappare: dentro la scena, mai sulle scritte (né su logo, bottone e Menu, che stanno fermi in cima). Le etichette di carta hanno il loro foglio: lo strappo ci passa sotto */
  const righe = (e) => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()].filter((q) => q.width > 2).map((q) => [q.left, q.top + q.height * .14, q.right, q.bottom - q.height * .16]); };
  function limiti(v) {
    const b = v.tela.getBoundingClientRect(), a = v.img.getBoundingClientRect(), st = v.sez.querySelector('.st').getBoundingClientRect(), qui = (q) => [q[0] - b.left, q[1] - b.top, q[2] - b.left, q[3] - b.top], fissi = [...document.querySelectorAll('.brand img,.top-bigl,.menu-b')].map((e) => e.getBoundingClientRect()).filter((q) => q.width > 9).map((q) => [q.left - 4, q.top + st.top, q.right + 4, q.bottom + st.top]);
    const testi = [...v.sez.querySelectorAll('.st-t,.st-n')].filter((e) => !e.closest('.st-strappo')).map((e) => righe(e)).filter((q) => q.length).map((q) => qui([Math.min(...q.map((i) => i[0])), q[0][1], Math.max(...q.map((i) => i[2])), q.at(-1)[3]])), c = v.s?.celle?.find(Boolean), scena = c ? [c.x - c.f[0] / c.f[2] * c.w, c.y - c.f[1] / c.f[3] * c.h, c.x + (1 - c.f[0]) / c.f[2] * c.w, c.y + (1 - c.f[1]) / c.f[3] * c.h] : qui([a.left, a.top, a.right, a.bottom]);
    if (STRAPPI[v.nome].basso) scena[3] = Math.min(scena[3], ...testi.filter((q) => q[1] > v.tela.clientHeight * .55).map((q) => q[1] - 14));          // le parole in fondo hanno la loro ombra sopra: lì sotto non si strappa
    const foglio = v.casa.querySelector('.st-strappo')?.getBoundingClientRect(); v.fino = foglio ? foglio.top - b.top + 7 : STRAPPI[v.nome].basso ? scena[3] + 12 : undefined; return { scena, veti: [...testi, ...fissi.map(qui)] };
  }
  function strappi(v) {
    const c = STRAPPI[v.nome]; if (!c || fermo) return null; const { solo, ...o } = c;
    return v.str = creaStracci({ ...o, limiti: () => limiti(v), brano: (b) => { const q = v.tela.getBoundingClientRect(), k = v.sez.getBoundingClientRect(); dispatchEvent(new CustomEvent('mu-brano', { detail: { ...b, x: b.x + q.left - k.left, y: b.y + q.top - k.top, fino: v.fino && v.fino + q.top - k.top, cala: !!c.basso, id: v.sez.id } })); } });
  }
  /* il ritmo: quando la carta cede, la stampa prende un colpo da dietro (zoom secco) e la scritta davanti resta ferma: si sente che sono due piani diversi. Uno per manifesto */
  const COLPO = { campo: [0, .035], auto: [0, .03], mag: [.30, .03], tubo: [1.75, .085], patty: [0, .04] }; let colpi = [];
  const colpo = (v) => { const [dopo, k] = COLPO[v.nome], s = STRAPPI[v.nome].solo.find((e) => e.dopo >= dopo - .1), q = v.s?.celle?.find(Boolean), c = s.sfonda || s.morde || s.da; if (!q) return; colpi.push(setTimeout(() => { if (!v.tela) return; v.tela.style.transformOrigin = `${(q.x + q.w * c[0]).toFixed(0)}px ${(q.y + q.h * c[1]).toFixed(0)}px`; v.tela.animate([{ transform: 'scale(1)', easing: 'cubic-bezier(.1,.8,.3,1)' }, { transform: `scale(${1 + k})`, offset: .16, easing: 'cubic-bezier(.5,0,.6,1)' }, { transform: 'scale(1)', offset: .5, easing: 'ease-out' }, { transform: `scale(${1 + k * .22})`, offset: .7, easing: 'ease-in-out' }, { transform: 'scale(1)' }], { duration: 460 }); }, dopo * 1000)); };
  /* «Aprono» e «insieme»: sotto il manifesto di prima aspettano staccati, appena la carta se ne va si vengono incontro e si toccano. Chi ci arriva in un altro modo li trova già insieme */
  const coppia = radice.querySelector('#st-patty .st-t'), unisci = () => {
    if (!coppia?.classList.contains('st-lontani')) return; coppia.classList.remove('st-lontani');
    coppia.querySelectorAll('.st-i').forEach((e, i) => { const d = i ? 1 : -1; e.animate([{ transform: `translate3d(${i ? .42 : -.24}em,0,0)`, easing: 'cubic-bezier(.55,0,.9,.5)' }, { transform: `translate3d(${-d * .035}em,0,0) scaleX(.985)`, offset: .56, easing: 'ease-out' }, { transform: `translate3d(${d * .03}em,0,0)`, offset: .76, easing: 'ease-in-out' }, { transform: 'none' }], { duration: 620, delay: 170, fill: 'backwards' }); });
  }, stacca = () => { const m = coppia?.closest('.mf'); if (muro && !fermo && m && !m.dataset.mu) coppia.classList.add('st-lontani'); };
  const daSolo = (v) => { const c = STRAPPI[v.nome], q = v.s?.celle?.find(Boolean); if (!c?.solo || !q || !v.str) return; const p = (k) => k && [q.x + q.w * k[0], q.y + q.h * k[1]]; colpo(v); v.str.daSolo(c.solo.map((e) => ({ ...e, morde: p(e.morde), sfonda: p(e.sfonda), da: p(e.da), a: p(e.a), r: e.r && e.r * q.h, v: e.v && e.v * q.h, largo: e.meta ? e.meta * q.h / Math.max(7, c.larga(v.tela.clientWidth, v.tela.clientHeight)) : e.largo }))); };          // «meta»: mezza larghezza dello strappo, in altezze della figura
  function nasce(v) {
    if (v.s) return v.s; const tela = v.tela = document.createElement('canvas'); tela.className = 'st-tela'; tela.setAttribute('aria-hidden', 'true'); v.img.after(tela);
    const posa = () => { const a = v.img.getBoundingClientRect(), b = tela.getBoundingClientRect(); return [{ x: a.left - b.left, y: a.top - b.top, h: a.height }]; };
    const s = v.s = creaStampa(tela, { clip: v.nome, base: clip, fondo: null, posa, primo: { pc: `${primi}${v.nome}.webp`, tel: `${primi}${v.nome}-tel.webp` }, sotto: 'scena', stracci: strappi(v), colore: 1.04, suTempo: fermo ? undefined : gesti[v.nome], caduta: () => { v.casa.classList.remove('viva'); setTimeout(() => { if (v.s !== s) return; const c = v.acceso; muore(v); if (c) setTimeout(() => { if (v.acceso && !v.s && !signal.aborted) nasce(v).accendi({ salita: false }); }, 900); }); } });          // persa la scheda video si vede subito l'immagine ferma, e la tela si rifà
    s.pronta.then((ok) => { if (ok && v.s === s) requestAnimationFrame(() => v.casa.classList.add('viva')); }); return s;
  }
  function muore(v) { if (!v.s) return; v.casa.classList.remove('viva'); v.s.distruggi(); v.tela.remove(); v.s = v.tela = v.str = null; }
  const di = (sez) => vive.filter((v) => v.sez === sez), sgombra = (sez) => { const i = S.indexOf(sez); vive.forEach((v) => { if (Math.abs(S.indexOf(v.sez) - i) > 1) muore(v); }); };
  /* chi fa un gesto solo (la mano, il tubo, il morso) aspetta fermo sulla prima posa finche' il manifesto sopra non e' mezzo strappato, poi parte. Chi rientra lo rivede dall'inizio. Mai dal nero: il manifesto sotto si vede gia' mentre quello sopra si apre */
  let lungi = null; const unGesto = (v) => !['auto', 'mag'].includes(v.nome), dai = (sez, su) => { if (su) sgombra(sez); di(sez).forEach((v) => { v.acceso = su; if (su) { const s = nasce(v); s.accendi({ salita: false }); if (muro && unGesto(v)) s.pausa(); } else { v.s?.spegni(); v.str?.pulisci(); v.s?.riavvolgi(); if (lungi?.(v)) muore(v); } }); };
  if (muro && !fermo) { S.forEach((sez) => { sez.addEventListener('mf-strappo', () => { sez.strappato = true; }, { signal }); sez.addEventListener('mf-intero', () => { sez.strappato = false; }, { signal }); }); addEventListener('mf-cambia', (e) => { const sez = S.find((s) => s.id === e.detail.id); if (sez && !sez.strappato) di(sez).forEach((v) => v.s?.accendi({ salita: false })); }, { signal }); }
  /* chi sta accanto al manifesto che si guarda è pronto, gli altri lasciano la scheda video: dalle domande in giù non resta acceso niente */
  let ora = '', conto = 0; if (muro && !fermo) addEventListener('mf-cambia', (e) => { const id = e.detail.id || ''; if (id === ora) return; ora = id; const T = [...radice.querySelectorAll('.mf')], i = T.findIndex((m) => m.id === id), presso = (v) => i >= 0 && Math.abs(T.indexOf(v.sez) - i) <= 1;
    lungi = (v) => !presso(v); vive.forEach((v) => { if (!presso(v) && !v.acceso) muore(v); }); clearTimeout(conto); conto = setTimeout(() => (window.requestIdleCallback || setTimeout)(() => { if (ora === id && !signal.aborted) vive.forEach((v) => { if (presso(v) && !v.s) nasce(v).carica(); }); }), 700); }, { signal });
  /* la mano: il mouse strappa senza premere, il dito strappa dove passa mentre scorre (si ascolta e basta, lo scorrimento resta del telefono). Se nessuno muove niente, mezzo secondo dopo l'arrivo la prima ferita si apre da sola */
  if (!fermo) {
    const S1 = { passive: true, signal }; let chi = '', aspetta = 0, mio = false; const qui = () => vive.filter((v) => v.str && v.sez.id === chi), passa = (x, y) => qui().forEach((v) => { const b = v.tela.getBoundingClientRect(); if (x > b.left && x < b.right && y > b.top && y < b.bottom) v.str.muovi(x - b.left, y - b.top); else v.str.lascia(); }), via = () => qui().forEach((v) => v.str.lascia());
    const arriva = (id) => { if (id === chi) return; via(); chi = id; clearTimeout(aspetta); colpi.forEach(clearTimeout); colpi = []; if (id === 'st-tubo') stacca(); else unisci(); const io = () => { if (chi !== id || !qui().length || qui().some((v) => !v.s?.stato().acceso)) return; qui().forEach((v) => { v.str.misura(v.tela.clientWidth, v.tela.clientHeight); if (!v.str.toccato || !matchMedia('(hover:hover)').matches) daSolo(v); }); }; if (id) aspetta = setTimeout(io, muro ? 900 : 500); };
    if (muro) coppia?.closest('.mf').addEventListener('mf-via', () => { if (chi === 'st-tubo') setTimeout(stacca); }, { signal });
    if (muro) addEventListener('mf-cambia', (e) => arriva(S.some((s) => s.id === e.detail.id) ? e.detail.id : ''), { signal }); else S.forEach((s) => s.addEventListener('pointerenter', () => arriva(s.id), S1));
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && chi) { qui().forEach((v) => v.str.basta()); passa(e.clientX, e.clientY); } }, S1); document.documentElement.addEventListener('pointerleave', via, S1);
    addEventListener('touchstart', () => { mio = !!chi; }, S1); addEventListener('touchmove', (e) => { const t = e.touches[0]; if (mio && t && chi) passa(t.clientX, t.clientY); }, S1); for (const n of ['touchend', 'touchcancel']) addEventListener(n, via, S1);
  }
  if (fermo) return { vive, distruggi() { fine.abort(); misura.disconnect(); } };          // riduci movimento: restano le stampe ferme, gia' nel momento giusto
  if (muro) for (const sez of S) { sez.addEventListener('mf-vista', () => dai(sez, true), { signal }); sez.addEventListener('mf-via', () => dai(sez, false), { signal }); sez.addEventListener('mf-pronto', () => di(sez).forEach((v) => nasce(v).carica()), { signal }); }
  else { const o = new IntersectionObserver((L) => L.forEach((e) => dai(e.target, e.isIntersecting)), { threshold: .12 }); S.forEach((s) => o.observe(s)); signal.addEventListener('abort', () => o.disconnect()); }
  return { vive, distruggi() { fine.abort(); misura.disconnect(); vive.forEach(muore); } };
}
