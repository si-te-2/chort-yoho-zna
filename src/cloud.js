/* ============================================================
   АКАУНТИ: пошта з паролем і Google через Firebase (безкоштовний тариф)
   Встав сюди apiKey і projectId свого проєкту Firebase. Вони публічні:
   дані захищають правила з файлу firestore.rules, а не ці рядки.
   Якщо поля порожні, працює лише вхід через Google без хмари.
   ============================================================ */
const FIREBASE = { apiKey: 'AIzaSyDkOD2_bE5dqtncFXwFxwSwfLdYsduy2QE', projectId: 'psychic-cursor-515619-i2' };
const Cloud = (() => {
  const on = !!(FIREBASE.apiKey && FIREBASE.projectId), IDT = 'https://identitytoolkit.googleapis.com/v1/accounts:', DOC = `https://firestore.googleapis.com/v1/projects/${FIREBASE.projectId}/databases/(default)/documents/users/`;
  const MSG = { EMAIL_EXISTS: 'На цю пошту вже є акаунт. Перемкнись на «Увійти».', INVALID_LOGIN_CREDENTIALS: 'Пошта або пароль не підходять.', EMAIL_NOT_FOUND: 'Пошта або пароль не підходять.', INVALID_PASSWORD: 'Пошта або пароль не підходять.', INVALID_EMAIL: 'Пошта написана з помилкою.', WEAK_PASSWORD: 'Пароль закороткий.', USER_DISABLED: 'Цей акаунт вимкнено.', TOO_MANY_ATTEMPTS_TRY_LATER: 'Забагато спроб. Зачекай кілька хвилин.', OPERATION_NOT_ALLOWED: 'Цей спосіб входу ще не ввімкнено.', CREDENTIAL_TOO_OLD_LOGIN_AGAIN: 'Спершу вийди й увійди знову, а тоді видаляй.', NET: 'Немає зв’язку із сервером. Перевір інтернет.' };
  let idt = '', exp = 0, busy = null;
  const text = e => MSG[e && e.message] || 'Щось пішло не так. Спробуй ще раз.', acc = () => store.get('auth', null);
  async function call(url, opt = {}) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); let r, d = null; try { r = await fetch(url, { ...opt, signal: c.signal }); } catch (e) { throw new Error('NET'); } finally { clearTimeout(t); }
    try { d = await r.json(); } catch (e) { d = null; } if (!r.ok) { const e = new Error(String(d && d.error && (d.error.message || d.error) || r.status).split(' ')[0].replace(/:$/, '')); e.status = r.status; throw e; } return d;
  }
  const auth = (m, body) => call(`${IDT}${m}?key=${FIREBASE.apiKey}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Firebase-Locale': 'uk' }, body: JSON.stringify(body) });
  const keep = (d, how) => { idt = d.idToken; exp = Date.now() + (+d.expiresIn - 120) * 1000; return { id: d.localId, how, email: d.email || '', rt: d.refreshToken, cloud: true, name: d.firstName || d.displayName || '', fresh: how === 'mail' ? d.kind === 'new' : !!d.isNewUser }; };
  async function token() {
    if (idt && Date.now() < exp) return idt; const a = acc(); if (!a || !a.rt || a.stale) throw new Error('OUT');
    if (!busy) busy = call(`https://securetoken.googleapis.com/v1/token?key=${FIREBASE.apiKey}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(a.rt) }).then(d => { idt = d.id_token; exp = Date.now() + (+d.expires_in - 120) * 1000; const n = acc(); if (n && n.id === a.id) store.set('auth', { ...n, rt: d.refresh_token }); return idt; }).finally(() => { busy = null; });
    return busy;
  }
  /* слабкий інтернет: пробуємо ще, перш ніж здатися */
  const again = async f => { for (let k = 0; ; k++) try { return await f(); } catch (e) { if (e.message !== 'NET' || k > 2) throw e; await new Promise(r => setTimeout(r, 700 * (k + 1))); } };
  const doc = async (path, method = 'GET', fields) => call(DOC + path, { method, headers: { Authorization: 'Bearer ' + await token(), ...(fields ? { 'Content-Type': 'application/json' } : {}) }, ...(fields ? { body: JSON.stringify({ fields }) } : {}) });
  const pack = (o, at) => ({ d: { stringValue: JSON.stringify(o) }, at: { integerValue: String(at || Date.now()) } }), unpack = x => { try { return JSON.parse(x.fields.d.stringValue); } catch (e) { return null; } };
  async function pull(id) {
    let user = null; try { user = unpack(await again(() => doc(id))); } catch (e) { if (e.status !== 404) throw e; }
    const g = await again(() => doc(`${id}/games?pageSize=${Hist.MAX}&orderBy=at%20desc`)); return { user, hist: (g.documents || []).map(unpack).filter(Boolean) };
  }
  /* черга: що ще не доїхало до хмари; пробуємо після кожної гри, при старті й коли з’явився інтернет */
  let run = null; const mark = (o = {}) => { const a = acc(); if (!on || !a || !a.cloud) return; const q = store.get('sync', { p: 0, g: [] }); store.set('sync', { p: 1, g: [...new Set([...q.g, ...(o.g || [])])] }); flush().catch(() => {}); };
  function flush() {
    const a = acc(); if (!on || !a || !a.cloud) return Promise.resolve(); if (run) return run;
    return run = (async () => { for (;;) { const q = store.get('sync', { p: 0, g: [] }); if (!q.p && !q.g.length) return; if (q.g.length) { const id = q.g[0], m = Hist.all().find(x => x.id === id); if (m) await doc(`${a.id}/games/${id}`, 'PATCH', pack(m, m.at)); const n = store.get('sync', q); store.set('sync', { ...n, g: n.g.filter(x => x !== id) }); continue; } store.set('sync', { p: 0, g: [] }); try { await doc(a.id, 'PATCH', pack(Profile.data())); } catch (e) { const n = store.get('sync', q); store.set('sync', { ...n, p: 1 }); throw e; } } })().finally(() => { run = null; });
  }
  addEventListener('online', () => flush().catch(() => {}));
  return {
    on, text, mark, flush, pull,
    async signUp(email, password) { const a = keep({ ...await auth('signUp', { email, password, returnSecureToken: true }), kind: 'new' }, 'mail'); auth('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: idt }).catch(() => {}); return a; },
    signIn: async (email, password) => keep({ ...await again(() => auth('signInWithPassword', { email, password, returnSecureToken: true })), kind: '' }, 'mail'),
    google: async cred => { const d = await again(() => auth('signInWithIdp', { postBody: 'id_token=' + encodeURIComponent(cred) + '&providerId=google.com', requestUri: location.origin, returnSecureToken: true })); if (!d.idToken) throw new Error('EMAIL_EXISTS'); return keep(d, 'google'); },
    async addPassword(email, password) { const a = acc(), d = await auth('update', { idToken: await token(), email, password, returnSecureToken: true }); idt = d.idToken || ''; exp = d.idToken ? Date.now() + (+d.expiresIn - 120) * 1000 : 0; if (d.refreshToken) store.set('auth', { ...a, rt: d.refreshToken }); },
    reset: email => auth('sendOobCode', { requestType: 'PASSWORD_RESET', email }), out() { idt = ''; exp = 0; },
    async wipe() { const a = acc(), t = await token(); for (;;) { const g = await doc(`${a.id}/games?pageSize=100`); if (!g.documents || !g.documents.length) break; for (const x of g.documents) await doc(`${a.id}/games/${x.name.split('/').pop()}`, 'DELETE'); } await doc(a.id, 'DELETE'); await auth('delete', { idToken: t }); }
  };
})();
