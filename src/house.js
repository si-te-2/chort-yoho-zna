/* ============================================================
   ХАТА В ПЕКЛІ ТА ДОМАШНІЙ БІСИК
   Хата — рядок цифр «речі-бісик», його видно друзям в онлайн-кімнаті
   ============================================================ */
const HOUSE = { // [назва, ціна]; перший варіант безкоштовний, малюнки в homeart.js
  wall: ['Стіни', [['Голі камені', 0], ['Червоні ромби', 80], ['Нічне небо', 150], ['Золота парча', 400], ['Вишиванка', 180], ['Дерев’яний зруб', 120], ['Неонова ніч', 350]]],
  win: ['Вікно', [['Вид на лаву', 0], ['Вид на місяць', 70], ['Вид на море', 120], ['Вид на сусіда', 90], ['Вид на Карпати', 140], ['Вид на нічне місто', 160], ['Вид у космос', 300]]],
  pic: ['На стіні', [['Порожньо', 0], ['Портрет Чорта', 100], ['Килим на стіні', 130], ['Куплений диплом', 60], ['Годинник із зозулею', 120], ['Плазма з футболом', 280], ['Гітара', 150]]],
  lamp: ['Світло', [['Свічка', 0], ['Лампочка Ілліча', 40], ['Диско-куля', 220], ['Кришталева люстра', 350], ['Гірлянда', 110], ['Гарбузовий ліхтар', 130], ['Неонова вивіска', 280]]],
  bed: ['Спальне місце', [['Купа соломи', 0], ['Розкладачка', 60], ['Казан-джакузі', 200], ['Ліжко з балдахіном', 450], ['Гамак', 130], ['Піч із лежанкою', 300], ['Ліжко-болід', 380]]],
  table: ['Стіл', [['Ящик', 0], ['Стіл із борщем', 90], ['Геймерський стіл', 260], ['Казино-стіл', 320], ['Акваріум', 230], ['Піаніно', 300], ['Аркадний автомат', 380]]],
  rug: ['Підлога', [['Без килима', 0], ['Бабусин половик', 50], ['Вишитий рушник', 110], ['Килим із вогню', 240], ['Плюшевий ведмідь', 160], ['Танцпол', 280], ['Калюжа з качечкою', 70]]],
  toy: ['Куточок', [['Порожньо', 0], ['Кактус', 45], ['Ялинка', 140], ['Скриня зі скарбами', 300], ['Бочка огірків', 90], ['Кіт у кріслі', 260], ['Золотий трон', 480]]]
};
const HKEYS = Object.keys(HOUSE);
const FOOD = { coal: ['Вуглик', 10, 15, 4], var: ['Вареник', 25, 35, 11], borsch: ['Борщ', 60, 70, 28], cake: ['Торт', 150, 100, 75] }; // назва, ціна, ситість, ріст
const PSTAGE = [[0, 'Іскорка'], [40, 'Бісеня'], [140, 'Чортик'], [350, 'Бісяра'], [800, 'Архібіс']], PCOL = ['#e0245e', '#ff8a1f', '#1fb58f', '#4a8cff', '#a05cff', '#f2c21a'];
const petStage = x => { let s = 0; PSTAGE.forEach(([n], i) => { if (x >= n) s = i; }); return s; };
/* бісик росте: більшає, з’являються ріжки, хвіст, крила, корона */
function petArt(st, col, full = 100, cls = '') {
  return HArt.pet(st, PCOL[col] || PCOL[0], full < 25, cls);
}
/* код хати: 8 цифр речей, далі рівень і колір бісика */
const okHouse = h => /^[0-6]{8}[0-4][0-5]$/.test(h) ? h : '';
function roomArt(h, petName = '', full = 100) {
  h = okHouse(h) || '0000000000'; const n = Object.fromEntries(HKEYS.map((k, i) => [k, +h[i]])), st = +h[8], sc = [.7, .78, .88, 1, 1.12][st];
  return `<svg class="hsvg" viewBox="0 0 360 260" role="img" aria-label="Хата в пеклі">${HArt.room(n)}</svg><div class="petw" style="--s:${sc}"><button id="pet" aria-label="Погладити бісика">${petArt(st, +h[9], full)}</button>${petName ? `<b>${esc(petName)}</b>` : ''}</div>`;
}
const Home = (() => {
  const DAY = 864e5, get = () => Inv.get().home, fullNow = p => clamp(Math.round(p.f - (Date.now() - p.at) / DAY * 40), 0, 100); // за два з половиною дні зголодніє, але нікуди не втече
  const put = f => { const i = Inv.get(); f(i.home, i); i.home.t = Date.now(); Inv.set(i); }, code = (h = get()) => HKEYS.map(k => h.set[k] || 0).join('') + petStage(h.pet.x) + h.pet.c;
  const buy = (n, f) => { const i = Inv.get(); if (i.g - i.s < n) { Snd.wah(); Host.line('poor', {}, 'sad'); toast(`Треба ${n} монеток. Зіграй ще гру!`); return false; } i.s += n; Inv.note(0, n); f(i.home); i.home.t = Date.now(); Inv.set(i); return true; };
  let slot = 'pet', el = null;
  const TALK = [['Їстоньки… Хоч вуглик!', 'Живіт співає романси.', 'Я вже дивлюся на твої шкарпетки.'], ['Гладь ще!', 'Мур. Тобто гар-р.', 'Ти мій улюблений грішник.', 'Коли в гру?', 'Я підріс? Скажи, що підріс!'], ['Ням! Ще!', 'Оце я розумію, господар!', 'Смачно, аж ріжки сверблять.']], talk = k => { const b = $('.ptalk', el); if (!b) return; b.textContent = pick(TALK[k]); b.classList.add('on'); clearTimeout(talk.t); talk.t = setTimeout(() => b.classList.remove('on'), 2600); };
  function html() {
    const h = get(), p = h.pet, full = fullNow(p), st = petStage(p.x), nx = PSTAGE[st + 1], own = k => h.own;
    return `<div class="hroom">${roomArt(code(h), p.n, full)}<div class="ptalk" role="status"></div></div><div class="slots hsl">${[['pet', 'Бісик'], ...HKEYS.map(k => [k, HOUSE[k][0]])].map(([k, n]) => `<button data-hs="${k}" aria-pressed="${k === slot}">${n}</button>`).join('')}</div>${slot === 'pet' ? `<div class="pinfo"><div><b>${esc(p.n)}</b><small>${PSTAGE[st][1]}${nx ? `, до «${nx[1]}» ще ${nx[0] - p.x}` : ', далі тільки слава'}</small><div class="lvb"><i style="--k:${nx ? (p.x - PSTAGE[st][0]) / (nx[0] - PSTAGE[st][0]) : 1}"></i></div></div><div><b>Ситість ${full}%</b><small>${full < 25 ? 'Голодний, але не ображається' : 'Задоволений'}</small><div class="lvb fd"><i style="--k:${full / 100}"></i></div></div></div>
      <div class="foods">${Object.entries(FOOD).map(([k, [n, c]]) => `<button data-food="${k}"><span>${HArt.FOODS[k]}</span><b>${n}</b><span class="cn">${ICON.coin}${c}</span></button>`).join('')}</div><p class="hint">Ситий бісик приносить після гри +${(st + 1) * 3} монеток. Голодний просто чекає.</p><div class="row c"><div class="pcols">${PCOL.map((c, i) => `<button data-pc="${i}" style="--c:${c}" aria-label="Колір ${i + 1}" aria-pressed="${i === p.c}"></button>`).join('')}</div><button class="btn sm gh" id="pn">Перейменувати</button></div>`
      : `<div class="items">${[0, 4, 5, 6, 1, 2, 3].map(i => { const [n, c] = HOUSE[slot][1][i]; const has = !c || h.own.includes(slot + i), on = (h.set[slot] || 0) === i, t = code(h).split(''); t[HKEYS.indexOf(slot)] = i; return `<button class="it q${c > 300 ? 3 : c > 180 ? 2 : c > 60 ? 1 : 0}" data-buy="${i}" aria-pressed="${on}"><span class="hth">${HArt.thumb(slot, i)}</span><b>${n}</b>${i > 3 && !has ? '<em class="nw">Нове</em>' : ''}<small>${on ? 'Стоїть' : has ? 'Поставити' : `<span class="cn">${ICON.coin}${c}</span>`}</small></button>`; }).join('')}</div>`}`;
  }
  function bind(e, redraw) {
    el = e; const sl = $('.hsl', e), on = sl && $('[aria-pressed=true]', sl); if (on) sl.scrollLeft = on.offsetLeft - sl.offsetLeft - (sl.clientWidth - on.offsetWidth) / 2; const p0 = $('#pet', e); if (p0) p0.onclick = () => { Snd.boing(); Fx.sparks(...mid(p0), 14, '#ff8ac0'); p0.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15,.85)' }, { transform: 'scale(.92,1.1)' }, { transform: 'scale(1)' }], { duration: 420 }); talk(fullNow(get().pet) < 25 ? 0 : 1); };
  }
  function click(b, redraw) { // true — клік був наш
    const d = b.dataset; if (d.hs) { slot = d.hs; redraw(); return true; }
    if (d.food) { const [, c, f, x] = FOOD[d.food], was = petStage(get().pet.x); if (fullNow(get().pet) >= 100) { toast('Бісик ситий по самі ріжки. Приходь пізніше.'); return true; } if (buy(c, h => { h.pet.f = clamp(fullNow(h.pet) + f, 0, 100); h.pet.at = Date.now(); h.pet.x += x; })) { const now = petStage(get().pet.x), a = mid(b); redraw(); const t = $('#pet'), fly = document.createElement('div'); fly.className = 'fly'; fly.style.cssText = 'width:54px;margin:-27px'; fly.innerHTML = HArt.FOODS[d.food]; document.body.append(fly); arc(fly, a, mid(t), 560, 110, [1, .5]); setTimeout(() => { fly.remove(); Snd.rub(); Snd.coin(3); Fx.sparks(...mid(t), 16, '#ffd700'); talk(2); }, 560); if (now > was) { Snd.fanfare(); Fx.confetti(innerWidth / 2, innerHeight * .4, 120, 700); toast(`Бісик виріс! Тепер це ${PSTAGE[now][1]}.`); } } return true; }
    if (d.pc) { put(h => { h.pet.c = +d.pc; }); Snd.pass(); redraw(); return true; }
    if (d.buy) { const i = +d.buy, [n, c] = HOUSE[slot][1][i], has = !c || get().own.includes(slot + i); if (has) { put(h => { h.set[slot] = i; }); Snd.pass(); redraw(); } else if (buy(c, h => { h.own.push(slot + i); h.set[slot] = i; })) { Snd.crown(); redraw(); Fx.sparks(...mid($(".hsvg")), 40, '#ffd700'); Host.line('buy', {}, 'clap'); } return true; }
    if (b.id === 'pet') return true;
    if (b.id === 'pn') { const m = openModal(`<h2>Як звати бісика?</h2><form id="pf"><input id="pnm" maxlength="14" value="${esc(get().pet.n)}" autocomplete="off" aria-label="Ім’я бісика"><div class="row c mt"><button class="btn pk" type="submit">Зберегти</button></div></form>`); $('#pf', m).onsubmit = e => { e.preventDefault(); const v = $('#pnm', m).value.trim().slice(0, 14); if (v) put(h => { h.pet.n = v; }); closeModal(); Snd.lock(); redraw(); }; return true; }
    return false;
  }
  /* у гості: хата іншого гравця з кімнати; у ботів вона випадкова, але стала */
  function visit(p) { let h = okHouse(p.h || ''); if (!h) { let s = 7; for (const c of p.name) s = (s * 31 + c.charCodeAt(0)) >>> 0; h = HKEYS.map((_, i) => (s >>> i * 3) % 7).join('') + (s % 5) + (s % 6); } const d = openModal(`<div class="hd"><h2>${esc(p.name)}: хата</h2><button class="ib" data-x aria-label="Закрити">✕</button></div><div class="hroom">${roomArt(h)}</div><p class="mt">${pick(['Капці стоять рівно. Підозріло.', 'Пахне борщем і сіркою.', 'Чайник уже свистить.', 'На порозі напис: «Без сала не заходити».'])}</p>`); const t = $('#pet', d); t.onclick = () => { Snd.boing(); Fx.sparks(...mid(t), 14, '#ff8ac0'); }; Host.line('guest'); }
  /* після гри ситий бісик приносить монетки */
  const bonus = () => { const p = get().pet; return fullNow(p) >= 25 ? (petStage(p.x) + 1) * 3 : 0; };
  return { html, bind, click, visit, code, bonus, line: () => slot === 'pet' ? 'petHi' : 'houseHi', set slot(v) { slot = v; }, fix(o) { o = o && typeof o === 'object' ? o : {}; const p = o.pet || {}, own = (Array.isArray(o.own) ? o.own : []).filter(x => { const m = /^([a-z]+)(\d+)$/.exec(x); return m && Object.hasOwn(HOUSE, m[1]) && +m[2] > 0 && !!HOUSE[m[1]][1][+m[2]]; }), set = {}; HKEYS.forEach(k => { const v = o.set ? o.set[k] | 0 : 0; set[k] = v && own.includes(k + v) ? v : 0; }); return { own: [...new Set(own)], set, pet: { n: String(p.n || 'Бісик').slice(0, 14), x: clamp(p.x | 0, 0, 1e6), f: clamp(+p.f >= 0 ? +p.f : 60, 0, 100), at: +p.at || Date.now(), c: clamp(p.c | 0, 0, 5) }, t: +o.t || 0 }; },
    merge(a, b) { const n = b.t > a.t ? b : a, own = [...new Set([...a.own, ...b.own])]; return { ...n, own, pet: { ...n.pet, x: Math.max(a.pet.x, b.pet.x) } }; } };
})();
