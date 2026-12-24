// strappo.js · lo strappo rosso del sito Flames (sito/js/strappo.js), con gli stessi colori e lo stesso gesto, ma più corto e saltabile.
// Il logo trema sul nero, lo schermo si crepa in strisce rosse, le strisce volano via. `parte` si risolve quando cominciano a volare: sotto deve già muoversi la scena.
const ROSSO = '#b0261e', VIVO = '#e0442c', CARBONE = '#0e0b0a', rnd = (a, b) => a + Math.random() * (b - a);

export function strappo({ pronto = () => true, logo, dentro = document.body, attesa = 380, massimo = 2400 } = {}) {
  const ROTTURA = 430, VIA = 720, cv = document.createElement('canvas'), ctx = cv.getContext('2d'), strisce = []; cv.className = 'ap-strappo'; cv.setAttribute('aria-hidden', 'true'); dentro.append(cv);
  let W = 0, H = 0, dpr = 1, fase = 0, t0 = performance.now(), tF = t0, corri = 1, glitch = [], pros = 0, chiaro = null, scuro = null, rosso = null, parti, finisci; const parte = new Promise((ok) => { parti = ok; }), fine = new Promise((ok) => { finisci = ok; });
  const misura = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight; cv.width = W * dpr; cv.height = H * dpr; strisce.length = 0; for (let y = 0; y < H;) { const h = Math.min(H - y, Math.max(6, Math.round(rnd(.014, .11) * H))); strisce.push({ y, h, r: Math.random(), d: Math.random() < .5 ? -1 : 1, v: rnd(.8, 1.6), j: 0 }); y += h; } };
  misura(); addEventListener('resize', misura);
  const img = new Image(); img.src = logo; const tinta = (col) => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = img.naturalWidth; c.height = img.naturalHeight; x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c; };
  img.decode().then(() => { chiaro = tinta('#efe8e2'); scuro = tinta(CARBONE); rosso = tinta(VIVO); }).catch(() => {});
  const lw = () => Math.min(W * .5, 400), marchio = (src, dx = 0) => { if (src) ctx.drawImage(src, (W - lw()) / 2 + dx, (H - lw() / 2) / 2, lw(), lw() / 2); };
  const fetta = (y, h, dx, fondo, src, ombra) => { ctx.save(); ctx.beginPath(); ctx.rect(0, y, W, h); ctx.clip(); ctx.fillStyle = fondo; ctx.fillRect(0, y, W, h); if (ombra) { ctx.globalAlpha = .7; marchio(ombra, dx * 1.8 + 6); ctx.globalAlpha = 1; } marchio(src, dx); ctx.restore(); };
  const giro = (ora) => {
    const t = (ora - tF) * corri; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    if (fase === 0) {
      ctx.fillStyle = CARBONE; ctx.fillRect(0, 0, W, H); marchio(chiaro);
      if (ora > pros) { glitch = Array.from({ length: 2 + (Math.random() * 4 | 0) }, () => ({ y: (H - lw() / 2) / 2 + Math.random() * lw() / 2, h: rnd(3, lw() * .11), dx: rnd(-28, 28) })); pros = ora + rnd(90, 300); setTimeout(() => { glitch = []; }, rnd(50, 110)); }
      glitch.forEach((g) => fetta(g.y, g.h, g.dx, CARBONE, chiaro, rosso)); const tot = (ora - t0) * corri; if ((tot > attesa && chiaro && pronto()) || tot > massimo) { fase = 1; tF = ora; }
    } else if (fase === 1) {
      const k = Math.min(1, t / ROTTURA); strisce.forEach((s) => { const acceso = k > s.r * .75; s.j = (Math.random() - .5) * (acceso ? (1 - k) * 34 + 4 : Math.random() < .08 ? 18 : 0); fetta(s.y, s.h, s.j, acceso ? (Math.random() < .06 ? VIVO : ROSSO) : CARBONE, acceso ? scuro : chiaro, acceso ? null : rosso); });
      ctx.fillStyle = CARBONE; strisce.forEach((s) => { if (Math.random() < k * .5) ctx.fillRect(0, s.y, W, 1); }); if (k >= 1) { fase = 2; tF = ora; parti(); }
    } else {
      const k = t / VIA; let vive = 0; strisce.forEach((s) => { const c = Math.abs(s.y + s.h / 2 - H / 2) / (H / 2), p = Math.max(0, Math.min(1, (k - c * .35 - s.r * .15) * 1.9)); if (p >= 1) return; vive++; const dx = s.d * p * p * p * W * 1.15 * s.v + s.j * (1 - p);
        ctx.save(); ctx.beginPath(); ctx.rect(0, s.y, W, s.h); ctx.clip(); ctx.translate(dx, 0); ctx.fillStyle = ROSSO; ctx.fillRect(0, s.y, W, s.h); marchio(scuro); ctx.restore(); if (p > 0) { ctx.fillStyle = VIVO; ctx.fillRect((s.d > 0 ? dx : W + dx) - 1, s.y, 2, s.h); } });
      if (!vive) { cv.remove(); removeEventListener('resize', misura); return finisci(); }
    }
    requestAnimationFrame(giro);
  };
  requestAnimationFrame(giro);
  return { parte, fine, salta: () => { if (corri === 1) { const n = performance.now(); corri = 3; tF = n - (n - tF) / 3; t0 = n - (n - t0) / 3; } } };
}
