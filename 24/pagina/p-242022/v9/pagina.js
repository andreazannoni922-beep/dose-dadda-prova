// La landing Dose & Dadda dentro il sito Flames: la serata (muro, domande, finale) più quello che è del sito, cioè menu, titoli, piede e bruciatura tra le pagine.
import { creaSerata } from './pagina/serata.js';
import { startBruciatura } from '../js/bruciatura.js';
import { fuoco } from '../js/fuoco.js';
const $ = (id) => document.getElementById(id), root = document.documentElement, fermo = matchMedia('(prefers-reduced-motion: reduce)').matches;
startBruciatura();                                                   // i link verso le altre pagine del sito chiudono lo schermo nel fuoco

// iPhone può rifiutare la partenza dei video: quelli rimasti fermi ripartono quando si alza il dito, al clic o a un tasto
const attesa = new Set(), play0 = HTMLMediaElement.prototype.play, pausa0 = HTMLMediaElement.prototype.pause;
HTMLMediaElement.prototype.play = function () { const p = play0.call(this); p?.catch?.((e) => { if (e?.name === 'NotAllowedError') attesa.add(this); }); return p; };
HTMLMediaElement.prototype.pause = function () { attesa.delete(this); return pausa0.call(this); };
for (const e of ['touchend', 'click', 'keydown']) addEventListener(e, () => { for (const v of [...attesa]) play0.call(v).then(() => attesa.delete(v)).catch(() => {}); }, { passive: true, capture: true });

const S = window.PAGINA = creaSerata({ fermo }); root.classList.add('pronta');

/* ── menu (lo stesso del sito) ── */
const menu = $('menu'), menuB = $('menuB'), barra = $('barra'), altri = [$('top'), $('ev'), $('coda')];
const apri = (o) => { menu.classList.toggle('open', o); menu.inert = !o; menu.setAttribute('aria-hidden', String(!o)); for (const a of altri) if (a) a.inert = o; barra.inert = o || !barra.classList.contains('on'); menuB.setAttribute('aria-expanded', String(o)); root.style.overflow = o ? 'hidden' : ''; (o ? $('menuX') : menuB).focus({ preventScroll: true }); };
menuB.addEventListener('click', () => apri(true)); $('menuX').addEventListener('click', () => apri(false)); addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) apri(false); });

/* ── ancore: ognuna va al suo manifesto, e il tasto indietro riporta al punto di prima. Ogni punto della cronologia si ricorda dov'era (manifesto e altezza) ── */
const vai = (id, foc = true) => { if (!S.vai(id)) return false; const m = $(id); if (foc && m) { m.setAttribute('tabindex', '-1'); m.focus({ preventScroll: true }); } return true; };
addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a || a.getAttribute('href') === '#' || e.defaultPrevented) return; const id = a.getAttribute('href').slice(1); e.preventDefault(); if (menu.contains(a)) apri(false); const da = segna(); if (!vai(id) || da === id) return; history.scrollRestoration = 'manual'; history.pushState({ mf: id }, '', '#' + id); }, true);
const segna = () => { const mf = root.dataset.mf || ''; try { history.replaceState({ mf, y: Math.round(scrollY) }, ''); } catch { /* troppi cambi al minuto */ } return mf; };
const torna = (s) => { if (s?.mf) return S.vai(s.mf); if (s?.y == null) return false; scrollTo({ top: s.y, behavior: 'instant' }); return true; };
addEventListener('popstate', (e) => { if (menu.classList.contains('open')) apri(false); if (!torna(e.state)) { const id = location.hash.slice(1); if (id) vai(id, false); } }); addEventListener('pagehide', segna);
// chi torna (da Vivaticket, o ricaricando) ritrova la poltrona e il punto dov'era; chi apre un link con ?posto=H17 ci si siede
const q = new URLSearchParams(location.search), posto = q.get('posto'), arrivo = location.hash.slice(1) || q.get('vai'), era = history.state?.y > 40 ? history.state : null;
if (era || arrivo || posto) { history.scrollRestoration = 'manual'; requestAnimationFrame(() => setTimeout(() => { if (era) { if (posto) S.sala?.siedi(posto); torna(era); } else if (posto && (!arrivo || arrivo === 'posti')) S.posti(posto); else { if (posto) S.sala?.siedi(posto); vai(arrivo, false); } }, 60)); }

/* ── nelle domande la testata resta via anche risalendo, se no copre le parole: torna quando il titolo è di nuovo al suo posto ── */
const dom = $('domande'); if (dom) { let giro = 0; const guarda = () => { giro = 0; const r = dom.getBoundingClientRect(); root.classList.toggle('su-domande', !root.dataset.mf && r.top < -8 && r.bottom > 60); }; const chiama = () => { giro ||= requestAnimationFrame(guarda); }; for (const e of ['scroll', 'resize', 'mf-cambia']) addEventListener(e, chiama, { passive: true }); chiama(); }

/* ── titoli del sito nel piede: lettere che salgono una dopo l'altra ── */
document.querySelectorAll('.foot .big').forEach((h) => { let c = 0; const righe = h.innerHTML.split(/<br\s*\/?>/i).map((r) => { const t = document.createElement('div'); t.innerHTML = r; return '<span class="ln">' + t.textContent.split(' ').map((w) => '<span class="wd2">' + [...w].map((k) => `<span class="ch" style="--c:${c++}">${k}</span>`).join('') + '</span>').join(' ') + '</span>'; }); h.setAttribute('aria-label', h.textContent); h.innerHTML = righe.join(''); h.classList.add('split'); });
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vis'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' }); document.querySelectorAll('.foot .rise,.foot .big').forEach((e) => io.observe(e));

/* ── piede: il video vero del festival nel filtro Flames, la torcia riporta i colori ── */
const quando = (el, dist, fa) => { if (!el) return; const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); fa(); } }, { rootMargin: `${dist * 100}% 0px ${dist * 100}% 0px` }); o.observe(el); };
quando($('coda'), .6, () => { const v = document.createElement('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'metadata' }); v.src = new URL('../media/recap-v.mp4', import.meta.url).href; v.addEventListener('loadedmetadata', () => { v.currentTime = 17; }, { once: true }); v.addEventListener('timeupdate', () => { if (v.currentTime >= 23 || v.currentTime < 16.7) v.currentTime = 17; }); fuoco($('footFx'), v, { torch: true, torchHost: $('coda'), radius: 220 }); });
