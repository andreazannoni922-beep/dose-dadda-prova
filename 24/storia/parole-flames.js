// Le parole del film con la voce di Flames. Non tocca ne' i filmati ne' i tempi: guarda quando film.js accende una frase (classe .si) e la fa entrare a strisce.
// «CHIAMA DADDA.» trema con lo stesso squillo della corda fra le due vite e si ferma quando lui risponde. «LASCIA IL MAGAZZINO» arriva sul bordo dello scivolo.
const N = 7, F = 30, PRE = 12, SQUILLI = [[270, 14.5, 30], [293.5, 14, 25.5], [317, 14.5, 33.5], [340.5, 30, 29]], RISPONDE = 351, lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const squilla = k => { let v = 0; for (const [i, [k0, d, A]] of SQUILLI.entries()) { if (k < k0 - .5) break; const u = k - k0; v = u <= d ? A * lim((u + 1) / 1.6) * (1 + .07 * Math.sin(u * 2.3 + 1.9 * i)) : A * Math.exp(-(u - d) / 3); } return k >= RISPONDE + 2 ? 0 : k >= RISPONDE ? v * [.42, .1][Math.floor(k - RISPONDE)] : v; };
const caso = i => (Math.sin(i * 127.1 + 11.7) * 43758.5453 % 1 + 1) % 1;
export function paroleFlames(sez, dentro) {
  const scena = sez.querySelector('.fi-scena'), via = [];
  const veste = e => { const t = e.innerHTML, voce = document.createElement('span'); voce.className = 'fi-sr'; voce.textContent = e.textContent.replace(/\s+/g, ' ') + ' '; e.before(voce); e.setAttribute('aria-hidden', 'true'); e.classList.add('pf'); e.innerHTML = `<span class="pf-t">${t}</span>` + Array.from({ length: N }, (_, i) => `<span class="pf-s" aria-hidden="true" style="--da:${100 / N * i};--a:${100 / N * (i + 1)}">${t}</span>`).join(''); e.strisce = [...e.querySelectorAll('.pf-s')]; };
  const frasi = Object.fromEntries([...sez.querySelectorAll('[data-b]')].map(e => [e.dataset.b, e]));
  frasi.tocco2.innerHTML = 'Chiama Dadda.';                                   // la frase si spezza: la risposta la da' lo scivolo
  const lascia = document.createElement('span'); lascia.dataset.b = 'lascia'; lascia.innerHTML = 'Qualche mese dopo Dadda lascia il&nbsp;magazzino.'; scena.append(lascia); frasi.lascia = lascia;
  Object.values(frasi).forEach(veste);
  const entra = e => { e.classList.add('pf-on'); e.strisce.forEach((s, i) => { const d = (i % 2 ? 1 : -1) * (5 + 13 * caso(i + e.dataset.b.length)); s.getAnimations().forEach(a => a.cancel()); s.animate([{ transform: `translateX(${d}%)`, color: '#e0442c', opacity: 0 }, { transform: `translateX(${d * .55}%)`, color: '#e0442c', opacity: 1, offset: .18 }, { color: '#fff', offset: .42 }, { transform: 'none', color: '#fff', opacity: 1 }], { duration: 430, delay: i * 14, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }); }); };
  const esce = e => { e.strisce.forEach((s, i) => { const d = (i % 2 ? -1 : 1) * (4 + 9 * caso(i + 3)); s.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${d}%)`, opacity: 0 }], { duration: 170, easing: 'cubic-bezier(.6,0,1,.6)', fill: 'forwards' }); }); setTimeout(() => { if (!e.classList.contains('si')) e.classList.remove('pf-on'); }, 175); };
  for (const e of Object.values(frasi)) { let era = false; const o = new MutationObserver(() => { const si = e.classList.contains('si'); if (si === era) return; era = si; si ? entra(e) : esce(e); }); o.observe(e, { attributes: true, attributeFilter: ['class'] }); via.push(() => o.disconnect()); }
  let id = 0, mosso = false; const giro = () => {
    id = requestAnimationFrame(giro); const { st, R } = dentro, t = st.fase === 'gioco' ? 0 : R[st.fase].t, corre = st.meta > st.k || st.rw || st.torna;
    const v = st.fase === 'vite' && frasi.tocco2.classList.contains('si') ? squilla(t * F) : 0, W = scena.clientWidth;
    if (v || mosso) { mosso = !!v; frasi.tocco2.strisce.forEach((s, i) => { s.style.transform = v ? `translateX(${(v / 1920 * W * (W < 760 ? 1.9 : 1) * Math.sin(Math.PI * (i + .8) / (N + .6)) * Math.sin(t * 196 + i * .9)).toFixed(2)}px)` : ''; }); }
    lascia.classList.toggle('si', !corre && st.fase === 'tuffo' && t >= (PRE + 66) / F && t < (PRE + 142) / F);
  }; giro(); return { distruggi() { cancelAnimationFrame(id); via.forEach(f => f()); }, squilla };
}
