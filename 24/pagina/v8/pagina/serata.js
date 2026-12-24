// La serata intera: muro dei manifesti, domande, finale, testata e barra del biglietto. La usano la prova (pagina.js) e il sito (v9/pagina.js).
import { creaStoria } from '../storia/storia.js'; import { creaAperturaManifesto } from '../apertura-c/js/apertura.js'; import { creaMuro } from '../muro/muro.js';
const $ = (s) => document.querySelector(s), root = document.documentElement, TINTE = { rosso: '#b0261e', carta: '#efe8e2', nero: '#0e0b0a' };

/** sala = { dati, tre } dove stanno i file del teatro (di suo accanto all'apertura) */
export function creaSerata({ fermo = matchMedia('(prefers-reduced-motion:reduce)').matches, sala = {} } = {}) {
  const muro = $('#muro'), casaOc = $('#m-oc'), barra = $('#barra'), dopo = $('.mu-dopo'), cima = $('meta[name=theme-color]'), P = {}, avvisa = (n) => (e) => { console.warn(n, e); root.classList.add('senza-' + n); };
  P.storia = creaStoria(muro, { muro: true });
  for (const v of P.storia.vive) { v.sez.addEventListener('mf-strappo', () => v.s?.pausa()); v.sez.addEventListener('mf-intero', () => v.s?.accendi()); }          // mentre il manifesto si rompe la figura sta ferma: è carta
  casaOc.addEventListener('mf-vista', () => { try { P.apertura ? P.apertura.parti() : P.apertura = creaAperturaManifesto($('#oc'), { ...sala, subito: scrollY > 40 || !!location.hash }); } catch (e) { avvisa('apertura')(e); } }); casaOc.addEventListener('mf-via', () => P.apertura?.ferma());

  /** «Scegli il posto» da qualsiasi punto: il manifesto si strappa e c'è il teatro; «Torna» riporta esattamente qui */
  P.posti = (v) => { try { P.apertura ||= creaAperturaManifesto($('#oc'), { ...sala, spenta: true, subito: true }); return P.apertura.apriSala(v); } catch (e) { avvisa('apertura')(e); } };

  // la data: le lettere strappate e «Salva la data». Leggera: si carica appena il browser ha finito con l'apertura
  const sd = $('#informazioni'); if (sd) (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(() => import('../data/data.js').then((m) => { P.data = m.creaData(sd, { fermo, tendina: true }); }).catch(avvisa('data')), { timeout: 1200 });

  // i pezzi dopo il muro si caricano quando mancano una schermata e mezza
  const quando = (el, fa) => { if (!el) return; const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); fa(); } }, { rootMargin: '150% 0px 150% 0px' }); o.observe(el); };
  quando($('#domande'), () => import('../domande/domande.js').then((m) => m.creaDomande($('#domande'), { fermo })).then((d) => { P.domande = d; }).catch(avvisa('domande')));
  quando($('#fine'), () => import('../finale/finale.js').then((m) => m.creaFinale($('#fine'), { fermo })).then((d) => { P.finale = d; }).catch(avvisa('finale')));

  // testata, barra e colore dell'orologio seguono il manifesto che si vede
  let y0 = scrollY, tick = 0, ora = '', chi = 'm-oc';
  const colora = (f) => { if (f === ora) return; ora = f; const t = TINTE[f] || TINTE.rosso; root.style.backgroundColor = t; if (cima) cima.content = t; root.classList.toggle('su-carta', f === 'carta'); root.classList.toggle('su-rosso', f === 'rosso'); };
  const copre = (e, k) => { if (!e) return false; const r = e.getBoundingClientRect(), y = innerHeight * k; return r.top <= y && r.bottom > y; };
  function contorno() {
    tick = 0; if (fermo) { const m = [...muro.querySelectorAll('.mf')].findLast((e) => { const r = e.getBoundingClientRect(); return r.top <= 44 && r.bottom > 44; }); chi = m?.id || (scrollY > 60 ? '' : 'm-oc'); if (m) colora(m.dataset.fondo); }
    const y = scrollY, d = y - y0, fuori = !chi, inFine = fuori && copre($('#fine'), .5), inCoda = fuori && copre($('#coda'), .75);
    if (fuori) { const s = ['#domande', '#fine', '#coda'].map($).filter(Boolean).findLast((e) => { const r = e.getBoundingClientRect(); return r.top <= 44 && r.bottom > 44; }); colora(s?.dataset.fondo || (s?.id === 'coda' ? 'nero' : s?.hasAttribute('data-carta') ? 'carta' : 'rosso')); }
    const oltre = chi !== 'm-oc'; root.classList.toggle('oltre', oltre); root.classList.toggle('in-fine', inFine); const su = oltre && !inFine && !inCoda && chi !== 'informazioni'; if (barra && barra.classList.contains('on') !== su) { barra.classList.toggle('on', su); barra.inert = !su; }
    if (Math.abs(d) >= 4) { y0 = y; root.classList.toggle('via-testata', fuori && (dopo.firstElementChild || dopo).getBoundingClientRect().top < -8 && d > 0); }          // nel muro, e finché le domande stanno ferme, la testata resta: è il logo in cima al manifesto
  }
  const chiama = () => { if (!tick) tick = requestAnimationFrame(contorno); };
  addEventListener('mf-cambia', (e) => { chi = e.detail.id || ''; if (chi) { root.classList.remove('via-testata'); colora(e.detail.fondo); } chiama(); }); addEventListener('scroll', chiama, { passive: true }); addEventListener('resize', chiama);
  P.muro = creaMuro(muro, fermo ? { fermo } : {});
  chiama();

  P.vai = (id) => { if (P.muro.vai(id)) return true; const e = document.getElementById(id); if (!e) return false; const y = e.parentElement === dopo ? dopo.getBoundingClientRect().top + dopo.offsetHeight - e.offsetHeight : e.getBoundingClientRect().top; scrollTo({ top: scrollY + y, behavior: 'instant' }); return true;          /* le domande stanno ferme sotto l'ultimo manifesto finche' non e' strappato tutto: si arriva quando si vedono intere */ };
  return P;
}
