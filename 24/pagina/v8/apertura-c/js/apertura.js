// apertura.js · il primo manifesto della pagina: Dose e Dadda giganti, stampati in nero e carta sul rosso Flames, che ridono e parlano.
// Una striscia strappata all'altezza degli occhi fa vedere sotto loro due a colori veri: è il «senza filtri». La striscia segue la mano.
import { creaStampa } from '../../stampa/stampa.js';
import { segueMano } from '../../stampa/mano.js';

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/**
 * sezione = .ap · clip = cartella con loro.mp4, loro-tel.mp4 e clip.json · primi = cartella con i primi fotogrammi · subito = niente ingresso
 * restituisce { parti, ferma, stato, distruggi, pronta, stampa }
 */
export function creaAperturaManifesto(sezione, { clip = new URL('../../manifesti/clip/', import.meta.url).href, primi = new URL('../../stampa/primi/', import.meta.url).href, subito = false } = {}) {
  const $ = (s) => sezione.querySelector(s), tela = $('.ap-tela'), figure = [$('.ap-dose'), $('.ap-dadda')], testi = $('.ap-testi'), calma = matchMedia('(prefers-reduced-motion: reduce)').matches, stop = new AbortController(), { signal } = stop;
  const alto = () => innerWidth / innerHeight <= .8, basso = () => !alto() && innerHeight <= 520; let W = 0, H = 0, cima = 0, testa = 86, celle = [];
  /** le misure sono quelle del CSS: le due <img> dicono dove stanno le persone, così la tela combacia e senza WebGL non cambia niente */
  function posa(w, h) { W = w; H = h; const r = sezione.getBoundingClientRect(); celle = figure.map((f) => { const q = f.getBoundingClientRect(); return { x: q.left - r.left, y: q.top - r.top, h: q.height }; }); cima = testi.getBoundingClientRect().top - r.top; testa = alto() ? 58 : 80; return celle; }
  const occhi = () => (celle[0].y + celle[0].h * .219 + celle[1].y + celle[1].h * .266) / 2, testaH = () => celle[0].h / 3.72, largo = () => lim(testaH() * .47, 92, 250);
  const mano = segueMano(sezione, { signal, calma, minimo: 90, apertura: largo, campo: () => [testa + largo() * .5, Math.max(occhi(), (basso() ? H : cima) - largo() * .42), basso() ? 1e9 : cima + 8], giro: () => { const o = occhi(), t = testaH(); return [[o, 3.4], [o + t * .42, 2.6], [o + t * .06, 3], [Math.min(o + t * .86, (basso() ? H : cima) - largo() * .42), 2.2]]; } });
  const stampa = creaStampa(tela, {
    clip: 'loro', base: clip, fondo: 'rosso', posa, sotto: 'ledwall', primo: { pc: primi + 'loro.webp', tel: primi + 'loro-tel.webp' }, luce: [2.05, 2.5], colore: [1.28, 1.34], fermo: calma,
    piede: () => { if (!alto()) return 2; const c = celle[1], l = testi.querySelector('.ap-let-2').getBoundingClientRect().height; return [(cima + l * .84 - c.y) / c.h, (cima + l + 92 - c.y) / c.h]; }, buio: (w, h) => basso() ? [h * 2, h * 2 + 1, 1] : [cima - h * .10, cima + h * .10, .46], voce: () => [[celle[0].x + celle[0].h * .52, celle[0].y + celle[0].h * .29], [celle[1].x + celle[1].h * .36, celle[1].y + celle[1].h * .33]],
    ogni: (t, dt, s) => mano.passo(t, dt, s), caduta: () => sezione.classList.remove('ap-viva'),
  });
  const pronta = (async () => {
    if (!subito && !calma) mano.strappa({ attesa: 500, durata: 640 }); stampa.accendi({ salita: false }); if (!await stampa.pronta || signal.aborted) return false;
    if (calma) { mano.passo(performance.now(), 16, stampa); stampa.disegna(); } requestAnimationFrame(() => requestAnimationFrame(() => sezione.classList.add('ap-viva'))); return true;
  })();
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => mano.salta(), { signal, passive: true });
  return { stampa, mano, pronta, parti: () => stampa.accendi({ salita: false }), ferma: () => stampa.spegni(), stato: () => ({ ...stampa.stato(), striscia: { ...stampa.striscia } }), distruggi() { stop.abort(); stampa.distruggi(); } };
}
