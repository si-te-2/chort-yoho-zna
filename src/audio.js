/* ============================================================
   АУДІО: процедурна музика та ефекти на Web Audio API
   ============================================================ */
const store = { get(k, d) { try { const v = localStorage.getItem('chort.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) {
  const put = () => localStorage.setItem('chort.' + k, JSON.stringify(v));
  try { put(); return true; } catch (e) { /* немає місця або приватний режим */ }
  try { if (k !== 'hist') { const h = JSON.parse(localStorage.getItem('chort.hist') || '[]'); if (h.length > 10) { localStorage.setItem('chort.hist', JSON.stringify(h.slice(0, 10))); put(); return true; } } } catch (e) { /* пам’яті справді немає */ } return false; // старі матчі поступаються місцем входу
} };

let sndQuiet = () => false; // тиша, поки телефон наздоганяє онлайн-гру
const Snd = (() => {
  let ac, master, music, sfx, noiseBuf, beatIv, stuck = 0, lastCT = -1, muted = store.get('mute', false);
  let mode = null, step = 0, nextT = 0, bpm = 108, bar = 0;
  const beats = []; // удари для світла: {t, k}
  const rnd = (a, b) => a + Math.random() * (b - a);
  const mtof = m => 440 * 2 ** ((m - 69) / 12);

  /* iPhone у беззвучному режимі глушить звук ігор. Просимо режим «відтворення», а старішим iOS граємо тиху доріжку */
  let hush = null, an, anBuf;
  function unmute() {
    try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) { /* не iOS */ }
    if (!/iP(hone|ad|od)|Mac/.test(navigator.userAgent) || !('ontouchend' in document)) return;
    if (!hush) { const n = 4000, b = new DataView(new ArrayBuffer(44 + n)), w = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); b.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); w(36, 'data'); b.setUint32(40, n, true); for (let i = 0; i < n; i++) b.setUint8(44 + i, 128); hush = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); hush.loop = true; hush.setAttribute('playsinline', ''); }
    if (hush.paused && !muted && !document.hidden) { const p = hush.play(); if (p) p.catch(() => {}); }
  }
  function init() {
    unmute(); if (ac) { if (stuck > 2) { try { ac.close().catch(() => {}); } catch (e) { /* уже закрито */ } ac = null; stuck = 0; } else { if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {}); return; } }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C();
    master = ac.createGain(); master.gain.value = muted ? 0 : .85;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5;
    master.connect(comp); comp.connect(ac.destination);
    music = ac.createGain(); music.gain.value = .42; music.connect(master);
    sfx = ac.createGain(); sfx.gain.value = .9; sfx.connect(master);
    an = ac.createAnalyser(); an.fftSize = 512; anBuf = new Uint8Array(512); const vg = ac.createGain(); vg.gain.value = 1.5; an.connect(vg); vg.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    nextT = ac.currentTime + .1;
    clearInterval(beatIv); beatIv = setInterval(tick, 30);
    const me = ac; ac.onstatechange = () => { if (me === ac && ac.state !== 'running' && ac.state !== 'closed') revive(); };
  }
  /* дзвінок, Siri чи інша програма можуть приспати звук посеред гри: пробуємо розбудити самі, а як не вийде — з першим дотиком */
  const revive = () => setTimeout(() => { if (ac && ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {}); }, 250);
  setInterval(() => { if (!ac || document.hidden) return; if (ac.state !== 'running') { stuck++; revive(); } else { stuck = ac.currentTime === lastCT ? stuck + 1 : 0; lastCT = ac.currentTime; if (stuck === 2) ac.suspend().then(() => ac.resume()).catch(() => {}); } if (hush && hush.paused) unmute(); }, 1000);
  ['pointerdown', 'touchend', 'keydown'].forEach(e => document.addEventListener(e, () => { if (!ac || ac.state !== 'running' || stuck > 2) init(); }, { capture: true, passive: true }));
  const now = () => ac.currentTime;
  /* базові цеглинки синтезу */
  function tone(f, t, dur, { type = 'triangle', v = .2, to, out = sfx, a = .005, lp, q = 1, det = 0 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = det;
    if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    let n = o; if (lp) { const f2 = ac.createBiquadFilter(); f2.type = 'lowpass'; f2.Q.value = q; f2.frequency.setValueAtTime(lp, t); f2.frequency.exponentialRampToValueAtTime(Math.max(120, lp * .35), t + dur); o.connect(f2); n = f2; }
    n.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .05); return o;
  }
  function noise(t, dur, { v = .2, f = 2000, to, type = 'bandpass', q = 1, out = sfx, a = .002 } = {}) {
    const s = ac.createBufferSource(), g = ac.createGain(), b = ac.createBiquadFilter(); s.buffer = noiseBuf; s.loop = true;
    b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + dur + .05);
  }
  const kick = (t, v = .7) => { tone(150, t, .22, { type: 'sine', v, to: 42, out: music }); beats.push({ t, k: 1 }); };
  const snare = (t, v = .28) => { noise(t, .16, { v, f: 1900, q: .7, out: music }); tone(210, t, .09, { v: v * .7, to: 130, out: music }); beats.push({ t, k: .6 }); };
  const hat = (t, v = .07) => noise(t, .045, { v, f: 9000, type: 'highpass', out: music });
  const cymb = (m, t, v = .11) => { tone(mtof(m), t, .5, { v, out: music }); tone(mtof(m) * 2.01, t, .28, { v: v * .4, type: 'sine', out: music }); }; // цимбали

  /* гуцульський лад від мі: E F# G A# B C# D */
  const LEAD = [[64, 0], [67, 2], [70, 3], [71, 4], [74, 6], [73, 7], [71, 8], [70, 10], [67, 12], [66, 14]];
  const LEAD2 = [[76, 0], [74, 2], [71, 4], [73, 6], [74, 7], [71, 8], [67, 10], [70, 11], [71, 12]];
  function playStep(t, s) {
    const st = 60 / bpm / 4, b = bar % 8;
    if (mode === 'lobby' || mode === 'win') {
      if ([0, 7, 8].includes(s) || (s === 14 && b % 2)) kick(t, .62);
      if (s === 4 || s === 12) snare(t);
      hat(t, s % 4 === 2 ? .1 : .04);
      const root = [28, 28, 33, 31][b >> 1], bl = { 0: 12, 3: 12, 6: 24, 7: 10, 10: 12, 11: 15, 14: 19 }[s];
      if (bl != null) tone(mtof(root + bl), t, st * 1.7, { type: 'sawtooth', v: .3, lp: 700, q: 7, out: music });
      if (s === 2 || s === 10 || s === 13) [0, 3, 7, 10].forEach(i => tone(mtof(root + 36 + i), t, .11, { type: 'square', v: .035, lp: 2600, out: music }));
      if (b % 4 >= 2) (b > 3 ? LEAD2 : LEAD).forEach(([m, x]) => x === s && cymb(m + (mode === 'win' ? 12 : 0), t, .13));
    } else if (mode === 'think') {
      if (s % 4 === 0) { noise(t, .03, { v: .22, f: s % 8 ? 2100 : 3100, q: 9, out: music }); beats.push({ t, k: .45 }); }
      if (s === 0 || s === 6) kick(t, .5);
      if (s % 2 === 0) tone(mtof([28, 28, 29, 27][b >> 1] + (s % 8 === 6 ? 12 : 0)), t, st * 1.6, { type: 'sawtooth', v: .2, lp: 420, q: 5, out: music });
      if (b % 2 && [0, 3, 6, 10].includes(s)) cymb([64, 67, 70, 71][s % 4], t, .05);
      if (b === 7 && s > 11) hat(t, .08);
    } else if (mode === 'hell') {
      if ([0, 3, 8, 11].includes(s)) kick(t, .75);
      if (s === 4 || s === 12) snare(t, .32);
      if (s % 2 === 0) tone(mtof([28, 29, 28, 34][b >> 1]), t, st * 1.8, { type: 'sawtooth', v: .27, lp: 560, q: 6, out: music });
      if (s === 0 && b % 2 === 0) [40, 46, 52].forEach(m => tone(mtof(m), t, st * 14, { type: 'sawtooth', v: .05, lp: 900, a: .2, out: music }));
      if (s % 4 === 2) cymb([76, 77, 82, 76][(s >> 2)], t, .06);
    } else if (mode === 'calm') {
      if (s === 0 || s === 10) kick(t, .4); if (s === 8) snare(t, .13); if (s % 4 === 2) hat(t, .05);
      if ([0, 6, 10].includes(s)) tone(mtof([28, 31, 33, 31][b >> 1] + 12), t, st * 2.4, { type: 'triangle', v: .27, out: music });
      if (b % 2 === 0 && [0, 3, 6, 9, 12].includes(s)) cymb([64, 70, 71, 74, 71][s / 3], t, .055);
    }
  }
  function tick() {
    if (!ac || ac.state !== 'running') return;
    if (nextT < now() - .3) nextT = now() + .05;
    while (nextT < now() + .13) { if (mode) playStep(nextT, step); nextT += 60 / bpm / 4; if (++step > 15) { step = 0; bar++; } }
  }
  document.addEventListener('visibilitychange', () => { if (ac) { if (document.hidden) { ac.suspend().catch(() => {}); if (hush) hush.pause(); } else { ac.resume().catch(() => {}); unmute(); } } });

  const safe = f => (...a) => { if (!ac || ac.state !== 'running' || sndQuiet()) return; try { f(...a); } catch (e) { /* звук не критичний */ } };
  const VOX = { sly: [150, 40, 'square'], evil: [118, 60, 'sawtooth'], shock: [260, 90, 'square'], clap: [205, 80, 'square'], bored: [105, 12, 'triangle'], hell: [78, 26, 'sawtooth'], sad: [120, 20, 'triangle'] };
  return {
    init, decode: b => ac ? new Promise((r, j) => { const p = ac.decodeAudioData(b, r, j); if (p && p.catch) p.catch(j); }) : null, voiceNode(buf) { if (!ac || ac.state !== 'running') return null; const n = ac.createBufferSource(); n.buffer = buf; n.connect(an); return n; }, voiceLevel() { an.getByteTimeDomainData(anBuf); let m = 0; for (const x of anBuf) m = Math.max(m, Math.abs(x - 128)); return Math.min(1, m / 58); },
    get muted() { return muted; }, beats, get time() { return ac ? ac.currentTime : 0; }, get on() { return !!ac && ac.state === 'running' && stuck < 2; },
    toggle() { muted = !muted; store.set('mute', muted); init(); if (master) master.gain.setTargetAtTime(muted ? 0 : .85, now(), .03); if (muted) { if (hush) hush.pause(); } return muted; },
    music(m) { if (m === mode) return; mode = m; bar = 0; step = 0; bpm = { lobby: 108, win: 122, think: 112, hell: 128, calm: 96 }[m] || 108; if (ac) nextT = now() + .06; },
    tempo(b) { bpm = b; }, duck(on) { if (ac) music.gain.setTargetAtTime(on ? .13 : .42, now(), .1); },
    blip: safe((emo, ch) => { const [f, r, type] = VOX[emo] || VOX.sly, t = now(), p = f * (1 + ((ch.charCodeAt(0) * 7) % 11) / 22) + rnd(0, r); tone(p * 2, t, .065, { type, v: .085, to: p * rnd(1.6, 2.3), lp: 2400 }); }),
    click: safe(() => { const t = now(); tone(520, t, .07, { v: .2, to: 900 }); noise(t, .02, { v: .12, f: 4000 }); }),
    hover: safe(() => tone(1300, now(), .03, { v: .03 })),
    tick: safe(n => { const t = now(); tone(900 + (5 - n) * 130, t, .09, { type: 'square', v: .13 }); }),
    lock: safe(() => { const t = now(); tone(330, t, .1, { type: 'square', v: .12 }); tone(660, t + .07, .16, { type: 'square', v: .12 }); }),
    whoosh: safe(() => noise(now(), .4, { v: .32, f: 350, to: 3200, q: 1.3, a: .12 })),
    curtain: safe(() => noise(now(), .75, { v: .26, f: 260, to: 900, q: .8, a: .25 })),
    drum: safe(d => { const t = now(); for (let x = 0, i = 0; x < d; i++) { const k = x / d, g = .05 + k * .2; noise(t + x, .06, { v: g, f: 1500 + k * 700, q: .7 }); tone(185, t + x, .05, { v: g * .7 }); x += .062 - k * .024; } noise(t + d, .9, { v: .28, f: 6500, type: 'highpass' }); tone(120, t + d, .35, { type: 'sine', v: .6, to: 40 }); }),
    right: safe(() => { const t = now(); [64, 67, 71, 76, 79, 83].forEach((m, i) => { tone(mtof(m), t + i * .065, .5, { v: .2 }); tone(mtof(m + 12), t + i * .065, .3, { type: 'sine', v: .09 }); }); noise(t + .3, .7, { v: .08, f: 8000, type: 'highpass' }); }),
    wah: safe(() => { const t = now(); [58, 57, 56, 55].forEach((m, i) => { const o = tone(mtof(m), t + i * .3, i === 3 ? .95 : .3, { type: 'sawtooth', v: .2, lp: 1100, q: 5 }); if (i === 3) for (let k = 0; k < 9; k++) o.frequency.linearRampToValueAtTime(mtof(m) * (k % 2 ? 1.04 : .965), t + .9 + k * .1); }); }),
    zap: safe(() => { const t = now(); noise(t, .35, { v: .5, f: 5000, to: 500, q: .5 }); tone(1900, t, .25, { type: 'sawtooth', v: .16, to: 60 }); tone(70, t + .05, .5, { type: 'sine', v: .5, to: 30 }); }),
    thud: safe(() => { const t = now(); tone(130, t, .4, { type: 'sine', v: .85, to: 32 }); noise(t, .12, { v: .4, f: 500 }); tone(1750, t + .01, .4, { v: .07 }); tone(2390, t + .01, .3, { v: .05 }); }),
    splat: safe(() => { const t = now(); noise(t, .24, { v: .55, f: 900, to: 180, q: 2 }); tone(330, t, .2, { type: 'sine', v: .4, to: 70 }); for (let i = 0; i < 5; i++) tone(rnd(200, 520), t + .12 + i * .07, .06, { type: 'sine', v: .13, to: rnd(500, 900) }); }),
    drill: safe(() => { const t = now(); for (let i = 0; i < 14; i++) { noise(t + i * .045, .035, { v: .2, f: 1100, q: 2 }); tone(92, t + i * .045, .035, { type: 'sawtooth', v: .13 }); } }),
    rub: safe(() => noise(now(), .07, { v: .09, f: rnd(700, 1500), q: 4 })),
    boing: safe(() => { const t = now(); tone(170, t, .28, { type: 'square', v: .09, to: 640 }); }),
    glitch: safe(() => { const t = now(); for (let i = 0; i < 7; i++) tone(rnd(120, 2400), t + i * .032, .03, { type: 'square', v: .07 }); }),
    flip: safe(() => { const t = now(); tone(700, t, .5, { v: .22, to: 140 }); tone(140, t + .25, .4, { v: .16, to: 620 }); }),
    shield: safe(() => { const t = now(); [88, 91, 95, 100, 103].forEach((m, i) => tone(mtof(m), t + i * .035, 1.1, { type: 'sine', v: .12 })); noise(t, .5, { v: .1, f: 7000, type: 'highpass' }); }),
    coin: safe((i = 0) => { const t = now(); tone(1250 + i * 45, t, .07, { type: 'square', v: .07 }); tone(1870 + i * 60, t + .055, .28, { type: 'square', v: .07 }); }),
    crown: safe(() => { const t = now(); [71, 74, 78, 83].forEach((m, i) => tone(mtof(m), t + i * .09, .4, { type: 'square', v: .08 })); }),
    pass: safe(() => tone(rnd(500, 700), now(), .09, { v: .13, to: 1100 })),
    fanfare: safe(() => { const t = now(); [[60, 0, .16], [60, .18, .1], [60, .3, .1], [65, .42, .3], [69, .74, .3], [72, 1.06, .95]].forEach(([m, x, d]) => [0, 4, 7].forEach(k => tone(mtof(m), t + x, d, { type: 'sawtooth', v: .1, lp: 2800, a: .02 }))); noise(t + 1.06, 1.3, { v: .15, f: 6000, type: 'highpass' }); tone(65, t + 1.06, .6, { type: 'sine', v: .6, to: 38 }); }),
    boom: safe(() => { const t = now(); noise(t, .75, { v: .3, f: 900, to: 110, q: .5 }); tone(95, t, .45, { type: 'sine', v: .5, to: 32 }); for (let i = 0; i < 6; i++) noise(t + .18 + Math.random() * .4, .035, { v: .12, f: 5000 }); }),
    rocket: safe(() => tone(420, now(), .55, { type: 'sine', v: .07, to: 1900 })),
    laugh: safe((deep = 0) => { const t = now(); for (let i = 0; i < 7; i++) tone((330 - i * 17) * (deep ? .55 : 1), t + i * .135, .11, { type: 'sawtooth', v: .17, to: (220 - i * 10) * (deep ? .55 : 1), lp: 1700, q: 4 }); }),
    clapS: safe(() => { const t = now(); for (let i = 0; i < 34; i++) noise(t + Math.random() * 1.5, .035, { v: rnd(.05, .17), f: rnd(1000, 2300), q: 1.2 }); }),
    count: safe(n => tone(n ? 440 : 880, now(), n ? .2 : .7, { type: 'square', v: .15 })),
    hellHit: safe(() => { const t = now(); [28, 34, 40, 41].forEach(m => tone(mtof(m + 12), t, 2.2, { type: 'sawtooth', v: .14, lp: 1500 })); tone(60, t, 1.4, { type: 'sine', v: .8, to: 26 }); noise(t, 1.6, { v: .24, f: 300, to: 90, q: .6 }); })
  };
})();

