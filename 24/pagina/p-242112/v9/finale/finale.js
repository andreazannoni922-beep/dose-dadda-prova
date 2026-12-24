// finale.js · l'ultimo manifesto. Entra intero, con la striscia dell'apertura già aperta sugli occhi di Dose e Dadda; appena si ferma, uno strappo solo, da bordo a bordo, porta via il rosso (strappo.js): restano loro due a colori veri.
// In basso resta attaccato il lembo chiaro con le parole, in alto il pezzo rosso dietro al logo. Tornando su il foglio torna al suo posto.
// Il motore della stampa e la mano sono gli stessi dell'apertura (../stampa). Di suo c'è solo: il ritaglio più vicino, lo strappo, il colpo di luce, «Mandalo a un amico».
import { creaStampa } from '../stampa/stampa.js';
import { segueMano } from '../stampa/mano.js';
import { creaStrappo } from './strappo.js';

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, dolce = (t) => t * t * (3 - 2 * t);
const CLIP = { file: 'vicini.mp4', tel: 'vicini-tel.mp4', fps: 24, n: 120, w: 2484, h: 1845, anello: true, soggetti: [{ x: 0, y: 0, w: .5, h: 1 }, { x: .5, y: 0, w: .5, h: 1 }] };
const TESTA = .322, OCCHI = [.266, .274], BOCCA = [[.437, .320], [.304, .328]];                                        // dove stanno testa, centro della striscia (tra occhi e bocca) e bocche dentro il ritaglio (parti della sua altezza)
const VERO = [1, 1.03], PARTE = .10, TORNA = .05, DURA = 1080, RIENTRA = 640,          // a che punto della corsa parte lo strappo e a che punto, tornando su, il foglio rientra; quanto durano (millisecondi)
  MSG = 'Il 28 gennaio Dose e Dadda sono al Carani di Sassuolo. Vieni con me?';

/** L'INDIRIZZO DELLA SERATA: si cambia solo qui (e nel link di pezzo.html, che serve a chi non ha JavaScript). Nelle copie di prova vale l'indirizzo della copia stessa: chi riceve il link apre la serata */
export const SITO = 'https://www.flamesfestival.it/dose-dadda';
const vero = /(^|\.)flamesfestival\.it$/.test(location.hostname);
function indirizzo(posti = []) { const u = new URL(vero ? SITO : location.href); u.hash = ''; u.searchParams.delete('posto'); const x = u.href.replace(/\?$/, ''); return posti.length ? x + (x.includes('?') ? '&' : '?') + 'posto=' + posti.join(',') : x; }

const $0 = (el, s) => el.querySelector(s);

/** LA GRANA DA PELLICOLA, uguale su tutta la tela (volti, vestiti, parete, carta): 24 volte al secondo, in tinta neutra. È lei che dà definizione alla ripresa ingrandita: sui volti non c'è nessun'altra lavorazione.
 *  Si posa sopra il disegno del motore, nello stesso istante e nella stessa tela: dove il punto è chiaro aggiunge, dove è scuro toglie in proporzione */
function pellicola(tela, forza = .034) {
  let gl = null, p = null, t = null, ds = null;
  const prepara = () => {
    gl = tela.getContext('webgl2'); if (!gl || gl.isContextLost()) return false; p = gl.createProgram();
    for (const [k, s] of [[gl.VERTEX_SHADER, 'void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}'], [gl.FRAGMENT_SHADER, 'precision highp float;uniform highp sampler2D n;uniform vec3 d;out vec4 o;void main(){float g=(textureLod(n,(gl_FragCoord.xy+d.xy)/256.,0.).r-.5)*d.z;o=vec4(vec3(max(g,0.)*.42),1.+min(g,0.));}']]) { const x = gl.createShader(k); gl.shaderSource(x, '#version 300 es\n' + s); gl.compileShader(x); gl.attachShader(p, x); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('grana', gl.getProgramInfoLog(p)); return false; }
    // 256x256 punti a caso, appena ammorbiditi: un granello è largo un punto e mezzo dello schermo
    const N = 256, a = new Float32Array(N * N), b = new Float32Array(N * N); let s = 90817; const r = () => { s = (s + 0x6D2B79F5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    for (let i = 0; i < a.length; i++) a[i] = Math.sqrt(-2 * Math.log(1 - r() * .99999)) * Math.cos(6.2831853 * r());
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) b[y * N + x] = a[y * N + x] * .56 + .22 * (a[y * N + ((x + 1) & 255)] + a[y * N + ((x + 255) & 255)]);
    let q = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = a[y * N + x] = b[y * N + x] * .56 + .22 * (b[((y + 1) & 255) * N + x] + b[((y + 255) & 255) * N + x]); q += v * v; }
    q = 32 / Math.sqrt(q / a.length); const o = new Uint8Array(N * N); for (let i = 0; i < o.length; i++) o[i] = lim(127.5 + a[i] * q, 0, 255);
    gl.activeTexture(gl.TEXTURE4); t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, N, N, 0, gl.RED, gl.UNSIGNED_BYTE, o); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.useProgram(p); gl.uniform1i(gl.getUniformLocation(p, 'n'), 4); ds = gl.getUniformLocation(p, 'd'); return true;
  };
  return () => {
    if (gl === false || (!gl && !prepara())) { gl = false; return; }
    const k = Math.floor(performance.now() / 41.7); gl.useProgram(p); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform3f(ds, (k * 97) % 256, (k * 57) % 256, forza / .1255 * (devicePixelRatio > 1.4 ? 1 : .8));
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.SRC_ALPHA, gl.ZERO, gl.ONE); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE3);
  };
}

