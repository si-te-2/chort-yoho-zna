/* ============================================================
   ГРА: утиліти
   ============================================================ */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Math.round(n).toLocaleString('uk-UA').replace(/\s/g, ' ');
const plural = (n, a, b, c) => { const d = n % 10, h = n % 100; return d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c; };
const screenEl = $('#screen'), cur = $('#cur'), curin = $('#curin'), modal = $('#modal');
const ABC = ['А', 'Б', 'В', 'Г'], OPC = ['#ff7a9e', '#ffcf4a', '#5fd3dc', '#b79cff'];
const KEYS = [['KeyQ', 'KeyW', 'KeyA', 'KeyS'], ['KeyR', 'KeyT', 'KeyF', 'KeyG'], ['KeyU', 'KeyI', 'KeyJ', 'KeyK'], ['KeyO', 'KeyP', 'KeyL', 'Semicolon']];
const cap = c => c === 'Semicolon' ? ';' : c.slice(3);
const G = { tk: 0, players: [], cfg: null };
/* Паузи прив'язані до поточної гри: вийшли в лобі — старі сценарії просто завмирають */
const pace = () => { if (!G.online) return 1; const b = Net.behind; return b >= 3 ? .02 : b ? .4 : Net.awaited ? .5 : Net.S.debt > 1200 ? .6 : 1; }; // відстали від кімнати — наздоганяємо
sayRate = pace; seedOf = () => G.online ? Net.S.gid || '' : ''; sndQuiet = () => pace() < .1;
const wait = ms => { const tk = G.tk; return new Promise(r => setTimeout(() => tk === G.tk && r(), G.online && !Net.behind && !Net.awaited ? Net.hurry(ms) : ms * pace())); };
const sync = async () => { if (G.online) await Net.sync(); }; // онлайн: дочекатись решти й рушити разом
const until = t => { const tk = G.tk; return new Promise(r => setTimeout(() => tk === G.tk && r(), clamp(t - Net.now(), 0, 5000))); }; // до спільної миті
const decide = async fn => G.online ? Net.decide(fn) : fn(); // випадкове вирішує один телефон на кімнату
const live = f => { const tk = G.tk; return (...a) => { if (tk === G.tk) return f(...a); }; };
/* показати низ екрана, але не далі, ніж є справжній вміст, і не ховаючи правильну відповідь.
   Рахуємо за розкладкою: те, що саме падає чи летить, сторінку не подовжує */
function seek() {
  const c = screenEl.firstElementChild; if (!c) return; let t = c.offsetTop + c.offsetHeight + 18 - screenEl.clientHeight; const k = $('.op.ok,.lieo.yes', c);
  if (k) t = Math.min(t, k.getBoundingClientRect().top - screenEl.getBoundingClientRect().top + screenEl.scrollTop - 12); screenEl.scrollTo({ top: Math.max(0, t), behavior: REDUCED ? 'auto' : 'smooth' });
}
function show(html, cls = '') { screenEl.innerHTML = `<div class="in ${cls}">${html}</div>`; screenEl.scrollTop = 0; Motion.enter(screenEl.firstChild); return screenEl.firstChild; }
const chip = p => `<span class="chip">${av(p.av, p.color)}<span>${esc(p.name)}</span></span>`;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3200); }
const where = t => { $('#where').textContent = t; };
/* «Далі»: на одному екрані тисне будь-хто, онлайн потрібно 3 голоси (або всі, якщо гравців менше) */
const nextVotes = n => n < 3 ? n : n === 3 ? 2 : 3; // утрьох досить двох: один відволікся — гра не стоїть
async function next(el, label = 'Далі', cls = '') {
  await sync();   const need = G.online ? nextVotes(humans().length) : 1, d = document.createElement('div'); d.className = 'nextv mt pin'; d.innerHTML = `<button class="btn go ${cls}">${label}</button>${need > 1 ? `<p><b class="nv">0</b> з ${need} голосів</p>` : ''}`; el.append(d); const b = d.firstChild;
  setTimeout(() => { if (b.isConnected) { b.focus({ preventScroll: true }); seek(); } }, 60);
  const press = new Promise(r => b.addEventListener('click', live(() => { Snd.click(); if (need > 1) { b.disabled = true; b.textContent = 'Чекаємо інших'; } r(1); }), { once: true }));
  if (G.online) { const g = Net.gather(press, 60000, () => 1, need); netTick(); await g; } else await press; d.remove();
}
/* політ елемента дугою */
function arc(el, from, to, dur = 650, lift = 120, scale = [1, 1]) {
  const f = []; for (let i = 0; i <= 14; i++) { const k = i / 14, e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; f.push({ transform: `translate(${lerp(from[0], to[0], e)}px,${lerp(from[1], to[1], e) - Math.sin(k * Math.PI) * lift}px) scale(${lerp(scale[0], scale[1], k)}) rotate(${REDUCED ? 0 : k * 360}deg)` }); }
  return el.animate(f, { duration: dur, fill: 'forwards' });
}
function flyInto(el, parent, dur = 620) { // FLIP: перенести елемент із польотом
  const a = el.getBoundingClientRect(); parent.append(el); const b = el.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
  const f = []; for (let i = 0; i <= 12; i++) { const k = i / 12, e = 1 - (1 - k) ** 3; f.push({ transform: `translate(${dx * (1 - e)}px,${dy * (1 - e) - Math.sin(k * Math.PI) * 70}px) rotate(${REDUCED ? 0 : (1 - e) * 200}deg)`, zIndex: 9 }); } el.animate(f, { duration: dur }); Snd.pass();
}
/* таймер-вишиванка: хрестики згоряють справа наліво */
function drawTimer(cv, k) {
  const d = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth * d, h = cv.clientHeight * d; if (!w) return; if (cv.width !== Math.round(w)) { cv.width = w; cv.height = h; } const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height);
  const s = h / 7, n = Math.floor(w / s), edge = n * k; c.lineWidth = s * .34; c.lineCap = 'round'; const hot = k < .34;
  for (let x = 0; x < n; x++) for (let y = 0; y < 7; y++) { if ((Math.abs(x % 8 - 4) + Math.abs(y - 3)) % 4) continue; const dist = edge - x; if (dist < 0) c.globalAlpha = .12; else c.globalAlpha = 1; c.strokeStyle = dist < 0 ? '#c9b3dd' : dist < 2.5 ? '#fff' : hot ? '#ff6a45' : (Math.abs(x % 8 - 4) + Math.abs(y - 3)) === 4 ? '#ffb02e' : '#ffe08a'; const j = dist > 0 && dist < 2.5 ? R(-1, 1) * d : 0; c.beginPath(); c.moveTo(x * s + s * .2, y * s + s * .2 + j); c.lineTo(x * s + s * .8, y * s + s * .8 + j); c.moveTo(x * s + s * .8, y * s + s * .2 + j); c.lineTo(x * s + s * .2, y * s + s * .8 + j); c.stroke(); }
  c.globalAlpha = 1;
}
function runTimer(box, sec, { onFrame, onSec, tense } = {}) {
  const cv = $('canvas', box), out = $('output', box); const from = G.online ? G.from || 0 : 0, late = from ? (Net.now() - from) / 1000 : 0; G.from = 0; let el = late > .15 ? Math.min(late, sec) : 0, lim = sec, prev = performance.now(), stopped = false, lastS = -1, res; const tk = G.tk; const p = new Promise(r => { res = r; });
  const loop = t => { if (tk !== G.tk || stopped) return; el += clamp(t - prev, 0, G.online ? 1e9 : 110) / 1000; // онлайн час не зупиняється, навіть якщо вкладку сховали
    prev = t; const left = Math.max(0, lim - el), s = Math.ceil(left); drawTimer(cv, left / lim); if (s !== lastS) { lastS = s; out.textContent = s; if (s <= 5 && s > 0) Snd.tick(s); if (s === 5) { box.classList.add('hot'); if (tense) { Stage.set({ tens: 1 }); Snd.tempo(G.round === 'final' ? 170 : 158); } } onSec && onSec(s); } onFrame && onFrame(el); if (left <= 0) { stopped = true; return res(sec); } requestAnimationFrame(loop); };
  requestAnimationFrame(loop); return { p, el: () => el, add(s) { lim += s; box.classList.remove('hot'); if (tense) { Stage.set({ tens: 0 }); Snd.tempo(112); } }, stop() { if (!stopped) { stopped = true; res(el); } } };
}
const timerHtml = sec => `<div class="timer"><canvas aria-hidden="true"></canvas><output>${sec}</output></div>`;
function openModal(html) { modal.innerHTML = `<div class="dlg">${html}</div>`; modal.classList.add('on'); const f = $('button,input', modal); f && f.focus({ preventScroll: true }); return modal.firstChild; }
const closeModal = () => { modal.classList.remove('on'); modal.innerHTML = ''; };
modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('[data-x]')) { Snd.click(); closeModal(); } });
addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

/* шторка */
async function curtain(html) { curin.innerHTML = html; cur.classList.add('on'); void cur.offsetWidth; cur.classList.add('shut'); Snd.curtain(); await wait(780); }
async function uncurtain() { cur.classList.remove('shut'); Snd.curtain(); await wait(520); cur.classList.remove('on'); }
async function passTo(p, what) {
  await curtain(`${av(p.av, p.color)}<h2>${esc(p.name)}</h2><p>${what}</p><button class="btn big go">Я готовий</button>`); show(''); Snd.pass(); const b = $('button', curin); b.focus({ preventScroll: true }); Host.look(b); await new Promise(r => b.addEventListener('click', live(r), { once: true })); Snd.click(); }

function resetStage() { G.tk++; G.on = G.online = G.asking = false; closeModal(); Stage.reset(); Motion.reset(); Fx.clear(); $$('.fly').forEach(e => e.remove()); cur.className = ''; curin.innerHTML = ''; curin.style.left = ''; Host.center(false); Host.hide(false); Host.look(null); Host.canBore = false; where(''); $('#bHome').style.visibility = 'hidden'; }
/* вікно редагування: ім'я, колір, аватар */
function editPlayer(p, done) {
  const draw = first => { const d = openModal(`<h2>${p.human ? 'Хто це в нас?' : 'Налаштувати бота'}</h2><input id="nm" maxlength="20" value="${esc(p.name)}" aria-label="Ім’я гравця" autocomplete="off"><div class="sw">${COLORS.map(c => `<button data-c="${c}" style="--c:${c}" aria-label="Колір ${c}" aria-pressed="${c === p.color}"><i></i></button>`).join('')}</div><div class="avg">${(p.human ? Inv.avatars() : AV_KEYS).map(k => `<button data-a="${k}" aria-label="${AVATARS[k][0]}" title="${AVATARS[k][0]}" aria-pressed="${k === avBase(p.av)}">${av(k, p.color)}</button>`).join('')}</div><div class="row c"><button class="btn" id="okb">Готово</button></div>`); if (!first) d.style.animation = 'none'; const n = $('#nm', d); n.oninput = () => { p.name = n.value.trim() || 'Безіменний'; }; n.onkeydown = e => { if (e.key === 'Enter') closeModal(); }; d.onclick = e => { const b = e.target.closest('button'); if (!b) return; Snd.click(); if (b.dataset.c) { p.color = b.dataset.c; draw(); } else if (b.dataset.a) { p.av = avSwap(p.av, b.dataset.a); draw(); } else closeModal(); }; };
  draw(true); const obs = new MutationObserver(() => { if (!modal.classList.contains('on')) { obs.disconnect(); done(); } }); obs.observe(modal, { attributes: true });
}

/* ============================================================
   ЛОБІ
   ============================================================ */
