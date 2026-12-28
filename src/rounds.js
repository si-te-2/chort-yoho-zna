/* ============================================================
   ШАЛЕНІ РАУНДИ: «Вигадай Брехню», «Намалюй Пальцем», бос-бій,
   хабар, образи Чорта, прожарка та нові пакості
   ============================================================ */
Object.assign(ROUND, {
  lie:  { name: 'Вигадай Брехню', no: 'Раунд', mult: 1, sh: '#8a1f6b', rules: ['Напиши брехню, схожу на правду', 'Хто повірив, дарує тобі 500', 'Знайдеш правду — плюс 1000'] },
  draw: { name: 'Намалюй Пальцем', no: 'Раунд', mult: 1, sh: '#1c5f8f', rules: ['Один малює слово, решта вгадує', 'Швидше вгадав — більше очок', 'Художнику 300 за кожного, хто впізнав'] },
  boss: { name: 'Бос-бій', no: 'Раунд', mult: .5, sh: '#7a0010', rules: ['Усі разом проти Чорта', 'Правильна відповідь б’є, помилка лікує', 'Переможете — усім по 1000'] }
});
/* які раунди сьогодні: спершу ті, що давно не грали */
const SPEC = ['lie', 'draw', 'boss', 'blitz', 'auction'];
const planShow = async n => n === 3 ? ['classic', 'dirty', 'final'] : n === 8 ? ['classic', 'blitz', 'lie', 'dirty', 'draw', 'auction', 'boss', 'final'] : decide(() => {
  let s = store.get('seenR', []); if (!Array.isArray(s)) s = []; const got = [...SPEC].sort((a, b) => s.indexOf(a) - s.indexOf(b)).slice(0, n - 3); store.set('seenR', [...s.filter(x => !got.includes(x)), ...got]);
  return n === 4 ? ['classic', got[0], 'dirty', 'final'] : ['classic', got[0], 'dirty', got[1], 'final'];
});
const pickSeen = (key, len, n) => { let s = store.get(key, []); if (!Array.isArray(s)) s = []; const all = Array.from({ length: len }, (_, i) => i); let f = all.filter(i => !s.includes(i)); if (f.length < n) { s = []; f = all; } const r = shuffle(f).slice(0, n); store.set(key, [...s, ...r]); return r; };
const norm = s => String(s).toLowerCase().replace(/[’'`ʼ]/g, '').replace(/[^a-zа-яіїєґ0-9]+/g, ' ').trim();
const roundStart = () => G.players.forEach(p => { p.base0 = p.score; }), roundEnd = () => { G.players.forEach(p => { p.prev = p.base0; }); return board(); };
const hudOf = (r, j, n, x = '') => `<div class="hud">${Motion.segs()}<span class="tag t" style="--c:${RCOL[r]}">${ROUND[r].name}</span>${n > 1 ? `<span class="tag">${j + 1} з ${n}</span>` : ''}${x}</div>`, RCOL = { lie: '#ff8fd0', draw: '#8fe3ff', boss: '#ff6a4d' };
const gainsHtml = res => `<div class="gains">${G.players.map((p, i) => { const r = res.get(p.id); return `<div class="gain pin" style="--i:${i}">${av(p.av, p.color)}<b class="${r.d > 0 ? 'pl' : r.d < 0 ? 'mi' : 'ze'}">${r.d > 0 ? '+' : r.d < 0 ? '−' : ''}${fmt(Math.abs(r.d))}</b><small>${esc(r.tags.join(', ')) || esc(p.name)}</small></div>`; }).join('')}</div>`;
/* таймер, що сам гасне, коли екран змінився */
const softTimer = (box, sec, el) => { const tm = runTimer(box, sec, { onFrame: () => { if (!el.isConnected) tm.stop(); } }); return tm; };

/* ---------- «Вигадай Брехню» ---------- */
const ownLie = (o, p) => o.a.some(id => id === p.id || (G.tm && G.players[id].t === p.t)); // за свою й командну брехню голосувати не можна
async function lieRound() {
  const n = G.cfg.qn > 1 ? 2 : 1, ids = await decide(() => pickSeen('seenL', FIBS.length, n)); Voice.preload(ids.flatMap(i => [FIBS[i].q, FIBS[i].c])); roundStart(); for (let j = 0; j < n; j++) await lieOne(FIBS[ids[j]], j, n); await roundEnd();
}
async function lieOne(F, j, n) {
  const hs = humans(), many = hs.length > 1, bots = G.players.filter(p => !p.human), clean = v => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 40); let lies = [];
  if (G.online) lies = await askAll(() => writeLie(F, G.me, j, n), 66000, got => hs.map(p => clean(got[p.pid])), 'Брехню прийнято. Чекаємо на інших');
  else for (const p of hs) { if (many) await passTo(p, 'Вигадай брехню так, щоб ніхто не бачив'); const op = many ? uncurtain() : 0, v = await writeLie(F, p, j, n); await op; lies.push(clean(v)); }
  const B = await decide(() => {
    const truth = norm(F.t), free = shuffle(F.l), l = [{ t: F.t, ok: 1, a: [] }], add = (t, id) => { const k = norm(t); if (!k || k === truth) return false; const o = l.find(x => norm(x.t) === k); if (o) { if (id != null && !o.ok) o.a.push(id); } else l.push({ t, a: id == null ? [] : [id] }); return true; };
    hs.forEach((p, i) => { if (!add(lies[i], p.id)) add(free.pop() || F.l[0], p.id); }); bots.forEach(p => add(free.pop() || pick(F.l), p.id)); while (l.length < 4 && free.length) add(free.pop()); const o = shuffle(l);
    return { o, v: bots.map(p => { const own = o.map((x, i) => ownLie(x, p) ? -1 : i).filter(i => i > -1), good = o.findIndex(x => x.ok); return [Math.random() < p.skill * .6 ? good : pick(own), Math.round(R(3, 14) * 10) / 10]; }) };
  }), opts = B.o, sec = 25, ans = new Map(); bots.forEach((p, i) => ans.set(p.id, { i: B.v[i][0], t: B.v[i][1] }));
  if (G.online) { const r = await askAll(() => voteLie(F, opts, G.me, sec, j, n), 40000, got => hs.map(p => { const a = got[p.pid]; return Array.isArray(a) && opts[a[0]] && !ownLie(opts[a[0]], p) ? [a[0] | 0, clamp(+a[1] || 0, 0, sec)] : null; }), 'Є! Чекаємо, кому повірять інші'); hs.forEach((p, i) => { if (r[i]) ans.set(p.id, { i: r[i][0], t: r[i][1] }); }); }
  else { if (many) await curtain('<h2>Брехня готова!</h2><p>Тепер шукаємо правду</p>'); for (const p of hs) { if (many) await passTo(p, 'Де тут правда?'); const op = many ? uncurtain() : 0, v = await voteLie(F, opts, p, sec, j, n); await op; if (v) ans.set(p.id, { i: v[0], t: v[1] }); } if (many) { await curtain('<h2>Хто кого надурив?</h2>'); show(''); } }
  /* підрахунок і розкриття */
  const res = new Map(G.players.map(p => { p.prev = p.score; const a = ans.get(p.id), ok = !!a && !!opts[a.i].ok; if (a) { p.s.n++; p.s.time += a.t; } if (ok) p.s.ok++; else if (a) p.s.bad++; else p.s.none++; return [p.id, { ok, a, d: ok ? 1000 : 0, tags: ok ? ['знає правду'] : a ? ['повірив(ла) брехні'] : ['не встиг(ла)'] }]; })); let fooled = 0;
  opts.forEach((o, i) => { if (o.ok || !o.a.length) return; const n = G.players.filter(p => ans.has(p.id) && ans.get(p.id).i === i && !o.a.includes(p.id)); n.forEach(p => { p.s.naive = (p.s.naive || 0) + 1; }); if (n.length) o.a.forEach(id => { const r = res.get(id), p = G.players[id]; r.d += 500 * n.length; r.tags.push(`надурив(ла): ${n.length}`); p.s.fool = (p.s.fool || 0) + n.length; fooled += n.length; }); });
  G.players.forEach(p => { p.score += res.get(p.id).d; }); Hist.add({ r: 'lie', topic: { name: ROUND.lie.name, color: RCOL.lie }, q: { q: F.q }, opts: opts.map(o => ({ t: o.t, ok: !!o.ok })), ans }, res);
  const el = show(`${hudOf('lie', j, n)}<div class="qcard"><span>${F.q}</span></div><div class="lies rev2">${opts.map((o, i) => `<div class="lieo" data-i="${i}"><b>${esc(o.t)}</b><span class="pks"></span><small></small></div>`).join('')}</div><div class="lgain"></div>`), row = i => $(`.lieo[data-i="${i}"]`, el); if (!G.online && many) await uncurtain(); Host.look($('.lies', el)); Snd.music(null); Host.line('drum'); Snd.drum(1.6); await wait(900);
  for (const p of shuffle(G.players)) { const a = ans.get(p.id); if (!a) continue; $('.pks', row(a.i)).insertAdjacentHTML('beforeend', av(p.av, p.color, 'drop')); Snd.pass(); await wait(230); } await wait(600);
  for (const [i, o] of shuffle(opts.map((o, i) => [i, o]))) { if (o.ok) continue; const r = row(i), who = o.a.map(id => esc(G.players[id].name)).join(' і '); r.classList.add('no'); $('small', r).innerHTML = who ? `Набрехав: ${who}` : 'Чортова брехня'; Snd.hover(); await wait($('.pks', r).children.length ? 950 : 420); if ($('.pks', r).children.length) { Snd.zap(); Fx.shake(.5); } }
  const g = row(opts.findIndex(o => o.ok)); g.classList.add('yes'); $('small', g).textContent = 'Правда!'; Snd.right(); Fx.confetti(...mid(g), 100); Motion.result(p => res.get(p.id).ok, p => ans.has(p.id), mid($('.qcard', el))); $$('.lieo.no', el).forEach((r, i) => { if (!$('.pks', r).children.length) Motion.fall(r, { delay: 300 + i * 90 }); }); await wait(500); $('.lgain', el).innerHTML = gainsHtml(res); screenEl.scrollTo({ top: 1e5, behavior: REDUCED ? 'auto' : 'smooth' }); await Host.line(fooled ? 'lieFool' : 'lieNone'); await wait(300); await Host.say(F.c, 'sly'); await wait(500); await next(el, j + 1 < n ? 'Далі' : 'До рейтингу');
}
async function writeLie(F, p, j, n) {
  const el = show(`${hudOf('lie', j, n, chip(p))}${timerHtml(45)}<div class="qcard"><span>${F.q}</span></div><form class="lform"><label for="li">Твоя брехня</label><input id="li" maxlength="40" autocomplete="off" placeholder="Схоже на правду, але ні"><div class="row c"><button type="button" class="btn sm gh" id="lh">Чорте, вигадай за мене</button><button class="btn pk" type="submit">Набрехати!</button></div></form>`), inp = $('#li', el), tm = softTimer($('.timer', el), 45, el); Snd.music('think'); Host.line('lieGo', {}, 'sly', G.online || humans().indexOf(p) === 0 ? F.q : undefined); let done;
  const out = new Promise(r => { done = live(r); }); $('#lh', el).onclick = () => { Snd.click(); inp.value = pick(F.l); }; $('.lform', el).onsubmit = e => { e.preventDefault(); const v = inp.value.trim(); if (!v) { inp.focus(); return toast('Напиши хоч щось. Або попроси Чорта.'); } if (norm(v) === norm(F.t)) { Snd.wah(); return toast('Ого, та це ж правда! Вигадай щось інше.'); } inp.blur(); Snd.lock(); done(v); };
  const v = await Promise.race([out, tm.p.then(() => { const t = inp.value.trim(); return t && norm(t) !== norm(F.t) ? t : ''; })]); tm.stop(); await wait(250); return v;
}
async function voteLie(F, opts, p, sec, j, n) {
  const el = show(`${hudOf('lie', j, n, chip(p))}${timerHtml(sec)}<div class="qcard"><span>${F.q}</span></div><div class="lies">${opts.map((o, i) => { const my = ownLie(o, p); return `<button class="lieo pin" style="--i:${i}" data-i="${i}" ${my ? 'disabled' : ''}><b>${esc(o.t)}</b>${my ? `<small>${o.a.includes(p.id) ? 'Твоя брехня' : 'Брехня твоєї команди'}</small>` : ''}</button>`; }).join('')}</div>`), tm = softTimer($('.timer', el), sec, el); Snd.music('think'); Host.line('lieVote'); Host.look($('.lies', el));
  const got = new Promise(r => $$('.lieo:not(:disabled)', el).forEach(b => { b.onclick = live(() => { b.classList.add('mine'); Snd.lock(); Fx.sparks(...mid(b), 20); r(+b.dataset.i); }); })), i = await Promise.race([got, tm.p.then(() => -1)]), t = tm.el(); tm.stop(); $$('.lieo', el).forEach(b => { b.disabled = true; }); if (i < 0) Snd.wah(); await wait(500); return i < 0 ? null : [i, Math.round(Math.min(t, sec) * 10) / 10];
}

/* ---------- «Намалюй Пальцем» ---------- */
const DCOL = ['#1a0c26', '#e0245e', '#ff8a1f', '#ffc61a', '#2f9e5b', '#1c8fe0', '#8a4fe0', '#8a5a2b'], DW = 200, DH = 160;
const okDraw = s => { let n = 0; return (Array.isArray(s) ? s : []).slice(0, 160).map(x => { const p = (Array.isArray(x && x.p) ? x.p : []).slice(0, 700).map(v => clamp(Math.round(+v) || 0, 0, DW)); if (p.length % 2) p.pop(); n += p.length; return n > 5000 ? null : { c: clamp(x.c | 0, 0, 7), w: clamp(x.w | 0, 0, 2), p }; }).filter(x => x && x.p.length); };
function paintDraw(cv, st, k = 1) {
  const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientWidth * DH / DW * d); if (!w) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const c = cv.getContext('2d'), s = w / DW; c.fillStyle = '#fff8ea'; c.fillRect(0, 0, w, h); c.lineCap = c.lineJoin = 'round';
  let left = Math.round(st.reduce((a, x) => a + x.p.length / 2, 0) * k); for (const x of st) { if (left <= 0) break; const n = Math.min(left, x.p.length / 2); left -= n; c.strokeStyle = DCOL[x.c]; c.lineWidth = [2, 4, 9][x.w] * s; c.beginPath(); c.moveTo(x.p[0] * s, x.p[1] * s); if (n === 1) c.lineTo(x.p[0] * s + .1, x.p[1] * s); for (let i = 1; i < n; i++) c.lineTo(x.p[i * 2] * s, x.p[i * 2 + 1] * s); c.stroke(); }
}
const replay = (cv, st, ms) => new Promise(r => { const t0 = performance.now(), tk = G.tk; (function f() { if (tk !== G.tk || !cv.isConnected) return r(); const k = REDUCED ? 1 : Math.min(1, (performance.now() - t0) / ms); paintDraw(cv, st, k); if (k < 1) requestAnimationFrame(f); else r(); })(); });
/* малюнок бота: шлях SVG перетворюємо на точки, рука трохи тремтить */
function botDraw(i) { const pe = document.createElementNS('http://www.w3.org/2000/svg', 'path'); return BOTART[i][2].flatMap(s => { const [c, w, d] = s.split('|'); return d.split(/(?=M)/).map(m => { pe.setAttribute('d', m); const L = pe.getTotalLength(), n = clamp(Math.ceil(L / 5), 1, 90), p = []; for (let k = 0; k <= n; k++) { const q = pe.getPointAtLength(L * k / n); p.push(Math.round(q.x + R(-1, 1)), Math.round(q.y + R(-1, 1))); } return { c: +c, w: +w, p }; }); }); }
Net.ui.onDraw = (pid, m) => { const D = G.draw; if (!D || D.pid !== pid || !D.cv || !D.cv.isConnected) return; const at = clamp(m.a | 0, 0, 160); D.st.length = Math.min(D.st.length, at); D.st.push(...okDraw(m.st)); paintDraw(D.cv, D.st); };
async function drawRound() {
  const hs = humans(), bots = G.players.filter(p => !p.human), plan = await decide(() => {
    const used = [], group = () => { const g = pick(DRAWS.map((_, i) => i).filter(i => !used.includes(i))); used.push(g); return g; }, solo = hs.length === 1, who = G.tm ? shuffle([0, 1]).map(t => (pick(Team.of(t).filter(p => p.human)) || pick(Team.of(t))).id) : solo ? [bots.length ? pick(bots).id : -1, hs[0].id].filter(x => x > -1) : shuffle(hs).slice(0, Math.min(3, hs.length)).map(p => p.id);
    return who.map(id => { if (!G.players[id].human) { const a = pickSeen('seenA', BOTART.length, 1)[0]; used.push(BOTART[a][0]); return { id, a, w: [[BOTART[a][0], BOTART[a][1]]], o: shuffle([0, 1, 2, 3]) }; } return { id, w: [0, 1, 2].map(() => [group(), Math.random() * 4 | 0]), o: shuffle([0, 1, 2, 3]) }; });
  }); roundStart(); for (let j = 0; j < plan.length; j++) await drawOne(plan[j], j, plan.length); await roundEnd();
}
async function drawOne(D, j, n) {
  const A = G.players[D.id], hs = humans(), many = hs.length > 1, bots = G.players.filter(p => !p.human && p !== A), sec = 20; let st = [], word = D.w[0]; show('');
  if (!A.human) { st = await decide(() => botDraw(D.a)); }
  else if (G.online) {
    await sync(); const mine = A === G.me, wall = () => { const el = show(`${hudOf('draw', j, n)}<div class="cap">Малює ${esc(A.name)}</div><div class="paper"><canvas class="dv"></canvas></div>`); G.draw = { pid: A.pid, st: [], cv: $('.dv', el) }; paintDraw(G.draw.cv, []); Snd.music('think'); Host.line('drawLook'); }; if (!mine) wall();
    const r = await Net.gather(mine ? sketch(A, D, j, n) : new Promise(() => {}), 75000, got => { const x = got[A.pid]; return x ? { k: clamp(x.k | 0, 0, 2), s: okDraw(x.s) } : null; }, 1); G.draw = null; if (r) { st = r.s; word = D.w[r.k]; }
  } else { if (many) await passTo(A, 'Ти художник! Інші відвертаються'); const op = many ? uncurtain() : 0, r = await sketch(A, D, j, n); await op; st = okDraw(r.s); word = D.w[r.k]; }
  if (!st.length) { const el = show(`${hudOf('draw', j, n)}<div class="cap">${esc(A.name)}: чистий аркуш. Глибоко, але без очок</div>`); await Host.line('drawNone'); await wait(600); await next(el); return; }
  const opts = D.o.map(i => ({ t: DRAWS[word[0]][i], ok: i === word[1] })), ans = new Map(), len = st.reduce((a, x) => a + x.p.length / 2, 0), auto = await decide(() => bots.map(p => { const ok = Math.random() < clamp(p.skill * .55 + Math.min(.3, len / 500), .15, .9); return [ok ? opts.findIndex(o => o.ok) : pick([0, 1, 2, 3].filter(i => !opts[i].ok)), Math.round(R(4, 15) * 10) / 10]; })); bots.forEach((p, i) => ans.set(p.id, { i: auto[i][0], t: auto[i][1] }));
  const gs = hs.filter(p => p !== A);
  if (G.online) { const r = await askAll(() => G.me === A ? Promise.resolve(null) : guessDraw(st, opts, G.me, sec, j, n), 36000, got => gs.map(p => { const a = got[p.pid]; return Array.isArray(a) && opts[a[0]] ? [a[0] | 0, clamp(+a[1] || 0, 0, sec)] : null; }), G.me === A ? 'Твій шедевр розглядають' : 'Є! Чекаємо на інших'); gs.forEach((p, i) => { if (r[i]) ans.set(p.id, { i: r[i][0], t: r[i][1] }); }); }
  else for (const p of gs) { if (many) await passTo(p, 'Що тут намальовано?'); const op = many ? uncurtain() : 0, v = await guessDraw(st, opts, p, sec, j, n); await op; if (v) ans.set(p.id, { i: v[0], t: v[1] }); }
  const cov = many && !G.online && gs.length; if (cov) { await curtain('<h2>Що ж там було?</h2>'); show(''); }
  const oks = G.players.filter(p => p !== A && ans.has(p.id) && opts[ans.get(p.id).i].ok), all = G.players.length - 1; const res = new Map(G.players.map(p => { p.prev = p.score; if (p === A) return [p.id, { ok: false, d: G.tm ? oks.filter(o => o.t === A.t).length * 600 : oks.length * 300, tags: ['художник'] }]; const a = ans.get(p.id), ok = oks.includes(p); if (a) { p.s.n++; p.s.time += a.t; } ok ? p.s.ok++ : a ? p.s.bad++ : p.s.none++; return [p.id, { ok, a, d: ok ? Math.round((400 + 600 * (1 - a.t / sec)) / 10) * 10 : 0, tags: a ? [opts[a.i].t] : ['не встиг(ла)'] }]; })); G.players.forEach(p => { p.score += res.get(p.id).d; });
  if (oks.length) res.get(A.id).ok = true; Hist.add({ r: 'draw', topic: { name: ROUND.draw.name, color: RCOL.draw }, q: { q: `Що малює ${A.name}?` }, opts, ans: new Map([...ans, [A.id, { i: opts.findIndex(o => o.ok), t: 0 }]]) }, res);
  const el = show(`${hudOf('draw', j, n)}<div class="paper"><canvas class="dv"></canvas></div><div class="cap dw"></div><div class="lgain"></div>`), cv = $('.dv', el); paintDraw(cv, []); if (cov) await uncurtain(); Snd.music(null); Host.look(cv); Snd.drum(1.5); await replay(cv, st, 1500); await wait(300); $('.dw', el).innerHTML = `<span>Тут намальовано: <b>${opts.find(o => o.ok).t}</b><br><small>Художник: ${esc(A.name)}</small></span>`; Snd.right(); Fx.confetti(...mid(cv), 80); Motion.ring(...mid(cv), '#8fe3ff', 3); Stage.flash('ok', .8); $('.lgain', el).innerHTML = gainsHtml(res); screenEl.scrollTo({ top: 1e5, behavior: REDUCED ? 'auto' : 'smooth' });
  await Host.line(!all ? 'drawLook' : oks.length === all ? 'drawAll' : !oks.length ? 'drawNone' : 'fast'); await wait(500); await next(el, j + 1 < n ? 'Наступний художник' : 'До рейтингу');
}
async function sketch(p, D, j, n) {
  G.from = 0;
  const e0 = show(`${hudOf('draw', j, n, chip(p))}<div class="rint"><h2 class="pickw">Що малюєш?</h2><div class="words">${D.w.map(([g, w], k) => `<button class="btn big" data-k="${k}">${DRAWS[g][w]}</button>`).join('')}</div><p class="hint">Слово бачиш лише ти. Літери писати не можна!</p></div>`); Snd.music('calm'); Host.line('drawGo'); const tk = G.tk;
  const k = await new Promise(r => { const t = setTimeout(() => tk === G.tk && r(0), 14000); $$('[data-k]', e0).forEach(b => { b.onclick = live(() => { clearTimeout(t); Snd.lock(); r(+b.dataset.k); }); }); });
  const st = []; let col = 0, wd = 1, on = null, sent = 0, dirty = false, done; const el = show(`${hudOf('draw', j, n, `<span class="tag g">${DRAWS[D.w[k][0]][D.w[k][1]]}</span>`)}${timerHtml(45)}<div class="paper mid"><canvas class="dv me"></canvas></div><div class="dtools"><div class="dcol">${DCOL.map((c, i) => `<button data-c="${i}" style="--c:${c}" aria-label="Колір ${i + 1}" aria-pressed="${!i}"></button>`).join('')}</div><div class="dbt"><button class="btn sm gh" id="dw">Товсто</button><button class="btn sm gh" id="du">Назад</button><button class="btn sm gh" id="dx">Стерти</button><button class="btn sm pk" id="dk">Готово</button></div></div>`), cv = $('.dv', el), tm = softTimer($('.timer', el), 45, el), draw = () => paintDraw(cv, st), out = new Promise(r => { done = live(r); }); Snd.music('think'); draw();
  const push = () => { if (!G.online || !dirty) return; dirty = false; const a = Math.min(sent, Math.max(0, st.length - 1)); Net.draw({ a, st: st.slice(a) }); sent = Math.max(0, st.length - 1); }, iv = setInterval(() => { if (!el.isConnected) return clearInterval(iv); push(); }, 650);
  const pos = e => { const r = cv.getBoundingClientRect(); return [clamp(Math.round((e.clientX - r.left) / r.width * DW), 0, DW), clamp(Math.round((e.clientY - r.top) / r.height * DH), 0, DH)]; }, total = () => st.reduce((a, x) => a + x.p.length, 0);
  cv.onpointerdown = e => { e.preventDefault(); if (st.length >= 150 || total() > 4800) return toast('Фарба скінчилась! Стирай або здавай.'); try { cv.setPointerCapture(e.pointerId); } catch (_) { /* ок */ } on = { c: col, w: wd, p: pos(e) }; st.push(on); dirty = true; draw(); Snd.rub(); };
  cv.onpointermove = e => { if (!on) return; const [x, y] = pos(e), q = on.p, m = q.length; if (Math.hypot(x - q[m - 2], y - q[m - 1]) < 2.5) return; if (m > 660) { on = { c: on.c, w: on.w, p: [q[m - 2], q[m - 1]] }; st.push(on); } on.p.push(x, y); dirty = true; draw(); }; cv.onpointerup = cv.onpointercancel = () => { on = null; };
  $('.dtools', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; Snd.click(); if (b.dataset.c) { col = +b.dataset.c; $$('[data-c]', el).forEach(x => x.setAttribute('aria-pressed', x === b)); } else if (b.id === 'dw') { wd = wd === 1 ? 2 : 1; b.textContent = wd === 1 ? 'Товсто' : 'Тонко'; } else if (b.id === 'du') { st.pop(); sent = 0; dirty = true; draw(); } else if (b.id === 'dx') { st.length = 0; sent = 0; draw(); if (G.online) Net.draw({ a: 0, st: [] }); } else if (!st.length) toast('Аркуш порожній. Хоч крапку постав!'); else done(1); };
  await Promise.race([out, tm.p]); tm.stop(); clearInterval(iv); cv.onpointerdown = null; on = null; Snd.lock(); await wait(300); return { k, s: st };
}
async function guessDraw(st, opts, p, sec, j, n) {
  const el = show(`${hudOf('draw', j, n, chip(p))}${timerHtml(sec)}<div class="paper sm"><canvas class="dv"></canvas></div><div class="ob"><div class="os two">${opts.map((o, i) => `<button class="op c${i}" data-i="${i}"><i>${ABC[i]}</i><span class="tx">${o.t}</span></button>`).join('')}</div></div>`), cv = $('.dv', el), tm = softTimer($('.timer', el), sec, el); Snd.music('think'); Host.line('drawLook'); replay(cv, st, 2600);
  const got = new Promise(r => $$('.op', el).forEach(b => { b.onclick = live(() => { r(+b.dataset.i); }); })), i = await Promise.race([got, tm.p.then(() => -1)]), t = tm.el(); tm.stop(); $$('.op', el).forEach((b, k) => { b.onclick = null; b.classList.add(k === i ? 'sel' : 'off'); }); i < 0 ? Snd.wah() : Snd.lock(); await wait(600); return i < 0 ? null : [i, Math.round(Math.min(t, sec) * 10) / 10];
}