/** il manifesto vivo: esiste solo mentre il finale è vicino allo schermo (lo crea e lo libera creaFinale). caduto() = la scheda grafica se l'è ripreso */
function monta(el, opz, caduto) {
  const grana = pellicola($0(el, '.fi-tela'));
  const $ = (s) => el.querySelector(s), palco = $('.fi-palco'), tela = $('.fi-tela'), figure = [$('.fi-dose'), $('.fi-dadda')], lembo = $('.fi-lembo'), stop = new AbortController(), { signal } = stop;
  const base = opz.base ? new URL(opz.base, document.baseURI).href : new URL('./', import.meta.url).href, calma = opz.fermo ?? matchMedia('(prefers-reduced-motion: reduce)').matches, piccolo = matchMedia('(max-aspect-ratio: 4/5)').matches && Math.min(innerWidth, innerHeight) < 700, dito = matchMedia('(hover: none) and (pointer: coarse)').matches;
  let W = 0, H = 0, su = 0, corsa = 1, cima = 0, rosso = 0, celle = [], p = -1, aperto = false, q = 0, lampo = -1e9, morto = false, viva = false, forzato = null;

  /* ── misure: le due <img> dicono dove stanno le persone, il lembo dove finisce il manifesto; la tela combacia ── */
  const testaH = () => celle[0].h * TESTA, occhi = () => (celle[0].y + celle[0].h * OCCHI[0] + celle[1].y + celle[1].h * OCCHI[1]) / 2, largo = () => lim(testaH() * .497, 86, 320);          // dalle sopracciglia a sotto il labbro: il bordo non taglia mai la bocca, e la bocca non è mai stampata
  function posa(w, h) {
    W = w; H = h; const r = palco.getBoundingClientRect(), s = getComputedStyle(el); celle = figure.map((f) => { const q = f.getBoundingClientRect(); return { x: q.left - r.left, y: q.top - r.top, h: q.height }; });
    su = parseFloat(getComputedStyle(palco).top) * -1 || 0; cima = lembo.offsetTop; rosso = su + misuraFascia(); corsa = Math.max(1, el.offsetHeight - palco.offsetHeight); return celle;
  }
  /** --fascia in punti: la dice un pezzo invisibile alto così */
  const metro = document.createElement('i'); metro.style.cssText = 'position:absolute;visibility:hidden;width:0;padding-top:max(0px,var(--fascia));margin-top:min(0px,var(--fascia))'; palco.append(metro); const misuraFascia = () => { const c = getComputedStyle(metro); return parseFloat(c.paddingTop) + parseFloat(c.marginTop); };
  /** quanta corsa è passata, da 0 (il palco si è appena fermato) a 1 (sta per ripartire) */
  const passata = () => corsa < 8 ? 0 : lim((-el.getBoundingClientRect().top - su) / corsa);

  const mano = segueMano(palco, { signal, calma, minimo: 86, apertura: largo, campo: () => [su + largo() * .5 + 20, Math.max(occhi(), cima - largo() * .7), cima - 8], giro: () => { const o = occhi(), t = testaH(); return dito ? [[o, 3], [o - t * .012, 3]] : [[o, 3.4], [o - t * .02, 3], [o, 2.6], [o - t * .012, 2.4]]; } });
  if (dito) mano.libera(false);          // col dito si scorre: la striscia resta sugli occhi. Da sola respira di un soffio verso l'alto e torna: più giù di così non scende mai
  const stile = {
    clip: CLIP, base, tel: piccolo || !!navigator.connection?.saveData, fondo: 'rosso', posa, sotto: 'ledwall', primo: { pc: base + 'primo.webp', tel: base + 'primo-tel.webp' }, luce: opz.luce || [1.85, 2.20], curva: opz.curva || [1, .95],          // gli stessi toni della storia: volti bianco carta, capelli e barba neri con le luci dentro
    colore: [...VERO], fermo: calma,
    voce: () => BOCCA.map(([x, y], i) => [celle[i].x + celle[i].h * x, celle[i].y + celle[i].h * y]), ogni: passo, suTempo: grana, caduta: () => { el.classList.remove('fi-viva', 'fi-vera'); if (!viva) el.classList.add('fi-ferma'); strappo?.distruggi(); caduto(); },          // scheda grafica persa: tornano le due figure ferme e il lembo strappato
  };
  /** tutto strappato: sotto il pezzo rosso in alto si vede il vero fino al lembo */
  const aperta = () => { const giu = H + 260; return { y: (rosso + giu) / 2, apertura: giu - rosso, pendenza: -.010, avanza: 1, alza: .3, gonfia: 0 }; };
  let strappo = null; const stampa = creaStampa(tela, stile); if (!calma && !morto) strappo = creaStrappo(palco, { tela, lembo, foglia: $('.fi-carta'), aperta });

  const spalanca = () => Object.assign(stampa.striscia, aperta());
  /** il manifesto com'è adesso, grana compresa, diventa il foglio da strappare; la tela torna subito a quello che c'è sotto (il motore ridisegna solo se cambia qualcosa: qui bisogna chiederglielo) */
  const stampo = () => { stampa.disegna(); if (!stampa.video) grana(); };          // col filmato la grana la posa già il motore (suTempo)
  const scatta = () => { stampo(); strappo.fotografa(); spalanca(); stampo(); };
  const fotografia = () => { stampa.disegna(); spalanca(); stampo(); };

  function passo(t, ms, s) {
    if (calma) return;
    const dt = Math.min(.05, ms / 1000), v = passata(); mano.passo(t, ms, s); if (p < 0) { p = v; if (v > PARTE) { aperto = true; q = 1; strappo.posa(1, t); } else strappo.posa(0, t); } p += (v - p) * (1 - Math.exp(-dt * 18)); if (Math.abs(v - p) < .0004) p = v;
    if (!aperto && p > PARTE) { aperto = true; if (q <= 0) scatta(); }
    else if (aperto && p < TORNA) { aperto = false; if (q >= 1) scatta(); }
    const era = q; if (forzato !== null) q = forzato; else q = aperto ? Math.min(1, q + ms / DURA) : Math.max(0, q - ms / RIENTRA);
    if (q > 0) spalanca(); if (q !== era || forzato !== null) strappo.posa(q, t);
    // l'ultimo pezzo di carta lascia lo schermo: i fari battono sui volti, poi la luce si posa
    if (aperto && era < .86 && q >= .86) lampo = t; const k = (t - lampo) / 1000, f = k < 0 || k > 2.4 ? 0 : k < .08 ? k / .08 : Math.exp(-(k - .08) * 2.9);
    stile.colore = VERO.map((v) => v * (1 + .42 * f)); el.classList.toggle('fi-vera', q >= 1);
  }


  const pronta = (async () => {
    if (!calma) el.classList.remove('fi-ferma'); el.classList.add(calma ? 'fi-ferma' : 'fi-corre'); stampa.accendi({ salita: false }); if (!await stampa.pronta || signal.aborted) return false;
    strappo?.misura(); strappo?.accende(); if (calma) { stampa.spegni(); fotografia(); addEventListener('resize', () => requestAnimationFrame(fotografia), { signal, passive: true }); }
    requestAnimationFrame(() => requestAnimationFrame(() => { viva = true; el.classList.add('fi-viva'); })); return true;
  })();
  return { pronta, stampa, mano, strappo, stile, /** per le prove: tiene lo strappo fermo a q (null = lo lascia andare) */ guarda(x) { if (x !== null && q <= 0) scatta(); forzato = x; }, parti: () => { if (!morto && !calma) stampa.accendi({ salita: false }); }, ferma: () => stampa.spegni(), stato: () => ({ ...stampa.stato(), p: +p.toFixed(4), q: +q.toFixed(3), aperto, strappo: strappo?.stato(), colore: stile.colore.map((v) => +v.toFixed(2)), striscia: { ...stampa.striscia }, misure: { W, H, su, corsa, cima, rosso, occhi: celle.length ? occhi() : 0, testa: celle.length ? testaH() : 0 } }), distruggi() { morto = true; stop.abort(); strappo?.distruggi(); metro.remove(); stampa.distruggi(); el.classList.remove('fi-viva', 'fi-vera'); } };
}

