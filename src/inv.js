/* ============================================================
   МОНЕТКИ, КЕЙСИ, ГАРДЕРОБ, РІВНІ. Монетки лише ігрові, за гроші не продаються.
   ============================================================ */
Object.assign(ICON, {
  house: svg('<path d="M3 12l9-8 9 8M6 10v10h12V10M10 20v-6h4v6"/>'),
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'), user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>'), box: svg('<path d="M3 8h18v12H3zM5 8l1-4h12l1 4M10 12h4"/>'), shirt: svg('<path d="M8 4L3 8l3 4 2-1v9h8v-9l2 1 3-4-5-4c-1 2-7 2-8 0z"/>'),
  star: svg('<path d="M12 3l2.7 5.6 6.2.8-4.5 4.3 1.1 6.100L12 16.9 6.5 19.800l1.1-6.100L3.1 9.400l6.2-.8z"/>'), list: svg('<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>'), lock: svg('<path d="M6 11h12v9H6zM8 11V8a4 4 0 018 0v3"/>'), web: svg('<circle cx="12" cy="12" r="9"/><path d="M15.5 8.500l-2 5-5 2 2-5z"/>')
});
const SLOT = { a: 'Аватари', h: 'Шапки', f: 'Обличчя', r: 'Рамки', b: 'Фони', d: 'Прикраси меню' }, RAR = ['Звичайна', 'Рідкісна', 'Епічна', 'Легендарна'], BACK = [30, 60, 120, 300];
const CASES = {
  imp: { n: 'Скриня чортеняти', p: 100, w: [62, 28, 9, 1], c: '#ff8a3d', art: CASE_ART.imp },
  ny: { n: 'Новорічний мішок', p: 180, w: [45, 35, 16, 4], c: '#05d9e8', ny: 1, art: CASE_ART.ny },
  pot: { n: 'Казан удачі', p: 250, w: [25, 42, 26, 7], c: '#b78bff', art: CASE_ART.pot }
};
/* нагорода за кожен рівень: число — монетки, «!» — безкоштовний кейс, решта — річ */
const PRIZE = [0, 0, 'santa', 100, '!imp', 'rlime', 120, '!ny', 'stache', 150, 'frog', '!imp', 'dheart', 200, '!pot', 'tophat', 200, '!ny', 'bsea', 250, 'rgold', '!pot', 300, 'dcoin', '!pot', 'goldimp', 350, '!pot', 'horns', 500, 'bgold'];
const Inv = (() => {
  const START = 150, num = v => clamp(Math.floor(+v) || 0, 0, 1e7), MAX = PRIZE.length - 1;
  /* mv — коли кожна річ з’явилась (+час) чи пішла в обмін (−час); dn — які обміни вже враховано */
  const okMap = (o, f) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => f(k) && Number.isFinite(v)).sort().slice(0, 150));
  const fix = o => { o = o && typeof o === 'object' ? o : {}; const own = [...new Set((Array.isArray(o.own) ? o.own : []).filter(x => Object.hasOwn(ITEMS, x)))]; return { g: 'g' in o ? num(o.g) : START, s: num(o.s), own, lv: clamp(num(o.lv), 1, MAX), wg: num(o.wg), bg: own.includes(o.bg) ? o.bg : '', de: own.includes(o.de) ? o.de : '', home: Home.fix(o.home), t: +o.t || 0, mv: okMap(o.mv, x => Object.hasOwn(ITEMS, x)), dn: okMap(o.dn, x => /^[a-z0-9]{8,30}$/.test(x)) }; };
  const get = () => fix(store.get('inv', null)), apply = () => { const i = get(); Stage.skin(Profile.me() ? i.bg : '', Profile.me() ? i.de : ''); Hub.tick(); }, set = o => { store.set('inv', o); Cloud.mark(); apply(); };
  const coins = () => { const i = get(); return Math.max(0, i.g - i.s); }, earn = n => { const i = get(); i.g = num(i.g + n); note(n, 0); set(i); };
  /* Банк: g і s — монетки, які підтвердив акаунт; pg і ps — зароблене й витрачене, що ще туди їде.
     Акаунт головніший за телефон: виправлене в пам’яті браузера число після синхронізації зникає,
     а база приймає не більше 200 монеток за 2 хвилини й 2000 на добу (firestore.rules). */
  const RATE = 200, DAILY = 2000, uid = () => { const a = store.get('auth', null); return a && a.cloud ? a.id : ''; };
  const bank = () => { const b = store.get('bank', null); return b && typeof b === 'object' && b.id && b.id === uid() ? { id: b.id, g: num(b.g), s: num(b.s), pg: num(b.pg), ps: num(b.ps), op: b.op || null, cl: Array.isArray(b.cl) ? b.cl : [] } : null; };
  /* cl — нагороди за рівні й тижні (w), ще не записані в акаунт: якщо інший телефон уже забрав ту саму, вдруге її не рахуємо */
  const claim = (n, c, w) => { const b = bank(); if (b) { b.cl.push([n, c, w ? 1 : 0]); store.set('bank', b); } };
  const note = (g, s) => { const b = bank(); if (b) { b.pg = num(b.pg + g); b.ps = num(b.ps + s); store.set('bank', b); } };
  /* звірити телефон з акаунтом: v — що записано в базі, a — що на телефоні */
  function settle(v, plus, a = get()) {
    let b = bank(); if (b && b.op && v.o && b.op.id === v.o) { b.pg = num(b.pg - b.op.g); b.ps = num(b.ps - b.op.s); b.op = null; b.cl = []; } // минулий запис таки доїхав
    if (!b) { b = { id: uid(), pg: 0, ps: 0, op: null }; if (plus || v.none) b.pg = clamp(a.g - a.s - START, 0, 1000); else if (v.old) { b.pg = num(a.g - v.g); b.ps = num(a.s - v.s); } else if (store.get('sync', { p: 0 }).p) { b.pg = clamp(a.g - v.g, 0, 500); b.ps = clamp(a.s - v.s, 0, 500); } }
    else if (v.old && !v.none) { b.pg = plus ? b.pg : num(a.g - v.g); b.ps = plus ? b.ps : num(a.s - v.s); }
    if (b.cl && !v.old) b.cl = b.cl.filter(([n, c, w]) => { if (n > (w ? v.wg : v.lv)) return true; b.pg = num(b.pg - c); return false; });
    b.g = v.g; b.s = v.s; store.set('bank', b); return { g: num(b.g + b.pg), s: num(b.s + b.ps), b };
  }
  /* наступний запис у базу за тими самими правилами, що перевіряє вона */
  function bill(v, now, hold) {
    const r = settle(v, false), i = get(); if (i.g !== r.g || i.s !== r.s) { i.g = r.g; i.s = r.s; store.set('inv', i); apply(); } const b = r.b, day = Math.floor(now / 864e5), dg = v.old ? v.g : v.day === day ? v.dg : v.g, room = hold ? 0 : v.old ? RATE : now - Date.parse(v.t) > 121000 ? Math.min(RATE, dg + DAILY - v.g) : 0;
    const eg = clamp(b.pg, 0, Math.max(0, room)), g = v.g + eg, es = clamp(b.ps, 0, Math.max(0, g - v.s)), op = { id: Math.random().toString(36).slice(2, 14), g: eg, s: es }; b.op = op; store.set('bank', b); return { g, s: Math.min(v.s + es, g), dg, day, op, stamp: !!v.old || eg > 0, full: !v.old && dg + DAILY <= g };
  }
  function paid(w) { const b = bank(); if (!b || !b.op || b.op.id !== w.op.id) return; b.g = w.g; b.s = w.s; b.pg = num(b.pg - w.op.g); b.ps = num(b.ps - w.op.s); b.op = null; b.cl = []; store.set('bank', b); }
  const stamp = (i, id, s) => { i.mv[id] = s * Math.max(Date.now(), Math.abs(i.mv[id] || 0) + 1); };
  const give = id => { const i = get(), dup = i.own.includes(id), back = dup ? BACK[ITEMS[id].q] : 0; stamp(i, id, 1); if (dup) { i.g = num(i.g + back); note(back, 0); } else i.own.push(id); set(i); return { id, dup, back }; };
  /* річ пішла в обмін: знімаємо її з аватара й меню */
  function drop(id) { const i = get(), m = Profile.me(); if (!i.own.includes(id)) return; i.own = i.own.filter(x => x !== id); stamp(i, id, -1); if (i.bg === id) i.bg = ''; if (i.de === id) i.de = ''; i.t = Date.now(); set(i); if (m && String(m.av).split('+').includes(id)) Profile.save({ av: ITEMS[id].t === 'a' ? avSwap(m.av, 'imp') : avWear(m.av, id) }); }
  const done = (id, v) => { const i = get(); if (v) { i.dn[id] = v; set(i); } return i.dn[id] || 0; };
  const joinMap = (a, b) => { const o = { ...a }; for (const k in b) if (!(k in o) || Math.abs(b[k]) > Math.abs(o[k])) o[k] = b[k]; return o; };
  const pool = c => Object.keys(ITEMS).filter(k => !ITEMS[k].lv && (!CASES[c].ny || ITEMS[k].ny));
  function roll(c) { const w = CASES[c].w, p = pool(c); let r = Math.random() * 100, q = 0; while (q < 3 && (r -= w[q]) >= 0) q++; return pick(p.filter(k => ITEMS[k].q === q)); }
  function open(c, free) { if (!free) { const i = get(); if (i.g - i.s < CASES[c].p) return null; i.s += CASES[c].p; note(0, CASES[c].p); store.set('inv', i); } return give(roll(c)); }
  return {
    START, MAX, get, set, coins, earn, give, drop, done, pool, roll, open, apply, has: id => !ITEMS[id] || get().own.includes(id), avatars: () => [...AV_KEYS, ...get().own.filter(k => ITEMS[k].t === 'a')],
    ready: () => { const m = Profile.me(); return m ? Awards.level(m.xp | 0).n > get().lv : false; },
    note, claim, bill, paid, pending: () => { const b = bank(); return b ? b.pg : 0; },
    merge(b, plus, v) { const a = get(), c = v && uid() ? settle(v, plus, a) : null; b = fix(b); const n = plus ? b : b.t > a.t ? b : a, mv = joinMap(a.mv, b.mv), own = [...new Set([...a.own, ...b.own])].filter(k => !(mv[k] < 0)); store.set('inv', { g: c ? c.g : plus ? num(a.g + b.g - START) : Math.max(a.g, b.g), s: c ? c.s : plus ? num(a.s + b.s) : Math.max(a.s, b.s), own, lv: Math.max(a.lv, b.lv), wg: Math.max(a.wg, b.wg), bg: n.bg || (plus ? a.bg : ''), de: n.de || (plus ? a.de : ''), home: Home.merge(a.home, b.home), t: Math.max(a.t, b.t), mv, dn: joinMap(a.dn, b.dn) }); },
    wear(id) { const t = ITEMS[id] ? ITEMS[id].t : 'a', i = get(); if (t === 'b' || t === 'd') { const k = t === 'b' ? 'bg' : 'de'; i[k] = i[k] === id ? '' : id; i.t = Date.now(); set(i); } else { const m = Profile.me(); Profile.save({ av: t === 'a' ? avSwap(m.av, id) : avWear(m.av, id) }); } },
    worn(id) { const i = get(); return i.bg === id || i.de === id || String((Profile.me() || {}).av).split('+').includes(id); }
  };
})();