/* ---------- бос-бій: усі проти Чорта ---------- */
const BFX = ['cat', 'pies', 'mirror', 'quake', 'tiny', 'run', 'dark', 'ads', 'glitch'];
const bossBar = () => `<div class="bhp" style="--k:${clamp(G.boss1.hp / G.boss1.max, 0, 1)}"><b>Чорт</b><i></i><span>${Math.max(0, G.boss1.hp)} з ${G.boss1.max}</span></div>`;
async function bossRound() {
  const n = 4, list = await decide(() => { const fx = shuffle(BFX), t = shuffle(byLv(TOPICS).filter(t => !G.used.includes(t.id))).slice(0, n); return t.map((t, k) => ({ t: t.id, f: fx[k], ...pickQs(t, 1)[0] })); }); G.boss1 = { max: G.players.length * n * 60, hp: G.players.length * n * 60 }; roundStart(); let last = null;
  for (let j = 0; j < n; j++) {
    const x = list[j], topic = TOPICS.find(t => t.id === x.t); markSeen(topic, [x.i]); const q = topic.q[x.i] || topic.fin; Voice.preload([q.q, q.c]); G.bossFx = x.f;
    const c = show(`${bossBar()}<div class="rint"><span class="no pin">Чорт насилає</span><h2 class="pin" style="--i:2;--sh:#7a0010">${PRANKS[x.f].name}</h2><div class="bpic pin" style="--i:4">${pic(x.f)}</div></div>`); Snd.music('hell'); Host.mood('hell'); Snd.laugh(1); Fx.shake(1, c); await wait(1900);
    const Q = await playQuestion(q, topic, 'boss', j, n, x.o); await bossHit(Q); last = Q; if (G.boss1.hp <= 0) break;
  }
  const win = G.boss1.hp <= 0; Host.hush(); Host.center(true); show(bossBar(), 'btop'); await wait(500); if (win) { Snd.boom(); Fx.shake(3); Fx.confetti(innerWidth / 2, innerHeight * .5, 160, 800); Snd.fanfare(); } else { Stage.set({ hell: 1 }); Snd.hellHit(); Fx.shake(2); }
  Stage.flash(win ? 'ok' : 'bad', 1.3); Motion.stamp(win ? 'Чорта побито!' : 'Чорт переміг!', win ? 'gold' : 'bad', { hold: 1700 }); await Host.line(win ? 'bossWin' : 'bossLose'); const dm = [0, 1].map(t => G.players.reduce((a, p) => a + (G.tm && p.t === t ? p.s.boss || 0 : 0), 0)), top = +(dm[1] > dm[0]); G.players.forEach(p => { p.score = Math.max(0, p.score + (!win ? -300 : G.tm && p.t !== top ? 400 : 1000)); }); G.bossWon = win; await wait(700); Host.center(false); Stage.set({ hell: 0 });
  const el = show(`<div class="rint"><h2 style="--sh:${win ? '#5f8f00' : '#7a0010'}">${win ? 'Чорта подолано!' : 'Чорт переміг'}</h2><div class="cap">${!win ? 'З кожного по 300 очок' : G.tm ? `${TEAMS[top].n} завдав${top ? '' : 'ло'} ${fmt(dm[top])} шкоди: кожному там 1 000. Суперникам по 400` : 'Кожному плюс 1 000 очок'}</div></div>`); await next(el, 'До рейтингу'); await roundEnd();
}
async function bossHit(Q) {
  const el = show(`${bossBar()}<div class="bfield"></div><div class="crew big bteam">${G.players.map(p => `<div data-p="${p.id}" class="in1">${av(p.av, p.color)}</div>`).join('')}</div>`, 'btop'), bar = $('.bhp', el), set = () => { bar.style.setProperty('--k', clamp(G.boss1.hp / G.boss1.max, 0, 1)); $('span', bar).textContent = `${Math.max(0, G.boss1.hp)} з ${G.boss1.max}`; }; Host.hush(); Host.center(true); Snd.music('hell'); await wait(900);
  const hb = () => { const r = $('#host').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * .4]; }; let hits = 0;
  for (const p of G.players) {
    const a = Q.ans.get(p.id), ok = !!a && Q.opts[a.i].ok, me = $(`[data-p="${p.id}"]`, el), from = mid(me);
    if (ok) { const dmg = Math.round(60 + 90 * (1 - a.t / Q.sec)); hits++; const f = document.createElement('div'); f.className = 'fly'; f.style.cssText = 'font-size:46px;margin:-28px;line-height:1'; f.textContent = pick(['🥟', '📚', '🌶️', '🥒', '🍅']); document.body.append(f); const to = hb(); arc(f, from, to, 520, 60, [.8, 1.4]); await wait(520); f.remove(); G.boss1.hp -= dmg; p.s.boss = (p.s.boss || 0) + dmg; Host.boop(); Snd.thud(); Fx.sparks(...to, 30, p.color, 420); const d = document.createElement('div'); d.className = 'dmg'; d.textContent = '−' + dmg; d.style.cssText = `left:${to[0] + R(-50, 50)}px;top:${to[1] - 40}px`; document.body.append(d); setTimeout(() => d.remove(), 1200); set(); await wait(240); }
    else { G.boss1.hp = Math.min(G.boss1.max, G.boss1.hp + 20); Fx.bolt(...from); Snd.zap(); me.classList.add('zapd'); set(); await wait(420); }
  }
  await Host.line(hits * 2 >= G.players.length ? 'bossHit' : 'bossMiss'); await wait(500); Host.center(false); await wait(400);
}

