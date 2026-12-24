/* ============================================================
   ЧОРТ: SVG-персонаж, міміка через плавну інтерполяцію, мова
   ============================================================ */
let sayRate = () => 1; // темп мови: менше 1 — швидше
let seedOf = () => ''; // онлайн усі телефони тягнуть репліки за одним зерном, тож Чорт усюди каже те саме
const Host = (() => {
  const box = document.getElementById('host'), bub = document.getElementById('bubble'), txt = document.getElementById('btext');
  let st = ''; for (let y = 0; y < 13; y++) for (let x = 0; x < 5; x++) if ((Math.abs(x - 2) + Math.abs(y % 6 - 3)) % 3 === 0) st += `M${134 + x * 7} ${276 + y * 8}l4.5 4.500m0-4.500l-4.5 4.5`;
  box.innerHTML = `<svg viewBox="0 0 300 390" aria-hidden="true"><defs>
    <clipPath id="mc"><path id="mclip"/></clipPath><clipPath id="el"><ellipse id="cel" cx="112" cy="146" rx="25" ry="27"/></clipPath><clipPath id="er"><ellipse id="cer" cx="188" cy="146" rx="25" ry="27"/></clipPath>
    <linearGradient id="skin" x1="0" x2="1"><stop offset="0" stop-color="#b3124a"/><stop offset=".3" stop-color="#ee2c66"/><stop offset=".75" stop-color="#e0245e"/><stop offset="1" stop-color="#8f0f3d"/></linearGradient>
    <linearGradient id="horn" y1="1" y2="0" x1="0" x2="0"><stop offset="0" stop-color="#b56b00"/><stop offset=".5" stop-color="#ffd700"/><stop offset="1" stop-color="#fff3b0"/></linearGradient>
    <linearGradient id="coat" y1="0" y2="1" x1="0" x2="0"><stop offset="0" stop-color="#3b1464"/><stop offset="1" stop-color="#1c0a30"/></linearGradient>
    <radialGradient id="aura"><stop offset="0" stop-color="#ff5a1f" stop-opacity=".85"/><stop offset=".6" stop-color="#ff1f3d" stop-opacity=".3"/><stop offset="1" stop-color="#ff1f3d" stop-opacity="0"/></radialGradient></defs>
    <ellipse id="haura" cx="150" cy="190" rx="150" ry="190" fill="url(#aura)" opacity="0"/>
    <path id="tail" fill="none" stroke="#c91a52" stroke-width="11" stroke-linecap="round"/><path id="tip" d="M0-20L17 9 0 3-17 9z" fill="#ffd700" stroke="#8a5a00" stroke-width="2" stroke-linejoin="round"/>
    <g id="bodyg"><path d="M58 390c-6-60 6-112 38-126 20-8 88-8 108 0 32 14 44 66 38 126z" fill="url(#coat)"/>
      <path d="M118 256h64l-10 134h-44z" fill="#fbf5e9"/><path d="${st}" stroke="#ff2a6d" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M118 256l-26 6 22 68 22 60h8zM182 256l26 6-22 68-22 60h-8z" fill="#05d9e8"/><path d="M118 256l-20 7 19 62 18 65h9zM182 256l20 7-19 62-18 65h-9z" fill="#5a1f8f"/>
      <path d="M150 266l-30-14v26zM150 266l30-14v26z" fill="#ffd700"/><circle cx="150" cy="265" r="7" fill="#c78d00"/></g>
    <path id="back" d="M58 390c-6-60 6-112 38-126 20-8 88-8 108 0 32 14 44 66 38 126z" fill="#2c0f4c"/>
    <g id="headg">
      <g id="hornL"><path d="M96 92C52 84 40 44 62 8c6 34 26 46 58 56z" fill="url(#horn)"/><path d="M62 62l14-10M78 80l14-14M56 42l10-6" stroke="#9a5b00" stroke-width="4" stroke-linecap="round"/></g>
      <g id="hornR"><path d="M204 92c44-8 56-48 34-84-6 34-26 46-58 56z" fill="url(#horn)"/><path d="M238 62l-14-10M222 80l-14-14M244 42l-10-6" stroke="#9a5b00" stroke-width="4" stroke-linecap="round"/></g>
      <path id="earL" d="M74 132C46 112 28 112 14 120c8 28 30 48 62 48z" fill="#b3124a"/><path d="M68 136c-16-10-28-12-38-10 8 14 20 24 38 26z" fill="#ff7aa0"/>
      <path id="earR" d="M226 132c28-20 46-20 60-12-8 28-30 48-62 48z" fill="#8f0f3d"/><path d="M232 136c16-10 28-12 38-10-8 14-20 24-38 26z" fill="#ff7aa0"/><circle cx="24" cy="126" r="6" fill="none" stroke="#ffd700" stroke-width="4"/>
      <path d="M150 58c52 0 84 34 84 84 0 28-8 48-22 66-14 20-34 42-62 42s-48-22-62-42c-14-18-22-38-22-66 0-50 32-84 84-84z" fill="url(#skin)"/>
      <path d="M232 128c4 40-8 62-24 84-12 18-30 34-50 38" fill="none" stroke="#05d9e8" stroke-width="4" stroke-linecap="round" opacity=".75"/>
      <g id="chub"><path d="M132 64c-6-30 14-46 40-36 34 10 44 40 40 78-4 8-10 4-10-4-2-26-14-36-36-34-14 2-28 2-34-4z" fill="#160a22"/><path d="M146 46c14-10 40 0 50 30" stroke="#5a2f86" stroke-width="4" fill="none" stroke-linecap="round"/></g>
      <g id="halo"><ellipse class="pulse" cx="150" cy="-6" rx="58" ry="15" fill="none" stroke="#fff3b0" stroke-width="16" opacity=".5"/><ellipse cx="150" cy="-6" rx="58" ry="15" fill="none" stroke="#ffd700" stroke-width="9"/></g><g id="hat"><path d="M92 74C100 20 150-6 196 8c30 10 44 40 40 74-8-16-20-26-34-30 4 8 6 16 6 24z" fill="#d8203f"/><path d="M150 14c22-8 48 2 60 30" stroke="#ff6d7f" stroke-width="5" fill="none" stroke-linecap="round" opacity=".6"/><path d="M86 82c36-18 92-18 128 0" stroke="#fff" stroke-width="20" stroke-linecap="round" fill="none"/><circle cx="238" cy="88" r="14" fill="#fff"/></g>
      <g id="eyeL"><ellipse id="wl" cx="112" cy="146" rx="25" ry="27" fill="#fff6d8"/><g clip-path="url(#el)"><g id="pl"><circle r="12" fill="#ffae00"/><ellipse rx="6" ry="10" fill="#160a22"/><circle cx="4" cy="-5" r="3.5" fill="#fff"/></g><path class="hf" d="M88 176c-4-20 6-26 8-40 8 8 8 14 10 20 4-8 6-20 4-32 14 12 16 22 14 32 4-2 6-6 8-10 8 14 4 26-2 34z" fill="#ff8a1f"/><path class="hf" d="M98 176c-2-12 6-16 8-24 6 6 14 12 12 24z" fill="#fff08a"/><path id="lidL" fill="#c41c52"/></g></g>
      <g id="eyeR"><ellipse id="wr" cx="188" cy="146" rx="25" ry="27" fill="#fff6d8"/><g clip-path="url(#er)"><g id="pr"><circle r="12" fill="#ffae00"/><ellipse rx="6" ry="10" fill="#160a22"/><circle cx="4" cy="-5" r="3.5" fill="#fff"/></g><path class="hf" d="M164 176c-4-20 6-26 8-40 8 8 8 14 10 20 4-8 6-20 4-32 14 12 16 22 14 32 4-2 6-6 8-10 8 14 4 26-2 34z" fill="#ff8a1f"/><path class="hf" d="M176 176c-2-12 6-16 8-24 6 6 14 12 12 24z" fill="#fff08a"/><path id="lidR" fill="#c41c52"/></g></g>
      <path id="bl" d="M-27 5C-14-7 8-9 27-3c-18 1-34 4-50 13z" fill="#160a22" stroke="#160a22" stroke-width="5" stroke-linejoin="round"/><path id="br" d="M27 5C14-7-8-9-27-3c18 1 34 4 50 13z" fill="#160a22" stroke="#160a22" stroke-width="5" stroke-linejoin="round"/>
      <g id="snout"><ellipse cx="150" cy="180" rx="23" ry="15.5" fill="#ff6d96"/><ellipse cx="150" cy="176" rx="17" ry="7" fill="#ff93b2"/><ellipse cx="142" cy="181" rx="3.6" ry="5.5" fill="#5d0a2a"/><ellipse cx="158" cy="181" rx="3.6" ry="5.5" fill="#5d0a2a"/></g>
      <g id="mouth"><path id="mo" fill="#3d0619"/><g clip-path="url(#mc)"><ellipse id="tongue" rx="19" ry="12" fill="#ff5c86"/><path id="teeth" fill="#fff"/></g><path id="ml" fill="none" stroke="#3d0619" stroke-width="5" stroke-linecap="round"/></g>
      <path id="beard" d="M138 244c4 6 20 6 24 0 2 14-4 28-12 38-8-10-14-24-12-38z" fill="#160a22"/>
    </g>
    <path id="aL" fill="none" stroke="#4a1a7a" stroke-width="27" stroke-linecap="round" stroke-linejoin="round"/><g id="hL"><circle r="17" fill="#e0245e"/><path d="M-12-8l-6-13M-2-14l-1-15M9-12l7-12" stroke="#e0245e" stroke-width="9" stroke-linecap="round"/><path d="M-18-21l-2-6M-3-29v-7M16-24l3-6" stroke="#ffd700" stroke-width="5" stroke-linecap="round"/><path d="M-15 11h30" stroke="#fbf5e9" stroke-width="8" stroke-linecap="round"/></g>
    <path id="aR" fill="none" stroke="#3b1464" stroke-width="27" stroke-linecap="round" stroke-linejoin="round"/><g id="hR"><g id="mic"><path d="M-5-2h10l-3 38h-4z" fill="#241432" stroke="#05d9e8" stroke-width="1.5"/><circle cy="-15" r="14" fill="#cfd8e3"/><path d="M-13-19h26M-14-12h28M-6-28v26M6-28v26" stroke="#7d8ba0" stroke-width="2"/><path d="M-10-3h20" stroke="#ffd700" stroke-width="5" stroke-linecap="round"/></g><circle cy="13" r="16" fill="#e0245e"/><path d="M-14 7h16M-14 15h16" stroke="#a81547" stroke-width="3" stroke-linecap="round"/></g></svg>`;
  const $ = id => document.getElementById(id), S = (id, k, v) => $(id).setAttribute(k, v);
  /*            бровиЛ бровиП y  повіки зіниці ширина усмішка відкр.  перекіс роги нахил  рука Л      рука П     */
  const E = {
    sly:   { a: 14, b: -16, y: 2, l: .3, p: 1, w: 1, s: .85, o: .05, k: 7, h: 0, t: 3, lx: 62, ly: 322, rx: 206, ry: 268, hell: 0, wide: 1 },
    evil:  { a: 24, b: 24, y: 5, l: .22, p: .8, w: 1.22, s: 1.1, o: .8, k: 0, h: -7, t: 0, lx: 74, ly: 262, rx: 214, ry: 262, hell: 0, wide: 1 },
    shock: { a: -14, b: -14, y: -17, l: 0, p: .5, w: .5, s: -.2, o: 1, k: 0, h: 12, t: -3, lx: 50, ly: 224, rx: 236, ry: 240, hell: 0, wide: 1.17 },
    clap:  { a: -8, b: -8, y: -9, l: .08, p: 1.15, w: 1.1, s: 1.15, o: .5, k: 0, h: 5, t: 0, lx: 128, ly: 292, rx: 176, ry: 292, hell: 0, wide: 1.06 },
    bored: { a: -5, b: 5, y: 6, l: .58, p: .9, w: .8, s: -.45, o: 0, k: -4, h: 9, t: -9, lx: 76, ly: 238, rx: 222, ry: 326, hell: 0, wide: 1 },
    sad:   { a: -20, b: -20, y: -2, l: .28, p: 1.1, w: .8, s: -.9, o: .05, k: 0, h: 14, t: 6, lx: 66, ly: 336, rx: 214, ry: 300, hell: 0, wide: 1 },
    hell:  { a: 27, b: 27, y: 8, l: .1, p: .7, w: 1.25, s: 1, o: .45, k: 0, h: -11, t: 0, lx: 34, ly: 236, rx: 236, ry: 236, hell: 1, wide: 1.1 }
  };
  if (!WINTER) $('hat').remove(); else $('chub').style.display = 'none';
  let emo = 'sly', P = { ...E.sly }, talk = 0, talkT = 0, blink = 0, nextBlink = 2000, lx = 0, ly = 0, last = 0, look = null, pt = null, ptAt = -9e9, say = 0, idle = 0, vsp = false;
  addEventListener('pointermove', e => { pt = [e.clientX, e.clientY]; ptAt = performance.now(); }, { passive: true });
  addEventListener('pointerdown', e => { pt = [e.clientX, e.clientY]; ptAt = performance.now(); }, { passive: true });
  function frame(t) {
    requestAnimationFrame(frame); if (document.hidden || t - last < 15) return; const dt = Math.min(50, t - last); last = t; const T = E[emo], k = 1 - .84 ** (dt / 16);
    for (const n in P) P[n] += (T[n] - P[n]) * k; if (Voice.playing) { talkT = Voice.level(); vsp = true; } else if (vsp) { vsp = false; talkT = 0; } talk += (talkT - talk) * (1 - .55 ** (dt / 16));
    let bx = 0, by = Math.sin(t / 700) * 2.5, lxA = P.lx, lyA = P.ly, rxA = P.rx, ryA = P.ry, tilt = P.t + Math.sin(t / 1300) * 1.6, open = Math.max(P.o, talk);
    if (emo === 'evil') { by += Math.abs(Math.sin(t / 75)) * -8; open = .45 + Math.abs(Math.sin(t / 75)) * .6; tilt += Math.sin(t / 150) * 2.5; lyA += Math.sin(t / 75) * 7; }
    if (emo === 'clap') { const c = Math.abs(Math.sin(t / 95)); lxA -= c * 30; rxA += c * 30; by -= c * 3; }
    if (emo === 'hell') { bx = Math.sin(t / 37) * 1.3; lyA += Math.sin(t / 300) * 8; ryA += Math.cos(t / 300) * 8; }
    if (emo === 'shock') bx = Math.sin(t / 28) * 1.5;
    if (talk > .1 && (emo === 'sly' || emo === 'hell')) lyA += Math.sin(t / 190) * 10 - 16;
    if (REDUCED) { bx = 0; tilt = P.t; }
    const see = () => { let g = null; if (look && look.isConnected) { const r = look.getBoundingClientRect(); g = [r.left + r.width / 2, r.top + r.height / 2]; } if (pt && t - ptAt < 1600) g = pt; const br = box.getBoundingClientRect(), ex = br.left + br.width / 2, ey = br.top + br.height * .37; if (!g) g = [ex + Math.sin(t / 1700) * 300, ey + Math.cos(t / 2300) * 120]; const dx = g[0] - ex, dy = g[1] - ey, dl = Math.hypot(dx, dy) || 1, m = Math.min(1, dl / 120); lx += (dx / dl * 12 * m - lx) * k * .8; ly += (dy / dl * 13 * m - ly) * k * .8; if (emo === 'bored') ly = Math.max(ly, 2); };
    see();
    nextBlink -= dt; if (nextBlink < 0) { blink = 1; nextBlink = R(1700, 4800); } blink = Math.max(0, blink - dt / 130); const lid = clamp(P.l + (blink > 0 ? Math.sin(blink * Math.PI) * 1.2 : 0), 0, 1.02);
    const sp = emo === 'evil' || emo === 'hell' ? 210 : emo === 'bored' ? 1100 : 480, q = Math.sin(t / sp) * 20, q2 = Math.cos(t / sp) * 14, tx = 266 + q, ty = 226 + q2, w = 38 * P.w * (1 - talk * .16), c = P.s * 11, y0 = 211, L = [150 - w, y0 - c * .8 + P.k * .3], Rr = [150 + w, y0 - c * .8 - P.k], up = y0 + c * .75 - open * 3, dn = up + 3 + open * 46;
    if (H3.on) return H3.draw({ t, bx, by, tilt, h: P.h, a: P.a, b: P.b, y: P.y, p: P.p, wide: P.wide, hell: P.hell, lid, gx: lx / 12 * .5, gy: ly / 13 * .4, lx, yaw: lx / 12 * .3, pitch: ly / 13 * .17, sly: emo === 'sly', clap: emo === 'clap', L, R: Rr, up, dn, open, soft: document.body.classList.contains('soft'), hat: WINTER, hands: [lxA, lyA, rxA, ryA, emo === 'clap' ? 60 : (lxA - 84) * .5 + Math.sin(t / 500) * 6, emo === 'clap' ? -14 : -12 + Math.sin(t / 800) * 3], tail: [[206, 372], [268, 392], [292, 340], [262 - q * .6, 304], [232 - q * 1.2, 268], [246 + q, 250], [tx, ty]], tipR: q * .9 + 12 });
    S('headg', 'transform', `translate(${bx} ${by}) rotate(${tilt} 150 245)`); S('bodyg', 'transform', `translate(0 ${by * .4})`);
    S('hornL', 'transform', `rotate(${-P.h + Math.sin(t / 420) * 1.5} 100 88)`); S('hornR', 'transform', `rotate(${P.h - Math.sin(t / 420) * 1.5} 200 88)`); S('chub', 'transform', `rotate(${Math.sin(t / 520) * 3 + tilt * -.5} 145 62)`);
    [['L', 112, 'pl', 'wl', 'cel'], ['R', 188, 'pr', 'wr', 'cer']].forEach(([s, x, p, w, c]) => { S(p, 'transform', `translate(${x + lx} ${146 + ly}) scale(${P.p})`); S(w, 'ry', 27 * P.wide); S(c, 'ry', 27 * P.wide); const y = 146 - 32 + lid * 60, sl = (s === 'L' ? 1 : -1) * (P.a + P.b) * .16; S('lid' + s, 'd', `M${x - 34} 100H${x + 34}V${y + (s === 'L' ? sl : -sl)}Q${x} ${y + 7} ${x - 34} ${y - (s === 'L' ? sl : -sl)}z`); });
    S('bl', 'transform', `translate(112 ${110 + P.y}) rotate(${P.a})`); S('br', 'transform', `translate(188 ${110 + P.y - (emo === 'sly' ? 6 : 0)}) rotate(${-P.b})`);
    // рот
    const d = `M${L}Q150 ${up} ${Rr}Q150 ${dn} ${L}z`; S('mo', 'd', d); S('mclip', 'd', d); S('ml', 'd', `M${L}Q150 ${up} ${Rr}` + (open > .08 ? `Q150 ${dn} ${L}` : '')); S('teeth', 'd', `M${L}Q150 ${up} ${Rr}l0 5 -${w * .5} ${6 + open * 3} -4 9 -5 -7 -${w} 0 -5 7 -4 -9z`); S('tongue', 'transform', `translate(${150 + lx * .3} ${up + open * 23 + 5})`);
    S('beard', 'transform', `translate(0 ${open * 9}) rotate(${Math.sin(t / 400) * 3} 150 244)`);
    // руки та хвіст
    const arm = (id, x, y, hx, hy, s) => S(id, 'd', `M${x} ${y}Q${x + s * 26} ${(y + hy) / 2 + 42} ${hx} ${hy}`); arm('aL', 84, 296, lxA, lyA, -1); arm('aR', 216, 296, rxA, ryA + 13, 1); S('hL', 'transform', `translate(${lxA} ${lyA}) rotate(${emo === 'clap' ? 60 : (lxA - 84) * .5 + Math.sin(t / 500) * 6})`); S('hR', 'transform', `translate(${rxA} ${ryA}) rotate(${emo === 'clap' ? -14 : -12 + Math.sin(t / 800) * 3})`);
    S('tail', 'd', `M206 372C268 392 292 340 ${262 - q * .6} 304S${246 + q} 250 ${tx} ${ty}`); S('tip', 'transform', `translate(${tx} ${ty}) rotate(${q * .9 + 12})`);
    S('haura', 'opacity', P.hell * (.7 + Math.sin(t / 110) * .2)); box.style.setProperty('--hf', P.hell); 
  }
  requestAnimationFrame(frame);
  let finish = null;
  const cnt = new Map(), hash = s => parseInt(voiceKey(s), 36);
  const order = (seed, l) => { let h = hash(seed); const rnd = () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, a = [...l]; for (let i = a.length; i > 1;) { const j = rnd() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const at = (s, key, l, c) => order(s + key + (c / l.length | 0), l)[c % l.length];
  function upcoming(key, l, n) { const s = seedOf(); if (s) { const c = cnt.get(key) || 0; return Array.from({ length: Math.min(n, l.length) }, (_, i) => at(s, key, l, c + i)); } if (!l._bag || !l._bag.length) l._bag = shuffle([...l]); return l._bag.slice(-n).reverse(); }
  function draw(key, l) { const s = seedOf(); if (s) { const c = cnt.get(key) || 0; cnt.set(key, c + 1); return at(s, key, l, c); } if (!l._bag || !l._bag.length) l._bag = shuffle([...l]); return l._bag.pop(); }
  const api = {
    get emo() { return emo; }, mood(e) { emo = E[e] ? e : 'sly'; box.dataset.emo = emo; }, look(el) { look = el; },
    /* text — на екран, voice — що звучить (без імен). Запис є — говорить голосом, немає — бурмоче */
    async say(text, e = 'sly', voice = text, apart = false) {
      const id = ++say; idle = 0; if (finish) finish(); Voice.stop(); api.mood(e); if (e === 'clap') Snd.clapS();
      bub.classList.add('on'); bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop'); bub.dataset.emo = e; txt.innerHTML = `<span></span><i></i>`; const [a, b] = txt.children; bub.setAttribute('aria-label', text); b.textContent = text; let skip = sayRate() < .1; finish = () => { skip = true; Voice.stop(); };
      const buf = voice && sayRate() >= .1 && Snd.on ? await Promise.race([Voice.get(voice, true), new Promise(r => setTimeout(r, 3500, null))]) : null; if (id !== say) return; if (!buf && e === 'evil') Snd.laugh();
      const chars = [...text], step = buf && !apart ? buf.duration * 900 / (sayRate() < 1 ? 1.12 : 1) / chars.length : 43 * sayRate(), flat = !!buf && !apart, spoken = buf && !skip ? Voice.play(buf, sayRate() < 1 ? 1.12 : 1) : null; let i = 0, carry = 0, prev = performance.now();
      await new Promise(res => { const run = () => {
        if (id !== say) return res(); const n = performance.now(); carry += Math.min(120, n - prev); prev = n;
        while (carry > 0 && i < chars.length) { const ch = chars[i++]; carry -= step + (flat ? 0 : /[.!?…]/.test(ch) ? step * 7 : ch === ',' ? step * 3 : 0); if (/[а-яіїєґa-z0-9]/i.test(ch)) { if (i % 2 && !skip && !buf) { Snd.blip(e, ch); talkT = R(.25, .85); } } else if (!buf) talkT = .04; }
        if (skip) i = chars.length; a.textContent = chars.slice(0, i).join(''); b.textContent = chars.slice(i).join('');
        if (i >= chars.length) { if (!buf) talkT = 0; finish = spoken ? () => Voice.stop() : null; return res(); } setTimeout(run, 24); }; run(); });
      if (spoken && !apart && id === say) await spoken; if (id === say) finish = null;
    },
    /* витягнути репліку з мішка: без повторів, доки не скінчаться всі. Онлайн порядок у мішку спільний для кімнати */
    line(key, v = {}, e, voice) { const l = Mood.lines(key); if (!l) return Promise.resolve(); const x = draw(key, l), pair = Array.isArray(x), t = pair ? x[1] : x, em = pair ? x[0] : e || 'sly'; if (!voice) Voice.preload(api.peek(key, 1)); return api.say(t.replace(/\{(\w)(?:\|([^}]*))?\}/g, (_, k) => v[k] ?? ''), em, voice || Host.vtext(t, v), !!voice); },
    reseed() { cnt.clear(); }, roll: (tag, n) => { const s = seedOf(); if (!s) return Math.random() * n | 0; const k = '?' + tag, c = cnt.get(k) || 0; cnt.set(k, c + 1); return hash(s + k + c) % n; },
    deck(key) { const s = seedOf(), l = Mood.lines(key) || []; return s ? order(s + key, l) : shuffle(l); },
    /* що Чорт скаже наступним: щоб завантажити голос заздалегідь */
    peek(key, n) { const l = Mood.lines(key); if (!l || !l.length) return []; return upcoming(key, l, n).map(x => Array.isArray(x) ? x[1] : x).filter(t => !/\{a\}/.test(t)).map(t => Host.vtext(t)); },
    vtext: (t, v = {}) => t.replace(/\{(\w)(?:\|([^}]*))?\}/g, (_, k, d) => d !== undefined ? d : v[k] ?? ''),
prep(...keys) { keys.forEach(k => Voice.preload(api.peek(k, 1), true)); },
    get talking() { return !!finish || Voice.playing; },
    boop() { if (box.classList.contains('sulk')) return Snd.boing(); const was = emo; api.mood('shock'); Snd.boing(); box.animate([{ scale: 1 }, { scale: '1.12 .86' }, { scale: '.94 1.08' }, { scale: 1 }], { duration: 420 }); setTimeout(() => { if (emo === 'shock' && !finish) api.mood(was === 'shock' ? 'sly' : was); }, 800); },
    hush() { say++; talkT = 0; bub.classList.remove('on'); Voice.stop(); }, center(on) { document.body.classList.toggle('center', on); }, hide(on) { document.body.classList.toggle('nohost', on); }
  };
  bub.addEventListener('click', () => finish && finish());
  // нудьга, якщо довго ніхто нічого не робить
  setInterval(() => { if (document.hidden) return; idle += 1; if (performance.now() - ptAt < 1100) idle = 0; if (idle > 38 && api.canBore) { idle = 0; api.line('bored', {}, 'bored'); } }, 1000);
  return api;
})();
