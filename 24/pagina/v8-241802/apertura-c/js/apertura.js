// apertura.js · il primo manifesto della pagina: Dose e Dadda giganti, stampati in nero e carta sul rosso Flames, che ridono e parlano.
// Una striscia strappata all'altezza degli occhi fa vedere sotto loro due a colori veri: è il «senza filtri». La striscia segue la mano.
// Scorrendo verso i posti il manifesto si apre in due lungo quella striscia (evento «mf-passo» del muro): metà su, metà giù con le scritte.
import { creaStampa } from '../../stampa/stampa.js';
import { segueMano } from '../../stampa/mano.js';
import { creaPlatea } from './platea.js';

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), dolce = (t) => t * t * (3 - 2 * t), corre = (v) => v * v * (1.7 - .7 * v);
/** rete lenta o risparmio dati: filmato piccolo, e la sala si prepara solo quando la mano arriva sul bottone. Safari non dice com'è la rete: si guarda quanto ci hanno messo i file già arrivati */
const rete = navigator.connection, lenta = () => { if (rete?.saveData || /2g|3g/.test(rete?.effectiveType || '')) return true; let b = 0, ms = 0; for (const e of performance.getEntriesByType('resource')) if (e.transferSize > 2e4) { b += e.transferSize; ms += e.responseEnd - e.requestStart; } return ms > 200 && b * 8 / ms < 1500; };

/**
 * sezione = .ap · clip = cartella con loro.mp4, loro-tel.mp4 e clip.json · primi = cartella con i primi fotogrammi · dati = cartella della sala · subito = niente ingresso
 * tre = indirizzo di three.module.js · spenta = si crea senza accenderla (quando «Scegli il posto» si tocca più in basso e il manifesto non si è ancora visto)
 * restituisce { parti, ferma, apre(p), cedi(dove), riprendi(), manifesto(), lettere(), primo(), apriSala(posti), stato, distruggi, pronta, stampa, platea }. Se nella pagina c'è la sezione dei posti (.ps) la versione a finestra (platea) non si crea. Eventi sulla sezione: «ap-stato» { stato, aperta }, «ap-posto» { posti: ['I18', 'I19'] }
 */
