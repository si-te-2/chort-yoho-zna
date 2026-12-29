/* ============================================================
   РУХ: переходи між сценами, штампи, слова по одному, падіння зайвого,
   великі цифри, рядок на фоні та чекліст вечора.
   Якщо телефон просить менше руху або ми наздоганяємо кімнату,
   усе лишається на місці, просто без польотів.
   ============================================================ */
const Motion = (() => {
  const calm = () => REDUCED || document.hidden || (G.online && Net.behind > 0), put = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; document.body.append(d); return d; };
  const mq = put('', '<div><span></span><span></span></div>'); mq.id = 'mq'; let entry = '';
  const LOOK = { classic: ['rays', [255, 150, 40]], blitz: ['hazard', [255, 205, 40]], lie: ['dots', [255, 120, 160]], dirty: ['rings', [170, 240, 60]], draw: ['grid', [90, 205, 255]], auction: ['dots', [255, 196, 50]], boss: ['hazard', [255, 60, 30]], final: ['rings', [255, 70, 40]] };

  /* діагональ: золота, темна й кремова смуги проносяться через увесь екран */
  async function wipe(col = '#ffd23a') {
    if (calm()) return; const w = put('mwipe', `<i style="background:#fff3df"></i><i style="background:#1d0206"></i><i style="background:${col}"></i>`); Snd.whoosh();
    [...w.children].forEach((b, k) => b.animate([{ transform: 'translateX(-135%) skewX(-16deg)' }, { transform: 'translateX(0) skewX(-16deg)', offset: .42 + k * .02, easing: 'cubic-bezier(.5,0,.8,.4)' }, { transform: 'translateX(135%) skewX(-16deg)' }], { duration: 760, delay: [110, 60, 0][k], easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'both' }));
    setTimeout(() => w.remove(), 960); entry = 'zoom'; await wait(330);
  }
  /* хлист: стара сцена вилітає вбік, нова влітає слідом, по екрану летять смуги швидкості */
  async function whip() {
    if (calm()) return; const old = screenEl.firstElementChild, w = put('mwhip', Array.from({ length: 13 }, () => `<i style="top:${R(4, 92)}%;width:${R(18, 60)}%;height:${R(1.5, 4)}px;opacity:${R(.25, .8)}"></i>`).join('')); Snd.whoosh();
    [...w.children].forEach(b => b.animate([{ transform: 'translateX(110vw)' }, { transform: 'translateX(-120vw)' }], { duration: R(230, 420), delay: R(0, 110), easing: 'cubic-bezier(.4,0,.6,1)', fill: 'both' })); setTimeout(() => w.remove(), 620);
    if (old) old.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateX(-46vw) skewX(9deg)', opacity: 0 }], { duration: 170, easing: 'cubic-bezier(.6,0,.9,.5)', fill: 'forwards' }); entry = 'side'; await wait(165);
  }
  /* поява нової сцени: викликає show() */
  function enter(el) {
    const e = entry; entry = ''; if (REDUCED || !el) return; if (e === 'side') el.animate([{ transform: 'translateX(52vw) skewX(-9deg)', opacity: 0 }, { transform: 'translateX(-10px) skewX(2deg)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)' });
    else if (e === 'zoom') el.animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.2,.9,.3,1)' }); else if (!G.on) el.animate([{ transform: 'translateY(18px) scale(.98)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1)' });
  }

  /* штамп б'є з розмаху: удар, струс, кільце, конфеті */
  function stamp(text, kind = 'ok', { at, hold = 1050, big = 1, quiet } = {}) {
    const r = screenEl.getBoundingClientRect(), [x, y] = at || [r.left + r.width / 2, r.top + r.height * .34], d = put('stampx k-' + kind, '<b></b>'), b = d.firstChild; b.textContent = text; d.style.left = clamp(x, innerWidth * .3, innerWidth * .7) + 'px'; d.style.top = clamp(y, 90, innerHeight - 120) + 'px'; d.style.setProperty('--z', Math.min(big, innerWidth * .86 / Math.max(1, b.offsetWidth)));
    if (REDUCED) { setTimeout(() => d.remove(), hold + 300); return; } const k = R(-9, -5);
    b.animate([{ transform: `scale(3.6) rotate(${k - 9}deg)`, opacity: 0 }, { transform: `scale(2.2) rotate(${k - 5}deg)`, opacity: 1, offset: .3 }, { transform: `scale(.84) rotate(${k}deg)`, offset: .55 }, { transform: `scale(1.08) rotate(${k + 1}deg)`, offset: .75 }, { transform: `scale(1) rotate(${k}deg)` }], { duration: 330, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'forwards' });
    setTimeout(() => { if (!quiet) Snd.thud(); Fx.shake(kind === 'bad' ? 1.5 : 1.1); ring(x, y, COL[kind]); if (kind !== 'bad') Fx.confetti(x, y, 90, 560); else { Fx.sparks(x, y, 34, '#ff4a3a', 460); glitch(); } }, 175);
    setTimeout(() => { const s = kind === 'bad'; b.animate(s ? [{ transform: `rotate(${k}deg)` }, { transform: `translateY(-14px) rotate(${k - 3}deg)`, offset: .2 }, { transform: `translateY(90vh) rotate(${k + 38}deg)` }] : [{ transform: `rotate(${k}deg)`, opacity: 1 }, { transform: `scale(1.15) rotate(${k}deg)`, offset: .3 }, { transform: `scale(0) rotate(${k - 20}deg)`, opacity: 0 }], { duration: s ? 620 : 300, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' }).onfinish = () => d.remove(); }, hold);
  }
  const COL = { ok: '#8dff6a', bad: '#ff3a3a', gold: '#ffd23a', epic: '#d59bff' };
  function ring(x, y, c = '#ffd23a', n = 2) { if (REDUCED) return; for (let i = 0; i < n; i++) { const d = put('ringx'); d.style.cssText = `left:${x}px;top:${y}px;border-color:${c}`; d.animate([{ transform: 'scale(.1)', opacity: 1 }, { transform: `scale(${4.6 - i * 1.3})`, opacity: 0 }], { duration: 640 + i * 170, delay: i * 90, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'both' }).onfinish = () => d.remove(); } }
  function glitch(el = screenEl) { if (REDUCED) return; el.animate([{ translate: '0 0' }, { translate: '-9px 2px' }, { translate: '8px -3px' }, { translate: '-5px -2px' }, { translate: '4px 1px' }, { translate: '0 0' }], { duration: 260, easing: 'steps(6)' }); }

  /* текст вискакує по слову */
  function words(el, { from = 0, step = 42 } = {}) {
    if (!el || REDUCED) return el; let n = 0; const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), l = []; while (tw.nextNode()) if (tw.currentNode.nodeValue.trim() && !tw.currentNode.parentElement.closest('svg')) l.push(tw.currentNode);
    l.forEach(t => { const f = document.createDocumentFragment(); t.nodeValue.split(/(\s+)/).forEach(w => { if (!w.trim()) return f.append(w); const s = document.createElement('span'); s.className = 'kw'; s.textContent = w; s.style.animationDelay = from + n++ * step + 'ms'; f.append(s); }); t.replaceWith(f); }); return el;
  }
  /* зайве падає вниз, крутячись */
  function fall(el, { delay = 0, gone = true } = {}) {
    if (!el) return Promise.resolve(); if (calm()) { el.classList.add('fell'); return Promise.resolve(); } const s = Math.random() < .5 ? -1 : 1, x = R(20, 90) * s, r = R(16, 46) * s, H = innerHeight;
    el.style.position ||= 'relative'; el.style.zIndex = 4; const an = el.animate([{ transform: 'none' }, { transform: `translate(${x * .1}px,-16px) rotate(${r * -.12}deg)`, offset: .16, easing: 'cubic-bezier(.5,0,.9,.5)' }, { transform: `translate(${x}px,${H}px) rotate(${r}deg)`, opacity: .9 }], { duration: 780, delay, easing: 'ease-out', fill: 'forwards' }); return an.finished.then(() => { el.style.visibility = 'hidden'; an.cancel(); /* інакше невидима річ лишається далеко внизу й розтягує сторінку */ if (!gone || !el.isConnected) return; const h = el.offsetHeight, m = getComputedStyle(el).marginBottom; el.style.overflow = 'hidden'; el.style.minHeight = 0; return el.animate([{ height: h + 'px', marginBottom: m }, { height: 0, marginBottom: '-8px', paddingBlock: 0 }], { duration: 220, easing: 'ease-in-out', fill: 'forwards' }).finished; }).catch(() => {});
  }
  function count(el, to, ms = 700, f = v => fmt(v)) { if (!el) return; if (calm() || !to) { el.textContent = f(to); return; } const t0 = performance.now(); (function go(t) { const k = clamp((t - t0) / ms, 0, 1); el.textContent = f(to * (1 - (1 - k) ** 3)); if (k < 1 && el.isConnected) requestAnimationFrame(go); })(t0); }
  /* останні секунди: величезна цифра б'є за варіантами */
  function digit(s) { if (calm()) return; const d = put('digit' + (s < 3 ? ' hot' : '')); d.textContent = s; d.animate([{ transform: 'translate(-50%,-50%) scale(2.1)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: .4, offset: .25 }, { transform: 'translate(-50%,-50%) scale(.86)', opacity: 0 }], { duration: 900, easing: 'ease-out' }).onfinish = () => d.remove(); }
  /* рядок з контурних літер пливе за сценою */
  function line(t, c = '#ffb14a') { if (mq._t === t) return; mq._t = t; mq.classList.toggle('on', !!t); if (!t) return; mq.style.setProperty('--c', c); const s = (t.toUpperCase() + ' • ').repeat(Math.max(2, Math.ceil(26 / (t.length + 3)))); $$('span', mq).forEach(x => { x.textContent = s; }); mq.firstChild.style.animationDuration = Math.max(14, s.length * .55) + 's'; }
  const round = r => { const [p, c] = LOOK[r] || LOOK.classic; Stage.look(p, c); line(ROUND[r].name, `rgb(${c})`); };
  const segs = () => G.seqN > 1 ? `<div class="segs" aria-hidden="true">${Array.from({ length: G.seqN }, (_, i) => `<i class="${i < G.ri ? 'd' : i === G.ri ? 'n' : ''}"></i>`).join('')}</div>` : '';
  const host = up => { if (REDUCED) return; $('#host').animate(up ? [{ translate: '0 0' }, { translate: '0 -46px', scale: '.95 1.08' }, { translate: '0 0', scale: '1.08 .9' }, { translate: '0 -18px', scale: '1' }, { translate: '0 0' }] : [{ rotate: '0deg' }, { rotate: '-7deg' }, { rotate: '6deg' }, { rotate: '-4deg' }, { rotate: '0deg' }], { duration: up ? 620 : 420, easing: 'ease-out' }); };

  /* підсумок відповіді: зелений або червоний спалах і штамп. ok/has — функції від гравця */
  function result(ok, has, at) {
    const hs = humans(), me = G.online ? G.me : hs.length === 1 ? hs[0] : null, l = G.players, n = l.filter(ok).length, good = me ? ok(me) : n > 0; Stage.flash(good ? 'ok' : 'bad'); host(good);
    const t = me ? ok(me) ? pick(['Правильно!', 'Є!', 'В точку!']) : has(me) ? pick(['Мимо!', 'Не те!', 'Ой!']) : 'Запізно!' : n === l.length ? 'Усі знали!' : n ? `${n} з ${l.length}` : 'Усі мимо!'; stamp(t, good ? 'ok' : 'bad', { at: at && [at[0], at[1] - 34], big: .82 });
  }

  /* чекліст вечора у фіналі */
  function list() {
    const P = G.players, sum = f => P.reduce((a, p) => a + (f(p) || 0), 0), top = f => P.reduce((a, p) => f(p) > f(a) ? p : a, P[0]), b = top(p => p.s.best), q = P[0].s, l = [['Раундів зіграно', G.seqN], ['Запитань', q.ok + q.bad + q.none], ['Правильних відповідей', sum(p => p.s.ok)], ['Помилок', sum(p => p.s.bad)], ['Не встигли', sum(p => p.s.none)], ['Найдовша серія', b.s.best], ['Пакостей кинуто', sum(p => p.s.sent)], ['Очок украдено', fmt(sum(p => p.s.stole))]].filter(x => x[1] && x[1] !== '0');
    return `<div class="evl"><h2>Що було цього вечора</h2><ul>${l.map(([t, v], i) => `<li style="--i:${i}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="6"/><path d="M7 12.500l3.500 3.500L17 8.500"/></svg><span>${t}</span><b>${esc(v)}</b></li>`).join('')}</ul></div>`;
  }
  function tickList(el) { const c = $('.evl', el); if (!c) return; const li = $$('li', c); li.forEach((x, i) => setTimeout(live(() => { x.classList.add('on'); Snd.lock(); }), REDUCED ? 0 : 500 + i * 230)); setTimeout(live(() => { if (!c.isConnected) return; c.insertAdjacentHTML('beforeend', `<em class="evs">${G.seqN}/${G.seqN}</em>`); Snd.thud(); if (!REDUCED) { const [x, y] = mid($('.evs', c)); $('.evs', c).animate([{ transform: 'scale(4) rotate(-26deg)', opacity: 0 }, { transform: 'scale(.85) rotate(-8deg)', opacity: 1, offset: .6 }, { transform: 'scale(1) rotate(-8deg)' }], { duration: 330 }); Fx.confetti(x, y, 70, 420); } }), REDUCED ? 0 : 750 + li.length * 230); }
  const reset = () => { entry = ''; line(''); Stage.look('', [255, 150, 40]); $$('.stampx,.digit,.ringx,.mwipe,.mwhip').forEach(x => x.remove()); };
  return { wipe, whip, enter, stamp, ring, glitch, words, fall, count, digit, line, round, segs, host, result, list, tickList, reset };
})();
