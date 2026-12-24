// platea.js · «Scegli il posto»: il manifesto si strappa tutto e dietro c'è la sala del Carani, già pronta. «Torna» rimette su il manifesto.
// Qui c'è il gesto e quello che si legge; la sala disegnata sta in sala.js, che si carica da sola quando la pagina è ferma o quando la mano arriva sul bottone.
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), dolce = (t) => t * t * (3 - 2 * t);
// le file vere della platea (J e K non ci sono) e quante poltrone hanno; nella O il corridoio cade dopo la decima
const FILE = { A: 18, B: 26, C: 28, D: 26, E: 28, F: 28, G: 26, H: 28, I: 26, L: 28, M: 26, N: 26, O: 14 }, META = { O: 10 };
const num = (p) => +p.slice(1), vale = (p) => /^[A-O]\d{1,2}$/.test(p) && num(p) >= 1 && num(p) <= (FILE[p[0]] || 0), lato = (p) => num(p) <= (META[p[0]] || FILE[p[0]] / 2);
const vicini = (a, b) => a[0] === b[0] && Math.abs(num(a) - num(b)) === 1 && lato(a) === lato(b), accanto = (a) => [1, -1].map((d) => a[0] + (num(a) + d)).find((b) => vale(b) && vicini(a, b)) || null;
const ordina = (v) => [...v].sort((a, b) => num(a) - num(b)), dice = (v) => { const p = ordina(v); return p.length > 1 ? `Fila ${p[0][0]}, posti ${num(p[0])} e ${num(p[1])}` : `Fila ${p[0][0]}, posto ${num(p[0])}`; };
/** ?posto=I18 oppure ?posto=I18,I19 */
const dalLink = () => { const v = (new URLSearchParams(location.search).get('posto') || '').toUpperCase().split(/[ ,]+/).filter(vale).slice(0, 2); return v.length > 1 && !vicini(...v) ? v.slice(0, 1) : v; };

const DENTRO = `<div class="ap-s-scena"></div><p class="ap-s-qui" aria-hidden="true"></p>
<div class="ap-s-testi"><div class="ap-riga ap-s-riga">
  <div class="ap-s-tit"><h2 class="ap-s-h" id="ap-s-h" tabindex="-1">Scegli il posto.</h2><p class="ap-s-nome"><label>Fila <select class="ap-s-f" aria-label="Fila"></select></label>, <span class="ap-s-po">posto</span> <label><select class="ap-s-n" aria-label="Posto"></select></label><span class="ap-s-e"></span></p><p class="ap-s-nota"></p><button class="ap-s-piu" type="button"></button></div>
  <div class="ap-s-info"></div>
  <p class="ap-atti"><button class="ap-b ap-b2 ap-s-torna" type="button">Torna</button></p>
</div></div><p class="ap-s-dice sr" role="status"></p>`;

/**
 * sezione = .ap · stampa, mano = i motori del manifesto · manifesto() = com'è composto adesso { W, H, top, left, celle, buio, colore } · primo = la prima immagine del filmato · dati = cartella della sala
 * restituisce { apri, chiudi, prepara, passo(t, stampa) → vero se guida lei la striscia, aperta, posti, stato }. Con la sala aperta <html> ha la classe «in-sala»
 * apri() sul manifesto lo strappa in due; chiamata da un altro punto della pagina (la barra in basso, il menu) strappa la pagina dal basso, e «Torna» riporta esattamente lì
 */
