/* ============================================================
   ОНЛАЙН: кімнати за кодом
   GitHub Pages лише роздає файли, тому повідомлення між телефонами
   носить безкоштовний публічний MQTT-брокер (через WebSocket).

   Як це працює. Один телефон — власник кімнати. Він збирає ходи,
   вирішує все випадкове й дописує рішення в журнал. Решта телефонів
   грають той самий сценарій за цим журналом, тому очки всюди однакові.
   Хто випав, отримує журнал ще раз і наздоганяє гру.

   Щоб усі йшли в ногу, телефони звіряють годинники з власником
   (tp/tq), а кожен запис журналу має час «a», коли його відкрити.
   sync() — точка збору: хто дійшов першим, чекає на решту.

   Власник зник на 20 с — кімнату підхоплює наступний гравець (take):
   журнал є в кожного, тож гра йде далі з того самого місця. Номер
   власника (ep) росте; старий, повернувшись, бачить більший номер і
   стає звичайним гравцем (demote).
   ============================================================ */
/* Незакінчена гра лежить у localStorage (chort.last), а її адреса — ще й
   в акаунті (chort.live): з меню можна повернутись, навіть закривши сторінку.
   ============================================================ */
/* ---------- підписи: канал публічний, тож кожне повідомлення підписане ключем телефону ----------
   Номер гравця (pid) — це відбиток його ключа. Назватись чужим номером, вигнати когось чи закрити
   кімнату від імені власника не вийде: без ключа підпис не зійдеться, і повідомлення викинуть. */
const Sig = (() => {
  const sub = self.crypto && crypto.subtle, A = { name: 'ECDSA', namedCurve: 'P-256' }, H = { name: 'ECDSA', hash: 'SHA-256' }, te = new TextEncoder(), known = new Map();
  const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))), un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), url = s => un(s.replace(/-/g, '+').replace(/_/g, '/'));
  const idOf = async raw => [...new Uint8Array(await sub.digest('SHA-256', raw))].slice(0, 10).map(x => x.toString(16).padStart(2, '0')).join('');
  const okKey = k => !!k && typeof k === 'object' && ['x', 'y', 'd'].every(i => /^[\w-]{43}$/.test(k[i]));
  return {
    okKey,
    async make() { const k = await sub.generateKey(A, true, ['sign', 'verify']), j = await sub.exportKey('jwk', k.privateKey); return { key: { x: j.x, y: j.y, d: j.d }, pid: await idOf(await sub.exportKey('raw', k.publicKey)) }; },
    async load(k) { return { k: await sub.importKey('jwk', { kty: 'EC', crv: 'P-256', x: k.x, y: k.y, d: k.d }, A, false, ['sign']), pub: b64([4, ...url(k.x), ...url(k.y)]) }; },
    sign: async (s, topic, p) => ({ p, k: s.pub, s: b64(await sub.sign(H, s.k, te.encode(topic + '\n' + p))) }),
    /* { m — повідомлення, by — чий ключ його підписав } або null */
    async open(topic, e) {
      if (!e || typeof e.p !== 'string' || typeof e.k !== 'string' || typeof e.s !== 'string' || e.k.length > 100 || e.s.length > 100) return null;
      try { let w = known.get(e.k); if (!w) { const raw = un(e.k); w = { k: await sub.importKey('raw', raw, A, false, ['verify']), id: await idOf(raw) }; if (known.size > 80) known.clear(); known.set(e.k, w); } if (!await sub.verify(H, w.k, un(e.s), te.encode(topic + '\n' + e.p))) return null; const m = JSON.parse(e.p); return m && typeof m === 'object' ? { m, by: w.id } : null; } catch (x) { return null; }
    }
  };
})();
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];

