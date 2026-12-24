// HOME · la hero è il film di Dose e Dadda nel filtro Flames: la torcia toglie il filtro dove passa, scorrendo il filtro brucia,
// il film si stringe nella finestra della serata. Dal palco in 3D in giù è la home di sempre.
import { startBrace } from '../js/brace.js';
import { interf, $, reduce, clamp, ease, lerp, onFrame, lenis } from '../js/site.js';
const FILM = {"d": {"src": "", "cuts": [0.0, 5.125, 6.2083, 7.375, 8.2083], "dur": 9.625, "edge": [0.8, 0.9, 0.8, 0.9, 0.9]}, "m": {"src": "", "cuts": [0.0, 5.125, 6.2083, 7.375, 8.25], "dur": 9.6667, "edge": [0.8, 0.9, 0.8, 0.9, 0.9]}};
const qui = (n) => new URL(n, import.meta.url).href; FILM.d.src = qui('duo-pc.mp4'); FILM.m.src = qui('duo-tel.mp4');
const root = document.documentElement, canvas = $('film'), video = $('src'), mobile = () => innerWidth <= 760;
const accendi = () => document.querySelectorAll('#duo .in').forEach((e) => e.classList.add('on'));

// quando nessuno muove il mouse la torcia scopre i visi, uno e poi l'altro: x, y e altezza del viso in frazioni del film, per ogni scena
const VISI = {"d": [[[0.292, 0.27, 0.36], [0.715, 0.27, 0.36]], [[0.55, 0.43, 0.7]], [[0.32, 0.29, 0.3]], [[0.556, 0.29, 0.2], [0.46, 0.46, 0.3]], [[0.62, 0.32, 0.36], [0.31, 0.3, 0.36]]], 
"m": [[[0.267, 0.27, 0.22], [0.736, 0.26, 0.22]], [[0.52, 0.44, 0.36]], [[0.335, 0.25, 0.15]], [[0.67, 0.32, 0.16], [0.385, 0.45, 0.2]], [[0.4, 0.34, 0.34]]]}
;
const giro = (t, W, H, scena, da) => {
  const alto = W / H < 1, k = alto ? 'm' : 'd', q = VISI[k][scena] || VISI[k][0], A = alto ? 9 / 16 : 16 / 9, kx = Math.max(1, A * H / W), ky = Math.max(1, W / H / A), dura = (FILM[k].cuts[scena + 1] ?? FILM[k].dur) - FILM[k].cuts[scena], [x, y, h] = q[q.length > 1 && da > dura / 2 ? 1 : 0], r = h * ky * H;
  return [W * (.5 + (x - .5) * kx) + Math.cos(t * 2.6) * r * .1, H * (.5 + (y - .5) * ky) + Math.sin(t * 3.1) * r * .1, r * .95];
};
const brace = startBrace({ canvas, video, film: FILM, giro });
let film = video;          // senza WebGL si vede il film vero e proprio, che si stringe nella finestra come l'altro
if (!brace) { film = video.cloneNode(); film.className = 'film-fallback'; film.removeAttribute('crossorigin'); film.removeAttribute('id'); film.muted = true; film.src = FILM[matchMedia('(max-aspect-ratio: 1/1)').matches ? 'm' : 'd'].src; canvas.replaceWith(film); }
film.addEventListener('timeupdate', () => root.classList.add('film-ok'), { once: true });
for (const e of ['touchend', 'click', 'keydown']) addEventListener(e, () => { if (film.paused && !spenta) film.play().catch(() => {}); }, { passive: true });          // iPhone in risparmio energia: il film parte al primo tocco
film.play().catch(() => {}); root.classList.add('ready'); requestAnimationFrame(accendi);          // nome, data e bottone subito, sulla foto: il film arriva dopo e prende il suo posto

const hero = $('hero'), stage = $('stage'), sera = $('serata'), fede = $('fede'), serate = $('serate');
let palco = null; import('../js/palco3d.js').then((m) => m.startPalco($('palcoFx'), { video: 'media/s4.mp4' })).then((f) => { palco = f; if (!f) serate.classList.add('nogl'); }).catch(() => serate.classList.add('nogl'));