const Lobby = (() => {
  const free = (list, used) => { const f = list.filter(x => !used.includes(x)); return pick(f.length ? f : list); };
  const L = Object.assign({ mode: 'pass', rounds: 5, qn: 2, sec: 15, lv: 0, players: null }, store.get('lobby', {})); L.players = Array.isArray(L.players) && L.players.every(p => p && okAv(p.av) && COLORS.includes(p.color)) ? L.players.slice(0, 8) : null;
  const bot = (list = L.players) => { const names = list.map(p => p.name), c = BOT_NAMES.filter(b => !names.includes(b[0])), [name, a, skill] = pick(c.length ? c : BOT_NAMES); const wear = Math.random() < .45 ? '+' + pick(Object.keys(GEAR).filter(k => !GEAR[k][4]?.lv && (GEAR[k][4]?.ny ? WINTER : true) && GEAR[k][2] < 2)) : ''; return { name, av: okAv(a + wear), color: free(COLORS, list.map(p => p.color)), human: false, skill }; };
  const human = () => { let n = 1; while (L.players.some(p => p.name === 'Гравець ' + n)) n++; return { name: 'Гравець ' + n, av: free(AV_KEYS, L.players.map(p => p.av)), color: free(COLORS, L.players.map(p => p.color)), human: true }; };
  if (!L.players) { L.players = []; L.players.push({ name: 'Гравець 1', av: 'cossack', color: '#ffd700', human: true }); for (let i = 0; i < 3; i++) L.players.push(bot()); }
  const save = () => store.set('lobby', L);
  const seg = (k, title, vals) => `<div class="seg"><span>${title}</span><div>${vals.map(([v, t]) => `<button data-set="${k}" data-v="${v}" aria-pressed="${L[k] === v}">${t}</button>`).join('')}</div></div>`;
  let fresh = -1;
  const MODES = { net: ['Грати онлайн', 'Кожен за себе, 2 на 2 чи 3 на 3'], pass: ['На одному телефоні', 'Передаєте його по колу'], keys: ['На клавіатурі', 'До 4 гравців водночас'] };
  /* перший екран: тільки вибір, як грати */
  function home() {
    const el = show(`${G3.ok ? '<div class="g3 logo3" data-g3="logo" role="img" aria-label="Чорт його зна"></div>' : logo()}<div id="live"></div><div class="plays">${Object.entries(MODES).map(([k, [t, d]]) => `<button class="play ${k}" data-mode="${k}">${ICON[k]}<span><b>${t}</b><small>${d}</small></span></button>`).join('')}</div>${Profile.badge()}`, 'homev'); setTimeout(() => Room.offer());
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; Snd.init(); Snd.click(); if (b.id === 'prof') return Profile.open(() => Lobby.open()); const m = b.dataset.mode; if (m === 'net') return Room.entry(); if (m) { L.mode = m; setup(); } };
  }
  /* другий екран: хто грає й за якими правилами */
  function setup() { $('#bHome').style.visibility = ''; where(MODES[L.mode] ? MODES[L.mode][0] : ''); render(true); if (L.mode === 'keys' && L.players.filter(p => p.human).length > 4) toast('На клавішах максимум 4 живих гравці. Прибери зайвих.'); }
  function render(first) {
    save(); const full = L.players.length >= 8, hum = L.players.filter(p => p.human); let hi = 0;
    const el = show(`<h2>Хто грає?</h2>
      <div class="plist">${L.players.map((p, i) => { const k = p.human ? (L.mode === 'keys' && hi < 4 ? 'Клавіші ' + KEYS[hi].map(cap).join(' ') : 'Гравець') : 'Бот'; if (p.human) hi++; return `<div class="pw ${first || fresh === i ? 'pin' : ''}" style="--i:${first ? i : 0}"><button class="pcard" data-edit="${i}" style="--c:${p.color}" aria-label="Змінити: ${esc(p.name)}">${av(p.av, p.color)}<b>${esc(p.name)}</b><small>${k}</small></button><button class="del" data-del="${i}" aria-label="Прибрати: ${esc(p.name)}">${ICON.x}</button></div>`; }).join('')}
      </div>${full ? '' : `<div class="adds"><button class="add" data-add="human">${ICON.plus}Гравець</button><button class="add" data-add="bot">${ICON.plus}Бот</button></div>`}
      <div class="lfoot sticky"><div class="opts0">${seg('rounds', 'Раундів', [[3, 3], [4, 4], [5, 5], [8, 'Усі']])}${lvRow(L.lv)}${seg('qn', 'Питань у раунді', [[1, 1], [2, 2], [3, 3]])}${seg('sec', 'Секунд', [[15, 15], [20, 20], [30, 30]])}</div>
      <button class="btn big pk go" id="start">Готові до шоу!</button></div>`, 'lobby'); fresh = -1;
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; Snd.init(); Snd.click(); const d = b.dataset;
      if (d.set) { L[d.set] = +d.v; render(); if (d.set === 'lv') Host.line('dif' + d.v); }
      else if (d.del) { L.players.splice(+d.del, 1); Snd.pass(); render(); }
      else if (d.add) { const p = d.add === 'bot' ? bot() : human(); L.players.push(p); fresh = L.players.length - 1; render(); Host.line(d.add === 'bot' ? 'addBot' : 'addHuman', { n: p.name }, d.add === 'bot' ? 'evil' : 'sly'); }
      else if (d.edit) edit(+d.edit);
      else if (b.id === 'start') { if (!hum.length) return toast('Потрібна хоча б одна жива душа. Додай гравця!'); if (L.players.length < 2) return toast('Самому нудно: додай ще гравця або бота.'); if (L.mode === 'keys' && hum.length > 4) return toast('На клавішах максимум 4 живих гравці.'); startShow(L); }
    };
  }
  const edit = i => editPlayer(L.players[i], () => { save(); if ($('.lobby')) render(); });
  return { L, bot, setMe(m) { const h = L.players.find(p => p.human); if (h) Object.assign(h, m); else L.players.unshift({ ...m, human: true }); L.players.length = Math.min(8, L.players.length); save(); }, open() { resetStage(); Host.canBore = true; Snd.music('lobby'); home(); const m = Profile.me(); if (m && !Profile.met) Host.line('back', { n: m.name }); else Host.line(WINTER && Math.random() < .4 ? 'winter' : 'lobby'); Profile.met = true; } };
})();

/* ============================================================
   СЦЕНАРІЙ ШОУ
   ============================================================ */
const ROUND = {
  blitz: { name: 'Правда чи Брехня', no: 'Бліц', mult: .5, sh: '#5f8f00', rules: ['Твердження летять одне за одним', '8 секунд на кожне', 'Без пауз і без пакостей'] },
  classic: { name: 'Класична Розминка', no: 'Раунд 1', mult: 1, sh: '#04808a', rules: ['Чотири варіанти, одна правда', 'Швидше тиснеш — більше очок', 'Серія правильних: ×1,5, потім ×2'] },
  dirty:   { name: 'Час Пакостей', no: 'Раунд 2', mult: 2, sh: '#94123e', rules: ['Очки ×2', 'Обирай пакість і жертву перед питанням', 'Серія правильних дає нові заряди'] },
  auction: { name: 'Аукціон Душі', no: 'Раунд 3', mult: 1, sh: '#8a5a00', rules: ['Став до 50% своїх очок', 'Вгадаєш — ставка подвоюється', 'Помилишся — її забирає Чорт'] },
  final:   { name: 'Судний день', no: 'Фінал', mult: 3, sh: '#7a0010', rules: ['Одне суперпитання, очки ×3', 'Пакості дозволені, по заряду кожному', 'Задні пасеш? Отримаєш бонус на камбек'] }
};
const stakeBase = p => Math.max(p.score, 1000); // бідним Чорт позичає до тисячі
const humans = () => G.players.filter(p => p.human), rank = () => [...G.players].sort((a, b) => b.score - a.score);
async function startShow(L) {
  G.tk++; G.on = true; closeModal(); $('#bHome').style.visibility = ''; Host.canBore = false; Host.look(null); G.cfg = { mode: L.mode, qn: L.qn, sec: L.sec, lv: L.lv | 0 }; G.used = []; G.log = []; G.online = L.mode === 'net'; G.tm = G.online ? L.tm | 0 : 0; Host.reseed(); Voice.preload(Object.keys(LINES).filter(k => !/^(T_|W_|P_|RO_|r_|mood|room|case|wear|level|home|back|lobby|winter|online|invited|reg|sound|bored|add|dif)/.test(k)).flatMap(k => Host.peek(k, 2)));
  G.players = L.players.map((p, id) => ({ ...p, id, score: 0, streak: 0, charges: 0, place: 1, worst: 1, s: { ok: 0, bad: 0, none: 0, time: 0, n: 0, sent: 0, recv: 0, refl: 0, stole: 0, lost: 0, betW: 0, betL: 0, best: 0 } }));
  if (G.tm) [0, 1].forEach(t => Team.of(t).forEach((p, i) => { p.color = TEAMS[t].pal[i % 3]; }));
  G.me = G.online ? G.players.find(p => p.pid === Net.S.pid) : null; G.boss = G.online ? (G.players.find(p => p.pid === Net.S.hostPid) || G.players[0]).name : '';
  G.sulk = 0; G.gr = ''; G.bossWon = null; G.players.forEach(p => { p.help = { half: 1, freeze: 1, dbl: 1, bribe: 1 }; p.dbld = 0; }); G.lastTwist = -1;
  G.from = 0; if (G.online) { if (Net.S.help && G.me) G.me.help = { ...G.me.help, ...Net.S.help }; await sync(); }
  await intro(); const seq = await planShow(L.rounds); G.seqN = seq.length;
  for (let i = 0; i < seq.length; i++) {
    const r = G.round = seq[i]; G.ri = i; G.twist = null; if (i && r !== 'final' && (seq.length < 8 || i % 2)) await news(); await roundIntro(r, i);
    if (r === 'blitz') { const list = await decide(() => pickBlitz(G.cfg.mode === 'pass' && humans().length > 1 ? 3 : 5)); store.set('seenB', [...new Set([...store.get('seenB', []), ...list])]); G.players.forEach(p => { p.base0 = p.score; }); Voice.preload(list.flatMap(x => [BLITZ[x].q, BLITZ[x].c])); for (let j = 0; j < list.length; j++) await playQuestion(BLITZ[list[j]], BTOPIC, r, j, list.length); G.players.forEach(p => { p.prev = p.base0; }); await board(); continue; }
    if (r === 'lie' || r === 'draw' || r === 'boss') { await ({ lie: lieRound, draw: drawRound, boss: bossRound })[r](); continue; }
    if (r === 'dirty') G.players.forEach(p => { p.charges = Math.max(p.charges, 2); }); if (r === 'final') G.players.forEach(p => { p.charges = Math.min(4, p.charges + 1); });
    if (r === 'dirty' || r === 'auction') await wheel(r); const topic = await vote(); G.used.push(topic.id); const qs = (await decide(() => pickQs(topic, r === 'final' ? 0 : L.qn))).map(x => ({ i: topic.q[x.i] ? x.i : -1, o: x.o })); markSeen(topic, qs.map(x => x.i)); Voice.preload(qs.flatMap(x => { const q = x.i < 0 ? topic.fin : topic.q[x.i]; return [q.q, q.c]; }));
    for (let j = 0; j < qs.length; j++) { where(ROUND[r].name); await playQuestion(qs[j].i < 0 ? topic.fin : topic.q[qs[j].i], topic, r, j, qs.length, qs[j].o); }
  }
  await finale();
}
const BSK = [1, 1.12, 1, .82, .68]; // на складних рівнях боти теж розумніші не стають
const BTOPIC = { id: 'blitz', name: 'Правда чи брехня', color: '#c8ff3d' };
const pickBlitz = n => { let s = store.get('seenB', []); if (!Array.isArray(s)) s = []; const all = byLv(BLITZ).map(b => BLITZ.indexOf(b)); let f = all.filter(i => !s.includes(i)); if (f.length < n) { store.set('seenB', s.filter(i => !all.includes(i))); f = all; } return shuffle(f).slice(0, n); };
const seenList = () => { const s = store.get('seen', []); return Array.isArray(s) ? s : []; };
const markSeen = (t, idx) => store.set('seen', [...new Set([...seenList(), ...idx.map(i => t.id + (i < 0 ? 'F' : i))])]);
function pickQs(t, n) { // спершу ті, яких ще не бачили на цьому пристрої; o — порядок варіантів
  const o = () => shuffle([0, 1, 2, 3]); if (!n) return [{ i: -1, o: o() }]; const all = t.q.map((_, i) => i), seen = seenList(); let idx = all.filter(i => !seen.includes(t.id + i));
  if (idx.length < n) { store.set('seen', seen.filter(s => s.replace(/\d+$/, '') !== t.id)); idx = all; } return shuffle(idx).slice(0, n).map(i => ({ i, o: o() }));
}
async function intro() {
  Snd.music(null); Host.hush(); Host.hide(true); where(''); await curtain('<div></div>'); show(''); Stage.set({ dark: 1 }); curin.style.left = 0;
  for (const n of [3, 2, 1]) { curin.innerHTML = `<div class="count">${n}</div>`; Snd.count(n); await wait(850); }
  Snd.drum(.9); curin.innerHTML = `<div class="count" style="font-size:16vmin">Ефір!</div>`; await wait(950); curin.style.left = ''; Stage.set({ dark: 0, moon: 0 }); Snd.fanfare(); await uncurtain(); curin.innerHTML = '';
  Host.center(true); Host.hide(false); await wait(700); Fx.confetti(innerWidth * .15, innerHeight * .8, 60); Fx.confetti(innerWidth * .85, innerHeight * .8, 60);
  Host.prep('meet'); for (const [e, t] of LINES['intro' + (1 + Host.roll('intro', 4))]) { await Host.say(t, e); await wait(1700); }
  Host.center(false); Snd.music('lobby'); const el = show(`<div class="rint"><h2 style="font-size:clamp(30px,5vw,60px)">Гравці вечора</h2><div class="meet"></div></div>`), m = $('.meet', el); Host.line(G.tm ? 'tmMeet' : 'meet', {}, 'clap');
  if (G.tm) { $('h2', el).textContent = `${G.tm} на ${G.tm}`; m.className = 'meetvs'; m.innerHTML = Team.vs(() => '<div class="meet"></div>'); } const slot = p => G.tm ? $(`[data-tm="${p.t}"] .meet`, m) : m;
  for (const p of G.players) { const d = document.createElement('div'); d.className = 'pin'; d.innerHTML = av(p.av, p.color) + `<span>${esc(p.name)}</span>`; slot(p).append(d); Snd.lock(); await wait(300); Fx.sparks(...mid(d), 14, p.color); }
  await next(el, 'Почати!');
}
async function roundIntro(r, i) {
  const D = ROUND[r], fin = r === 'final'; where(D.name); Snd.music(null); Stage.set({ hell: fin ? 1 : 0, tens: 0 });
  if (fin) { show(''); Stage.set({ dark: .8 }); Host.center(true); await wait(500); Snd.hellHit(); Stage.set({ dark: 0 }); Fx.shake(2.4); Snd.music('hell'); for (const [e, t] of LINES['final' + (1 + Host.roll('final', 3))]) { await Host.say(t, e); await wait(1700); } Host.center(false); } else Snd.whoosh();
  await Motion.wipe(fin ? '#e0281a' : undefined); Motion.round(r); Stage.flash('gold', .7); const el = show(`<div class="rint"><span class="no pin">${fin ? 'Фінал' : 'Раунд ' + (i + 1)}</span><h2 class="pin" style="--i:2;--sh:${D.sh}">${D.name}</h2><ul>${(G.tm && Team.rules[r] || D.rules).map((t, k) => `<li class="pin" style="--i:${k * 2 + 5}">${t}</li>`).join('')}</ul></div>`);
  if (!fin) { Snd.music('calm'); Host.line('r_' + r, {}, r === 'dirty' ? 'evil' : 'sly'); } else Host.line('r_final', {}, 'hell'); Motion.words($('h2', el), { from: 260, step: 150 }); setTimeout(live(() => { Fx.shake(1.2); Motion.ring(...mid($('h2', el)), '#ffd23a'); }), 430); await wait(500); await next(el, 'Погнали!', fin ? 'pk' : '');
}