export function creaAperturaManifesto(sezione, { clip = new URL('../../manifesti/clip/', import.meta.url).href, primi = new URL('../../stampa/primi/', import.meta.url).href, dati = new URL('../teatro/', import.meta.url).href, tre, subito = false, spenta = false } = {}) {
  const $ = (s) => sezione.querySelector(s), tela = $('.ap-tela'), figure = [$('.ap-dose'), $('.ap-dadda')], testi = $('.ap-testi'), calma = matchMedia('(prefers-reduced-motion: reduce)').matches, stop = new AbortController(), { signal } = stop;
  const alto = () => innerWidth / innerHeight <= .8, basso = () => !alto() && innerHeight <= 520; let W = 0, H = 0, cima = 0, lett = 0, testa = 86, celle = [];
  /** le misure sono quelle del CSS: le due <img> dicono dove stanno le persone, così la tela combacia e senza WebGL non cambia niente */
  function posa(w, h) { W = w; H = h; const r = tela.getBoundingClientRect(); celle = figure.map((f) => { const q = f.getBoundingClientRect(); return { x: q.left - r.left, y: q.top - r.top, h: q.height }; }); if (!testi.style.transform) { cima = testi.getBoundingClientRect().top - r.top; lett = $('.ap-let-2').getBoundingClientRect().height; } testa = (alto() ? 58 : 80) - r.top + sezione.getBoundingClientRect().top; return celle; }
  const occhi = () => (celle[0].y + celle[0].h * .219 + celle[1].y + celle[1].h * .266) / 2, testaH = () => celle[0].h / 3.72, largo = () => lim(testaH() * .47, 92, 250);
  const mano = segueMano(sezione, { rif: tela, signal, calma, minimo: 90, apertura: largo, campo: () => [testa + largo() * .5, Math.max(occhi(), (basso() ? H : cima) - largo() * .42), basso() ? 1e9 : cima + 8], giro: () => { const o = occhi(), t = testaH(); return [[o, 3.4], [o + t * .42, 2.6], [o + t * .06, 3], [Math.min(o + t * .86, (basso() ? H : cima) - largo() * .42), 2.2]]; } });
  const buio = (w, h) => basso() ? [h * 2, h * 2 + 1, 1] : [cima - h * .10, cima + h * .10, .46];
  const stampa = creaStampa(tela, {
    clip: 'loro', base: clip, fondo: 'rosso', alfa: true, posa, sotto: 'ledwall', primo: { pc: primi + 'loro.webp', tel: primi + 'loro-tel.webp' }, luce: [2.05, 2.5], colore: [1.28, 1.34], fermo: calma, tel: lenta() || undefined,
    piede: () => { if (!alto() || platea?.attesa || ceduta) return 2; const c = celle[1], l = lett, via = passo ? 1.4 * dolce(passo) : 0; return [(cima + l * .84 - c.y) / c.h + via, (cima + l + 92 - c.y) / c.h + via]; }, buio, voce: () => [[celle[0].x + celle[0].h * .52, celle[0].y + celle[0].h * .29], [celle[1].x + celle[1].h * .36, celle[1].y + celle[1].h * .33]],
    ogni: (t, dt, s) => { if (passo || ceduta) return; if (!platea?.passo(t, s)) mano.passo(t, dt, s); }, caduta: () => sezione.classList.remove('ap-viva'),
  });
  const manifesto = () => { const r = tela.getBoundingClientRect(); return { W: r.width, H: r.height, top: r.top, left: r.left, celle: stampa.celle, buio: buio(r.width, r.height), colore: [1.28, 1.34] }; };
  const primo = () => primi + (stampa.stato().tel ? 'loro-tel.webp' : 'loro.webp'), casa = sezione.closest('.mf'), conPosti = !!casa?.parentNode.querySelector(':scope>.ps');
  const platea = conPosti ? null : creaPlatea(sezione, { stampa, mano, manifesto, dati, tre, calma, lenta, signal, primo });

  /* ── il manifesto si apre in due: p da 0 (intero) a 1 (via). Lo comanda lo scorrimento, avanti e indietro. Sotto c'è la sala; finché non è pronta restano loro due a colori veri ── */
  let passo = 0, nato = null, ceduta = false; const intera = () => { stampa.fogli.alto = [0, 0, 0]; stampa.fogli.basso = [0, 0, 0]; stampa.fogli.sotto = 1; testi.style.transform = testi.style.transformOrigin = ''; };
  const scoperta = () => { const m = casa?.parentNode.querySelector(':scope>.mf[data-mu=sotto]'); return !m?.classList.contains('ps') || m.dataset.sala === 'si'; };
  function apre(p) {
    const s = stampa.striscia, F = stampa.fogli; if (p <= 0) { if (nato) { nato = null; passo = 0; intera(); Object.assign(s, { alza: 0 }); mano.libera(true); stampa.disegna(); } return null; }
    const m = manifesto(), { W, H, top, left } = m;
    if (!nato) { mano.salta(); if (mano.y === null) mano.passo(performance.now(), 16, stampa); mano.libera(false); nato = { y: s.y, ap: s.apertura, pe: s.pendenza }; const o = testi.getBoundingClientRect(); testi.style.transformOrigin = `${left + W / 2 - o.left}px ${top + H - o.top}px`; }
    passo = p; const presa = dolce(lim(p / .17)), a = corre(lim((p - .07) / .80)), b = corre(lim((p - .16) / .84)), ap = nato.ap * (1 + .55 * presa);
    Object.assign(s, { y: nato.y, apertura: ap, pendenza: nato.pe - .034 * presa, avanza: 1, alza: presa, gonfia: 0 }); F.sotto = scoperta() ? 0 : 1;
    F.alto = [-W * .07 * a, -(nato.y + ap / 2 + W * .09 + 60) * a, -.17 * a]; F.basso = [W * .05 * b, (H - nato.y + ap / 2 + W * .065 + 60) * b, .12 * b];
    testi.style.transform = b ? `translate3d(${F.basso[0].toFixed(2)}px,${F.basso[1].toFixed(2)}px,0) rotate(${F.basso[2].toFixed(5)}rad)` : ''; return [top + nato.y - s.pendenza * W / 2, top + nato.y + s.pendenza * W / 2];
  }
  casa?.addEventListener('mf-passo', (e) => { if (!sezione.classList.contains('ap-viva') || stampa.stato().morto || calma) return; e.preventDefault(); const l = apre(e.detail.p); if (l) e.detail.linea = l; }, { signal });
  /** la tela con loro due a colori veri, senza carta: finché la sala non è pronta la prende la sezione dei posti (cedi), poi torna a casa (riprendi) */
  const cedi = (dove) => { if (ceduta || stampa.stato().morto || !sezione.classList.contains('ap-viva')) return false; ceduta = true; dove.append(tela); const via = 3 * innerHeight + 900; Object.assign(stampa.striscia, { y: innerHeight / 2, apertura: 120, pendenza: 0, avanza: 1, alza: 0, gonfia: 0 }); stampa.fogli.alto = [0, -via, 0]; stampa.fogli.basso = [0, via, 0]; stampa.fogli.sotto = 1; stampa.disegna(); stampa.accendi({ salita: false }); return true; };
  const riprendi = (accesa) => { if (!ceduta) return; ceduta = false; figure[1].after(tela); if (nato) { const p = passo; apre(p); } else { intera(); mano.passo(performance.now(), 16, stampa); } stampa.disegna(); if (!accesa) stampa.spegni(); };
  const pronta = (async () => {
    if (!subito && !calma && !spenta) mano.strappa({ attesa: 500, durata: 640 }); if (spenta) stampa.carica(); else stampa.accendi({ salita: false }); if (!await stampa.pronta || signal.aborted) return false;
    if (calma) { mano.passo(performance.now(), 16, stampa); stampa.disegna(); } requestAnimationFrame(() => requestAnimationFrame(() => sezione.classList.add('ap-viva'))); return true;
  })();
  if (platea) pronta.then((si) => { if (si && !platea.link()) setTimeout(() => platea.scalda(), subito ? 600 : 1500); });
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => mano.salta(), { signal, passive: true });
  return { stampa, mano, pronta, platea, apre, cedi, riprendi, manifesto, primo, lenta, lettere: () => { const s = $('.ap-let-2'); return { w: s.viewBox.baseVal.width, h: s.viewBox.baseVal.height, tracciati: [...s.querySelectorAll('path')].map((p) => [...(p.getAttribute('transform') || '').match(/-?[\d.]+/g).map(Number), p.getAttribute('d')]) }; },
    parti() { if (!platea?.aperta && !ceduta) stampa.accendi({ salita: false }); }, ferma() { if (!platea?.aperta && !ceduta) stampa.spegni(); }, apriSala: (posti) => platea?.apri(posti), stato: () => ({ ...stampa.stato(), passo, ceduta, striscia: { ...stampa.striscia }, sala: platea?.stato() }), distruggi() { stop.abort(); stampa.distruggi(); } };
}
