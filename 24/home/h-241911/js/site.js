// Comune a tutte le pagine: interferenze, menu, ingressi, titoli a lettere, anni a rullo, contatori,
// parole che si accendono, sipario rosso della Cup, video del footer, bruciatura fra una pagina e l'altra.
import { startInterferenza } from './interferenza.js';
import { filtroFlames } from './filtro.js';
import { startBruciatura } from './bruciatura.js';
import { fuoco } from './fuoco.js';
// iPhone (risparmio energetico, Safari) può bloccare la partenza automatica dei video: quelli rimasti fermi
// ripartono al primo tocco o scroll, senza dover uscire dalla sezione e rientrare
const inAttesa = new Set(), play0 = HTMLMediaElement.prototype.play, pause0 = HTMLMediaElement.prototype.pause;
HTMLMediaElement.prototype.play = function () {
  const p = play0.call(this);
  p?.catch?.((e) => { if (e?.name === 'NotAllowedError') inAttesa.add(this); });
  return p;
};
HTMLMediaElement.prototype.pause = function () { inAttesa.delete(this); return pause0.call(this); };
// WebKit accetta la ripartenza solo su dito che si alza, clic e tasto (non su touchstart o scroll): si prova lì, e il video esce dall'elenco solo se è partito davvero
const sblocca = () => { for (const v of [...inAttesa]) play0.call(v).then(() => inAttesa.delete(v)).catch(() => {}); };
for (const ev of ['touchend', 'click', 'keydown']) addEventListener(ev, sblocca, { passive: true, capture: true });
export const interf = startInterferenza();
startBruciatura();
export const $ = (id) => document.getElementById(id);
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (v) => Math.min(1, Math.max(0, v));
export const ease = (p) => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
export const lerp = (a, b, t) => a + (b - a) * t;
export { filtroFlames, fuoco };
// scroll morbido su PC (Lenis, come i siti MotionSites); sul telefono resta quello nativo.
// Se il CDN non risponde il sito funziona lo stesso con lo scroll normale.
export let lenis = null;
if (!reduce && matchMedia('(pointer: fine)').matches) {
  try {
    const { default: Lenis } = await import('./vendor/lenis.mjs');
    lenis = new Lenis({ lerp: .1, wheelMultiplier: .95 });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
  } catch { lenis = null; }
}
export const goTo = (top) => lenis ? lenis.scrollTo(top, { duration: 1.4 }) : scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
// cicli per frame che le pagine possono aggiungere
export const onFrame = [];
// un video come spezzone: 'media/recap-v.mp4#12-18' parte a 12 s e torna a 12 s quando arriva a 18 s
export function clip(spec) {
  const [file, t = ''] = spec.split('#'); const [a, b] = t.split('-').map(Number);
  const v = document.createElement('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, crossOrigin: 'anonymous', preload: 'metadata' });
  v.src = file;
  if (a >= 0 && t) {
    const end = b > a ? b : a + 6;
    v.addEventListener('loadedmetadata', () => { v.currentTime = a; }, { once: true });
    v.addEventListener('timeupdate', () => { if (v.currentTime >= end || v.currentTime < a - .3) v.currentTime = a; });
  }
  return v;
}

// ── sezioni dopo le serate ──
// ingressi quando entrano in vista
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vis'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
document.querySelectorAll('.motivi-list > li, .led-list > li, .policy details').forEach((el, i) => { el.classList.add('entra'); el.style.setProperty('--d', ((i % 6) * .07).toFixed(2) + 's'); });
document.querySelectorAll('.rise, .reveal, .art, .yr, .entra').forEach((el) => io.observe(el));
// sicurezza per Safari su iPhone: quello che è già nello schermo si mostra subito, il resto a ogni scroll
let daMostrare = [...document.querySelectorAll('.rise, .reveal, .art, .yr, .entra')], controllo = 0;
const mostraInVista = () => {
  controllo = 0; const lim = innerHeight * .9;
  daMostrare = daMostrare.filter((el) => { const r = el.getBoundingClientRect(); if (r.top < lim && r.bottom > 0) { el.classList.add('vis'); io.unobserve(el); return false; } return true; });
};
const pianifica = () => { if (!controllo && daMostrare.length) controllo = requestAnimationFrame(mostraInVista); };
addEventListener('scroll', pianifica, { passive: true }); addEventListener('resize', pianifica); addEventListener('load', pianifica);
setTimeout(pianifica, 400);
// la Flames Cup: tutto il fondo vira al rosso quando la sezione attraversa il centro dello schermo
if ($('cup')) new IntersectionObserver((es) => es.forEach((e) => document.documentElement.classList.toggle('red', e.isIntersecting)), { rootMargin: '-50% 0px -50% 0px' }).observe($('cup'));
// contatori
const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');   // 5.000 anche a 4 cifre
const counter = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; counter.unobserve(e.target);
  const b = e.target, to = +b.dataset.count, suf = b.dataset.suffix || '', t0 = performance.now();
  const step = (now) => { const p = reduce ? 1 : Math.min(1, (now - t0) / 900); b.textContent = fmt(Math.round(to * (1 - Math.pow(1 - p, 3)))) + suf; if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step); }), { rootMargin: '0px 0px -40% 0px' });
