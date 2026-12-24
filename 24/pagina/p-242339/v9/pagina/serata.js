// La serata intera: muro dei manifesti, domande, finale, testata e barra del biglietto. La usano la prova (pagina.js) e il sito (v9/pagina.js).
import { creaStoria } from '../storia/storia.js'; import { creaAperturaManifesto } from '../apertura-c/js/apertura.js'; import { creaPosti } from '../posti/posti.js'; import { creaMuro } from '../muro/muro.js';
const $ = (s) => document.querySelector(s), root = document.documentElement, TINTE = { rosso: '#b0261e', carta: '#efe8e2', nero: '#0e0b0a' };

/** sala = { dati, tre } dove stanno i file del teatro (di suo accanto all'apertura) */
export function creaSerata({ fermo = matchMedia('(prefers-reduced-motion:reduce)').matches, sala = {} } = {}) {
  const muro = $('#muro'), casaOc = $('#m-oc'), barra = $('#barra'), dopo = $('.mu-dopo'), cima = $('meta[name=theme-color]'), P = {}, avvisa = (n) => (e) => { console.warn(n, e); root.classList.add('senza-' + n); };
  P.storia = creaStoria(muro, { muro: true });
  for (const v of P.storia.vive) { v.sez.addEventListener('mf-strappo', () => v.s?.pausa()); v.sez.addEventListener('mf-intero', () => v.s?.accendi({ salita: false })); v.sez.addEventListener('mf-ritratto', (e) => { if (v.s?.disegna()) e.detail.tele.push(v.tela); }); }          // mentre il manifesto si rompe la figura sta ferma: è carta
  casaOc.addEventListener('mf-vista', () => { try { if (P.apertura) P.apertura.parti(); else if (P.nataAp) setTimeout(() => { if (chi === 'm-oc') nasceAp(); }, 60); else { P.apertura = creaAperturaManifesto($('#oc'), { ...sala, subito: !!P.nataAp || scrollY > 40 || !!location.hash }); P.nataAp = true; ascoltaAp(); } } catch (e) { avvisa('apertura')(e); } }); casaOc.addEventListener('mf-via', () => P.apertura?.ferma());

  /* mai più di sei tele grafiche accese: Android ne concede otto, e la più vecchia (questa) sarebbe la prima a sparire. Da «Due vite» in giù l'apertura si libera, tornando su rinasce prima di servire. Se il telefono se la riprende lo stesso, resta l'immagine ferma con le sue parole e poi si rifà */
  const oc = $('#oc'), nasceAp = () => { if (P.apertura || !oc) return; try { P.apertura = creaAperturaManifesto(oc, { ...sala, spenta: chi !== 'm-oc', subito: true }); ascoltaAp(); } catch (e) { avvisa('apertura')(e); } };
  function liberaAp() { const a = P.apertura; if (!a) return; a.riprendi(); P.apertura = null; a.distruggi(); const t = oc.querySelector('.ap-tela'), n = t.cloneNode(), x = oc.querySelector('.ap-testi'); oc.classList.remove('ap-viva'); t.replaceWith(n); x.style.transform = x.style.transformOrigin = ''; }
  const ascoltaAp = () => { const t = P.apertura.stampa.tela, a = P.apertura; t?.addEventListener('webglcontextlost', () => { if (P.apertura !== a) return; liberaAp(); setTimeout(() => { if (['m-oc', 'posti', 'st-squadra'].includes(chi)) nasceAp(); }, 1200); }, { once: true }); };
  const lontano = ['st-vite', 'st-tubo', 'st-patty', 'informazioni'], quieto = window.requestIdleCallback || ((f) => setTimeout(f, 200)), via = () => { const id = root.dataset.mf ?? chi; return !id || lontano.includes(id); };
  // chi arriva dritto in fondo (un link, un salto) non accende la sala dei posti: aspetta che ci si avvicini
  let rimandata = false; if (!fermo) muro.addEventListener('mf-pronto', (e) => { if (e.target.id === 'posti' && via()) { rimandata = true; e.stopImmediatePropagation(); } }, true);
  if (!fermo) addEventListener('mf-cambia', (e) => { const id = e.detail.id || ''; if (rimandata && id && !lontano.includes(id)) { rimandata = false; $('#posti').dispatchEvent(new CustomEvent('mf-pronto')); } if (id === 'm-oc') { nasceAp(); P.apertura?.parti(); } else if (!id || lontano.includes(id)) liberaAp(); else if (id === 'st-squadra' && P.nataAp) quieto(() => { if (chi === 'st-squadra') nasceAp(); }, { timeout: 900 }); });

  // i posti sono il secondo manifesto: la sala si prepara mentre si guarda l'apertura e usa la sua stessa posa
  const sp = $('#posti'); if (sp) try { P.sala = creaPosti(sp, { ...sala, calma: fermo, apertura: () => { if (!P.apertura && P.salaPronta && via()) return null; if (!P.apertura) { P.apertura = creaAperturaManifesto($('#oc'), { ...sala, spenta: true, subito: true }); P.nataAp = true; ascoltaAp(); } return P.apertura; } }); P.sala.pronta?.then(() => { P.salaPronta = true; if (!fermo && via()) liberaAp(); }); } catch (e) { avvisa('posti')(e); }
  /** «Scegli il posto» da qualsiasi punto porta al manifesto della platea; con 'H17' o 'I18,I19' ci si trova già seduti */
  P.posti = (v) => { if (v) P.sala?.siedi(v); return P.vai('posti'); };

  // la data: le lettere strappate e «Salva la data». Leggera: si carica appena il browser ha finito con l'apertura
  const sd = $('#informazioni'); if (sd) (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(() => import('../data/data.js').then((m) => { P.data = m.creaData(sd, { fermo, tendina: true }); }).catch(avvisa('data')), { timeout: 1200 });

  // i pezzi dopo il muro si caricano quando mancano una schermata e mezza
  const quando = (el, fa) => { if (!el) return; const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); fa(); } }, { rootMargin: '150% 0px 150% 0px' }); o.observe(el); };
  quando($('#domande'), () => import('../domande/domande.js').then((m) => m.creaDomande($('#domande'), { fermo })).then((d) => { P.domande = d; }).catch(avvisa('domande')));
  quando($('#fine'), () => import('../finale/finale.js').then((m) => m.creaFinale($('#fine'), { fermo })).then((d) => { P.finale = d; }).catch(avvisa('finale')));

  // testata, barra e colore dell'orologio seguono il manifesto che si vede
  let y0 = scrollY, tick = 0, ora = '', chi = 'm-oc', giu = true;
  const colora = (f) => { if (f === ora) return; ora = f; const t = TINTE[f] || TINTE.rosso; root.style.backgroundColor = t; if (cima) cima.content = t; root.classList.toggle('su-carta', f === 'carta'); root.classList.toggle('su-rosso', f === 'rosso'); };
  const copre = (e, k) => { if (!e) return false; const r = e.getBoundingClientRect(), y = innerHeight * k; return r.top <= y && r.bottom > y; };
  function contorno() {
    tick = 0; if (fermo) { const m = [...muro.querySelectorAll('.mf')].findLast((e) => { const r = e.getBoundingClientRect(); return r.top <= 44 && r.bottom > 44; }); chi = m?.id || (scrollY > 60 ? '' : 'm-oc'); root.dataset.mf = chi; if (m) colora(m.dataset.fondo); }
    const y = scrollY, d = y - y0, fuori = !chi, inFine = fuori && copre($('#fine'), .5), inCoda = fuori && copre($('#coda'), .75);
    if (fuori) { const s = ['#domande', '#fine', '#coda'].map($).filter(Boolean).findLast((e) => { const r = e.getBoundingClientRect(); return r.top <= 44 && r.bottom > 44; }); colora(s?.dataset.fondo || (s?.id === 'coda' ? 'nero' : s?.hasAttribute('data-carta') ? 'carta' : 'rosso')); }
    const oltre = chi !== 'm-oc'; root.classList.toggle('oltre', oltre); root.classList.toggle('in-fine', inFine); root.classList.toggle('in-posti', chi === 'posti'); const su = oltre && !inFine && !inCoda && chi !== 'informazioni' && chi !== 'posti';          // posti, data e finale hanno già i loro bottoni
    if (barra && barra.classList.contains('on') !== su) { barra.classList.toggle('on', su); barra.inert = !su; }
    if (Math.abs(d) >= 4) { y0 = y; giu = d > 0; }          // la testata è il logo in cima al manifesto: se ne va solo quando, scendendo, ci scorre sotto del testo (domande e piede). Sul finale torna
    const su0 = (e) => e ? e.getBoundingClientRect().top : 1e9, fin = $('#fine'), palco = fin?.firstElementChild, finale = !!palco && fin.getBoundingClientRect().top <= 8 && palco.getBoundingClientRect().top >= parseFloat(getComputedStyle(palco).top) - 8; root.classList.toggle('via-testata', fuori && giu && !finale && su0(dopo.firstElementChild || dopo) < -8);
  }
  const chiama = () => { if (!tick) tick = requestAnimationFrame(contorno); };
  addEventListener('mf-cambia', (e) => { chi = e.detail.id || ''; if (chi) { root.classList.remove('via-testata'); colora(e.detail.fondo); } chiama(); }); addEventListener('scroll', chiama, { passive: true }); addEventListener('resize', chiama);
  P.muro = creaMuro(muro, fermo ? { fermo } : {});
  chiama();

  P.vai = (id) => { if (P.muro.vai(id)) return true; const e = document.getElementById(id); if (!e) return false; const y = e.parentElement === dopo ? dopo.getBoundingClientRect().top + dopo.offsetHeight - e.offsetHeight : e.getBoundingClientRect().top; scrollTo({ top: scrollY + y, behavior: 'instant' }); return true;          /* le domande stanno ferme sotto l'ultimo manifesto finche' non e' strappato tutto: si arriva quando si vedono intere */ };
  return P;
}
