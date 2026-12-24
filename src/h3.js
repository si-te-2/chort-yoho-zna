/* ============================================================
   ОБ'ЄМНИЙ ЧОРТ. Рухи й емоції рахує host.js (той самий набір чисел),
   а тут із них збирається тривимірна фігура. Одиниця = 100 точок
   старого малюнка, (0, 0) = його точка (150, 200).
   ============================================================ */
const H3 = (() => {
  const K = G3.kit, { lathe, ball, tube, curve, torus, plate, mesh, dyn, hex, trs, mul, lazy, GOLD, STEEL, BLACK } = K, box = document.getElementById('host'); let R = null, cv = null;
  const m4 = (p, r = [0, 0, 0], s = 1) => trs(p, r, s), rad = d => d * Math.PI / 180, X = x => (x - 150) / 100, Y = y => (200 - y) / 100;
  const SKIN = hex('#e81f4c', 0, .34, 0, 1, 7), SKIN2 = hex('#c9143f', 0, .36, 0, 1, 7), PINK = hex('#ff7398', 0, .26, 0, 1, 7), HAT = hex('#d4141f', 0, .8, 0, 1, 2), FUR = hex('#fff6ee', 0, .9, 0, 1, 3), COAT = hex('#4c1d8c', 0, .8, 0, 1, 2), COAT2 = hex('#2b0d55', 0, .3), TEAL = hex('#09cfe0', 0, .3), SHIRT = hex('#fff7ea', 0, .7, 0, 1, 4), CUFF = hex('#fff7ea', 0, .6, 0, 1, 2), SATIN = hex('#ffc62e', .35, .3, .08), HAIR = hex('#1a0c26', 0, .18), MOUTH = hex('#3a0212', 0, .5), LIP = hex('#a30d36', 0, .25), TONGUE = hex('#ff5c80', 0, .2), TOOTH = hex('#fffaf0', 0, .12, .1), NAIL = hex('#ffd34d', .9, .18, .1), MIC = hex('#dfe5ee', 1, .28, 0, 1, 6), HALO = hex('#ffe27a', .2, .3, 1.1);
  const eyeM = (hell, pup) => ({ c: [1, 1, 1], a: 1, m: hell, r: .05, e: pup, t: 5 }), glowM = (h, e) => ({ ...hex(h), a: 1, m: 0, r: 0, e, t: 8 });

  /* голова: яйце з гострим підборіддям */
  const HP = curve([[0, -1.0, 0], [.17, -.965, 0], [.37, -.84, 0], [.58, -.6, 0], [.755, -.28, 0], [.835, .05, 0], [.815, .36, 0], [.68, .64, 0], [.42, .84, 0], [.18, .915, 0], [0, .93, 0]], 6).map(([r, y]) => [Math.max(0, r), y]), DZ = .93;
  const rad2 = (P, y) => { if (y <= P[0][1] || y >= P[P.length - 1][1]) return 0; for (let i = 0; i + 1 < P.length; i++) if (y <= P[i + 1][1]) return lerp(P[i][0], P[i + 1][0], (y - P[i][1]) / (P[i + 1][1] - P[i][1] || 1)); return 0; };
  const hz = (x, y) => DZ * Math.sqrt(Math.max(0, rad2(HP, y - .5) ** 2 - x * x));
  const BP = curve([[1.0, -2.5, 0], [1.0, -2.0, 0], [.99, -1.5, 0], [.9, -1.12, 0], [.7, -.86, 0], [.42, -.68, 0], [.24, -.56, 0], [.18, -.46, 0]], 5).map(([r, y]) => [r, y]), BZ = .62, bz = (x, y) => BZ * Math.sqrt(Math.max(.0001, rad2(BP, y) ** 2 - x * x));
  /* клаптик тканини, що лежить на тулубі між двома лініями */
  const drape = (y0, y1, l, r, e, n = 26, m = 8) => { const p = [], q = [], ix = []; for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, i / n), a = l(y), b = r(y); for (let k = 0; k <= m; k++) { const x = lerp(a, b, k / m), z = bz(x, y) + e, u = [x, 0, z / BZ / BZ], h = Math.hypot(...u); p.push(x, y, z); q.push(u[0] / h, 0, u[2] / h); if (i < n && k < m) { const j = i * (m + 1) + k; ix.push(j, j + 1, j + m + 1, j + 1, j + m + 2, j + m + 1); } } } return mesh(p, q, ix); };
  const vw = y => lerp(.13, .33, clamp((y + 2) / 1.42, 0, 1)), lap = y => y < -.98 ? .36 * clamp((y + 1.74) / .76, 0, 1) ** .9 : lerp(.27, .1, clamp((y + .98) / .36, 0, 1));
  const M = lazy(() => ({
    head: lathe(HP, 64, -2), body: lathe(BP, 56, -2), eye: ball(1, 1, 48), lid: ball(1, 1, 44, -.02), ear: lathe([[0, 0], [.17, .02], [.2, .16], [.15, .36], [.07, .54], [0, .64]], 30, -2), snout: ball(1, 1, 44), dot: ball(1, 1, 20),
    horn: [-1, 1].map(s => tube(curve([[s * .4, 1.08, 0], [s * .66, 1.16, 0], [s * .92, 1.36, -.02], [s * .98, 1.62, -.05], [s * .86, 1.92, -.02]], 11), k => Math.max(.004, .2 * (1 - k) ** .72 * (1 + .075 * Math.sin(k * 52))), 22)),
    brow: tube(curve([[-.3, -.05, -.04], [-.12, .03, .03], [.08, .045, .04], [.3, .02, -.02]], 6), k => .062 * Math.sin(Math.PI * clamp(k * .86 + .08, 0, 1)) ** .7, 12), fang: lathe([[0, -.15], [.02, -.1], [.042, 0], [0, .01]], 16, -2), beard: lathe([[0, -.3], [.025, -.24], [.075, -.12], [.115, -.01], [.09, .06], [0, .08]], 24, -2),
    brim: torus(.63, .125, 56), cone: tube(curve([[0, 1.1, 0], [-.02, 1.42, 0], [.1, 1.76, 0], [.42, 1.93, .02], [.76, 1.74, .08], [.92, 1.42, .14], [.95, 1.28, .16]], 7), k => lerp(.63, .07, k ** .72) * (1 + .03 * Math.sin(k * 30)), 34), pom: ball(.155, 1, 30),
    hair: tube(curve([[-.28, 1.18, .42], [-.1, 1.5, .5], [.28, 1.58, .5], [.52, 1.28, .56], [.5, 1.02, .66], [.38, .96, .74]], 8), k => .19 * (1 - k) ** .6 + .012, 20), halo: torus(.56, .05, 56), ring: torus(.075, .02, 28), neck: ball(.3, .8, 30),
    shirt: drape(-2.4, -.6, y => -vw(y), y => vw(y), .012), teal: [-1, 1].map(s => drape(-2.3, -.62, y => s * (vw(y) - .01), y => s * (vw(y) + .065), .03, 26, 3)), lapel: [-1, 1].map(s => drape(-1.72, -.6, y => s * (vw(y) + .05), y => s * (vw(y) + .07 + lap(y)), .05)), wing: lathe(curve([[.055, 0, 0], [.09, .06, 0], [.17, .2, 0], [.17, .3, 0], [.09, .33, 0], [0, .33, 0]], 4).map(([r, y]) => [Math.max(0, r), y]), 26, -2), collar: torus(.27, .055, 40),
    palm: ball(1, 1, 30), finger: lathe([[0, -.02], [.048, .01], [.056, .08], [.05, .2], [.042, .25], [.02, .285], [0, .29]], 16, -2), cuff: lathe([[.12, -.06], [.165, -.055], [.17, .055], [.12, .06]], 30), micB: lathe([[0, -.42], [.045, -.42], [.055, -.38], [.075, .02], [.1, .1], [0, .1]], 26), micR: lathe([[.1, -.03], [.125, -.025], [.125, .025], [.1, .03]], 30), micH: ball(.15, 1.05, 40), tip: plate([[0, .21], [-.18, -.09], [0, -.02], [.18, -.09]], .07, .02), quad: K.quad(), star: K.starM()
  }));
  const dMouth = dyn(), dTeeth = dyn(), dTongue = dyn(), dLip = dyn(), dArm = [dyn(), dyn()], dTail = dyn();
  const strip = (cols, rows, at, e) => { const p = [], n = [], ix = []; for (let i = 0; i <= cols; i++) { const [x, a, b] = at(i / cols); for (let k = 0; k <= rows; k++) { const y = lerp(a, b, k / rows); p.push(x, y, hz(x, y) + e); const h = Math.hypot(x, y - .3, .8); n.push(x / h, (y - .3) / h * .6, .8 / h); } if (i < cols) for (let k = 0; k < rows; k++) { const j = i * (rows + 1) + k; ix.push(j, j + 1, j + rows + 1, j + 1, j + rows + 2, j + rows + 1); } } return { p: new Float32Array(p), n: new Float32Array(n), i: new Uint16Array(ix) }; };
  const quadB = (a, c, b, t) => a.map((v, i) => (1 - t) ** 2 * v + 2 * t * (1 - t) * c[i] + t * t * b[i]), cub = (a, b, c, d, t) => a.map((v, i) => (1 - t) ** 3 * v + 3 * t * (1 - t) ** 2 * b[i] + 3 * t * t * (1 - t) * c[i] + t ** 3 * d[i]);

  /* голова з обличчям; ex > 0 розкидає деталі (для бос-бою) */
  function head(s, G, out, ex = 0) {
    const m = M(), E = (v, a) => a.map((q, i) => q + v[i] * ex), put = (k, c, p, r, z, v = [0, 0, 0]) => out(k, c, mul(G, m4(E(v, p), r, z)));
    put(m.head, SKIN, [0, .5, 0], [0, 0, 0], [1, 1, DZ], [0, 0, -.3]);
    [-1, 1].forEach((d, i) => {
      put(m.ear, SKIN2, [d * .7, .56, -.05], [0, d * -.35, -d * 1.22], [1.15, 1, .5], [d * .5, 0, 0]); put(m.ear, PINK, [d * .76, .575, .035], [0, d * -.35, -d * 1.22], [.78, .78, .32], [d * .5, 0, 0]);
      const hr = rad(s.h) * -d + d * Math.sin(s.t / 420) * -.025, pv = [d * .5, 1.12, 0]; out(m.horn[i], GOLD, mul(G, mul(m4(E([d * .35, .4, 0], pv), [0, 0, hr]), m4(pv.map(v => -v)))));
      const ep = [d * .375, .54, .53], ev = [d * .3, .1, .55], w = .272 * s.wide; put(m.eye, eyeM(s.hell, s.p), ep, [s.gy, s.gx + d * .24, 0], [.272, w, .272], ev);
      const lid = -Math.asin(clamp((32 - 60 * s.lid) / 27, -.98, .98)), tl = rad((s.a + s.b) * .5) * .42 * d; put(m.lid, SKIN2, ep, [lid, 0, tl], [.296, .296 * lerp(1, s.wide, .8), .296], [ev[0], .25, ev[2] * .8]); put(m.lid, SKIN2, ep, [Math.PI + .78 - Math.max(0, s.lid - .8) * 1.6, 0, 0], [.29, .29, .29], [ev[0], -.05, ev[2] * .8]);
      const by = .905 - (s.y - (d > 0 && s.sly ? 6 : 0)) / 100; put(m.brow, BLACK, [d * .38, by, .79], [-.1, d * .42, -d * -rad(d > 0 ? s.b : s.a)], [d, 1, 1], [d * .2, .45, .4]);
      if (s.hell > .05) out(m.quad, glowM('#ff6a10', s.hell * .8), mul(G, m4(E(ev, [ep[0], ep[1], .95]), [0, 0, 0], .55)));
      put(m.dot, BLACK, [d * .085, .2, .925], [0, 0, 0], [.036, .055, .03], [0, -.05, .7]);
    });
    put(m.ring, GOLD, [-1.17, .7, .06], [0, .5 + Math.sin(s.t / 300) * .2, 0], 1, [-.5, 0, 0]); put(m.snout, PINK, [0, .205, .765], [0, 0, 0], [.235, .165, .185], [0, -.05, .7]);
    // рот: ті самі криві, що й у старому малюнку, але лягають на об'ємне обличчя
    const L = [X(s.L[0]), Y(s.L[1])], Q = [X(s.R[0]), Y(s.R[1])], up = Y(s.up), dn = Y(s.dn), top = t => quadB(L, [0, up], Q, t), bot = t => quadB(L, [0, dn], Q, t), opn = Math.max(0, s.open), GM = ex ? mul(G, m4([0, -.28 * ex, .5 * ex])) : G;
    if (opn > .04) {
      out(dMouth(strip(26, 5, t => { const a = top(t), b = bot(t); return [a[0], b[1], a[1]]; }, .012)), MOUTH, GM);
      out(dTongue(strip(14, 4, t => { const x = lerp(-.21, .21, t) + s.lx / 400, u = clamp((x - L[0]) / (Q[0] - L[0]), 0, 1), b = bot(u)[1], a = top(u)[1], c = Y(s.up + opn * 23 + 5) - .02 + .12 * Math.sqrt(Math.max(0, 1 - ((x - s.lx / 400) / .21) ** 2)); return [x, b, Math.max(b, Math.min(a, c))]; }, .03)), TONGUE, GM);
      out(dTeeth(strip(48, 2, t => { const a = top(t), b = bot(t), h = Math.min((.06 + opn * .05) * (.72 + .28 * Math.abs(Math.sin(t * Math.PI * 8))) * Math.sin(Math.PI * clamp(t * 1.04 - .02, 0, 1)) ** .3, (a[1] - b[1]) * .55); return [a[0], a[1] - h, a[1]]; }, .036)), TOOTH, GM);
      [-1, 1].forEach(d => { const t = .5 + d * .27, a = top(t), h = Math.min(1.25, .5 + opn); out(m.fang, TOOTH, mul(GM, m4([a[0], a[1] + .01, hz(a[0], a[1]) + .045], [0, 0, 0], h))); });
    }
    const N = 20, lp = Array.from({ length: N + 1 }, (_, i) => top(i / N)), lb = opn > .04 ? Array.from({ length: N - 1 }, (_, i) => bot(1 - (i + 1) / N)) : [], ring = [...lp, ...lb].map(([x, y]) => [x, y, hz(x, y) + .02]); out(dLip(tube(ring, opn > .04 ? () => .032 : k => .034 * Math.sin(Math.PI * clamp(k, .06, .94)) ** .5, 9, opn > .04)), LIP, GM);
    put(m.beard, HAIR, [0, -.4 - opn * .09, .4], [-.32 + Math.sin(s.t / 400) * .05, 0, Math.sin(s.t / 500) * .06], [1, 1, .85], [0, -.5, .1]);
    if (s.soft) { put(m.halo, HALO, [0, (s.hat ? 2.38 : 2.1) + Math.sin(s.t / 600) * .03, 0], [1.75, 0, 0], 1, [0, .5, 0]); out(m.quad, glowM('#ffd86a', .5), mul(G, m4([0, s.hat ? 2.38 : 2.1, 0], [0, 0, 0], .95))); }
    if (s.hat) { put(m.cone, HAT, [0, 0, 0], [0, 0, 0], 1, [0, .9, 0]); put(m.brim, FUR, [0, 1.16, .02], [1.45, 0, 0], [1, 1, 1], [0, .75, 0]); put(m.pom, FUR, [.96 + Math.sin(s.t / 380) * .015, 1.16, .17], [0, 0, 0], 1, [.3, .8, 0]); } else put(m.hair, HAIR, [0, 0, 0], [0, 0, Math.sin(s.t / 520) * .04], 1, [0, .7, .2]);
  }
  function figure(s, out) {
    const m = M(), root = m4([0, 0, 0], [0, s.turn * Math.PI + Math.sin(s.t / 1500) * .07 + s.yaw * .22, 0]), B = mul(root, m4([0, -s.by * .004, 0], [0, 0, 0], [1, 1 + Math.sin(s.t / 900) * .006, 1])), put = (k, c, p = [0, 0, 0], r, z) => out(k, c, mul(B, m4(p, r, z)));
    if (s.hell > .03) out(m.quad, glowM('#ff2a10', s.hell * (.7 + Math.sin(s.t / 110) * .15)), m4([0, .1, -1.6], [0, 0, 0], 2.5));
    put(m.body, COAT, [0, 0, 0], [0, 0, 0], [1, 1, BZ]); put(m.shirt, SHIRT); m.teal.forEach(k => put(k, TEAL)); m.lapel.forEach(k => put(k, COAT2)); put(m.neck, SKIN2, [0, -.5, .02]); put(m.collar, CUFF, [0, -.6, .03], [1.35, 0, 0], [1, .9, 1.4]);
    [-1, 1].forEach(d => put(m.wing, SATIN, [d * .03, -.7, .4], [0, d * .18, -d * 1.57], [1, 1, .55])); put(m.dot, SATIN, [0, -.7, .43], [0, 0, 0], [.085, .1, .08]); [-1.12, -1.42, -1.72].forEach(y => put(m.dot, GOLD, [0, y, bz(0, y) + .02], [0, 0, 0], [.032, .032, .02]));
    // хвіст
    const T = s.tail.map(([x, y]) => [X(x), Y(y), -.5]), tp = Array.from({ length: 33 }, (_, i) => i <= 16 ? cub(T[0], T[1], T[2], T[3], i / 16) : cub(T[3], T[4], T[5], T[6], (i - 16) / 16)); out(dTail(tube(tp, k => .075 - k * .035, 12)), SKIN2, root); out(m.tip, GOLD, mul(root, m4(tp[32], [0, .5, -rad(s.tipR)], 1)));
    // руки
    const arm = (i, x, hx, hy, d, zh) => { const A = [X(x), -.98, .04], C = [X(x) + d * .3, (A[1] + Y(hy)) / 2 - .42, .38], H = [X(hx), Y(hy), zh], pts = Array.from({ length: 17 }, (_, k) => quadB(A, C, H, k / 17)); out(dArm[i](tube(pts, k => lerp(.2, .135, k) * (1 + .035 * Math.sin(k * 17)), 18)), COAT, B); const v = H.map((q, k) => q - pts[15][k]), l = Math.hypot(...v); put(m.cuff, CUFF, H.map((q, k) => q - v[k] / l * .1), [Math.acos(clamp(v[1] / l, -1, 1)) * (Math.abs(v[2]) > .02 ? .35 : 0), 0, -Math.atan2(v[0], v[1])], 1); return H; };
    const zl = s.clap ? .95 : .8, hl = arm(0, 84, s.hands[0], s.hands[1], -1, zl), HL = mul(B, m4([hl[0], hl[1], zl + .03], [0, .15, -rad(s.hands[4])], 1)), PF = (G, a, x, y, l = 1, z = .02, bend = .25) => { const F = mul(G, m4([x, y, z], [bend, 0, a], [1, l, 1])); out(m.finger, SKIN, F); out(m.dot, NAIL, mul(F, m4([0, .245, .03], [.3, 0, 0], [.034, .055, .024]))); };
    out(m.palm, SKIN, mul(HL, m4([0, 0, 0], [0, 0, 0], [.17, .175, .12]))); [[.5, -.12, .08, .95], [.17, -.05, .13, 1.1], [-.12, .04, .13, 1.12], [-.42, .115, .09, 1]].forEach(([a, x, y, l]) => PF(HL, a, x, y, l, .02, .2 + Math.sin(s.t / 500 + x * 9) * .08)); PF(HL, -1.25, .11, -.05, .85, .05, .3);
    const zr = s.clap ? .97 : .84, hr = arm(1, 216, s.hands[2], s.hands[3] + 13, 1, zr), HR = mul(B, m4([hr[0], hr[1] + .13, zr + .04], [.12, 0, -rad(s.hands[5])], 1));
    out(m.micB, BLACK, HR); out(m.micR, GOLD, mul(HR, m4([0, .12, 0]))); out(m.micH, MIC, mul(HR, m4([0, .25, 0]))); out(m.palm, SKIN, mul(HR, m4([.03, -.12, -.03], [0, 0, 0], [.17, .165, .13]))); [0, 1, 2, 3].forEach(k => { const F = mul(HR, m4([.15, -.02 - k * .072, .07], [0, -.35, 1.5], [1, .98 - k * .05, 1])); out(m.finger, SKIN, F); out(m.dot, NAIL, mul(F, m4([0, .245, .035], [.4, 0, 0], [.032, .05, .022]))); });
    // голова
    const HD = mul(root, mul(m4([s.bx / 100, -s.by / 100 - .45, 0], [s.pitch, s.yaw, -rad(s.tilt)]), m4([0, .45, 0]))); head(s, HD, out);
  }
  let turn = 0;
  function draw(s) {
    if (!R || !R.live) return; if (!cv.isConnected) box.append(cv); const r = box.getBoundingClientRect(), w = box.offsetWidth, sc = w ? r.width / w : 1; if (!w || r.top > innerHeight - 4 || (r.width < 2)) return; turn = lerp(turn, box.classList.contains('sulk') ? 1 : 0, .09); s.turn = turn; const h = w * 1.3, W = w * 1.7, H = h * 1.34;
    R.begin(W, H, Math.min((devicePixelRatio || 1) * Math.max(1, sc), G3.cap * (sc > 1.4 ? 1.7 : 1))); R.scene({ x: W / 2, y: H - h * (190 / 390), k: 2.36 * w / 3 }, out => { figure(s, out); return { yaw: 0, pitch: .03, dist: 1, roll: 0, zoom: 3.2, sh: 2.5 }; });
  }
  if (G3.ok) { cv = document.createElement('canvas'); cv.id = 'h3'; cv.setAttribute('aria-hidden', 'true'); R = G3.Renderer(cv); if (R.ok) { box.classList.add('has3'); } else R = null; }
  /* бос-бій: та сама голова, що регоче й розлітається */
  if (R) G3.add('devil', (t, el, out) => {
    const c = Math.max(0, t - 1.5) % 7.5, x = REDUCED ? 0 : K.bump(c, .1, .95, 2.1, 2.9), k = K.io(t / 1.35), laugh = Math.abs(Math.sin(t * 8)) * (c > 3.4 && c < 6 || t < 1.5 ? 1 : .2), open = .25 + laugh * .75, w = 38 * 1.2, y0 = 211, up = y0 + 8.5 - open * 3; if (!el._w && x > .05) { el._w = 1; Snd.whoosh(); }
    head({ t: t * 1000, h: -7, wide: 1, p: .8, hell: 0, gx: Math.sin(t * .9) * .3 + G3.px * .4, gy: G3.py * .3, lid: .24 + (Math.sin(t * 1.7) > .985 ? .8 : 0), a: 24, b: 24, y: 4, sly: false, lx: 0, L: [150 - w, y0 - 9], R: [150 + w, y0 - 9], up, dn: up + 3 + open * 44, open, soft: document.body.classList.contains('soft'), hat: WINTER }, m4([0, -.5, 0], [0, 0, Math.sin(t * 8) * .03 * laugh], .74), out, x);
    return { yaw: lerp(-2.3, 0, k) + Math.sin(t * .8) * .5 + G3.px * .5, pitch: lerp(.75, .08, k) + G3.py * .2 + Math.sin(t * .7) * .06, dist: lerp(.4, 1.02, k) * (1 + x * .26), roll: lerp(.5, 0, k) };
  });
  return { get on() { return !!R; }, draw };
})();
