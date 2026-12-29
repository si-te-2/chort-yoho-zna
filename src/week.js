/* ============================================================
   ЩОТИЖНЕВІ ПОДАРУНКИ
   Щопонеділка (00:00 UTC) тиждень закривається. Подарунок отримує кожен, хто зіграв хоч одну гру,
   а перші місця рейтингу кращий. Місце рахує база за картками гравців: wk — цей тиждень, pw — попередній.
   Забрати можна раз на акаунт: Inv.wg — номер останнього тижня, за який подарунок уже видано.
   ============================================================ */
const Week = (() => {
  const WK = 1e7, GIFT = [{ c: 'imp', g: 0 }, { c: 'pot', g: 300, i: 'rking' }, { c: 'pot', g: 150 }, { c: 'imp', g: 150 }], last = () => Market.week() - 1; let synced = false, asked = false, busy = false;
  const mine = () => { const m = Profile.me(), L = last(); return !m ? 0 : m.wk === L ? m.wx | 0 : Math.floor((m.pw || 0) / WK) === L ? m.pw % WK : 0; };
  const cloud = () => !!(store.get('auth', null) || {}).cloud, ready = () => mine() > 0 && Inv.get().wg < last() && (synced || !cloud());
  const left = () => { const h = Math.ceil((((Market.week() + 1) * 7 - 3) * 864e5 - Date.now()) / 36e5), d = Math.ceil(h / 24); return h > 24 ? `${d} ${plural(d, 'день', 'дні', 'днів')}` : `${h} ${plural(h, 'година', 'години', 'годин')}`; };
  const kase = c => `<svg viewBox="0 -4 100 106" aria-hidden="true">${CASES[c].art}</svg>`;
  /* призове місце — коли за тобою є хоч один гравець: самому собі перемогти не можна */
  const gift = r => r && r.place <= 3 && r.place < r.total ? GIFT[r.place] : GIFT[0];
  const goods = g => `<div class="wkr">${g.i ? `<div class="it q3">${Hub.thumb(g.i)}<b>${ITEMS[g.i].n}</b></div>` : ''}<div class="it q${g.c === 'pot' ? 2 : 1}">${kase(g.c)}<b>${CASES[g.c].n}</b></div>${g.g ? `<div class="it q0"><span class="emj">${ICON.coin}</span><b>${g.g} монеток</b></div>` : ''}</div>`;
  /* місце за минулий тиждень; null — гравця немає в рейтингу */
  async function result() {
    const id = Market.uid(), L = last(), a = L * WK, b = a + WK; if (!id || (Profile.me() || {}).pub !== 1 || !store.get('pwok', 0)) return null; const me = (await Cloud.many('board', [id])).map(([k, x]) => Market.card(k, x))[0], val = me ? [me.wk, me.pw].find(v => v > a && v < b) : 0; if (!val) return null;
    const [w1, p1, w2, p2, t1, t2] = await Promise.all([Cloud.between('board', 'wk', val, b), Cloud.between('board', 'pw', val, b), Cloud.between('board', 'wk', a, b), Cloud.between('board', 'pw', a, b), Cloud.range('board', 'wk', a, b, 3), Cloud.range('board', 'pw', a, b, 3)]);
    const top = [...t1.map(([k, x]) => [Market.card(k, x), x.wk - a]), ...t2.map(([k, x]) => [Market.card(k, x), x.pw - a])].filter(x => x[0]).sort((x, y) => y[1] - x[1]).slice(0, 3); return { place: 1 + w1 + p1, total: w2 + p2, top };
  }
  async function open() {
    if (busy || !ready()) return; busy = asked = true; const d = openModal('<h2>Підсумки тижня</h2><p class="hint">Рахую очки…</p>'); let r;
    try { r = await result(); } catch (e) { busy = false; if (!d.isConnected) return; d.innerHTML = '<h2>Підсумки тижня</h2><p>Не вийшло дізнатись твоє місце. Перевір інтернет: подарунок нікуди не дінеться.</p><div class="row c mt"><button class="btn gh" data-x>Пізніше</button><button class="btn cy" id="wr">Ще раз</button></div>'; $('#wr', d).onclick = () => { Snd.click(); open(); }; return; }
    busy = false; if (!d.isConnected) return; const g = gift(r), n = r ? r.place : 0, win = g !== GIFT[0];
    d.innerHTML = `<div class="wkm"><small>Минулий тиждень: ${fmt(mine())} XP</small><h2>${n === 1 && win ? 'Ти чемпіон тижня!' : win ? `${n}-ге місце тижня!`.replace('3-ге', '3-тє') : 'Подарунок тижня'}</h2>${r && r.top.length > 1 ? `<div class="wkt">${r.top.map(([c, x], i) => `<div class="${c.id === Market.uid() ? 'me' : ''}"><i>${i + 1}</i>${av(c.av, c.c)}<b>${esc(c.n)}</b><small>${fmt(x)} XP</small></div>`).join('')}</div>` : ''}${n > 3 ? `<p>Твоє місце: ${n} з ${r.total}.</p>` : ''}${goods(g)}${r ? '' : `<p class="hint">${!cloud() ? 'Увійди в акаунт і стань у рейтинг' : 'Стань у рейтинг'}, щоб змагатись за кращі подарунки.</p>`}<div class="row c mt"><button class="btn big pk go" id="wt">Забрати</button></div></div>`;
    if (win) { Snd.fanfare(); Fx.confetti(innerWidth / 2, innerHeight * .4, 120, 720); } else Snd.right(); Host.line(n === 1 && win ? 'weekWin' : win ? 'weekTop' : 'weekAll', {}, 'clap'); $('#wt', d).onclick = () => { Snd.click(); take(g); };
  }
  function take(g) {
    if (!ready()) return closeModal(); const L = last(), i = Inv.get(); i.wg = L; store.set('inv', i); if (g.g) { Inv.earn(g.g); Inv.claim(L, g.g, 1); } let t = g.g ? `+${g.g} монеток` : ''; if (g.i) { const r = Inv.give(g.i); t += r.dup ? `. Вінок уже є: ще +${r.back}` : `. «${ITEMS[g.i].n}» чекає в гардеробі`; }
    closeModal(); Hub.open('cases'); Hub.spin(g.c, true); if (t) { Snd.coin(); toast(t); }
  }
  /* блок на сторінці «Цей тиждень» */
  const html = () => `<div class="mkp wkb"><b>${ready() ? 'Твій подарунок чекає!' : 'Подарунки щопонеділка'}</b>${ready() ? '<button class="btn pk" data-k="gift">Забрати подарунок</button>' : `<p>Наступні через ${left()}. Зіграй хоч одну гру за тиждень, і щось та отримаєш.</p>`}<ul>${[1, 2, 3, 0].map(n => { const g = GIFT[n]; return `<li><i class="n${n}">${n || '✓'}</i><span><b>${n ? ['', 'Перше місце', 'Друге місце', 'Третє місце'][n] : 'Усі, хто грав'}</b><small>${[g.i ? 'рамка «' + ITEMS[g.i].n + '»' : '', CASES[g.c].n, g.g ? g.g + ' монеток' : ''].filter(Boolean).join(', ')}</small></span>${g.i ? Hub.thumb(g.i) : kase(g.c)}</li>`; }).join('')}</ul><p>Місце призове, якщо за тобою є хоч один гравець.</p></div>`;
  setInterval(() => { if (!asked && !document.hidden && $('.homev') && !G.on && !Net.S.on && !modal.classList.contains('on') && ready()) open(); }, 2500);
  return { ready, open, html, sync() { synced = true; Hub.tick(); }, out() { synced = asked = false; } };
})();