/* ---------- нові ефекти пакостей ---------- */
function catFx(ob) {
  const c = document.createElement('button'); c.className = 'catb'; c.setAttribute('aria-label', 'Зігнати кота'); c.innerHTML = CATART + '<span>Мур. Моє місце</span>'; ob.append(c); let left = 4, k = 0; const S = ['Мур. Моє місце', 'Мяу! Я тут сплю', 'Ще п’ять хвилин', 'Ну добре, йду…'], put = () => { c.style.left = R(0, 22) + '%'; c.style.top = [4, 46, 14, 38][k % 4] + '%'; }; put(); Snd.boing();
  c.onclick = e => { e.stopPropagation(); k++; Snd.rub(); Snd.pass(); Fx.sparks(...mid(c), 12, '#ff9d4a'); if (!--left) { c.classList.add('bye'); Snd.whoosh(); setTimeout(() => c.remove(), 420); return; } $('span', c).textContent = S[k]; put(); };
}
function piesFx(ob) {
  const g = document.createElement('div'); g.className = 'pies'; ob.append(g); let left = 8; g.innerHTML = `<b>Їж, бо схудла дитина!</b>${shuffle([[2, 0], [36, 2], [66, 0], [14, 32], [52, 30], [0, 62], [34, 64], [66, 60]]).map(([x, y], i) => `<button style="left:${x + R(-2, 2)}%;top:${y + R(-3, 3)}%;--r:${R(-16, 16)}deg;--i:${i}" aria-label="З’їсти пиріжок">${PIEART}</button>`).join('')}`; Snd.whoosh();
  g.onclick = e => { const b = e.target.closest('button'); if (!b || b.classList.contains('bite') && b._n > 0) return; e.stopPropagation(); b._n = 1; b.classList.add('bite'); b.disabled = true; Snd.rub(); Snd.pass(); Fx.sparks(...mid(b), 10, '#ffcf5c'); setTimeout(() => b.remove(), 260); if (!--left) { $('b', g).textContent = 'Молодець! Ще борщику?'; setTimeout(() => g.remove(), 700); } };
}

