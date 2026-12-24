// HOME · la hero è il film di Dose e Dadda nel filtro Flames: la torcia toglie il filtro dove passa, scorrendo il filtro brucia,
// il film si stringe nella finestra della serata. Dal palco in 3D in giù è la home di sempre.
import { startBrace } from '../js/brace.js'; import { strappo } from '../js/strappo.js';
import { interf, $, reduce, clamp, ease, lerp, onFrame, lenis } from '../js/site.js';
const FILM = {"d": {"src": "", "cuts": [0.0, 2.4167, 3.8333, 4.9167, 6.0833, 7.25, 8.6667, 10.0833], "dur": 12.5833, "edge": [0.8, 1.0, 0.9, 0.8, 0.9, 0.8, 0.9, 0.9]}, "m": {"src": "", "cuts": [0.0, 3.75, 4.8333, 6.0, 7.125, 8.5417], "dur": 9.9583, "edge": [0.8, 0.9, 0.8, 0.9, 0.8, 0.9]}};
const qui = (n) => new URL(n, import.meta.url).href; FILM.d.src = qui('duo-pc.mp4'); FILM.m.src = qui('duo-tel.mp4');
const root = document.documentElement, canvas = $('film'), video = $('src'), mobile = () => innerWidth <= 760;
const accendi = () => document.querySelectorAll('#duo .in').forEach((e) => e.classList.add('on'));

let first = true; try { first = !sessionStorage.getItem('brace'); sessionStorage.setItem('brace', '1'); } catch {}
// quando nessuno muove il mouse la torcia passa da un viso all'altro
const giro = (t, W, H) => { const alto = W / H < 1, chi = Math.floor(t / 2.6) % 2 ? 1 : -1, r = Math.min(W, H) * .035; return [W * (.5 + (alto ? .27 : .262) * chi) + Math.cos(t * 2.6) * r, H * (alto ? .43 : .455) + Math.sin(t * 3.1) * r * 1.3]; };
const brace = startBrace({ canvas, video, film: FILM, giro });
if (!brace) { const v = video.cloneNode(); v.className = 'film-fallback'; v.removeAttribute('crossorigin'); v.src = FILM[matchMedia('(max-aspect-ratio: 1/1)').matches ? 'm' : 'd'].src; canvas.replaceWith(v); v.play().catch(() => {}); }
video.addEventListener('timeupdate', () => root.classList.add('film-ok'), { once: true });
for (const e of ['touchend', 'click', 'keydown']) addEventListener(e, () => { if (video.paused) video.play().catch(() => {}); }, { passive: true });          // iPhone in risparmio energia: il film parte al primo tocco
if (first && !reduce) await strappo({ pronto: () => video.readyState >= 3 });
video.currentTime = 0; video.play().catch(() => {}); root.classList.add('ready'); setTimeout(accendi, reduce ? 0 : 260);

const hero = $('hero'), stage = $('stage'), sera = $('serata'), fede = $('fede'), fill = $('fill'), serate = $('serate');
for (const f of fill.querySelectorAll('.fr')) f.innerHTML = [...f.textContent].map((c) => c === ' ' || c === '\u00a0' ? c : `<span>${c}</span>`).join('');
const letters = [...fill.querySelectorAll('.fr span')];
let palco = null; import('../js/palco3d.js').then((m) => m.startPalco($('palcoFx'), { video: 'media/s4.mp4' })).then((f) => { palco = f; if (!f) serate.classList.add('nogl'); }).catch(() => serate.classList.add('nogl'));

// dove stanno la finestra, Fede e le parole, per ogni schermo
let C = null, vw0 = 0, vh0 = 0;
function misura() {
  const vw = innerWidth, vh = stage.clientHeight || innerHeight; if (C && vw === vw0 && vh === vh0) return C; vw0 = vw; vh0 = vh; const g = parseFloat(getComputedStyle(root).getPropertyValue('--gut')) || 20, alto = vw / vh < .9;
  let c, fe, x, y, h2;
  if (mobile() || alto) {
    const m = mobile() ? 16 : 32, w = vw - m * 2, h = Math.min(vh * .42, w * .86), t = mobile() ? 66 : 90; c = { x: m, y: t, w, h, fit: [.5, .385, 1] };
    const giu = vh - t - h, fh = Math.min(giu * 1.16 + 0, vw * .98), fw = fh * .344; fe = { h: fh, x: m - 6 }; x = m; y = t + h + 16; h2 = Math.min((w - fw - 8) / 6.62, vh * .062); stage.style.setProperty('--fe-w', Math.round(fw + 8) + 'px');
  } else {
    // sul computer Fede sta in piedi a sinistra; finestra e parole, insieme, al centro di quello che resta
    const fh = Math.min(vh * .93, vw * .6), fw = fh * .344, sin = Math.max(g, vw * .035); x = sin + fw + vw * .035; h2 = Math.min((vw - x - g - Math.max(400, vw * .29) - vw * .03) / 9.15, vh * .083);
    const testo = Math.max(h2 * 1.8, 150), gap = vh * .045, w = Math.min(vw - x - g, (vh - 84 - gap - testo - vh * .04) * 16 / 9), h = w * 9 / 16, t = Math.max(84, (vh - h - gap - testo) * .5); c = { x, y: t, w, h, fit: [.5, .5, 1] }; fe = { h: fh, x: sin }; y = t + h + gap;
  }
  const s = stage.style; s.setProperty('--fe-h', Math.round(fe.h) + 'px'); s.setProperty('--fe-x', Math.round(fe.x) + 'px'); s.setProperty('--ce-x', Math.round(x) + 'px'); s.setProperty('--ce-y', Math.round(y) + 'px'); s.setProperty('--se-h', h2.toFixed(1) + 'px');
  return C = c;
}