document.querySelectorAll('[data-count]').forEach((b) => counter.observe(b));
// titoli: lettere che salgono una dopo l'altra
document.querySelectorAll('.big').forEach((h) => {
  let c = 0;
  const lines = h.innerHTML.split(/<br\s*\/?>/i).map((line) => {
    const tmp = document.createElement('div'); tmp.innerHTML = line; const txt = tmp.textContent;
    const words = txt.split(' ').map((w) => '<span class="wd2">' + [...w].map((ch) => '<span class="ch" style="--c:' + (c++) + '">' + ch + '</span>').join('') + '</span>').join(' ');
    return '<span class="ln">' + words + '</span>';
  });
  h.setAttribute('aria-label', h.textContent); h.innerHTML = lines.join(''); h.classList.add('split');
});
// anni: ogni cifra rulla da 0 al suo valore
document.querySelectorAll('.y').forEach((y) => {
  const t = y.textContent.trim(); y.setAttribute('aria-label', t);
  y.innerHTML = [...t].map((d, k) => '<span class="dg" aria-hidden="true"><i style="--d:' + d + ';--k:' + k + '">' + [...Array(10).keys()].map((n) => '<b>' + n + '</b>').join('') + '</i></span>').join('');
  y.classList.add('roll');
});
// la linea rossa delle sezioni
const lineIO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('lined'); lineIO.unobserve(e.target); } }), { rootMargin: '0px 0px -20% 0px' });
document.querySelectorAll('.osp, .storia, .partner').forEach((el) => lineIO.observe(el));
const cupImgs = [...document.querySelectorAll('.cup-ph img')];
const zoomBoxes = [...document.querySelectorAll('.dove-ph, .citta-ph, .invito')];
// parole che si accendono mentre si scorre
const wordBlocks = [...document.querySelectorAll('.words')].map((el) => {
  el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="wd">${w}</span>`).join(' ');
  return { el, ws: [...el.querySelectorAll('.wd')] };
});
function after() {
  requestAnimationFrame(after);
  const vh = innerHeight;
  for (const { el, ws } of wordBlocks) {
    const r = el.getBoundingClientRect(); if (r.bottom < -vh || r.top > vh * 2) continue;
    const p = clamp((vh * .85 - r.top) / (r.height + vh * .35));
    const n = Math.round(p * ws.length); ws.forEach((w, i) => w.classList.toggle('lit', reduce || i < n));
  }
  // foto della Cup in parallasse
  for (const im of cupImgs) { const r = im.parentNode.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) continue;
    im.style.setProperty('--py', (reduce ? 0 : ((r.top + r.height / 2) / vh - .5) * -9).toFixed(2) + '%'); }

  if (!document.getElementById('hero')) document.documentElement.classList.toggle('scrolled', scrollY > 40);
  // riquadri con foto o video: la camera si avvicina mentre il riquadro attraversa lo schermo
  for (const el of zoomBoxes) { const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) continue;
    const t = clamp((vh - r.top) / (vh + r.height)); el.style.setProperty('--pz', (reduce ? 1 : 1.16 - .16 * t).toFixed(4)); el.style.setProperty('--py', (reduce ? 0 : (.5 - t) * 6).toFixed(2) + '%'); }
  for (const fn of onFrame) fn(vh);
}
requestAnimationFrame(after);
// footer: un solo video, nel filtro Flames
const footV = $('footV');
// footer: un solo video nel filtro Flames, la torcia riporta i colori dove passi (v6, piaciuta ad Andrea)
if (footV && footV.dataset.src) { let fs; const ds = footV.dataset.src;
  if (/\.(webp|jpg|png)$/.test(ds)) { fs = new Image(); fs.src = ds; } else fs = clip(ds);
  fuoco($('footFx'), fs, { torch: true, torchHost: footV.closest('footer'), radius: 220 }); }

// menu: sipario, link che salgono, finestra con un fotogramma vero per voce
const menu = $('menu'), menuB = $('menuB'), winImg = $('winImg'), win = $('win');
const shots = [[2.5, '16/10'], [8.3, '4/5'], [5.3, '1/1'], [12.2, '16/10'], [3.6, '4/3'], [10.4, '3/4'], [6.7, '16/9']];
// i fotogrammi del menu sono immagini, e si scaricano solo quando si apre (prima era un video da 5,7 MB scaricato da tutti, anche dai telefoni dove la finestra non c'è)
const thumbs = shots.map((_, i) => `media/menu/${i}.webp`); let presi = false;
const prendi = () => { if (presi || !win || getComputedStyle(win).display === 'none') return; presi = true; winImg.src = thumbs[0]; thumbs.slice(1).forEach((u) => { new Image().src = u; }); };
const setOpen = (o) => { if (o) prendi(); if (lenis) o ? lenis.stop() : lenis.start(); menu.classList.toggle('open', o); menu.setAttribute('aria-hidden', String(!o)); menuB.setAttribute('aria-expanded', String(o)); if (o) menu.querySelector('a').focus({ preventScroll: true }); else menuB.focus({ preventScroll: true }); };
menuB.addEventListener('click', () => setOpen(true));
$('menuX').addEventListener('click', () => setOpen(false));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) setOpen(false); });
menu.querySelectorAll('a[data-k]').forEach((a) => {
  const k = +a.dataset.k;
  const show = () => { if (!thumbs[k]) return; winImg.style.opacity = 0; winImg.style.scale = '1.06'; win.style.aspectRatio = shots[k][1];
    setTimeout(() => { winImg.src = thumbs[k]; winImg.style.opacity = 1; winImg.style.scale = '1'; }, 120); };
  a.addEventListener('pointerenter', show); a.addEventListener('focus', show);
  a.addEventListener('click', () => setOpen(false));
});

// ── pagine interne: ogni <canvas data-img> o <canvas data-video> è una foto/video vero nel filtro Flames con la torcia ──
document.querySelectorAll('canvas[data-img], canvas[data-video]').forEach((c) => {
  let src;
  if (c.dataset.img) { src = new Image(); src.decoding = 'async'; src.src = matchMedia('(max-aspect-ratio: 1/1)').matches && c.dataset.imgM ? c.dataset.imgM : c.dataset.img; }
  else src = clip(matchMedia('(max-aspect-ratio: 1/1)').matches && c.dataset.videoM ? c.dataset.videoM : c.dataset.video);
  fuoco(c, src, { torch: true, torchHost: c.parentNode, edge: +(c.dataset.edge || .75) });
});
requestAnimationFrame(() => setTimeout(() => document.documentElement.classList.add('ready-in'), 120));
// copia di un indirizzo o di un testo, con conferma nel bottone
document.querySelectorAll('[data-copy], [data-copy-from]').forEach((b) => b.addEventListener('click', async () => {
  const t = b.dataset.copy || document.getElementById(b.dataset.copyFrom).textContent.trim();
  try { await navigator.clipboard.writeText(t); } catch { return; }
  const was = b.textContent; b.textContent = 'Copiato'; b.classList.add('done');
  setTimeout(() => { b.textContent = was; b.classList.remove('done'); }, 1600);
}));

// ── calamita: il bottone Menu e il logo seguono un poco il mouse ──
if (!reduce && matchMedia('(pointer: fine)').matches) {
  document.querySelectorAll('#menuB, .top .brand, .bento i').forEach((el) => {
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect();
      el.style.translate = `${((e.clientX - r.left) / r.width - .5) * 10}px ${((e.clientY - r.top) / r.height - .5) * 8}px`; });
    el.addEventListener('pointerleave', () => { el.style.translate = ''; });
  });
}

// ── braci: poche scintille che salgono nella chiusura di ogni pagina (il concept "brace") ──
const braci = document.getElementById('braci');
if (braci && !reduce) {
  const g = braci.getContext('2d'); let W = 0, H = 0, on = false; const P = [];
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = braci.clientWidth; H = braci.clientHeight; braci.width = W * d; braci.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
  const spawn = () => ({ x: Math.random() * W, y: H + 10, r: .6 + Math.random() * 1.8, v: 18 + Math.random() * 46, sway: Math.random() * 6.28, life: 0, max: 4 + Math.random() * 6 });
  new IntersectionObserver((es) => es.forEach((e) => { on = e.isIntersecting; if (on) size(); })).observe(braci);
  addEventListener('resize', () => on && size());
  let last = performance.now();
  (function tick(now) {
    requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!on) return;
    while (P.length < (innerWidth < 760 ? 26 : 54)) { const q = spawn(); q.y = Math.random() * H; P.push(q); }
    g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    for (const q of P) {
      q.life += dt; q.y -= q.v * dt; q.x += Math.sin(q.sway + q.life * 1.6) * 12 * dt;
      const a = Math.min(1, q.life * 2) * Math.max(0, 1 - q.life / q.max) * (.55 + .45 * Math.sin(q.life * 9 + q.sway));
      if (a <= 0 || q.y < -10) { Object.assign(q, spawn()); continue; }
      const grd = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.r * 5);
      grd.addColorStop(0, `rgba(255,190,120,${a})`); grd.addColorStop(.35, `rgba(232,72,40,${a * .55})`); grd.addColorStop(1, 'rgba(176,38,30,0)');
      g.fillStyle = grd; g.beginPath(); g.arc(q.x, q.y, q.r * 5, 0, 6.283); g.fill();
    }
  })(last);
}
