/* ============================================================
   СЦЕНА (Canvas): ніч, хутори, місяць, прожектори, жаринки
   ============================================================ */
/* рух: слухаємось налаштувань телефона, поки гравець сам не обере в меню */
const REDUCED = (c => typeof c === 'boolean' ? c : matchMedia('(prefers-reduced-motion: reduce)').matches)(store.get('calm', null)); document.documentElement.classList.toggle('calm', REDUCED);
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const shuffle = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = Math.random() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const WINTER = (d => (d.getMonth() === 11 && d.getDate() >= 6) || (d.getMonth() === 0 && d.getDate() <= 15))(new Date()); // сніг і шапка
const BEAM_COL = [[255, 42, 109], [5, 217, 232], [255, 215, 0], [160, 80, 255]];

const Stage = (() => {
  const cv = document.getElementById('bg'), cx = cv.getContext('2d', { alpha: false });
  let W, H, D, C = SCENES.std, deco = '', menu = 0, sprite, bulb = [], fwT = 0, still, beat = 0, hell = 0, tens = 0, dark = 0, moon = 1, last = 0, glowSprite;
  const T = { hell: 0, tens: 0, dark: 0, moon: 1 };
  /* промені з центру та візерунок раунду; flash — зелений або червоний спалах на всю сцену */
  let ray = [255, 150, 40], rayT = ray, pat = '', patK = 0, tile = null, ang = 0, fl = 0, flC = [90, 235, 110]; const FL = { ok: [80, 235, 100], bad: [255, 30, 40], gold: [255, 205, 50] };
  function mkTile(p) { const s = 56, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 1.5; if (p === 'dots') { g.beginPath(); g.arc(14, 14, 3, 0, 7); g.arc(42, 42, 3, 0, 7); g.fill(); } else if (p === 'grid') { g.strokeRect(0, 0, s, s); } else if (p === 'hazard') { g.beginPath(); for (const x of [-56, 0, 56]) { g.moveTo(x, 56); g.lineTo(x + 56, 0); g.lineTo(x + 84, 0); g.lineTo(x + 28, 56); g.closePath(); } g.fill(); } else return null; return cx.createPattern(c, 'repeat'); }
  function rays(t, dt) {
    ang += dt * (REDUCED ? 0 : .07 + tens * .35 + hell * .16 + fl * .5); ray = ray.map((v, i) => lerp(v, rayT[i], .06)); fl *= .965 ** (dt * 60); const on = G.on ? 1 : .55, c = ray.map((v, i) => lerp(v, flC[i], Math.min(1, fl * 1.4)) | 0), x = W / 2, y = H * .36, L = Math.hypot(W, H) * .75, al = (.085 + beat * .05 + fl * .22 + tens * .05) * on * (1 - dark * .75), g = cx.createRadialGradient(x, y, 0, x, y, L); g.addColorStop(0, `rgba(${c},${al * .35})`); g.addColorStop(.25, `rgba(${c},${al})`); g.addColorStop(1, `rgba(${c},0)`);
    cx.fillStyle = g; cx.beginPath(); for (let i = 0; i < 13; i++) { const a = ang + i * Math.PI * 2 / 13; cx.moveTo(x, y); cx.lineTo(x + Math.cos(a) * L * 1.3, y + Math.sin(a) * L * 1.3); cx.lineTo(x + Math.cos(a + .24) * L * 1.3, y + Math.sin(a + .24) * L * 1.3); } cx.fill();
    patK = lerp(patK, pat ? 1 : 0, .05); if (patK > .02 && pat) { cx.globalAlpha = patK * (.05 + beat * .025 + fl * .06); if (tile) { const d = REDUCED ? 0 : (t / 55) % (56 * D); cx.save(); cx.scale(D, D); cx.translate(-d / D, pat === 'hazard' ? 0 : -d / D); cx.fillStyle = tile; cx.fillRect(0, 0, W / D + 60, H * .82 / D + 60); cx.restore(); } else if (pat === 'rings') { cx.strokeStyle = `rgb(${c})`; cx.lineWidth = 3 * D; cx.globalAlpha *= 3; for (let i = 0; i < 6; i++) { const r = ((i + (REDUCED ? 0 : t / 2600) % 1) / 6) * L; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.stroke(); } } cx.globalAlpha = 1; }
    if (fl > .03) { const v = cx.createRadialGradient(x, H / 2, Math.min(W, H) * .3, x, H / 2, Math.max(W, H) * .7); v.addColorStop(0, `rgba(${flC},0)`); v.addColorStop(1, `rgba(${flC},${fl * .5})`); cx.fillStyle = v; cx.fillRect(0, 0, W, H); }
  }
  const embers = Array.from({ length: 26 }, () => ({ x: Math.random(), y: Math.random(), s: R(.6, 2.4), v: R(.02, .08), p: R(0, 6) }));
  let fall = []; const flakes = WINTER ? Array.from({ length: 24 }, () => ({ x: Math.random(), y: Math.random(), s: R(1, 3.4), v: R(.03, .09), p: R(0, 6) })) : [];
  function hut(g, x, y, s, col) { // мазанка неоном
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#12081d'; g.strokeStyle = col; g.lineWidth = 2.2 / s; g.lineJoin = 'round'; g.globalAlpha = .55; g.shadowBlur = 0;
    g.beginPath(); g.rect(-38, -34, 76, 34); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-50, -30); g.quadraticCurveTo(-34, -72, -22, -74); g.lineTo(22, -74); g.quadraticCurveTo(34, -72, 50, -30); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(16, -73); g.lineTo(16, -86); g.lineTo(26, -86); g.lineTo(26, -70); g.stroke();
    g.fillStyle = '#ffcf40'; g.fillRect(-27, -25, 15, 14); g.fillRect(12, -25, 15, 14); g.shadowBlur = 0; g.fillStyle = '#12081d'; g.fillRect(-20.5, -25, 2, 14); g.fillRect(18.5, -25, 2, 14); g.fillRect(-27, -19, 15, 2); g.fillRect(12, -19, 15, 2); g.restore();
  }
  /* особливе в небі та на землі куплених фонів */
  function sky(g, u, hor) {
    if (C.fx === 'aurora') { g.save(); g.globalCompositeOperation = 'lighter'; for (let b = 0; b < 3; b++) for (let i = 0; i < 90; i++) { const x = Math.floor(W * i / 90), y = H * (.16 + b * .09) + Math.sin(i / 11 + b * 2) * H * .05 + Math.sin(i / 5 + b) * H * .012, h = H * (.16 + .05 * Math.sin(i / 7 + b)), a = g.createLinearGradient(0, y - h, 0, y + h * .2); a.addColorStop(0, 'rgba(90,60,255,0)'); a.addColorStop(.75, ['rgba(60,255,190,.16)', 'rgba(5,217,232,.13)', 'rgba(182,255,46,.1)'][b]); a.addColorStop(1, 'rgba(60,255,190,0)'); g.fillStyle = a; g.fillRect(x, y - h, Math.floor(W * (i + 1) / 90) - x, h * 1.2); } g.restore(); }
    if (C.fx === 'planet') { const x = W * .72, y = H * .3, r = 90 * u; const p = g.createRadialGradient(x - r * .4, y - r * .4, r * .1, x, y, r * 1.1); p.addColorStop(0, '#ffd9a0'); p.addColorStop(.5, '#e0703a'); p.addColorStop(1, '#4a1440'); g.fillStyle = p; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,230,180,.75)'; g.lineWidth = 9 * u; g.beginPath(); g.ellipse(x, y, r * 1.8, r * .42, -.35, .12, Math.PI - .12); g.stroke(); }
  }
  function front(g, u, hor) {
    if (C.fx === 'fire') { const f = C.fire || ['#ff5a1f', '#ffc23d']; [[.2, .3, f[0], Math.max(3, Math.round(W / D / 190))], [.12, .26, f[1], Math.max(4, Math.round(W / D / 120))]].forEach(([hh, al, col, n], k) => { const w = W / n, gr = g.createLinearGradient(0, hor - H * hh, 0, hor); gr.addColorStop(0, col); gr.addColorStop(1, f[0] + '00'); g.fillStyle = gr; g.globalAlpha = al; g.beginPath(); g.moveTo(0, hor); for (let i = 0; i < n; i++) { const x = i * w, h = H * hh * (.55 + .45 * Math.abs(Math.sin(i * 2.3 + k * 1.7))), t = x + w * (.5 + .22 * Math.sin(i * 1.9 + k)); g.bezierCurveTo(x + w * .1, hor - h * .45, t - w * .3, hor - h * .55, t, hor - h); g.bezierCurveTo(t + w * .06, hor - h * .6, x + w * .95, hor - h * .5, x + w, hor); } g.fill(); }); g.globalAlpha = 1; }
    if (C.fx === 'tree') { const x = W * .52, b = hor + 26 * D, s = 2.1 * u; g.fillStyle = '#5b3417'; g.fillRect(x - 9 * s, b - 16 * s, 18 * s, 18 * s); [[70, 14, 78], [56, 60, 66], [40, 102, 56]].forEach(([w, y, h], i) => { g.fillStyle = ['#1f7a44', '#27904f', '#30a85c'][i]; g.beginPath(); g.moveTo(x - w * s, b - y * s); g.lineTo(x, b - (y + h) * s); g.lineTo(x + w * s, b - y * s); g.closePath(); g.fill(); });
      const col = ['#ff2a6d', '#ffd700', '#05d9e8', '#fff']; [[-44, 22], [-18, 26], [12, 20], [42, 24], [-32, 68], [-4, 72], [28, 66], [-16, 110], [14, 108], [-2, 136], [-26, 46], [22, 48], [4, 90]].forEach(([dx, y], i) => { g.fillStyle = g.shadowColor = col[i % 4]; g.shadowBlur = 14 * D; g.beginPath(); g.arc(x + dx * s, b - y * s, 5 * s, 0, 7); g.fill(); }); g.fillStyle = g.shadowColor = '#ffd700'; g.shadowBlur = 24 * D; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 7 : 16) * s; g.lineTo(x + Math.cos(a) * r, b - 162 * s + Math.sin(a) * r); } g.fill(); g.shadowBlur = 0; }
    if (C.fx === 'weed') { g.lineCap = 'round'; for (let i = 0; i < 16; i++) { const x = W * (i + .5) / 16 + Math.sin(i * 7) * W * .02, h = (70 + 60 * Math.abs(Math.sin(i * 3))) * u; g.strokeStyle = ['#1fa36a', '#0f7a5a', '#39c98a'][i % 3]; g.lineWidth = 7 * u; g.beginPath(); g.moveTo(x, hor + 30 * D); g.bezierCurveTo(x - 24 * u, hor - h * .3, x + 26 * u, hor - h * .6, x, hor - h); g.stroke(); } }
  }
  /* те, що падає або блимає в меню */
  function skin(bg, de) {
    const n = SCENES[bg] || SCENES.std; if (n !== C) { C = n; build(); } if (de === deco) return; deco = DECO[de] ? de : ''; const [e, k] = DECO[deco] || ['', 0]; fall = Array.from({ length: k }, () => ({ x: Math.random(), y: Math.random(), s: R(.6, 1.25), v: R(.04, .1), p: R(0, 6) })); if (!e) return;
    sprite = document.createElement('canvas'); sprite.width = sprite.height = 72; const s = sprite.getContext('2d'); if (deco === 'dsnow') { s.strokeStyle = '#fff'; s.lineWidth = 5; s.lineCap = 'round'; s.translate(36, 36); for (let i = 0; i < 6; i++) { s.rotate(Math.PI / 3); s.beginPath(); s.moveTo(0, 0); s.lineTo(0, -28); s.moveTo(-9, -24); s.lineTo(0, -15); s.lineTo(9, -24); s.stroke(); } } else { s.font = '52px serif'; s.textAlign = 'center'; s.textBaseline = 'middle'; s.fillText(e, 36, 39); }
  }
  function decor(t, dt) {
    menu = lerp(menu, G.on || document.querySelector('.reel') ? 0 : 1, .08); if (menu < .03) return;
    for (const f of fall) { f.y += f.v * dt; f.x += Math.sin(t / 1400 + f.p) * .0005; if (f.y > 1.06) { f.y = -.06; f.x = Math.random(); } const s = f.s * 26 * D; cx.globalAlpha = menu * (deco === 'dsnow' ? .85 : .7); cx.save(); cx.translate(f.x * W, f.y * H); cx.rotate(Math.sin(t / 1700 + f.p) * .7 + f.p); cx.drawImage(sprite, -s / 2, -s / 2, s, s); cx.restore(); }
    if (deco === 'dgar') { const y0 = 50 * D, n = Math.max(4, Math.round(W / D / 190)), w = W / n; cx.strokeStyle = '#1f7a44'; cx.lineWidth = 3 * D; cx.globalAlpha = menu; cx.beginPath(); for (let i = 0; i < n; i++) { cx.moveTo(i * w, y0); cx.quadraticCurveTo((i + .5) * w, y0 + 44 * D, (i + 1) * w, y0); } cx.stroke(); const col = ['255,42,109', '255,215,0', '5,217,232', '182,255,46'];
      for (let i = 0; i < n * 5; i++) { const k = (i % 5 + .5) / 5, x = (Math.floor(i / 5) + k) * w, y = y0 + 88 * D * k * (1 - k) + 6 * D, on = Math.sin(t / 380 + i * 1.7) > -.2; cx.fillStyle = `rgba(${col[i % 4]},${on ? .25 : .05})`; cx.beginPath(); cx.arc(x, y, 13 * D, 0, 7); cx.fill(); cx.fillStyle = `rgba(${col[i % 4]},${on ? 1 : .35})`; cx.beginPath(); cx.arc(x, y, 5 * D, 0, 7); cx.fill(); } }
    if (deco === 'dfire' && t > fwT) { if (fwT && menu > .9 && !modal.classList.contains('on')) Fx.firework(undefined, undefined, true); fwT = t + R(1600, 3600); } cx.globalAlpha = 1;
  }
  function build() {
    D = Math.min(devicePixelRatio || 1, 1.5); W = cv.width = Math.round(innerWidth * D); H = cv.height = Math.round(innerHeight * D);
    still = document.createElement('canvas'); still.width = W; still.height = H; const g = still.getContext('2d');
    const u = Math.min(W, H) / 800, hor = H * .8;
    let gr = g.createLinearGradient(0, 0, 0, hor); C.sky.forEach((c, i) => gr.addColorStop([0, .55, 1][i], c)); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { g.globalAlpha = R(.1, .45); g.fillStyle = pick(['#fff', '#ffe9b0', '#bdf6ff']); const s = R(.6, 1.8) * D; g.fillRect(R(0, W), R(0, hor * .8), s, s); } g.globalAlpha = 1;
    sky(g, u, hor); g.fillStyle = C.hill; g.beginPath(); g.moveTo(0, hor); for (let x = 0; x <= W; x += W / 40) g.lineTo(x, hor - H * .09 - Math.sin(x / W * 7) * H * .035 - Math.sin(x / W * 17) * H * .012); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    if (W > H) { hut(g, W * .9, hor + 6 * D, 1.5 * u, C.huts[0]); hut(g, W * .7, hor - 14 * D, .95 * u, C.huts[1]); hut(g, W * .36, hor - 8 * D, .8 * u, C.huts[2]); hut(g, W * .1, hor + 4 * D, 1.25 * u, C.huts[3]);
    // журавель біля криниці
    g.strokeStyle = C.well; g.lineWidth = 2.4 * D; g.globalAlpha = .35; const jx = W * .8, a = 1.3 * u; g.beginPath(); g.moveTo(jx, hor); g.lineTo(jx, hor - 90 * a); g.moveTo(jx - 60 * a, hor - 50 * a); g.lineTo(jx + 70 * a, hor - 135 * a); g.lineTo(jx + 70 * a, hor - 40 * a); g.stroke(); g.globalAlpha = 1; }
    // підлога сцени з вишивкою у перспективі
    gr = g.createLinearGradient(0, hor, 0, H); gr.addColorStop(0, C.floor[0]); gr.addColorStop(1, C.floor[1]); g.fillStyle = gr; g.fillRect(0, hor, W, H - hor);
    g.strokeStyle = C.x; g.lineCap = 'round';
    for (let r = 0; r < 13; r++) { const z = r / 13, y = hor + (H - hor) * (z * z * .9 + .05), s = (6 + 30 * z * z + 8 * z) * D * .7; g.lineWidth = Math.max(1, s * .16); for (let i = -60; i <= 60; i++) { if ((Math.abs((i + 400) % 8 - 4) + Math.abs(r % 8 - 4)) % 4) continue; const x = W / 2 + i * s * 1.25; if (x < -s || x > W + s) continue; g.globalAlpha = .04 + z * .12; g.beginPath(); g.moveTo(x - s * .4, y - s * .2); g.lineTo(x + s * .4, y + s * .2); g.moveTo(x + s * .4, y - s * .2); g.lineTo(x - s * .4, y + s * .2); g.stroke(); } } g.globalAlpha = 1; front(g, u, hor);
    glowSprite = document.createElement('canvas'); glowSprite.width = glowSprite.height = 64; const s = glowSprite.getContext('2d'), rg = s.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, 'rgba(255,214,120,1)'); rg.addColorStop(.25, 'rgba(255,120,60,.75)'); rg.addColorStop(1, 'rgba(255,42,109,0)'); s.fillStyle = rg; s.fillRect(0, 0, 64, 64);
  }
  function drawMoon(t) {
    const land = innerWidth > innerHeight; if (moon < .02 || !land) return; const r = Math.min(W, H) * (land ? .085 : .062), x = land ? W * .93 - (1 - moon) * W * .4 : W * .1 + (1 - moon) * W * .4, y = H * (land ? .17 : .125) + (1 - moon) ** 2 * H * .5; cx.save(); cx.globalAlpha = Math.min(1, moon * 1.6); cx.translate(x, y); cx.rotate(-.35 + Math.sin(t / 2600) * .05); cx.scale(.3 + moon * .7, .3 + moon * .7);
    const g = cx.createRadialGradient(0, 0, r * .4, 0, 0, r * 2.6); g.addColorStop(0, 'rgba(255,225,120,.32)'); g.addColorStop(1, 'rgba(255,215,0,0)'); cx.fillStyle = g; cx.fillRect(-r * 3, -r * 3, r * 6, r * 6);
    cx.fillStyle = '#ffe27a'; cx.beginPath(); cx.arc(0, 0, r, .6, Math.PI * 2 - .9); cx.quadraticCurveTo(-r * .5, -r * .05, r * .83, r * .56); cx.fill(); cx.restore();
  }
  function frame(t) {
    requestAnimationFrame(frame); if (document.hidden) return; const dt = Math.min(.05, (t - last) / 1000 || 0); if (t - last < 15) return; last = t;
    while (Snd.beats.length && Snd.beats[0].t <= Snd.time) beat = Math.max(beat, Snd.beats.shift().k); if (!Snd.on) { Snd.beats.length = 0; beat = Math.max(beat, Math.max(0, Math.sin(t / 420)) ** 8 * .6); }
    beat *= .9 ** (dt * 60); const k = 1 - .94 ** (dt * 60); hell = lerp(hell, T.hell, k); tens = lerp(tens, T.tens, k); dark = lerp(dark, T.dark, k * 1.5); moon = lerp(moon, T.moon, k * .7);
    cx.globalCompositeOperation = 'source-over'; cx.drawImage(still, 0, 0); drawMoon(t);
    if (hell > .02) { cx.fillStyle = `rgba(140,0,20,${hell * .5})`; cx.fillRect(0, 0, W, H); }
    cx.globalCompositeOperation = 'lighter'; rays(t, dt);
    const n = 3; for (let i = 0; i < n; i++) { const c0 = (C.beam || BEAM_COL)[i % 4], c = [lerp(c0[0], 255, hell), lerp(c0[1], 40, hell), lerp(c0[2], 20, hell)].map(v => v | 0), sp = REDUCED ? 0 : 1, a = Math.sin(t / (1900 - tens * 900) * sp + i * 1.9) * (.42 + beat * .1) + (i - (n - 1) / 2) * -.1, x = W * (i + .5) / n, L = H * 1.15, w = .13 + beat * .02, al = (.028 + beat * .035) * (1 - dark * .8);
      const g = cx.createLinearGradient(x, 0, x + Math.sin(a) * L, Math.cos(a) * L); g.addColorStop(0, `rgba(${c},${al * 2.2})`); g.addColorStop(.5, `rgba(${c},${al * .8})`); g.addColorStop(1, `rgba(${c},0)`); cx.fillStyle = g; cx.beginPath(); cx.moveTo(x - 5 * D, -5); cx.lineTo(x + Math.sin(a - w) * L, Math.cos(a - w) * L); cx.lineTo(x + Math.sin(a + w) * L, Math.cos(a + w) * L); cx.lineTo(x + 5 * D, -5); cx.fill(); }
    for (const e of embers) { e.y -= e.v * dt * (1 + tens * 1.5 + hell * 2.5); e.x += Math.sin(t / 900 + e.p) * .0006; if (e.y < -.03) { e.y = 1.03; e.x = Math.random(); } const s = e.s * 7 * D * (1 + hell * .6); cx.globalAlpha = (.35 + .4 * Math.sin(t / 260 + e.p * 9)) * clamp(e.y * 2.2, 0, 1); cx.drawImage(glowSprite, e.x * W - s / 2, e.y * H - s / 2, s, s); } cx.globalAlpha = 1;
    cx.globalCompositeOperation = 'source-over'; cx.fillStyle = '#fff'; for (const f of flakes) { f.y += f.v * dt * (1 + hell * -.7); f.x += Math.sin(t / 1500 + f.p) * .0004; if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); } cx.globalAlpha = .55 * (1 - hell * .8); cx.beginPath(); cx.arc(f.x * W, f.y * H, f.s * D, 0, 7); cx.fill(); } cx.globalAlpha = 1;
    if (deco) decor(t, dt);
    const p = tens * (REDUCED ? .3 : .3 + .3 * Math.sin(t / 170)) + hell * .22 + dark * .5; if (p > .01) { const g = cx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .25, W / 2, H / 2, Math.max(W, H) * .72); g.addColorStop(0, `rgba(10,0,16,${dark * .45})`); g.addColorStop(1, `rgba(${tens > dark ? 190 : 8},0,${tens > dark ? 40 : 14},${p})`); cx.fillStyle = g; cx.fillRect(0, 0, W, H); }
  }
  build(); let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(build, 120); }); requestAnimationFrame(frame);
  return { skin, look(p, c) { if (p !== pat) { pat = p; tile = p ? mkTile(p) : null; patK = 0; } if (c) rayT = c; }, flash(k, v = 1) { flC = FL[k] || FL.gold; fl = v; }, set(o) { Object.assign(T, o); }, reset() { Object.assign(T, { hell: 0, tens: 0, dark: 0, moon: 1 }); } };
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
    confetti(x, y, n = 90, pow = 620) { n = Math.round(n * .45); if (REDUCED) n = n / 4 | 0; for (let i = 0; i < n; i++) { const a = R(-Math.PI * .95, -Math.PI * .05), v = R(.25, 1) * pow; add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 760, d: .975, l: R(1.6, 3), f: .6, s: R(4, 8), c: pick(COL), k: Math.random() < .45 ? 2 : 1, r: R(0, 6), w: R(-9, 9) }); } },
    sparks(x, y, n = 20, col, pow = 330) { if (REDUCED) n = n / 3 | 0; for (let i = 0; i < n; i++) { const a = R(0, 6.28), v = R(.2, 1) * pow; add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 420, d: .95, l: R(.25, .75), f: .35, s: R(1.5, 3.5), c: col || pick(['#ffd700', '#ff8a3d', '#fff']), k: 0 }); } },
    bolt(x, y) { const p = [[x + R(-60, 60), -10]]; let n = 11; for (let i = 1; i < n; i++) { const k = i / n; p.push([lerp(p[0][0], x, k) + R(-32, 32), lerp(-10, y, k)]); } p.push([x, y]); B.push({ p, l: .34 }); go(); api.sparks(x, y, 26, '#9ff6ff', 380); },
    firework(x = R(.12, .88) * innerWidth, y = R(.1, .45) * innerHeight, mute = false) { const c = pick(COL), n = REDUCED ? 14 : 64; for (let i = 0; i < n; i++) { const a = i / n * 6.28, v = R(150, 390); add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 130, d: .955, l: R(.8, 1.7), f: .8, s: R(1.8, 3.4), c: Math.random() < .25 ? '#fff' : c, k: 0 }); } if (!mute) Snd.boom(); },
    shake(p = 1, el = document.getElementById('screen')) { if (REDUCED) return; const f = []; for (let i = 0; i < 9; i++) { const k = (1 - i / 9) * 11 * p; f.push({ transform: `translate(${R(-k, k)}px,${R(-k, k)}px) rotate(${R(-k, k) * .07}deg)` }); } f.push({ transform: 'none' }); el.animate(f, { duration: 420 }); },
    clear() { P = []; B = []; }
  };
  return api;
})();
/* дотик: кнопка пружинить, а з-під пальця летять іскри */
document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('button'); if (!b || b.disabled || b.id === 'poke' || REDUCED || b.closest('.dcol')) return; const big = b.matches('.btn,.play,.op,.topic,.pr'); b.animate([{ scale: '1' }, { scale: big ? '.95 .88' : '.88', offset: .25 }, { scale: big ? '1.03 1.06' : '1.1', offset: .55 }, { scale: '.99 .98', offset: .8 }, { scale: '1' }], { duration: 420, easing: 'ease-out' }); if (big) Fx.sparks(e.clientX, e.clientY, 12, undefined, 260); const s = b.querySelector('svg'); if (s && b.matches('.play,.mbt,.ib,.helps button')) s.animate([{ rotate: '0deg' }, { rotate: '-16deg' }, { rotate: '12deg' }, { rotate: '-6deg' }, { rotate: '0deg' }], { duration: 480 }); }, { capture: true, passive: true });
const mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
