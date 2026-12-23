/* ============================================================
   СЦЕНА (Canvas): ніч, хутори, місяць, прожектори, жаринки
   ============================================================ */
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const shuffle = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = Math.random() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const WINTER = (d => (d.getMonth() === 11 && d.getDate() >= 6) || (d.getMonth() === 0 && d.getDate() <= 15))(new Date()); // сніг і шапка
const BEAM_COL = [[255, 42, 109], [5, 217, 232], [255, 215, 0], [160, 80, 255]];

const Stage = (() => {
  const cv = document.getElementById('bg'), cx = cv.getContext('2d', { alpha: false });
  let W, H, D, still, beat = 0, hell = 0, tens = 0, dark = 0, moon = 1, last = 0, glowSprite;
  const T = { hell: 0, tens: 0, dark: 0, moon: 1 };
  const embers = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), s: R(.6, 2.4), v: R(.02, .08), p: R(0, 6) }));
  const flakes = WINTER ? Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), s: R(1, 3.4), v: R(.03, .09), p: R(0, 6) })) : [];
  function hut(g, x, y, s, col) { // мазанка неоном
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#12081d'; g.strokeStyle = col; g.lineWidth = 2.2 / s; g.lineJoin = 'round'; g.shadowColor = col; g.shadowBlur = 14 * D;
    g.beginPath(); g.rect(-38, -34, 76, 34); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-50, -30); g.quadraticCurveTo(-34, -72, -22, -74); g.lineTo(22, -74); g.quadraticCurveTo(34, -72, 50, -30); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(16, -73); g.lineTo(16, -86); g.lineTo(26, -86); g.lineTo(26, -70); g.stroke();
    g.shadowColor = '#ffd700'; g.fillStyle = '#ffcf40'; g.fillRect(-27, -25, 15, 14); g.fillRect(12, -25, 15, 14); g.shadowBlur = 0; g.fillStyle = '#12081d'; g.fillRect(-20.5, -25, 2, 14); g.fillRect(18.5, -25, 2, 14); g.fillRect(-27, -19, 15, 2); g.fillRect(12, -19, 15, 2); g.restore();
  }
  function build() {
    D = Math.min(devicePixelRatio || 1, 1.5); W = cv.width = Math.round(innerWidth * D); H = cv.height = Math.round(innerHeight * D);
    still = document.createElement('canvas'); still.width = W; still.height = H; const g = still.getContext('2d');
    const u = Math.min(W, H) / 800, hor = H * .8;
    let gr = g.createLinearGradient(0, 0, 0, hor); gr.addColorStop(0, '#0d0716'); gr.addColorStop(.55, '#240c38'); gr.addColorStop(1, '#4d1250'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 130; i++) { g.globalAlpha = R(.15, .8); g.fillStyle = pick(['#fff', '#ffe9b0', '#bdf6ff']); const s = R(.6, 1.8) * D; g.fillRect(R(0, W), R(0, hor * .8), s, s); } g.globalAlpha = 1;
    g.fillStyle = '#1b0b2b'; g.beginPath(); g.moveTo(0, hor); for (let x = 0; x <= W; x += W / 40) g.lineTo(x, hor - H * .09 - Math.sin(x / W * 7) * H * .035 - Math.sin(x / W * 17) * H * .012); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    hut(g, W * .9, hor + 6 * D, 1.5 * u, '#05d9e8'); hut(g, W * .7, hor - 14 * D, .95 * u, '#ff2a6d'); hut(g, W * .36, hor - 8 * D, .8 * u, '#b04dff'); hut(g, W * .1, hor + 4 * D, 1.25 * u, '#ff2a6d');
    // журавель біля криниці
    g.strokeStyle = '#05d9e8'; g.lineWidth = 2.4 * D; g.shadowColor = '#05d9e8'; g.shadowBlur = 12 * D; const jx = W * .8, a = 1.3 * u; g.beginPath(); g.moveTo(jx, hor); g.lineTo(jx, hor - 90 * a); g.moveTo(jx - 60 * a, hor - 50 * a); g.lineTo(jx + 70 * a, hor - 135 * a); g.lineTo(jx + 70 * a, hor - 40 * a); g.stroke(); g.shadowBlur = 0;
    // підлога сцени з вишивкою у перспективі
    gr = g.createLinearGradient(0, hor, 0, H); gr.addColorStop(0, '#2a0d3d'); gr.addColorStop(1, '#0e0617'); g.fillStyle = gr; g.fillRect(0, hor, W, H - hor);
    g.strokeStyle = '#ff2a6d'; g.lineCap = 'round';
    for (let r = 0; r < 13; r++) { const z = r / 13, y = hor + (H - hor) * (z * z * .9 + .05), s = (6 + 30 * z * z + 8 * z) * D * .7; g.lineWidth = Math.max(1, s * .16); for (let i = -60; i <= 60; i++) { if ((Math.abs((i + 400) % 8 - 4) + Math.abs(r % 8 - 4)) % 4) continue; const x = W / 2 + i * s * 1.25; if (x < -s || x > W + s) continue; g.globalAlpha = .1 + z * .3; g.beginPath(); g.moveTo(x - s * .4, y - s * .2); g.lineTo(x + s * .4, y + s * .2); g.moveTo(x + s * .4, y - s * .2); g.lineTo(x - s * .4, y + s * .2); g.stroke(); } } g.globalAlpha = 1;
    glowSprite = document.createElement('canvas'); glowSprite.width = glowSprite.height = 64; const s = glowSprite.getContext('2d'), rg = s.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, 'rgba(255,214,120,1)'); rg.addColorStop(.25, 'rgba(255,120,60,.75)'); rg.addColorStop(1, 'rgba(255,42,109,0)'); s.fillStyle = rg; s.fillRect(0, 0, 64, 64);
  }
  function drawMoon(t) {
    if (moon < .02) return; const land = innerWidth > innerHeight, r = Math.min(W, H) * (land ? .085 : .062), x = land ? W * .93 - (1 - moon) * W * .4 : W * .1 + (1 - moon) * W * .4, y = H * (land ? .17 : .125) + (1 - moon) ** 2 * H * .5; cx.save(); cx.globalAlpha = Math.min(1, moon * 1.6); cx.translate(x, y); cx.rotate(-.35 + Math.sin(t / 2600) * .05); cx.scale(.3 + moon * .7, .3 + moon * .7);
    const g = cx.createRadialGradient(0, 0, r * .4, 0, 0, r * 2.6); g.addColorStop(0, 'rgba(255,225,120,.32)'); g.addColorStop(1, 'rgba(255,215,0,0)'); cx.fillStyle = g; cx.fillRect(-r * 3, -r * 3, r * 6, r * 6);
    cx.fillStyle = '#ffe27a'; cx.beginPath(); cx.arc(0, 0, r, .6, Math.PI * 2 - .9); cx.quadraticCurveTo(-r * .5, -r * .05, r * .83, r * .56); cx.fill(); cx.restore();
  }
  function frame(t) {
    requestAnimationFrame(frame); if (document.hidden) return; const dt = Math.min(.05, (t - last) / 1000 || 0); if (t - last < 15) return; last = t;
    while (Snd.beats.length && Snd.beats[0].t <= Snd.time) beat = Math.max(beat, Snd.beats.shift().k); if (!Snd.on) { Snd.beats.length = 0; beat = Math.max(beat, Math.max(0, Math.sin(t / 420)) ** 8 * .6); }
    beat *= .9 ** (dt * 60); const k = 1 - .94 ** (dt * 60); hell = lerp(hell, T.hell, k); tens = lerp(tens, T.tens, k); dark = lerp(dark, T.dark, k * 1.5); moon = lerp(moon, T.moon, k * .7);
    cx.globalCompositeOperation = 'source-over'; cx.drawImage(still, 0, 0); drawMoon(t);
    if (hell > .02) { cx.fillStyle = `rgba(140,0,20,${hell * .5})`; cx.fillRect(0, 0, W, H); }
    cx.globalCompositeOperation = 'lighter';
    const n = 6; for (let i = 0; i < n; i++) { const c0 = BEAM_COL[i % 4], c = [lerp(c0[0], 255, hell), lerp(c0[1], 40, hell), lerp(c0[2], 20, hell)].map(v => v | 0), sp = REDUCED ? 0 : 1, a = Math.sin(t / (1900 - tens * 900) * sp + i * 1.9) * (.42 + beat * .1) + (i - (n - 1) / 2) * -.1, x = W * (i + .5) / n, L = H * 1.15, w = .075 + beat * .025, al = (.1 + beat * .13) * (1 - dark * .8);
      const g = cx.createLinearGradient(x, 0, x + Math.sin(a) * L, Math.cos(a) * L); g.addColorStop(0, `rgba(${c},${al * 2.2})`); g.addColorStop(.5, `rgba(${c},${al * .8})`); g.addColorStop(1, `rgba(${c},0)`); cx.fillStyle = g; cx.beginPath(); cx.moveTo(x - 5 * D, -5); cx.lineTo(x + Math.sin(a - w) * L, Math.cos(a - w) * L); cx.lineTo(x + Math.sin(a + w) * L, Math.cos(a + w) * L); cx.lineTo(x + 5 * D, -5); cx.fill(); }
    for (const e of embers) { e.y -= e.v * dt * (1 + tens * 1.5 + hell * 2.5); e.x += Math.sin(t / 900 + e.p) * .0006; if (e.y < -.03) { e.y = 1.03; e.x = Math.random(); } const s = e.s * 7 * D * (1 + hell * .6); cx.globalAlpha = (.35 + .4 * Math.sin(t / 260 + e.p * 9)) * clamp(e.y * 2.2, 0, 1); cx.drawImage(glowSprite, e.x * W - s / 2, e.y * H - s / 2, s, s); } cx.globalAlpha = 1;
    cx.globalCompositeOperation = 'source-over'; cx.fillStyle = '#fff'; for (const f of flakes) { f.y += f.v * dt * (1 + hell * -.7); f.x += Math.sin(t / 1500 + f.p) * .0004; if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); } cx.globalAlpha = .55 * (1 - hell * .8); cx.beginPath(); cx.arc(f.x * W, f.y * H, f.s * D, 0, 7); cx.fill(); } cx.globalAlpha = 1;
    const p = tens * (REDUCED ? .3 : .3 + .3 * Math.sin(t / 170)) + hell * .22 + dark * .5; if (p > .01) { const g = cx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .25, W / 2, H / 2, Math.max(W, H) * .72); g.addColorStop(0, `rgba(10,0,16,${dark * .45})`); g.addColorStop(1, `rgba(${tens > dark ? 190 : 8},0,${tens > dark ? 40 : 14},${p})`); cx.fillStyle = g; cx.fillRect(0, 0, W, H); }
  }
  build(); let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(build, 120); }); requestAnimationFrame(frame);
  return { set(o) { Object.assign(T, o); }, reset() { Object.assign(T, { hell: 0, tens: 0, dark: 0, moon: 1 }); } };
})();

