// apertura.js · la prima schermata della pagina: sei già seduto al Carani, tutto è nel filtro Flames, solo loro due sono veri.
// Da qui si prende il biglietto e si sceglie la poltrona; scorrendo si entra nel ledwall, che si strappa: di là comincia il film.
import { strappo } from './strappo.js';

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), dopo = (ms) => new Promise((ok) => setTimeout(ok, ms));
/** il primo fotogramma del film: le stesse regole di PRIMI in film.js (da che proporzione vale, quale punto tenere) */
const PRIMI = [{ file: 'primo.webp', da: 1.5, fuoco: [.5, 0] }, { file: 'primo-m.webp', da: .75, fuoco: [.5, .1] }, { file: 'primo-tel.webp', da: 0, fuoco: [.5, .7] }];

/**
 * sezione = .ap · base = cartella di questo pezzo · dati = poltrone e sala · media = filmati di loro due
 * primo = cartella con i primi fotogrammi del film (null: si scorre via e basta) · subito = niente strappo e niente ingresso · conStrappo = lo strappo rosso, una volta per sessione
 * eventi sulla sezione: «nel-film» quando lo schermo è diventato il primo fotogramma, «fuori-dal-film» quando si torna indietro
 */
export function creaAperturaTeatro(sezione, { base = new URL('../', import.meta.url).href, dati = base + 'dati/', media = base + 'media/', primo = base + 'film/', motore = new URL('./teatro.js', import.meta.url).href, subito = false, conStrappo = true } = {}) {
  const $ = (s) => sezione.querySelector(s), scena = $('.ap-scena'), video = $('.ap-video'), ui = $('.ap-ui'), titoli = $('.ap-titoli'), parole = $('.ap-parole'), tit = $('.ap-scegli'), nome = $('.ap-nome'), fila = $('.ap-fila'), num = $('.ap-num'), nota = $('.ap-nota'), cambia = $('.ap-cambia'), qui = $('.ap-qui'), dice = $('.ap-dice'), lettere = [...sezione.querySelectorAll('.ap-let')];
  const calma = matchMedia('(prefers-reduced-motion: reduce)').matches, ac = new AbortController(), S = { signal: ac.signal }, P1 = { signal: ac.signal, passive: true }, alto = () => innerWidth / innerHeight < .8, FILE = {}, corre = !calma && !!primo;
  let tela = $('.ap-tela'), P = null, stato = 'eroe', ora = null, vicino = false, morto = false, fermato = false, vista = true, scritte = false, dentro = false, altrove = false, taglio = alto() ? 'telefono' : 'quadro', giro = 0, quale = null, fineIngresso = null;
  sezione.classList.add('ap-vivo'); sezione.classList.toggle('ap-calma', !corre); sezione.dataset.stato = stato;

  // ───────── parole: tre schermate, lo stesso posto
  const larga = (s) => { const m = document.createElement('span'); m.textContent = s.value; m.style.cssText = 'position:absolute;visibility:hidden;white-space:pre'; nome.append(m); s.style.width = `${Math.ceil(m.getBoundingClientRect().width + 1)}px`; m.remove(); };
  const scrivi = (n) => { const f = n[0], p = n.slice(1); fila.value = f; if (num.dataset.f !== f) { num.dataset.f = f; num.replaceChildren(...FILE[f].map((x) => new Option(x, x))); } num.value = p; larga(fila); larga(num); };
  const invito = () => alto() ? 'Tocca la zona che ti piace, poi la poltrona.' : 'Scegli una poltrona e guardi il palco da lì.';
  const bottone = () => { cambia.textContent = stato === 'eroe' ? 'Scegli il posto' : stato === 'alto' ? (vicino ? 'Tutta la platea' : 'Torna al palco') : 'Cambia posto'; };
  const piedino = () => { nota.textContent = stato === 'alto' ? (vicino ? 'Tocca la poltrona che vuoi.' : invito()) : `La vista è ricostruita al computer. Su Vivaticket cerca fila\u00a0${ora[0]}, posto\u00a0${ora.slice(1)}: se è ancora libero, è tuo.`; };
  /** cambia schermata: le parole vecchie escono in un soffio, le nuove salgono. La camera è già partita */
  async function veste(s) {
    const io = ++giro, stesso = s === stato; stato = s; qui.classList.remove('ap-si'); bottone(); if (s === 'seduto') dice.textContent = `Fila ${ora[0]}, posto ${ora.slice(1)}`;
    if (stesso && s === 'seduto') { scrivi(ora); return piedino(); }
    ui.classList.add('ap-via'); await dopo(calma ? 0 : 190); if (io !== giro || morto) return;
    sezione.dataset.stato = s; lettere.forEach((l) => l.classList.toggle('ap-no', s !== 'eroe')); parole.hidden = s !== 'eroe'; nota.hidden = s === 'eroe'; tit.hidden = s !== 'alto'; nome.hidden = s === 'eroe'; if (s === 'seduto') scrivi(ora); if (s !== 'eroe') piedino(); ui.classList.remove('ap-via');
  }
  const sopra = (n) => { sezione.classList.toggle('ap-mira', !!n); if (n) { qui.textContent = `Fila ${n[0]}, posto ${n.slice(1)}`; quale = n; } qui.classList.toggle('ap-si', !!n && stato !== 'seduto'); };
  // la scritta segue la poltrona, ma non finisce mai sopra le lettere
  function segui() { if (altrove || !qui.classList.contains('ap-si')) return; const q = P.dove(quale); if (!q) return; const w = qui.offsetWidth, h = qui.offsetHeight, a = titoli.getBoundingClientRect(), cima = a.top - scena.getBoundingClientRect().top; qui.style.transform = `translate3d(${lim(q.x - w / 2, 16, scena.clientWidth - w - 16).toFixed(1)}px,${Math.max(90, Math.min(q.y - h - 14, cima - h - 12)).toFixed(1)}px,0)`; }

  // le lettere entrano come lo strappo al contrario: sette strisce rosse che si ricompongono, e quando combaciano diventano bianche
  function entraLettere() {
    const l = lettere.find((x) => x.getClientRects().length); if (!l || !l.animate) return; const T = [0, .11, .27, .38, .56, .70, .87, 1], pezzi = [];
    for (let i = 0; i < 7; i++) { const c = l.cloneNode(true), a = T[i] * 100, b = (1 - T[i + 1]) * 100, v = i % 2 ? 1 : -1; c.classList.add('ap-fetta'); c.style.clipPath = `inset(${a - .15}% -200vw ${b - .15}% -200vw)`; l.parentNode.append(c); pezzi.push(c); c.animate([{ transform: `translate3d(${v * (62 + (i * 37 % 50))}vw,0,0)`, fill: '#e0442c' }, { fill: '#e0442c', offset: .62 }, { fill: '#fff', offset: .63 }, { transform: 'none', fill: '#fff' }], { duration: 720 + (i * 53 % 130), delay: (i * 71) % 170, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }); }
    l.style.visibility = 'hidden'; Promise.all(pezzi.map((c) => c.getAnimations()[0].finished)).catch(() => {}).then(() => { l.style.visibility = ''; pezzi.forEach((c) => c.remove()); });
  }
  const mostraScritte = (secco) => { if (scritte) return; scritte = true; sezione.classList.toggle('ap-secca', !!secco); sezione.classList.add('ap-scritte'); if (!secco) entraLettere(); };

  // ───────── bottoni e tendine
  const indietro = async () => { const t = nome.contains(document.activeElement); P.eroe(); await veste('eroe'); if (t && stato === 'eroe') cambia.focus({ preventScroll: true }); };
  cambia.addEventListener('click', async (e) => { if (!P) return; P.salta(); if (stato === 'alto' && vicino) return P.tutta(); if (stato === 'alto') return indietro(); P.dallAlto(); await veste('alto'); if (!e.detail && stato === 'alto') fila.focus({ preventScroll: true }); }, S);
  fila.addEventListener('change', () => { const L = FILE[fila.value], p = L.includes(num.value) ? num.value : L[0]; P.siediti(fila.value + p); }, S); num.addEventListener('change', () => P.siediti(fila.value + num.value), S);
  sezione.addEventListener('keydown', (e) => { if (e.key === 'Escape' && P && stato !== 'eroe') indietro(); }, S);

  // ───────── scorrimento: una schermata per entrare nel ledwall. u = 0 davanti al palco, 1 nel film
  const annuncia = (che) => sezione.dispatchEvent(new CustomEvent(che, { bubbles: true })), quota = () => { const r = sezione.getBoundingClientRect(); return -r.top / Math.max(1, corre && !sezione.classList.contains('ap-senza') ? r.height - scena.offsetHeight : r.height); };
  function passaDiLa() { if (dentro) return; dentro = true; sezione.classList.add('ap-dentro'); annuncia('nel-film'); regola(); }
  function tornaQua() { if (!dentro) return; dentro = false; if (P && corre && !altrove) { P.esci(lim(quota())); P.passo(0); } sezione.classList.remove('ap-dentro'); annuncia('fuori-dal-film'); regola(); }
  let u0 = -1; function scorre() {
    const u = quota(); if (u === u0) return; u0 = u; if (dentro && u < .9995) tornaQua(); else if (!dentro && u >= 1 && (!corre || !P || altrove || u > 1.02 || P.uscita() > .9985)) passaDiLa();
    if (!corre || sezione.classList.contains('ap-senza')) return; if (P && !altrove) { if (u > .004) P.salta(); P.esci(lim(u)); } const v = lim(u * 3.4); ui.style.transform = v ? `translate3d(0,${(v * v * 62).toFixed(2)}%,0)` : ''; ui.style.opacity = v ? (1 - v * v).toFixed(3) : ''; ui.classList.toggle('ap-lontana', v > .5);
  }
  addEventListener('scroll', scorre, P1); ui.addEventListener('focusin', () => { if (quota() > .05) scrollTo({ top: scrollY + sezione.getBoundingClientRect().top, behavior: 'instant' }); }, S);
  const passo = () => { if (altrove) return; if (u0 >= 1 && !dentro && P.uscita() > .9985) passaDiLa(); segui(); };

  // ───────── vivo solo quando si vede
  const gira = () => !!P && !morto && !fermato && !document.hidden && (altrove || (vista && !dentro));
  function regola() { if (!P) return; if (gira()) { P.vivi(); if (!calma) video.play().catch(() => {}); } else { P.ferma(); video.pause(); } }
  const occhio = new IntersectionObserver((v) => { vista = v.at(-1).isIntersecting; regola(); }, { rootMargin: '10% 0px' }); occhio.observe(scena); document.addEventListener('visibilitychange', regola, S);
  for (const e of ['touchend', 'click', 'keydown']) addEventListener(e, () => { if (gira() && video.paused && !calma) video.play().catch(() => {}); }, P1);   // risparmio energetico: il filmato parte al primo tocco
  addEventListener('resize', () => { u0 = -1; scorre(); if (!P) return; if (!altrove) P.utile(ui.offsetHeight); const t = alto() ? 'telefono' : 'quadro'; if (t !== taglio) { taglio = t; P.taglia(t); filma(true); } if (stato === 'seduto') { larga(fila); larga(num); } scegliPrimo(); }, S);

  // ───────── loro due: prima la fotografia, poi il filmato appena gira davvero
  const prepara = () => { if (calma) return; video.src = `${media}loro-${taglio}.mp4`; video.muted = true; video.preload = 'auto'; video.load(); }, foto = async (t) => { const i = new Image(); i.src = `${media}loro-${t}.webp`; await i.decode().catch(() => {}); return i; };
  async function filma(nuovo) { const t = taglio; if (nuovo) { prepara(); const i = await foto(t); if (morto || t !== taglio) return; P.filma(i); } if (calma) return; const va = () => { if (t === taglio && P && !morto) P.filma(video); }, parte = () => { if ('requestVideoFrameCallback' in video) video.requestVideoFrameCallback(va); else va(); }; if (!video.paused && video.readyState > 2) parte(); else video.addEventListener('playing', parte, { once: true, signal: ac.signal }); if (gira()) video.play().catch(() => {}); }
  let preso = ''; async function scegliPrimo() { if (!corre || !P) return; const p = PRIMI.find((x) => innerWidth / scena.clientHeight >= x.da); if (p.file === preso) return; preso = p.file; const i = new Image(); i.src = primo + p.file; try { await i.decode(); } catch { preso = ''; return; } if (P && !morto && preso === p.file) P.primo(i, p.fuoco); }

  // ───────── il fermo: serve solo a chi non ha il 3D, o finché non è arrivato
  const riserva = $('noscript'), fermo = () => { if (!$('.ap-fermo')) riserva.insertAdjacentHTML('beforebegin', riserva.textContent); sezione.classList.add('ap-fermo-si'); };

  async function carica() {
    prepara(); const [{ avvia }, primaFoto] = await Promise.all([import(motore), foto(taglio)]);
    const v = await avvia(tela, { base: dati, taglio, calma, piccolo: innerWidth <= 900 || matchMedia('(pointer: coarse)').matches, suSopra: sopra, suPasso: passo, suMomento: (m) => { if (m === 'scritte') mostraScritte(); else if (m === 'fine') { mostraScritte(true); fineIngresso?.(); } }, suScelto: (n) => { ora = n; veste('seduto'); }, suZona: (z) => { if (vicino === z) return; vicino = z; bottone(); if (stato === 'alto') piedino(); } });
    if (morto) return v.distruggi(); if (!fila.options.length) { v.posti.forEach((p) => { if (!p.g) (FILE[p.n[0]] ||= []).push(p.n.slice(1)); }); fila.replaceChildren(...Object.keys(FILE).map((f) => new Option(f, f))); scrivi('G' + FILE.G[0]); }
    v.filma(primaFoto); v.utile(ui.offsetHeight); await v.scalda(); if (morto) return v.distruggi(); P = v; api.mondo = v; tela.addEventListener('webglcontextlost', persa, S); return v;
  }
  const accendi = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => { tela.classList.add('ap-accesa'); sezione.classList.add('ap-pronta'); ok(); })));
  // il telefono può riprendersi la scheda grafica mentre si è altrove: si mostra il fermo e, appena si torna, si rifà tutto su una tela nuova
  async function persa(e) {
    e.preventDefault(); if (morto || !P) return; const dove = tela.parentElement, v = P; P = null; api.mondo = null; v.ferma(); video.pause(); if (!altrove) fermo(); const nuova = tela.cloneNode(false); nuova.classList.remove('ap-accesa'); v.distruggi(true); tela.replaceWith(nuova); tela = nuova;
    if (document.hidden) await new Promise((ok) => document.addEventListener('visibilitychange', ok, { once: true })); await dopo(300); try { await carica(); } catch { return senza(); } if (morto) return; preso = ''; scegliPrimo(); if (altrove) api.chiudi(dove); else { if (stato === 'alto') P.dallAlto(); else if (stato === 'seduto') P.siediti(ora); P.esci(lim(quota()), true); } regola(); await accendi(); filma();
  }
  const senza = () => { fermo(); sezione.classList.add('ap-senza'); mostraScritte(true); u0 = -1; scorre(); };

  // ───────── la partenza
  async function comincia() {
    let visto = false; try { visto = !!sessionStorage.apStrappo; sessionStorage.apStrappo = 1; } catch { /* navigazione privata */ }
    const via = new AbortController(); let salta = false, st = null; for (const g of ['pointerdown', 'wheel', 'touchstart', 'keydown']) addEventListener(g, () => { salta = true; st?.salta(); P?.salta(); }, { passive: true, signal: via.signal });
    if (!subito && !calma && conStrappo && !visto && quota() < .5) st = strappo({ pronto: () => !!P || morto, logo: media + 'logo-flames.png' });
    const perso = carica().then(() => false, (e) => { console.warn('apertura:', e); return true; });
    if (st) await st.parte; else await Promise.race([perso, dopo(subito || calma ? 1500 : 900)]);
    if (morto) return; const viva = !!P, entra = viva && !subito && !calma && quota() < .01;
    if (entra) { const fine = new Promise((ok) => { fineIngresso = ok; }); P.entra(st ? .42 : .12); if (salta) P.salta(); regola(); accendi(); filma(); await fine; via.abort(); scegliPrimo(); return; }
    if (!viva) { fermo(); mostraScritte(!st); if (await perso) { via.abort(); return senza(); } if (morto) return; } else mostraScritte(true);
    via.abort(); P.esci(corre ? lim(quota()) : 0, true); regola(); await accendi(); filma(); scegliPrimo();
  }
  const api = { mondo: null, parti: () => { fermato = false; regola(); }, ferma: () => { fermato = true; regola(); }, stato: () => ({ stato, posto: ora, taglio, vicino, dentro, altrove, uscita: P ? +P.uscita().toFixed(3) : 0, info: P && P.info() }),
    /** chiusura di pagina: la stessa tela va in un altro contenitore, dal posto scelto, con la sala che brucia via il filtro */
    chiudi: (contenitore, o = {}) => { if (!P) return false; altrove = true; P.esci(0, true); tela.classList.add('ap-altrove'); P.sposta(contenitore); P.utile(contenitore.clientHeight); P.finale({ posto: ora || undefined, ...o }); regola(); return true; },
    riporta: () => { if (!P || !altrove) return; altrove = false; tela.classList.remove('ap-altrove'); P.sposta(scena, video); P.utile(ui.offsetHeight); if (stato === 'eroe') P.eroe(.001); else if (stato === 'alto') P.dallAlto(.001); else P.siediti(ora, .001); P.esci(corre ? lim(quota()) : 0, true); regola(); },
    distruggi: () => { morto = true; ac.abort(); occhio.disconnect(); video.pause(); video.removeAttribute('src'); P?.distruggi(); } };
  scorre(); api.pronta = comincia(); return api;
}
