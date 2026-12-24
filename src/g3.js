/* ============================================================
   ОБ'ЄМНА НАЗВА в головному меню: маленький рушій на WebGL2, без бібліотек.
   Якщо телефон не вміє WebGL2, лишається звичайний неоновий логотип.
   ============================================================ */
const G3 = (() => {
  const cv = document.createElement('canvas'); cv.id = 'g3'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv);
  let px = 0, py = 0, tx = 0, ty = 0, seenAny = false, lastF = 0, slow = 16, cap = 2.5; // слабкий телефон: зменшуємо чіткість 3D, щоб не гальмувало
  const LD = [-.52, .60, .61], HEAD = `#version 300 es
  precision highp float; precision highp sampler2DShadow;`, V = HEAD + `
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 a; layout(location=3) in vec4 b; layout(location=4) in vec4 c; layout(location=5) in vec4 o; layout(location=6) in vec4 col; layout(location=7) in vec4 mt;
  uniform mat4 vp, lvp; uniform vec3 cr, cu; out vec3 P; out vec3 N; out vec3 L; out vec3 S; flat out vec4 C; flat out vec4 M;
  void main(){ L = p; C = col; M = mt; if (mt.w > 7.5) { P = o.xyz + (cr * p.x + cu * p.y) * a.x; N = vec3(0,0,1); }
    else { mat3 m = mat3(a.xyz, b.xyz, c.xyz); vec3 s = vec3(dot(a.xyz,a.xyz), dot(b.xyz,b.xyz), dot(c.xyz,c.xyz)); P = m * p + o.xyz; N = m * (n / s); }
    S = (lvp * vec4(P + normalize(N) * .022, 1.)).xyz * .5 + .5; gl_Position = vp * vec4(P, 1.); }`;
  /* матеріали: 0 гладкий, 1 дерево, 2 тканина, 3 хутро, 4 вишиванка, 5 око, 6 сітка мікрофона, 7 шкіра, 8 сяйво, 9 м'яка тінь */
  const F = HEAD + `
  in vec3 P; in vec3 N; in vec3 L; in vec3 S; flat in vec4 C; flat in vec4 M; uniform vec3 eye; uniform sampler2DShadow sm; out vec4 O; float SH = 1.;
  float hs(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
  float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1,0)), f.x), mix(hs(i + vec2(0,1)), hs(i + vec2(1,1)), f.x), f.y); }
  float box(vec3 d, vec3 ax, vec3 up, float w, float h, float s){ float z = dot(d, ax); if (z <= 0.) return 0.; vec3 r = normalize(cross(up, ax)), u = cross(ax, r); vec2 q = abs(vec2(dot(d, r), dot(d, u)) / z); return smoothstep(w + s, w - s * .6, q.x) * smoothstep(h + s, h - s * .6, q.y) * smoothstep(0., .25, z); }
  vec3 env(vec3 d, float r){ float s = .04 + r * .9, k = 1. / (1. + r * 2.2);
    vec3 c = mix(vec3(.40,.13,.10), vec3(1.5,.52,.14), smoothstep(.35, -.9, d.y)); c = mix(c, vec3(.60,.27,.24), smoothstep(.1, 1., d.y));
    c *= 1. - .35 * (1. - r) * smoothstep(.10 + r * .3, .0, abs(d.y + .08));
    float win = 1. - .75 * (1. - smoothstep(.0, .3, r)) * step(abs(abs(dot(d, normalize(vec3(.75,0,.66)))) - .02), .014);
    c += vec3(1.,.94,.84) * 6.4 * k * SH * win * box(d, normalize(vec3(-.55,.62,.62)), vec3(0,1,0), .42, .60, s);
    c += vec3(1.,.78,.52) * 3.6 * k * box(d, normalize(vec3(.92,.28,.18)), vec3(0,1,0), .15, 1.1, s);
    c += vec3(.62,.62,1.) * 2.6 * k * box(d, normalize(vec3(-.95,.0,-.25)), vec3(0,1,0), .12, 1.2, s);
    c += vec3(1.,.9,.75) * 2.6 * k * box(d, vec3(0,1,0), vec3(0,0,1), .75, .22, s); return c; }
  void main(){ int ty = int(M.w + .5); if (ty > 7) { float g = max(0., 1. - length(L.xy)); g *= g; O = ty == 8 ? vec4(C.rgb * g * M.z, g * .5 * min(1., M.z)) : vec4(0., 0., 0., g * .55); return; }
    vec3 n = normalize(N), v = normalize(eye - P); if (dot(n, v) < 0.) n = -n; vec3 l = normalize(vec3(-.52,.60,.61)), c0 = C.rgb, ex = vec3(0.); float m = M.x, r = M.y, em = M.z, sheen = 0., wrap = 0.;
    if (S.x > 0. && S.x < 1. && S.y > 0. && S.y < 1. && S.z < 1.) { float q = 0., e = 1.35 / 1024.; for (int i = 0; i < 9; i++) q += texture(sm, S + vec3(vec2(i % 3 - 1, i / 3 - 1) * e, -.0022)); SH = mix(.12, 1., q / 9.); }
    if (ty == 1) { float g = ns(vec2(L.x * 13. + L.z * 12., L.y * 2.4)), w = smoothstep(.2, .8, abs(fract(g * 3.2 + L.x * 1.7) * 2. - 1.)); c0 *= .55 + .6 * w; r = .28 + .25 * w; }
    else if (ty == 2) { c0 *= .84 + .26 * ns(L.xy * 70. + L.z * 50.); r = .8; sheen = .55; }
    else if (ty == 3) { n = normalize(n + 1.1 * (vec3(ns(L.xy * 30.), ns(L.yz * 30. + 7.), ns(L.zx * 30. + 3.)) - .5)); r = .95; sheen = .5; wrap = .3; }
    else if (ty == 4) { vec2 g = L.xy * 17. + vec2(.5, 0.), q = floor(g), f = abs(fract(g) - .5); float my = mod(q.y, 8.); if (abs(q.x) < 3. && mod(abs(q.x) + abs(my - 4.), 3.) < .5) { float d = abs(f.x - f.y); if (d < .17 && max(f.x, f.y) < .43) c0 = mod(my, 4.) < .5 ? vec3(.02,.01,.02) : vec3(.72,.02,.05); } c0 *= .93 + .12 * ns(L.xy * 80.); r = .7; sheen = .15; }
    else if (ty == 5) { vec3 d = normalize(L); float a = length(d.xy), an = atan(d.y, d.x), hl = m; m = 0.; r = .05; em = 0.; c0 = mix(vec3(.96,.86,.70), vec3(.75,.22,.12), smoothstep(.55, 1.05, a));
      if (d.z > 0. && a < .53) { float f = ns(vec2(an * 9., a * 7.)); vec3 ir = mix(vec3(1.,.72,.06), vec3(.85,.22,.0), smoothstep(.12, .5, a)) * (.65 + .6 * f); ir *= smoothstep(.53, .45, a); c0 = ir; vec2 q = d.xy / (vec2(.15, .30) * M.z); if (length(q) < 1.) c0 = vec3(.012,.004,.01); }
      if (hl > .01) { float f = ns(vec2(L.x * 7., L.y * 5. - P.y * 0.)); ex = hl * mix(vec3(1.6,.32,.02), vec3(2.,1.4,.35), smoothstep(.7, .0, a)) * (.7 + .5 * f); c0 *= 1. - hl; } }
    else if (ty == 6) { vec3 d = normalize(L); vec2 f = abs(fract(vec2(atan(d.x, d.z) * 4.8, asin(clamp(d.y, -1., 1.)) * 7.)) - .5); c0 *= mix(1., .07, smoothstep(.16, .26, min(.5 - f.x, .5 - f.y))); }
    else if (ty == 7) { wrap = .35; sheen = .22; c0 *= .95 + .08 * ns(L.xy * 9. + L.z * 9.); }
    float nv = max(dot(n, v), 0.); vec3 f0 = mix(vec3(.045), c0, m), R = reflect(-v, n), fr = f0 + (max(vec3(1. - r), f0) - f0) * pow(1. - nv, 5.);
    float kd = max((dot(n, l) + wrap) / (1. + wrap), 0.) * SH; vec3 irr = env(n, 1.) * .40 + vec3(1.,.94,.85) * 1.35 * kd + vec3(.9,.35,.12) * .5 * max(dot(n, normalize(vec3(.6,-.5,.4))), 0.); if (ty == 7) irr += vec3(.55,.04,.03) * (1. - kd) * .5;
    vec3 c = c0 * (1. - m) * irr * .85 + env(R, r) * fr * mix(1., .94, m) * mix(1., .35, step(.6, r)) + c0 * em + c0 * sheen * pow(1. - nv, 3.) * 1.4 + vec3(1.,.5,.25) * pow(1. - nv, 4.) * .22 * (.6 + .4 * n.y) + ex; c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); c = pow(clamp(c, 0., 1.), vec3(.4545));
    float a = C.a < 1. ? clamp(C.a + fr.r * 1.4 + dot(c, vec3(.2)) * .4, 0., 1.) : 1.; O = vec4(c * a, a); }`;
  let rid = 0;
  /* один малювальник на одне полотно: речі гри та ведучий мають окремі */
  function Renderer(canvas) {
    const id = rid++; let gl = null, prog, dark, U, ibuf, fbo, smap, W = 1, H = 1, D = 1, cw = 1, ch = 1;
    const link = f => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
    function boot() {
      try { gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) return false; prog = link(F); dark = link(HEAD + ' out vec4 O; void main(){ O = vec4(1.); }'); } catch (e) { console.info('3D:', e.message); gl = null; return false; }
      U = {}; for (const [k, p] of [['m', prog], ['d', dark]]) { U[k] = {}; for (const n of ['vp', 'lvp', 'eye', 'cr', 'cu', 'sm']) U[k][n] = gl.getUniformLocation(p, n); } ibuf = gl.createBuffer(); smap = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, smap); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1024, 1024);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, smap, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return true;
    }
    const ok = boot(); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; }); canvas.addEventListener('webglcontextrestored', () => { meshes.forEach(m => { m.v[id] = null; }); boot(); });
    function vao(m) {
      let x = m.v[id]; if (!x) { x = m.v[id] = { o: gl.createVertexArray(), b: [0, 1, 2].map(() => gl.createBuffer()), r: -1 }; gl.bindVertexArray(x.o); for (let i = 0; i < 2; i++) { gl.bindBuffer(gl.ARRAY_BUFFER, x.b[i]); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, x.b[2]); gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, 96, i * 16); gl.vertexAttribDivisor(2 + i, 1); } } else gl.bindVertexArray(x.o);
      if (x.r !== m.rev) { x.r = m.rev; const u = m.rev ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW; gl.bindBuffer(gl.ARRAY_BUFFER, x.b[0]); gl.bufferData(gl.ARRAY_BUFFER, m.p, u); gl.bindBuffer(gl.ARRAY_BUFFER, x.b[1]); gl.bufferData(gl.ARRAY_BUFFER, m.n, u); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, u); }
    }
    const go = L => { for (let [m, a] of L) { if (!m.i.length) continue; vao(m); gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); gl.bufferData(gl.ARRAY_BUFFER, a instanceof Float32Array ? a : (L.set(m, a = new Float32Array(a)), a), gl.STREAM_DRAW); gl.drawElementsInstanced(gl.TRIANGLES, m.i.length, gl.UNSIGNED_SHORT, 0, a.length / 24); } };
    const lz = nrm(LD), lx = nrm(cross([0, 1, 0], lz)), ly = cross(lz, lx);
    return { ok, get live() { return !!gl; },
      begin(w, h, d) { cw = w; ch = h; D = d; W = Math.round(w * d); H = Math.round(h * d); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); },
      /* r: {x, y, k} центр і висота місця в пікселях полотна; build(out) наповнює сцену й повертає камеру */
      scene(r, build, clip) {
        const solid = new Map(), clear = new Map(), glow = new Map(), cam = build((m, k, M) => { const L = k.t > 7 ? glow : k.a < 1 ? clear : solid; let a = L.get(m); if (!a) L.set(m, a = []); a.push(...M, k.c[0], k.c[1], k.c[2], k.a, k.m, k.r, k.e, k.t || 0); });
        const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), zm = cam.zoom || 1, d = DIST * cam.dist * zm, E = [sy * cp * d, sp * d, cy * cp * d], z = nrm(E); let x = nrm(cross([0, 1, 0], z)), y = cross(z, x); if (cam.roll) { const c = Math.cos(cam.roll), s = Math.sin(cam.roll), x2 = x.map((v, i) => v * c + y[i] * s); y = y.map((v, i) => v * c - x[i] * s); x = x2; }
        const vw = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, 0, 0, -d, 1], f = zm / T14, n = Math.max(.2, d - 9), fa = d + 9, P = [f * r.k / cw, 0, 0, 0, 0, f * r.k / ch, 0, 0, -(r.x / cw * 2 - 1), -(1 - r.y / ch * 2), (fa + n) / (n - fa), -1, 0, 0, 2 * fa * n / (n - fa), 0], VP = mul(P, vw), q = 1 / (cam.sh || 2), lvp = [lx[0] * q, ly[0] * q, -lz[0] / 6, 0, lx[1] * q, ly[1] * q, -lz[1] / 6, 0, lx[2] * q, ly[2] * q, -lz[2] / 6, 0, 0, 0, 0, 1];
        gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, 1024, 1024); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(dark); gl.uniformMatrix4fv(U.d.vp, false, lvp); gl.uniformMatrix4fv(U.d.lvp, false, lvp); go(solid);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); if (clip) { gl.enable(gl.SCISSOR_TEST); gl.scissor(clip[0] * D, (ch - clip[3]) * D, Math.max(0, clip[2] - clip[0]) * D, Math.max(0, clip[3] - clip[1]) * D); } gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.useProgram(prog); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, smap); gl.uniform1i(U.m.sm, 0); gl.uniformMatrix4fv(U.m.vp, false, VP); gl.uniformMatrix4fv(U.m.lvp, false, lvp); gl.uniform3fv(U.m.eye, E); gl.uniform3fv(U.m.cr, x); gl.uniform3fv(U.m.cu, y);
        go(solid); if (clear.size || glow.size) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); go(clear); go(glow); gl.depthMask(true); }
      } };
  }

  /* ---------- форми ---------- */
  const meshes = [], mesh = (p, n, i) => { const m = { p: new Float32Array(p), n: new Float32Array(n), i: new Uint16Array(i), v: [], rev: 0 }; meshes.push(m); return m; }, dyn = () => { const d = mesh([], [], []); return m => { d.p = m.p; d.n = m.n; d.i = m.i; d.rev++; meshes.length = Math.min(meshes.length, meshes.indexOf(m) < 0 ? meshes.length : meshes.indexOf(m)); return d; }; };
  const nrm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], minus = (a, b) => a.map((x, i) => x - b[i]);
  function rbox(w, h, d, r, q = 2) {
    const p = [], n = [], ix = [], hs = [w / 2, h / 2, d / 2], L = x => { const o = []; for (let i = 0; i <= q; i++) o.push(-x + r * i / q); for (let i = q; i >= 0; i--) o.push(x - r * i / q); return o; };
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) { const u = (ax + 1) % 3, v = (ax + 2) % 3, A = L(hs[u]), B = L(hs[v]), b = p.length / 3; for (const y of B) for (const x of A) { const c = []; c[ax] = s * hs[ax]; c[u] = x; c[v] = y; const inn = c.map((t, i) => clamp(t, -(hs[i] - r), hs[i] - r)), m = nrm(minus(c, inn)); p.push(...inn.map((t, i) => t + m[i] * r)); n.push(...m); } for (let y = 0; y + 1 < B.length; y++) for (let x = 0; x + 1 < A.length; x++) { const j = b + y * A.length + x; ix.push(j, j + 1, j + A.length, j + 1, j + A.length + 1, j + A.length); } } return mesh(p, n, ix);
  }
  /* ---------- матеріали ---------- */
  const hex = (h, m = 0, r = .3, e = 0, a = 1, t = 0) => ({ c: [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2), m, r, e, a, t });
  const CREAM = hex('#fff0d0', 0, .35);

  const LRED = hex('#ff3a1c', 0, .2, .3), LGOLD = hex('#ffb41c', .25, .24, .3);

  /* ---------- матриці ---------- */
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  function trs([x, y, z], [a, b, c], s) { const [sx, sy, sz] = Array.isArray(s) ? s : [s, s, s], ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c); return [cb * cc * sx, (ca * sc + sa * sb * cc) * sx, (sa * sc - ca * sb * cc) * sx, 0, -cb * sc * sy, (ca * cc - sa * sb * sc) * sy, (sa * cc + ca * sb * sc) * sy, 0, sb * sz, -sa * cb * sz, ca * cb * sz, 0, x, y, z, 1]; }
  const io = k => k < 0 ? 0 : k > 1 ? 1 : k * k * k * (k * (k * 6 - 15) + 10), back = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2, bump = (t, a, b, c, d) => io((t - a) / (b - a)) * (1 - io((t - c) / (d - c)));

  const lazy = f => { let v; return () => v || (v = f()); };
  const cube = lazy(() => rbox(1.0, 1.0, 1.7, .16));

  /* ---------- літери з кубиків ---------- */
  const rnd = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const word = (s, g = GLYPH, horn = -1) => { const o = []; let x = 0; [...s].forEach((ch, n) => { if (ch === ' ') { x += 3; return; } [...g[ch]].forEach((v, i) => v === '1' && o.push([x + i % 5, -Math.floor(i / 5), 0])); if (n === horn) [[0, 1], [-1, 2], [-1, 3], [4, 1], [5, 2], [5, 3]].forEach(([a, b]) => o.push([x + a, b, 1])); x += 6; }); const w = x - 1; return o.map(([a, b, h]) => [a - (w - 1) / 2, b, h]); };
  const logoV = lazy(() => [...word('ЧОРТ', GLYPH, 1).map(([x, y, h]) => ({ p: [x, y + 5.2, 0], s: 1, k: h ? CREAM : LRED })), ...word('ЙОГО ЗНА').map(([x, y]) => ({ p: [x * .69, y * .69 - 3.3, 0], s: .69, k: LGOLD }))]);

  function voxels(list, unit, o) { return (t, el, out) => {
    const M = cube(), hit = el._hit ? t - el._hit : 99, boom = REDUCED ? 0 : Math.max(bump(hit, 0, .35, .7, 1.5), o.boom ? o.boom(t) : 0), wv = (t * 9) % 62 - 14; list().forEach((v, i) => {
      const a = rnd(i) * 6.28, b = rnd(i + 99) * 2 - 1, R = 9 + rnd(i + 7) * 16, d = o.lag * (v.p[0] / 32 + .5) + rnd(i + 3) * o.jit, k = REDUCED ? 1 : back((t - d) / o.dur), f = (1 - k) + boom * .75, w = o.wave ? Math.max(0, 1 - Math.abs(v.p[0] - wv) / 2.6) : 0;
      out(M, v.k, trs([(v.p[0] + Math.cos(a) * R * f) * unit, (v.p[1] + b * R * .8 * f) * unit, (Math.sin(a) * R * f + w * w * 1.6) * unit], [f * 5 * b + w * w * 1.2, f * 6 * (rnd(i + 5) - .5), f * 4 * (rnd(i + 1) - .5)], v.s * unit * Math.max(.001, Math.min(1, k * 1.6)))); });
    return o.cam(t); }; }
  const SC = { logo: voxels(logoV, .15, { lag: .7, dur: 1, jit: .35, wave: true, boom: t => bump(t % 16, 11, 11.6, 12.2, 13.2), cam: t => ({ yaw: Math.sin(t * .7) * .26 + px * .4, pitch: .06 + Math.sin(t * .9) * .09 + py * .2, dist: lerp(1.9, 1, io(t / 1.5)), roll: 0, zoom: 2.4, sh: 3.6 }) }) };

  /* ---------- малювання ---------- */
  const T14 = Math.tan(14 * Math.PI / 180), DIST = 1.18 / T14, els = document.getElementsByClassName('g3'), rend = Renderer(cv), ok = rend.ok;
  function frame(now) {
    requestAnimationFrame(frame); if (document.hidden) return; { const g = now - lastF; lastF = now; if (g < 200) { slow = lerp(slow, g, .04); if (slow > 27 && cap > 1) { cap = Math.max(1, cap - .5); slow = 16; } } } px = lerp(px, tx, .07); py = lerp(py, ty, .07);
    if (!rend.live) return; if (!els.length) { if (seenAny) { seenAny = false; cv.style.display = 'none'; } return; } if (!seenAny) { seenAny = true; cv.style.display = 'block'; }
    const L = [...els], top = L.filter(e => e.closest('#modal')), mid = L.filter(e => e.closest('#cur')), list = top.length ? top : mid.length ? mid : modal.classList.contains('on') ? [] : L; cv.style.zIndex = top.length ? 101 : mid.length ? 56 : 12; const s = !top.length && !mid.length ? screenEl.getBoundingClientRect() : null;
    rend.begin(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, cap));
    for (const el of list) { const r = el.getBoundingClientRect(), sc = SC[el.dataset.g3]; if (!sc || r.height < 8 || r.bottom < -80 || r.top > innerHeight + 80) continue; el._t0 ??= now; const t = el._t = REDUCED ? 6 : (now - el._t0) / 1000; rend.scene({ x: r.left + r.width / 2, y: r.top + r.height / 2, k: r.height }, out => sc(t, el, out), s && [0, s.top - (el.dataset.g3 === 'logo' ? 60 : 10), innerWidth, s.bottom - 8]); }
  }
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; }, { passive: true }); addEventListener('pointerup', e => { if (e.pointerType === 'touch') { tx = 0; ty = 0; } }, { passive: true });
  if (!/iP(hone|ad|od)/.test(navigator.userAgent)) addEventListener('deviceorientation', e => { if (!e.gamma && !e.beta) return; tx = clamp(e.gamma / 28, -1, 1); ty = clamp((e.beta - 45) / 28, -1, 1); }, { passive: true });
  document.addEventListener('pointerdown', e => { const s = e.target.closest && e.target.closest('.g3'); if (s && s.dataset.g3 === 'logo' && s._t > 1.6) { s._hit = s._t; Snd.init(); Snd.whoosh(); } }, { passive: true });
  if (ok) requestAnimationFrame(frame); else cv.remove();
  return { get ok() { return ok; } };
})();
