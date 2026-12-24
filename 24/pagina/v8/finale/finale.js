// finale.js · l'ultimo manifesto: loro due da vicino. La striscia è quella dell'apertura, già aperta sugli occhi e attaccata alla mano.
// Scorrendo si allarga e scopre i volti; quando arriva sopra le scritte, il pezzo di manifesto rimasto si stacca e cade: restano Dose e Dadda a colori veri. Tornando su, la carta torna al suo posto.
// Il motore della stampa e la mano sono gli stessi dell'apertura (../stampa). Di suo c'è solo: il ritaglio più vicino, la corsa legata allo scorrimento, la caduta, il colpo di luce, «Mandalo a un amico».
import { creaStampa } from '../stampa/stampa.js';
import { segueMano } from '../stampa/mano.js';

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, dolce = (t) => t * t * (3 - 2 * t);
const CLIP = { file: 'vicini.mp4', tel: 'vicini-tel.mp4', fps: 24, n: 96, w: 2484, h: 1845, anello: true, soggetti: [{ x: 0, y: 0, w: .5, h: 1 }, { x: .5, y: 0, w: .5, h: 1 }] };
const TESTA = .322, OCCHI = [.226, .234], BOCCA = [[.437, .320], [.304, .328]];                                        // dove stanno testa, occhi e bocche dentro il ritaglio (parti della sua altezza)
const VERO = [1.06, 1.12], STACCA = .62, RIATTACCA = .54, SITO = 'https://www.flamesfestival.it/', MSG = 'Il 28 gennaio Dose e Dadda sono al Carani di Sassuolo. Vieni con me?';

/**
 * el = .fi · opz: base (cartella del pezzo), posti () => ['F12', …], fermo
 * restituisce { parti, ferma, distruggi, stato, pronta }
 */
