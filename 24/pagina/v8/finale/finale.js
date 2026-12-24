// finale.js · l'ultimo manifesto: loro due da vicino. La striscia è quella dell'apertura, già aperta sugli occhi e attaccata alla mano; scorrendo si allarga finché la carta esce dallo schermo e restano Dose e Dadda a colori veri.
// Il motore della stampa e la mano sono gli stessi dell'apertura (../stampa). Di suo c'è solo: il ritaglio più vicino, la corsa legata allo scorrimento, il colpo di luce, «Mandalo a un amico».
import { creaStampa } from '../stampa/stampa.js';
import { segueMano } from '../stampa/mano.js';

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, dolce = (t) => t * t * (3 - 2 * t);
const CLIP = { file: 'vicini.mp4', tel: 'vicini-tel.mp4', fps: 24, n: 96, w: 2484, h: 1440, anello: true, soggetti: [{ x: 0, y: 0, w: .5, h: 1 }, { x: .5, y: 0, w: .5, h: 1 }] };
const VERO = [1.06, 1.12], SITO = 'https://www.flamesfestival.it/', MSG = 'Il 28 gennaio Dose e Dadda sono al Carani di Sassuolo. Vieni con me?';

/**
 * el = .fi · opz: base (cartella del pezzo), posti () => ['F12', …], fermo
 * restituisce { parti, ferma, distruggi, stato, pronta }
 */