/* ---------- пульти для гри на одному екрані ---------- */
function sharedInput(host, ps, cells, sec, { fx = () => [], tense, onSec, onIn, open } = {}) {
  const T = document.createElement('div'); T.innerHTML = timerHtml(sec); const tb = T.firstChild; host.prepend(tb); const wrap = document.createElement('div'); wrap.className = 'pads'; wrap.style.setProperty('--n', ps.length); host.append(wrap);
  const res = new Map(), st = ps.map((p, k) => { const e = fx(p), el = document.createElement('div'); el.className = 'pad' + (e.includes('flip') ? ' flip' : ''); el.style.setProperty('--c', p.color); el.innerHTML = `<header>${av(p.av, p.color)}<span>${esc(p.name)}</span></header><div class="keys">${KEYS[k].map((c, i) => `<button class="key" data-i="${i}" tabindex="-1"><kbd>${cap(c)}</kbd><span></span></button>`).join('')}</div>`; wrap.append(el); const s = { p, el, e, map: [0, 1, 2, 3], goo: e.includes('ink') ? 9 : e.includes('pies') ? 8 : e.includes('ads') ? 6 : e.includes('cat') ? 5 : 0 }; ['quake', 'dark', 'tiny', 'mirror'].forEach(k => e.includes(k) && el.classList.add(k)); if (e.includes('hint')) $('header', el).insertAdjacentHTML('beforeend', `<b class="adv">Чорт радить: ${pick(ABC)}</b>`); if (e.includes('flip')) s.map.reverse(); if (s.goo) { s.g = document.createElement('div'); s.g.className = 'goo'; el.append(s.g); } return s; });
  const paint = s => $$('.key', s.el).forEach((b, i) => { const c = cells(s.p)[s.map[i]]; b.style.setProperty('--k', c.c); b.lastChild.textContent = s.gl && Math.random() < .7 ? pick(['#', '@', '%', '$', '!']) : c.t; if (s.gl) b.style.setProperty('--k', '#8a7a9c'); if (s.g) { s.g.textContent = s.goo ? `${s.e.includes('ink') ? 'Клякса' : s.e.includes('pies') ? 'Пиріжки' : s.e.includes('ads') ? 'Реклама' : 'Кіт'}! Тисни ${s.goo} р.` : ''; s.g.style.setProperty('--o', s.goo ? .6 + s.goo * .045 : 0); } }); st.forEach(paint);
  const hit = live((k, i) => { const s = st[k]; if (!s || (res.has(s.p.id) && !open) || modal.classList.contains('on') || (s.e.includes('time') && tm.el() > sec * .55)) return; if (s.goo) { s.goo--; Snd.rub(); if (!s.goo) Snd.splat(); paint(s); return; } res.set(s.p.id, { i: s.map[i], t: tm.el() }); if (open) { const h = $('header', s.el); $('.adv', h) || h.insertAdjacentHTML('beforeend', '<b class="adv">Є! Можна змінити</b>'); clearTimeout(host._t); } else s.el.classList.add('in1'); s.gl = false; paint(s); Snd.lock(); Fx.sparks(...mid(s.el), 12, s.p.color); onIn && onIn(s.p); if (res.size === ps.length) host._t = setTimeout(() => tm.stop(), open ? 1700 : 450); });
  const kd = e => { if (e.repeat) return; const k = KEYS.findIndex((a, n) => n < ps.length && a.includes(e.code)); if (k > -1) { e.preventDefault(); hit(k, KEYS[k].indexOf(e.code)); } }; addEventListener('keydown', kd); st.forEach((s, k) => $$('.key', s.el).forEach((b, i) => b.addEventListener('pointerdown', () => hit(k, i))));
  let nextRun = 1.4; const tm = runTimer(tb, sec, { tense, onSec: s => { onSec && onSec(s); }, onFrame: t => { if (t > sec * .55) st.forEach(s => { if (s.e.includes('time') && !res.has(s.p.id)) s.el.classList.add('late'); }); if (t > nextRun) { nextRun = t + 1.4; st.forEach(s => { if (s.e.includes('run') && !res.has(s.p.id)) { s.map = shuffle(s.map); paint(s); Snd.boing(); } if (s.e.includes('glitch') && !res.has(s.p.id)) { s.gl = true; paint(s); Snd.glitch(); setTimeout(() => { s.gl = false; paint(s); }, 620); } }); } host._frame && host._frame(t); } });
  return tm.p.then(() => { removeEventListener('keydown', kd); return res; });
}

/* ============================================================
   ГОЛОСУВАННЯ ЗА ТЕМУ
   ============================================================ */
