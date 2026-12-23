// Apertura della home: il logo trema, lo schermo si crepa in rosso a strisce, le strisce si strappano via e sotto parte il film.
// Si risolve quando inizia lo strappo, così il video gira già sotto le strisce che volano via.

const ROSSO = '#b0261e', VIVO = '#e0442c', CARBONE = '#0e0b0a';
const easeIn = (t) => t * t * t;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const rnd = (a, b) => a + Math.random() * (b - a);

export function strappo({ pronto = () => true, logo = 'assets/logo-flames.png' } = {}) {
  return new Promise((risolvi) => {
    const cv = document.createElement('canvas');
    cv.className = 'strappo';
    document.body.append(cv);
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1;
    const misura = () => {
      dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    misura(); addEventListener('resize', misura);

    // il logo in due colori: carta sul nero, carbone sul rosso
    const img = new Image(); img.src = logo;
    const tinta = (col) => {
      const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in';
      x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c;
    };
    let chiaro = null, scuro = null, rosso = null;
    img.decode().then(() => { chiaro = tinta('#efe8e2'); scuro = tinta(CARBONE); rosso = tinta(VIVO); }).catch(() => {});

    // strisce orizzontali di altezza irregolare: sono i pezzi che si strappano
    const strisce = [];
    for (let y = 0; y < H;) {
      const h = Math.max(6, Math.round(rnd(.012, .11) * H));
      strisce.push({ y, h: Math.min(h, H - y), ritardo: Math.random(), dir: Math.random() < .5 ? -1 : 1, vel: rnd(.8, 1.6), jit: 0 });
      y += h;
    }

    // stessa misura del logo della home, così quando le strisce volano via il logo resta al suo posto
    const hl = document.getElementById('heroLogo');
    const lw = () => (hl && hl.getBoundingClientRect().width) || Math.min(W * .46, 420), lh = () => lw() / 2;
    const disegnaLogo = (src, dx = 0) => {
      if (!src) return;
      ctx.drawImage(src, (W - lw()) / 2 + dx, (H - lh()) / 2, lw(), lh());
    };
    // una fetta dello schermo spostata di lato, con il fantasma rosso dietro
    const fetta = (y, h, dx, bg, logoSrc, ghost) => {
      ctx.save(); ctx.beginPath(); ctx.rect(0, y, W, h); ctx.clip();
      ctx.fillStyle = bg; ctx.fillRect(0, y, W, h);
      if (ghost) { ctx.globalAlpha = .7; disegnaLogo(ghost, dx * 1.8 + 6); ctx.globalAlpha = 1; }
      disegnaLogo(logoSrc, dx);
      ctx.restore();
    };

    const t0 = performance.now();
    let fase = 0, tFase = t0, prossimoGlitch = 0, glitch = [];
    const ATTESA_MIN = 900, ATTESA_MAX = 2600, ROTTURA = 620, STRAPPO = 760;

    const frame = (now) => {
      const t = now - tFase;
      ctx.clearRect(0, 0, W, H);

      if (fase === 0) {
        ctx.fillStyle = CARBONE; ctx.fillRect(0, 0, W, H);
        disegnaLogo(chiaro);
        // ogni tanto il segnale salta: 2–5 fette del logo scivolano di lato
        if (now > prossimoGlitch) {
          glitch = Array.from({ length: 2 + (Math.random() * 4 | 0) }, () => {
            const y = (H - lh()) / 2 + Math.random() * lh();
            return { y, h: rnd(3, lh() * .22), dx: rnd(-28, 28) };
          });
          prossimoGlitch = now + rnd(90, 420);
          setTimeout(() => { glitch = []; }, rnd(50, 110));
        }
        glitch.forEach((g) => fetta(g.y, g.h, g.dx, CARBONE, chiaro, rosso));
        // una crepa rossa sottile che attraversa lo schermo per un istante
        if (glitch.length > 3) { ctx.fillStyle = ROSSO; ctx.fillRect(0, glitch[0].y, W, 1.5); }
        const tot = now - t0;
        if ((tot > ATTESA_MIN && chiaro && pronto()) || tot > ATTESA_MAX) { fase = 1; tFase = now; }
      }

      else if (fase === 1) {
        // lo schermo si crepa: le strisce diventano rosse una dopo l'altra, tremando
        const k = Math.min(1, t / ROTTURA);
        strisce.forEach((s) => {
          const acceso = k > s.ritardo * .75;
          const forza = acceso ? (1 - k) * 34 + 4 : (Math.random() < .08 ? 18 : 0);
          s.jit = (Math.random() - .5) * forza;
          fetta(s.y, s.h, s.jit, acceso ? (Math.random() < .06 ? VIVO : ROSSO) : CARBONE, acceso ? scuro : chiaro, acceso ? null : rosso);
        });
        // tagli neri netti tra una striscia e l'altra
        ctx.fillStyle = CARBONE;
        strisce.forEach((s) => { if (Math.random() < k * .5) ctx.fillRect(0, s.y, W, 1); });
        if (k >= 1) { fase = 2; tFase = now; risolvi(); }
      }

      else if (fase === 2) {
        // lo strappo: ogni striscia vola via di lato, partendo dal centro verso i bordi
        const k = t / STRAPPO;
        let vive = 0;
        strisce.forEach((s) => {
          const dalCentro = Math.abs(s.y + s.h / 2 - H / 2) / (H / 2);
          const p = Math.max(0, Math.min(1, (k - dalCentro * .35 - s.ritardo * .15) * 1.9));
          if (p >= 1) return;
          vive++;
          const dx = s.dir * easeIn(p) * W * 1.15 * s.vel + s.jit * (1 - p);
          const skew = s.dir * easeOut(p) * 0.25;
          ctx.save(); ctx.beginPath(); ctx.rect(0, s.y, W, s.h); ctx.clip();
          ctx.setTransform(dpr, 0, skew * dpr, dpr, dx * dpr, 0);
          ctx.fillStyle = ROSSO; ctx.fillRect(-W * .3, s.y, W * 1.6, s.h);
          disegnaLogo(scuro);
          ctx.restore();
          // il bordo strappato: una riga viva sul lato che si apre
          if (p > 0 && p < 1) {
            ctx.fillStyle = VIVO;
            const x = s.dir > 0 ? dx : W + dx;
            ctx.fillRect(x - 1, s.y, 2, s.h);
          }
        });
        if (!vive) { cv.remove(); removeEventListener('resize', misura); return; }
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}
