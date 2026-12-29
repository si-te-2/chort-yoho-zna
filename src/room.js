/* ============================================================
   ОНЛАЙН-КІМНАТА: вхід, запрошення, список гравців
   ============================================================ */
const Room = (() => {
  const S = Net.S, L = Lobby.L, pretty = c => 'ЧОРТ-' + c, onClaude = /claude/i.test(location.hostname); let sig = '', busy = false;
  const me = () => { const m = Profile.me() || { name: 'Гість', av: 'imp', color: COLORS[0] }; return { name: m.name, av: m.av, color: m.color, h: Home.code(), human: true }; };
  const keep = p => Profile.save({ name: p.name, av: p.av, color: p.color });
  const link = () => location.protocol.startsWith('http') && !onClaude ? location.origin + location.pathname + '#' + S.code : '';
  const hash = c => { try { history.replaceState(null, '', location.pathname + location.search + (c ? '#' + c : '')); } catch (e) { /* ок */ } };
  const card = (p, id, note) => `<button class="pcard" ${id} style="--c:${p.color}" aria-label="${esc(p.name)}">${av(p.av, p.color)}<b>${esc(p.name)}</b><small>${note}</small></button>`;

  function entry(code = '') {
    resetStage(); Snd.music('lobby'); const m = me(); $('#bHome').style.visibility = '';
    const el = show(`<div class="rint">${code ? `<h2 class="inv">Тебе кличуть у кімнату ${pretty(code)}</h2>` : logo()}<div class="self">${card(m, 'data-me', 'Це ти. Натисни, щоб змінити')}</div>
      <div class="gate"><form id="jf"><label for="code">Код кімнати</label><div class="row c"><span class="pre">ЧОРТ-</span><input id="code" inputmode="numeric" autocomplete="off" maxlength="10" placeholder="00000" value="${code}"><button class="btn cy" type="submit">Увійти</button></div></form>
      ${code ? '' : `<div class="or">або</div>${fmtRow(L.tm)}<button class="btn big pk go" id="mk">Створити кімнату</button>`}</div>${code ? '<button class="btn sm gh" id="bk">Грати на одному екрані</button>' : ''}</div>`, 'entry');
    Host.line(code ? 'invited' : 'online');
    const lock = on => { busy = on; $$('.btn', el).forEach(b => { b.disabled = on; }); }, fail = e => { lock(false); console.info('Онлайн:', e && e.message); Host.line(onClaude ? 'roomClaude' : 'roomFail'); };
    $('[data-me]', el).onclick = () => { Snd.click(); editPlayer(m, () => { keep(m); if (el.isConnected && !busy) { const c = $('#code', el).value; entry(code); $('#code').value = c; } }); };
    if ($('#bk', el)) $('#bk', el).onclick = () => { Snd.click(); hash(''); Net.leave(true); Lobby.open(); };
    $('#code', el).oninput = e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 5); };
    $('#jf', el).onsubmit = async e => { e.preventDefault(); if (busy) return; Snd.init(); Snd.click(); const c = $('#code', el).value; if (!/^[1-3]\d{4}$/.test(c)) return toast('Код — це 5 цифр. Перевір, чи все правильно.'); lock(true); toast('Стукаємо в кімнату…'); try { if (await Net.join(c, m)) { busy = false; hash(c); sig = ''; view(); } } catch (x) { Net.leave(true); fail(x); } };
    $$('.fmt button', el).forEach(b => { b.onclick = () => { Snd.click(); L.tm = +b.dataset.v; store.set('lobby', { ...store.get('lobby', {}), tm: L.tm }); $$('.fmt button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); if (L.tm) Host.line('tmOn'); }; });
    if ($('#mk', el)) $('#mk', el).onclick = async () => { if (busy) return; Snd.init(); Snd.click(); lock(true); toast('Орендую приміщення в пеклі…'); try { if (await Net.create(m, { rounds: L.rounds, qn: L.qn, sec: L.sec, lv: L.lv, tm: L.tm })) { busy = false; hash(S.code); sig = ''; view(); Host.line('room'); } } catch (x) { Net.leave(true); fail(x); } };
  }

  function view() {
    if (G.on || !S.on) return; if (!$('.roomv')) { resetStage(); sig = ''; Snd.music('lobby'); $('#bHome').style.visibility = ''; }
    const host = S.host, off = host ? S.ps.filter(p => p.human && !Net.present(p.pid)).map(p => p.pid) : [], inside = host || (S.joined && S.st === 'lobby'), now = JSON.stringify([S.code, S.ps, S.cfg, off, inside, S.note, S.hostPid]); if (now === sig) return; sig = now; where(pretty(S.code)); const top = screenEl.scrollTop, C = S.cfg, boss = S.ps.find(p => p.pid === S.hostPid);
    const seg = (k, t, v) => `<div class="seg"><span>${t}</span><div>${v.map(x => `<button data-set="${k}" data-v="${x}" aria-pressed="${C[k] === x}">${x === 8 ? 'Усі' : x}</button>`).join('')}</div></div>`;
    const note = p => p.pid === S.pid ? 'Це ти' : p === boss ? 'Власник' : p.human ? (off.includes(p.pid) ? 'Відійшов' : 'У кімнаті') : 'Бот', mt = (S.ps.find(p => p.pid === S.pid) || {}).t;
    const teams = () => `${Team.vs(t => { const T = S.ps.filter(p => p.t === t); return `<div class="tl">${T.map(p => { const mine = p.pid === S.pid, i = S.ps.indexOf(p); return `<div class="tp ${off.includes(p.pid) ? 'gone' : ''}"><button class="tpc" ${mine ? 'data-me' : `data-vis="${i}"`}>${av(p.av, p.color)}<span><b>${esc(p.name)}</b><small>${note(p)}</small></span></button>${host && !mine ? `<div class="tpb"><button data-side="${i}" aria-label="В іншу команду: ${esc(p.name)}">⇄</button><button data-kick="${p.pid || ''}" data-n="${i}" aria-label="Прибрати: ${esc(p.name)}">${ICON.x}</button></div>` : ''}</div>`; }).join('')}${Array.from({ length: Math.max(0, C.tm - T.length) }, () => `<button class="tpe" ${mt !== t ? 'data-go' : host ? `data-bot="${t}"` : 'disabled'}>${mt !== t ? 'Перейти сюди' : host ? `${ICON.plus}Бот` : 'Вільне місце'}</button>`).join('')}</div>`; }, '')}${host || S.ps.filter(p => p.t === 1 - mt && p.human).length < C.tm ? `<div class="row c"><button class="btn sm cy" data-go>Перейти ${TEAMS[mt === 1 ? 0 : 1].to}</button></div>` : ''}<p class="hint">Вільні місця на старті займуть боти.</p>`;
    const el = show(`<div class="codebox"><span>Код кімнати</span><b>${pretty(S.code)}</b><div class="row c"><button class="btn sm cy" id="inv">${ICON.share}Запросити</button><button class="btn sm gh" id="cp">${ICON.copy}Копіювати</button></div></div>
      ${!inside ? `<div class="cap">${S.note || 'Стукаємо в кімнату…'}</div><p class="hint">${S.note ? 'Не закривай сторінку.' : 'Якщо довго тихо, перевір код або попроси власника відкрити гру на екрані.'}</p>` : `
      ${C.tm ? teams() : `<div class="plist">${S.ps.map(p => { const mine = p.pid === S.pid; return `<div class="pw ${off.includes(p.pid) ? 'gone' : ''}">${card(p, mine ? 'data-me' : 'disabled', mine ? 'Це ти. Змінити' : p === boss ? 'Власник кімнати' : p.human ? (off.includes(p.pid) ? 'Відійшов від екрана' : 'У кімнаті') : 'Бот')}${mine ? '' : `<button class="vis" data-vis="${S.ps.indexOf(p)}">${ICON.house}У гості</button>`}${host && !mine ? `<button class="del" data-kick="${p.pid || ''}" data-n="${S.ps.indexOf(p)}" aria-label="Прибрати: ${esc(p.name)}">${ICON.x}</button>` : ''}</div>`; }).join('')}${host && S.ps.length < 8 ? `<button class="add" id="bot">${ICON.plus}Бот</button>` : ''}</div>`}
      ${host ? `<div class="lfoot sticky"><div class="opts0">${fmtRow(C.tm)}${seg('rounds', 'Раундів', [3, 4, 5, 8])}${lvRow(C.lv)}${seg('qn', 'Питань у раунді', [1, 2, 3])}${seg('sec', 'Секунд', [15, 20, 30])}</div><button class="btn big pk go" id="start">Готові до шоу!</button></div>` : `<div class="row c"><span class="tag">Раундів: ${C.rounds}, питань у раунді: ${C.qn}, на відповідь ${C.sec} с</span></div><div class="row c">Рівень: ${lvTag(C.lv)}</div><div class="cap">Чекаємо, поки ${esc(boss ? boss.name : 'власник')} почне шоу</div>`}`}`, 'lobby roomv'); screenEl.scrollTop = top;
    const copy = async t => { try { await navigator.clipboard.writeText(t); toast('Скопійовано. Кидай у чат!'); } catch (e) { toast('Не вийшло скопіювати. Код: ' + pretty(S.code)); } };
    $('#cp', el).onclick = () => { Snd.click(); copy(link() || pretty(S.code)); };
    $('#inv', el).onclick = async () => { Snd.click(); const d = { title: 'Чорт його зна', text: `Заходь грати${S.cfg.tm ? ` ${S.cfg.tm} на ${S.cfg.tm}` : ''}! Код кімнати: ${pretty(S.code)}` }; if (link()) d.url = link(); if (!navigator.share) return copy(`${d.text} ${d.url || ''}`.trim()); try { await navigator.share(d); } catch (e) { if (e.name !== 'AbortError') copy(`${d.text} ${d.url || ''}`.trim()); } };
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if ('me' in d) { Snd.click(); const x = S.ps.find(p => p.pid === S.pid), m = { ...x }; editPlayer(m, () => { keep(m); Net.setMe({ name: m.name, av: m.av, color: m.color, h: Home.code() }); sig = ''; view(); }); }
      else if (d.vis) { Snd.click(); Home.visit(S.ps[+d.vis]); }
      else if ('go' in d) { Snd.pass(); const x = S.ps.find(p => p.pid === S.pid); if (!host && x && S.ps.filter(p => p.t === 1 - x.t && p.human).length >= C.tm) return toast('Там усі місця зайняті живими. Попроси когось помінятись.'); if (!Net.side(x, true)) toast('Не вийшло перейти.'); }
      else if ('side' in d) { Snd.pass(); Net.side(S.ps[+d.side], true); }
      else if ('bot' in d) { Snd.click(); const x = Net.okPlayer({ ...Lobby.bot(S.ps), t: +d.bot }); S.ps.push(x); Net.changed(); }
      else if (d.set === 'tm' && +d.v && S.ps.filter(p => p.human).length > d.v * 2) return toast(`Живих гравців забагато для ${d.v} на ${d.v}.`);
      else if (d.set) { Snd.click(); S.cfg = Net.okCfg({ ...S.cfg, [d.set]: +d.v }); Net.changed(); if (d.set === 'lv') Host.line('dif' + d.v); if (d.set === 'tm') { L.tm = +d.v; if (L.tm) Host.line('tmOn'); } }
      else if ('kick' in d) { Snd.pass(); if (d.kick) Net.kick(d.kick); else { S.ps.splice(+d.n, 1); Net.changed(); } }
      else if (b.id === 'bot') { Snd.click(); const x = Net.okPlayer(Lobby.bot(S.ps)); S.ps.push(x); Net.changed(); Host.line('addBot', { n: x.name }, 'evil'); }
      else if (b.id === 'start') { Snd.click(); if (C.tm) { const ps = S.ps.filter(p => !p.human || Net.present(p.pid)); for (const t of [0, 1]) while (ps.filter(p => p.t === t).length < C.tm) ps.push(Net.okPlayer({ ...Lobby.bot(ps), t })); return Net.start(ps, S.cfg); } if (S.ps.length < 2) return toast('Поки ти тут сам. Поклич когось або додай бота.'); Net.start(S.ps.filter(p => !p.human || Net.present(p.pid)), S.cfg); }
    };
  }
  function quit() { const keep = G.on && !S.fin && (!S.host || Net.heirs); if (S.host && !keep) Profile.live(null); Net.leave(false, keep); hash(''); offAt = 0; Lobby.open(); }

  /* ---------- «Продовжити»: повернення в незакінчену гру ---------- */
  let offBy = '', offAt = 0, offR = null, asking = false;
  function rec() {
    const good = r => r && typeof r === 'object' && /^[1-3]\d{4}$/.test(r.code) && typeof r.pid === 'string' && typeof r.gid === 'string' && Date.now() - r.at < 108e5, l = store.get('last', null), v = store.get('live', null);
    if (good(l) && !(v && v.gid === l.gid && v.end) && !(good(v) && !v.end && v.gid !== l.gid && v.at > l.at)) return l; if (!good(v) || v.end) return null;
    return { code: v.code, host: !!v.host, hostPid: String(v.hostPid || ''), ep: v.ep | 0, pid: v.pid, key: v.key, al: v.al, gid: v.gid, st: 'game', log: [], ps: [], names: Array.isArray(v.names) ? v.names.slice(0, 7).map(n => String(n).slice(0, 20)) : [], at: v.at };
  }
  const forget = () => { store.set('last', null); Profile.live(null); offR = null; offAt = 0; };
  async function offer() {
    const box = $('#live'); if (!box || S.on || G.on) return; const r = rec(); if (!r) { box.innerHTML = ''; return; }
    if (Date.now() - offAt > 12000 && !asking) { asking = true; const a = await Net.probe(r); asking = false; offAt = Date.now(); offBy = a && a.by && a.by !== r.pid ? a.by : ''; offR = a && a.st === 'game' && a.same ? 'game' : a && a.st === 'lobby' ? 'room' : r.host && !(a && !a.same) ? 'game' : null; return offer(); }
    paint(box, r);
  }
  function paint(box, r) {
    const names = (r.names || r.ps.filter(p => p.human && p.pid !== r.pid).map(p => p.name)).filter(Boolean), sg = offR + r.gid; if (!offR) { box.innerHTML = ''; box._s = ''; return; } if (box._s === sg && box.firstChild) return; box._s = sg;
    box.innerHTML = `<div class="liveg"><span class="dotl"></span><p><b>${offR === 'room' ? 'Друзі ще в кімнаті!' : 'Твоя гра ще йде!'}</b><small>${names.length ? esc(names.slice(0, 3).join(', ')) + (names.length > 3 ? ' та інші' : '') : 'Кімната ' + pretty(r.code)}</small></p><button class="btn cy" id="cont">Продовжити</button><button class="lx" id="noc" aria-label="Не повертатись">${ICON.x}</button></div>`;
    $('#cont', box).onclick = e => { e.stopPropagation(); Snd.init(); Snd.click(); if (offR === 'room') { forget(); entry(r.code); $('#jf .btn')?.click(); } else back(r); }; $('#noc', box).onclick = e => { e.stopPropagation(); Snd.click(); if (!r.host || offBy) return (forget(), box.innerHTML = '', box._s = ''); const d = openModal('<h2>Не повертатись?</h2><p>Кнопка «Продовжити» зникне. Повернутись можна буде лише за кодом, коли гра скінчиться.</p><div class="row c mt"><button class="btn gh" data-x>Подумаю</button><button class="btn pk" id="yes">Забути гру</button></div>'); $('#yes', d).onclick = () => { closeModal(); forget(); box.innerHTML = ''; box._s = ''; }; };
  }
  setInterval(() => { if (!document.hidden && $('#live')) offer(); }, 4000);
  const waiting = () => { resetStage(); show('<div class="cap">Повертаємось у гру…</div>'); $('#bHome').style.visibility = ''; };
  function back(r) {
    if (!Net.resume(r)) { forget(); toast('Ця гра вже закінчилась.'); return Lobby.open(); } hash(r.code); if (!G.on) waiting(); const u = S.u;
    if (!S.host) setTimeout(() => { if (S.u !== u || !S.on || S.joined) return; Net.leave(true); forget(); hash(''); Lobby.open(); toast('Кімнати вже немає: усі розійшлись.'); }, 15000);
  }

  const liveNow = () => Profile.live({ code: S.code, host: S.host, hostPid: S.hostPid, ep: S.ep, pid: S.pid, key: S.key, al: S.al, gid: S.gid, names: S.ps.filter(p => p.human && p.pid !== S.pid).map(p => p.name) });
  Object.assign(Net.ui, {
    onHost: (n, mine) => { toast(mine ? 'Тепер кімнату ведеш ти' : `Кімнату тепер веде ${n}`); if (G.on) { G.boss = n; if (S.fin) G.again && G.again(); else liveNow(); } else { sig = ''; view(); } },
    onDemote: st => { if (st === 'game') waiting(); else sig = ''; },
    onRoom: view, onInput: netTick, onReact: floatReact, onJoin: p => { if (!G.on) Host.line('addHuman', { n: p.name }, 'sly'); },
    onLobby: () => { resetStage(); sig = ''; view(); },
    onStart: v => { const ps = (Array.isArray(v && v.ps) ? v.ps : []).slice(0, 8).map(Net.okPlayer).filter(Boolean); if (ps.length > 1 && ps.some(p => p.pid === S.pid)) { S.ps = ps; liveNow(); startShow({ ...Net.okCfg(v.cfg), mode: 'net', players: ps }); } },
    onYield: () => { hash(''); offAt = Date.now(); offR = null; Lobby.open(); toast('Цю гру продовжено в іншій вкладці.'); },
    onKick: t => { Profile.live(null); hash(''); Lobby.open(); toast(t); }, onState: t => { const n = $('#net'); n.textContent = t; n.classList.toggle('on', !!t); }
  });
  let quietN = 0; setInterval(() => { quietN = (S.on || G.on) && !document.hidden && !Snd.muted && Voice.on && !Snd.on ? quietN + 1 : 0; if (quietN === 2 || quietN > 12) { quietN = 2.5; toast('Торкнись екрана, щоб Чорт знову заговорив'); } }, 1500);
  /* телефон просить «менше руху», тож гра стоїть майже нерухомо: спитати один раз, чи так і лишити */
  function calmAsk() {
    if (!REDUCED || store.get('calm', null) !== null || S.on || G.on) return; const d = openModal('<h2>Увімкнути анімації?</h2><p>На твоєму телефоні стоїть «Зменшення руху», тому гра показує мало анімацій. Увімкнути їх, як у друзів?</p><div class="row c mt"><button class="btn gh" id="cno">Лишити так</button><button class="btn pk" id="cyes">Увімкнути</button></div>');
    $('#cno', d).onclick = () => { Snd.click(); store.set('calm', true); closeModal(); }; $('#cyes', d).onclick = () => { store.set('calm', false); location.reload(); };
  }
  function boot() {
    const h = location.hash.slice(1) || new URLSearchParams(location.search).get('r') || '', code = /^[1-3]\d{4}$/.test(h) ? h : ''; let old = null; try { old = JSON.parse(sessionStorage.getItem('chort.net')); } catch (e) { old = null; }
    const start = () => Mood.ask(() => { const r = code && rec(); if (r && r.code === code) return back(r); setTimeout(calmAsk, 500); return code ? entry(code) : Lobby.open(); });
    if (old && (!code || old.code === code) && Net.resume()) { if (S.st !== 'game') view(); else if (!G.on) { resetStage(); waiting(); $('#bHome').style.visibility = ''; } } else if (!Profile.me()) Profile.open(start, true); else start(); Profile.sync();
  }
  addEventListener('hashchange', () => { const c = location.hash.slice(1); if (/^[1-3]\d{4}$/.test(c) && !(S.on && S.code === c)) { if (S.on) Net.leave(); const go = () => Mood.ask(() => entry(c)); if (Profile.me()) go(); else Profile.open(go, true); } });
  return { entry, view, quit, boot, offer };
})();
Mood.paint(); Inv.apply(); Room.boot();
