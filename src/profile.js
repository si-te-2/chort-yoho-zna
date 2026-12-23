/* ============================================================
   ПРОФІЛЬ: реєстрація, яку пам'ятає цей пристрій
   Сервера в гри немає, тому нік і статистика лежать у браузері.
   Щоб увімкнути вхід через Google, встав сюди Client ID із Google
   (він публічний; секретний ключ сюди вставляти не можна).
   ============================================================ */
const GOOGLE_CLIENT_ID = '357553253354-odmu90c93r1j64k750rev5045obkjicn.apps.googleusercontent.com';
const Profile = (() => {
  const ok = m => m && m.reg && AVATARS[m.av] && COLORS.includes(m.color) && typeof m.name === 'string' && m.name.trim();
  const me = () => { const m = store.get('me', null); return ok(m) ? { ...m, name: m.name.slice(0, 20) } : null; };
  const save = o => { const m = { games: 0, wins: 0, ...store.get('me', {}), ...o, reg: true }; store.set('me', m); Lobby.setMe({ name: m.name, av: m.av, color: m.color }); };
  const stat = m => `Рівень ${Awards.level(m.xp | 0).n}: ${Awards.level(m.xp | 0).title}`, full = m => m.games ? `${m.games} ${plural(m.games, 'гра', 'гри', 'ігор')}, ${m.wins} ${plural(m.wins, 'перемога', 'перемоги', 'перемог')}` : 'Ще жодної гри';
  /* Google повертає підписаний рядок; беремо з нього лише ім'я */
  function google(box, done) {
    if (!GOOGLE_CLIENT_ID || !box) return; const draw = () => { try { google_().initialize({ client_id: GOOGLE_CLIENT_ID, callback: r => { try { const b = r.credential.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'), p = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), c => c.charCodeAt(0)))); done(String(p.given_name || p.name || '').slice(0, 20)); } catch (e) { toast('Google відповів щось дивне. Спробуй ще раз.'); } } }); google_().renderButton(box, { theme: 'filled_blue', size: 'large', shape: 'pill', text: 'signin_with', locale: 'uk' }); } catch (e) { box.textContent = 'Вхід через Google зараз недоступний.'; } };
    const google_ = () => window.google.accounts.id; if (window.google && window.google.accounts) return draw(); const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = draw; s.onerror = () => { box.textContent = 'Вхід через Google зараз недоступний.'; }; document.head.append(s);
  }
  function open(then, first) {
    resetStage(); Snd.music('lobby'); const old = me(), m = old || { name: '', av: pick(AV_KEYS), color: pick(COLORS), google: false }; if (!first) $('#bHome').style.visibility = '';
    const el = show(`<div class="regv"><h2>${old ? 'Твій профіль' : 'Реєстрація'}</h2>
      ${GOOGLE_CLIENT_ID ? `<div id="gbox">${m.google ? '<span class="tag g">Вхід через Google виконано</span>' : ''}</div>` : ''}
      <label for="nick">Придумай нікнейм</label><input id="nick" maxlength="20" autocomplete="off" placeholder="Наприклад, Борщ_Мен" value="${esc(m.name)}">
      <div class="big"></div><div class="sw">${COLORS.map(c => `<button data-c="${c}" style="--c:${c}" aria-label="Колір ${c}"><i></i></button>`).join('')}</div><div class="avg"></div>
      <p class="hint">${old ? `${stat(old)}. ${full(old)}. ` : ''}Нік зберігається на цьому пристрої.</p>
      <div class="row c"><button class="btn big pk go" id="save">${old ? 'Зберегти' : 'Увійти в гру'}</button>${old ? '<button class="btn sm gh" id="out">Вийти з профілю</button>' : ''}</div>${old ? Awards.html() : ''}</div>`, 'reg');
    const nick = $('#nick', el), paint = () => { $('.big', el).innerHTML = av(m.av, m.color); $$('[data-c]', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.c === m.color)); $('.avg', el).innerHTML = AV_KEYS.map(k => `<button data-a="${k}" aria-label="${AVATARS[k][0]}" title="${AVATARS[k][0]}" aria-pressed="${k === m.av}">${av(k, m.color)}</button>`).join(''); }; paint();
    if (!m.google) google($('#gbox', el), n => { m.google = true; if (!nick.value.trim()) nick.value = n; $('#gbox', el).innerHTML = '<span class="tag g">Вхід через Google виконано</span>'; Snd.right(); });
    const go = () => { const n = nick.value.replace(/\s+/g, ' ').trim(); if (n.length < 2) { nick.focus(); Snd.wah(); return toast('Нік має бути хоча б із двох символів.'); } Snd.fanfare(); save({ name: n, av: m.av, color: m.color, google: !!m.google }); then(); };
    nick.onkeydown = e => { if (e.key === 'Enter') go(); };
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; Snd.init(); const d = b.dataset; if (d.c) { m.color = d.c; Snd.click(); paint(); } else if (d.a) { m.av = d.a; Snd.click(); paint(); } else if (b.id === 'save') go(); else if (b.id === 'out') { Snd.click(); const x = openModal('<h2>Вийти з профілю?</h2><p>Нік і статистика зітруться з цього пристрою.</p><div class="row c mt"><button class="btn gh" data-x>Лишитись</button><button class="btn pk" id="yes">Вийти</button></div>'); $('#yes', x).onclick = () => { closeModal(); store.set('me', null); store.set('awards', []); Profile.met = false; open(then, true); }; } };
    Host.line(old ? 'regEdit' : 'reg');
  }
  function played(rk) { // рахуємо гру один раз, навіть якщо сторінку перезавантажили на подіумі
    const m = me(); if (!m) return; const p = G.online ? G.me : G.players.find(x => x.human && x.name === m.name); if (!p) return; if (G.online) { if (store.get('lastgame', '') === Net.S.gid) return; store.set('lastgame', Net.S.gid); } const won = rk[0] === p, a = Awards.level(m.xp | 0), xp = (m.xp | 0) + 15 + Math.min(120, Math.round(p.score / 150)) + (won ? 40 : 0), n = { games: (m.games | 0) + 1, wins: (m.wins | 0) + (won ? 1 : 0), xp }; save(n); const b = Awards.level(xp); setTimeout(() => { const f = Awards.check({ ...n, won, p, s: p.s, n: rk.length }); if (b.n > a.n) Awards.note('Рівень ' + b.n, b.title); setTimeout(live(() => { if (b.n > a.n) Host.line('level'); else if (f) Host.line('achieve'); }), 9000); }, 6000);
  }
  const badge = () => { const m = me(); return m ? `<button class="mecard" id="prof" aria-label="Твій профіль">${av(m.av, m.color)}<span><b>${esc(m.name)}</b><small>${stat(m)}</small></span></button>` : '<span></span>'; };
  return { me, save, open, played, badge, met: false };
})();