export function creaPlatea(sezione, { stampa, mano, manifesto, primo, dati, tre, calma, lenta, signal }) {
  const D = document, el = D.createElement('div'); el.className = 'ap-sala'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'ap-s-h'); el.innerHTML = DENTRO; el.tabIndex = -1; el.inert = true; const orlo = D.createElement('div'); orlo.className = 'ap-s-orlo'; D.body.append(orlo, el);
  const $ = (s) => el.querySelector(s), scena = $('.ap-s-scena'), qui = $('.ap-s-qui'), testi = $('.ap-s-testi'), h2 = $('.ap-s-h'), nome = $('.ap-s-nome'), nota = $('.ap-s-nota'), piu = $('.ap-s-piu'), torna = $('.ap-s-torna'), sF = $('.ap-s-f'), sN = $('.ap-s-n'), voce = $('.ap-s-dice'), bottone = sezione.querySelector('.ap-scegli'), pezzi = [sezione.querySelector('.ap-stampa'), sezione.querySelector('.ap-testi')], caduta = pezzi[1], tinta = D.querySelector('meta[name=theme-color]');
  for (const s of ['.ap-quando', '.ap-prezzo']) $('.ap-s-info').append(sezione.querySelector(s).cloneNode(true)); $('.ap-atti').append(sezione.querySelector('.ap-atti a:not(.ap-scegli)').cloneNode(true));
  for (const f in FILE) sF.add(new Option(f, f));
  const S = { stato: 'chiusa', scelti: [], sopra: null, sola: false, zona: false }, stretto = () => innerWidth / innerHeight <= .8, tocco = matchMedia('(hover:none) and (pointer:coarse)').matches;
  let P = null, tela = null, carico = null, rotta = false, gesto = null, foglio = null, spinta = false, fuoco = null, immagine = null, tolti = [], tintaPrima = '', lontano = false, attesa = false, volta = 0, eraAccesa = false, taglio = null, fretta = false, gesto0 = performance.now();

  /* ── le parole ── */
  const prova = D.createElement('span'); prova.style.cssText = 'position:fixed;left:-9999px;top:0;visibility:hidden;white-space:pre'; D.body.append(prova);
  const largo = (s) => { const c = getComputedStyle(s); prova.style.font = c.font; prova.style.letterSpacing = c.letterSpacing; prova.textContent = s.selectedOptions[0]?.text || '–'; s.style.width = `calc(${prova.getBoundingClientRect().width.toFixed(1)}px + .07em)`; };
  const numeri = (f) => { if (sN.dataset.f === f) return; sN.dataset.f = f; sN.replaceChildren(...Array.from({ length: FILE[f] }, (_, i) => new Option(i + 1, i + 1))); };
  function scrivi() {
    const v = ordina(S.scelti), seduto = S.stato === 'seduto', p = v[0]; el.classList.toggle('ap-s-seduto', seduto); el.classList.toggle('ap-s-zona', S.zona); h2.textContent = seduto ? dice(v) + '.' : 'Scegli il posto.'; h2.classList.toggle('sr', seduto);
    if (p) { sF.value = p[0]; numeri(p[0]); sN.value = num(p); } else { numeri('I'); sF.value = 'I'; sN.value = 18; } $('.ap-s-po').textContent = v.length > 1 ? 'posti' : 'posto'; $('.ap-s-e').textContent = v.length > 1 ? ` e ${num(v[1])}` : ''; largo(sF); largo(sN);
    nota.textContent = attesa ? 'La sala si apre tra un attimo.' : seduto ? `Su Vivaticket cerca ${dice(v).toLowerCase().replace(/fila (\w)/, (_, f) => 'fila ' + f.toUpperCase())}: ${v.length > 1 ? 'se sono liberi, sono tuoi' : 'se è libero, è tuo'}.${P ? ' Vista ricostruita al computer.' : ''}` : rotta ? 'Scegli la fila e il numero, poi cercali su Vivaticket.' : S.zona ? 'Ora tocca la tua poltrona.' : stretto() ? 'Tocca la zona che ti piace, poi la poltrona.' : 'Clicca una poltrona e guardi il palco da lì.';
    const altro = seduto && (v.length > 1 || accanto(p)); piu.hidden = !altro; piu.textContent = v.length > 1 ? 'Ne basta uno' : 'Aggiungi il posto accanto'; torna.textContent = seduto && !rotta ? 'Cambia posto' : S.zona ? 'Tutta la platea' : 'Torna'; misura();
  }
  /** la platea si disegna dove non ci sono parole */
  function misura() { if (!P) return; const r = tela.getBoundingClientRect(), t = $('.ap-s-riga').getBoundingClientRect(), g = parseFloat(getComputedStyle(testi).paddingLeft) || 16, su = (stretto() ? 18 : 22) - r.top; P.zone({ mappa: { x0: g, x1: r.width - g, y0: su, y1: t.top - r.top - (stretto() ? 12 : 18) }, sotto: t.top - r.top }); }
  function segui() { if (!P || !S.sopra || S.stato === 'apre' || S.stato === 'chiude') { qui.classList.remove('on'); return; } const p = P.dove(S.sopra); if (!p) return; if (qui.dataset.p !== S.sopra) { qui.dataset.p = S.sopra; qui.textContent = dice([S.sopra]); } const w = qui.offsetWidth / 2 + 8, W = tela.clientWidth; qui.style.transform = `translate3d(${lim(p.x, w, W - w).toFixed(1)}px,${Math.max(96, p.y - (S.sola || !tocco ? 12 : 42)).toFixed(1)}px,0) translate(-50%,-100%)`; qui.classList.add('on'); }
  const avvisa = (n, detail) => sezione.dispatchEvent(new CustomEvent(n, { bubbles: true, detail })), passa = (s) => { S.stato = s; el.dataset.stato = s; avvisa('ap-stato', { stato: s, aperta: s !== 'chiusa' }); };

  /* ── la sala: si prepara una volta, a pezzetti ── */
  // solo a riposo: manifesto a schermo e nessun gesto da almeno un secondo; appena si tocca o si scorre si ferma. Se invece la mano è già sul bottone si va dritti, un pezzetto per fotogramma
  const quiete = (f) => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 400 }) : requestAnimationFrame(() => setTimeout(() => f({ timeRemaining: () => 9 }), 0));
  // più pezzetti corti di fila stanno nello stesso fotogramma: 3 millesimi a riposo, 8 se qualcuno aspetta
  let finoA = 0; const respiro = () => performance.now() < finoA ? null : new Promise((si) => { const ok = () => { finoA = performance.now() + (fretta ? 8 : 3); si(); }; let n = 0; const f = (d) => { if (signal.aborted || fretta || S.stato !== 'chiusa') return void requestAnimationFrame(() => setTimeout(ok, 0)); const s = stampa.stato(); if (performance.now() - gesto0 < 1000 || !s.acceso || !s.visibile || D.hidden) return void setTimeout(f, 120); if (!d || (d.timeRemaining() < 8 && ++n < 4)) return void quiete(f); ok(); }; f(); });
  const lettere = ((s) => ({ w: s.viewBox.baseVal.width, h: s.viewBox.baseVal.height, tracciati: [...s.querySelectorAll('path')].map((p) => [...(p.getAttribute('transform') || '').match(/-?[\d.]+/g).map(Number), p.getAttribute('d')]) }))(sezione.querySelector('.ap-let-2'));
  function prepara(subito = false) {
    fretta ||= subito; return carico ||= (async () => {
      await respiro(); const piccolo = Math.min(innerWidth, innerHeight) < 600; tela = D.createElement('canvas'); tela.className = 'ap-s-tela'; tela.setAttribute('role', 'img'); tela.setAttribute('aria-label', 'La platea del Teatro Carani con le poltrone e lo schermo sul palco'); scena.replaceChildren(tela);
      const { creaSala } = await import('./sala.js'); await respiro(); if (signal.aborted) return null;
      const Q = await creaSala(tela, { dati, tre, premura: fretta, piccolo, respiro, calma, lettere, suSopra: (n, sola) => { S.sopra = n; S.sola = sola; tela.style.cursor = n && !sola ? 'pointer' : ''; }, suScelto: (v) => scelto(v), suArrivo: () => {}, suZona: (si) => { if (S.zona !== si) { S.zona = si; scrivi(); } }, suPasso: segui });
      tela.addEventListener('webglcontextlost', (e) => { e.preventDefault(); persa(); }, { once: true });
      if (primo) { const i = new Image(); i.crossOrigin = 'anonymous'; i.src = primo(); await i.decode().then(() => { immagine = i; Q.film(i); }).catch(() => {}); } componi(Q); Q.inizio(); await Q.scalda(); if (signal.aborted) { Q.distruggi(); return null; } P = Q; misura(); return Q;
    })().catch((e) => { console.warn('sala', e); rotta = true; el.classList.add('ap-senza'); scrivi(); return null; });
  }
  function componi(Q) { const m = manifesto(), r = tela.getBoundingClientRect(); Q.manifesto({ ...m, su: foglio ? m.top - r.top : 0, giu: foglio ? r.bottom - m.top - m.H : 0 }); }
  function persa() { P?.distruggi(true); P = null; carico = null; if (S.stato === 'chiusa') return; aspetta(true); prepara().then((Q) => { aspetta(false); if (!Q || S.stato === 'chiusa') return; accendi(Q); S.scelti.length ? Q.siediti(S.scelti, .001) : Q.dallAlto(.001); }); }
  function collega(Q) { const v = stampa.video; if (v && v.readyState >= 2) return Q.film(v); if (immagine) Q.film(immagine); if (v) v.addEventListener('playing', () => P?.film(v), { once: true, signal }); else stampa.carica().then(() => { if (stampa.video && P && S.stato !== 'chiusa') { stampa.presta(true); collega(P); } }); }
  function accendi(Q) { componi(Q); collega(Q); Q.inizio(); misura(); Q.vivi(); }

  /* ── mai nero: finché la sala non c'è, dietro lo strappo ci sono subito loro due a colori veri sul rosso dello schermo, vicini come sul manifesto. È lo stesso quadro da cui parte la sala: quando arriva la camera arretra e la scopre ── */
  const aspetta = (si) => { if (attesa === si) return; attesa = si; el.classList.toggle('ap-s-attesa', si); scrivi(); };
  function colori() { if (stampa.stato().morto) return; const via = 3 * innerHeight + 900; Object.assign(stampa.striscia, { y: innerHeight / 2, apertura: 120, pendenza: 0, avanza: 1, alza: 0, gonfia: 0 }); stampa.fogli.alto = [0, -via, 0]; stampa.fogli.basso = [0, via, 0]; stampa.fogli.sotto = 1; caduta.style.visibility = 'hidden'; foglio.classList.add('ap-viva'); stampa.accendi({ salita: false }).then(() => { if (calma && attesa) stampa.disegna(); }); }

  /* ── lo strappo: un gesto solo. verso 1 = via il manifesto, -1 = torna su ── */
  const corre = (v) => v * v * (1.7 - .7 * v), riposo = { y: 0, ap: 120, pe: -.022 }, DURA = 860;
  // lo muove il disegno della stampa; se quella si ferma (scheda video persa) il gesto finisce lo stesso
  const strappo = (g) => { gesto = g; setTimeout(() => { if (gesto === g) { gesto = null; g.fine(); } }, DURA + 1300); };
  function passo(t, s) {
    if (!gesto) return S.stato !== 'chiusa'; const g = gesto, k = lim((t - (g.da ??= t)) / DURA), v = g.verso > 0 ? k : 1 - k, z = s.striscia, { W, H } = g, presa = dolce(lim(v / .17)), a = corre(lim((v - .07) / .80)), b = corre(lim((v - .16) / .84)), ap = riposo.ap * (1 + .55 * presa); g.v = v;
    z.y = riposo.y; z.apertura = ap; z.pendenza = riposo.pe - .034 * presa; z.avanza = 1; z.alza = presa; z.gonfia = 0;
    s.fogli.alto = [-W * .07 * a, -(riposo.y + ap / 2 + W * .09 + 60) * a, -.17 * a]; s.fogli.basso = [W * .05 * b, (H - riposo.y + ap / 2 + W * .065 + 60) * b, .12 * b]; caduta.style.transform = b ? `translate3d(${s.fogli.basso[0].toFixed(2)}px,${s.fogli.basso[1].toFixed(2)}px,0) rotate(${s.fogli.basso[2].toFixed(5)}rad)` : '';
    // appena la sala c'è prende il posto dei colori veri sotto la carta (è la stessa immagine), poi la camera lascia lo schermo
    if (g.verso > 0) { if (P && !g.sala) { g.sala = true; accendi(P); s.fogli.sotto = 0; } if (g.sala && !g.volo && k > .10) { g.volo = true; parte(P); } if (k > .70) mostra(true); }
    if (k >= 1) { gesto = null; g.fine(); } return true;
  }
  const mostra = (si) => el.classList.toggle('ap-s-parole', si), via = () => { if (foglio) foglio.style.visibility = 'hidden'; stampa.spegni(); }, aperto = () => { passa(S.scelti.length ? 'seduto' : 'alto'); scrivi(); mostra(true); };
  /** la camera lascia lo schermo: sopra le file, oppure dritta alla poltrona del link */
  const parte = (Q) => { if (S.scelti.length) Q.siediti(S.scelti, 1.7); else Q.dallAlto(1.15); };

  /* da un altro punto della pagina: si strappa la pagina, dal basso, con il suo filo di carta */
  const davanti = (x = bottone) => { const b = x.getBoundingClientRect(), e = D.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!e && x.contains(e); };
  function strappaPagina(verso, fine) {
    const w = innerWidth, h = el.offsetHeight, n = Math.round(lim(w / 15, 26, 110)), sale = w * .045, d = [], f = []; let z = 0; for (let i = 0; i <= n; i++) { z = z * .74 + (Math.random() - .5) * 26; d.push(z + (Math.random() - .5) * 8); f.push(5 + Math.random() * 10); }
    const bordo = (y, carta) => `polygon(${d.map((q, i) => `${(w * i / n).toFixed(1)}px ${(y + q - (i / n - .5) * 2 * sale - (carta ? f[i] : 0)).toFixed(1)}px`).join(',')},${w}px ${h + 140}px,0px ${h + 140}px)`, giu = h + sale + 50, su = -sale - 50, o = { duration: verso > 0 ? 620 : 480, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'both' };
    taglio?.forEach((a) => a.cancel()); orlo.style.visibility = 'visible'; taglio = [[el, false], [orlo, true]].map(([x, c]) => x.animate([{ clipPath: bordo(verso > 0 ? giu : su, c) }, { clipPath: bordo(verso > 0 ? su : giu, c) }], o)); const t = taglio; t[0].finished.then(() => { if (taglio !== t) return; fine?.(); t.forEach((a) => a.cancel()); taglio = null; orlo.style.visibility = ''; }).catch(() => {});
  }

  function apri(v = []) {
    if (S.stato !== 'chiusa') return; lontano = !davanti(); eraAccesa = stampa.stato().acceso; S.scelti = v; S.zona = false; fuoco = D.activeElement; prepara(true); mano.salta(); mano.libera(false); const m = manifesto(), viva = !lontano && sezione.classList.contains('ap-viva') && !calma && !stampa.stato().morto, z = stampa.striscia; riposo.y = z.y; riposo.ap = z.apertura; riposo.pe = z.pendenza; passa('apre');
    // il manifesto passa davanti alla sala: stesso posto, stesse misure. Se la sala non è pronta serve anche da lontano, senza la carta: sotto lo strappo ci sono già loro due
    if (!lontano || !P) { const c = getComputedStyle(sezione), r = el.getBoundingClientRect(), q = sezione.getBoundingClientRect(); foglio = D.createElement('div'); foglio.className = 'ap ap-s-foglio' + (sezione.classList.contains('ap-viva') ? ' ap-viva' : ''); foglio.inert = true; foglio.style.cssText = `top:${lontano ? -r.top : q.top - r.top}px;height:${q.height}px;--su:${c.getPropertyValue('--su') || '0px'};--giu:${c.getPropertyValue('--giu') || '0px'}`; foglio.append(...pezzi); el.append(foglio); const o = caduta.getBoundingClientRect(); caduta.style.transformOrigin = `${m.left + m.W / 2 - o.left}px ${m.top + m.H - o.top}px`; if (!viva && !P) colori(); }
    D.documentElement.classList.add('in-sala'); el.classList.add('ap-aperta'); el.inert = false; tolti = [...D.body.children].filter((x) => x !== el && x !== prova && !x.inert && !/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(x.tagName) && !x.matches('.top')); tolti.forEach((x) => { x.inert = true; });
    if (tinta) { tintaPrima = tinta.content; tinta.content = '#0a0706'; } if (!S.link) { history.pushState({ ...history.state, apSala: 1 }, ''); spinta = true; } stampa.presta(true); scrivi(); el.focus({ preventScroll: true });
    const n = ++volta, poi = () => { aspetta(true); carico.then((Q) => { if (n !== volta || S.stato === 'chiusa' || S.stato === 'chiude') return; aspetta(false); if (!Q) return via(); accendi(Q); stampa.fogli.sotto = 0; requestAnimationFrame(() => { via(); parte(Q); }); }); };
    if (viva) strappo({ verso: 1, W: m.W, H: m.H, fine: () => { if (S.stato === 'apre') aperto(); if (P && stampa.fogli.sotto === 0) via(); else poi(); } }); else { aperto(); if (P) { via(); accendi(P); parte(P); } else poi(); if (lontano && !calma) { mostra(false); setTimeout(() => { if (S.stato === 'alto' || S.stato === 'seduto') mostra(true); }, 430); strappaPagina(1); } }
  }
  function chiudi({ subito = false, storia = true } = {}) {
    if (S.stato === 'chiusa' || S.stato === 'chiude') return; const era = S.stato, g = gesto, viva = !!foglio?.classList.contains('ap-viva') && !calma && !subito && !stampa.stato().morto; passa('chiude'); mostra(false); S.sopra = null; qui.classList.remove('on');
    if (spinta && storia) history.back(); else if (new URLSearchParams(location.search).has('posto')) senzaPosto(); spinta = S.link = false; if (foglio) foglio.style.visibility = '';
    const fine = () => {
      P?.ferma(); stampa.fogli.alto = [0, 0, 0]; stampa.fogli.basso = [0, 0, 0]; stampa.fogli.sotto = 1; caduta.style.transform = caduta.style.transformOrigin = caduta.style.visibility = ''; aspetta(false); if (foglio) { sezione.prepend(pezzi[0]); pezzi[0].after(pezzi[1]); foglio.remove(); foglio = null; } gesto = null; D.documentElement.classList.remove('in-sala');
      el.classList.remove('ap-aperta', 'ap-s-seduto', 'ap-s-zona'); el.inert = true; tolti.forEach((x) => { x.inert = false; }); tolti = []; if (tinta && tintaPrima) tinta.content = tintaPrima; S.scelti = []; S.zona = false; passa('chiusa'); scrivi(); mano.libera(true); stampa.presta(false); if (eraAccesa) stampa.accendi({ salita: false }); else stampa.spegni(); if (fuoco?.isConnected && fuoco !== D.body && davanti(fuoco)) fuoco.focus({ preventScroll: true });          // mai su un manifesto coperto: il muro ci andrebbe
    };
    if (lontano && !calma && !subito) return strappaPagina(-1, fine); if (!viva) return fine(); const m = manifesto(); stampa.fogli.sotto = P ? 0 : 1; strappo({ verso: -1, W: m.W, H: m.H, da: g ? performance.now() - (1 - (g.v || 0)) * DURA : undefined, fine }); if (P) P.alLed(era === 'seduto' ? .8 : .76); stampa.accendi({ salita: false });
  }
  const senzaPosto = () => { const u = new URL(location.href); u.searchParams.delete('posto'); history.replaceState({ ...history.state, apSala: undefined }, '', u); };

  /* ── i comandi ── */
  function scelto(v) { S.scelti = v; S.zona = false; passa('seduto'); scrivi(); voce.textContent = dice(v); const u = new URL(location.href); u.searchParams.set('posto', ordina(v).join(',')); u.search = u.search.replace(/%2C/gi, ','); history.replaceState(history.state, '', u); avvisa('ap-posto', { posti: ordina(v) }); }
  const siedi = (v) => { if (P) P.siediti(v); else scelto(v); };
  const suTorna = () => { if (S.stato === 'seduto' && !rotta) { S.scelti = []; passa('alto'); scrivi(); const u = new URL(location.href); u.searchParams.delete('posto'); history.replaceState(history.state, '', u); P?.dallAlto(); } else if (S.zona) P?.tutta(); else chiudi(); };
  const A = (x, e, f, o = {}) => x.addEventListener(e, f, { signal, ...o });
  A(torna, 'click', suTorna); A(piu, 'click', () => { const v = ordina(S.scelti); if (v.length > 1) return siedi([S.primo || v[0]]); S.primo = v[0]; const b = P ? P.accanto(v[0]) : accanto(v[0]); if (b) siedi([v[0], b]); });
  A(sF, 'change', () => { const f = sF.value, n = Math.min(num(S.scelti[0] || 'I18'), FILE[f]); siedi([f + n]); }); A(sN, 'change', () => siedi([sF.value + sN.value]));
  A(bottone, 'click', (e) => { if (rotta && bottone.matches('a[href]')) return; e.preventDefault(); apri(); }); for (const e of ['pointerenter', 'touchstart', 'focus']) A(bottone, e, () => prepara(true), { passive: true });
  for (const e of ['scroll', 'wheel', 'touchstart', 'touchmove', 'pointerdown', 'keydown']) A(window, e, () => { gesto0 = performance.now(); }, { passive: true, capture: true });
  // con la sala aperta la pagina sotto resta ferma
  for (const e of ['wheel', 'touchmove']) A(el, e, (x) => { if (x.cancelable && !x.target.closest('select')) x.preventDefault(); }, { passive: false });
  A(window, 'keydown', (e) => { if (S.stato === 'chiusa') return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return chiudi(); } const t = e.target; if (!t.closest?.('select,button,a') && [' ', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault(); }, { capture: true });
  A(window, 'popstate', () => { if (S.stato !== 'chiusa' && S.stato !== 'chiude') chiudi({ storia: false }); }); A(window, 'click', (e) => { const a = e.target.closest?.('a[href^="#"]'); if (a && S.stato !== 'chiusa' && !el.contains(a) && a.hash !== '#posti') chiudi({ subito: true, storia: false }); }, { capture: true });
  A(window, 'resize', () => { if (S.stato !== 'chiusa') scrivi(); }); D.fonts?.ready.then(() => { if (!signal.aborted) scrivi(); });
  signal.addEventListener('abort', () => { P?.distruggi(); el.remove(); orlo.remove(); prova.remove(); D.documentElement.classList.remove('in-sala'); }, { once: true }); if (history.state?.apSala && !dalLink().length) senzaPosto(); scrivi();

  // si prepara da sola quando la pagina è ferma; con poca rete solo se la mano va sul bottone
  return { el, apri, chiudi, prepara, passo, scalda() { if (!lenta() && !signal.aborted) prepara(); }, link: () => { const v = dalLink(); if (!v.length) return false; S.link = true; apri(v); return true; }, get aperta() { return S.stato !== 'chiusa'; }, get attesa() { return attesa; }, get sala() { return P; }, posti: () => ordina(S.scelti), stato: () => ({ ...S, pronta: !!P, rotta, ...(P ? P.info() : {}) }) };
}