/* ---------- найменший потрібний клієнт MQTT 3.1.1 (QoS 0) ---------- */
function Mqtt(url, topic, onMsg, onDrop) {
  const enc = new TextEncoder(), dec = new TextDecoder(); let ws, buf = new Uint8Array(0), up = false, dead = false, ping, heard = Date.now();
  const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  const packet = (head, body) => { const len = []; let n = body.length; do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; len.push(d); } while (n); const out = new Uint8Array(1 + len.length + body.length); out[0] = head; out.set(len, 1); out.set(body, 1 + len.length); return out; };
  const kill = () => { if (dead) return; dead = true; up = false; clearInterval(ping); try { ws.close(1000, 'bye'); } catch (e) { /* вже закрито */ } onDrop && onDrop(); };
  const ready = new Promise((ok, no) => {
    const late = setTimeout(() => { no(new Error('timeout')); kill(); }, 8000);
    try { ws = new WebSocket(url, 'mqtt'); } catch (e) { clearTimeout(late); dead = true; return no(e); }
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 30, ...str('chort' + Math.random().toString(36).slice(2, 14))]));
    ws.onclose = ws.onerror = () => { clearTimeout(late); no(new Error('closed')); kill(); };
    ws.onmessage = e => {
      heard = Date.now(); const add = new Uint8Array(e.data), all = new Uint8Array(buf.length + add.length); all.set(buf); all.set(add, buf.length); buf = all;
      while (buf.length > 1) {
        let len = 0, m = 1, i = 1, b; do { if (i >= buf.length) return; b = buf[i++]; len += (b & 127) * m; m *= 128; } while (b & 128 && i < 6); if (buf.length < i + len) return;
        if (len > 4e5) return kill(); // надто великий пакет: це не наша гра
        const type = buf[0] >> 4, body = buf.slice(i, i + len); buf = buf.slice(i + len);
        if (type === 2) { if (body[1]) { clearTimeout(late); no(new Error('refused')); return kill(); } ws.send(packet(0x82, [0, 1, ...str(topic), 0])); }
        else if (type === 9) { clearTimeout(late); up = true; ping = setInterval(() => { if (Date.now() - heard > 24000) return kill(); try { ws.send(new Uint8Array([0xC0, 0])); } catch (x) { kill(); } }, 9000); ok(); }
        else if (type === 3) { const tl = body[0] << 8 | body[1]; let msg; try { msg = JSON.parse(dec.decode(body.slice(2 + tl))); } catch (x) { continue; } if (msg && typeof msg === 'object') try { onMsg(msg); } catch (x) { console.warn(x); } }
      }
    };
  });
  const head = str(topic);
  return { ready, get up() { return up && ws.readyState === 1; }, get dead() { return dead; }, get idle() { return Date.now() - heard; }, send(o) { if (!up || ws.readyState !== 1) return false; const b = enc.encode(JSON.stringify(o)), out = new Uint8Array(head.length + b.length); out.set(head); out.set(b, head.length); ws.send(packet(0x30, out)); return true; }, drop: kill, close() { onDrop = null; kill(); } };
}

