/* ============================================================
   ОНЛАЙН: кімнати за кодом
   GitHub Pages лише роздає файли, тому повідомлення між телефонами
   носить безкоштовний публічний MQTT-брокер (через WebSocket).

   Як це працює. Один телефон — власник кімнати. Він збирає ходи,
   вирішує все випадкове й дописує рішення в журнал. Решта телефонів
   грають той самий сценарій за цим журналом, тому очки всюди однакові.
   Хто випав, отримує журнал ще раз і наздоганяє гру.
   ============================================================ */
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
  const TOPIC = 'chort-yoho-zna/v12/', FRESH = 9000, GONE = 45000, uid = () => Math.random().toString(36).slice(2, 10);
  const S = { on: false }; let mq = null, timers = [], tries = 0, waiters = new Map(), pend = null, lock = null, ses = 0;
  const ui = {}; // onRoom, onStart, onLobby, onKick, onInput, onState — ставить game.js
  const str = (v, n) => String(v ?? '').slice(0, n), okPlayer = p => p && typeof p === 'object' ? { pid: str(p.pid, 20), name: str(p.name, 20).trim() || 'Безіменний', av: okAv(p.av) || 'imp', color: COLORS.includes(p.color) ? p.color : COLORS[0], human: !!p.human, h: okHouse(str(p.h, 12)), skill: clamp(+p.skill || .5, 0, 1), t: p.t === 0 || p.t === 1 ? p.t : null } : null;
  const okCfg = c => ({ rounds: [3, 4, 5, 8].includes(+c?.rounds) ? +c.rounds : 5, qn: clamp(c?.qn | 0, 1, 3), sec: [15, 20, 30].includes(+c?.sec) ? +c.sec : 15, lv: clamp(c?.lv | 0, 0, 4), tm: [2, 3].includes(+c?.tm) ? +c.tm : 0 });
  const cap = () => S.cfg.tm ? S.cfg.tm * 2 : 8;
  function balance() { const n = S.cfg.tm; if (!S.host || !n) return; while (S.ps.length > n * 2) { const i = S.ps.map(p => p.human).lastIndexOf(false); if (i < 0) break; S.ps.splice(i, 1); } const c = [0, 0]; S.ps.forEach(p => { if (p.t == null || c[p.t] >= n) p.t = c[0] <= c[1] && c[0] < n ? 0 : 1; c[p.t]++; }); }
  /* перейти в іншу команду: на вільне місце, замість бота або (власник) помінявши когось місцями */
  function side(p, any) { if (!p || !S.cfg.tm) return false; const T = S.ps.filter(x => x.t === 1 - p.t); if (T.length >= S.cfg.tm) { const o = T.find(x => !x.human) || (any && T[T.length - 1]); if (!o) return false; o.t = p.t; } p.t = 1 - p.t; changed(); return true; }
  const save = () => { if (!S.on) return; try { sessionStorage.setItem('chort.net', JSON.stringify({ code: S.code, host: S.host, hostPid: S.hostPid, pid: S.pid, gid: S.gid, st: S.st, log: S.log, ps: S.ps, cfg: S.cfg, me: S.me, at: Date.now() })); } catch (e) { /* ок */ } };
  const send = o => mq && mq.send({ ...o, f: S.pid });
  const state = t => ui.onState && ui.onState(t);
  const beat = () => { if (!S.on) return; if (S.host) send({ t: 'hb', gid: S.gid, n: S.log.length, st: S.st, ps: S.ps, cfg: S.cfg }); else if (S.joined) send({ t: 'pb', gid: S.gid }); else send({ t: 'hello', me: S.me }); };
  const present = pid => pid === S.pid || Date.now() - (S.seen[pid] || 0) < FRESH;

  async function connect() { // S.code[0] — номер брокера
    const my = ses; mq = Mqtt(BROKERS[S.code[0] - 1], TOPIC + S.code, m => my === ses && got(m), () => { if (my !== ses || !S.on) return; state('Зв’язок обірвався. Відновлюю…'); setTimeout(() => my === ses && again(), Math.min(6000, 400 * 2 ** tries++)); });
    await mq.ready;
  }
  function again() { if (!S.on || (mq && !mq.dead)) return; const my = ses; connect().then(() => { if (my !== ses) return; tries = 0; state(''); beat(); if (pend) send(pend); if (!S.host && S.st === 'game') need(); }).catch(() => {}); }
  const need = () => send({ t: 'need', gid: S.gid, from: have() });
  const have = () => { let i = 0; while (S.log[i]) i++; return i; };
  function begin() {
    S.on = true; tries = 0; timers.push(setInterval(beat, 2500), setInterval(() => {
      if (pend) send(pend); // хід повторюємо, доки власник його не врахує
      if (S.host) { if (S.st === 'lobby') { const n = S.ps.length; S.ps = S.ps.filter(p => !p.human || p.pid === S.pid || Date.now() - (S.seen[p.pid] || 0) < GONE); if (n !== S.ps.length) changed(); } }
      else { const q = Date.now() - S.heard; S.quiet = q > 11000; if (q > 22000 && Date.now() - (S.redo || 0) > 20000 && mq && mq.up) { S.redo = Date.now(); mq.drop(); } // з'єднання ніби є, а тиша: перепідключаємось
        if (S.quiet && mq && mq.up) state(S.joined ? `${S.ps[0]?.name || 'Власник кімнати'} не на зв’язку. Чекаємо…` : 'Стукаємо в кімнату…'); }
    }, 1500)); awake(); save();
  }
  async function awake() { try { lock = await navigator.wakeLock.request('screen'); } catch (e) { lock = null; } } // щоб екран не гас посеред гри
  const changed = () => { if (S.st === 'lobby') balance(); save(); beat(); ui.onRoom && ui.onRoom(); };

  function got(m) {
    if (m.f === S.pid || typeof m.f !== 'string' || !S.on) return; S.seen[m.f] = Date.now();
    if (m.t === 're') { ui.onReact && ui.onReact(m.f, m.e | 0); return; }
    if (m.t === 'dr') { ui.onDraw && ui.onDraw(m.f, m); return; } if (m.t === 'pk') { if (S.host && ui.onSulk) ui.onSulk(m.v | 0); return; }
    if (S.host) {
      if (m.t === 'hello') {
        const p = okPlayer({ ...m.me, pid: m.f, human: true }); if (!p) return; const old = S.ps.find(x => x.pid === m.f); if (old) return beat();
        const lost = S.ps.find(x => x.human && x.name === p.name && !present(x.pid)); if (lost) return send({ t: 'use', to: m.f, pid: lost.pid }); // повернувся з новою вкладкою
        if (S.st !== 'lobby') return send({ t: 'busy', to: m.f }); if (S.ps.length >= cap()) { const b = S.ps.findLastIndex ? S.ps.findLastIndex(x => !x.human) : -1; if (b < 0) return send({ t: 'full', to: m.f, n: cap() }); S.ps.splice(b, 1); }
        if (S.ps.some(x => x.color === p.color)) p.color = COLORS.find(c => !S.ps.some(x => x.color === c)) || p.color; let n = p.name, i = 2; while (S.ps.some(x => x.name === p.name)) p.name = `${n.slice(0, 17)} ${i++}`; S.ps.push(p); Snd.lock(); changed(); ui.onJoin && ui.onJoin(p);
      } else if (m.t === 'bye' && S.st === 'lobby') { S.ps = S.ps.filter(p => p.pid !== m.f); changed(); } else if (m.t === 'bye') S.seen[m.f] = 0;
      else if (m.t === 'me' && S.st === 'lobby') { const p = okPlayer({ ...m.me, pid: m.f, human: true }), i = S.ps.findIndex(x => x.pid === m.f); if (i > 0 && p) { p.t = S.ps[i].t; S.ps[i] = p; changed(); } }
      else if (m.t === 'side' && S.st === 'lobby') side(S.ps.find(p => p.pid === m.f));
      else if (m.t === 'need' && m.gid === S.gid) { for (let i = Math.max(0, m.from | 0); i < S.log.length; i += 12) send({ t: 'log', gid: S.gid, from: i, items: S.log.slice(i, i + 12) }); }
      else if (m.t === 'in' && m.gid === S.gid && S.ps.some(p => p.pid === m.f)) input(m.f, m.k | 0, m.v);
      else if (m.t === 'knock') beat();
      return;
    }
    if (m.t === 'in' && m.gid === S.gid) { (S.box[m.k | 0] ||= {})[m.f] ??= {}; ui.onInput && ui.onInput(m.f, m.k | 0); return; }
    if (S.hostPid && m.f !== S.hostPid) return; if (!['hb', 'log', 'use', 'busy', 'full', 'kick', 'close'].includes(m.t)) return; if (m.to && m.to !== S.pid) return;
    if (!S.hostPid) S.hostPid = m.f; S.heard = Date.now(); if (S.quiet) { S.quiet = false; state(''); }
    if (m.t === 'hb') {
      const ps = (Array.isArray(m.ps) ? m.ps : []).slice(0, 8).map(okPlayer).filter(Boolean), mine = ps.find(p => p.pid === S.pid); S.ps = ps; S.cfg = okCfg(m.cfg);
      if (mine) { if (!S.joined) { S.joined = true; state(''); Snd.lock(); } S.me = { name: mine.name, av: mine.av, color: mine.color, h: mine.h }; } else { S.joined = false; if (m.st === 'lobby') beat(); }
      if (m.st === 'lobby') { const was = S.st; S.st = 'lobby'; S.gid = m.gid; S.log = []; if (was === 'game') { reset(); ui.onLobby(); } else ui.onRoom && ui.onRoom(); save(); }
      else if (mine) { if (S.gid !== m.gid || S.st !== 'game') { S.gid = m.gid; S.st = 'game'; S.log = []; S.started = false; reset(); } if ((m.n | 0) > have()) need(); }
      else ui.onRoom && ui.onRoom();
    } else if (m.t === 'log' && m.gid === S.gid && Array.isArray(m.items)) { m.items.forEach((x, i) => { const k = (m.from | 0) + i; if (k < 500 && x && !S.log[k]) S.log[k] = { v: x.v }; }); flush(); save(); }
    else if (m.t === 'use') { S.pid = str(m.pid, 20); S.joined = false; save(); beat(); } else if (m.t === 'busy') { S.note = 'Гра вже йде. Щойно закінчиться, тебе впустять.'; ui.onRoom && ui.onRoom(); } else if (m.t === 'full') { S.note = `Кімната повна: вже ${clamp(m.n | 0, 2, 8)} гравців.`; ui.onRoom && ui.onRoom(); }
    else if (m.t === 'kick' || m.t === 'close') { leave(true); ui.onKick(m.t === 'kick' ? 'Власник кімнати попросив тебе вийти.' : 'Власник закрив кімнату.'); }
  }
  /* ---------- журнал рішень ---------- */
  const reset = () => { S.i = 1; S.box = {}; pend = null; waiters = new Map(); };
  function flush() { if (!S.started && S.log[0] && S.st === 'game') { S.started = true; reset(); return ui.onStart(S.log[0].v); } for (const [i, w] of [...waiters]) if (S.log[i]) { waiters.delete(i); w(S.log[i].v); } }
  function push(i, v) { S.log[i] = { v }; send({ t: 'log', gid: S.gid, from: i, items: [{ v }] }); save(); return v; }
  function input(pid, k, v) { const b = S.box[k] ||= {}, o = b[pid]; if (o && JSON.stringify(o.v) === JSON.stringify(v)) return; b[pid] = { v }; S.moved = Date.now(); ui.onInput && ui.onInput(pid, k); }
  const result = i => S.log[i] ? Promise.resolve(S.log[i].v) : new Promise(r => waiters.set(i, r));
  async function decide(fn) { const i = S.i++; if (S.log[i]) return S.log[i].v; if (!S.host) return result(i); const tk = G.tk, v = await fn(); return tk === G.tk ? push(i, v) : new Promise(() => {}); }
  /* Зібрати ходи всіх живих гравців. local — мій хід, finish — рішення власника */
  /* змінити свій хід, доки власник не підбив підсумок */
  function put(i, v) { if (S.log[i]) return; if (S.host) input(S.pid, i, v); else { pend = { t: 'in', gid: S.gid, k: i, v }; send(pend); (S.box[i] ||= {})[S.pid] = {}; ui.onInput && ui.onInput(S.pid, i); } }
  async function gather(local, ms, finish, quorum = 0, settle = 0) { // quorum — скільки голосів досить, settle — пауза, щоб передумати
    const i = S.i++, tk = G.tk; S.cur = i; local.then(v => { if (tk !== G.tk || S.log[i]) return; v = v ?? null; if (S.host) input(S.pid, i, v); else { pend = { t: 'in', gid: S.gid, k: i, v }; send(pend); (S.box[i] ||= {})[S.pid] = {}; ui.onInput && ui.onInput(S.pid, i); } });
    if (S.log[i]) return S.log[i].v; if (!S.host) { const v = await result(i); if (pend && pend.k <= i) pend = null; return v; }
    const t0 = Date.now(), ids = S.ps.filter(p => p.human).map(p => p.pid); await new Promise(r => { const iv = setInterval(() => { if (tk !== G.tk) return clearInterval(iv); const b = S.box[i] || {}; const n = ids.filter(p => b[p]).length; if ((ids.every(p => b[p] || !present(p)) && Date.now() - (S.moved || 0) >= settle) || (quorum && n >= quorum) || Date.now() - t0 > ms) { clearInterval(iv); r(); } }, 200); });
    const got = {}; for (const [p, x] of Object.entries(S.box[i] || {})) if (x.v != null) got[p] = x.v; return push(i, finish(got));
  }
  function leave(silent) { if (S.on && !silent) send({ t: S.host ? 'close' : 'bye' }); ses++; const m = mq; mq = null; if (m) setTimeout(() => m.close(), 250); timers.forEach(clearInterval); timers = []; reset(); S.on = false; S.note = ''; try { sessionStorage.removeItem('chort.net'); } catch (e) { /* ок */ } if (lock) { lock.release().catch(() => {}); lock = null; } state(''); }
  const fresh = o => { ses++; Object.assign(S, { host: false, hostPid: null, pid: uid(), gid: null, st: 'lobby', log: [], ps: [], cfg: okCfg({}), me: null, seen: {}, joined: false, started: false, heard: Date.now(), quiet: false, note: '', i: 0, box: {} }, o); };

  document.addEventListener('visibilitychange', () => { if (document.hidden || !S.on) return; awake(); S.heard = Date.now(); if (mq && mq.up && mq.idle < 20000) { beat(); if (!S.host && S.st === 'game') need(); } else { const m = mq; ses++; mq = null; if (m) m.close(); again(); } });
  addEventListener('online', () => S.on && again());
  return {
    S, ui, decide, gather, put, react: e => send({ t: 're', e }), draw: o => send({ t: 'dr', ...o }), sulk: v => send({ t: 'pk', v }), leave, present, changed, okCfg, okPlayer,
    get behind() { return S.on ? Math.max(0, have() - S.i) : 0; },
    async create(me, cfg) { // пробуємо брокери по черзі, доки один не відповість
      for (let b = 0; b < BROKERS.length; b++) {
        for (let k = 0; k < 3; k++) { fresh({ host: true, code: String(b + 1) + String(Math.random() * 1e4 | 0).padStart(4, '0'), gid: uid(), cfg: okCfg(cfg) }); S.hostPid = S.pid; const my = ses; let busy = false; const test = got; mq = Mqtt(BROKERS[b], TOPIC + S.code, m => { if (my !== ses) return; if (S.on) test(m); else if (m.t === 'hb') busy = true; }, () => { if (my === ses && S.on) { state('Зв’язок обірвався. Відновлюю…'); setTimeout(() => my === ses && again(), Math.min(6000, 400 * 2 ** tries++)); } }); try { await mq.ready; } catch (e) { break; } if (my !== ses) return false; mq.send({ t: 'knock', f: S.pid }); await new Promise(r => setTimeout(r, 700)); if (my !== ses) return false; if (busy) { mq.close(); continue; } S.ps = [{ ...okPlayer({ ...me, human: true }), pid: S.pid }]; S.me = me; balance(); begin(); beat(); return true; }
      } throw new Error('no broker');
    },
    async join(code, me) { fresh({ code, me }); const my = ses; await connect(); if (my !== ses) return false; begin(); beat(); return true; },
    resume() { let d = null; try { d = JSON.parse(sessionStorage.getItem('chort.net')); } catch (e) { d = null; } if (!d || !/^[1-3]\d{4}$/.test(d.code) || Date.now() - d.at > 36e5) return false; const { at, ...o } = d; fresh(o); S.log = (o.log || []).map(x => x || undefined); S.joined = !S.host && S.ps.some(p => p.pid === S.pid); S.ps.forEach(p => { S.seen[p.pid] = Date.now(); }); begin(); again(); if (S.st === 'game') flush(); return true; },
    start(players, cfg) { S.st = 'game'; S.gid = uid(); S.log = []; reset(); S.started = true; push(0, { ps: players, cfg }); beat(); ui.onStart(S.log[0].v); },
    toLobby() { S.st = 'lobby'; S.gid = uid(); S.log = []; reset(); S.ps = S.ps.filter(p => !p.human || p.pid === S.pid || Date.now() - (S.seen[p.pid] || 0) < GONE); balance(); save(); beat(); ui.onLobby(); },
    side(p, any) { return S.host ? side(p, any) : (send({ t: 'side' }), true); }, get cap() { return cap(); },
    kick(pid) { S.ps = S.ps.filter(p => p.pid !== pid); if (S.seen[pid]) send({ t: 'kick', to: pid }); changed(); }, setMe(me) { S.me = me; if (S.host) { Object.assign(S.ps[0], me); changed(); } else send({ t: 'me', me }); }
  };
})();
