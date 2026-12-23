// Un solo WebGL per tutta la pagina: il biglietto con Dose e Dadda vivi, la platea di biglietti, gli oggetti della storia e i fasci di luce.
// Carta e studio fotografico partono da "Ticket Seller" di UberDesigner (StripGeometry, studioScene, molla del puntatore).
import * as THREE from 'three';
import { creaPlatea } from './platea.js';
import { creaOggetti } from './oggetti.js';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const liscia = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const RAPPORTO = 1705 / 959;
const immagine = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

function studioScene() {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(20, 14, 20), new THREE.MeshBasicMaterial({ color: 0x2a201c, side: THREE.BackSide })));
  const panel = (w, h, x, y, z, ry, rx, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i * .95, i * .88) })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); s.add(m); };
  panel(10, 4, 0, 6.9, 0, 0, Math.PI / 2, 2.6);
  panel(1.2, 9, -9.9, 1, 2, Math.PI / 2, 0, 3.2);
  panel(1.0, 9, 9.9, 0, -3, -Math.PI / 2, 0, 1.8);
  return s;
}

// ── le due metà del biglietto ──
const NX = 26, NY = 34, DENTE = .012;                       // DENTE: quanto sporge la carta strappata, in larghezze di biglietto
const TAGLI = 240, strappo = (() => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, onda = (n) => { const p = [...Array(n + 2)].map(() => r() * 2 - 1); return (v) => { const x = v * n, i = Math.floor(x), k = x - i; return lerp(p[i], p[i + 1], k * k * (3 - 2 * k)); }; }; const a = onda(7), b = onda(26), c = onda(110); return (v) => { const x = clamp(v), m = Math.sin(Math.PI * x) ** .3; return (a(x) * .5 + b(x) * .32 + c(x) * .18) * DENTE * m; }; })();
function faccia({ lato, img, nomi, logo, largo, retro, velo }) {   // velo = solo nomi e ombra, da stendere sopra al video
  const W = largo, H = Math.round(W / RAPPORTO), hw = Math.ceil(W * (.5 + DENTE)), c = document.createElement('canvas'); c.width = hw; c.height = H;
  const g = c.getContext('2d'), x0 = lato < 0 ? 0 : W - hw;     // il pezzo di biglietto che sta in questa metà
  g.save();
  const sotto = lato > 0 ? .006 : 0, bordo = (v) => strappo(v) - sotto;
  g.beginPath();                                                // contorno: angoli tondi, tacche in alto e in basso, strappo al centro
  const R = W * .014, T = W * .013, m = W / 2;
  if (lato < 0) { g.moveTo(R, 0); g.lineTo(m - T, 0); g.arc(m, 0, T, Math.PI, Math.PI / 2, true); for (let i = 0; i <= TAGLI; i++) g.lineTo(m + bordo(i / TAGLI) * W, T + (H - 2 * T) * i / TAGLI); g.arc(m, H, T, -Math.PI / 2, Math.PI, true); g.lineTo(R, H); g.arcTo(0, H, 0, H - R, R); g.lineTo(0, R); g.arcTo(0, 0, R, 0, R); }
  else { g.translate(-x0, 0); g.moveTo(W - R, 0); g.lineTo(m + T, 0); g.arc(m, 0, T, 0, Math.PI / 2); for (let i = 0; i <= TAGLI; i++) g.lineTo(m + bordo(i / TAGLI) * W, T + (H - 2 * T) * i / TAGLI); g.arc(m, H, T, -Math.PI / 2, 0); g.lineTo(W - R, H); g.arcTo(W, H, W, H - R, R); g.lineTo(W, R); g.arcTo(W, 0, W - R, 0, R); }
  g.closePath(); g.clip();
  if (retro) {
    g.fillStyle = '#efe8e2'; g.fillRect(0, 0, W, H); g.fillStyle = '#9c1c18'; const l = W * .2, h = l * logo.height / logo.width, cx = lato < 0 ? W * .25 : W * .75;
    const t = document.createElement('canvas'); t.width = l; t.height = h; const q = t.getContext('2d'); q.drawImage(logo, 0, 0, l, h); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#9c1c18'; q.fillRect(0, 0, l, h); g.translate(cx, H / 2); g.scale(-1, 1); g.drawImage(t, -l / 2, -h / 2);
  } else {
    if (!velo) g.drawImage(img, 0, 0, W, H);
    const scuro = g.createLinearGradient(0, H * .66, 0, H); scuro.addColorStop(0, 'rgb(20 4 4 / 0)'); scuro.addColorStop(1, 'rgb(20 4 4 / .5)'); g.fillStyle = scuro; g.fillRect(0, H * .66, W, H);
    const h = W * .062, k = h / 700, larga = (lato < 0 ? 3376 : 4390) * k, x = lato < 0 ? W * .034 : W - W * .034 - larga;
    g.save(); g.translate(x, H - W * .034 - (lato < 0 ? 0 : 1000 * k)); g.scale(k, k); g.fillStyle = '#fff'; for (const p of nomi) g.fill(new Path2D(p)); g.restore();
  }
  g.restore();
  const t = new THREE.CanvasTexture(c); if (velo) t.premultiplyAlpha = true; else t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function orlo(lato, largo) {                                    // la fibra bianca della carta strappata, su una texture a parte
  const W = largo / 2, H = Math.round(W / RAPPORTO), hw = Math.ceil(W * (.5 + DENTE)), c = document.createElement('canvas'); c.width = hw; c.height = H; const g = c.getContext('2d'), x0 = lato < 0 ? 0 : W - hw, T = W * .013;
  g.fillStyle = '#fff'; g.beginPath(); const s = -lato; for (let i = 0; i <= TAGLI; i++) g.lineTo(W / 2 + strappo(i / TAGLI) * W - x0 + s * 3, T + (H - 2 * T) * i / TAGLI);
  for (let i = TAGLI; i >= 0; i--) g.lineTo(W / 2 + strappo(i / TAGLI) * W - x0 - s * W * (.0035 + .0035 * Math.abs(Math.sin(i * 1.7) * Math.sin(i * .31))), T + (H - 2 * T) * i / TAGLI); g.fill();
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
class Meta {
  constructor(lato, davanti, dietro, env, largo, viva) {
    this.lato = lato; this.u = { uOrlo: { value: orlo(lato, largo) }, uFronte: { value: 0 }, uViva: { value: viva ? viva.tx : null }, uVelo: { value: viva ? viva.velo : null }, uTaglio: { value: viva ? viva.taglio : new THREE.Vector4() } }; this.uVivo = { value: 0 }; this.a = lato < 0 ? -.5 : -DENTE; this.b = lato < 0 ? DENTE : .5;
    const g = this.g = new THREE.BufferGeometry(), n = (NX + 1) * (NY + 1), idx = [];
    this.pos = new Float32Array(n * 3); const uv = new Float32Array(n * 2), uv2 = new Float32Array(n * 2);
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const k = j * (NX + 1) + i; uv.set([i / NX, 1 - j / NY], k * 2); }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const mat = (map, side) => { const m = new THREE.MeshPhysicalMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: map, map, roughness: .42, metalness: 0, clearcoat: .55, clearcoatRoughness: .22, envMap: env, envMapIntensity: .5, transparent: true, alphaTest: .02, side, polygonOffset: lato < 0, polygonOffsetFactor: -2, polygonOffsetUnits: -400 });
      m.onBeforeCompile = (s) => { Object.assign(s.uniforms, this.u, { uVivo: side === THREE.FrontSide ? this.uVivo : { value: 0 } }); s.fragmentShader = 'uniform sampler2D uOrlo, uViva, uVelo; uniform float uFronte, uVivo; uniform vec4 uTaglio;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (uVivo > .5) { vec4 velo = texture2D(uVelo, vEmissiveMapUv); vec3 q = texture2D(uViva, vEmissiveMapUv * uTaglio.xy + uTaglio.zw).rgb * (1. - velo.a) + velo.rgb; totalEmissiveRadiance = mix(q / 12.92, pow((q + .055) / 1.055, vec3(2.4)), step(.04045, q)); }   // Dose e Dadda che si muovono, sotto i nomi
        totalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(.90, .83, .76), texture2D(uOrlo, vEmissiveMapUv).a * smoothstep(0., .03, uFronte - (1. - vEmissiveMapUv.y)));
        totalEmissiveRadiance *= clamp(.30 + .78 * dot(normal, normalize(vec3(-.22, .38, .90))), 0., 1.12);`); }; return m; };
    this.root = new THREE.Group(); this.f = new THREE.Mesh(g, mat(davanti, THREE.FrontSide)); this.r = new THREE.Mesh(g, mat(dietro, THREE.BackSide)); this.root.add(this.r, this.f);
  }
  /** largo = biglietto intero in pixel; t = strappo 0…1; onda = piega viva della carta */
  piega(largo, t, onda, tempo) {
    const H = largo / RAPPORTO, p = this.pos, fronte = t * 1.4, s = this.lato, centro = s * .25; this.u.uFronte.value = fronte;
    for (let j = 0, k = 0; j <= NY; j++) { const v = j / NY, ap = fronte > v ? liscia(0, .5, fronte - v) : 0, gira = ap * (fronte - v);
      for (let i = 0; i <= NX; i++, k += 3) { const u = lerp(this.a, this.b, i / NX), d = Math.abs(u);          // d = distanza dallo strappo
        const ricciolo = ap * Math.exp(-d * 9) * largo * .085 * (s < 0 ? 1 : .62), arco = Math.sin((u + .5) * Math.PI * 1.15 + tempo * .9) * Math.cos(v * 2.2 + tempo * .6) * onda * largo * .018;
        p[k] = (u - centro + s * gira * .035) * largo; p[k + 1] = (.5 - v) * H - ap * Math.exp(-d * 8) * largo * .006; p[k + 2] = ricciolo + arco; } }
    this.g.attributes.position.needsUpdate = true; this.g.computeVertexNormals();
  }
  opaco(o) { this.f.material.opacity = this.r.material.opacity = o; }
}

/** viva = { video, foto: [larghezza, scarto] del biglietto dentro al video, k: rapporto del video } */
export async function avvia3d({ canvas, base, nomi, piccolo, viva }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, piccolo ? 2 : 1.75)); renderer.setClearColor(0, 0); renderer.toneMapping = THREE.NoToneMapping;
  const [img, logo] = await Promise.all([immagine(base + (piccolo ? 'vivi-m.webp' : 'vivi.webp')), immagine('assets/logo-flames.png')]);
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(studioScene(), .02).texture; pm.dispose();
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 10, 6000), DIST = 1500, largo = piccolo ? 1280 : 2048, tx = viva ? new THREE.VideoTexture(viva.video) : null; if (tx) { tx.generateMipmaps = true; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.anisotropy = 4; }
  const meta = [-1, 1].map((lato, i) => { const a = { lato, img, logo, largo, nomi: nomi[i] }; const fh = viva && viva.foto[0] * viva.k / RAPPORTO, m = new Meta(lato, faccia(a), faccia({ ...a, retro: true }), env, largo, tx && { tx, velo: faccia({ ...a, velo: true }), taglio: new THREE.Vector4((.5 + DENTE) * viva.foto[0], fh, .5 + ((lato < 0 ? 0 : .5 - DENTE) - .5) * viva.foto[0], .5 - viva.foto[1] * viva.k - fh / 2) }); sc.add(m.root); return m; });
  // tutto pronto prima di mostrarlo: texture e shader si caricano un pezzo per fotogramma
  const pausa = () => new Promise((r) => setTimeout(r, 30)); for (const m of meta) for (const t of [m.f.material.map, m.r.material.map, m.u.uOrlo.value, m.u.uVelo.value]) if (t) { renderer.initTexture(t); await pausa(); }
  const platea = creaPlatea({ img, nomi, logo, piccolo }), ogg = creaOggetti(renderer, { piccolo }); sc.add(platea.mesh, ogg.quadro); renderer.initTexture(platea.texture); await pausa();
  // fascio di luce: un quadrilatero che aggiunge luce e basta
  const fascio = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { c: { value: new THREE.Color() }, k: { value: new THREE.Vector4() } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 u; uniform vec3 c; uniform vec4 k; void main() { float x = u.x, y = abs(u.y - .5) * 2., l = mix(k.x, 1., x), q = y / l; float i = exp(-q * q * 3.2) * smoothstep(0., .035, x) * pow(1. - x, 1.35) * mix(1., .42, x); i += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .012 * step(.004, i); gl_FragColor = vec4(c * max(i, 0.) * k.y, 0.); }' })); fascio.frustumCulled = false; fascio.renderOrder = 30; fascio.visible = false; sc.add(fascio);
  cam.position.z = DIST; for (const m of meta) m.piega(400, .5, 1, 0); await renderer.compileAsync(sc, cam); await ogg.compila(); await pausa();
  // un fotogramma di prova, invisibile: la scheda video prepara tutto adesso e non mentre si scorre
  platea.disegna({ nasce: 1, posa: .5, c: { x: 200, y: 200, w: 300 }, sala: { x: 200, su: 300, giu: 400, mezza: 150 }, testo: 0, riparo: 0, tempo: 0, dt: .016, w: 800, h: 600, px: -1e4, py: -1e4, fondo: [156, 28, 24], opaco: 0 }); ogg.disegna({ a: 1, b: 2, k: .5, r: 60, sep: [0, 0], giro: [0, 0, 0], giro1: [0, 0, 0], giro2: [0, 0, 0], luce: 1, ombra: 0, fondo: [156, 28, 24], tempo: 0, dt: .016, opaco: 0 }); fascio.visible = true; renderer.render(sc, cam); renderer.clear(); platea.mesh.visible = ogg.quadro.visible = fascio.visible = false; await pausa();
  let w = 0, h = 0, rx = 0, ry = 0, vx = 0, vy = 0, px = 0, py = 0, pxl = -1e4, pyl = -1e4, sporco = false;
  const misura = () => { w = canvas.clientWidth; h = canvas.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = 2 * Math.atan(h / 2 / DIST) * 180 / Math.PI; cam.position.set(0, 0, DIST); cam.updateProjectionMatrix(); };
  misura(); renderer.render(sc, cam); renderer.clear(); addEventListener('resize', misura); if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', (e) => { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; pxl = e.clientX; pyl = e.clientY; }, { passive: true });
  return {
    /** ogni fotogramma: inizia(), poi solo le cose che si vedono, poi finisci() */
    inizia() { for (const m of meta) m.root.visible = false; platea.mesh.visible = ogg.quadro.visible = fascio.visible = false; },
    finisci() { const c = meta[0].root.visible || platea.mesh.visible || ogg.quadro.visible || fascio.visible; if (c) { renderer.render(sc, cam); sporco = true; } else if (sporco) { renderer.clear(); sporco = false; } return c; },
    platea(o) { platea.disegna({ ...o, w, h, px: pxl, py: pyl }); },
    oggetto(o) { ogg.disegna(o); ogg.quadro.position.set(o.x - w / 2, h / 2 - o.y, 0); },
    /** da (x, y), lungo in pixel, verso ang (radianti, 0 = destra, positivo = in basso), da largo0 a largo1 */
    fascio({ x, y, ang, lungo, largo0, largo1, forza, colore }) { if (forza < .004) return; fascio.visible = true; fascio.scale.set(lungo, largo1, 1); fascio.rotation.z = -ang; fascio.position.set(x + Math.cos(ang) * lungo / 2 - w / 2, h / 2 - y - Math.sin(ang) * lungo / 2, 0); fascio.material.uniforms.k.value.set(largo0 / largo1, forza, 0, 0); fascio.material.uniforms.c.value.setRGB(...colore); },
    get livello() { return ogg.livello; },
    /** a, b = le due metà: {x, y} in pixel di finestra, largo = biglietto intero, rz; vivo 0 = piatto davanti a chi guarda */
    biglietto({ a, b, t, vivo, opaco, tempo, dt }) {
      if (tx && tx.version > 0) for (const m of meta) m.uVivo.value = 1;     // finché il video non ha mostrato un fotogramma resta il fermo
      for (const m of meta) m.root.visible = true; const k = 38, c = 8.5;                     // molla dell'originale
      vx += (k * (py * .2 * vivo - rx) - c * vx) * dt; vy += (k * (px * .3 * vivo - ry) - c * vy) * dt; rx += vx * dt; ry += vy * dt;
      const bx = rx + vivo * (-.05 + Math.sin(tempo * .7) * .02), by = ry + vivo * (-.2 + Math.sin(tempo * .5) * .05), bz = vivo * .03;
      [a, b].forEach((q, i) => { const m = meta[i], s = i ? 1 : -1, X = q.x - w / 2, Y = h / 2 - q.y + vivo * Math.sin(tempo * .9 + (q.solo || 0) * i) * 6;
        m.piega(q.largo, t, .35 + .65 * vivo, tempo + i * (q.solo || 0));
        // finché sono unite girano attorno al centro del biglietto, poi ognuna attorno a sé
        const cx = lerp(X - s * q.largo / 4, X, q.solo || 0), dx = X - cx, cz = bz + (q.rz || 0), ryy = by + (q.ry || 0);
        m.root.position.set(cx + dx * Math.cos(ryy) * Math.cos(cz), Y + dx * Math.sin(cz) * Math.cos(ryy), -dx * Math.sin(ryy) + (q.z || 0)); m.r.renderOrder = Math.round(q.z || 0) + (i ? 0 : .25);   // la metà destra prima: il bordo dell'altra le sfuma sopra e la giunta non si vede
        m.f.renderOrder = m.r.renderOrder + 1; m.root.rotation.set(bx, ryy, cz, 'ZYX'); m.opaco(opaco); });
    }
  };
}