const Net = (() => {
  const TOPIC = 'chort-yoho-zna/v17/', FRESH = 9000, GONE = 45000, TAKE = 20000, uid = () => Math.random().toString(36).slice(2, 10);
  const S = { on: false }; let mq = null, timers = [], tries = 0, waiters = new Map(), pend = null, lock = null, ses = 0;
  const ui = {}; // onRoom, onStart, onLobby, onKick, onInput, onState — ставить game.js
  const str = (v, n) => String(v ?? '').slice(0, n), okId = v => /^[a-z0-9]{1,20}$/i.test(v) ? v : '', okPlayer = p => p && typeof p === 'object' ? { pid: okId(str(p.pid, 20)), name: str(p.name, 20).trim() || 'Безіменний', av: okAv(p.av) || 'imp', color: COLORS.includes(p.color) ? p.color : COLORS[0], human: !!p.human, h: okHouse(str(p.h, 12)), skill: clamp(+p.skill || .5, 0, 1), t: p.t === 0 || p.t === 1 ? p.t : null } : null;
  const okCfg = c => ({ rounds: [3, 4, 5, 8].includes(+c?.rounds) ? +c.rounds : 5, qn: clamp(c?.qn | 0, 1, 3), sec: [15, 20, 30].includes(+c?.sec) ? +c.sec : 15, lv: clamp(c?.lv | 0, 0, 4), tm: [2, 3].includes(+c?.tm) ? +c.tm : 0 });
  const cap = () => S.cfg.tm ? S.cfg.tm * 2 : 8;
  function balance() { const n = S.cfg.tm; if (!S.host || !n) return; while (S.ps.length > n * 2) { const i = S.ps.map(p => p.human).lastIndexOf(false); if (i < 0) break; S.ps.splice(i, 1); } const c = [0, 0]; S.ps.forEach(p => { if (p.t == null || c[p.t] >= n) p.t = c[0] <= c[1] && c[0] < n ? 0 : 1; c[p.t]++; }); }
  /* перейти в іншу команду: на вільне місце, замість бота або (власник) помінявши когось місцями */
  function side(p, any) { if (!p || !S.cfg.tm) return false; const T = S.ps.filter(x => x.t === 1 - p.t); if (T.length >= S.cfg.tm) { const o = T.find(x => !x.human) || (any && T[T.length - 1]); if (!o) return false; o.t = p.t; } p.t = 1 - p.t; changed(); return true; }
  const save = () => { if (!S.on || S.recover) return; const d = { code: S.code, host: S.host, hostPid: S.hostPid, pid: S.pid, gid: S.gid, st: S.st, log: S.log, ps: S.ps, cfg: S.cfg, me: S.me, help: S.help, ep: S.ep, off: S.off, key: S.key, al: S.al, at: Date.now() }; try { sessionStorage.setItem('chort.net', JSON.stringify(d)); } catch (e) { /* ок */ } if (S.st === 'game' && S.started && !S.fin) store.set('last', d); };
  /* підписати й відправити; черга береже порядок. q — лічильник, щоб старе повідомлення не можна було прислати вдруге */
  let outQ = Promise.resolve(), inQ = Promise.resolve(), signer = null, load = 0, loadT = 0;
  const send = o => { if (!mq || !signer) return; const m = mq, g = signer, tp = TOPIC + S.code, p = JSON.stringify({ ...o, f: S.pid, u: S.u, q: ++S.q }); outQ = outQ.then(async () => m.send(await Sig.sign(await g, tp, p))).catch(() => {}); };
  /* вхідні: спершу підпис, потім решта. Без підпису приймаємо лише «тук-тук», чи жива кімната */
  function recv(e) {
    const my = ses, t = Date.now(), tp = TOPIC + S.code; if (t - loadT > 1000) { loadT = t; load = 0; } if (++load > 500) return;
    if (e.t === 'knock') { if (S.on && S.host && t - (S.kn || 0) > 300) { S.kn = t; beat(); } return; }
    inQ = inQ.then(async () => { const x = await Sig.open(tp, e); if (x && my === ses) got(x.m, x.by); }).catch(x => console.warn(x));
  }
  const fresher = m => { const h = S.nq[m.f] ||= {}, u = +m.u || 0, q = +m.q || 0; if (!(q > (h[u] || 0))) return false; h[u] = q; const L = Object.keys(h); if (L.length > 8) delete h[Math.min(...L.map(Number))]; return true; };
  const okAl = o => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => okId(k) && typeof v === 'string' && okId(v)).slice(0, 16));
  /* Чи має право інший гравець вести кімнату: лише хтось із гравців і лише коли власник справді мовчав.
     Власник, у якого зв'язок не рвався, кімнату не віддає. */
  const rightful = m => { const t = Date.now(); if ((m.ep | 0) > S.ep + 1000 || (S.ps.length && !S.ps.some(p => p.human && p.pid === m.f))) return false; return S.host || S.hostPid === S.pid ? t - S.gap < 60000 : t - S.real > 11000 || t - S.swap < 10000; };
  /* ---------- спільний годинник: беремо замір із найшвидшою відповіддю ---------- */
  let clk = [], clkOf = 0; const best = () => clk.reduce((a, x) => !a || x.r < a.r ? x : a, null), timed = () => S.host || clk.length > 0, now = () => Date.now() + (S.host || !clk.length ? S.off : best().o);
  const tick = () => { if (S.on && !S.host) send({ t: 'tp', a: Date.now() }); };
  /* запас, щоб запис устиг долетіти до найповільнішого телефону */
  const lead = () => { const l = S.ps.filter(p => p.human && p.pid !== S.pid && present(p.pid)).map(p => S.lat[p.pid] || 300); return l.length ? clamp(Math.max(...l) / 2 + 120, 180, 900) : 0; };
  const state = t => ui.onState && ui.onState(t);
  const beat = () => { if (!S.on) return; if (S.recover) return need(); tick(); if (S.host) send({ t: 'hb', ep: S.ep, gid: S.gid, n: S.log.length, st: S.st, ps: S.ps, cfg: S.cfg, al: S.al }); else if (S.joined) send({ t: 'pb', gid: S.gid, r: clk.length ? best().r : 0 }); else send({ t: 'hello', me: S.me }); };
  const present = pid => pid === S.pid || Date.now() - (S.seen[pid] || 0) < FRESH;

  const newer = m => (m.ep | 0) > S.ep || ((m.ep | 0) === S.ep && S.ep > 0 && m.f < S.hostPid), nameOf = pid => (S.ps.find(p => p.pid === pid) || {}).name || 'Інший гравець';
  /* підхопити кімнату: спершу зібрати в інших усе, що встиг записати старий власник */
  function take() {
    const my = ses, old = S.hostPid, off = clk.length ? best().o : S.off; S.ep++; S.hostPid = S.pid; S.recover = true; S.heard = S.gap = S.swap = Date.now(); state('Підхоплюю кімнату…'); const call = () => { send({ t: 'nh', ep: S.ep }); if (S.st === 'game') need(); }; call(); setTimeout(() => my === ses && S.recover && call(), 700);
    setTimeout(() => { if (my !== ses || S.hostPid !== S.pid) return;
      S.off = off; S.host = true; S.recover = S.quiet = false; S.moved = Date.now(); S.slow = {}; S.box = {}; S.seen[old] = Math.min(S.seen[old] || 0, Date.now() - FRESH); if (S.st === 'lobby') S.ps = S.ps.filter(p => p.pid !== old); const i = S.ps.findIndex(p => p.pid === S.pid); if (i > 0) S.ps.unshift(S.ps.splice(i, 1)[0]);
      if (pend && !S.log[pend.k]) S.box[pend.k] = { [S.pid]: { v: pend.v } }; pend = null; state(''); flush(); for (const [k, w] of [...waiters]) { waiters.delete(k); w(); } save(); beat(); ui.onHost && ui.onHost(nameOf(S.pid), true);
    }, 1500);
  }
  /* кімнату вже веде хтось інший: далі я звичайний гравець, гру беру з його журналу */
  function demote(m) { const d = { code: S.code, host: false, hostPid: m.f, ep: m.ep | 0, pid: S.pid, gid: S.gid, st: S.st, log: [], ps: S.ps, cfg: S.cfg, me: S.me || S.ps.find(p => p.pid === S.pid), help: S.help, key: S.key, al: S.al, at: Date.now() }; leave(true, true); ui.onDemote && ui.onDemote(d.st); api.resume(d); setTimeout(() => toast(`Кімнату тепер веде ${nameOf(d.hostPid)}`), 400); }

  async function connect() { // S.code[0] — номер брокера
    const my = ses; mq = Mqtt(BROKERS[S.code[0] - 1], TOPIC + S.code, m => my === ses && recv(m), () => { if (my !== ses || !S.on) return; state('Зв’язок обірвався. Відновлюю…'); setTimeout(() => my === ses && again(), Math.min(6000, 400 * 2 ** tries++)); });
    await mq.ready;
  }
  function again() { if (!S.on || (mq && !mq.dead)) return; const my = ses; connect().then(() => { if (my !== ses) return; tries = 0; S.gap = S.echo = Date.now(); state(''); beat(); [300, 700, 1200].forEach(t => setTimeout(tick, t)); if (pend) send(pend); if (!S.host && S.st === 'game') need(); }).catch(() => {}); }
  const need = () => send({ t: 'need', gid: S.gid, from: have() });
  const have = () => { let i = 0; while (S.log[i]) i++; return i; };
  function begin(back) { // back — повернувся в кімнату: поки мене не було, її могли підхопити
    S.on = true; S.gap = back ? Date.now() : 0; S.echo = S.tk = Date.now(); tries = 0; [300, 700, 1200].forEach(t => setTimeout(tick, t)); timers.push(setInterval(beat, 2500), setInterval(() => {
      const t = Date.now(); if (t - S.echo > 9000 || t - S.tk > 6000) S.gap = t; S.tk = t; // зв'язок рвався або телефон спав: кімнату могли підхопити чесно
      if (pend) send(pend); // хід повторюємо, доки власник його не врахує
      if (S.host) { if (S.st === 'lobby') { const n = S.ps.length; S.ps = S.ps.filter(p => !p.human || p.pid === S.pid || Date.now() - (S.seen[p.pid] || 0) < GONE); if (n !== S.ps.length) changed(); } }
      else if (S.recover) return;
      else { const q = Date.now() - S.heard; S.quiet = q > 11000;
        if (q > TAKE && S.joined && !document.hidden && mq && mq.up && mq.idle < 7000 && (S.st === 'lobby' || (S.started && S.log[0]))) { const k = S.ps.filter(p => p.human && p.pid !== S.hostPid && present(p.pid)).findIndex(p => p.pid === S.pid); if (k >= 0 && q > TAKE + k * 6000) return take(); } if (q > 22000 && Date.now() - (S.redo || 0) > 20000 && mq && mq.up) { S.redo = Date.now(); mq.drop(); } // з'єднання ніби є, а тиша: перепідключаємось
        if (S.quiet && mq && mq.up) state(S.joined ? `${S.hostPid ? nameOf(S.hostPid) : 'Власник кімнати'} не на зв’язку. Чекаємо…` : 'Стукаємо в кімнату…'); }
    }, 1500)); awake(); save();
  }
  async function awake() { try { lock = await navigator.wakeLock.request('screen'); } catch (e) { lock = null; } } // щоб екран не гас посеред гри
  const changed = () => { if (S.st === 'lobby') balance(); save(); beat(); ui.onRoom && ui.onRoom(); };

  /* захист від спаму в публічному каналі: не більш як 90 повідомлень за секунду від одного й 240 від усіх */
  let rate = new Map(), rateT = 0, rateN = 0;
  const flood = f => { const t = Date.now(); if (t - rateT > 1000) { rateT = t; rateN = 0; rate = new Map(); } const n = (rate.get(f) || 0) + 1; rate.set(f, n); return ++rateN > 240 || n > 90; };
  function got(m, by) {
    if (typeof m.f !== 'string' || !okId(m.f) || !S.on || (m.f !== by && S.al[by] !== m.f && !(!S.hostPid && m.t === 'hb' && okAl(m.al)[by] === m.f)) || (m.f !== S.hostPid && m.f !== S.pid && flood(m.f))) return; if (m.k != null && !(m.k >= 0 && m.k < 900)) return;
    if (!(m.f in S.seen)) { const L = Object.keys(S.seen); if (L.length > 60) { L.forEach(k => { if (Date.now() - S.seen[k] > 20000 && !S.ps.some(p => p.pid === k)) { delete S.seen[k]; delete S.nq[k]; } }); if (Object.keys(S.seen).length > 60) return; } }
    if (m.f === S.pid) { if (!m.u || m.u === S.u) { S.echo = Date.now(); return; } if (m.u > S.u) { leave(true, true); ui.onYield && ui.onYield(); } else if (m.t !== 'own') send({ t: 'own' }); return; } // та сама людина відкрила гру ще десь: грає новіша вкладка
    if (!fresher(m)) return; S.seen[m.f] = Date.now(); if (m.t === 'bye') S.seen[m.f] = 0;
    if ((m.t === 'hb' || m.t === 'nh') && S.hostPid && m.f !== S.hostPid) {
      if (newer(m)) { if (!rightful(m)) { if (S.host && !S.recover && S.ps.some(p => p.pid === m.f) && (m.ep | 0) <= S.ep + 1000 && Date.now() - (S.kn || 0) > 300) { S.kn = Date.now(); S.ep = (m.ep | 0) + 1; beat(); } return; } if (S.host || S.hostPid === S.pid) return demote(m); S.hostPid = m.f; S.ep = m.ep | 0; S.heard = S.real = S.swap = Date.now(); S.quiet = false; state(''); save(); if (pend) send(pend); ui.onHost && ui.onHost(nameOf(m.f), false); if (m.t === 'nh') return; }
      else { if (S.host && !S.recover) beat(); return; }
    }
    if (m.f === S.hostPid) S.real = m.t === 'bye' ? 0 : Date.now(); if (m.t === 'bye' && m.f === S.hostPid && !S.host && !S.recover) S.heard = Math.min(S.heard, Date.now() - TAKE); // власник вийшов сам: не чекаємо
    if (m.t === 're') { ui.onReact && ui.onReact(m.f, m.e | 0); return; }
    if (m.t === 'dr') { ui.onDraw && ui.onDraw(m.f, m); return; } if (m.t === 'pk') { if (S.host && ui.onSulk && S.ps.some(p => p.pid === m.f)) ui.onSulk(m.v | 0); return; }
    if (m.t === 'need' && !S.host && m.f === S.hostPid && m.gid === S.gid) return give(m.from); // власник повернувся з іншого телефона, без журналу
    if (S.host || S.recover) {
      if (S.recover) { if (m.t === 'log' && m.gid === S.gid && (!S.ps.length || S.ps.some(p => p.pid === m.f))) { S.moved = Date.now(); fill(m); } return; }
      if (m.t === 'tp') return send({ t: 'tq', to: m.f, a: m.a, b: now() }); if (m.t === 'pb' && +m.r > 0) S.lat[m.f] = Math.min(+m.r, 4000);
      if (m.t === 'hello') {
        const p = okPlayer({ ...m.me, pid: m.f, human: true }); if (!p) return; const old = S.ps.find(x => x.pid === m.f); if (old) return beat();
        const lost = S.ps.find(x => x.human && x.name === p.name && !present(x.pid)); if (lost) { S.al[by] = lost.pid; save(); beat(); return send({ t: 'use', to: m.f, pid: lost.pid }); } // повернувся з новою вкладкою
        if (S.st !== 'lobby') return send({ t: 'busy', to: m.f }); if (S.ps.length >= cap()) { const b = S.ps.findLastIndex ? S.ps.findLastIndex(x => !x.human) : -1; if (b < 0) return send({ t: 'full', to: m.f, n: cap() }); S.ps.splice(b, 1); }
        if (S.ps.some(x => x.color === p.color)) p.color = COLORS.find(c => !S.ps.some(x => x.color === c)) || p.color; let n = p.name, i = 2; while (S.ps.some(x => x.name === p.name)) p.name = `${n.slice(0, 17)} ${i++}`; S.ps.push(p); Snd.lock(); changed(); ui.onJoin && ui.onJoin(p);
      } else if (m.t === 'bye' && S.st === 'lobby') { S.ps = S.ps.filter(p => p.pid !== m.f); changed(); } else if (m.t === 'bye') S.seen[m.f] = 0;
      else if (m.t === 'me' && S.st === 'lobby') { const p = okPlayer({ ...m.me, pid: m.f, human: true }), i = S.ps.findIndex(x => x.pid === m.f); if (i > 0 && p) { p.t = S.ps[i].t; S.ps[i] = p; changed(); } }
      else if (m.t === 'side' && S.st === 'lobby') side(S.ps.find(p => p.pid === m.f));
      else if (m.t === 'need' && m.gid === S.gid) give(m.from);
      else if (m.t === 'in' && m.gid === S.gid && S.ps.some(p => p.pid === m.f)) input(m.f, m.k | 0, m.v);
      return;
    }
    if (m.t === 'in' && m.gid === S.gid) { S.far = Math.max(S.far, m.k | 0); (S.box[m.k | 0] ||= {})[m.f] ??= {}; ui.onInput && ui.onInput(m.f, m.k | 0); return; }
    if (S.hostPid && m.f !== S.hostPid) return; if (!['hb', 'log', 'use', 'busy', 'full', 'kick', 'close', 'tq', 'at'].includes(m.t)) return; if (m.to && m.to !== S.pid) return;
    if (!S.hostPid) S.hostPid = m.f; S.heard = Date.now(); if (S.quiet) { S.quiet = false; state(''); }
    if (m.t === 'tq') { const t = Date.now(), r = t - +m.a; if (!(r >= 0 && r < 8000) || !+m.b) return; if (clkOf !== m.u) { clk = []; clkOf = m.u; } clk.push({ r, o: +m.b + r / 2 - t }); if (clk.length > 10) clk.shift(); return; }
    if (m.t === 'at') { if (m.gid === S.gid) S.far = Math.max(S.far, m.k | 0); return; }
    if (m.t === 'hb') {
      S.ep = Math.max(S.ep, m.ep | 0); S.al = okAl(m.al); const ps = (Array.isArray(m.ps) ? m.ps : []).slice(0, 8).map(okPlayer).filter(Boolean), mine = ps.find(p => p.pid === S.pid); S.ps = ps; S.cfg = okCfg(m.cfg);
      if (mine) { if (!S.joined) { S.joined = true; state(''); Snd.lock(); } S.me = { name: mine.name, av: mine.av, color: mine.color, h: mine.h }; } else { S.joined = false; if (m.st === 'lobby') beat(); }
      if (m.st === 'lobby') { const was = S.st; S.st = 'lobby'; S.gid = m.gid; S.log = []; S.fin = false; if (was === 'game') { reset(); ui.onLobby(); } else ui.onRoom && ui.onRoom(); save(); }
      else if (mine) { if (S.gid !== m.gid || S.st !== 'game') { S.gid = m.gid; S.st = 'game'; S.log = []; S.started = S.fin = false; S.help = null; reset(); } if ((m.n | 0) > have()) need(); }
      else ui.onRoom && ui.onRoom();
    } else if (m.t === 'log' && m.gid === S.gid && Array.isArray(m.items)) { fill(m); flush(); save(); }
    else if (m.t === 'use') { if (!okId(m.pid)) return; S.pid = m.pid; S.joined = false; save(); beat(); } else if (m.t === 'busy') { S.note = 'Гра вже йде. Щойно закінчиться, тебе впустять.'; ui.onRoom && ui.onRoom(); } else if (m.t === 'full') { S.note = `Кімната повна: вже ${clamp(m.n | 0, 2, 8)} гравців.`; ui.onRoom && ui.onRoom(); }
    else if (m.t === 'kick' || m.t === 'close') { leave(true); ui.onKick(m.t === 'kick' ? 'Власник кімнати попросив тебе вийти.' : 'Власник закрив кімнату.'); }
  }
  /* ---------- журнал рішень ---------- */
  const give = from => { for (let i = Math.max(0, from | 0); i < S.log.length; i += 12) send({ t: 'log', gid: S.gid, from: i, items: S.log.slice(i, i + 12) }); };
  const fill = m => (Array.isArray(m.items) ? m.items : []).forEach((x, i) => { const k = (m.from | 0) + i; if (k >= 0 && k < 900 && x && !S.log[k]) S.log[k] = { v: x.v, a: +x.a || 0 }; });
  const reset = () => { S.i = 1; S.box = {}; S.far = S.debt = S.last = 0; S.slow = {}; S.cur = -1; pend = null; waiters = new Map(); };
  function flush() { if (!S.started && S.log[0] && S.st === 'game') { S.started = true; reset(); return ui.onStart(S.log[0].v); } for (const [i, w] of [...waiters]) if (S.log[i]) { waiters.delete(i); w(S.log[i].v); } }
  function push(i, v, ms = 0) { const x = S.log[i] = { v, a: ms ? now() + ms : 0 }; send({ t: 'log', gid: S.gid, from: i, items: [x] }); save(); return v; }
  /* відкрити запис рівно тоді, коли його відкривають усі; спізнився — запам’ятати, скільки наздоганяти */
  async function hold(x, tk) { S.last = x.a || 0; S.debt = 0; if (x.a && timed()) { const d = x.a - now(); if (d > 0 && d < 3000) await new Promise(r => setTimeout(r, d)); else if (d < -200) S.debt = Math.min(-d, 8000); } return tk === G.tk ? x.v : new Promise(() => {}); }
  function input(pid, k, v) { if (pid !== S.pid) S.far = Math.max(S.far, k); const b = S.box[k] ||= {}, o = b[pid]; if (o && JSON.stringify(o.v) === JSON.stringify(v)) return; b[pid] = { v }; S.moved = Date.now(); ui.onInput && ui.onInput(pid, k); }
  const result = i => S.log[i] ? Promise.resolve(S.log[i].v) : new Promise(r => waiters.set(i, r));
  async function decide(fn) { const i = S.i++; if (S.log[i]) return S.log[i].v; const tk = G.tk; if (!S.host) { await result(i); if (S.log[i]) return S.log[i].v; } const v = await fn(); if (S.log[i]) return S.log[i].v; return tk === G.tk ? push(i, v) : new Promise(() => {}); }
  /* Зібрати ходи всіх живих гравців. local — мій хід, finish — рішення власника */
  /* змінити свій хід, доки власник не підбив підсумок */
  function put(i, v) { if (S.log[i]) return; if (S.host) input(S.pid, i, v); else { pend = { t: 'in', gid: S.gid, k: i, v }; send(pend); (S.box[i] ||= {})[S.pid] = {}; ui.onInput && ui.onInput(S.pid, i); } }
  async function gather(local, ms, finish, quorum = 0, settle = 0, soft = false) { // quorum — скільки голосів досить, settle — пауза, щоб передумати
    const i = S.i++, tk = G.tk, open = () => { if (S.cur === i) S.cur = -1; return hold(S.log[i], tk); }; if (!soft) S.cur = i; local.then(v => { if (tk !== G.tk || S.log[i]) return; v = v ?? null; if (S.host) input(S.pid, i, v); else { pend = { t: 'in', gid: S.gid, k: i, v }; send(pend); (S.box[i] ||= {})[S.pid] = {}; ui.onInput && ui.onInput(S.pid, i); } });
    if (S.log[i]) return open(); if (!S.host) { await result(i); if (S.log[i]) { if (pend && pend.k <= i) pend = null; return open(); } } // без запису сюди доходить лише той, хто щойно став власником
    const t0 = Date.now(), ids = S.ps.filter(p => p.human).map(p => p.pid); await new Promise(r => { const iv = setInterval(() => { if (tk !== G.tk) return clearInterval(iv); const b = S.box[i] || {}; const n = ids.filter(p => b[p]).length; if ((ids.every(p => b[p] || !present(p) || (soft && S.slow[p] && Date.now() - t0 > 900)) && Date.now() - (S.moved || 0) >= settle) || (quorum && n >= quorum) || Date.now() - t0 > ms) { clearInterval(iv); r(); } }, 70); });
    if (soft) ids.forEach(p => { S.slow[p] = !(S.box[i] || {})[p] && present(p); });
    const got = {}; for (const [p, x] of Object.entries(S.box[i] || {})) if (x.v != null) got[p] = x.v; push(i, finish(got), lead()); return open();
  }
  /* точка збору: усі, хто на зв’язку, рушають далі одночасно */
  function sync(ms = 6000) { if (S.host) send({ t: 'at', gid: S.gid, k: S.i }); return gather(Promise.resolve(1), ms, () => 1, 0, 0, true); }
  /* keep — вийшов посеред гри, але ще може повернутись */
  const heirs = () => S.ps.some(p => p.human && p.pid !== S.pid && present(p.pid));
  function leave(silent, keep) { if (S.on && !keep) store.set('last', null); if (S.on && !silent) send({ t: S.host && !keep ? 'close' : 'bye' }); ses++; const m = mq; mq = null; if (m) setTimeout(() => m.close(), 250); timers.forEach(clearInterval); timers = []; reset(); S.on = S.recover = false; S.note = ''; try { sessionStorage.removeItem('chort.net'); } catch (e) { /* ок */ } if (lock) { lock.release().catch(() => {}); lock = null; } state(''); }
  const fresh = o => { ses++; clk = []; clkOf = 0; Object.assign(S, { q: 0, nq: {}, al: {}, key: null, real: 0, swap: 0, gap: Date.now(), echo: Date.now(), tk: Date.now(), u: Date.now(), ep: 0, off: 0, lat: {}, slow: {}, far: 0, debt: 0, last: 0, cur: -1, fin: false, recover: false, help: null, host: false, hostPid: null, pid: uid(), gid: null, st: 'lobby', log: [], ps: [], cfg: okCfg({}), me: null, seen: {}, joined: false, started: false, heard: Date.now(), quiet: false, note: '', i: 0, box: {} }, o); signer = S.key ? Sig.load(S.key) : null; if (signer) signer.catch(() => {}); };

  document.addEventListener('visibilitychange', () => { if (document.hidden || !S.on) return; awake(); S.heard = S.gap = S.echo = Date.now(); if (mq && mq.up && mq.idle < 20000) { beat(); if (!S.host && S.st === 'game') need(); } else { const m = mq; ses++; mq = null; if (m) m.close(); again(); } });
  addEventListener('online', () => S.on && again());
  const api = {
    S, ui, get heirs() { return heirs(); }, decide, gather, put, react: e => send({ t: 're', e }), draw: o => send({ t: 'dr', ...o }), sulk: v => send({ t: 'pk', v }), leave, present, changed, okCfg, okPlayer,
    sync, now, get t0() { return S.last && timed() ? S.last : now(); },
    get behind() { return S.on ? Math.max(0, have() - S.i) : 0; }, get far() { return S.on ? clamp(S.i / Math.max(1, have()), 0, 1) : 1; },
    get awaited() { return S.on && S.far >= S.i; }, /* решта вже дійшла до наступної точки й чекає на мене */
    hurry(ms) { const c = Math.min(S.debt || 0, ms * .65); if (c > 0) S.debt -= c; return ms - Math.max(0, c); },
    helps(h) { S.help = { ...h }; save(); }, done() { S.fin = true; store.set('last', null); },
    /* чи жива кімната: null — тиша, інакше { st, same } */
    probe(r) { return new Promise(ok => { let m, over = false; const end = v => { if (over) return; over = true; if (m) setTimeout(() => m.close(), 50); ok(v); }, id = 'q' + uid(); m = Mqtt(BROKERS[r.code[0] - 1], TOPIC + r.code, async e => { const y = await Sig.open(TOPIC + r.code, e), x = y && y.m; if (!x) return; if (x.t === 'hb') end({ st: x.st, same: x.gid === r.gid, by: x.f }); else if (x.t === 'pb' && x.gid === r.gid && x.f !== r.pid) setTimeout(end, 1500, { st: 'game', same: true }); }, () => end(null)); m.ready.then(() => m.send({ t: 'knock', f: id })).catch(() => end(null)); setTimeout(end, 8000, null); }); },
    async create(me, cfg) { // пробуємо брокери по черзі, доки один не відповість
      const id = await Sig.make();
      for (let b = 0; b < BROKERS.length; b++) {
        for (let k = 0; k < 3; k++) { fresh({ host: true, code: String(b + 1) + String(Math.random() * 1e4 | 0).padStart(4, '0'), gid: uid(), cfg: okCfg(cfg), ...id }); S.hostPid = S.pid; const my = ses; let busy = false; mq = Mqtt(BROKERS[b], TOPIC + S.code, m => { if (my !== ses) return; if (S.on) recv(m); else if (typeof m.p === 'string') busy = true; }, () => { if (my === ses && S.on) { state('Зв’язок обірвався. Відновлюю…'); setTimeout(() => my === ses && again(), Math.min(6000, 400 * 2 ** tries++)); } }); try { await mq.ready; } catch (e) { break; } if (my !== ses) return false; mq.send({ t: 'knock', f: S.pid }); await new Promise(r => setTimeout(r, 700)); if (my !== ses) return false; if (busy) { mq.close(); continue; } S.ps = [{ ...okPlayer({ ...me, human: true }), pid: S.pid }]; S.me = me; balance(); begin(); beat(); return true; }
      } throw new Error('no broker');
    },
    async join(code, me) { const id = await Sig.make(); fresh({ code, me, ...id }); const my = ses; await connect(); if (my !== ses) return false; begin(); beat(); return true; },
    resume(rec) { let d = rec || null; if (!d) try { d = JSON.parse(sessionStorage.getItem('chort.net')); } catch (e) { d = null; } if (!d || !/^[1-3]\d{4}$/.test(d.code) || Date.now() - d.at > (rec ? 108e5 : 36e5) || !Sig.okKey(d.key)) return false; const { at, ...o } = d; o.al = okAl(o.al); fresh(o); S.log = (o.log || []).map(x => x || undefined); S.joined = !S.host && S.ps.some(p => p.pid === S.pid); S.ps.forEach(p => { S.seen[p.pid] = Date.now(); }); if (S.host && S.st === 'game') { // чи не підхопив кімнату хтось інший? А якщо журналу тут немає — просимо в гравців
        S.recover = true; const t0 = S.moved = Date.now(), my = ses, had = !!S.log[0]; let up = 0; const iv = setInterval(() => { if (my !== ses) return clearInterval(iv); const T = Date.now(), q = T - S.moved; if (mq && mq.up) { up = up || T; mq.send({ t: 'knock' }); } if (S.log[0] && (had ? (up && T - up > 1600) || T - t0 > 9000 : q > 1400)) { clearInterval(iv); S.recover = false; flush(); beat(); } else if (Date.now() - t0 > 15000) { clearInterval(iv); leave(true); ui.onKick('Цієї гри вже немає: усі розійшлись.'); } else if (mq && mq.up) need(); }, 700);
      }
      begin(true); again(); if (S.st === 'game' && !S.recover) flush(); return true; },
    start(players, cfg) { S.st = 'game'; S.gid = uid(); S.log = []; reset(); S.started = true; S.fin = false; S.help = null; push(0, { ps: players, cfg }); beat(); ui.onStart(S.log[0].v); },
    toLobby() { S.st = 'lobby'; S.fin = false; S.gid = uid(); S.log = []; reset(); S.ps = S.ps.filter(p => !p.human || p.pid === S.pid || Date.now() - (S.seen[p.pid] || 0) < GONE); balance(); save(); beat(); ui.onLobby(); },
    side(p, any) { return S.host ? side(p, any) : (send({ t: 'side' }), true); }, get cap() { return cap(); },
    kick(pid) { S.ps = S.ps.filter(p => p.pid !== pid); if (S.seen[pid]) send({ t: 'kick', to: pid }); changed(); }, setMe(me) { S.me = me; if (S.host) { Object.assign(S.ps[0], me); changed(); } else send({ t: 'me', me }); }
  };
  return api;
})();