/**
 * el = .fi · opz: base (cartella del pezzo), posti () => ['F12', …], fermo
 * Le tele grafiche (stampa e ricciolo) nascono quando il finale è a meno di una schermata e si liberano quando è a più di una schermata e mezza. Senza, o se la scheda grafica se le riprende, restano le immagini ferme al loro posto.
 * restituisce { parti, ferma, distruggi, stato, pronta, guarda, vivo } e, mentre è vivo, stampa, mano, strappo, stile
 */
export function creaFinale(el, opz = {}) {
  const $ = (s) => el.querySelector(s), stop = new AbortController(), { signal } = stop; let V = null, attivo = true, perso = false, vicino = false, detto; const pronta = new Promise((si) => { detto = si; });
  function nasce() { if (V || !attivo || signal.aborted) return; perso = false; V = monta(el, opz, () => { perso = true; }); V.pronta.then(detto); }
  /** la tela liberata non si può riusare: al suo posto ne va una nuova, uguale */
  function libera() { if (!V) return; V.distruggi(); V = null; perso = false; const t = $('.fi-tela'), n = t.cloneNode(false); n.removeAttribute('width'); n.removeAttribute('height'); n.style.visibility = ''; t.replaceWith(n); }
  const guarda = (margine, f) => { const o = new IntersectionObserver((v) => f(v.at(-1).isIntersecting), { rootMargin: `${margine}% 0px` }); o.observe(el); return o; };
  // il muro dei manifesti resta fermo sullo schermo, quindi la distanza da sola inganna: conta anche quale manifesto c'è (<html data-mf>, lo scrive muro.js; vuoto = muro passato). Qui il finale aspetta che il muro sia passato
  let largo = false; const tocca = () => { const m = document.documentElement.dataset.mf; return m === undefined || [''].includes(m); }, decide = () => { if (!largo || !tocca()) libera(); else if (vicino) nasce(); };
  const occhi = [guarda(150, (si) => { largo = si; decide(); }), guarda(100, (si) => { vicino = si; decide(); })]; addEventListener('mf-cambia', decide, { signal });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && perso && vicino) { libera(); nasce(); } }, { signal });          // il telefono toglie la grafica alle schede lasciate lì: tornando si rifà

  /* ── «Mandalo a un amico» ── */
  const esito = $('.fi-esito'), manda = $('.fi-manda'), scritta = manda.textContent, posti = () => [].concat(opz.posti?.() || (window.PAGINA || window.SERATA)?.sala?.stato?.().posti || []).filter((x) => /^[A-Z]\d{1,2}$/.test(x)).slice(0, 4), link = () => indirizzo(posti()); let tDice = 0;
  /** la risposta prende per due secondi e mezzo il posto della scritta sul bottone, che resta largo uguale */
  const dice = (x) => { manda.style.minWidth = manda.offsetWidth + 'px'; manda.textContent = esito.textContent = x; clearTimeout(tDice); tDice = setTimeout(() => { manda.textContent = scritta; esito.textContent = manda.style.minWidth = ''; }, 2500); };
  const aMano = (x) => { const a = document.createElement('textarea'); a.value = x; a.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} a.remove(); manda.focus({ preventScroll: true }); return ok; };
  const copia = async () => { const x = MSG + ' ' + link(); let ok = true; try { await navigator.clipboard.writeText(x); } catch { ok = aMano(x); } dice(ok ? 'Link copiato' : 'flamesfestival.it'); };
  const wa = () => { manda.href = 'https://wa.me/?text=' + encodeURIComponent(MSG + ' ' + link()); }; wa(); for (const e of ['pointerdown', 'focus', 'contextmenu']) manda.addEventListener(e, wa, { signal, passive: true });          // anche chi apre o copia il link del bottone trova l'indirizzo giusto
  manda.addEventListener('click', async (e) => { e.preventDefault(); if (!navigator.share) return copia(); try { await navigator.share({ text: MSG, url: link() }); } catch (x) { if (x.name !== 'AbortError') copia(); } }, { signal });

  return { pronta, get vivo() { return !!V && !perso; }, get stampa() { return V?.stampa; }, get mano() { return V?.mano; }, get strappo() { return V?.strappo; }, get stile() { return V?.stile; }, guarda(x) { V?.guarda(x); }, parti() { attivo = true; if (V) V.parti(); else decide(); }, ferma() { attivo = false; V?.ferma(); }, stato: () => ({ vivo: !!V && !perso, perso, ...(V ? V.stato() : {}) }), distruggi() { stop.abort(); clearTimeout(tDice); occhi.forEach((o) => o.disconnect()); libera(); } };
}