/* сторінки: кейси, гардероб, рівні */
const Hub = (() => {
  const scene = id => { const s = SCENES[id]; return `<svg class="scn" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="g${id}" x2="0" y2="1">${s.sky.map((c, i) => `<stop offset="${[0, .55, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient></defs><path d="M0 0h100v100H0z" fill="url(#g${id})"/><g fill="#fff"><circle cx="20" cy="16" r="1.2"/><circle cx="44" cy="26" r="1"/><circle cx="82" cy="12" r="1.2"/><circle cx="62" cy="38" r=".9"/></g>${s.fx === 'planet' ? '<circle cx="68" cy="28" r="12" fill="#e0703a"/><ellipse cx="68" cy="28" rx="21" ry="5" fill="none" stroke="#ffe6b4" stroke-width="2.5" transform="rotate(-18 68 28)"/>' : s.fx === 'aurora' ? '<path d="M-5 40c20-24 30 6 52-12s34-6 60-20v18c-26 12-40 0-58 16S18 36-5 54z" fill="#3cffbe" opacity=".4"/>' : ''}<path d="M0 66q26-14 52-4t48-4v42H0z" fill="${s.hill}"/><path d="M0 78h100v22H0z" fill="${s.floor[0]}"/><path d="M58 78V64l12-12 12 12v14z" fill="#12081d" stroke="${s.huts[0]}" stroke-width="2.5"/><path d="M66 68h8v7h-8z" fill="#ffcf40"/>${s.fx === 'tree' ? '<path d="M14 82l18-24 18 24zM18 66l14-20 14 20z" fill="#30a85c"/><circle cx="32" cy="45" r="4" fill="#ffd700"/><circle cx="27" cy="62" r="2.5" fill="#ff2a6d"/><circle cx="36" cy="74" r="2.5" fill="#05d9e8"/>' : s.fx === 'weed' ? '<path d="M18 80c-8-12 8-18 0-32M34 80c8-10-6-16 2-26" stroke="#39c98a" stroke-width="5" fill="none" stroke-linecap="round"/>' : ''}<path d="M2 92h96" stroke="${s.x}" stroke-width="5" stroke-dasharray="3 5"/></svg>`; };
  const lights = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M4 34q46 44 92 0" stroke="#30a85c" stroke-width="4" fill="none"/><circle cx="16" cy="46" r="8" fill="#ff2a6d"/><circle class="pulse" cx="38" cy="58" r="8" fill="#ffd700"/><circle cx="62" cy="58" r="8" fill="#05d9e8"/><circle class="pulse" cx="84" cy="46" r="8" fill="#b6ff2e"/></svg>';
  const burst = `<svg viewBox="0 0 100 100" aria-hidden="true" stroke-width="5" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => `<path class="${i % 2 ? 'pulse' : ''}" transform="rotate(${i * 30} 50 50)" d="M50 ${i % 2 ? 34 : 38}V${i % 2 ? 8 : 18}" stroke="${['#ff2a6d', '#ffd700', '#05d9e8'][i % 3]}"/>`).join('')}<circle cx="50" cy="50" r="5" fill="#fff"/></svg>`;
  const thumb = id => { const t = ITEMS[id] ? ITEMS[id].t : 'a', m = Profile.me() || { av: 'imp', color: COLORS[0] }; if (t === 'b') return scene(id); if (t === 'd') return `<span class="emj">${id === 'dgar' ? lights : id === 'dfire' ? burst : DECO[id][0]}</span>`; return av(t === 'a' ? id : avBase(m.av) + '+' + id, m.color); };
  const price = n => `<span class="cn">${ICON.coin}${fmt(n)}</span>`, note = id => id === 'rking' ? 'Чемпіон тижня' : ITEMS[id].lv ? 'Рівень ' + PRIZE.indexOf(id) : ITEMS[id].ny ? 'Новорічний мішок' : 'Кейс';
  let tab = 'cases', slot = 'h', el = null, back = null;

  function open(t = 'cases', b) {
    if (!Profile.me()) return Profile.open(() => open(t, b)); if (b !== undefined) back = b; resetStage(); Snd.music('lobby'); $('#bHome').style.visibility = ''; where({ cases: 'Кейси', wear: 'Гардероб', levels: 'Рівні', home: 'Хата', top: 'Рейтинг', swap: 'Обмін' }[t]); tab = t; el = null; draw(); Host.line({ cases: 'case', wear: 'wear', levels: 'levels', home: Home.line(), top: 'top', swap: 'swap' }[t]);
  }
  function draw() {
    const top = el && el.isConnected ? screenEl.scrollTop : 0, pair = tab === 'top' || tab === 'swap', tabs = `<div class="hseg tabs">${(pair ? [['top', 'Рейтинг'], ['swap', 'Обмін']] : [['cases', 'Кейси'], ['wear', 'Гардероб'], ['levels', 'Рівні'], ['home', 'Хата']]).map(([k, n]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${n}${(k === 'levels' && Inv.ready()) || (k === 'swap' && Market.count()) ? '<i class="dot"></i>' : ''}</button>`).join('')}</div>`;
    el = show(`<div class="hub">${tabs}${pair ? Market.html(tab) : tab === 'cases' ? cases() : tab === 'wear' ? wear() : tab === 'home' ? Home.html() : levels()}</div>`); screenEl.scrollTop = top; tick(); if (tab === 'home') Home.bind(el, draw); if (pair) Market.bind(el);
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset; Snd.init(); if (tab === 'home' && Home.click(b, draw)) return; if ((tab === 'top' || tab === 'swap') && Market.click(b)) return; Snd.click();
      if (d.tab) { if (d.tab !== tab) open(d.tab); } else if (d.open) spin(d.open); else if (d.in) inside(d.in); else if (d.slot) { slot = d.slot; draw(); } else if (d.go) open(d.go); else if (d.i) { if (Inv.has(d.i)) { Inv.wear(d.i); Snd.pass(); draw(); } else toast(`${ITEMS[d.i].n}: ${ITEMS[d.i].lv ? 'нагорода за ' + PRIZE.indexOf(d.i) + '-й рівень' : ITEMS[d.i].ny ? 'шукай у Новорічному мішку' : 'шукай у кейсах'}`); } else if (b.id === 'take') take();
    };
  }
  const cases = () => `<p class="hint">Монетки дають за кожну гру й за нові рівні. Купити їх за гроші не можна.</p><div class="cases">${Object.entries(CASES).map(([k, c]) => `<article class="case" style="--c:${c.c}"><svg viewBox="0 -4 100 106" aria-hidden="true">${c.art}</svg><div><h3>${c.n}</h3><p>${c.ny ? 'Лише зимове та святкове' : k === 'pot' ? 'Більше шансів на рідкісне' : 'Усього потроху'}</p><div class="odds">${c.w.map((w, q) => `<span class="q${q}">${w}%</span>`).join('')}</div></div><button class="btn pk" data-open="${k}" ${Inv.coins() < c.p ? 'data-poor' : ''}>Відкрити ${price(c.p)}</button><button class="lnk" data-in="${k}">Що всередині</button></article>`).join('')}</div>
    <p class="hint odl">${RAR.map((r, q) => `<span class="q${q}">${r}</span>`).join('')}</p>`;
  const wear = () => { const m = Profile.me(), list = slot === 'a' ? [...AV_KEYS, ...Object.keys(ITEMS).filter(k => ITEMS[k].t === 'a')] : Object.keys(ITEMS).filter(k => ITEMS[k].t === slot), own = list.filter(k => Inv.has(k)); list.sort((a, b) => Inv.has(b) - Inv.has(a));
    return `<div class="fit">${av(m.av, m.color)}<b>${esc(m.name)}</b></div><div class="slots">${Object.entries(SLOT).map(([k, n]) => `<button data-slot="${k}" aria-pressed="${k === slot}">${n}</button>`).join('')}</div><p class="hint">Маєш ${own.length} з ${list.length}. Тапни річ, щоб одягти або зняти.</p><button class="lnk" data-go="swap">Обміняти речі з друзями</button><div class="items">${list.map(k => { const has = Inv.has(k), q = ITEMS[k] ? ITEMS[k].q : 0; return `<button data-i="${k}" class="it q${q} ${has ? '' : 'no'}" aria-pressed="${has && Inv.worn(k)}">${thumb(k)}<b>${ITEMS[k] ? ITEMS[k].n : AVATARS[k][0]}</b><small>${has ? Inv.worn(k) ? 'Одягнено' : '' : ICON.lock + note(k)}</small></button>`; }).join('')}</div>`; };
  const gift = n => { const p = PRIZE[n]; return typeof p === 'number' ? [`<span class="emj">${ICON.coin}</span>`, `${p} монеток`] : p[0] === '!' ? [`<svg viewBox="0 -4 100 106" aria-hidden="true">${CASES[p.slice(1)].art}</svg>`, CASES[p.slice(1)].n] : [thumb(p), ITEMS[p].n]; };
  const bar = m => { const L = Awards.level(m.xp | 0); return `<div class="lvb"><i style="--k:${L.k}"></i></div>`; };
  const levels = () => { const m = Profile.me(), L = Awards.level(m.xp | 0), lv = Inv.get().lv, rdy = L.n > lv; return `<div class="lvtop"><b class="num">${L.n}</b><div><h3>${L.title}</h3>${bar(m)}<small>${L.n >= Inv.MAX ? 'Вище вже нікуди' : `До рівня ${L.n + 1} ще ${fmt(Awards.need(L.n) - (m.xp | 0))} XP`}</small></div></div>${rdy ? `<button class="btn big pk go" id="take">Забрати нагороду за рівень ${lv + 1}</button>` : ''}<p class="hint">XP дають за будь-яке місце: чим вище місце й більше очок, тим більше XP.</p><ol class="lvl">${PRIZE.slice(2).map((_, i) => { const n = i + 2, [pic, t] = gift(n); return `<li class="${n <= lv ? 'got' : n <= L.n ? 'rdy' : ''}"><i>${n}</i>${pic}<span><b>${t}</b><small>${Awards.title(n)}</small></span><em>${n <= lv ? '✓' : n <= L.n ? 'Можна забрати' : ''}</em></li>`; }).join('')}</ol>`; };
  function inside(c) { const p = Inv.pool(c), w = CASES[c].w; openModal(`<div class="hd"><h2>${CASES[c].n}</h2><button class="ib" data-x aria-label="Закрити">✕</button></div>${[3, 2, 1, 0].map(q => { const l = p.filter(k => ITEMS[k].q === q); return `<h3 class="q${q}">${RAR[q]}: шанс ${w[q]}%</h3><div class="items sm">${l.map(k => `<div class="it q${q} ${Inv.has(k) ? '' : 'no'}">${thumb(k)}<b>${ITEMS[k].n}</b></div>`).join('')}</div>`; }).join('')}<p class="mt">Якщо річ уже є, частина монеток повернеться.</p>`); }
  function take() { const i = Inv.get(), n = i.lv + 1; if (Awards.level(Profile.me().xp | 0).n < n || n > Inv.MAX) return; i.lv = n; store.set('inv', i); const p = PRIZE[n]; if (typeof p === 'number') { Inv.earn(p); Inv.claim(n, p); Snd.coin(); Fx.confetti(innerWidth / 2, innerHeight * .5, 60, 560); toast(`Рівень ${n}: +${p} монеток`); Host.line('gift'); draw(); } else if (p[0] === '!') spin(p.slice(1), true); else { const r = Inv.give(p); prize(openModal(''), r, `Нагорода за рівень ${n}`); Host.line('gift'); draw(); } }

  /* барабан: річ уже видано до анімації, тож нічого не загубиться */
  function spin(c, free) {
    const r = Inv.open(c, free); if (!r) { Snd.wah(); Host.line('poor', {}, 'sad'); return toast(`Треба ${CASES[c].p} монеток. Зіграй ще гру!`); }
    const N = 38, W = 108, strip = Array.from({ length: N + 4 }, (_, i) => i === N ? r.id : Inv.roll(c)), d = openModal(`<h2>${CASES[c].n}</h2><div class="reel"><div class="strip">${strip.map(k => `<div class="it q${ITEMS[k].q}">${thumb(k)}</div>`).join('')}</div><i class="pin1"></i></div><p class="hint">Тапни, щоб не чекати</p>`), s = $('.strip', d); draw(); d.classList.add('sp');
    const end = N * W + W / 2 - $('.reel', d).clientWidth / 2 + R(-30, 30), T = 5200, born = performance.now(); let t0 = 0, // крутимо завжди: заради цього кейс і відкривають
      last = -1, done = false; const fin = () => { if (done || !d.isConnected) return; done = true; s.style.transform = `translateX(${-end}px)`; s.children[N].classList.add('hit'); Snd.lock(); setTimeout(() => { if (!d.isConnected) return; d.classList.remove('sp'); prize(d, r, '', free ? '' : c); }, 650); };
    $('.reel', d).onclick = () => { if (performance.now() - born > 900) fin(); }; // подвійний тап по «Відкрити» не обриває барабан
    (function step(t) { if (done || !d.isConnected) return; t0 = t0 || t; const k = Math.min(1, (t - t0) / T), x = end * (1 - (1 - k) ** 3.4), n = Math.floor((x + $('.reel', d).clientWidth / 2) / W); s.style.transform = `translateX(${-x}px)`; if (n !== last) { last = n; Snd.click(); } if (k < 1) requestAnimationFrame(step); else fin(); })(performance.now());
  }
  function prize(d, r, title, c) {
    const it = ITEMS[r.id], q = it.q, w = it.t; if (!d.isConnected) return; d.innerHTML = `<div class="prz q${q}"><small>${title || RAR[q]}</small><div class="glow">${thumb(r.id)}</div><h2>${it.n}</h2><p>${r.dup ? `Таке вже є. Повертаю ${r.back} монеток` : SLOT[w]}</p><div class="row c mt">${r.dup || Inv.worn(r.id) ? '' : `<button class="btn cy" id="pw">${w === 'b' || w === 'd' ? 'Поставити' : 'Одягти'}</button>`}${c ? `<button class="btn pk" id="pa">Ще ${price(CASES[c].p)}</button>` : ''}<button class="btn gh" data-x>Готово</button></div></div>`;
    if (r.dup) Snd.coin(); else if (q > 1) { Snd.fanfare(); Fx.confetti(innerWidth / 2, innerHeight * .45, 130, 760); if (q > 2) Fx.shake(.7); Motion.stamp(q > 2 ? 'Легендарна!' : 'Епічна!', q > 2 ? 'gold' : 'epic', { at: [innerWidth / 2, innerHeight * .2], hold: 1500 }); } else { Snd.right(); Fx.sparks(innerWidth / 2, innerHeight * .4, 30, '#ffd700'); } if (!title) Host.line(r.dup ? 'caseDup' : q > 1 ? 'caseGood' : 'caseOk', {}, 'clap');
    const a = $('#pw', d), b = $('#pa', d); if (a) a.onclick = () => { Snd.pass(); Inv.wear(r.id); closeModal(); if (el && el.isConnected) draw(); toast(w === 'b' || w === 'd' ? 'Глянь, як змінилось меню!' : 'Одягнено!'); }; if (b) b.onclick = () => { Snd.click(); spin(c); };
  }

  /* меню ☰ */
  function menu() {
    const m = Profile.me(), play = G.on || Net.S.on, t = (id, ic, n, on) => `<button class="mbt" data-m="${id}" ${on === undefined ? '' : `role="switch" aria-checked="${on}"`}>${ICON[ic]}<span>${n}</span>${on === undefined ? '' : '<i class="sw1"></i>'}</button>`;
    const d = openModal(`<div class="hd"><h2>Меню</h2><button class="ib" data-x aria-label="Закрити">✕</button></div>${m && !play ? `<button class="mecard wide" data-m="prof">${av(m.av, m.color)}<span><b>${esc(m.name)}</b><small>${Awards.label(m.xp | 0)}</small>${bar(m)}</span>${price(Inv.coins())}</button><div class="mgrid">${t('cases', 'box', 'Кейси')}${t('wear', 'shirt', 'Гардероб')}${t('levels', 'star', `Рівні${Inv.ready() ? '<i class="dot"></i>' : ''}`)}${t('home', 'house', 'Хата й бісик')}${t('top', 'cup', `Рейтинг${Week.ready() ? '<i class="dot"></i>' : ''}`)}${t('swap', 'swap', `Обмін${Market.count() ? '<i class="dot"></i>' : ''}`)}${t('prof', 'user', 'Профіль')}${t('hist', 'list', 'Історія матчів')}</div>` : ''}
      <div class="mset">${t('mute', Snd.muted ? 'mute' : 'sound', 'Звук', !Snd.muted)}${t('voice', 'voice', 'Голос Чорта', Voice.on)}<div class="mood"><b>Характер Чорта</b><div class="hseg">${[['soft', 'Лагідний'], ['evil', 'Злий']].map(([k, n]) => `<button data-m="${k}" aria-pressed="${Mood.soft === (k === 'soft')}">${n}</button>`).join('')}</div></div>${play ? '' : t('anim', 'star', 'Анімації', !REDUCED)}${document.fullscreenEnabled ? t('full', 'full', 'На весь екран', !!document.fullscreenElement) : ''}${t('help', 'help', 'Як грати')}</div>`);
    d.onclick = e => {
      const b = e.target.closest('[data-m]'); if (!b) return; const k = b.dataset.m, home = () => Lobby.open(); Snd.click();
      if (k === 'mute') { Snd.toggle(); if (Snd.muted) Voice.stop(); else setTimeout(() => Host.line('sound', {}, 'clap'), 250); b.setAttribute('aria-checked', !Snd.muted); b.firstChild.outerHTML = Snd.muted ? ICON.mute : ICON.sound; }
      else if (k === 'voice') { Voice.toggle(); b.setAttribute('aria-checked', Voice.on); if (Voice.on) Host.line('sound', {}, 'clap'); else toast('Голос вимкнено. Чорт бурмотітиме.'); }
      else if (k === 'soft' || k === 'evil') { if (Mood.soft !== (k === 'soft')) { Mood.set(k === 'soft'); $$('.mood button', d).forEach(x => x.setAttribute('aria-pressed', x === b)); if (!G.on) Host.line(k === 'soft' ? 'moodSoft' : 'moodEvil', {}, 'clap'); } }
      else if (k === 'full') { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (p) p.then(() => b.setAttribute('aria-checked', !!document.fullscreenElement), () => toast('Повний екран тут недоступний.')); }
      else if (k === 'anim') { store.set('calm', !REDUCED); location.reload(); }
      else if (k === 'help') help(); else { closeModal(); if (k === 'prof') Profile.open(home); else if (k === 'hist') Hist.open(home); else open(k, home); }
    };
  }
  function tick() { const m = Profile.me(), p = $('#bCoin'), on = !!m && !G.on && !Net.S.on; p.hidden = !on; if (on) { const h = price(Inv.coins()); if (p._h !== h) p.innerHTML = p._h = h; } $('#bMenu').classList.toggle('dot1', on && (Inv.ready() || Market.count() > 0 || Week.ready())); }
  $('#bMenu').innerHTML = ICON.menu; $('#bMenu').onclick = () => { Snd.click(); menu(); }; $('#bCoin').onclick = () => { Snd.init(); Snd.click(); open('cases', () => Lobby.open()); }; setInterval(tick, 700);
  /* що дала гра: показуємо на подіумі */
  const won = g => g ? `<div class="won"><b>+${g.xp} XP</b><span class="cn">${ICON.coin}+${g.coins}</span>${g.pet ? `<small>з них ${g.pet} приніс бісик</small>` : ''}<div class="wl"><small>${Awards.label(g.total)}</small><div class="lvb"><i style="--k:${Awards.level(g.total).k}"></i></div></div>${g.up && !G.online ? '<button class="btn sm cy" id="gft">Забрати нагороду</button>' : g.up ? '<small>Нагорода чекає в меню «Рівні»</small>' : ''}</div>` : '';
  return { open, menu, tick, won, bar, thumb, spin };
})();
