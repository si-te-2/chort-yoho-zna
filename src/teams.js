/* ============================================================
   КОМАНДИ: онлайн 2 на 2 і 3 на 3. Пекло (0) проти Раю (1).
   G.tm — скільки людей у команді (0 — кожен за себе), p.t — команда гравця.
   ============================================================ */
const TEAMS = [{ n: 'Пекло', to: 'в Пекло', c: '#ff8a4c', pal: ['#ff8a4c', '#ffcf4a', '#ff5f7a'] }, { n: 'Рай', to: 'в Рай', c: '#67ccff', pal: ['#67ccff', '#9da6ff', '#55e6d2'] }];
const FORMATS = [[0, 'Кожен за себе'], [2, '2 на 2'], [3, '3 на 3']];
const fmtRow = cur => `<div class="fmt" role="group" aria-label="Формат гри">${FORMATS.map(([v, t]) => `<button type="button" data-set="tm" data-v="${v}" aria-pressed="${(cur | 0) === v}">${t}</button>`).join('')}</div>`;
Object.assign(LINES, {
  tmOn: [['sly', 'Пекло проти Раю! Нарешті чесний поділ.'], ['clap', 'Команди! Тепер є на кого звалити провину.']],
  tmMeet: [['clap', 'Пекло проти Раю! Обидві команди я знаю особисто.'], ['sly', 'Дві команди, один Чорт. Сваритися дозволено.']],
  tmLead0: [['clap', 'Попереду Пекло! Я не радію, я просто так свічуся.'], ['sly', 'Веде Пекло! Вдома й стіни гріють.']],
  tmLead1: [['bored', 'Попереду Рай! Хтось там явно списує.'], ['sly', 'Веде Рай! Мені вже дзвонило начальство.']],
  tmTurn0: [['evil', 'Пекло вирвалося вперед! Стало спекотно.']],
  tmTurn1: [['shock', 'Рай вирвався вперед! Німби трохи тиснуть.']],
  tmClose: [['sly', 'Різниця крихітна! Чути, як скриплять зуби.'], ['evil', 'Майже нічия! Нерви натягнуті краще за струни.']],
  tmAll: [['shock', 'Уся команда знала! Підозріло злагоджено.'], ['clap', 'Командою, разом і правильно! Аж гидко.']],
  tmWin0: [['clap', 'Перемогло Пекло! Казани за рахунок закладу!']],
  tmWin1: [['sad', 'Переміг Рай! Гаразд, крила заслужили.']]
});
const Team = {
  of: t => G.players.filter(p => p.t === t),
  sum: (t, k = 'score') => G.players.reduce((a, p) => a + (p.t === t ? p[k] : 0), 0),
  foe: (a, b) => a !== b && !(G.tm && a.t === b.t),
  /* хто попереду; за рівних очок — хто більше знав, а далі хто швидший */
  best() { const f = [t => Team.sum(t), t => Team.of(t).reduce((a, p) => a + p.s.ok, 0), t => -Team.of(t).reduce((a, p) => a + p.s.time, 0)]; for (const g of f) { const d = g(1) - g(0); if (d) return d > 0 ? 1 : 0; } return 0; },
  rank() { const w = Team.best(); return [...G.players].sort((a, b) => (a.t !== w) - (b.t !== w) || b.score - a.score); },
  place() { const w = Team.best(); G.players.forEach(p => { p.place = p.t === w ? 1 : 2; p.worst = Math.max(p.worst, p.place); }); return w; },
  rules: { lie: ['Напиши брехню, схожу на правду', 'Хто з суперників повірив, дарує тобі 500', 'Знайдеш правду — плюс 1000'], draw: ['Малює по одному з кожної команди', 'Швидше вгадав — більше очок', 'Художнику 600 за кожного свого, хто впізнав'], boss: ['Обидві команди б’ють Чорта', 'Правильна відповідь б’є, помилка лікує', 'Хто завдав більше шкоди, забирає здобич'] },
  mini: () => G.tm ? `<span class="tag tmini"><b style="color:${TEAMS[0].c}">${fmt(Team.sum(0))}</b> : <b style="color:${TEAMS[1].c}">${fmt(Team.sum(1))}</b></span>` : '',
  vs: (cell, mid = 'проти') => `<div class="vs">${[0, 1].map(t => `<section class="vt" data-tm="${t}" style="--c:${TEAMS[t].c}"><h3>${TEAMS[t].n}</h3>${cell(t)}</section>`).join(`<i>${mid}</i>`)}</div>`
};
/* рахунок: дві команди, канат між ними й внесок кожного */
async function teamBoard() {
  Snd.music('calm'); const old = [0, 1].map(t => Team.sum(t, 'prev')), now = [0, 1].map(t => Team.sum(t)), was = old[0] === old[1] ? -1 : +(old[1] > old[0]); G.boards = (G.boards || 0) + 1;
  const el = show(`<div class="head"><h2>Рахунок</h2><span class="tag">${ROUND[G.round].name}</span></div><div class="rope" style="--a:${TEAMS[0].c};--b:${TEAMS[1].c}"><i></i></div>${Team.vs(t => `<output>0</output><div class="vl">${Team.of(t).sort((a, b) => b.score - a.score).map(p => `<div class="${p === G.me ? 'me' : ''}">${av(p.av, p.color)}<span>${esc(p.name)}</span><b data-p="${p.id}"></b></div>`).join('')}</div>`, '')}`, 'tboard'), out = $$('output', el), rope = $('.rope', el);
  const paint = k => { const v = [0, 1].map(t => lerp(old[t], now[t], k)); out.forEach((o, t) => { o.textContent = fmt(Math.round(v[t])); }); rope.style.setProperty('--k', clamp(.5 + (v[0] - v[1]) / Math.max(3000, v[0] + v[1]) * .9, .08, .92)); G.players.forEach(p => { $(`[data-p="${p.id}"]`, el).textContent = fmt(Math.round(lerp(p.prev, p.score, k))); }); };
  paint(0); Host.look(el); await wait(650); const moved = G.players.some(p => p.score !== p.prev); if (G.players.some(p => p.score > p.prev)) Snd.drum(1.7);
  if (moved) await new Promise(res => { let t = 0, last = performance.now(); const tk = G.tk, loop = x => { if (tk !== G.tk) return; t += clamp(x - last, 0, 60) / pace(); last = x; const k = clamp(t / 1900, 0, 1); paint(k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2); k < 1 ? requestAnimationFrame(loop) : res(); }; requestAnimationFrame(loop); });
  paint(1); const w = Team.place(), gap = Math.abs(now[0] - now[1]);
  if (now[0] + now[1]) { const s = $(`[data-tm="${w}"]`, el); s.classList.add('up'); s.insertAdjacentHTML('afterbegin', `<span class="crown">${ICON.crown}</span>`); Snd.crown(); Fx.sparks(...mid(s), 40, TEAMS[w].c); await Host.line(gap < 400 ? 'tmClose' : was > -1 && was !== w ? 'tmTurn' + w : 'tmLead' + w); }
  await next(el);
}