/* ---------- образи Чорта ---------- */
const Sulk = (() => {
  let hits = [], on = false, begs = 0, timer = 0;
  const btn = document.createElement('button'); btn.id = 'sorry'; btn.className = 'btn sm cy'; btn.textContent = 'Вибачитись'; btn.hidden = true; document.body.append(btn);
  const set = v => { on = v; begs = 0; hits = []; $('#host').classList.toggle('sulk', v); btn.hidden = !v; clearTimeout(timer); if (v) timer = setTimeout(() => { if (on) end('sorryYes'); }, 45000); }, tell = v => { if (G.on) { if (G.online && !Net.S.host) Net.sulk(v); else G.sulk = v; } }, end = k => { set(false); tell(0); if (!G.asking) Host.line(k); };
  btn.onclick = () => { Snd.click(); if (Math.random() < .5 && begs++ < 2) { Snd.boing(); if (!G.asking) Host.line('sorryNo'); else toast('Ще ображений. Проси ще!'); } else { Snd.crown(); end('sorryYes'); } };
  return { get on() { return on; }, poke() { if (on) return true; const t = performance.now(); hits = hits.filter(x => t - x < 9000); hits.push(t); if (hits.length < 8) return false; set(true); tell(1); Snd.wah(); if (!G.asking) Host.line('offend'); return true; }, set, off() { if (on) set(false); } };
})();
Net.ui.onSulk = v => { G.sulk = v ? 1 : 0; };
/* перед питанням: чи не образився Чорт? рішення спільне для кімнати */
async function grudge() {
  const k = await decide(() => { if (!G.sulk) return ''; G.sulk = 0; return pick(Object.keys(GRUDGE)); }); if (!k) return ''; const [t, d] = GRUDGE[k]; Sulk.off(); const el = show(`<div class="rint"><span class="no pin">Чорт образився</span><h2 class="pin" style="--i:2;--sh:#4d1250">${t}</h2><div class="cap pin" style="--i:4">${d}</div></div>`); Snd.music(null); Snd.wah(); Fx.shake(1.2, el); await Host.line('grudge'); await wait(900); return k;
}