/* ============================================================
   ГОЛОС ЧОРТА: готові записи з теки voice/, підвантажуються за потреби.
   Ім'я файла — хеш тексту, тож змінив репліку — перегенеруй озвучку.
   ============================================================ */
const voiceKey = t => { let h = 2166136261; for (const c of new TextEncoder().encode(t)) { h ^= c; h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
const Voice = (() => {
  if (!store.get('voiceAll', false)) { store.set('voiceAll', true); store.set('voice', true); } // колись радили лишати голос на одному телефоні, тепер говорять усі
  let on = store.get('voice', true), cur = null, busy = 0; const raw = new Map(), ready = new Map(), queue = [], sleep = ms => new Promise(r => setTimeout(r, ms));
  /* файл пробуємо взяти чотири рази: на слабкому інтернеті одна невдача не лишає Чорта німим */
  async function load(k) { for (let i = 0; i < 4; i++) { const c = new AbortController(), t = setTimeout(() => c.abort(), 9000); try { const r = await fetch('voice/' + k + '.mp3', { signal: c.signal }); if (r.ok) return await r.arrayBuffer(); if (r.status === 404) return null; } catch (e) { /* ще раз */ } finally { clearTimeout(t); } await sleep(300 * 2 ** i); } raw.delete(k); return null; }
  function pump() { while (busy < 4 && queue.length) { const j = queue.shift(); if (j.go) continue; run(j); } }
  function run(j) { j.go = true; busy++; load(j.k).then(b => { busy--; j.ok(b); pump(); }); }
  function file(k, now) { let j = raw.get(k); if (!j) { j = { k, go: false }; j.p = new Promise(r => { j.ok = r; }); raw.set(k, j); if (raw.size > 420) raw.delete(raw.keys().next().value); if (!now) queue.push(j); } if (now && !j.go) run(j); else pump(); return j.p; }
  const usable = () => on && location.protocol.startsWith('http');
  const get = async (t, now) => { if (!usable() || Snd.muted) return null; const k = voiceKey(t); if (ready.has(k)) return ready.get(k); const b = await file(k, now); if (!b) return null; try { const a = await Snd.decode(b.slice(0)); if (!a) return null; ready.set(k, a); if (ready.size > 12) ready.delete(ready.keys().next().value); return a; } catch (e) { return null; } };
  const stop = () => { if (cur) { const c = cur; cur = null; try { c.src.onended = null; c.src.stop(); } catch (e) { /* уже скінчився */ } Snd.duck(false); c.done(); } };
  return {
    get on() { return on; }, get, stop, get playing() { return !!cur; }, preload(list, now) { if (usable()) list.forEach(t => file(voiceKey(t), now)); },
    toggle() { on = !on; store.set('voice', on); if (!on) stop(); return on; },
    play(buf, rate = 1) { stop(); const n = Snd.voiceNode(buf); if (!n) return Promise.resolve(); return new Promise(done => { n.playbackRate.value = rate; cur = { src: n, done }; Snd.duck(true); n.onended = () => { if (cur && cur.src === n) { cur = null; Snd.duck(false); } done(); }; n.start(); setTimeout(done, buf.duration * 1000 + 700); }); },
    level: () => cur ? Snd.voiceLevel() : 0
  };
})();