export function creaFinale(el, opz = {}) {
  const $ = (s) => el.querySelector(s), palco = $('.fi-palco'), tela = $('.fi-tela'), figure = [$('.fi-dose'), $('.fi-dadda')], testi = $('.fi-testi'), titolo = $('.fi-t'), stop = new AbortController(), { signal } = stop;
  const base = opz.base ? new URL(opz.base, document.baseURI).href : new URL('./', import.meta.url).href, calma = opz.fermo ?? matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, su = 0, corsa = 1, cima = 0, celle = [], p = -1, pv = 0, lampo = -1e9, fuori = false, morto = false;

  /* ── misure: le due <img> dicono dove stanno le persone, la tela combacia ── */
  const testaH = () => celle[0].h * .4125, occhi = () => (celle[0].y + celle[0].h * .289 + celle[1].y + celle[1].h * .300) / 2, largo = () => lim(testaH() * .44, 92, 290);
  function posa(w, h) {
    W = w; H = h; const r = palco.getBoundingClientRect(); celle = figure.map((f) => { const q = f.getBoundingClientRect(); return { x: q.left - r.left, y: q.top - r.top, h: q.height }; });
    cima = titolo.getBoundingClientRect().top - r.top; su = parseFloat(getComputedStyle(palco).top) * -1 || 0; corsa = Math.max(1, el.offsetHeight - palco.offsetHeight); return celle;
  }
  /** quanta corsa è passata, da 0 (il palco si è appena fermato) a 1 (sta per ripartire) */
  const passata = () => corsa < 8 ? 0 : lim((-el.getBoundingClientRect().top - su) / corsa);
  /** l'apertura che porta i due bordi, l'ombra e la pendenza fuori dallo schermo */
  const tutta = () => 2 * (Math.max(occhi(), H - occhi()) + 74 + .03 * W);

  const mano = segueMano(palco, { signal, calma, minimo: 90, apertura: largo, campo: () => [su + largo() * .5 + 20, Math.max(occhi(), cima - largo() * .42), cima - 8], giro: () => { const o = occhi(), t = testaH(); return [[o, 3.4], [o + t * .34, 2.6], [o + t * .05, 3], [o + t * .2, 2.2]]; } });
  const stile = {
    clip: CLIP, base, fondo: 'rosso', posa, sotto: 'ledwall', primo: calma ? null : { pc: base + 'primo.webp', tel: base + 'primo-tel.webp' }, fotogramma: 2, luce: [1.42, 1.72], colore: [...VERO], fermo: calma,
    buio: () => [cima - H * .10, cima + H * .10, .5], voce: () => [[celle[0].x + celle[0].h * .56, celle[0].y + celle[0].h * .41], [celle[1].x + celle[1].h * .39, celle[1].y + celle[1].h * .42]],
    ogni: passo, caduta: () => { el.classList.remove('fi-viva'); el.classList.add('fi-ferma'); },
  };
  const stampa = creaStampa(tela, stile);

  function passo(t, ms, s) {
    const dt = Math.min(.05, ms / 1000), q = passata(), prima = p; mano.passo(t, ms, s); if (p < 0) p = q; p += (q - p) * (1 - Math.exp(-dt * 15)); if (Math.abs(q - p) < .0004) p = q; pv += ((p - prima) / Math.max(dt, .004) - pv) * (1 - Math.exp(-dt * 10));
    const S = s.striscia, k = lim(p / .88), e = k < .5 ? k * (.62 + .76 * k) : 1 - (1 - k) * (.62 + .76 * (1 - k)), giu = dolce(lim(p / .26)), T = tutta(), respiro = Math.sin(t * .0011) * 7 * dolce(lim(k * 3)) * (1 - dolce(lim((k - .8) / .2)));
    if (k > 0) { S.y = mix(S.y, occhi(), giu); S.apertura = Math.max(mix(S.apertura, largo(), giu), mix(largo(), T, e)) + respiro; S.pendenza = mix(S.pendenza, -.03, dolce(k)); S.alza = lim(S.alza + Math.min(1, Math.abs(pv) * .9) + .35 * dolce(lim(k * 4))); S.gonfia *= 1 - giu; }
    // l'ultimo lembo esce: i fari battono sui volti, poi la luce si posa
    const vuoto = S.y + S.apertura / 2 > H + 6; if (vuoto && !fuori) lampo = t; fuori = vuoto || (fuori && S.y + S.apertura / 2 > H * .9); const u = (t - lampo) / 1000, f = u < 0 || u > 2.4 ? 0 : u < .07 ? u / .07 : Math.exp(-(u - .07) * 3.1);
    stile.colore = VERO.map((v) => v * (1 + .42 * f)); el.classList.toggle('fi-vera', fuori);
  }

  /* ── «Mandalo a un amico» ── */
  const esito = $('.fi-esito'), dice = (x) => { esito.textContent = x; }, posti = () => [].concat(opz.posti?.() || window.PAGINA?.posti || []).filter((x) => /^[A-Z]\d{1,2}$/.test(x)).slice(0, 4), link = () => SITO + (posti().length ? '?posto=' + posti().join(',') : '');
  const copia = async () => { try { await navigator.clipboard.writeText(MSG + ' ' + link()); dice('Link copiato.'); } catch { dice('Copia questo link: ' + link()); } };
  $('.fi-manda')?.addEventListener('click', async (e) => { e.preventDefault(); if (!navigator.share) return copia(); try { await navigator.share({ text: MSG, url: link() }); } catch (x) { if (x.name !== 'AbortError') copia(); } }, { signal });

  const pronta = (async () => {
    el.classList.add('fi-corre'); stampa.accendi({ salita: false }); if (!await stampa.pronta || signal.aborted) return false;
    if (calma) { posa(tela.clientWidth, tela.clientHeight); Object.assign(stampa.striscia, { y: occhi() + testaH() * .02, apertura: testaH() * 1.3, pendenza: -.03 }); stampa.disegna(); }
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('fi-viva'))); return true;
  })();
  return { pronta, stampa, mano, parti: () => { if (!morto) stampa.accendi({ salita: false }); }, ferma: () => stampa.spegni(), stato: () => ({ ...stampa.stato(), p: +p.toFixed(4), fuori, striscia: { ...stampa.striscia }, misure: { W, H, su, corsa, cima, occhi: celle.length ? occhi() : 0, testa: celle.length ? testaH() : 0 } }), distruggi() { morto = true; stop.abort(); stampa.distruggi(); el.classList.remove('fi-viva', 'fi-vera'); } };
}