/* ---------- хабар: підказка за очки, може бути брехнею ---------- */
const bribeCost = p => Math.max(100, Math.round(p.score * .1 / 10) * 10);
function bribe(Q, os) { const ok = Q.opts.findIndex(o => o.ok), h = Math.random() < .65 ? ok : pick(Q.opts.map((_, k) => k).filter(k => k !== ok)); $$('.adv1', os).forEach(x => x.classList.remove('adv1')); const b = $(`[data-i="${h}"]`, os); if (b) { b.classList.add('adv1'); b.classList.remove('gone'); } Snd.coin(4); }

/* ---------- прожарка наприкінці ---------- */
function roastKey(p, rk) {
  const s = p.s, n = s.ok + s.bad + s.none, avg = s.n ? s.time / s.n : 0, c = []; if (!s.ok) return 'zero'; if (rk[0] === p) c.push(['win', 9]);
  c.push(['fool', (s.fool || 0) * 3], ['naive', (s.naive || 0) * 3], ['mean', s.sent * 2.2], ['vict', s.recv * 2.4], ['thief', s.stole > 400 ? 7 : 0], ['bet', s.betL > 600 ? 6.5 : 0], ['none', s.none > 1 ? s.none * 3 : 0], ['bad', s.bad / Math.max(1, n) > .55 ? 6 : 0], ['fast', avg && avg < 4 ? 6 : 0], ['slow', avg > 11 ? 5.5 : 0], ['last', rk[rk.length - 1] === p ? 5 : 0], [p.human ? 'mid' : 'bot', p.human ? 1 : 4]); return c.sort((a, b) => b[1] - a[1])[0][0];
}
async function roast(rk) {
  const used = new Set(), list = [...rk.filter(p => p.human), ...rk.filter(p => !p.human)].slice(0, 5).reverse(), el = $('#rest', screenEl); if (!el) return; let skip; const cut = new Promise(r => { skip = live(r); });
  el.innerHTML = '<div class="roast"><h2>Прожарка</h2><div class="rcard"></div><button class="btn sm gh" id="rs">Пропустити</button></div>'; $('#rs', el).onclick = () => { Snd.click(); Voice.stop(); Host.hush(); skip(1); }; el.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'nearest' }); const box = $('.rcard', el), run = async () => {
    await Host.line('roast', {}, 'evil'); await wait(300);
    for (const p of list) { if (!box.isConnected) return; const k = roastKey(p, rk), l = Host.deck('RO_' + k), t = l.find(x => !used.has(x)) || l[0]; used.add(t); box.innerHTML = `${av(p.av, p.color)}<div><b>${esc(p.name)}</b><p>${t}</p></div>`; box.classList.remove('go'); void box.offsetWidth; box.classList.add('go'); Snd.zap(); Fx.sparks(...mid(box), 20, p.color); await Host.say(`${p.name}. ${t}`, Mood.soft ? 'clap' : 'evil', t); await wait(700); }
  }; await Promise.race([cut, run()]);
}
