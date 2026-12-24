/* ============================================================
   ДОДАТКИ: чортове колесо, підмога, реакції, досягнення, «не тикай Чорта»
   ============================================================ */
/* ---------- чортове колесо: змінює правила раунду ---------- */
const multOf = r => ROUND[r].mult * (G.twist === 'x2' ? 2 : 1);
async function wheel(r) {
  const n = TWISTS.length, ok = TWISTS.map((_, i) => i).filter(i => !(r === 'auction' && TWISTS[i][0] === 'ammo') && i !== G.lastTwist), win = await decide(() => pick(ok)), step = 360 / n, P = (a, d) => { const x = (a - 90) * Math.PI / 180; return `${100 + Math.cos(x) * d} ${100 + Math.sin(x) * d}`; }; G.lastTwist = win;
  const el = show(`<div class="wh"><h2>Чортове колесо</h2><div class="wbox"><svg viewBox="0 0 200 200" class="wsvg" aria-hidden="true">${TWISTS.map((t, i) => `<path d="M100 100L${P(i * step, 94)}A94 94 0 0 1 ${P((i + 1) * step, 94)}z" fill="${t[2]}" stroke="#1a0c26" stroke-width="2.5"/><text transform="rotate(${(i + .5) * step} 100 100) translate(100 32) rotate(90)" text-anchor="middle" dominant-baseline="middle" dx="9">${t[1].split(' ').length > 1 && t[1].length > 11 ? t[1].split(' ').map((w, k, a) => a.length === 2 ? `<tspan x="9" dy="${k ? 9 : -4}">${w}</tspan>` : k === 0 ? `<tspan x="9" dy="-4">${w}</tspan>` : k === 1 ? `<tspan x="9" dy="9">${a.slice(1).join(' ')}</tspan>` : '').join('') : t[1]}</text>`).join('')}<circle cx="100" cy="100" r="17" fill="#1a0c26" stroke="#ffd700" stroke-width="4"/><path d="M92 98c-6-7-5-13-2-16 2 6 5 7 9 9m9 7c6-7 5-13 2-16-2 6-5 7-9 9" fill="#ffd700"/><circle cx="95" cy="101" r="2" fill="#fff"/><circle cx="105" cy="101" r="2" fill="#fff"/><path d="M94 107q6 4 12 0" stroke="#fff" stroke-width="2" fill="none"/></svg><i class="wptr"></i></div><div class="cap wres"></div></div>`), svgE = $('.wsvg', el);
  Host.look($('.wbox', el)); Host.line('wheel', {}, 'evil'); await wait(700); const turn = 360 * 6 - (win + .5) * step + R(-step * .32, step * .32); svgE.style.transform = `rotate(${turn}deg)`; const D = 5200, t0 = performance.now(); let last = 0; const tk = G.tk;
  (function tick() { if (tk !== G.tk || !svgE.isConnected) return; const k = (performance.now() - t0) / D; if (k >= 1) return; const m = new DOMMatrix(getComputedStyle(svgE).transform), a = Math.round((Math.atan2(m.b, m.a) * 180 / Math.PI + 360) / step); if (a !== last) { last = a; Snd.hover(); Snd.click(); } requestAnimationFrame(tick); })(); await wait(D + 250);
  const [k, name, col, desc] = TWISTS[win]; G.twist = k; $('.wres', el).innerHTML = `<span><b style="color:${col}">${name}</b><br><small>${desc}</small></span>`; Snd.right(); Fx.confetti(...mid($('.wbox', el)), 90); await Host.line('W_' + k); await wait(900);
  if (k === 'ammo') G.players.forEach(p => { p.charges = Math.min(4, p.charges + 2); });
  if (k === 'gift' || k === 'tax') { const rk = rank(); G.players.forEach(p => { p.prev = p.score; }); if (k === 'gift') rk[rk.length - 1].score += 800; else { const cut = Math.round(rk[0].score * .15), part = Math.floor(cut / (rk.length - 1)); rk[0].score -= part * (rk.length - 1); rk.slice(1).forEach(p => { p.score += part; }); } await board(); }
}