async function vote() {
  const fin = G.round === 'final', ids = await decide(() => { const seen = seenList(), pool = shuffle(byLv(TOPICS).filter(t => !G.used.includes(t.id))); const old = t => fin ? +seen.includes(t.id + 'F') : Math.floor(t.q.filter((_, i) => seen.includes(t.id + i)).length / t.q.length * 3); pool.sort((a, b) => old(a) - old(b)); /* спершу теми, яких ще не грали */ return shuffle(pool.slice(0, 4)).map(t => t.id); }); await sync(); await Motion.whip(); const four = ids.map(id => TOPICS.find(t => t.id === id)), votes = [0, 0, 0, 0]; let win = -1; if (!fin) Snd.music('calm');
  const keys = G.cfg.mode === 'keys', hs = humans(), el = show(`<div class="head"><h2>${fin ? 'Тема суперпитання' : 'Обираємо тему'}</h2>${lvOf() ? lvTag(lvOf()) : ''}<div id="who"></div></div><div class="topics">${four.map((t, i) => `<button class="topic" style="--c:${t.color};--i:${i}" ${keys ? 'tabindex="-1"' : ''}>${lvOf() ? '' : `<i class="dfd ${LEVELS[t.lv][1]}" title="${LEVELS[t.lv][0]}"></i>${t.lv > 2 ? '<b class="dfx">×1,5</b>' : ''}`}${tic(t.icon)}<span><h3>${t.name}</h3><p>${t.sub}</p></span><span class="votes"></span></button>`).join('')}</div>`), grid = $('.topics', el), cards = $$('.topic', el), who = $('#who', el);
  four.forEach((_, i) => setTimeout(live(() => Snd.whoosh()), i * 130)); Host.line('vote', {}, fin ? 'hell' : 'sly'); Host.prep('tie'); Host.look(grid); await wait(900);
  const cast = (p, i) => { votes[i]++; const s = document.createElement('span'); s.innerHTML = av(p.av, p.color); const a = s.firstChild; cards[i].lastElementChild.append(a); a.animate([{ transform: 'scale(3) rotate(-50deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 330, easing: 'cubic-bezier(.3,1.6,.5,1)' }); Snd.pass(); };
  const bots = G.online ? 0 : (async () => { for (const p of G.players.filter(p => !p.human)) { await wait(R(350, 1000)); cast(p, Math.random() * 4 | 0); } })();
  if (G.online) {
    const at = Net.S.i, stop = countdown(who, 20, 'Тисни тему'); let mine = -1; cards.forEach((c, i) => { c.onclick = live(() => { if (Net.S.log[at] || mine === i) return; mine = i; cards.forEach((x, k) => x.classList.toggle('mine', k === i)); Snd.lock(); stop(); who.innerHTML = `<div class="crew sm">${crewIn()}</div><small class="can">Передумав? Тисни іншу</small>`; Net.put(at, i); netTick(); }); });
    const res = await Net.gather(new Promise(() => {}), 21000, got => { const v = G.players.map(p => p.human && [0, 1, 2, 3].includes(got[p.pid]) ? got[p.pid] : Math.random() * 4 | 0), n = [0, 0, 0, 0]; v.forEach(i => n[i]++); const m = Math.max(...n); return { v, win: pick([0, 1, 2, 3].filter(i => n[i] === m)) }; }, 0, 2600); stop(); cards.forEach(c => { c.onclick = null; c.classList.remove('mine'); }); who.innerHTML = ''; win = res.win; for (const p of G.players) { cast(p, res.v[p.id]); await wait(130); }
  } else if (keys) { const box = document.createElement('div'); box.className = 'box'; el.append(box); const r = await sharedInput(box, hs, () => four.map((t, i) => ({ t: i + 1, c: t.color })), 12, { open: true }); cards.forEach((c, i) => 0); box.remove(); for (const p of hs) { cast(p, r.has(p.id) ? r.get(p.id).i : Math.random() * 4 | 0); await wait(180); } }
  else for (const p of hs) { who.innerHTML = `<span class="row">Голосує ${chip(p)}</span>`; const i = await new Promise(r => { let t, was = -1; cards.forEach((c, i) => { c.onclick = live(() => { clearTimeout(t); if (was === i) return r(i); was = i; cards.forEach((x, k) => x.classList.toggle('mine', k === i)); Snd.lock(); $('.can', who) || who.insertAdjacentHTML('beforeend', '<small class="can">Передумав? Тисни іншу</small>'); t = setTimeout(live(() => r(i)), 1800); }); }); }); cards.forEach(c => { c.onclick = null; c.classList.remove('mine'); }); cast(p, i); await wait(250); }
  await bots; await wait(350); const max = Math.max(...votes), top = votes.map((v, i) => v === max ? i : -1).filter(i => i > -1), tie = top.length > 1; if (win < 0) win = pick(top); who.innerHTML = tie ? '<span class="tag p">Нічия!</span>' : ''; if (tie) { Host.line('tie', {}, 'evil'); await wait(1300); }
  grid.classList.add('spin'); Snd.drum(2.1); const lane = tie ? top : [0, 1, 3, 2], steps = lane.length * Math.ceil(13 / lane.length) + lane.indexOf(win); for (let k = 0; k <= steps; k++) { cards.forEach(c => c.classList.remove('hot')); cards[lane[k % lane.length]].classList.add('hot'); Snd.hover(); await wait(55 + 170 * (k / steps) ** 3); }
  await wait(350); grid.classList.remove('spin'); grid.classList.add('done'); cards[win].classList.remove('hot'); cards[win].classList.add('win'); Snd.right(); const [x, y] = mid(cards[win]); Fx.confetti(x, y, 80); Motion.ring(x, y, four[win].color, 3); Stage.flash('gold', .8); cards.forEach((c, i) => i !== win && Motion.fall(c, { delay: i * 70, gone: false })); Motion.line(four[win].name, four[win].color); Host.look(cards[win]); await Promise.all([Host.line('T_' + four[win].id, {}, fin ? 'hell' : 'clap'), wait(1900)]); await wait(500); return four[win];
}

/* ============================================================
   ПИТАННЯ
   ============================================================ */
async function playQuestion(q, topic, r, j, n, order) {
  const gr = G.gr = r === 'blitz' || r === 'boss' ? '' : await grudge();
  const Q = { q, topic, r, j, n, opts: r === 'blitz' ? [{ t: 'Правда', ok: q.ok }, { t: 'Брехня', ok: !q.ok }] : order.map(k => ({ t: q.a[k], ok: !k })), sec: r === 'blitz' ? 8 : Math.round((G.cfg.sec + (r === 'final' ? 5 : 0)) * (G.twist === 'turbo' ? .6 : 1) * (gr === 'fast' ? .5 : 1)), ans: new Map(), bet: new Map(), fx: new Map(), pocket: [] }; Stage.set({ tens: 0 });
  const hs = humans(), bots = G.players.filter(p => !p.human), many = hs.length > 1, keys = G.cfg.mode === 'keys';
  if (r === 'dirty' || r === 'final') await pranks(Q);
  if (G.twist === 'flip' || G.twist === 'dark') G.players.forEach(p => { const l = Q.fx.get(p.id) || []; if (!l.includes(G.twist)) l.push(G.twist); Q.fx.set(p.id, l); });
  if (gr === 'flip' || r === 'boss') G.players.forEach(p => { const k = r === 'boss' ? G.bossFx : 'flip', l = Q.fx.get(p.id) || []; if (!l.includes(k)) l.push(k); Q.fx.set(p.id, l); });
  Host.prep('hurry', 'drum'); G.asking = true;
  const auto = await decide(() => bots.map(p => { // ходи ботів вирішуємо одразу
    const e = Q.fx.get(p.id) || [], t = Math.round((R(Math.min(2.5, Q.sec * .2), Q.sec * .72) + e.length * 1.6) * 100) / 100, good = Q.opts.findIndex(o => o.ok), i = Math.random() < p.skill * BSK[lvOf()] - e.length * .12 - (r === 'final' ? .08 : 0) + (r === 'blitz' ? .12 : 0) ? good : pick(Q.opts.map((_, k) => k).filter(k => k !== good));
    return { id: p.id, bet: r === 'auction' ? Math.round(stakeBase(p) * pick([.1, .2, .3, .4, .5])) : 0, a: Math.random() < .03 || t > Q.sec ? null : { i, t } };
  })); auto.forEach(x => { if (x.bet) Q.bet.set(x.id, x.bet); if (x.a) Q.ans.set(x.id, x.a); });
  Q.done = new Set();
  if (G.online) await netTurn(Q, hs);
  else if (keys) { if (r === 'auction') await betShared(Q, hs); await askShared(Q, hs); }
  else for (const p of hs) { if (many) await passTo(p, r === 'auction' ? 'Таємна ставка і питання' : 'Твоя черга відповідати'); if (r === 'auction') { const op = many ? uncurtain() : 0; await betSolo(Q, p); await op; await askSolo(Q, p, false); } else await askSolo(Q, p, many); Q.done.add(p.id); }
  if (many && !keys && !G.online) { await curtain('<h2>Усі відповіли!</h2>'); show(''); await wait(500); }
  G.asking = false; await reveal(Q, many && !keys && !G.online); if (r !== 'final' && r !== 'blitz' && r !== 'boss') await board(); return Q;
}
const qHtml = (Q, tags = '') => `<div class="hud">${Motion.segs()}<span class="tag t" style="--c:${Q.topic.color}">${Q.topic.name}</span>${Q.n > 1 ? `<span class="tag">${Q.j + 1} з ${Q.n}</span>` : ''}${multOf(Q.r) * lvMul(Q) > 1 ? `<span class="tag p">Очки ×${numUk(multOf(Q.r) * lvMul(Q))}</span>` : ''}${G.gr ? `<span class="tag p">${GRUDGE[G.gr][0]}</span>` : ''}${Q.r === 'boss' ? bossBar() : ''}${tags}${Team.mini()}</div>`;
const optHtml = (Q, tag = 'button') => Q.opts.map((o, i) => `<${tag} class="op c${Q.r === 'blitz' ? [2, 0][i] : i} pin" style="--i:${i * 1.6}" data-i="${i}"><i>${ABC[i]}</i><span class="tx">${o.t}</span></${tag}>`).join('');
const crewHtml = Q => `<div class="crew">${G.players.map(p => `<div data-p="${p.id}" class="${Q.done.has(p.id) ? 'in1' : ''}" title="${esc(p.name)}">${av(p.av, p.color)}</div>`).join('')}</div>`;
const crewTick = (Q, el, t) => { for (const p of G.players) if (!p.human && Q.ans.has(p.id) && !Q.done.has(p.id) && Q.ans.get(p.id).t <= t) { Q.done.add(p.id); $(`[data-p="${p.id}"]`, el)?.classList.add('in1'); Snd.hover(); } };
/* ---------- онлайн: усі ходять водночас, кожен на своєму телефоні ---------- */
const crewIn = () => G.players.map(p => `<div data-p="${p.id}" class="${p.human ? '' : 'in1'}" title="${esc(p.name)}">${av(p.av, p.color)}</div>`).join('');
const netTick = () => { if (!G.online || !G.on) return; const b = Net.S.box[Net.S.cur] || {}, nv = $('.nv', screenEl); if (nv) nv.textContent = humans().filter(p => b[p.pid]).length; G.players.forEach(p => { if (p.human && b[p.pid]) $(`.crew [data-p="${p.id}"]`, screenEl)?.classList.add('in1'); }); };
function countdown(el, sec, text) { let s = sec; const tk = G.tk, d = () => { el.innerHTML = `<span class="tag">${text} · ${s}</span>`; }; d(); const iv = setInterval(() => { if (tk !== G.tk || --s < 0 || !el.isConnected) return clearInterval(iv); d(); if (s < 6 && s) Snd.tick(s); }, 1000); return () => clearInterval(iv); }
async function askAll(mk, ms, finish, text) { await sync(); G.from = Net.t0; const at = Net.S.i, local = mk().then(v => { if (!Net.S.log[at]) { show(`<div class="cap">${text}</div><div class="crew big">${crewIn()}</div>`); netTick(); } return v; }); return Net.gather(local, ms, finish); }
async function netTurn(Q, hs) {
  const me = G.me;
  if (Q.r === 'auction') { const b = await askAll(() => betSolo(Q, me), 26000, got => hs.map(p => clamp(+got[p.pid] || 0, 0, 50)), 'Ставку прийнято. Чекаємо на інших'); hs.forEach((p, i) => Q.bet.set(p.id, Math.round(stakeBase(p) * b[i] / 100))); }
  await sync(); Q.t0 = Net.t0 + readTime(Q.q); // запитання з’являється в усіх водночас, і відлік спільний
  const local = askSolo(Q, me, false).then(() => { const a = Q.ans.get(me.id); return a ? [a.i, Math.round(a.t * 100) / 100, a.d ? 1 : 0, a.b ? 1 : 0] : null; });
  const res = await Net.gather(local, readTime(Q.q) + Q.sec * 1000 + 15000, got => hs.map(p => { const a = got[p.pid]; return Array.isArray(a) && Q.opts[a[0]] ? [a[0] | 0, clamp(+a[1] || 0, 0, Q.sec), a[2] ? 1 : 0, a[3] ? 1 : 0] : null; }));
  Q.halt = true; if (Q.stop) Q.stop(); await local; hs.forEach((p, i) => { Q.ans.delete(p.id); if (res[i]) Q.ans.set(p.id, { i: res[i][0], t: res[i][1], d: res[i][2] && !p.dbld ? (p.dbld = 1) : 0, b: res[i][3] }); });
}
const readTime = q => clamp(q.q.length * 26, 1100, 2700);

async function askSolo(Q, p, open) {
  const fx = Q.fx.get(p.id) || [], sm = p.streak >= 2 ? '×2' : p.streak === 1 ? '×1,5' : ''; if (!open) await Motion.whip();
  const el = show(`<div class="qw">${qHtml(Q, `${chip(p)}${sm ? `<span class="tag g">Серія: наступна ${sm}</span>` : ''}${Q.bet.get(p.id) ? `<span class="tag g">Ставка ${fmt(Q.bet.get(p.id))}</span>` : ''}`)}${timerHtml(Q.sec)}${qCard(Q)}<div class="ob"><div class="os"></div></div></div>${crewHtml(Q)}`), qw = $('.qw', el), os = $('.os', el), ob = $('.ob', el), tb = $('.timer', el);
  Motion.words($('.qcard', el), { from: open ? 0 : 160, step: 38 }); drawTimer($('canvas', tb), 1); if (open) await uncurtain(); Snd.music(Q.r === 'final' ? 'hell' : 'think'); Snd.tempo(Q.r === 'final' ? 128 : 112); Host.look($('.qcard', el)); Host.line('q', {}, Q.r === 'final' ? 'hell' : 'sly', Q.q.q); if (G.online) netTick(); if (Q.t0) { await until(Q.t0); G.from = Q.t0; } else await wait(readTime(Q.q)); if (Q.halt) return;
  os.innerHTML = optHtml(Q); Snd.whoosh(); const btns = $$('.op', os); Host.look(os); let over = false, clean = [], dbl = 0, brb = 0;
  setTimeout(() => btns.forEach(b => b.classList.remove('pin')), 900);
  const picked = new Promise(res => btns.forEach(b => b.addEventListener('click', live(() => { if (!over && !b._skip) res(+b.dataset.i); })))); const kd = live(e => { const i = '1234'.indexOf(e.key); if (i > -1 && e.key && !over && !modal.classList.contains('on') && !$('.ink,.catb,.pies', ob)) btns.find(b => +b.dataset.i === i)?.click(); }); addEventListener('keydown', kd);
  if (fx.includes('flip')) { qw.classList.add('flip'); Snd.flip(); } if (fx.includes('ink')) inkFx(ob, fx.includes('flip')); if (fx.includes('run')) clean.push(runFx(os, btns)); if (fx.includes('glitch')) clean.push(glitchFx(btns)); if (fx.includes('ads')) adsFx(ob); if (fx.includes('mirror')) { qw.classList.add('mirr'); Snd.flip(); } if (fx.includes('cat')) catFx(ob); if (fx.includes('pies')) piesFx(ob); if (fx.includes('dark')) clean.push(darkFx(qw, fx.includes('flip'))); if (fx.includes('quake')) clean.push(quakeFx(qw)); if (fx.includes('tiny')) { os.classList.add('tiny'); Snd.boing(); }
  if (fx.includes('hint')) { const ok = Q.opts.findIndex(o => o.ok), h = Math.random() < .3 ? ok : pick(Q.opts.map((_, k) => k).filter(k => k !== ok)); setTimeout(live(() => { if (over) return; $(`[data-i="${h}"]`, os)?.classList.add('adv1'); Host.line('hintLie', { a: ABC[h] }, 'sly'); }), 2600); }
  if (fx.length) { Fx.shake(1.4); Motion.glitch(qw); Stage.flash('bad', .6); Host.mood('evil'); } const limit = Q.sec * (fx.includes('time') ? .55 : 1);
  const tm = runTimer(tb, limit, { tense: true, onFrame: t => crewTick(Q, el, t), onSec: s => { if (s > 0 && s < 6) Motion.digit(s); if (s === 5 && !fx.includes('hint')) Host.line('hurry', {}, Q.r === 'final' ? 'hell' : 'shock'); } }); Q.stop = () => tm.stop(); helpBar(Q, p, ob, btns, { over: () => over, add: s => tm.add(s), dbl: () => { dbl = 1; }, bribe: () => { brb = 1; bribe(Q, os); } }); const i = await Promise.race([picked, tm.p.then(() => -1)]), t = tm.el(); over = true; tm.stop(); clean.forEach(f => f()); removeEventListener('keydown', kd); $('.ink', ob)?.remove(); $('.wipe', ob)?.remove(); $$('.ad,.catb,.pies', ob).forEach(a => a.remove()); Stage.set({ tens: 0 }); if (Q.halt && i < 0) return;
  $('.helps', el)?.remove(); if (i > -1) { Q.ans.set(p.id, { i, t: Math.min(t, Q.sec), d: dbl, b: brb }); btns.forEach(b => b.classList.add(+b.dataset.i === i ? 'sel' : 'off')); Snd.lock(); Fx.sparks(...mid(btns.find(b => +b.dataset.i === i)), 26); } else { btns.forEach(b => b.classList.add('off')); Snd.wah(); }
  ob.insertAdjacentHTML('beforeend', `<div class="gotit"><b style="${i < 0 ? 'background:#ff2a6d;color:#fff' : ''}">${i < 0 ? 'Час вийшов!' : 'Прийнято!'}</b></div>`); await wait(i < 0 ? 1500 : 900); G.players.forEach(b => { if (!b.human && Q.ans.has(b.id) && humans().length === 1) Q.done.add(b.id); });
}
async function askShared(Q, hs) {
  const el = show(`${qHtml(Q)}${qCard(Q)}<div class="ob"><div class="os"></div></div><div class="box"></div>${G.players.some(p => !p.human) ? crewHtml(Q) : ''}`, 'shared'), os = $('.os', el), box = $('.box', el);
  Snd.music(Q.r === 'final' ? 'hell' : 'think'); Snd.tempo(Q.r === 'final' ? 128 : 112); Host.look($('.qcard', el)); Host.line('q', {}, Q.r === 'final' ? 'hell' : 'sly', Q.q.q); await wait(readTime(Q.q)); os.innerHTML = optHtml(Q, 'div'); Snd.whoosh(); if (Q.fx.size) { Host.mood('evil'); if ([...Q.fx.values()].flat().includes('ink')) Snd.splat(); }
  box._frame = t => crewTick(Q, el, t); const r = await sharedInput(box, hs, () => Q.r === 'blitz' ? [0, 1, 0, 1].map(i => ({ t: ['Правда', 'Брехня'][i], c: OPC[[2, 0][i]] })) : ABC.map((t, i) => ({ t, c: OPC[i] })), Q.sec, { fx: p => Q.fx.get(p.id) || [], tense: true, onIn: p => { Q.done.add(p.id); $(`[data-p="${p.id}"]`, el)?.classList.add('in1'); }, onSec: s => { if (s === 5) Host.line('hurry', {}, Q.r === 'final' ? 'hell' : 'shock'); } }); r.forEach((v, k) => Q.ans.set(k, Q.r === 'blitz' ? { ...v, i: v.i % 2 } : v)); Stage.set({ tens: 0 }); await wait(250);
}

/* ---------- ставки ---------- */
async function betSolo(Q, p) {
  const el = show(`<div class="bet"><div class="row c">${chip(p)}<span class="tag">${p.score < 1000 ? `Маєш ${fmt(p.score)}, Чорт позичив до 1 000` : `Маєш ${fmt(p.score)}`}</span><span class="tag t" style="--c:${Q.topic.color}">${Q.topic.name}</span></div><h2 style="font-size:clamp(24px,3.6vw,44px)">Скільки ставиш на себе?</h2><output>0</output><input type="range" min="0" max="50" step="5" value="0" aria-label="Відсоток очок"><p id="pc">0%</p><div class="row c">${[0, 10, 25, 50].map(v => `<button class="btn sm gh" data-v="${v}">${v}%</button>`).join('')}</div><button class="btn big go" id="ok">Б’ю по руках</button></div>`); Snd.music('calm'); Host.line('bet'); Host.look($('output', el));
  const inp = $('input', el), upd = () => { const v = Math.round(stakeBase(p) * inp.value / 100); $('output', el).textContent = fmt(v); $('#pc', el).textContent = `${inp.value}% ${p.score < 1000 ? 'позиченої тисячі' : 'твоїх очок'}`; }; inp.oninput = () => { upd(); Snd.coin(inp.value / 5); Host.mood(inp.value > 35 ? 'evil' : 'sly'); }; $$('[data-v]', el).forEach(b => { b.onclick = () => { inp.value = b.dataset.v; inp.oninput(); }; });
  await new Promise(r => { $('#ok', el).onclick = live(r); }); const pct = +inp.value; Q.bet.set(p.id, Math.round(stakeBase(p) * pct / 100)); Snd.lock(); Fx.sparks(...mid($('output', el)), 30, '#ffd700'); await wait(350); return pct;
}
async function betShared(Q, hs) {
  const P = [0, 15, 30, 50], el = show(`<div class="head"><h2>Таємні ставки</h2><span class="tag t" style="--c:${Q.topic.color}">${Q.topic.name}</span></div><p style="font-size:19px;margin-bottom:14px">Скільки своїх очок ставиш на правильну відповідь? Тисни клавішу на пульті.</p><div class="box"></div><div class="gains">${hs.map(p => `<div class="gain">${av(p.av, p.color)}<b>${fmt(p.score)}</b><small>${esc(p.name)}</small></div>`).join('')}</div>`); Snd.music('calm'); Host.line('bet'); const r = await sharedInput($('.box', el), hs, () => P.map((v, i) => ({ t: v + '%', c: OPC[i] })), 12); hs.forEach(p => Q.bet.set(p.id, Math.round(stakeBase(p) * (r.has(p.id) ? P[r.get(p.id).i] : 0) / 100))); await wait(200);
}

/* ============================================================
   ПАКОСТІ: вибір, показ, ефекти
   ============================================================ */
async function pranks(Q) {
  Snd.music(Q.r === 'final' ? 'hell' : 'calm'); const hs = humans(), many = hs.length > 1, pass = G.cfg.mode === 'pass'; let cov = false, list = [];
  const botPicks = () => G.players.filter(p => !p.human && p.charges).flatMap(p => { if (Math.random() > .68) return []; const lead = rank()[0], others = G.players.filter(o => Team.foe(p, o)); return [p === lead && Math.random() < .4 ? { f: p.id, k: 'shield' } : { f: p.id, k: pick(ATTACKS), t: (Math.random() < .5 && Team.foe(p, lead) ? lead : pick(others)).id }]; });
  if (G.online) list = await askAll(() => G.me.charges ? choosePrank(G.me).then(a => a && { k: a.key, t: a.to ? a.to.id : null }) : Promise.resolve(null), 32000, got => shuffle([...hs.flatMap(p => { const a = got[p.pid]; return p.charges && a && PRANKS[a.k] && (a.k === 'shield' || (G.players[a.t] && Team.foe(p, G.players[a.t]))) ? [{ f: p.id, k: a.k, t: a.t }] : []; }), ...botPicks()]), G.me.charges ? 'Чекаємо, поки всі зважаться' : 'Твої заряди скінчились. Інші обирають пакості');
  else { for (const p of hs) { if (!p.charges) continue; if (many && pass) { await passTo(p, 'Таємна місія: обери пакість'); cov = true; } const op = cov ? uncurtain() : 0; const a = await choosePrank(p); await op; if (a) list.push({ f: p.id, k: a.key, t: a.to ? a.to.id : null }); } list = shuffle([...list, ...botPicks()]); }
  list = list.map(a => ({ from: G.players[a.f], key: a.k, to: G.players[a.t] }));
  if (cov) await curtain('<h2>Хто кому друг?</h2>'); list.forEach(a => { a.from.charges--; a.from.s.sent += a.key === 'shield' ? 0 : 1; }); const act = list.filter(a => a.key !== 'shield'), sh = new Set(list.filter(a => a.key === 'shield').map(a => a.from.id));
  const el = show(`<div class="cap"></div><div class="arena">${G.players.map(p => `<div class="fi" data-p="${p.id}" style="--c:${p.color}">${av(p.av, p.color)}<span>${esc(p.name)}</span><span class="got"></span></div>`).join('')}</div>`), capE = $('.cap', el), fig = p => $(`[data-p="${p.id}"]`, el); if (cov) await uncurtain();
  Voice.preload([...new Set(act.map(a => a.key))].map(k => LINES['P_' + k]).filter(Boolean).flat()); if (!act.length) { capE.textContent = 'Цього разу всі поводяться чемно'; await Host.line('pranksNone', {}, 'bored'); await wait(900); return; }
  capE.textContent = 'Відкриваємо карти!'; Host.line('pranksShow', {}, Q.r === 'final' ? 'hell' : 'evil'); await wait(700); const quick = act.length > 4 ? .72 : 1;
  for (const a of act) {
    const A = fig(a.from), B = fig(a.to); capE.innerHTML = `<span><span style="color:${a.from.color}">${esc(a.from.name)}</span> → <span style="color:${a.to.color}">${esc(a.to.name)}</span><br>${PRANKS[a.key].name}</span>`; A.classList.add('act'); Host.look(B); Snd.whoosh(); const f = document.createElement('div'); f.className = 'fly'; f.style.cssText = 'width:72px;margin:-36px'; f.innerHTML = pic(a.key); document.body.append(f); const pa = mid($('.av', A)), pb = mid($('.av', B)); arc(f, pa, pb, 620 * quick, 130, [.5, 1.2]); await wait(620 * quick); let victim = a.to, thief = a.from, dead = false;
    if (sh.has(a.to.id)) { const s = document.createElement('div'); s.className = 'sh'; B.append(s); Snd.shield(); Fx.sparks(...pb, 40, '#bff3ff', 420); a.to.s.refl++; if (sh.has(a.from.id)) { dead = true; capE.textContent = 'Щит проти щита! Пакість розсипалась'; Host.line('shieldBoth'); } else { victim = a.from; thief = a.to; capE.innerHTML = `Відбито! <span style="color:${a.from.color}">${esc(a.from.name)}</span>, лови назад`; Host.line('reflect', { n: a.from.name }, 'shock'); arc(f, pb, pa, 520, 170, [1.2, 1.2]); await wait(520); } setTimeout(() => s.remove(), 500); }
    f.remove(); A.classList.remove('act'); if (!dead) { const V = fig(victim), [x, y] = mid($('.av', V)); victim.s.recv++; if (a.key === 'pocket' || a.key === 'swap') Q.pocket.push({ thief, victim, swap: a.key === 'swap' }); else { const l = Q.fx.get(victim.id) || []; if (!l.includes(a.key)) l.push(a.key); Q.fx.set(victim.id, l); } $('.got', V).insertAdjacentHTML('beforeend', pic(a.key)); ({ ink: Snd.splat, run: Snd.boing, flip: Snd.flip, pocket: Snd.coin, glitch: Snd.glitch, ads: Snd.crown, dark: Snd.whoosh, quake: Snd.drill, hint: Snd.laugh, time: Snd.zap, tiny: Snd.boing, cat: Snd.boing, pies: Snd.whoosh, mirror: Snd.flip, swap: Snd.crown })[a.key](); Fx.sparks(x, y, 30, PRANKS[a.key].color); Fx.shake(.8, V); if (victim === a.to && act.indexOf(a) < 3) await Host.line('P_' + a.key, {}, 'evil'); } await wait(950 * quick);
  } capE.textContent = 'Готуйтесь. Зараз буде весело'; await wait(900); if (cov && !many) return;
}
async function choosePrank(p) {
  let done; const out = new Promise(r => { done = live(r); });
  let deal = shuffle(ATTACKS).slice(0, 5), swapped = false; // на руці 5 випадкових пакостей і щит
  const step1 = first => { const el = show(`<div class="head"><h2>Обери пакість</h2><div class="row">${chip(p)}<span class="charges">${ICON.bolt.repeat(p.charges)}</span></div></div><div class="pgrid">${[...deal, 'shield'].map(k => [k, PRANKS[k]]).map(([k, v], i) => `<button class="pr ${first ? 'pin' : ''}" data-k="${k}" style="--c:${v.color};--i:${i}">${pic(k)}<h3>${v.name}</h3><p>${v.d}</p></button>`).join('')}</div><div class="row c mt">${swapped ? '' : '<button class="btn sm cy" id="swap">Інші пакості</button>'}<button class="btn sm gh" id="no">Пожаліти всіх</button></div>`); el.onclick = e => { const b = e.target.closest('button'); if (!b) return; Snd.click(); if (b.id === 'no') return done(null); if (b.id === 'swap') { swapped = true; const rest = shuffle(ATTACKS.filter(k => !deal.includes(k))); deal = rest.slice(0, 5); Snd.whoosh(); return step1(true); } const k = b.dataset.k; if (k === 'shield') { Snd.shield(); return done({ from: p, key: k }); } step2(k); }; };
  const step2 = k => { const top = rank()[0]; Host.mood('evil'); const el = show(`<div class="head"><h2>Кому дістанеться?</h2><span class="row" style="font-weight:800;color:${PRANKS[k].color}">${pic(k).replace('class="pic"', 'width="48"')}${PRANKS[k].name}</span></div><div class="aim"><div class="tg">${G.players.filter(o => Team.foe(p, o)).map(o => `<button data-t="${o.id}">${av(o.av, o.color)}<span>${esc(o.name)}</span><small>${o === top && o.score ? 'Лідер, ' : ''}${fmt(o.score)}</small></button>`).join('')}</div></div><div class="row c mt"><button class="btn sm gh" id="back">Інша пакість</button></div>`); el.onclick = e => { const b = e.target.closest('button'); if (!b) return; Snd.click(); if (b.id === 'back') return step1(); Fx.sparks(...mid(b), 30, PRANKS[k].color); done({ from: p, key: k, to: G.players[+b.dataset.t] }); }; };
  step1(true); Host.line('prank', {}, 'sly'); const a = await out; await wait(280); return a;
}
/* клякса: справжнє чорнило на canvas, яке треба стерти */
function inkFx(ob, flipped) {
  const cv = document.createElement('canvas'); cv.className = 'ink'; ob.append(cv); ob.insertAdjacentHTML('beforeend', '<span class="wipe">Відтирай слиз!</span>'); const w = cv.offsetWidth, h = cv.offsetHeight, s = .5; cv.width = w * s; cv.height = h * s; const c = cv.getContext('2d', { willReadFrequently: true }); c.scale(s, s); Snd.splat(); let area = 0, drag = null, moved = 0, alive = true;
  const blob = (x, y, r) => { c.fillStyle = '#0b0413'; c.beginPath(); const n = 18; for (let i = 0; i <= n; i++) { const a = i / n * 6.283, q = r * (i % n % 2 ? R(.82, .95) : R(.95, 1.18)); i ? c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); c.fillStyle = '#2d1a52'; c.beginPath(); c.ellipse(x - r * .35, y - r * .4, r * .22, r * .11, -.6, 0, 7); c.fill(); for (let i = 0; i < 6; i++) { const a = R(0, 6.28), d = r * R(1.2, 1.6); c.fillStyle = '#0b0413'; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * R(.06, .16), 0, 7); c.fill(); } };
  const rowsN = Math.max(2, Math.round(h / 92)), colsN = Math.max(2, Math.round(w / 165)), list = shuffle(Array.from({ length: rowsN * colsN }, (_, i) => [30 + (i % colsN + .5) / colsN * (w - 60) + R(-16, 16), 30 + (Math.floor(i / colsN) + .5) / rowsN * (h - 60) + R(-6, 6), (w / colsN + h / rowsN) * R(.25, .31)])); list.forEach((b, i) => setTimeout(() => { if (alive && cv.isConnected) blob(...b); if (i % 2) Snd.rub(); }, i * 60)); const drips = Array.from({ length: 9 }, () => ({ x: R(.05, .95) * w, y: R(.2, .7) * h, r: R(5, 11), v: R(.25, .8), l: R(60, 170) }));
  const drip = () => { if (!alive || !cv.isConnected) return; let any = false; for (const d of drips) if (d.l-- > 0) { any = true; d.y += d.v; c.fillStyle = '#0b0413'; c.beginPath(); c.arc(d.x, d.y, d.r, 0, 7); c.fill(); } if (any) requestAnimationFrame(drip); }; setTimeout(drip, 500);
  const pos = e => { const r = cv.getBoundingClientRect(); return flipped ? [r.right - e.clientX, r.bottom - e.clientY] : [e.clientX - r.left, e.clientY - r.top]; }, br = Math.max(26, Math.min(w, h) * .1);
  const rub = (a, b, r) => { c.globalCompositeOperation = 'destination-out'; c.lineWidth = r * 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(...a); c.lineTo(b[0] + .1, b[1]); c.stroke(); c.globalCompositeOperation = 'source-over'; };
  const check = () => { const d = c.getImageData(0, 0, cv.width, cv.height).data; let n = 0, t = 0; for (let i = 3; i < d.length; i += 64) { t++; if (d[i] > 60) n++; } if (n / t < .11) { alive = false; cv.remove(); $('.wipe', ob)?.remove(); Snd.shield(); } };
  cv.addEventListener('pointerdown', e => { drag = pos(e); moved = 0; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* ок */ } const p = drag, a = c.getImageData(clamp(p[0] * s, 0, cv.width - 1) | 0, clamp(p[1] * s, 0, cv.height - 1) | 0, 1, 1).data[3]; cv._clear = a < 60; rub(p, p, br * 1.35); Snd.rub(); });
  cv.addEventListener('pointermove', e => { if (!drag) return; const p = pos(e); moved += Math.hypot(p[0] - drag[0], p[1] - drag[1]); rub(drag, p, br); drag = p; if (moved % 40 < 9) Snd.rub(); });
  const up = e => { if (!drag) return; drag = null; if (cv._clear && moved < 12) { const t = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList && x.classList.contains('op')); if (t) { t.click(); return; } } check(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { drag = null; });
}
/* реклама: віконця поверх відповідей, кожне треба закрити */
function adsFx(ob) {
  shuffle(ADS).slice(0, 4).forEach((t, i) => { const a = document.createElement('div'); a.className = 'ad'; a.style.cssText = `left:${[2, 38, 8, 34][i] + R(-2, 4)}%;top:${[-6, 14, 44, 58][i] + R(-3, 3)}%;--r:${R(-4, 4)}deg;--i:${i * 2};background:${pick(['#ffd700', '#ff8fd0', '#c8ff3d', '#fff'])}`; a.innerHTML = `<span>${t}</span><button aria-label="Закрити рекламу">${ICON.x}</button>`; a.lastChild.onclick = e => { e.stopPropagation(); Snd.click(); Fx.sparks(...mid(a), 10); a.remove(); }; ob.append(a); setTimeout(() => Snd.pass(), i * 120); });
}
/* блекаут: ліхтарик іде за пальцем, а без нього хитається сам */
function darkFx(qw, flipped) {
  const d = document.createElement('div'); d.className = 'blackout'; qw.append(d); Snd.whoosh(); let p = null, at = 0, go = true; const mv = e => { const r = d.getBoundingClientRect(); p = [e.clientX - r.left, e.clientY - r.top]; if (flipped) p = [r.width - p[0], r.height - p[1]]; at = performance.now(); };
  addEventListener('pointermove', mv, { passive: true }); addEventListener('pointerdown', mv, { passive: true }); const loop = t => { if (!go || !d.isConnected) return; const w = d.clientWidth, h = d.clientHeight, x = p && t - at < 1500 ? p[0] : w * (.5 + .4 * Math.sin(t / 900)), y = p && t - at < 1500 ? p[1] : h * (.55 + .36 * Math.sin(t / 640)); d.style.setProperty('--x', x + 'px'); d.style.setProperty('--y', y + 'px'); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  return () => { go = false; d.remove(); removeEventListener('pointermove', mv); removeEventListener('pointerdown', mv); };
}
function quakeFx(qw) { qw.classList.add('quake'); Snd.drill(); const iv = setInterval(() => Snd.drill(), 1100); return () => { clearInterval(iv); qw.classList.remove('quake'); }; }
/* кнопки-втікачі: міняються місцями й тікають від курсора */
function runFx(os, btns) {
  os.classList.add('wob'); let left = 4, cool = 0; const swap = (a, b) => { const A = a.getBoundingClientRect(), B = b.getBoundingClientRect(), x = document.createComment(''); a.replaceWith(x); b.replaceWith(a); x.replaceWith(b); [[a, A], [b, B]].forEach(([e, o]) => { const n = e.getBoundingClientRect(), f = os.closest('.flip') ? -1 : 1; e.animate([{ transform: `translate(${(o.left - n.left) * f}px,${(o.top - n.top) * f}px) scale(.9)` }, { transform: 'none' }], { duration: 330, easing: 'cubic-bezier(.3,1.4,.5,1)' }); }); Snd.boing(); };
  const other = b => pick(btns.filter(x => x !== b)), dodge = b => { if (left <= 0 || performance.now() < cool) return false; left--; cool = performance.now() + 480; swap(b, other(b)); return true; };
  btns.forEach(b => { b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') dodge(b); }); b.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && left > 2 && dodge(b)) { btns.forEach(x => { x._skip = true; }); setTimeout(() => btns.forEach(x => { x._skip = false; }), 380); } }); });
  const iv = setInterval(() => { const [a, b] = shuffle(btns); swap(a, b); }, 1900); return () => { clearInterval(iv); os.classList.remove('wob'); };
}
function glitchFx(btns) {
  const T = btns.map(b => $('.tx', b)), O = T.map(t => t.textContent); let n = 0; const iv = setInterval(() => { n++; const on = n % 8 < 4; if (n % 8 === 0) Snd.glitch(); T.forEach((t, i) => { t.textContent = on ? [...O[i]].map(ch => ch !== ' ' && Math.random() < .55 ? pick([...'#@%$!&?']) : ch).join('') : O[i]; }); }, 130); return () => { clearInterval(iv); T.forEach((t, i) => { t.textContent = O[i]; }); };
}

/* ============================================================
   РОЗКРИТТЯ ТА ПІДРАХУНОК
   ============================================================ */
function score(Q) {
  const before = rank(), lead = before[0].score, out = new Map(), T0 = G.tm ? [Team.sum(0), Team.sum(1)] : null;
  for (const p of G.players) { const a = Q.ans.get(p.id), ok = !!a && Q.opts[a.i].ok, tags = []; p.prev = p.score; let d = 0; if (a) { p.s.time += a.t; p.s.n++; } if (ok) { p.streak++; p.s.ok++; p.s.best = Math.max(p.s.best, p.streak); const sm = p.streak >= 3 ? 2 : p.streak === 2 ? 1.5 : 1; d = Math.round((500 + 500 * (1 - a.t / Q.sec)) * multOf(Q.r) * lvMul(Q) * sm * (a.d ? 2 : 1) * (G.gr === 'half' ? .5 : G.gr === 'gift' ? 2 : 1) / 10) * 10; if (a.d) tags.push('ва-банк ×2'); if (Q.r === 'blitz') p.s.blitz = (p.s.blitz || 0) + 1; if (sm > 1) tags.push('серія ×' + numUk(sm)); if (lvMul(Q) > 1) tags.push('рівень ×1,5'); if (p.streak % 2 === 0 && p.charges < 4) { p.charges++; tags.push('+1 пакість'); } } else { if (G.twist !== 'streak') p.streak = 0; if (Q.r === 'blitz') p.s.blitzBad = 1; a ? p.s.bad++ : p.s.none++; if (!a) tags.push('не встиг(ла)'); }
    if (a && a.b) { const c = Math.min(p.score, bribeCost(p)); d -= c; p.s.bribe = 1; tags.push(`хабар −${fmt(c)}`); }
    const b = Q.bet.get(p.id) || 0; if (b) { const x = ok ? b : Math.min(b, p.score); d += ok ? x : -x; tags.push(`ставка ${ok ? '+' : '−'}${fmt(x)}`); ok ? p.s.betW += x : p.s.betL += x; }
    if (T0 && Q.r === 'final' && ok) { const c = Math.round(Math.max(0, T0[1 - p.t] - T0[p.t]) * .35 / G.tm / 10) * 10; if (c) { d += c; tags.push(`камбек +${fmt(c)}`); } }
    if (!T0 && Q.r === 'final' && ok && G.players.length > 1 && before.indexOf(p) >= Math.ceil(G.players.length / 2) && lead > p.prev) { const c = Math.round((lead - p.prev) * .35 / 10) * 10; if (c) { d += c; tags.push(`камбек +${fmt(c)}`); } } p.score = Math.max(0, p.score + d); out.set(p.id, { ok, d, tags, a }); }
  if (T0 && Q.r !== 'blitz' && Q.r !== 'boss') [0, 1].map(Team.of).forEach(T => { if (T.length > 1 && T.every(p => out.get(p.id).ok)) T.forEach(p => { p.score += 300; const r = out.get(p.id); r.d += 300; r.tags.push('команда +300'); }); }); // уся команда знала
  return out;
}
async function reveal(Q, cov) {
  Snd.music(null); const el = show(`${qHtml(Q)}${qCard(Q)}<div class="ob"><div class="os rev wait">${Q.opts.map((o, i) => `<div class="op c${i}" data-i="${i}"><i>${ABC[i]}</i><span class="tx">${o.t}</span><span class="picks"></span></div>`).join('')}</div></div><div class="tray">${shuffle(G.players).map(p => `<span class="pk1" data-p="${p.id}">${av(p.av, p.color)}</span>`).join('')}</div><div class="gains"></div>`), os = $('.os', el), ops = $$('.op', el), pk = id => $(`.pk1[data-p="${id}"]`, el); os.classList.add('rev'); el.classList.add('rev');
  if (cov) await uncurtain(); Stage.set({ dark: .7 }); Host.look(os); const res = score(Q); Hist.add(Q, res); const bz = Q.r === 'blitz', say = bz ? null : Host.line('drum', {}, Q.r === 'final' ? 'hell' : 'sly'); Host.prep('allWrong', 'allRight', 'oneRight', 'leaderSame', 'last'); const order = shuffle(G.players.filter(p => Q.ans.has(p.id))), dr = Math.max(bz ? .9 : 1.9, order.length * .2 + (bz ? .4 : 1)); Snd.drum(dr); await wait(300);
  for (const p of order) { flyInto(pk(p.id), $('.picks', ops[Q.ans.get(p.id).i])); await wait(200); } await wait(Math.max(300, dr * 1000 - 300 - order.length * 200)); await say;
  Stage.set({ dark: 0 }); os.classList.remove('wait'); const gi = Q.opts.findIndex(o => o.ok), good = ops[gi]; ops.forEach((o, i) => o.classList.add(i === gi ? 'ok' : 'bad')); const [x, y] = mid(good), oks = G.players.filter(p => res.get(p.id).ok); if (oks.length) { Snd.right(); Fx.confetti(x, y, 120); Fx.sparks(x, y, 40, '#b6ff2e', 500); } else Snd.lock(); Host.look(good); oks.forEach(p => pk(p.id).classList.add('good')); Motion.result(p => res.get(p.id).ok, p => Q.ans.has(p.id), mid($('.qcard', el))); await wait(650); ops.forEach((o, i) => { if (i !== gi && !$('.pk1', o)) Motion.fall(o, { delay: i * 90 }); });
  const bad = shuffle(G.players.filter(p => !res.get(p.id).ok && Q.ans.has(p.id))), step = bad.length > 4 ? 240 : 400;
  for (const p of bad) { const c = pk(p.id); if (Math.random() < .5) { const [bx, by] = mid(c); Fx.bolt(bx, by); Snd.zap(); c.classList.add('bad'); } else { const k = document.createElement('span'); k.className = 'kg'; k.innerHTML = ICON.weight; c.append(k); k.animate([{ transform: 'translateY(-420px) rotate(-14deg)' }, { transform: 'none' }], { duration: 230, easing: 'cubic-bezier(.6,0,1,.6)' }); setTimeout(() => { c.classList.add('sq', 'bad'); Snd.thud(); Fx.sparks(...mid(c), 12, '#cfd8e3', 220); }, 215); } Fx.shake(.8); await wait(step); }
  const allBad = !oks.length, allOk = oks.length === G.players.length; if (allBad && !bz) { Snd.wah(); await Host.line('allWrong', {}, 'shock'); await wait(700); } else if (allOk && !bz) { await Host.line('allRight', {}, 'clap'); await wait(500); } else if (!bz) { const hot = G.players.some(p => p.streak === 3 && res.get(p.id).ok), quick = oks.some(p => p.human && Q.ans.get(p.id).t < 2), k = G.tm && [0, 1].some(t => Team.of(t).every(p => res.get(p.id).ok)) ? 'tmAll' : oks.length === 1 && G.players.length > 2 ? 'oneRight' : hot ? 'streak' : quick ? 'fast' : G.players.some(p => p.human && !Q.ans.has(p.id)) ? 'noAnswer' : ''; if (k && Host.roll('say', 4)) { await Host.line(k); await wait(300); } }
  const com = Host.say(Mood.com(Q.q.c), Q.r === 'final' ? 'hell' : allBad ? 'evil' : 'sly');
  const box = $('.gains', el); G.players.forEach((p, i) => { const r = res.get(p.id); box.insertAdjacentHTML('beforeend', `<div class="gain pin" data-g="${p.id}" style="--i:${i}">${av(p.av, p.color)}<b class="${r.d > 0 ? 'pl' : r.d < 0 ? 'mi' : 'ze'}">${r.d > 0 ? '+' : r.d < 0 ? '−' : ''}${fmt(Math.abs(r.d))}</b><small>${r.tags.join(', ') || esc(p.name)}</small></div>`); }); G.players.forEach((p, i) => { const d = res.get(p.id).d; if (d) setTimeout(live(() => Motion.count($(`[data-g="${p.id}"] b`, box), Math.abs(d), 650, v => (d > 0 ? '+' : '−') + fmt(v))), i * 70); }); seek(); await com; await wait(bz ? 700 : 1000);
  if (Q.r === 'auction') { const l = G.players.some(p => Q.bet.get(p.id) && !res.get(p.id).ok); if (l || G.players.some(p => Q.bet.get(p.id))) { await Host.line(l ? 'betLose' : 'betWin', {}, l ? 'evil' : 'sad'); await wait(400); } }
  for (const { thief, victim } of Q.pocket.filter(x => x.swap)) { if (!res.get(thief.id).ok || res.get(victim.id).ok || thief === victim) continue; const A = $(`[data-g="${victim.id}"]`, el), B = $(`[data-g="${thief.id}"]`, el), a = mid($('.av', A)), b = mid($('.av', B)), d = victim.score - thief.score; [thief.score, victim.score] = [victim.score, thief.score]; if (d > 0) { thief.s.stole += d; victim.s.lost += d; } Host.line('swapDone', {}, 'evil'); for (const [x, y, p] of [[a, b, victim], [b, a, thief]]) { const f = document.createElement('div'); f.className = 'fly'; f.style.cssText = 'width:60px;margin:-30px'; f.innerHTML = av('ghost', p.color); document.body.append(f); arc(f, x, y, 1100, 120, [1, 1]); setTimeout(() => f.remove(), 1150); } Snd.whoosh(); await wait(1150); Snd.crown(); Fx.shake(1); $('small', A).textContent = `тепер ${fmt(victim.score)}`; $('small', B).textContent = `тепер ${fmt(thief.score)}`; await wait(1300); }
  for (const { thief, victim } of Q.pocket.filter(x => !x.swap)) { if (!res.get(thief.id).ok || thief === victim) continue; const amt = Math.round(victim.score * .25); if (!amt) continue; victim.score -= amt; thief.score += amt; thief.s.stole += amt; victim.s.lost += amt; Host.line('steal', { n: thief.name }, 'evil'); const A = $(`[data-g="${victim.id}"]`, el), B = $(`[data-g="${thief.id}"]`, el), a = mid(A), b = mid(B); for (let i = 0; i < 14; i++) { const c = document.createElement('div'); c.className = 'fly coin'; c.innerHTML = ICON.coin; document.body.append(c); arc(c, [a[0] + R(-14, 14), a[1]], [b[0] + R(-10, 10), b[1]], 640, R(60, 190)); setTimeout(() => { c.remove(); Snd.coin(i % 9); Fx.sparks(...b, 4, '#ffd700', 180); }, 640); await wait(65); } await wait(620); $('small', A).textContent = `вкрадено −${fmt(amt)}`; $('small', B).textContent = `крадіжка +${fmt(amt)}`; await wait(900); }
  if (Q.r === 'boss') { await wait(1200); return; } if (!bz) await next(el, Q.r === 'final' ? 'Хто переміг?' : 'До рейтингу');
}

/* ============================================================
   РЕЙТИНГ
   ============================================================ */
async function board() {
  await Motion.whip(); if (G.tm) return teamBoard();
  Snd.music('calm'); const n = G.players.length, old = [...G.players].sort((a, b) => b.prev - a.prev), h = clamp((innerHeight - (innerWidth > innerHeight ? 250 : 380)) / n, 42, innerWidth > 1700 ? 96 : 70), max = Math.max(1000, ...G.players.map(p => Math.max(p.score, p.prev))); G.boards = (G.boards || 0) + 1;
  const el = show(`<div class="head"><h2>Рейтинг душ</h2><span class="tag">${ROUND[G.round].name}</span></div><div class="lb" style="height:${h * n}px;--h:${h}px"><span class="crown">${ICON.crown}</span>${old.map(p => `<div class="lr" data-p="${p.id}" style="--c:${p.color}">${av(p.av, p.color)}<div class="tr"><div class="fl"></div><div class="nm"><span>${esc(p.name)}</span></div><div class="sc"></div></div></div>`).join('')}</div>`), row = p => $(`.lr[data-p="${p.id}"]`, el), crown = $('.crown', el); let order = [...old]; const Y = new Map(order.map((p, i) => [p.id, i * h])), oldL = old[0].prev > 0 ? old[0] : null, newL = rank()[0].score > 0 ? rank()[0] : null, cp = i => [(h - 8) / 2 - 21, i * h - 21];
  const paint = k => { for (const p of G.players) { const v = lerp(p.prev, p.score, k), r = row(p); $('.fl', r).style.width = v / max * 100 + '%'; $('.sc', r).textContent = fmt(v); r.style.transform = `translateY(${Y.get(p.id)}px)`; } }; paint(0); crown.style.opacity = oldL ? 1 : 0; const c0 = cp(0); crown.style.transform = `translate(${c0[0]}px,${c0[1]}px)`; const gained = G.players.some(p => p.score > p.prev), moved = G.players.some(p => p.score !== p.prev), span = moved ? 2000 : 1; Host.look(el); await wait(650); if (gained) Snd.drum(1.7); // нікому нічого не дали — тихо
  await new Promise(res => { let t = 0, last = performance.now(); const tk = G.tk, loop = x => { if (tk !== G.tk) return; t += clamp(x - last, 0, 60) / pace(); last = x; const k = clamp(t / span, 0, 1), e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; const val = p => lerp(p.prev, p.score, e), nw = [...order].sort((a, b) => val(b) - val(a)); nw.forEach((p, i) => { if (order.indexOf(p) > i) { const r = $('.fl', row(p)).getBoundingClientRect(); Fx.sparks(r.right, r.top + r.height / 2, 22, p.color); Snd.pass(); row(p).style.zIndex = 3; } }); order = nw; order.forEach((p, i) => { const y = Y.get(p.id); Y.set(p.id, y + (i * h - y) * .16); }); paint(e); if (oldL && !(newL && newL !== oldL)) { const y = Y.get(oldL.id); crown.style.transform = `translate(${c0[0]}px,${y - 21}px)`; } else if (oldL) crown.style.transform = `translate(${c0[0]}px,${Y.get(oldL.id) - 21}px)`; if (t < span * 1.3) requestAnimationFrame(loop); else { order.forEach((p, i) => Y.set(p.id, i * h)); paint(1); res(); } }; requestAnimationFrame(loop); });
  const rk = rank(); rk.forEach((p, i) => { p.place = i + 1; p.worst = Math.max(p.worst, i + 1); });
  if (newL && newL !== oldL) { const from = oldL ? cp(order.indexOf(oldL)) : [el.offsetWidth / 2, -160]; crown.style.opacity = 1; Snd.crown(); arc(crown, from, cp(0), 900, 90); await wait(900); Fx.sparks(...mid(crown), 40, '#ffd700'); await Host.line(oldL ? 'leaderNew' : 'leaderSame', { n: newL.name }, 'clap'); }
  else if (newL) { const lastP = rk[n - 1], close = rk[0].score - rk[1].score < 250; await (Host.roll('last', 2) ? Host.line('last', { n: lastP.name }, 'evil') : close ? Host.line('close', {}, 'sly') : Host.line('leaderSame', { n: newL.name }, 'sly')); }
  await next(el);
}

/* ============================================================
   ФІНАЛ: подіум і медалі
   ============================================================ */
function medals() {
  const P = G.players, A = [
    ['Головний Пакосник', p => p.s.sent, p => p.s.sent > 0, p => `Пакостей кинуто: ${p.s.sent}. Чорт пишається.`],
    ['Блискавичний Палець', p => p.s.ok ? -p.s.time / p.s.n : -99, p => p.s.ok > 0, p => `В середньому ${(p.s.time / p.s.n).toFixed(1).replace('.', ',')} с на відповідь.`],
    ['Король Камбеку', p => p.worst - p.place, p => p.worst > p.place, p => `З ${p.worst}-го місця на ${p.place}-те. Воскресіння!`],
    ['Жертва Вечірки', p => p.s.recv, p => p.s.recv > 0, p => `Отримано пакостей: ${p.s.recv}. Обійми за рахунок закладу.`],
    ['Друг Чорта', p => p.s.stole + p.s.betW, p => p.s.stole + p.s.betW > 0, p => `Нечесно нажито ${fmt(p.s.stole + p.s.betW)} очок.`],
    ['Ходяча Вікіпедія', p => p.s.ok, p => p.s.ok > 1, p => `Правильних відповідей: ${p.s.ok}. Підозріло.`],
    ['Щедра Душа', p => p.s.betL + p.s.lost, p => p.s.betL + p.s.lost > 0, p => `Подаровано іншим і Чорту: ${fmt(p.s.betL + p.s.lost)}.`],
    ['Чорт Його Зна', p => p.s.bad + p.s.none, p => p.s.bad + p.s.none > 0, p => `Помилок: ${p.s.bad + p.s.none}. Зате впевнено!`],
    ['Майстер Брехні', p => p.s.fool || 0, p => p.s.fool > 0, p => `Надурив людей: ${p.s.fool}. Диплом видасть Чорт.`],
    ['Гроза Чорта', p => p.s.boss || 0, p => p.s.boss > 0, p => `Завдано Чорту шкоди: ${p.s.boss}. Він запам’ятав.`],
    ['Дзеркальний Янгол', p => p.s.refl, p => p.s.refl > 0, p => `Відбито пакостей: ${p.s.refl}.`]
  ], left = new Set(P), out = new Map(); // кожна номінація — найкращому з тих, хто ще без медалі
  for (const [n, v, ok, d] of A) { const c = [...left].filter(ok).sort((a, b) => v(b) - v(a))[0]; if (c && (P.every(p => v(p) <= v(c)) || left.size <= A.length)) { out.set(c.id, [n, d(c)]); left.delete(c); } }
  left.forEach(p => out.set(p.id, ['Легенда Дивана', 'Було присутнє тіло. І це вже чимало.'])); return out;
}
const againHtml = () => G.online && !Net.S.host ? `<span class="tag">Ще раз може почати ${esc(G.boss)}</span>` : '<button class="btn big pk go" id="again">Ще раз!</button>';
async function finale() {
  if (G.online) { Net.done(); Profile.live(null); }
  const rk = G.tm ? Team.rank() : rank(), W = G.tm ? Team.place() : -1; if (!G.tm) rk.forEach((p, i) => { p.place = i + 1; }); const gain = Profile.played(rk), M = medals(); Snd.music(null); where('Подіум'); await Motion.wipe(); Motion.line('Подіум', '#ffd23a'); Stage.look('rings', [255, 200, 50]); Stage.set({ hell: 0, tens: 0, dark: .5 }); const MC = ['#ffd700', '#cfd8e3', '#e08a4a'], HT = ['min(25vh,250px)', 'min(19vh,200px)', 'min(15vh,160px)'], three = G.tm ? [0, 1] : [1, 0, 2].filter(i => rk[i]), tcol = i => { const t = i ? 1 - W : W; return `<div class="st tst" data-s="${i}" style="--m:${TEAMS[t].c};--t:${HT[i ? 2 : 0]}">${i ? '' : `<span class="crown">${ICON.crown}</span>`}<div class="avs">${Team.of(t).map(p => av(p.av, p.color)).join('')}</div><div class="bl"><strong>${TEAMS[t].n}</strong><span>${fmt(Team.sum(t))}</span></div></div>`; };
  const el = show(`<div class="pod">${three.map(i => G.tm ? tcol(i) : `<div class="st" data-s="${i}" style="--m:${MC[i]};--t:${HT[i]}">${i ? '' : `<span class="crown">${ICON.crown}</span>`}${av(rk[i].av, rk[i].color)}<div class="bl"><strong>${i + 1}</strong><span>${esc(rk[i].name)}</span><span>${fmt(rk[i].score)}</span></div></div>`).join('')}</div><div id="rest"></div>`); Host.look($('.pod', el)); Snd.drum(2.6);
  for (const i of [2, 1, 0].filter(i => three.includes(i))) { await wait(i ? 850 : 1150); $(`[data-s="${i}"]`, el).classList.add('up'); Snd.thud(); Fx.shake(.7); } Stage.set({ dark: 0, moon: 1 }); await wait(350); Snd.fanfare(); Snd.music('win'); const tk = G.tk; let left = 22; (function salute() { if (tk !== G.tk || !left--) return; Snd.rocket(); setTimeout(() => { if (tk === G.tk) Fx.firework(); }, 420); setTimeout(salute, R(450, 1100)); })(); Fx.confetti(innerWidth * .3, innerHeight * .7, 110, 800); Fx.confetti(innerWidth * .75, innerHeight * .7, 110, 800);
  await Host.line(G.tm ? 'tmWin' + W : 'win', { n: rk[0].name }, 'clap'); await wait(1500); await roast(rk); Host.line('medals', {}, 'evil'); $('#rest', el).innerHTML = `${Hub.won(gain)}${Motion.list()}<h2 style="font-size:28px;margin-bottom:12px">Медалі вечора</h2><div class="medals">${rk.map((p, i) => { const [n, d] = M.get(p.id); return `<div class="md" style="--i:${i}">${av(p.av, p.color)}<h3>${n}</h3><b>${G.tm ? TEAMS[p.t].n + ':' : p.place + '.'} ${esc(p.name)}, ${fmt(p.score)}</b><p>${d}</p></div>`; }).join('')}</div><div class="row c mt"><span id="agw">${againHtml()}</span>${Hist.last && G.log.saved ? '<button class="btn big cy" id="myans">Мої відповіді</button>' : ''}<button class="btn big gh" id="tolobby">${G.online ? 'Вийти' : 'У лобі'}</button></div>`; $('#rest', el).scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'nearest' }); rk.forEach((_, i) => setTimeout(live(() => Snd.lock()), i * 180));
  Motion.tickList(el); const again = () => { Snd.click(); Fx.clear(); if (G.online) return Net.toLobby(); startShow({ ...G.cfg, rounds: store.get('lobby', { rounds: 4 }).rounds, players: G.players.map(({ name, av, color, human, skill, h }) => ({ name, av, color, human, skill, h })) }); }; G.again = () => { const w = $('#agw', el); if (!w) return; w.innerHTML = againHtml(); if ($('#again', w)) $('#again', w).onclick = again; }; G.again(); // новий власник теж отримує кнопку if ($('#myans', el)) $('#myans', el).onclick = () => { Snd.click(); Hist.detail(Hist.last); }; if ($('#gft', el)) $('#gft', el).onclick = () => { Snd.click(); Fx.clear(); Hub.open('levels', () => Lobby.open()); }; $('#tolobby', el).onclick = () => { Snd.click(); if (G.online) Room.quit(); else Lobby.open(); };
}

/* ============================================================
   ПАНЕЛЬ І СТАРТ
   ============================================================ */
$('#bHome').innerHTML = ICON.home;
$('#bHome').onclick = () => { Snd.click(); if (!G.on && !Net.S.on) return Lobby.open(); const d = openModal(`<h2>${G.online ? 'Вийти з кімнати?' : 'Вийти в лобі?'}</h2><p>${G.online ? (Net.S.host && !(G.on && Net.heirs && !Net.S.fin) ? 'Кімната закриється, і гра скінчиться для всіх.' : G.on ? 'Гра триватиме без тебе. Передумаєш — у меню буде кнопка «Продовжити».' : 'Друзі лишаться без тебе.') : 'Поточна гра зникне разом з очками.'}</p><div class="row c mt"><button class="btn gh" data-x>Граємо далі</button><button class="btn pk" id="yes">Вийти</button></div>`); $('#yes', d).onclick = () => { closeModal(); if (Net.S.on) Room.quit(); else Lobby.open(); }; };
const help = () => { openModal(`<h2>Як грати</h2><ul><li><b>Передай екран.</b> Пристрій ходить по колу: шторка, «Я готовий», таємна відповідь.</li><li><b>Швидкі клавіші.</b> Усі тиснуть водночас: ${KEYS.map(k => k.map(cap).join(' ')).join(', ')}. На планшеті можна пальцями по пульту.</li><li><b>Онлайн.</b> Один створює кімнату, решта заходить за кодом або посиланням. Усі ходять водночас, кожен на своєму телефоні.</li><li><b>Далі.</b> Онлайн гра йде далі, коли «Далі» натиснуть троє (або всі, якщо вас менше).</li><li><b>Очки.</b> 500 за правильну відповідь і ще до 500 за швидкість. Серія: ×1,5, далі ×2.</li><li><b>Пакості.</b> У другому раунді та фіналі. Два заряди на старті, ще по одному за кожні дві правильні поспіль. Щоразу на руці п’ять випадкових пакостей і щит, один раз їх можна змінити.</li><li><b>Бліц.</b> Правда чи брехня: дві кнопки й 8 секунд.</li><li><b>Чортове колесо.</b> Перед раундами змінює правила: подвійні очки, турбо, блекаут та інше.</li><li><b>Монетки й рівні.</b> Кожна гра дає XP і монетки за будь-яке місце. За монетки відкривай кейси, а за рівні забирай нагороди: шапки, рамки, аватари, фони.</li><li><b>Шалені раунди.</b> «Вигадай Брехню», «Намалюй Пальцем» і бос-бій проти Чорта. Хочеш зіграти в усі, обери «Раундів: Усі».</li><li><b>Не тикай Чорта забагато.</b> Образиться й змінить правила, доки не вибачишся.</li><li><b>Підмога.</b> Сокира, морозилка й ва-банк, по одному разу за гру.</li><li><b>Аукціон.</b> Став до половини очок: або плюс, або Чорту. Якщо маєш менше тисячі, він позичить.</li><li><b>Фінал.</b> Очки ×3, а нижня половина таблиці за правильну відповідь наздоганяє лідера на 35% відриву.</li></ul><div class="row c mt"><button class="btn" data-x>Зрозуміло</button></div>`); };
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, () => Snd.init(), { passive: true });
document.addEventListener('contextmenu', e => { if (!e.target.closest('input')) e.preventDefault(); });