/* ============================================================
   FX (Canvas поверх усього): конфеті, іскри, блискавки, салют
   ============================================================ */
const Fx = (() => {
  const cv = document.getElementById('fx'), cx = cv.getContext('2d'); let D, P = [], B = [], run = false, last = 0;
  const COL = ['#ff2a6d', '#ffd700', '#05d9e8', '#c8ff3d', '#b78bff', '#fff'];
  const size = () => { D = Math.min(devicePixelRatio || 1, 1.5); cv.width = innerWidth * D; cv.height = innerHeight * D; }; size(); addEventListener('resize', size);
  const go = () => { if (!run) { run = true; last = performance.now(); requestAnimationFrame(loop); } };
  function loop(t) {
    const dt = Math.min(.04, (t - last) / 1000); last = t; cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight);
    P = P.filter(p => (p.l -= dt) > 0 && p.y < innerHeight + 40);
    for (const p of P) { p.vy += p.g * dt; p.vx *= p.d ** (dt * 60); p.vy *= p.d ** (dt * 60); p.x += p.vx * dt; p.y += p.vy * dt; const a = Math.min(1, p.l / p.f); cx.globalAlpha = a;
      if (p.k === 0) { cx.strokeStyle = p.c; cx.lineWidth = p.s; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); cx.stroke(); }
      else { p.r += p.w * dt; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.scale(1, Math.cos(p.r * 1.7)); if (p.k === 1) { cx.fillStyle = p.c; cx.fillRect(-p.s, -p.s * .55, p.s * 2, p.s * 1.1); } else { cx.strokeStyle = p.c; cx.lineWidth = p.s * .55; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(-p.s * .7, -p.s * .7); cx.lineTo(p.s * .7, p.s * .7); cx.moveTo(p.s * .7, -p.s * .7); cx.lineTo(-p.s * .7, p.s * .7); cx.stroke(); } cx.restore(); } }
    B = B.filter(b => (b.l -= dt) > 0); for (const b of B) { cx.globalAlpha = Math.min(1, b.l * 5); for (const [w, c] of [[14, 'rgba(5,217,232,.35)'], [6, '#9ff6ff'], [2.5, '#fff']]) { cx.strokeStyle = c; cx.lineWidth = w; cx.lineJoin = 'round'; cx.beginPath(); b.p.forEach((q, i) => i ? cx.lineTo(...q) : cx.moveTo(...q)); cx.stroke(); } }
    cx.globalAlpha = 1; if (P.length || B.length) requestAnimationFrame(loop); else { run = false; cx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  const add = p => { if (P.length < 900) P.push(p); go(); };
  const api = {
    confetti(x, y, n = 90, pow = 620) { if (REDUCED) n = n / 4 | 0; for (let i = 0; i < n; i++) { const a = R(-Math.PI * .95, -Math.PI * .05), v = R(.25, 1) * pow; add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 760, d: .975, l: R(1.6, 3), f: .6, s: R(4, 8), c: pick(COL), k: Math.random() < .45 ? 2 : 1, r: R(0, 6), w: R(-9, 9) }); } },
    sparks(x, y, n = 20, col, pow = 330) { if (REDUCED) n = n / 3 | 0; for (let i = 0; i < n; i++) { const a = R(0, 6.28), v = R(.2, 1) * pow; add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 420, d: .95, l: R(.25, .75), f: .35, s: R(1.5, 3.5), c: col || pick(['#ffd700', '#ff8a3d', '#fff']), k: 0 }); } },
    bolt(x, y) { const p = [[x + R(-60, 60), -10]]; let n = 11; for (let i = 1; i < n; i++) { const k = i / n; p.push([lerp(p[0][0], x, k) + R(-32, 32), lerp(-10, y, k)]); } p.push([x, y]); B.push({ p, l: .34 }); go(); api.sparks(x, y, 26, '#9ff6ff', 380); },
    firework(x = R(.12, .88) * innerWidth, y = R(.1, .45) * innerHeight) { const c = pick(COL), n = REDUCED ? 14 : 64; for (let i = 0; i < n; i++) { const a = i / n * 6.28, v = R(150, 390); add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 130, d: .955, l: R(.8, 1.7), f: .8, s: R(1.8, 3.4), c: Math.random() < .25 ? '#fff' : c, k: 0 }); } Snd.boom(); },
    shake(p = 1, el = document.getElementById('screen')) { if (REDUCED) return; const f = []; for (let i = 0; i < 9; i++) { const k = (1 - i / 9) * 11 * p; f.push({ transform: `translate(${R(-k, k)}px,${R(-k, k)}px) rotate(${R(-k, k) * .07}deg)` }); } f.push({ transform: 'none' }); el.animate(f, { duration: 420 }); },
    clear() { P = []; B = []; }
  };
  return api;
})();
const mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