/* ---------- «Пекельні новини»: коротка сатира між раундами ---------- */
async function news() {
  const n = await decide(() => { let s = store.get('seenN', []); if (!Array.isArray(s)) s = []; let f = NEWS.map((_, i) => i).filter(i => !s.includes(i)); if (!f.length) { s = []; f = NEWS.map((_, i) => i); } const k = pick(f); store.set('seenN', [...s, k]); return k; }), t = Mood.news(n), run = shuffle((Mood.soft ? SOFTNEWS : NEWS).filter(x => x !== t)).slice(0, 3).join('   ✦   ');
  where('Пекельні новини'); Snd.music(null); Voice.preload([t]); const el = show(`<div class="news"><div class="nh"><b>Пекельні новини</b><span class="live">Наживо</span></div><p class="nt" aria-live="polite"></p><div class="tick"><span>${run}</span></div></div>${G.online ? '' : '<div class="ctr"><button class="btn gh" id="nskip">Далі</button></div>'}`); Snd.fanfare();
  let skip; const cut = new Promise(r => { skip = r; }), b = $('#nskip', el); if (b) b.onclick = live(() => { Snd.click(); Voice.stop(); skip(1); });
  await Promise.race([cut, (async () => { await Host.line('newsIn', {}, 'clap'); if (!el.isConnected) return; $('.nt', el).textContent = t; $('.nt', el).classList.add('on'); Snd.whoosh(); await Host.say(pick(['Без коментарів.', 'Джерело: чув у казані.', 'Усі збіги випадкові. Майже.', 'Читаю, як написано.']), 'sly', t, true); await wait(t.length * 48); for (let k = 0; Voice.playing && k < 60; k++) await wait(150); await wait(900); })()]);
}

/* ---------- підмога: одна штука кожного виду на гру ---------- */
const HELPS = { half: ['Сокира', 'Прибирає дві хибні', '<path d="M14 54L40 22" stroke="#c78d4a" stroke-width="7" stroke-linecap="round"/><path d="M34 12c10-8 22-4 24 8-2 10-10 16-18 14l-10-12z" fill="#cfd8e3"/>'], freeze: ['Морозилка', '+6 секунд', '<path d="M32 6v52M9 19l46 26M55 19L9 45M32 14l-7-6m7 6l7-6M32 50l-7 6m7-6l7 6" stroke="#9ff6ff" stroke-width="5" stroke-linecap="round" fill="none"/>'], dbl: ['Ва-банк', 'Подвоїть очки', '<path d="M32 4l24 28-24 28L8 32z" fill="#ff5c8f"/><text x="32" y="41" text-anchor="middle" font-family="Show,sans-serif" font-size="24" fill="#fff">×2</text>'] };
function helpBar(Q, p, ob, btns, api) {
  if (Q.r === 'blitz' || !p.help) return; const have = Object.keys(HELPS).filter(k => p.help[k]); if (!have.length) return;
  const d = document.createElement('div'); d.className = 'helps'; d.innerHTML = have.map(k => `<button data-h="${k}" title="${HELPS[k][1]}"><svg viewBox="0 0 64 64" aria-hidden="true">${HELPS[k][2]}</svg><span><b>${HELPS[k][0]}</b><small>${HELPS[k][1]}</small></span></button>`).join(''); ob.after(d);
  d.onclick = live(e => { const b = e.target.closest('button'); if (!b || b.disabled || api.over()) return; const k = b.dataset.h; p.help[k] = 0; p.s.helps = (p.s.helps || 0) + 1; $$('button', d).forEach(x => { x.disabled = true; }); b.classList.add('used'); Fx.sparks(...mid(b), 24);
    if (k === 'half') { const bad = shuffle(btns.filter(x => !Q.opts[+x.dataset.i].ok)).slice(0, 2); bad.forEach(x => { x.classList.add('gone'); x.disabled = true; }); Snd.thud(); Fx.shake(1); } if (k === 'freeze') { api.add(6); Snd.shield(); } if (k === 'dbl') { api.dbl(); Snd.crown(); $('.hud', ob.parentNode)?.insertAdjacentHTML('beforeend', '<span class="tag p pin">Ва-банк ×2</span>'); } Host.line('help_' + k, {}, 'evil'); });
}

/* ---------- реакції онлайн ---------- */
const REACT = ['😂', '🔥', '😱', '👏', '💀', '🥟']; let reactAt = 0;
function floatReact(pid, i) { const p = (G.on ? G.players : Net.S.ps).find(x => x.pid === pid); if (!p || !REACT[i]) return; const d = document.createElement('div'); d.className = 'rfly'; d.style.left = R(12, 78) + '%'; d.innerHTML = `${av(p.av, p.color)}<b>${REACT[i]}</b>`; document.body.append(d); Snd.pass(); setTimeout(() => d.remove(), 2600); }
$('#bReact').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M8.5 9.500h.01M15.5 9.500h.01M7.5 14c2 3.5 7 3.5 9 0"/></svg>'; $('#reacts').innerHTML = REACT.map((r, i) => `<button data-r="${i}" aria-label="Реакція ${r}">${r}</button>`).join('');
$('#bReact').onclick = () => { Snd.click(); $('#reacts').classList.toggle('on'); };
$('#reacts').onclick = e => { const b = e.target.closest('button'); if (!b || performance.now() - reactAt < 350) return; reactAt = performance.now(); Net.react(+b.dataset.r); floatReact(Net.S.pid, +b.dataset.r); };
setInterval(() => { $('#bReact').hidden = !Net.S.on; if (!Net.S.on) $('#reacts').classList.remove('on'); }, 500);

