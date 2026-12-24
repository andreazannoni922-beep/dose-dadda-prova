// montaggio della prova: il muro strappa, ogni manifesto si accende quando si vede
import { creaStoria } from '../storia/storia.js'; import { creaAperturaManifesto } from '../apertura-c/js/apertura.js'; import { creaMuro } from '../muro/muro.js'; import { creaDomande } from '../domande/domande.js';
const $ = (s) => document.querySelector(s), root = document.documentElement, muro = $('#muro'), casaOc = $('#m-oc'), barra = $('#barra'), fermo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const storia = creaStoria(muro, { muro: true }); let AP = null;
casaOc.addEventListener('mf-vista', () => { AP ? AP.parti() : AP = window.AP = creaAperturaManifesto($('#oc'), { subito: scrollY > 40 }); }); casaOc.addEventListener('mf-via', () => AP?.ferma());
const cima = document.querySelector('meta[name=theme-color]'), TINTE = { rosso: '#b0261e', carta: '#efe8e2', nero: '#0e0b0a' };
const colora = (f) => { cima.content = TINTE[f] || TINTE.rosso; root.classList.toggle('su-carta', f === 'carta'); root.classList.toggle('su-rosso', f === 'rosso'); };
addEventListener('mf-cambia', (e) => { colora(e.detail.id ? e.detail.fondo : 'rosso'); const o = e.detail.id !== 'm-oc'; root.classList.toggle('oltre', o); barra.classList.toggle('on', o); barra.inert = !o; });

window.MURO = creaMuro(muro, fermo ? { fermo } : {}); window.STORIA = storia;
creaDomande($('#domande'), {}).catch((e) => console.error('domande', e.message));
/* nelle domande la testata si toglie scendendo e torna salendo; nel muro resta: e' il logo in cima al manifesto */
let y0 = scrollY; addEventListener('scroll', () => { const y = scrollY, d = y - y0; if (Math.abs(d) < 4) return; y0 = y; const dopo = $('.mu-dopo').getBoundingClientRect().top < -8; root.classList.toggle('via-testata', dopo && d > 0); }, { passive: true });
const vai = new URLSearchParams(location.search).get('vai'); if (vai) setTimeout(() => window.MURO.vai(vai) || document.getElementById(vai)?.scrollIntoView(), 400);
window.pronto = true;
