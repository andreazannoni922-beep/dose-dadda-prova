// storia.js · i quattro manifesti della loro storia. Le persone le stampa creaStampa (../stampa/stampa.js) sopra i fermi <img>: stessa posizione, decisa dal CSS.
// creaStoria(radice, { muro, base, clip, primi }) → { distruggi }.   muro: true = si accendono e si spengono con gli eventi «mf-vista» e «mf-via»; altrimenti da soli quando si vedono
import { creaStampa } from '../stampa/stampa.js';
const caso = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }, lim = (v) => Math.min(1, Math.max(0, v)), dolce = (t) => t * t * (3 - 2 * t);
/* il bordo strappato delle etichette di carta */
export function bordo(L, seme, amp = 9, passo = 6) { const p = []; let q = 0; for (let x = 0, i = 0; x <= L + passo; x += passo, i++) { const k = x / 84, a = Math.floor(k), s = dolce(k - a), onda = (caso(a + seme * 31) * (1 - s) + caso(a + 1 + seme * 31) * s - .5) * amp * 1.5; q = q * .55 + (caso(i * 3.1 + seme) - .5) * amp * .75; p.push([Math.min(x, L), Math.max(0, amp + onda + q)]); } return p; }
/* molla: arriva, supera di poco e si ferma */
const molla = (t) => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-5.2 * t) * Math.cos(9.4 * t);

export function creaStoria(radice, { muro = false, qui = new URL('./', import.meta.url).href, clip = new URL('../manifesti/clip/', import.meta.url).href, primi = new URL('../stampa/primi/', import.meta.url).href } = {}) {
  const fine = new AbortController(), { signal } = fine, fermo = matchMedia('(prefers-reduced-motion:reduce)').matches, $ = (s) => radice.querySelector(s), vive = [];
  /* etichette strappate */
  const E = [...radice.querySelectorAll('.st-strappo')], taglia = () => E.forEach((e, i) => { const w = e.offsetWidth; if (w) e.style.clipPath = `polygon(${bordo(w, i + 2).map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')},${w}px 100%,0 100%)`; });
  const misura = new ResizeObserver(taglia); E.forEach((e) => misura.observe(e)); taglia();
  /* parole legate al gesto */
  const giu = $('#st-squadra .st-giu'), parole = [...radice.querySelectorAll('#st-tubo .st-t span')];
  const gesti = {
    campo: (t) => { if (giu) { const k = molla(lim((t - 1) / .95)); giu.style.transform = k >= 1 ? '' : `rotate(${(1 - k) * 4}deg) translateY(${(1 - k) * .10}em)`; } },                          // la terza riga e' a terra finche' lui non lo tira su
    tubo: (t) => { const su = innerWidth / innerHeight <= .8 || innerWidth <= 760, k = dolce(lim((t - 1.95) / .8)); parole.forEach((p, i) => { p.style.transform = k ? `translate3d(0,${k * (su ? -.10 : .10)}em,0) scale(${1 - k * .06})` : ''; p.style.transformOrigin = su ? '0 0' : i ? '100% 100%' : '0 100%'; }); },
  };
  /* una tela per persona, che nasce poco prima di servire e muore quando il manifesto e' lontano: mai piu' di tre manifesti accesi, anche sui telefoni vecchi */
  for (const img of radice.querySelectorAll('.st-chi')) vive.push({ img, casa: img.parentElement, sez: img.closest('.mf'), nome: img.dataset.clip, s: null, tela: null });
  const S = [...new Set(vive.map((v) => v.sez))];
  function nasce(v) {
    if (v.s) return v.s; const tela = v.tela = document.createElement('canvas'); tela.className = 'st-tela'; tela.setAttribute('aria-hidden', 'true'); v.img.after(tela);
    const posa = () => { const a = v.img.getBoundingClientRect(), b = tela.getBoundingClientRect(); return [{ x: a.left - b.left, y: a.top - b.top, h: a.height }]; };
    const s = v.s = creaStampa(tela, { clip: v.nome, base: clip, fondo: null, posa, primo: { pc: `${primi}${v.nome}.webp`, tel: `${primi}${v.nome}-tel.webp` }, suTempo: fermo ? undefined : gesti[v.nome], caduta: () => v.casa.classList.remove('viva') });
    s.pronta.then((ok) => { if (ok && v.s === s) requestAnimationFrame(() => v.casa.classList.add('viva')); }); return s;
  }
  function muore(v) { if (!v.s) return; v.casa.classList.remove('viva'); v.s.distruggi(); v.tela.remove(); v.s = v.tela = null; }
  const di = (sez) => vive.filter((v) => v.sez === sez), sgombra = (sez) => { const i = S.indexOf(sez); vive.forEach((v) => { if (Math.abs(S.indexOf(v.sez) - i) > 1) muore(v); }); };
  /* chi fa un gesto solo (la mano, il tubo, il morso) aspetta fermo sulla prima posa finche' il manifesto sopra non e' mezzo strappato, poi parte. Chi rientra lo rivede dall'inizio. Mai dal nero: il manifesto sotto si vede gia' mentre quello sopra si apre */
  const unGesto = (v) => !['auto', 'mag'].includes(v.nome), dai = (sez, su) => { if (su) sgombra(sez); di(sez).forEach((v) => { if (su) { const s = nasce(v); s.accendi({ salita: false }); if (muro && unGesto(v)) s.pausa(); } else { v.s?.spegni(); v.s?.riavvolgi(); } }); };
  if (muro && !fermo) { S.forEach((sez) => { sez.addEventListener('mf-strappo', () => { sez.strappato = true; }, { signal }); sez.addEventListener('mf-intero', () => { sez.strappato = false; }, { signal }); }); addEventListener('mf-cambia', (e) => { const sez = S.find((s) => s.id === e.detail.id); if (sez && !sez.strappato) di(sez).forEach((v) => v.s?.accendi({ salita: false })); }, { signal }); }
  if (fermo) return { vive, distruggi() { fine.abort(); misura.disconnect(); } };          // riduci movimento: restano le stampe ferme, gia' nel momento giusto
  if (muro) for (const sez of S) { sez.addEventListener('mf-vista', () => dai(sez, true), { signal }); sez.addEventListener('mf-via', () => dai(sez, false), { signal }); sez.addEventListener('mf-pronto', () => di(sez).forEach((v) => nasce(v).carica()), { signal }); }
  else { const o = new IntersectionObserver((L) => L.forEach((e) => dai(e.target, e.isIntersecting)), { threshold: .12 }); S.forEach((s) => o.observe(s)); signal.addEventListener('abort', () => o.disconnect()); }
  return { vive, distruggi() { fine.abort(); misura.disconnect(); vive.forEach(muore); } };
}
