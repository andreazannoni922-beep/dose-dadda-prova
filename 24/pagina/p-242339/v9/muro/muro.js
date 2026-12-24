// Il muro: manifesti veri (HTML) uno sull'altro. Scorri e quello in alto si strappa e scopre quello sotto; ogni manifesto dice come (data-strappo).
// La carta che resta è un solo clip-path; riccioli, fibra e ombre stanno su una tela trasparente ai clic: se la tela non c'è, lo strappo funziona lo stesso.
import { creaCarta } from './carta.js';

import { taglia, cl, mix } from './tagli.js';
export { taglia };

/* ── il muro: chi sta sopra, chi sta sotto, e lo strappo che segue lo scorrimento ── */
// dito = col tocco una passata porta al manifesto dopo e non ne salta nessuno: ci pensa lo scorrimento del telefono, con una fermata per manifesto. Con mouse e rotella non c'è
export function creaMuro(cont, { fermo = matchMedia('(prefers-reduced-motion: reduce)').matches, dito = !fermo && matchMedia('(hover: none) and (pointer: coarse)').matches && !!window.CSS?.supports('scroll-snap-stop: always'), passo = .8, sosta = dito ? .12 : .34, chiude: CHIUDE = 350, scorri = null, logo = '.brand img' } = {}) {
  const palco = cont.querySelector('.mu-palco'), M = [...palco.querySelectorAll('.mf')], N = M.length, noto = (id) => M.findIndex((m) => m.id === id || m.contains(document.getElementById(id)));
  const fondo = (m) => m.dataset.fondo || 'rosso', stato = { attivo: 0, sotto: 1, p: 0, q: 0, vivo: !fermo, tela: false };
  if (fermo) { M.forEach((m) => { m.toggleAttribute('data-carta', fondo(m) === 'carta'); m.toggleAttribute('data-rosso', fondo(m) === 'rosso'); }); const o = new IntersectionObserver((es) => es.forEach((e) => e.target.dispatchEvent(new CustomEvent(e.isIntersecting ? 'mf-vista' : 'mf-via')))); M.forEach((m) => o.observe(m)); return { vai: (id) => { const i = noto(id); if (i >= 0) M[i].scrollIntoView({ behavior: 'auto' }); return i >= 0; }, stato: () => ({ ...stato }), distruggi: () => o.disconnect() }; }

  cont.classList.add('mu-vivo'); cont.style.setProperty('--mu-n', N); cont.style.setProperty('--mu-passo', passo); document.documentElement.style.setProperty('--mu-strappo', (passo * (1 - sosta)).toFixed(4));
  const nuovaTela = () => { const t = Object.assign(document.createElement('canvas'), { className: 'mu-tela' }); t.setAttribute('aria-hidden', 'true'); t.addEventListener('webglcontextlost', persa); return t; }; let tela = nuovaTela(), carta = null; palco.append(tela);
  // la scheda video si è ripresa la tela: via subito (una tela morta può diventare bianca e coprire tutto), lo strappo continua col solo ritaglio, e appena si sta fermi se ne fa una nuova
  function persa() { if (!vivo) return; tela.remove(); carta = null; stato.tela = false; setTimeout(() => riposo(() => { if (!vivo || carta) return; const z = tela.style.cssText; tela = nuovaTela(); tela.style.cssText = z; palco.append(tela); accende(); }), 1500); }
  const colori = new Map(), colore = (m) => colori.get(m) || colori.set(m, getComputedStyle(m).backgroundColor).get(m), rgb = (m) => (colore(m).match(/[\d.]+/g) || [176, 38, 30]).slice(0, 3).map((v) => v / 255);
  const poi = cont.nextElementSibling?.firstElementChild; poi?.style.setProperty('--mu-dopo', colore(poi));
  let W = 0, H = 0, SU = 0, tagli = {}, pPrima = 0, aPrima = -1, q = 0, y0 = -1, verso = 1, mosso = -1e9, chiusura = null, presa = null, salto = null, raf = 0, t0 = 0, visti = new Set(), vivo = true, pulita = true, rotto = -1, apre = -1, sopra = -1, sotto = -1;
  // il punto dove si rompe: data-centro="x y" in percento della figura del manifesto (.st-chi, o quella detta da data-figura); se la figura non c'è, dello schermo
  const CENTRO = { sfonda: '50 45', meta: '50 45' }, SEMI = { meta: 2, sfonda: 4, morsi: 5, foglio: 6 };          // il seme decide la forma dello strappo: questi sono quelli scelti a occhio e non cambiano se si aggiunge un manifesto
  function centro(m) { const c = (W < 760 && m.dataset.centroTel || m.dataset.centro || CENTRO[m.dataset.strappo] || '50 45').split(/[\s,]+/).map(Number), f = m.querySelector(m.dataset.figura || '.st-chi'), P = palco.getBoundingClientRect(), R = f ? f.getBoundingClientRect() : null; return R && R.width > 9 ? [R.left - P.left + R.width * c[0] / 100, R.top - P.top + R.height * c[1] / 100] : [W * c[0] / 100, SU + (m.querySelector('.mf-testo')?.offsetHeight || H) * c[1] / 100]; }
  // il logo sta fermo in cima e la carta cambia sotto di lui: nero sulla carta, bianco sul rosso e sul nero. Il momento giusto lo dice lo strappo, che sa quando quel posto resta scoperto
  const LOGO = document.querySelector(logo), diCarta = (i) => i < N && fondo(M[i]) === 'carta';
  function quandoLogo(T) { const r = LOGO?.getBoundingClientRect(), P = palco.getBoundingClientRect(), c = r && r.width > 9 && r.bottom > 9; T.logo = T.scopre?.(c ? r.left - P.left + r.width / 2 : 60, c ? r.top - P.top + r.height / 2 : SU + 40); return T; }
  const taglio = (i) => tagli[i] || (tagli[i] = Object.assign(quandoLogo(taglia(W, H, SEMI[M[i].dataset.strappo] || i + 1, M[i].dataset.strappo, { su: SU, vh: M[i].querySelector('.mf-testo')?.offsetHeight || H, centro: centro(M[i]) })), { col: rgb(M[i]), stampa: /^(foglio|meta)$/.test(M[i].dataset.strappo) ? ritratto(M[i]) : null }));
  // la stampa di un manifesto ridisegnata su una tela: serve ai fogli interi e alle metà, che piegandosi la mostrano ancora. Fondi, righe, tracciati e parole, ognuno dove sta adesso; sopra, la figura
  function ritratto(m) {
    const vive = [], chiama = () => m.dispatchEvent(new CustomEvent('mf-ritratto', { detail: { tele: vive } })); chiama(); const k = Math.min(devicePixelRatio || 1, (W < 760 ? 1200 : 1500) / Math.max(W, H)), c = Object.assign(document.createElement('canvas'), { width: Math.round(W * k), height: Math.round(H * k) }), x = c.getContext('2d'), P = palco.getBoundingClientRect(), piena = (v) => v && !/transparent|, 0\)$/.test(v), w = document.createTreeWalker(m, NodeFilter.SHOW_TEXT), R = document.createRange();
    x.fillStyle = colore(m); x.fillRect(0, 0, c.width, c.height); x.setTransform(k, 0, 0, k, -P.left * k, -P.top * k);
    m.querySelectorAll(':scope *:not(svg *)').forEach((e) => { const b = e.getBoundingClientRect(), s = getComputedStyle(e), su = parseFloat(s.borderTopWidth), giu = parseFloat(s.borderBottomWidth); if (b.width < 2 || b.height < 2 || s.visibility === 'hidden') return; if (piena(s.backgroundColor)) { x.fillStyle = s.backgroundColor; x.fillRect(b.left, b.top, b.width, b.height); } if (su) { x.fillStyle = s.borderTopColor; x.fillRect(b.left, b.top, b.width, su); } if (giu) { x.fillStyle = s.borderBottomColor; x.fillRect(b.left, b.bottom - giu, b.width, giu); } });
    while (w.nextNode()) { const n = w.currentNode, s = n.parentElement && getComputedStyle(n.parentElement); if (!n.data.trim() || s.visibility === 'hidden') continue; x.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; x.fillStyle = s.color; for (const v of n.data.matchAll(/\S+/g)) { R.setStart(n, v.index); R.setEnd(n, v.index + v[0].length); const b = R.getBoundingClientRect(), z = s.textTransform === 'uppercase' ? v[0].toUpperCase() : v[0], t = x.measureText(z); if (b.width < 2) continue; x.save(); x.translate(b.left, b.top + (t.fontBoundingBoxAscent || b.height * .78)); x.scale(b.width / (t.width || 1), 1); x.fillText(z, 0, 0); x.restore(); } }
    m.querySelectorAll('svg path').forEach((p) => { const t = p.getScreenCTM(); if (!t) return; x.setTransform(t.a * k, t.b * k, t.c * k, t.d * k, (t.e - P.left) * k, (t.f - P.top) * k); x.fillStyle = getComputedStyle(p).fill; x.fill(new Path2D(p.getAttribute('d'))); }); const F = [...m.querySelectorAll('.st-chi')]; if (!F.length && !vive.length) return c;
    // la persona si muove fino a un attimo prima: quando il manifesto comincia a rompersi la si ricopia nella posa in cui si è fermata. Chi la disegna risponde a «mf-ritratto» mettendo la sua tela in detail.tele; se nessuno risponde c'è l'immagine ferma
    const s = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height, v: 0 }), y = s.getContext('2d'), posa = () => { const P = palco.getBoundingClientRect(); y.drawImage(c, 0, 0); (vive.length ? vive : F).forEach((f) => { const b = f.getBoundingClientRect(); try { y.drawImage(f, (b.left - P.left) * k, (b.top - P.top) * k, b.width * k, b.height * k); } catch (e) { /* immagine non ancora arrivata */ } }); s.v++; };
    posa(); s.rifa = () => { vive.length = 0; chiama(); posa(); }; return s;
  }
  function misura() { const w = palco.clientWidth, h = palco.clientHeight; if (w === W && h === H) return; W = w; H = h; SU = -parseFloat(getComputedStyle(palco).top) || 0; tagli = {}; carta?.misura(W, H); if (y0 > 0 && y0 < N && Math.abs(leggi() - y0) > .004) scrollTo({ top: scrollY + cont.getBoundingClientRect().top + altezza() * y0, behavior: 'instant' }); sveglia(); }          // se la finestra cambia altezza, o si gira il telefono, si resta sullo stesso manifesto
  // le fermate: una per manifesto, a metà della sua sosta, più la fine del muro. L'ultima copre tutto il resto della pagina, e lì dentro si scorre liberi
  const fermata = (i) => i > 0 && i < N ? i + (dito ? sosta / 2 : .04) : i, F = []; let resto = null;
  function fermate() {
    for (let i = 0; i <= N; i++) { const e = document.createElement('i'); e.className = 'mu-fermata'; e.style.top = `calc(${fermata(i).toFixed(4)}*var(--mu-passo)*100svh)`; cont.append(e); F.push(e); }
    const e = F[N], fino = () => { const y = cont.getBoundingClientRect().top + scrollY + e.offsetTop, h = Math.floor(document.body.getBoundingClientRect().bottom + scrollY - y) - 1; if (h > 1 && Math.abs(h - e.offsetHeight) > 1) e.style.height = h + 'px'; };
    resto = new ResizeObserver(fino); resto.observe(document.body); fino(); document.documentElement.classList.add('mu-dito');
  }
  let dita = 0, yVero = 0, libero = false; const alTocco = (e) => { dita = e.touches.length; sveglia(); };
  // oltre il muro, scendendo, le fermate si spengono: la pagina corre come tutte le altre. Appena si risale si riaccendono, così una passata forte si ferma sulle domande e non entra nel muro di corsa
  function sciogli() { const y = -cont.getBoundingClientRect().top / altezza(), si = y < N + .002 ? false : Math.abs(y - yVero) > .0005 ? y > yVero : libero; yVero = y; if (si !== libero) document.documentElement.classList.toggle('mu-libero', libero = si); }
  const altezza = () => (cont.offsetHeight - H + SU) / N, leggi = () => cl(-cont.getBoundingClientRect().top / altezza(), 0, N);
  const daY = (y) => { const k = Math.min(N - 1, Math.floor(y)); return k + cl((y - k - sosta) / (1 - sosta)); };

  // chi strappa un manifesto con la mano (la storia) manda qui i brandelli che si staccano: «mu-brano» { x, y (punti del palco), vx, vy, l, id }. Cadono sulla stessa tela, col colore di quel manifesto
  const alBrano = (e) => { const b = e.detail, i = noto(b.id); if (!carta?.pronta || i < 0) return; const u = Math.min(W, H) / 900; carta.stacca({ x: b.x, y: b.y, vx: b.vx * Math.max(u, .6), vy: b.vy * Math.max(u, .6), l: b.l, tozzo: true, fino: b.fino, cala: b.cala }, u, rgb(M[i]), bottoni(M[i])); sveglia(); };
  // «apre»: il manifesto lo apre chi lo disegna (la tela dell'apertura ha già due fogli). Il muro tiene chi sta sopra e chi sta sotto e manda «mf-passo» { p }: se qualcuno risponde con preventDefault() non taglia e non fotografa niente,
  // fa solo cadere qualche pezzo lungo la riga (detail.linea = altezza a sinistra e a destra, in clientY). Se nessuno risponde lo strappo è a strisce
  function passa(i, p) { const e = new CustomEvent('mf-passo', { cancelable: true, detail: { p, linea: null } }), si = !M[i].dispatchEvent(e); M[i].toggleAttribute('data-apre', si && p > 0 && p < 1); return si ? e.detail : null; }
  const PEZZI = [[.09, .49, 34, .66], [.15, .955, -26, .86], [.24, .045, 30, .55]];          // a che punto, dove lungo la riga, spinta di lato, grandezza: al centro e ai bordi, mai davanti alle facce
  // i ritagli che cadono non passano mai sopra un bottone del manifesto che si scopre (quelli larghi tutto lo schermo non si possono evitare)
  let vietati = null; const bottoni = (m) => { if (vietati) return vietati; const P = palco.getBoundingClientRect(); return vietati = m ? [...m.querySelectorAll('a[href],button')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 1 && r.width < W * .6).map((r) => [r.left - P.left, r.top - P.top, r.right - P.left, r.bottom - P.top]) : []; };
  function pezzi(d, p0, p1, i) { if (!carta || !d.linea || p1 <= p0) return; const y0 = palco.getBoundingClientRect().top; PEZZI.forEach(([k, x, vx, l], n) => { const u = Math.min(W, H) / 900; if (p0 < k && p1 >= k && (W > 760 || n < 2)) carta.stacca({ x: W * x, y: mix(d.linea[0], d.linea[1], x) - y0, vx: vx * u, vy: -150 * u, l, tozzo: true }, u, rgb(M[i]), bottoni(M[i + 1])); }); }

  function mostra(a, b, p) {                                        // a sta sopra e si strappa di p, b sta sotto (b = N: la sezione dopo il muro)
    if (p <= .0004) p = 0; if (p >= .9996) { a = b; b = Math.min(N, a + 1); p = 0; } if (apre >= 0 && (apre !== a || !p)) { passa(apre, apre === a ? 0 : 1); apre = -1; } const chi = new Set(); if (a < N) chi.add(a); if (p > 0 && b < N) chi.add(b);
    if (sopra !== a || sotto !== b) { sopra = a; sotto = b; M.forEach((m, i) => { const c = i === a ? 'sopra' : i === b ? 'sotto' : ''; if (m.dataset.mu !== c) m.dataset.mu = c; if (i !== a && m.style.clipPath) m.style.clipPath = ''; }); }
    chi.forEach((i) => { if (!visti.has(i)) M[i].dispatchEvent(new CustomEvent('mf-vista')); }); visti.forEach((i) => { if (!chi.has(i)) M[i].dispatchEvent(new CustomEvent('mf-via')); }); visti = chi;
    const nuovo = rotto !== (p > 0 ? a : -1); if (nuovo) { vietati = null; if (rotto >= 0 && rotto < N && rotto === a) M[rotto].dispatchEvent(new CustomEvent('mf-intero')); rotto = p > 0 ? a : -1; if (rotto >= 0 && rotto < N) { M[rotto].dispatchEvent(new CustomEvent('mf-strappo')); if (carta) tagli[rotto]?.stampa?.rifa?.(); } }   // mentre si strappa la sua figura sta ferma: è carta
    let d = null; if (a < N && p > 0 && M[a].dataset.strappo === 'apre' && (nuovo || apre === a)) { d = passa(a, p); apre = d ? a : -1; }
    if (a < N && p > 0 && !d) { const T = taglio(a); T.posa(p); M[a].style.clipPath = T.poligono(); spingi(a, T); if (carta) { if (a === aPrima && p > pPrima) T.brandelli(pPrima, p, (z) => carta.stacca(z, T.u, T.col, bottoni(M[b]))); carta.disegna(T, performance.now() / 1000); pulita = false; } } else { if (a < N && M[a].style.clipPath) M[a].style.clipPath = ''; spingi(-1); if (d && a === aPrima) pezzi(d, pPrima, p, a); if (carta?.cadono) carta.disegna(null, performance.now() / 1000); else if (!pulita) { carta?.pulisci(); pulita = true; } if (carta?.cadono) pulita = false; } pPrima = p; aPrima = a;
    // due momenti: quando la pagina passa al manifesto dopo (bottoni, barra) e quando il logo ha davvero dietro l'altro colore. Se il logo non deve cambiare, sono lo stesso
    const T = tagli[a], k = d ? .53 : T?.cambia || .5, cima = p > k ? b : a, alto = p > (!d && diCarta(a) !== diCarta(b) && T?.logo || k) ? b : a, f = alto < N ? fondo(M[alto]) : '', tinta = palco.dataset.cima !== f;
    if (tinta) { palco.dataset.cima = f; palco.toggleAttribute('data-carta', f === 'carta'); palco.toggleAttribute('data-rosso', f === 'rosso'); const R = document.documentElement; R.style.backgroundColor = colore(alto < N ? M[alto] : poi || R); }
    const nome = cima < N ? M[cima].id : ''; if (tinta || stato.cima !== nome) { stato.cima = nome; document.documentElement.dataset.mf = nome; dispatchEvent(new CustomEvent('mf-cambia', { detail: { id: nome || null, fondo: f } })); }
    if (p === 0 && a < N && b < N && M[b].dataset.pronto !== '1') { M[b].dataset.pronto = '1'; M[b].dispatchEvent(new CustomEvent('mf-pronto')); }
    if (p === 0 && a < N && !tagli[a]) riposo(() => { if (vivo && W && !tagli[a] && stato.p === 0) carta?.prepara(taglio(a)); });
    stato.attivo = Math.min(a, N); stato.sotto = b; stato.p = p; cont.classList.toggle('mu-finito', a >= N);
  }
  // la mano (o la bocca) muove un attimo il manifesto e la sua carta, insieme: una spinta da dietro, uno strattone
  let spinto = -1; function spingi(i, T) {
    const z = T?.spinta ? T.spinta(T.p) : ''; if (spinto >= 0 && (spinto !== i || !z)) { M[spinto].style.transform = tela.style.transform = ''; spinto = -1; } if (!z) return;
    if (spinto !== i) { M[i].style.transformOrigin = tela.style.transformOrigin = (T.perno || [T.cx, T.cy]).map((v) => v.toFixed(1) + 'px').join(' '); spinto = i; } M[i].style.transform = tela.style.transform = z;
  }
  // tutto si prepara a riposo, un pezzo alla volta: la tela e i suoi programmi, il taglio del primo manifesto, un disegno a vuoto. Quando si scorre non c'è più niente da caricare
  const riposo = (f, entro = 900) => window.requestIdleCallback ? requestIdleCallback(f, { timeout: entro }) : setTimeout(f, 90);
  function accende() { if (!vivo) return; try { carta = creaCarta(tela); } catch (e) { carta = null; } stato.tela = !!carta; if (!carta) return console.warn('muro: senza tela'); carta.misura(W, H); let volte = 0; const prova = () => { if (!vivo || !carta.viva) return; if (stato.p > 0 || !carta.pronta) { if (volte++ < 90) setTimeout(() => riposo(prova), 60); return; } const T = taglio(Math.min(stato.attivo, N - 1)); T.posa(.5); T.poligono(); stato.calda = carta.scalda(T); carta.prepara(T); }; riposo(prova); }
  const est = (t) => 1 - Math.pow(1 - t, 3);
  function giro(t) {
    raf = 0; if (!vivo) return; if (palco.clientHeight !== H || palco.clientWidth !== W) misura(); const dt = Math.min(50, t - t0 || 16); t0 = t; if (dito) sciogli(); const y = leggi(), g = daY(y);
    if (Math.abs(y - y0) > .0002) { if (y0 >= 0) { verso = y > y0 ? 1 : -1; mosso = t; } y0 = y; }
    if (!salto && Math.abs(g - q) > 1.35) salto = { da: Math.round(q), a: Math.round(g), t: t };
    let ancora = true;
    if (salto) { const s = cl((t - salto.t) / 640), k = s * s * (3 - 2 * s); if (salto.a > salto.da) mostra(salto.da, salto.a, k); else mostra(salto.a, salto.da, 1 - k); if (s >= 1) { q = salto.a; salto = null; presa = null; mosso = t; } }
    else {
      const f = g - Math.floor(g), mezzo = f > .001 && f < .999; let meta = g;
      if (t - mosso < 130 || dito && (dita || t - mosso < 420)) { chiusura = null;          // finché il dito tiene la carta, o il telefono sta portando la pagina alla fermata, si segue e basta
        if (presa) { if (verso === presa.v && (presa.v > 0 ? g < presa.a : g > presa.a)) meta = presa.a; else presa = null; } }
      else if (mezzo) { if (!presa) { const k = Math.floor(g), a = verso > 0 ? (f > .16 ? k + 1 : k) : (f < .84 ? k : k + 1); presa = { a, v: a > g ? 1 : -1 }; chiusura = { da: q, a, t }; } meta = presa.a; } else presa = null;
      if (chiusura) { const s = cl((t - chiusura.t) / (apre >= 0 ? 620 : tagli[Math.floor(chiusura.da)]?.chiude || CHIUDE)); q = mix(chiusura.da, chiusura.a, est(s)); if (s >= 1) { q = chiusura.a; chiusura = null; if (dito && !dita) scrollTo({ top: scrollY + cont.getBoundingClientRect().top + altezza() * fermata(q), behavior: 'instant' }); } } else { q += (meta - q) * (1 - Math.exp(-dt / (dito && !dita ? 140 : 70)));          // alzato il dito il telefono arriva alla fermata in un lampo: la carta ci mette un attimo di più, così lo strappo si vede
        if (Math.abs(meta - q) < .0008) q = meta; }
      const k = Math.min(N, Math.floor(q)); mostra(k, k + 1, q - k); stato.q = q; ancora = !!chiusura || Math.abs(meta - q) > 0 || t - mosso < 200 || (mezzo && !presa) || !!carta?.cadono;
    }
    if (ancora) sveglia();
  }
  function sveglia() { if (!raf && vivo) raf = requestAnimationFrame(giro); }
  function vai(id) { const i = noto(id); if (i < 0) return false; const y = scrollY + cont.getBoundingClientRect().top + altezza() * fermata(i); if (Math.round(q) !== i) salto = { da: Math.round(q), a: i, t: performance.now() }; (scorri || ((v) => scrollTo({ top: v, behavior: 'instant' })))(y); sveglia(); return true; }
  function fuori() { const y = scrollY + cont.getBoundingClientRect().top + altezza() * N + 2; if (Math.round(q) !== N) salto = { da: Math.round(q), a: N, t: performance.now() }; (scorri || ((v) => scrollTo({ top: v, behavior: 'instant' })))(y); sveglia(); }          // tutto il muro strappato: si vede la sezione che c'era sotto
  // il tasto Tab entra in un manifesto coperto, o nella sezione che sta ancora sotto il muro: ci si arriva strappando
  const alFuoco = (e) => { const m = e.target.closest('.mf'); if (m && cont.contains(m)) { if (m.dataset.mu !== 'sopra') { palco.scrollTop = 0; vai(m.id); } } else if (stato.attivo < N && cont.nextElementSibling?.contains(e.target)) { fuori(); e.target.scrollIntoView({ block: 'nearest' }); } };
  // barra spaziatrice e tasti pagina: un manifesto alla volta, mai uno saltato
  function alTasto(e) {
    const spazio = e.key === ' ', v = e.key === 'PageDown' || spazio && !e.shiftKey ? 1 : e.key === 'PageUp' || spazio ? -1 : 0; if (!v || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.target !== document.body && !cont.contains(e.target) || e.target.closest('input,select,textarea,[contenteditable]') || spazio && e.target.closest('a,button,summary')) return;
    const y = leggi(), k = (salto ? salto.a : Math.round(daY(y))) + v; if (y >= N || y <= 0 && v > 0 && cont.getBoundingClientRect().top > 2 || k < 0) return; e.preventDefault(); if (e.repeat && salto) return; if (k >= N) fuori(); else vai(M[k].id);
  }
  const alClic = (e) => { const a = e.target.closest('a[href^="#"]'), id = a && a.getAttribute('href').slice(1); if (id && noto(id) >= 0 && !e.defaultPrevented) { e.preventDefault(); vai(id); } };
  const oss = new ResizeObserver(misura); oss.observe(palco); addEventListener('scroll', sveglia, { passive: true }); addEventListener('focusin', alFuoco); addEventListener('mu-brano', alBrano); addEventListener('click', alClic); addEventListener('keydown', alTasto); if (dito) { fermate(); for (const e of ['touchstart', 'touchend', 'touchcancel']) addEventListener(e, alTocco, { passive: true }); } misura(); y0 = leggi(); q = Math.round(daY(y0)); mostra(q, q + 1, 0); sveglia(); riposo(accende, 1500);
  return { vai, stato: () => ({ ...stato, id: M[stato.attivo]?.id || null }), guarda(id, p) { const i = noto(id); cancelAnimationFrame(raf); raf = -1; carta?.svuota(); scrollTo({ top: scrollY + cont.getBoundingClientRect().top + altezza() * (i + (p > 0 ? mix(sosta, 1, p) : 0)), behavior: 'instant' }); mostra(i, i + 1, p); }, distruggi() { vivo = false; oss.disconnect(); removeEventListener('scroll', sveglia); removeEventListener('click', alClic); removeEventListener('focusin', alFuoco); removeEventListener('mu-brano', alBrano); removeEventListener('keydown', alTasto); for (const e of ['touchstart', 'touchend', 'touchcancel']) removeEventListener(e, alTocco); resto?.disconnect(); F.forEach((e) => e.remove()); document.documentElement.classList.remove('mu-dito', 'mu-libero'); carta?.distruggi(); tela.remove(); cont.classList.remove('mu-vivo', 'mu-finito'); document.documentElement.style.backgroundColor = ''; delete document.documentElement.dataset.mf; poi?.style.removeProperty('--mu-dopo'); M.forEach((m) => { m.style.clipPath = m.style.transform = ''; delete m.dataset.mu; m.removeAttribute('data-apre'); }); } };
}