// dove stanno la finestra, Fede e le parole, per ogni schermo. Le parole si misurano davvero: la finestra prende lo spazio che resta e i bottoni non finiscono mai fuori
let C = null, vw0 = 0, vh0 = 0; const parole = sera.querySelector('.se-t');
function misura() {
  const vw = innerWidth, vh = stage.clientHeight || innerHeight; if (C && vw === vw0 && vh === vh0) return C; vw0 = vw; vh0 = vh;
  const g = parseFloat(getComputedStyle(root).getPropertyValue('--gut')) || 20, alto = vw / vh < .9, s = stage.style, px = (n, v) => s.setProperty(n, Math.round(v) + 'px'), scrivi = (x, h2) => { px('--ce-x', x); s.setProperty('--se-h', h2.toFixed(1) + 'px'); return parole.offsetHeight; };
  let c, fe, x, y;
  if (mobile() || alto) {
    const m = mobile() ? 16 : 32, w = vw - m * 2, su = mobile() ? 66 : 90, giu = mobile() ? 16 : 32, h0 = Math.min(vh * .42, w * .86), largo = vw * lerp(1, 1.36, clamp((vw - 430) / 150)); let h = h0, t = su; x = m;
    for (let k = 0; k < 3; k++) {
      const fh = Math.min((vh - t - h) * 1.16, largo), fw = fh * .344; fe = { h: fh, x: m - 6 }; px('--fe-w', fw + 8);
      const libero = vh - su - 16 - giu - scrivi(x, Math.min((w - fw - 8) / 6.62, vh * .062)); h = Math.min(h0, libero); t = su + Math.max(0, libero - h) * .45;
    }
    c = { x: m, y: t, w, h, fit: [.5, .385, 1] }; y = t + h + 16;
  } else if (vh < 500) {
    // telefono girato: Fede, la finestra e le parole stanno una accanto all'altra
    const sin = Math.max(g, 16), fh = (vh - 58) * 1.04, fw = fh * .344, x0 = sin + fw + 18, tx = Math.min(380, vw * .43), w = vw - x0 - g - tx - 24, h = Math.min(vh - 84, w / 1.42), t = 58 + (vh - 58 - 14 - h) * .5;
    x = x0 + w + 24; const testo = scrivi(x, tx / 9.4); c = { x: x0, y: t, w, h, fit: [.5, .5, 1] }; fe = { h: fh, x: sin }; y = Math.max(60, Math.min(Math.max(78, t + (h - testo) * .5), vh - testo - 12));
  } else {
    // sul computer Fede sta in piedi a sinistra; finestra e parole, insieme, al centro di quello che resta
    const fh = Math.min(vh * .93, vw * .6), fw = fh * .344, sin = Math.max(g, vw * .035); x = sin + fw + vw * .035;
    const testo = scrivi(x, Math.min((vw - x - g - Math.max(400, vw * .29) - vw * .03) / 9.15, vh * .083)), gap = vh * .036, giu = Math.max(26, vh * .045), w = Math.min(vw - x - g, (vh - 84 - gap - testo - giu) * 16 / 9), h = w * 9 / 16, t = Math.max(84, (vh - h - gap - testo) * .5); c = { x, y: t, w, h, fit: [.5, .535, .93] }; fe = { h: fh, x: sin }; y = t + h + gap;          // il pezzo di film tiene fuori il bordo alto, dove restava un filo della scritta luminosa
  }
  px('--fe-h', fe.h); px('--fe-x', fe.x); px('--ce-y', y);
  return C = c;
}
document.fonts?.ready.then(() => { C = null; });

let dentro = false, ys = scrollY, mx = 0, mt = 0, spenta = false;
sera.addEventListener('focusin', () => { if (!sera.classList.contains('viva')) scrollTo({ top: hero.offsetTop + innerHeight * 1.8, behavior: 'instant' }); });          // tastiera: i bottoni della serata si raggiungono
if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', (e) => { mt = (e.clientX / innerWidth - .5) * 2; }, { passive: true });
function tick() {
  requestAnimationFrame(tick);
  ys = reduce ? scrollY : lerp(ys, scrollY, lenis ? .4 : .16); if (Math.abs(ys - scrollY) < .3) ys = scrollY;
  const vw = innerWidth, vh = innerHeight, y = ys - hero.offsetTop; root.classList.toggle('scrolled', scrollY > vh * .25); root.classList.toggle('dopo-hero', y > hero.offsetHeight - vh * .5);
  const lontana = y > hero.offsetHeight + vh * .4; if (lontana !== spenta) { spenta = lontana; if (brace) brace.state.pause = lontana; if (lontana) film.pause(); else film.play().catch(() => {}); }          // fuori schermo il film si ferma
  if (y < hero.offsetHeight) {
    // 1 · le parole escono, 2 · il filtro brucia, 3 · il film si stringe nella finestra, 4 · entra Fede e si accendono le parole
    const x = clamp(y / (vh * .5)), r = clamp((y - vh * .18) / (vh * .8)), s3 = ease(clamp((y - vh * .95) / (vh * .62))), rv = ease(clamp((y - vh * 1.18) / (vh * .5))), c = misura();
    stage.style.setProperty('--x', x.toFixed(4)); $('duo').style.visibility = x >= 1 ? 'hidden' : ''; stage.style.setProperty('--rv', rv.toFixed(4)); sera.classList.toggle('viva', rv > .5);
    if (s3 > .05 && !dentro) { dentro = true; if (film.currentTime > FILM.d.cuts[1] - 1.2) film.currentTime = 0; } else if (s3 <= 0) dentro = false;          // chi arriva alla serata trova loro due nella finestra, non un momento qualsiasi del film
    const L = lerp(0, c.x, s3), T = lerp(0, c.y, s3), R = lerp(vw, c.x + c.w, s3), B = lerp(vh, c.y + c.h, s3);
    if (brace) { brace.state.scroll = x; brace.state.burn = reduce ? (r > .5 ? 1 : 0) : r; brace.state.card = [L, T, R, B]; brace.state.cardOn = s3; brace.state.fit = s3 > 0 ? [...c.fit, s3] : null; }
    else film.style.cssText = `inset:auto;left:${L}px;top:${T}px;width:${R - L}px;height:${B - T}px;${r > .5 ? 'filter:none' : ''}`;
    const shift = Math.min(0, hero.getBoundingClientRect().bottom - vh); interf?.card(L, T + shift, R, B + shift, s3);
    canvas.style.filter = x > 0 && r < 1 ? `brightness(${1 - x * .3 * (1 - r)})` : '';
    mx = lerp(mx, mt, .06); stage.style.setProperty('--mx', mx.toFixed(3));
  }
  const kt = clamp((ys - serate.offsetTop) / (serate.offsetHeight - vh)); if (palco) palco.p = kt;
  serate.style.setProperty('--k1', kt < (reduce ? .5 : .16) ? 1 : 0); serate.style.setProperty('--k3', kt > (reduce ? .5 : .9) ? 1 : 0);          // con «riduci movimento» le due scritte si danno il cambio a metà, senza sovrapporsi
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