/* ---------- Чорта можна тицьнути ---------- */
$('#poke').onclick = () => { Snd.init(); const n = store.get('pokes', 0) + 1; store.set('pokes', n); Host.boop(); Fx.sparks(...mid($('#poke')), 14); if (n === 13) Awards.give('poke'); if (!Host.talking && !G.asking) Host.line('poke'); };

/* ---------- досягнення та рівні ---------- */
const Awards = (() => {
  const LIST = [ // [id, назва, умова словами, перевірка після гри]
    ['first', 'Перша кров', 'Зіграй першу гру', c => c.games >= 1], ['win', 'Коронація', 'Виграй гру', c => c.won], ['ten', 'Постійний клієнт', 'Зіграй 10 ігор', c => c.games >= 10], ['wins5', 'П’ять корон', 'Виграй 5 ігор', c => c.wins >= 5],
    ['streak5', 'Палає!', '5 правильних поспіль', c => c.s.best >= 5], ['clean', 'Без плям', 'Жодної помилки за гру', c => !c.s.bad && !c.s.none && c.s.ok > 3], ['zero', 'Чорт його зна', 'Жодної правильної за гру', c => !c.s.ok], ['thief', 'Золоті ручки', 'Вкрадь 1000 очок за гру', c => c.s.stole >= 1000],
    ['mirror', 'Дзеркало душі', 'Відбий пакість щитом', c => c.s.refl > 0], ['victim', 'Боксерська груша', 'Отримай 3 пакості за гру', c => c.s.recv >= 3], ['back', 'З попелу', 'З останнього місця в переможці', c => c.won && c.p.worst === c.n && c.n > 2], ['bet', 'Шулер', 'Виграй ставками 1000', c => c.s.betW >= 1000],
    ['blitz', 'Детектор брехні', 'Бліц без помилок', c => c.s.blitz >= 3 && !c.s.blitzBad], ['helps', 'Усі засоби', 'Використай усю підмогу', c => c.s.helps >= 3], ['online', 'Павутина', 'Зіграй онлайн', c => G.online], ['poke', 'Чортова дюжина', 'Тицьни Чорта 13 разів', () => false]
  ], TITLES = ['Немовля пекла', 'Чортеня-стажер', 'Носій казана', 'Підручний кочегара', 'Майстер пакостей', 'Ловець душ', 'Нічний наглядач', 'Викрадач місяця', 'Радник із підлості', 'Барон безодні', 'Гроза казанів', 'Повелитель сковорідок', 'Комендант пекла', 'Шеф темряви', 'Князь каверз', 'Володар вил', 'Міністр паніки', 'Магістр хаосу', 'Граф сірки', 'Адмірал лави', 'Нічний король', 'Імператор інтриг', 'Жах бухгалтерії', 'Той, кого не питають', 'Заступник Чорта', 'Права рука Чорта', 'Головний по пеклу', 'Чорт у відставці', 'Архічорт', 'Легенда пекла'];
  const got = () => { const g = store.get('awards', []); return Array.isArray(g) ? g : []; }, need = l => l < 12 ? 30 * l * (l + 1) : 3960 + (l - 11) * 700; let queue = [], busy = false;
  const level = xp => { let l = 0; while (l < TITLES.length - 1 && xp >= need(l + 1)) l++; return { n: l + 1, title: TITLES[l], k: l === TITLES.length - 1 ? 1 : (xp - need(l)) / (need(l + 1) - need(l)) }; };
  async function run() { if (busy) return; busy = true; while (queue.length) { const [h, t] = queue.shift(), d = $('#ach'); d.innerHTML = `${ICON.crown}<span><b>${h}</b><small>${t}</small></span>`; d.classList.add('on'); Snd.crown(); Fx.sparks(innerWidth / 2, 90, 30, '#ffd700'); await new Promise(r => setTimeout(r, 2700)); d.classList.remove('on'); await new Promise(r => setTimeout(r, 400)); } busy = false; }
  const give = id => { const g = got(), a = LIST.find(x => x[0] === id); if (!a || g.includes(id)) return false; store.set('awards', [...g, id]); queue.push([a[1], a[2]]); run(); return true; };
  return { give, level, need, title: n => TITLES[n - 1], label: xp => { const l = level(xp); return `Рівень ${l.n}: ${l.title}`; }, note(h, t) { queue.push([h, t]); run(); }, check(c) { return LIST.filter(a => a[3](c)).map(a => give(a[0])).some(Boolean); }, html() { const g = got(); return `<h3>Досягнення: ${g.length} з ${LIST.length}</h3><div class="achs">${LIST.map(a => `<div class="${g.includes(a[0]) ? 'has' : ''}">${ICON.crown}<span><b>${a[1]}</b><small>${a[2]}</small></span></div>`).join('')}</div>`; } };
})();
