/* ============================================================
   РЕЙТИНГ І ОБМІН РЕЧАМИ
   board/{акаунт} — картка гравця, яку бачать інші: нік, аватар, XP, речі. З’являється лише за згодою.
   deals/{номер} — пропозиція: a віддає x, b віддає y. Стан: open → yes | no | off.
   Кожен телефон сам застосовує обмін до свого гардероба за станом пропозиції й запам’ятовує це
   в Inv.dn, тож обірваний зв’язок нічого не губить і не подвоює.
   ============================================================ */
Object.assign(ICON, { cup: svg('<path d="M7 4h10v6a5 5 0 01-10 0zM7 6H3c0 4 2 6 4 6M17 6h4c0 4-2 6-4 6M12 15v4M8 20h8"/>'), swap: svg('<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/>') });
const Market = (() => {
  const uid = () => { const a = store.get('auth', null); return a && a.cloud && !a.stale ? a.id : ''; }, okUid = v => /^[\w-]{1,128}$/.test(v), int = v => clamp(Math.floor(+v) || 0, 0, 1e9), week = () => Math.floor((Date.now() / 864e5 + 3) / 7), WK = 1e7;
  const can = k => Object.hasOwn(ITEMS, k) && !ITEMS[k].lv; // нагороди за рівні заслужені, їх не міняють
  const shown = () => (Profile.me() || {}).pub === 1, busyGame = () => G.on || Net.S.on, cap = g => Math.max(0, g - Inv.START) * 8 + 1000;
  const card = (id, x) => { const n = String(x.n || '').slice(0, 20).trim(); return okUid(id) && n ? { id, n, av: okAv(x.av) || 'imp', c: COLORS.includes(x.c) ? x.c : COLORS[0], xp: int(x.xp), wk: Math.max(0, +x.wk || 0), w: int(x.w), gm: int(x.gm), pw: Math.max(0, +x.pw || 0), own: (Array.isArray(x.own) ? x.own : []).filter(k => Object.hasOwn(ITEMS, k)) } : null; };
  const wx = c => Math.floor(c.wk / WK) === week() ? c.wk % WK : 0;
  const deal = (id, x) => /^[a-z0-9]{8,30}$/.test(id) && okUid(x.a) && okUid(x.b) && can(x.x) && can(x.y) && ['open', 'yes', 'no', 'off'].includes(x.st) ? { id, a: x.a, b: x.b, x: x.x, y: x.y, st: x.st, at: x.at, ver: x.$ } : null;
  let by = 'xp', tops = {}, cards = {}, deals = [], last = 0, el = null, tab = '', err = '', look = '';

  /* своя картка: пишемо після кожного збереження профілю, якщо щось змінилось */
  async function publish(g, s) {
    const m = Profile.me(), id = uid(); if (!m || !id || m.pub !== 1) return; const xp = Math.min(m.xp | 0, cap(g));
    const o = { n: m.name.slice(0, 20), k: m.name.slice(0, 20).toLowerCase(), av: m.av, c: m.color, xp, wk: (m.wk | 0) * WK + Math.min(m.wx | 0, xp), gm: Math.min(m.games | 0, Math.floor((xp + 300) / 15)), own: [...Inv.get().own].sort((p, q) => ITEMS[q].q - ITEMS[p].q).slice(0, Math.floor(s / 100) + 30) }; o.w = Math.min(m.wins | 0, o.gm); const sig = id + JSON.stringify(o); if (store.get('bd', '') === sig) return;
    /* pw — підсумок попереднього тижня. База приймає лише те, що сама бачила у wk, тож беремо записане там */
    const seen = async () => { const x = (await Cloud.many('board', [id]))[0]; return { id, wk: x ? +x[1].wk || 0 : 0, pw: x ? +x[1].pw || 0 : 0 }; };
    let k = store.get('bdk', null); for (let n = 0; ; n++) {
      if (!k || k.id !== id) k = await seen(); const W = Math.floor(o.wk / WK), was = Math.floor(k.wk / WK), wk = was > W ? k.wk : o.wk, pw = was < W ? k.wk : k.pw;
      try { await Cloud.put('board/' + id, { ...o, wk, pw }, 'at'); store.set('bdk', { id, wk, pw }); store.set('pwok', 1); break; }
      catch (e) { if (e.status !== 403) throw e; k = null; if (n) { await Cloud.put('board/' + id, o, 'at'); store.set('pwok', 0); break; } } // правила без тижневих подарунків: пишемо, як раніше
    }
    store.set('bd', sig); tops = {};
  }
  async function show1(on) { Profile.save({ pub: on ? 1 : 0, pt: Date.now() }); if (on) { await Cloud.flush(); if (!store.get('bd', '')) throw Object.assign(new Error('403'), { status: 403 }); } else { store.set('bd', null); await Cloud.del('board/' + uid()); } tops = {}; }

  /* ---------- обмін ---------- */
  const open = () => { const id = uid(); return deals.filter(t => t.st === 'open' && t.b === id); }, out = () => { const id = uid(); return deals.filter(t => t.st === 'open' && t.a === id); };
  function settle(t) {
    const id = uid(), d = Inv.done(t.id), end = t.st !== 'open'; if (d > 1) return;
    if (t.a === id) { if (!d) Inv.drop(t.x); if (end) { const r = Inv.give(t.st === 'yes' ? t.y : t.x, true); Inv.done(t.id, 2); return r; } if (!d) Inv.done(t.id, 1); }
    else if (t.b === id && end) { if (t.st === 'yes') { Inv.drop(t.y); Inv.give(t.x, true); } Inv.done(t.id, 2); }
  }
  async function check(loud) {
    const id = uid(); if (!id || (Profile.me() || {}).pub === undefined) return; last = Date.now();
    const L = (await Promise.all(['a', 'b'].map(f => Cloud.find('deals', f, id, 40)))).flat().map(([k, x]) => deal(k, x)).filter(Boolean); if (uid() !== id) return;
    const news = L.filter(t => t.a === id && Inv.done(t.id) < 2 && (t.st === 'yes' || t.st === 'no')); L.forEach(settle); deals = L; await names(L.map(t => t.a === id ? t.b : t.a));
    const seen = store.get('dseen', []) || [], nova = open().filter(t => !seen.includes(t.id)); store.set('dseen', open().map(t => t.id)); Hub.tick();
    if (loud && !busyGame()) { if (news.length) { const t = news[0], n = who(t.b).n; toast(t.st === 'yes' ? `${n} погоджується! Тепер у тебе «${ITEMS[t.y].n}».` : `${n} не хоче мінятись. «${ITEMS[t.x].n}» знову в тебе.`); } else if (nova.length) toast(`${who(nova[0].a).n} пропонує обмін. Глянь у меню «Обмін».`); }
    /* прибираємо за собою: відмовлене одразу, завершене за тиждень */
    const old = L.filter(t => t.a === id && t.st !== 'open' && (t.st !== 'yes' || Date.now() - t.at > 6048e5)); if (old.length) Cloud.flush().then(() => Promise.all(old.map(t => Cloud.del('deals/' + t.id)))).catch(() => {});
  }
  const who = id => cards[id] || { id, n: 'Гравець', av: 'imp', c: COLORS[0], own: [], xp: 0, w: 0, gm: 0, wk: 0 };
  async function names(ids) { const need = [...new Set(ids)].filter(i => !cards[i]); if (need.length) (await Cloud.many('board', need)).forEach(([k, x]) => { const c = card(k, x); if (c) cards[k] = c; }); }
  /* гардероб друга міг змінитись: перед обміном беремо свіжий */
  const fresh = async (id, b) => { if (b) b.disabled = true; try { delete cards[id]; await names([id]); } catch (e) { /* покажемо, що є */ } if (b) b.disabled = false; if (cards[id]) build(id); else toast('Цей гравець більше не міняється.'); };
  async function offer(b, x, y) {
    const id = uid(); if (!Inv.has(x) || Inv.has(y)) throw new Error('OLD'); if (out().length >= 5) throw new Error('MANY');
    const n = (1e13 - Date.now()).toString(36) + Math.random().toString(36).slice(2, 8); await Cloud.put('deals/' + n, { a: id, b, x, y, st: 'open' }, 'at', true); const t = { id: n, a: id, b, x, y, st: 'open', at: Date.now() }; settle(t); deals.unshift(t);
  }
  /* відповідь: база приймає її, лише якщо пропозиція досі відкрита */
  async function answer(t, st) { if (st === 'yes' && (!Inv.has(t.y) || Inv.has(t.x))) throw new Error('OLD'); try { await Cloud.turn('deals/' + t.id, st, t.ver); } catch (e) { await check().catch(() => {}); const n = deals.find(d => d.id === t.id); if (n && n.st === st) return; throw e.status === 400 || e.status === 409 || e.status === 403 ? new Error('LATE') : e; } t.st = st; settle(t); Hub.tick(); }
  const say = e => ({ OLD: 'Гардероб змінився: такий обмін уже не вийде.', MANY: 'П’ять пропозицій уже чекають. Забери котрусь назад.', LATE: 'Ця пропозиція вже закрита.', 403: 'База ще не пускає. Встав нові правила у Firebase.' })[e.message] || Cloud.text(e);
  async function wipe() { const id = uid(); await check(); for (const t of deals) { if (t.st === 'open') await Cloud.turn('deals/' + t.id, t.a === id ? 'off' : 'no', t.ver).catch(() => {}); await Cloud.del('deals/' + t.id).catch(() => {}); } await Cloud.del('board/' + id); }

  /* ---------- сторінки ---------- */
  const face = c => av(c.av, c.c), xpOf = c => by === 'xp' ? c.xp : wx(c), lvl = c => Awards.label(c.xp), row = (c, i) => `<button class="rk ${c.id === uid() ? 'me' : ''}" data-u="${c.id}"><i>${i}</i>${face(c)}<span><b>${esc(c.n)}</b><small>${lvl(c)}</small></span><em>${fmt(xpOf(c))}<small>XP</small></em></button>`;
  const item = k => `<div class="it q${ITEMS[k].q}">${Hub.thumb(k)}<b>${ITEMS[k].n}</b><small>${RAR[ITEMS[k].q]}</small></div>`, trade = (get, give) => `<div class="trd"><div><small>Отримаєш</small>${item(get)}</div>${ICON.swap}<div><small>Віддаси</small>${item(give)}</div></div>`;
  const unfair = (get, give) => ITEMS[give].q > ITEMS[get].q ? `<p class="warn">Твоя річ рідкісніша: ${RAR[ITEMS[give].q].toLowerCase()} за ${RAR[ITEMS[get].q].toLowerCase().replace(/а$/, 'у')}.</p>` : '';
  const html = t => { tab = t; return `<div id="mk"><p class="hint">Зачекай, шукаю…</p></div>`; };
  const box = () => el && el.isConnected ? $('#mk', el) : null, put = h => { const b = box(); if (b) b.innerHTML = h; };
  const login = () => `<div class="mkp"><b>Потрібен акаунт</b><p>Рейтинг та обмін працюють лише для тих, хто увійшов у гру з акаунтом.</p><button class="btn pk" data-k="in">Увійти</button></div>`;
  const join = () => `<div class="mkp"><b>${tab === 'top' ? 'Стати в рейтинг?' : 'Увімкнути обмін?'}</b><p>Інші гравці бачитимуть твій нік, аватар, рівень і речі з гардероба. Пошту не побачить ніхто.</p><button class="btn pk" data-k="join">Так, показати мене</button></div>`;
  const fail = () => `<div class="mkp"><b>${err === '403' ? 'Ще не ввімкнено' : 'Не вийшло завантажити'}</b><p>${err === '403' ? 'Базі потрібні нові правила. Щойно власник гри їх вставить, усе запрацює.' : 'Перевір інтернет і спробуй ще раз.'}</p><button class="btn cy" data-k="re">Спробувати ще раз</button></div>`;
  async function top() {
    const k = by; if (!tops[k] || Date.now() - tops[k].t > 60000) { const L = (await Cloud.top('board', k, 50)).map(([i, x]) => card(i, x)).filter(Boolean); L.forEach(c => { cards[c.id] = c; }); const list = L.filter(c => k === 'xp' ? c.xp : wx(c)), o = tops[k] = { t: Date.now(), list, my: 0 }; if (shown() && !list.some(c => c.id === uid())) { const m = Profile.me(), v = k === 'xp' ? m.xp | 0 : m.wk === week() ? m.wx | 0 : 0; if (v) o.my = 1 + await Cloud.above('board', k, k === 'xp' ? v : week() * WK + v); } } return tops[k];
  }
  function drawTop(o) {
    const p = o.list.slice(0, 3), mine = Profile.me();
    put(`${shown() ? '' : join()}<div class="hseg"><button data-by="xp" aria-pressed="${by === 'xp'}">За весь час</button><button data-by="wk" aria-pressed="${by === 'wk'}">Цей тиждень</button></div>
      ${p.length ? `<div class="pod3">${[1, 0, 2].filter(i => p[i]).map(i => `<button class="p${i + 1}" data-u="${p[i].id}">${face(p[i])}<b>${esc(p[i].n)}</b><small>${fmt(xpOf(p[i]))} XP</small><i>${i + 1}</i></button>`).join('')}</div><div class="rks">${o.list.slice(3).map((c, i) => row(c, i + 4)).join('')}</div>` : `<div class="mkp"><b>${by === 'xp' ? 'Тут ще порожньо' : 'Цього тижня ще ніхто не грав'}</b><p>${by === 'xp' ? 'Стань першим і поклич друзів.' : 'Зіграй одну гру, і перше місце твоє. Щопонеділка все починається з нуля.'}</p></div>`}
      ${by === 'wk' ? Week.html() : ''}${o.my ? `<p class="hint">${esc(mine.name)}, ти зараз на ${o.my}-му місці.</p>` : ''}${shown() ? '<button class="lnk" data-k="hide">Сховати мене з рейтингу</button>' : ''}`);
  }
  function drawSwap(list) {
    const id = uid(), done = deals.filter(t => t.st === 'yes').slice(0, 5), inc = open(), mine = out(), p = (c, t) => `<div class="mkw">${face(c)}<b>${esc(c.n)}</b><small>${t}</small></div>`;
    put(!shown() ? join() : `${inc.length ? `<h3>Тобі пропонують</h3>${inc.map(t => `<div class="mkd">${p(who(t.a), 'хоче помінятись')}${trade(t.x, t.y)}${!Inv.has(t.y) ? `<p class="warn">Речі «${ITEMS[t.y].n}» у тебе вже немає.</p>` : Inv.has(t.x) ? `<p class="warn">«${ITEMS[t.x].n}» у тебе вже є.</p>` : unfair(t.x, t.y)}<div class="row c"><button class="btn pk" data-yes="${t.id}" ${!Inv.has(t.y) || Inv.has(t.x) ? 'disabled' : ''}>Помінятись</button><button class="btn gh" data-no="${t.id}">Відмовити</button></div></div>`).join('')}` : ''}
      ${mine.length ? `<h3>Чекають на відповідь</h3>${mine.map(t => `<div class="mkd">${p(who(t.b), 'ще думає')}${trade(t.y, t.x)}<div class="row c"><button class="btn sm gh" data-off="${t.id}">Забрати назад</button></div></div>`).join('')}` : ''}
      <h3>З ким міняємось?</h3><form class="mkf"><input id="mkq" maxlength="20" autocomplete="off" placeholder="Нік гравця" aria-label="Нік гравця" value="${esc(look)}"><button class="btn cy" type="submit">Знайти</button></form><div class="rks">${list.length ? list.map(c => `<button class="rk sw2" data-t="${c.id}">${face(c)}<span><b>${esc(c.n)}</b><small>${c.own.filter(can).length} ${plural(c.own.filter(can).length, 'річ', 'речі', 'речей')} на обмін</small></span>${ICON.swap}</button>`).join('') : `<p class="hint">${look ? 'Такого гравця немає. Перевір нік: він має збігатися повністю.' : 'Поки нікого. Поклич друзів у рейтинг, і вони з’являться тут.'}</p>`}</div>
      ${done.length ? `<h3>Останні обміни</h3><ul class="mkh">${done.map(t => `<li>${t.a === id ? `${esc(who(t.b).n)}: «${ITEMS[t.x].n}» на «${ITEMS[t.y].n}»` : `${esc(who(t.a).n)}: «${ITEMS[t.y].n}» на «${ITEMS[t.x].n}»`}</li>`).join('')}</ul>` : ''}`);
    const f = box() && $('.mkf', box()); if (f) f.onsubmit = e => { e.preventDefault(); Snd.click(); look = $('#mkq', f).value.trim(); document.activeElement.blur(); load(); };
  }
  async function load() {
    const t = tab; if (!uid()) return put(login()); err = '';
    try {
      if (t === 'top') { const o = await top(); if (tab === t) drawTop(o); }
      else { await check(); let L; if (look) { L = (await Cloud.find('board', 'k', look.toLowerCase(), 5)).map(([i, x]) => card(i, x)).filter(Boolean); L.forEach(c => { cards[c.id] = c; }); } else { const k = by; by = 'xp'; try { L = (await top()).list; } finally { by = k; } } if (tab === t) drawSwap(L.filter(c => c.id !== uid()).slice(0, 12)); }
    } catch (e) { err = e.status === 403 ? '403' : e.message; if (tab === t) put(fail()); }
  }
  const bind = e => { el = e; load(); };
  const act = async (b, f, good) => { if (b.disabled) return; b.disabled = true; try { await f(); if (good) good(); } catch (e) { Snd.wah(); toast(say(e)); if (b.isConnected) b.disabled = false; } if (box() && !modal.classList.contains('on')) load(); };
  function click(b) {
    const d = b.dataset, t = deals.find(x => x.id === (d.yes || d.no || d.off));
    if (d.k === 'gift') { Snd.click(); Week.open(); } else if (d.by) { Snd.click(); by = d.by; load(); $$('[data-by]', el).forEach(x => x.setAttribute('aria-pressed', x === b)); }
    else if (d.u) { Snd.click(); person(d.u); } else if (d.t) { Snd.click(); fresh(d.t, b); }
    else if (d.k === 'in') { Snd.click(); const k = tab; Profile.open(() => Hub.open(k)); } else if (d.k === 're') { Snd.click(); load(); }
    else if (d.k === 'join') { Snd.click(); act(b, () => show1(true), () => { Snd.fanfare(); toast('Готово! Тебе видно в рейтингу.'); }).then(() => check(true).catch(() => {})); } else if (d.k === 'hide') { Snd.click(); act(b, () => show1(false), () => toast('Тебе більше не видно.')); }
    else if (t && d.yes) { Snd.click(); const c = who(t.a), m = openModal(`<h2>Міняємось?</h2><p>${esc(c.n)} чекає. Після згоди повернути річ можна лише новим обміном.</p>${trade(t.x, t.y)}${unfair(t.x, t.y)}<div class="row c mt"><button class="btn gh" data-x>Ще подумаю</button><button class="btn pk" id="ys">Помінятись</button></div>`); $('#ys', m).onclick = e => act(e.currentTarget, () => answer(t, 'yes'), () => { closeModal(); Snd.fanfare(); Fx.confetti(innerWidth / 2, innerHeight * .45, 110, 700); Motion.stamp('Помінялись!', 'gold', { at: [innerWidth / 2, innerHeight * .3], hold: 1500 }); Host.line('swapOk', {}, 'clap'); }); }
    else if (t && d.no) { Snd.click(); act(b, () => answer(t, 'no'), () => Host.line('swapNo')); } else if (t && d.off) { Snd.click(); act(b, () => answer(t, 'off'), () => toast(`«${ITEMS[t.x].n}» знову в тебе.`)); }
    else return false; return true;
  }
  function person(id) {
    const c = who(id), self = id === uid(), own = c.own; const m = openModal(`<div class="hd"><h2>${esc(c.n)}</h2><button class="ib" data-x aria-label="Закрити">✕</button></div><div class="fit">${face(c)}<b>${lvl(c)}</b></div><div class="mks"><span><b>${fmt(c.xp)}</b>XP</span><span><b>${c.gm}</b>${plural(c.gm, 'гра', 'гри', 'ігор')}</span><span><b>${c.w}</b>${plural(c.w, 'перемога', 'перемоги', 'перемог')}</span></div>${own.length ? `<h3>Речі: ${own.length}</h3><div class="items sm">${own.map(item).join('')}</div>` : '<p class="hint">Гардероб поки порожній.</p>'}${self ? '' : `<div class="row c mt stk"><button class="btn pk" id="go">Запропонувати обмін</button></div>`}`);
    if (!self) $('#go', m).onclick = () => { Snd.click(); if (shown()) fresh(id, $('#go', m)); else { closeModal(); Hub.open('swap'); } };
  }
  function build(id) {
    const c = who(id), mine = Inv.get().own.filter(can), A = c.own.filter(k => can(k) && !Inv.has(k)), B = mine.filter(k => !c.own.includes(k)); let y = '', x = ''; A.sort((p, q) => ITEMS[q].q - ITEMS[p].q); B.sort((p, q) => ITEMS[p].q - ITEMS[q].q);
    if (!A.length || !B.length) { openModal(`<h2>Обмін: ${esc(c.n)}</h2><p>${!A.length ? 'У цього гравця немає речей, яких бракує тобі.' : 'У тебе немає речей, яких бракує цьому гравцеві.'} Нагороди за рівні міняти не можна.</p><div class="row c mt"><button class="btn cy" data-x>Зрозуміло</button></div>`); return; }
    const m = openModal(`<div class="hd"><h2>Обмін: ${esc(c.n)}</h2><button class="ib" data-x aria-label="Закрити">✕</button></div><h3>1. Що хочеш отримати</h3><div class="items sm" data-g="y"></div><h3>2. Що віддаєш</h3><div class="items sm" data-g="x"></div><div class="stk"><div id="wn"></div><button class="btn big pk" id="snd" disabled>Обери дві речі</button></div>`), btn = $('#snd', m);
    const list = (g, L, v) => { $(`[data-g=${g}]`, m).innerHTML = L.map(k => `<button class="it q${ITEMS[k].q}" data-i="${k}" aria-pressed="${k === v}">${Hub.thumb(k)}<b>${ITEMS[k].n}</b><small>${RAR[ITEMS[k].q]}</small></button>`).join(''); }; list('y', A); list('x', B);
    m.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; Snd.click(); const g = b.parentNode.dataset.g; if (g === 'y') y = b.dataset.i; else x = b.dataset.i; $$('[data-i]', b.parentNode).forEach(z => z.setAttribute('aria-pressed', z === b)); btn.disabled = !(x && y); btn.textContent = x && y ? 'Надіслати пропозицію' : x ? 'Обери, що хочеш' : 'Обери, що віддаєш'; $('#wn', m).innerHTML = x && y ? unfair(y, x) || `<p class="hint">«${ITEMS[x].n}» полежить у Чорта, доки ${esc(c.n)} не відповість.</p>` : ''; };
    btn.onclick = () => act(btn, () => offer(id, x, y), () => { closeModal(); Snd.right(); toast('Пропозицію надіслано!'); Host.line('swapSent'); if (tab !== 'swap' || !box()) Hub.open('swap'); });
  }
  const idle = () => !document.hidden && !busyGame() && uid() && Date.now() - last > 85000 && !modal.classList.contains('on'); setInterval(() => { if (idle()) check(true).catch(() => {}); }, 15000); document.addEventListener('visibilitychange', () => { if (idle()) check(true).catch(() => {}); });
  return { publish, check, html, bind, click, wipe, week, uid, card, count: () => open().length, out() { deals = []; tops = {}; cards = {}; last = 0; } };
})();