export function creaFinale(el, opz = {}) {
  const $ = (s) => el.querySelector(s), palco = $('.fi-palco'), tela = $('.fi-tela'), figure = [$('.fi-dose'), $('.fi-dadda')], titolo = $('.fi-t'), stop = new AbortController(), { signal } = stop;
  const base = opz.base ? new URL(opz.base, document.baseURI).href : new URL('./', import.meta.url).href, calma = opz.fermo ?? matchMedia('(prefers-reduced-motion: reduce)').matches, piccolo = matchMedia('(max-aspect-ratio: 4/5)').matches && Math.min(innerWidth, innerHeight) < 700;
  let W = 0, H = 0, su = 0, corsa = 1, cima = 0, celle = [], p = -1, vp = 0, giuPezzo = 0, vGiu = 0, staccato = false, lampo = -1e9, morto = false, viva = false;

  /* ── misure: le due <img> dicono dove stanno le persone, la tela combacia ── */
  const testaH = () => celle[0].h * TESTA, occhi = () => (celle[0].y + celle[0].h * OCCHI[0] + celle[1].y + celle[1].h * OCCHI[1]) / 2, largo = () => lim(testaH() * .44, 92, 290), soglia = () => cima - 14 - W * .022;
  function posa(w, h) {
    W = w; H = h; const r = palco.getBoundingClientRect(); celle = figure.map((f) => { const q = f.getBoundingClientRect(); return { x: q.left - r.left, y: q.top - r.top, h: q.height }; });
    cima = titolo.getBoundingClientRect().top - r.top; su = parseFloat(getComputedStyle(palco).top) * -1 || 0; corsa = Math.max(1, el.offsetHeight - palco.offsetHeight); return celle;
  }
  /** quanta corsa è passata, da 0 (il palco si è appena fermato) a 1 (sta per ripartire) */
  const passata = () => corsa < 8 ? 0 : lim((-el.getBoundingClientRect().top - su) / corsa);

  const mano = segueMano(palco, { signal, calma, minimo: 90, apertura: largo, campo: () => [su + largo() * .5 + 20, Math.max(occhi(), cima - largo() * .42), cima - 8], giro: () => { const o = occhi(), t = testaH(); return [[o, 3.4], [o + t * .34, 2.6], [o + t * .05, 3], [o + t * .2, 2.2]]; } });
  const stile = {
    clip: CLIP, base, tel: piccolo || !!navigator.connection?.saveData, fondo: 'rosso', posa, sotto: 'ledwall', primo: { pc: base + 'primo.webp', tel: base + 'primo-tel.webp' }, luce: opz.luce || [1.22, 1.60], colore: [...VERO], fermo: calma,
    buio: () => [Math.min(occhi() + testaH() * .52, cima - H * .05), cima + H * .05, .22], piede: [.97, 1], voce: () => BOCCA.map(([x, y], i) => [celle[i].x + celle[i].h * x, celle[i].y + celle[i].h * y]),
    ogni: passo, caduta: () => { el.classList.remove('fi-viva'); if (!viva) el.classList.add('fi-ferma'); },
  };
  const stampa = creaStampa(tela, stile);

  /** con riduci movimento: una fotografia, con la striscia ferma e larga da sopra i capelli fino al titolo. Se il bordo di sopra finirebbe sotto la testata, resta fuori */
  const fotografia = () => { stampa.disegna(); const o = occhi(), h = testaH(), su1 = o - h * .60, a = su1 < su + 84 ? -60 - W * .03 : su1, b = Math.min(o + h * .66, soglia()); Object.assign(stampa.striscia, { y: (a + b) / 2, apertura: b - a, pendenza: -.03, avanza: 1, alza: .3 }); stampa.disegna(); };

  function passo(t, ms, s) {
    if (calma) return;
    const dt = Math.min(.05, ms / 1000), q = passata(), prima = p; mano.passo(t, ms, s); if (p < 0) { p = q; staccato = q > STACCA; giuPezzo = +staccato; } p += (q - p) * (1 - Math.exp(-dt * 15)); if (Math.abs(q - p) < .0004) p = q; vp += ((p - Math.max(prima, 0)) / Math.max(dt, .004) - vp) * (1 - Math.exp(-dt * 10));
    const S = s.striscia, k = lim(p / (STACCA - .04)), segue = dolce(lim(k / .3)), e = k * (.55 + .45 * k), l = largo() / 2, o = occhi(), fiato = Math.sin(t * .0011) * 6 * dolce(lim(k * 3));
    if (k > 0) {
      // i due bordi: quello sopra scopre i capelli ed esce, quello sotto scende fino a sopra le scritte
      const a = mix(S.y - S.apertura / 2, mix(o - l, -74 - W * .02, e * (1.7 - .7 * e)), segue) - fiato, b = mix(S.y + S.apertura / 2, mix(o + l, soglia(), e), segue) + fiato * (1 - dolce(lim((k - .8) / .2)) * .5);
      S.y = (a + b) / 2; S.apertura = Math.max(60, b - a); S.pendenza = mix(S.pendenza, -.03, dolce(k)); S.alza = lim(S.alza + Math.min(1, Math.abs(vp) * .9) + .3 * dolce(lim(k * 4))); S.gonfia *= 1 - segue;
    }
    // l'ultimo pezzo si stacca e cade con il suo peso; tornando su, risale
    if (!staccato && p > STACCA) staccato = true; else if (staccato && p < RIATTACCA) { staccato = false; vGiu = 0; }
    const era = giuPezzo; if (staccato) { if (giuPezzo < 1) { vGiu += 7.6 * dt; giuPezzo = Math.min(1, giuPezzo + (vGiu + .25) * dt); } } else if (giuPezzo > 0) { giuPezzo *= Math.exp(-dt * 9); if (giuPezzo < .002) giuPezzo = 0; }
    if (giuPezzo >= 1) vGiu = 0; const c = giuPezzo; s.fogli.basso = [-W * .012 * c, c * (H - soglia() + 90 + W * .03), -.05 * c]; if (c > 0) S.alza = Math.max(S.alza, lim(c * 5));
    // l'ultimo lembo esce: i fari battono sui volti, poi la luce si posa
    if (staccato && era < .8 && c >= .8) lampo = t; const u = (t - lampo) / 1000, f = u < 0 || u > 2.4 ? 0 : u < .08 ? u / .08 : Math.exp(-(u - .08) * 2.9);
    stile.colore = VERO.map((v) => v * (1 + .42 * f)); el.classList.toggle('fi-vera', c >= .8);
  }

  /* ── «Mandalo a un amico» ── */
  const esito = $('.fi-esito'), dice = (x) => { esito.textContent = x; }, posti = () => [].concat(opz.posti?.() || window.PAGINA?.posti || []).filter((x) => /^[A-Z]\d{1,2}$/.test(x)).slice(0, 4), link = () => SITO + (posti().length ? '?posto=' + posti().join(',') : '');
  const copia = async () => { try { await navigator.clipboard.writeText(MSG + ' ' + link()); dice('Link copiato.'); } catch { dice('Copia questo link: ' + link()); } };
  $('.fi-manda')?.addEventListener('click', async (e) => { e.preventDefault(); if (!navigator.share) return copia(); try { await navigator.share({ text: MSG, url: link() }); } catch (x) { if (x.name !== 'AbortError') copia(); } }, { signal });

  const pronta = (async () => {
    el.classList.add(calma ? 'fi-ferma' : 'fi-corre'); stampa.accendi({ salita: false }); if (!await stampa.pronta || signal.aborted) return false;
    if (calma) { stampa.spegni(); fotografia(); addEventListener('resize', () => requestAnimationFrame(fotografia), { signal, passive: true }); }
    requestAnimationFrame(() => requestAnimationFrame(() => { viva = true; el.classList.add('fi-viva'); })); return true;
  })();
  return { pronta, stampa, mano, parti: () => { if (!morto && !calma) stampa.accendi({ salita: false }); }, ferma: () => stampa.spegni(), stato: () => ({ ...stampa.stato(), p: +p.toFixed(4), cade: +giuPezzo.toFixed(3), staccato, colore: stile.colore.map((v) => +v.toFixed(2)), striscia: { ...stampa.striscia }, misure: { W, H, su, corsa, cima, soglia: celle.length ? soglia() : 0, occhi: celle.length ? occhi() : 0, testa: celle.length ? testaH() : 0 } }), distruggi() { morto = true; stop.abort(); stampa.distruggi(); el.classList.remove('fi-viva', 'fi-vera'); } };
}
