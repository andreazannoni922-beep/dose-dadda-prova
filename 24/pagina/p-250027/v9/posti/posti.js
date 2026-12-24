// posti.js · il secondo manifesto della pagina: l'apertura si apre in due e dietro c'è la platea del Carani, 328 poltrone vere. Ne tocchi una e guardi il palco da lì.
// Qui ci sono le parole, i comandi e quando la sala si prepara, si accende e riposa. La sala disegnata sta in apertura-c/js/sala.js.
/**
 * I POSTI VERI. Interruttore unico: finché è spento la pagina non chiede nessun file, ogni poltrona si può scegliere e non compare nessun numero.
 * Si accende (acceso: true) solo quando un collegamento ufficiale con Vivaticket scrive il file {"aggiornato":"2027-01-10T18:03:00Z","occupati":["H9","F17"]}: solo poltrone della platea.
 * File assente, rotto o più vecchio di 20 minuti = come se non ci fosse. ?prova-posti nell'indirizzo mostra un esempio inventato, con scritto «Dati di prova»
 */
export const POSTI_VERI = { acceso: false, file: new URL('../../assets/evento/posti.json', import.meta.url).href, ogni: 5 * 60e3, scade: 20 * 60e3 };
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// le file vere della platea (J e K non ci sono) e quante poltrone hanno; nella O il corridoio cade dopo la decima
const FILE = { A: 18, B: 26, C: 28, D: 26, E: 28, F: 28, G: 26, H: 28, I: 26, L: 28, M: 26, N: 26, O: 14 }, META = { O: 10 };
const num = (p) => +p.slice(1), vale = (p) => /^[A-O]\d{1,2}$/.test(p) && num(p) >= 1 && num(p) <= (FILE[p[0]] || 0), lato = (p) => num(p) <= (META[p[0]] || FILE[p[0]] / 2);
const vicini = (a, b) => a[0] === b[0] && Math.abs(num(a) - num(b)) === 1 && lato(a) === lato(b);
const ordina = (v) => [...v].sort((a, b) => num(a) - num(b)), dice = (v) => { const p = ordina(v); return p.length > 1 ? `Fila ${p[0][0]}, posti ${num(p[0])} e ${num(p[1])}` : `Fila ${p[0][0]}, posto ${num(p[0])}`; };
const TUTTI = Object.entries(FILE).flatMap(([f, n]) => Array.from({ length: n }, (_, i) => f + (i + 1))), ORDINE = Object.keys(FILE).join('');
/** il file dei posti occupati: restituisce { quando, occupati } oppure null se non è buono. Una sola poltrona che non esiste e non ci si fida di niente: il conto dei liberi sarebbe sbagliato */
export const leggiOccupati = (o, ora = Date.now()) => { const q = Date.parse(o?.aggiornato), v = o?.occupati, scade = o?.vale > 0 ? Math.min(o.vale, 1440) * 60e3 : POSTI_VERI.scade; if (!Number.isFinite(q) || ora - q > scade || q - ora > 5 * 60e3 || !Array.isArray(v) || !v.every((p) => typeof p === 'string' && vale(p))) return null; return { quando: q, scade, occupati: new Set(v) }; };
/** la poltrona libera più vicina: meglio nella stessa fila */
const piuVicina = (p, occupati) => { const x = (a) => num(a) - (FILE[a[0]] + 1) / 2, d = (a) => Math.abs(x(a) - x(p)) + 1.7 * Math.abs(ORDINE.indexOf(a[0]) - ORDINE.indexOf(p[0])); return TUTTI.filter((a) => a !== p && !occupati.has(a)).sort((a, b) => d(a) - d(b))[0] || null; };
/** «H17» oppure «I18,I19»: fino a due poltrone vicine; tutto il resto si ignora */
export const leggiPosti = (s) => { const v = [].concat(s || []).join(',').toUpperCase().split(/[ ,]+/).filter(vale).slice(0, 2); return v.length > 1 && !vicini(...v) ? v.slice(0, 1) : v; };

