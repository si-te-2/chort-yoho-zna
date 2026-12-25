/* ============================================================
   ІСТОРІЯ МАТЧІВ: теми, результати й кожна відповідь
   ============================================================ */
const Hist = (() => {
  const MAX = 60, all = () => { const h = store.get('hist', []); return Array.isArray(h) ? h.filter(m => m && m.id && Array.isArray(m.qs) && Array.isArray(m.ps)) : []; };
  const put = l => { const m = new Map(); l.forEach(x => { if (x && x.id) m.set(x.id, x); }); store.set('hist', [...m.values()].sort((a, b) => b.at - a.at).slice(0, MAX)); };
  const MODE = { pass: 'Один телефон', keys: 'Швидкі клавіші', net: 'Онлайн' }, right = m => m.qs.filter(q => q.y).length, pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const when = t => new Date(t).toLocaleString('uk-UA', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const place = m => m.tm ? `${m.pl === 1 ? 'Перемога' : 'Поразка'} ${m.tm} на ${m.tm}` : m.pl === 1 ? 'Перемога' : `${m.pl}-е місце з ${m.ps.length}`;
  const topics = m => { const t = new Map(); m.qs.forEach(q => { const x = t.get(q.n) || { n: q.n, c: q.c, ok: 0, all: 0 }; x.all++; x.ok += q.y ? 1 : 0; t.set(q.n, x); }); return [...t.values()]; };
  const col = c => /^#[0-9a-f]{3,8}$/i.test(c) ? c : '#c8ff3d', face = p => av(okAv(p.av) || 'imp', col(p.color));
  /* записуємо питання одразу після підрахунку очок */
  function add(Q, res) {
    const T = Q.topic, i = T.q ? T.q.indexOf(Q.q) : -1;
    (G.log = G.log || []).push({ r: Q.r, n: T.name, c: T.color, q: Q.q.q, k: Q.opts.find(o => o.ok).t, ...(Q.q.pic ? { x: [T.id, i] } : {}), w: new Map(G.players.map(p => { const a = Q.ans.get(p.id), r = res.get(p.id); return [p.id, { a: a ? Q.opts[a.i].t : null, y: r.ok ? 1 : 0, s: a ? Math.round(a.t * 10) / 10 : 0, d: r.d }]; })) });
  }
  function save(rk, me) {
    const id = (G.online ? 'n' + String(Net.S.gid).replace(/\W/g, '') : 'l') + Date.now().toString(36), n = rk.map(p => p.id);
    const m = { id, at: Date.now(), m: G.cfg.mode, pl: G.tm ? me.place : rk.indexOf(me) + 1, ...(G.tm ? { tm: G.tm } : {}), sc: me.score, ps: rk.map(p => ({ n: p.name, av: p.av, color: p.color, sc: p.score, ...(p === me ? { me: 1 } : {}) })), qs: (G.log || []).map(({ w, ...q }) => ({ ...q, ...w.get(me.id), p: n.map((x, i) => w.get(x).y ? i : -1).filter(i => i > -1) })) };
    put([m, ...all()]); Cloud.mark({ g: [id] }); last = id; G.log.saved = 1;
  }
  let last = '';
  const media = q => { if (!q.x) return ''; const t = TOPICS.find(t => t.id === q.x[0]), o = t && (t.q[q.x[1]] || t.fin); return o && o.pic && o.q === q.q && o.a[0] === q.k ? `<div class="hpic">${o.pic}</div>` : ''; };
  function detail(id) {
    const m = all().find(x => x.id === id); if (!m) return; const ok = right(m); let f = 'all';
    const d = openModal(`<div class="hd"><div><h2>${place(m)}</h2><p>${when(m.at)}, ${(MODE[m.m] || 'Гра').toLowerCase()}</p></div><button class="ib" data-x aria-label="Закрити">${ICON.close || '✕'}</button></div>
      <div class="hst"><div><b>${fmt(m.sc)}</b><small>очок</small></div><div><b>${ok} з ${m.qs.length}</b><small>правильно</small></div><div><b>${pct(ok, m.qs.length)}%</b><small>точність</small></div></div>
      <h3>Результати</h3><ol class="hps">${m.ps.map((p, i) => `<li class="${p.me ? 'me' : ''}"><i>${i + 1}</i>${face(p)}<span>${esc(p.n)}${p.me ? ' (ти)' : ''}</span><b>${fmt(p.sc)}</b></li>`).join('')}</ol>
      <h3>Теми</h3><div class="hts">${topics(m).map(t => `<span style="--c:${col(t.c)}">${esc(t.n)} <b>${t.ok}/${t.all}</b></span>`).join('')}</div>
      <h3>Питання</h3><div class="hseg">${[['all', `Усі ${m.qs.length}`], ['ok', `Правильні ${ok}`], ['bad', `Помилки ${m.qs.length - ok}`]].map(([k, t]) => `<button data-f="${k}">${t}</button>`).join('')}</div><div class="hqs"></div><div class="row c mt"><button class="btn gh" data-x>Закрити</button></div>`);
    const paint = () => { $$('[data-f]', d).forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f)); let t = ''; const l = m.qs.filter(q => f === 'all' || (f === 'ok') === !!q.y); $('.hqs', d).innerHTML = l.map(q => { const h = q.n !== t ? `<h4 style="--c:${col(q.c)}">${esc(q.n)}</h4>` : ''; t = q.n; return `${h}<div class="hq ${q.y ? 'ok' : 'bad'}"><span class="mk" aria-label="${q.y ? 'Правильно' : 'Неправильно'}">${q.y ? '✓' : '✕'}</span><div>${media(q)}<b>${esc(q.q)}</b><p>${q.y ? `Твоя відповідь: <em class="g">${esc(q.a)}</em>` : `${q.a == null ? 'Без відповіді' : `Твоя відповідь: <em class="r">${esc(q.a)}</em>`}<br>Правильно: <em class="g">${esc(q.k)}</em>`}</p><small>${q.a == null ? '' : `${String(q.s).replace('.', ',')} с`}${q.d ? `${q.a == null ? '' : ', '}${q.d > 0 ? '+' : '−'}${fmt(Math.abs(q.d))} очок` : ''}</small>${m.ps.length > 1 && q.p.length ? `<div class="who"><small>Знали:</small>${q.p.map(i => m.ps[i] ? face(m.ps[i]) : '').join('')}</div>` : ''}</div></div>`; }).join('') || `<p class="hno">${f === 'bad' ? 'Жодної помилки. Чорт плаче.' : 'Тут порожньо.'}</p>`; };
    paint(); $$('[data-f]', d).forEach(b => { b.onclick = () => { f = b.dataset.f; Snd.click(); paint(); }; });
  }
  function open(back) {
    resetStage(); Snd.music('lobby'); $('#bHome').style.visibility = ''; where('Історія матчів'); const l = all(), qs = l.flatMap(m => m.qs), ok = qs.filter(q => q.y).length, T = new Map(); qs.forEach(q => { const x = T.get(q.n) || [q.n, 0, 0]; x[1] += q.y ? 1 : 0; x[2]++; T.set(q.n, x); });
    const best = [...T.values()].filter(x => x[2] > 2).sort((a, b) => b[1] / b[2] - a[1] / a[2] || b[2] - a[2]), wins = l.filter(m => m.pl === 1).length;
    const el = show(`<div class="histv"><div class="hh"><button class="btn sm gh" id="hb">Назад</button><h2>Історія матчів</h2></div>${l.length ? `<div class="hst"><div><b>${l.length}</b><small>${plural(l.length, 'матч', 'матчі', 'матчів')}</small></div><div><b>${wins}</b><small>${plural(wins, 'перемога', 'перемоги', 'перемог')}</small></div><div><b>${pct(ok, qs.length)}%</b><small>точність</small></div></div>${best.length > 1 ? `<p class="hbest">Найсильніша тема: <b>${esc(best[0][0])}</b>, ${pct(best[0][1], best[0][2])}%<br>Найслабша: <b>${esc(best[best.length - 1][0])}</b>, ${pct(best[best.length - 1][1], best[best.length - 1][2])}%</p>` : ''}
      <div class="hl">${l.map(m => `<button class="hm p${Math.min(m.pl, 4)}" data-m="${esc(m.id)}"><i>${m.pl}</i><span><b>${place(m)}</b><small>${when(m.at)}, ${(MODE[m.m] || 'Гра').toLowerCase()}</small><small class="tp">${topics(m).map(t => esc(t.n)).join(', ')}</small></span><span class="r"><b>${right(m)}/${m.qs.length}</b><small>${fmt(m.sc)} очок</small></span></button>`).join('')}</div>` : '<p class="hno">Поки порожньо. Зіграй гру до кінця, і тут з’являться теми, результат і всі твої відповіді.</p>'}</div>`);
    $('#hb', el).onclick = () => { Snd.click(); back(); }; $$('[data-m]', el).forEach(b => { b.onclick = () => { Snd.init(); Snd.click(); detail(b.dataset.m); }; });
  }
  return { MAX, all, put, add, save, open, detail, get last() { return last; } };
})();