let ys = scrollY, mx = 0, mt = 0;
if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', (e) => { mt = (e.clientX / innerWidth - .5) * 2; }, { passive: true });
function tick() {
  requestAnimationFrame(tick);
  ys = reduce ? scrollY : lerp(ys, scrollY, lenis ? .4 : .16); if (Math.abs(ys - scrollY) < .3) ys = scrollY;
  const vw = innerWidth, vh = innerHeight, y = ys - hero.offsetTop; root.classList.toggle('scrolled', scrollY > vh * .25);
  if (y < hero.offsetHeight) {
    // 1 · le parole escono, 2 · il filtro brucia, 3 · il film si stringe nella finestra, 4 · entra Fede e si accendono le parole
    const x = clamp(y / (vh * .5)), r = clamp((y - vh * .18) / (vh * .8)), s3 = ease(clamp((y - vh * .95) / (vh * .62))), rv = ease(clamp((y - vh * 1.18) / (vh * .5))), c = misura();
    stage.style.setProperty('--x', x.toFixed(4)); $('duo').style.visibility = x >= 1 ? 'hidden' : ''; stage.style.setProperty('--rv', rv.toFixed(4)); sera.style.visibility = rv > .002 ? 'visible' : 'hidden';
    const L = lerp(0, c.x, s3), T = lerp(0, c.y, s3), R = lerp(vw, c.x + c.w, s3), B = lerp(vh, c.y + c.h, s3);
    if (brace) { brace.state.scroll = x; brace.state.burn = reduce ? (r > .5 ? 1 : 0) : r; brace.state.card = [L, T, R, B]; brace.state.cardOn = s3; brace.state.fit = s3 > 0 ? [...c.fit, s3] : null; }
    const shift = Math.min(0, hero.getBoundingClientRect().bottom - vh); interf?.card(L, T + shift, R, B + shift, s3);
    canvas.style.filter = x > 0 && r < 1 ? `brightness(${1 - x * .3 * (1 - r)})` : '';
    const f = clamp((y - vh * 1.55) / (vh * .5)), n = letters.length; letters.forEach((el, i) => { const a = i / n; el.classList.toggle('lit', f > a); el.classList.toggle('hot', f > a && f < a + .04); });
    mx = lerp(mx, mt, .06); stage.style.setProperty('--mx', mx.toFixed(3));
  }
  const kt = clamp((ys - serate.offsetTop) / (serate.offsetHeight - vh)); if (palco) palco.p = kt;
  serate.style.setProperty('--k1', kt < .16 ? 1 : 0); serate.style.setProperty('--k3', kt > .9 || reduce ? 1 : 0);
}
requestAnimationFrame(tick);

// verso la pagina di Dose e Dadda: sopra il film si attacca un manifesto rosso, e la pagina nuova comincia da lì
const fo = Object.assign(document.createElement('div'), { className: 'fo' }); fo.setAttribute('aria-hidden', 'true'); document.body.append(fo); addEventListener('pageshow', () => fo.classList.remove('su'));
document.querySelectorAll('a[data-pagina]').forEach((a) => a.addEventListener('click', (e) => { if (reduce || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); fo.classList.add('su'); setTimeout(() => { location.href = a.href; }, 500); }));

// ── ospiti ──
const ospList = $('ospList'), ospFrame = $('ospFrame'), ospItems = [...ospList.children], ospFigs = [...ospFrame.querySelectorAll('figure')];
let ospOn = 0;
// un cambio ogni 450 ms al massimo, il lampo rosso solo se si scorre piano
let ospLast = 0, ospPend = 0;
function setOsp(i) {
  const now = performance.now(), wait = 450 - (now - ospLast);
  if (wait > 0 && !reduce) { clearTimeout(ospPend); ospPend = setTimeout(() => { if (i !== ospOn) setOsp(i); }, wait); return; }
  const calm = now - ospLast > 1000; ospLast = now;
  const nf = ospFigs[i]; nf.classList.remove('on', 'was'); void nf.offsetWidth;          // la nuova foto riparte sempre dal basso
  ospFigs.forEach((f, k) => { f.classList.toggle('was', k === ospOn && k !== i); f.classList.toggle('on', k === i); });
  ospItems.forEach((li, k) => li.classList.toggle('on', k === i));
  ospOn = i;
  if (!reduce && calm) { ospFrame.classList.add('flash'); setTimeout(() => ospFrame.classList.remove('flash'), 70); }
}
onFrame.push((vh) => {
  // ospiti: il nome più vicino al centro accende la sua foto, con un lampo rosso al cambio
  const lr = ospList.getBoundingClientRect();
  if (lr.bottom > 0 && lr.top < vh) {
    let best = 0, bd = 1e9;
    ospItems.forEach((li, i) => { const r = li.getBoundingClientRect(); const d = Math.abs(r.top + r.height / 2 - vh * (innerWidth <= 760 ? .76 : .55)); if (d < bd) { bd = d; best = i; } });
    if (best !== ospOn) setOsp(best);
  }
});
// ── il resto di Flames: le schede entrano una dopo l'altra quando la griglia arriva in vista ──
const bento = $('bento');
new IntersectionObserver((es, o) => es.forEach((e) => { if (e.isIntersecting) { bento.classList.add('vis'); o.disconnect(); } }), { rootMargin: '0px 0px -15% 0px' }).observe(bento);