/**
 * sezione = #posti · dati, tre = dove stanno i file della sala e three (di suo accanto a sala.js) · calma = movimento ridotto: resta la fotografia
 * apertura() = l'oggetto di creaAperturaManifesto: dà la posa di loro due sul manifesto, il filmato (è lo stesso, non se ne scarica un altro) e la tela a colori mentre la sala arriva
 * Ascolta da sola gli eventi del muro: su di sé mf-pronto, mf-vista, mf-via, mf-strappo, mf-intero; sul manifesto che la copre mf-passo, mf-via, mf-intero.
 * restituisce { pronta, scalda(), parti(), ferma(), siedi(['H17']), stato(), distruggi() }. Evento sulla sezione: «ps-posto» { posti: ['I18', 'I19'] }, vuoto quando si torna alla pianta
 */
export function creaPosti(sezione, { dati, tre, calma = matchMedia('(prefers-reduced-motion: reduce)').matches, apertura = () => null } = {}) {
  const D = document, stop = new AbortController(), { signal } = stop, $ = (s) => sezione.querySelector(s), A = (x, e, f, o = {}) => x?.addEventListener(e, f, { signal, ...o });
  const testo = $('.mf-testo') || sezione, scena = $('.ps-scena'), sala = $('.ps-sala'), colori = $('.ps-attesa'), qui = $('.ps-qui'), riga = $('.ps-testi'), h2 = $('.ps-h'), nota = $('.ps-nota'), liberi = $('.ps-liberi'), prova0 = $('.ps-prova'), cambia = $('.ps-cambia'), sF = $('.ps-f'), sN = $('.ps-n'), voce = $('.ps-dice');
  const copre = sezione.previousElementSibling?.matches('.mf') ? sezione.previousElementSibling : null;          // il manifesto che si apre e la scopre
  const S = { scelti: [], sopra: null, sola: false, zona: false, prima: null, vero: null, no: false }, stretto = () => innerWidth / innerHeight <= .8, girato = () => !stretto() && innerHeight <= 520, tocco = matchMedia('(hover:none) and (pointer:coarse)').matches;
  let P = null, tela = null, carico = null, rotta = calma, vista = false, carta = false, attesa = false, immagine = null, gesto0 = performance.now(), risolvi; const pronta = new Promise((ok) => { risolvi = ok; });

  /* ── le parole ── */
  const prova = D.createElement('span'); prova.style.cssText = 'position:fixed;left:-9999px;top:0;visibility:hidden;white-space:pre'; D.body.append(prova);
  const largo = (s) => { const c = getComputedStyle(s); prova.style.font = c.font; prova.style.letterSpacing = c.letterSpacing; prova.textContent = s.selectedOptions[0]?.text || '–'; s.style.width = `calc(${prova.getBoundingClientRect().width.toFixed(1)}px + .07em)`; };
  const numeri = (f) => { if (sN.dataset.f === f) return; sN.dataset.f = f; sN.replaceChildren(...Array.from({ length: FILE[f] }, (_, i) => new Option(i + 1, i + 1))); };
  if (!sF.options.length) for (const f in FILE) sF.add(new Option(f, f));
  function scrivi() {
    const v = ordina(S.scelti), p = v[0], seduto = !!p; sezione.classList.toggle('ps-seduto', seduto); sezione.classList.toggle('ps-due', v.length > 1); sezione.classList.toggle('ps-zona', S.zona); sezione.classList.toggle('ps-senza', rotta); h2.textContent = seduto ? dice(v) + '.' : 'Scegli il posto.';
    numeri(p ? p[0] : 'I'); sF.value = p ? p[0] : 'I'; sN.value = p ? num(p) : 18; $('.ps-po').textContent = v.length > 1 ? 'posti' : 'posto'; $('.ps-e').textContent = v.length > 1 ? ` e ${num(v[1])}` : ''; largo(sF); largo(sN);
    const occ = S.vero?.occupati, preso = v.find((a) => occ?.has(a)), altro = preso && piuVicina(preso, occ), piuDi = v.length > 1; S.altro = altro || null; for (const o of sN.options) o.disabled = !!occ?.has((p ? p[0] : 'I') + o.value);
    nota.textContent = preso ? (piuDi ? 'Uno dei due è appena stato preso.' : 'Questo posto è appena stato preso.') : seduto ? (occ && !(S.vero.scade > 36e5) ? `Su Vivaticket scegli proprio ${piuDi ? 'questi' : 'questo'}.` : piuDi ? 'Cercali su Vivaticket: se sono liberi, sono tuoi.' : 'Cercalo su Vivaticket: se è libero, è tuo.') : rotta ? 'Scegli la fila e il numero.' : attesa ? 'La sala si apre tra un attimo.' : S.zona ? 'Ora tocca la poltrona.' : stretto() || girato() ? 'Tocca una zona, poi la poltrona.' : 'Clicca una poltrona.';
    if (liberi) { liberi.hidden = !occ || seduto; liberi.textContent = occ ? `Posti liberi: ${TUTTI.length - occ.size}` : ''; } if (prova0) prova0.hidden = !S.vero?.prova;
    cambia.hidden = !altro && (rotta || !(seduto || S.zona)); cambia.textContent = altro ? `Prova ${dice([altro]).toLowerCase().replace(/^fila (.)/, (_, f) => 'fila ' + f.toUpperCase())}` : seduto ? 'Cambia posto' : 'Tutta la platea'; sezione.classList.toggle('ps-preso', !!altro); misura();
  }
  /** la platea si disegna dove non ci sono né la testata né le parole */
  function misura() { if (!P || !tela) return; const r = tela.getBoundingClientRect(), m = testo.getBoundingClientRect(), s = m.top - r.top, t = riga.getBoundingClientRect().top - r.top, g = riga.getBoundingClientRect().left - r.left, su = parseFloat(getComputedStyle(sezione).getPropertyValue('--ps-su')) || 84; P.zone(girato() ? { mappa: { x0: r.right - riga.getBoundingClientRect().right, x1: g - 22, y0: s + 24, y1: s + m.height - 10 }, sotto: s + m.height, girato: { su: s, h: m.height } } : { mappa: { x0: g, x1: r.width - g, y0: s + su, y1: t - (stretto() ? 12 : 18) }, sotto: t, girato: null }); }
  /** l'etichetta con il nome della poltrona. Sul telefono, con tutta la platea in vista, coprirebbe le file: c'è solo su quella di prima («Cambia posto»), e sta sotto */
  function segui() { const tutta = (stretto() || girato()) && S.sola && !S.zona, sotto = tutta && S.sopra === S.prima; if (!P || !S.sopra || carta || (tutta && S.sopra !== S.prima)) return void qui.classList.remove('on'); const p = P.dove(S.sopra); if (!p) return; const eti = dice([S.sopra]) + (S.no ? ': occupato' : ''); if (qui.dataset.p !== eti) { qui.dataset.p = eti; qui.textContent = eti; } const w = qui.offsetWidth / 2 + 8, W = tela.clientWidth; qui.style.transform = `translate3d(${lim(p.x, w, W - w).toFixed(1)}px,${sotto ? (p.y + 26).toFixed(1) : Math.max(girato() ? 46 : 110, p.y - (S.sola || !tocco ? 12 : 42)).toFixed(1)}px,0) translate(-50%,${sotto ? 0 : -100}%)`; qui.classList.add('on'); }
  /** la poltrona sta anche nell'indirizzo (?posto=H9 oppure ?posto=H9,H10): tornando da Vivaticket, o ricaricando, è ancora lì. E il link in basso a sinistra dice qual è, e ci riporta */
  const linkBarra = D.querySelector(`.barra-p[href="#${sezione.id}"]`), testoBarra = linkBarra?.textContent;
  function ricorda() {
    const v = ordina(S.scelti), u = new URL(location.href), ora = u.searchParams.get('posto') || ''; if (linkBarra) linkBarra.textContent = v.length ? dice(v) : testoBarra;
    if (v.join() === ora) return; u.searchParams.delete('posto'); const q = [u.search.slice(1), v.length ? 'posto=' + v.join() : ''].filter(Boolean).join('&'); try { history.replaceState(history.state, '', u.pathname + (q ? '?' + q : '') + u.hash); } catch { /* Safari ne accetta un certo numero al minuto */ }
  }
  const avvisa = () => { ricorda(); sezione.dispatchEvent(new CustomEvent('ps-posto', { bubbles: true, detail: { posti: ordina(S.scelti) } })); };

  /* ── la sala si prepara una volta sola, a pezzetti di pochi millesimi. Chi passa davanti: 0 = non la aspetta nessuno, si va solo a riposo · 1 = ci si arriva scorrendo: un pezzetto per fotogramma, e finché la mano si muove niente · 2 = bottone premuto o posto chiesto: subito ── */
  const quiete = (f) => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 400 }) : requestAnimationFrame(() => setTimeout(() => f({ timeRemaining: () => 9 }), 0));
  let grado = 0, finoA = 0, desta = null; const respiro = () => performance.now() < finoA ? null : new Promise((si) => {
    let n = 0, fatto = false; const ok = () => { if (fatto) return; fatto = true; desta = null; finoA = performance.now() + (grado > 1 || attesa ? 6 : 3); si(); }, dopo = () => requestAnimationFrame(() => setTimeout(ok, 0));
    const f = (d) => { if (fatto) return; if (signal.aborted || grado > 1) return void dopo(); if (performance.now() - gesto0 < (grado ? 140 : 1000) || D.hidden || (!grado && copre?.dataset.mu && copre.dataset.mu !== 'sopra')) return void setTimeout(f, grado ? 40 : 120); if (grado) return void dopo(); if (!d || (d.timeRemaining() < 8 && ++n < 4)) return void quiete(f); ok(); }; desta = f; f(); });
  /** il primo fotogramma si apre fuori dal filo della pagina: passato come immagine normale la fermerebbe per il tempo di decodificarlo */
  const foglio = (u) => fetch(u).then((r) => r.blob()).then((b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).catch(() => { const i = new Image(); i.crossOrigin = 'anonymous'; i.src = u; return i.decode().then(() => i); });
  function prepara(g = 0) {
    if (g > grado) { grado = g; if (g > 1) desta?.(); } return carico ||= (async () => {
      if (calma) return null; await respiro(); const a = apertura(), piccolo = Math.min(innerWidth, innerHeight) < 600; tela = D.createElement('canvas'); tela.className = 'ps-tela'; tela.setAttribute('role', 'img'); tela.setAttribute('aria-label', 'La platea del Teatro Carani, vista ricostruita al computer: le poltrone e, sul palco, le sagome stampate di Dose, Dadda e Fede Salva'); sala.replaceChildren(tela);
      const { creaSala } = await import('../apertura-c/js/sala.js'); await respiro(); if (signal.aborted) return null;
      const Q = await creaSala(tela, { ...(dati && { dati }), ...(tre && { tre }), premura: grado > 0, piccolo, respiro, calma, scorre: true, lettere: a?.lettere() || null, suSopra: (n, sola, no) => { S.sopra = n; S.sola = sola; S.no = !!no; tela.style.cursor = n && !sola && !no ? 'pointer' : ''; if (!n) qui.classList.remove('on'); }, suScelto: (v) => scelto(v), suZona: (si) => { if (S.zona !== si) { S.zona = si; scrivi(); } }, suPasso: segui });
      A(tela, 'webglcontextlost', (e) => { e.preventDefault(); persa(); }, { once: true });
      if (a) await foglio(a.primo()).then((i) => { immagine = i; Q.film(i); }).catch(() => {}); componi(Q); Q.inizio(); await Q.scalda(); if (signal.aborted) { Q.distruggi(); return null; } P = Q; if (S.vero) Q.occupa(S.vero.occupati); Q.apre(0); if (S.scelti.length) Q.segna(S.scelti); misura(); return Q;
    })().catch((e) => { console.warn('posti', e); rotta = true; foto(); return null; }).then((Q) => { scrivi(); risolvi(!!Q); return Q; });
  }
  /** la posa di loro due sul manifesto: la camera parte da lì, così quando la carta si apre non cambia niente */
  function componi(Q) { const m = apertura()?.manifesto(), r = tela.getBoundingClientRect(); if (m?.celle?.length) Q.manifesto({ ...m, su: m.top - r.top, giu: r.bottom - m.top - m.H }); }
  function collega(Q) { const s = apertura()?.stampa; if (!s) return; const v = s.video; s.presta(true); if (v && v.readyState >= 2) return Q.film(v); if (immagine) Q.film(immagine); if (v) v.addEventListener('playing', () => P?.film(v), { once: true, signal }); else s.carica().then(() => { if (s.video && P && vista) collega(P); }); }
  function accendi() { collega(P); misura(); P.vivi(); sezione.dataset.sala = 'si'; }
  function persa() { delete sezione.dataset.sala; P?.distruggi(true); P = null; carico = null; if (vista) arriva(); }

  /* ── il passaggio: il manifesto sopra si apre in due e la camera arretra con lui; aperto del tutto finisce da sola ── */
  const coperta = () => copre?.dataset.mu === 'sopra';
  /** la sezione entra in vista: da sopra (l'apertura sta per aprirsi) la camera è davanti allo schermo; da sotto resta dov'era */
  function parti() { if (vista) return; vista = true; carta = false; chiedi(); if (calma) return; if (P) { if (coperta()) { P.apre(0); componi(P); P.inizio(); if (S.scelti.length) P.segna(S.scelti); } accendi(); if (!coperta()) P.apre(1); } else { prepara(S.scelti.length || !coperta() ? 2 : 1); if (!coperta()) arriva(); } }
  function ferma() { vista = false; clearTimeout(giro); if (grado < 2) grado = 0; P?.ferma(); apertura()?.stampa.presta(false); basta(); }
  /** la carta se n'è andata: se la sala c'è si va, se no restano loro due a colori veri finché arriva */
  function arriva() {
    if (calma || !vista) return; if (P) { if (sezione.dataset.sala !== 'si') accendi(); return P.apre(1); } if (rotta || attesa) return; attesa = true; sezione.classList.add('ps-aspetta'); apertura()?.cedi(colori); scrivi();
    prepara(1).then((Q) => { if (!attesa) return; if (!Q) return basta(); componi(Q); Q.inizio(); accendi(); requestAnimationFrame(() => { basta(); if (vista) Q.apre(1); }); });
  }
  function basta(accesa = false) { if (!attesa) return; attesa = false; sezione.classList.remove('ps-aspetta'); apertura()?.riprendi(accesa); scrivi(); }
  A(copre, 'mf-passo', (e) => { const { p } = e.detail; if (p >= 1) return arriva(); basta(true); if (P && sezione.dataset.sala === 'si') P.apre(p); }); A(copre, 'mf-vista', () => basta(true)); A(copre, 'mf-via', () => { if (vista) arriva(); }); A(copre, 'mf-intero', () => P?.apre(0));
  A(sezione, 'mf-pronto', () => scalda()); A(sezione, 'mf-vista', parti); A(sezione, 'mf-via', ferma);
  // quando è lei a strapparsi è carta: sta ferma, e riparte se torna intera
  A(sezione, 'mf-strappo', () => { carta = true; qui.classList.remove('on'); P?.ferma(); }); A(sezione, 'mf-intero', () => { carta = false; if (vista) P?.vivi(); }); A(sezione, 'mf-ritratto', (e) => { if (P && tela) { P.passo(0); e.detail?.tele?.push(tela); } });
  /** prima l'apertura (il suo filmato e l'ingresso), poi la sala. Con il risparmio dati solo quando qualcuno ci arriva */
  let caldo = false; async function scalda() { if (caldo || calma) return; caldo = true; await apertura()?.pronta; if (signal.aborted || carico || navigator.connection?.saveData) return; setTimeout(() => { if (!signal.aborted) prepara(); }, 900); }

  /* ── i posti occupati: si chiedono ogni cinque minuti, solo con la sezione in vista e la scheda aperta ── */
  let giro = 0, chiesto = -1e9;
  function aggiorna(v) { const a = S.vero; if (!v && !a) return; S.vero = v; P?.occupa(v?.occupati || new Set()); const era = S.altro; scrivi(); if (S.altro && S.altro !== era) voce.textContent = `${nota.textContent} ${cambia.textContent}.`; }
  async function chiedi() {
    clearTimeout(giro); if (!vista || D.hidden || signal.aborted || !POSTI_VERI.acceso || S.vero?.prova) return; const manca = POSTI_VERI.ogni - (performance.now() - chiesto); if (manca > 0) { giro = setTimeout(chiedi, manca); return scaduto(); }
    chiesto = performance.now(); let v = null; try { const q = await fetch(POSTI_VERI.file, { cache: 'no-store', signal }); if (q.ok) v = leggiOccupati(await q.json()); } catch { /* senza file si va avanti come sempre */ } if (signal.aborted) return; if (v) aggiorna(v); else scaduto(); clearTimeout(giro); if (vista) giro = setTimeout(chiedi, POSTI_VERI.ogni);
  }
  const scaduto = () => { if (S.vero && !S.vero.prova && Date.now() - S.vero.quando > S.vero.scade) aggiorna(null); };
  A(D, 'visibilitychange', () => { if (!D.hidden && vista) chiedi(); });
  /** un esempio inventato, sempre lo stesso: gruppi di poltrone vicine, più fitti davanti */
  const esempio = () => { let n = 7; const caso = () => (n = (n * 16807) % 2147483647) / 2147483647, o = new Set(); for (const f in FILE) for (let i = 1; i <= FILE[f];) { const g = 1 + Math.floor(caso() * 4); if (caso() < .52 - ORDINE.indexOf(f) * .024) for (let k = 0; k < g && i + k <= FILE[f]; k++) o.add(f + (i + k)); i += g; } return { quando: Date.now(), occupati: o, prova: true }; };

  /* ── i comandi ── */
  function scelto(v) { if (v.length) S.prima = null; S.scelti = v; S.zona = false; scrivi(); voce.textContent = v.length ? dice(v) : ''; avvisa(); }
  function siedi(v) { v = leggiPosti(v); if (!v.length) return false; if (P && vista && !coperta() && P.scelta.apre >= 1) P.siediti(v); else { scelto(v); P?.segna(v); } return true; }
  A(cambia, 'click', () => { if (S.altro) return siedi([S.altro]); if (S.scelti.length) { S.prima = S.scelti[0]; P?.dallAlto(); scelto([]); } else P?.tutta(); });
  A(sF, 'change', () => { const f = sF.value, p = f + Math.min(num(S.scelti[0] || 'I18'), FILE[f]), o = S.vero?.occupati; siedi([o?.has(p) ? piuVicina(p, o) : p]); }); A(sN, 'change', () => siedi([sF.value + sN.value]));
  A(window, 'popstate', ricorda);          // con «indietro» l'indirizzo è quello di prima, la poltrona scelta no
  for (const e of ['scroll', 'wheel', 'touchstart', 'touchmove', 'pointerdown', 'keydown']) A(window, e, () => { gesto0 = performance.now(); }, { passive: true, capture: true });
  for (const b of D.querySelectorAll(`a[href="#${sezione.id}"]`)) { for (const e of ['pointerenter', 'touchstart', 'focus']) A(b, e, () => prepara(1), { passive: true }); A(b, 'click', () => prepara(2)); }
  A(window, 'resize', () => { scrivi(); if (P && vista) { componi(P); if (P.scelta.modo === 'led') P.inizio(); } });

  /** senza scheda video, o con «riduci movimento»: una fotografia della sala, le due tendine e i bottoni */
  function foto() { if (sala.querySelector('.ps-foto')) return; const i = new Image(); i.className = 'ps-foto'; i.alt = 'La platea del Teatro Carani vista dall\'alto. Sul palco le sagome stampate di Dose, Dadda e Fede Salva'; i.decoding = 'async'; const { foto: grande, fotoTel: tel } = scena.dataset; if (grande) { i.src = stretto() && tel || grande; sala.replaceChildren(i); } }
  if (new URLSearchParams(location.search).has('prova-posti')) S.vero = esempio();
  sezione.classList.add('ps-viva'); if (calma) { foto(); risolvi(false); } scrivi(); D.fonts?.ready.then(() => { if (!signal.aborted) scrivi(); });
  signal.addEventListener('abort', () => { P?.distruggi(); prova.remove(); }, { once: true });
  return { pronta, scalda, parti, ferma, siedi, /** i posti occupati da fuori: { aggiornato, occupati }, come nel file */ occupa: (o) => { const v = leggiOccupati(o); aggiorna(v); return !!v; }, get sala() { return P; }, stato: () => ({ ...S, ...(P ? { ...P.info(), apre: P.scelta.apre } : {}), posti: ordina(S.scelti), vista, attesa, rotta, pronta: !!P }), distruggi() { stop.abort(); } };
}
