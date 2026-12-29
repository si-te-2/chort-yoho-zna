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
  /* монетки з бази: нові акаунти мають окремі поля, старі — число в тексті профілю (old), порожні — none */
  const got = f => { try { const i = JSON.parse(f.d.stringValue).inv; return { lv: i.lv | 0, wg: i.wg | 0 }; } catch (e) { return { lv: 0, wg: 0 }; } };
  const coinsOf = x => {
    const f = x && x.fields; if (!f) return { g: Inv.START, s: 0, old: 1, none: 1 }; if (f.g) return { g: +f.g.integerValue, s: +f.s.integerValue, dg: +f.dg.integerValue, day: +f.day.integerValue, t: f.t.timestampValue, o: f.o.stringValue, ...got(f), ver: x.updateTime };
    const m = /"inv":[{]"g":([0-9]{1,8}),"s":([0-9]{1,8}),/.exec(f.d ? f.d.stringValue : ''); return { g: m ? +m[1] : Inv.START, s: m ? +m[2] : 0, old: 1, ver: x.updateTime };
  };
  const BASE = DOC.slice(0, -7), json = async (m, body) => call(BASE + m, { method: 'POST', headers: { Authorization: 'Bearer ' + await token(), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  /* профіль пишемо разом із монетками одним записом; якщо інший пристрій устиг раніше, читаємо ще раз */
  let guard = store.get('guard', 0), legacy = 0, later = 0;
  async function push(a) {
    const name = BASE.replace(/^.*?\/v1\//, '') + '/users/' + a.id, plain = () => doc(a.id, 'PATCH', pack(Profile.data())); if (Date.now() < legacy) return plain();
    for (let k = 0, hold = false; ; k++) {
      const r = (await json(':batchGet', { documents: [name] }))[0], v = coinsOf(r.found), w = Inv.bill(v, Date.parse(r.readTime), hold), o = Profile.data(), int = n => ({ integerValue: String(n) }); o.inv = { ...o.inv, g: w.g, s: w.s };
      const fields = { ...pack(o), g: int(w.g), s: int(w.s), dg: int(w.dg), day: int(w.day), o: { stringValue: w.op.id }, ...(w.stamp ? {} : { t: { timestampValue: v.t } }) };
      try { await json(':commit', { writes: [{ update: { name, fields }, ...(w.stamp ? { updateTransforms: [{ fieldPath: 't', setToServerValue: 'REQUEST_TIME' }] } : {}), currentDocument: v.none ? { exists: false } : { updateTime: v.ver } }] }); }
      catch (e) { if ((e.status === 400 || e.status === 409) && k < 3) continue; if (e.status === 403 && v.old) { await plain(); guard = 0; store.set('guard', 0); legacy = Date.now() + 3e5; return; } if (e.status === 403 && !hold) { hold = true; continue; } throw e; } // 403 на старому акаунті: нові правила ще не вставлені, пишемо по-старому
      Inv.paid(w); await Market.publish(w.g, w.s).catch(e => console.info('Рейтинг:', e.message)); guard = 1; store.set('guard', 1); clearTimeout(later); if (Inv.pending() && !w.full) later = setTimeout(() => mark(), 125000); return;
    }
  }
  /* видалення акаунта: стираємо все особисте, лишаються тільки числа лічильника монеток, інакше їх можна було б скидати й набирати знову */
  async function blank(id) { const x = await doc(id), f = x.fields; if (!f.g) return doc(id, 'DELETE'); await json(':commit', { writes: [{ update: { name: BASE.replace(/^.*?\/v1\//, '') + '/users/' + id, fields: { ...f, d: { stringValue: '' }, at: { integerValue: '0' }, day: { integerValue: String(Math.floor(Date.now() / 864e5)) }, dg: +f.day.integerValue === Math.floor(Date.now() / 864e5) ? f.dg : f.g } }, currentDocument: { updateTime: x.updateTime } }] }); }
  async function pull(id) {
    let user = null; try { const x = await again(() => doc(id)); user = unpack(x) || {}; user.$ = coinsOf(x); guard = user.$.old ? 0 : 1; store.set('guard', guard); } catch (e) { if (e.status !== 404) throw e; }
    const g = await again(() => doc(`${id}/games?pageSize=${Hist.MAX}&orderBy=at%20desc`)); return { user, hist: (g.documents || []).map(unpack).filter(Boolean) };
  }
  /* рейтинг та обмін: прості записи, які читають інші гравці */
  const enc = v => Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : typeof v === 'number' ? { integerValue: String(v) } : { stringValue: v }, dec = v => 'arrayValue' in v ? (v.arrayValue.values || []).map(dec) : 'integerValue' in v ? +v.integerValue : 'timestampValue' in v ? Date.parse(v.timestampValue) : v.stringValue;
  const plainDoc = x => [x.name.split('/').pop(), { ...Object.fromEntries(Object.entries(x.fields || {}).map(([k, v]) => [k, dec(v)])), $: x.updateTime }], full = p => BASE.replace(/^.*?\/v1\//, '') + '/' + p, write = w => json(':commit', { writes: [w] });
  const ask = async q => (await again(() => json(':runQuery', { structuredQuery: q }))).filter(r => r.document).map(r => plainDoc(r.document));
  const where = (f, op, v) => ({ fieldFilter: { field: { fieldPath: f }, op, value: enc(v) } });
  const span = (f, a, b) => ({ compositeFilter: { op: 'AND', filters: [where(f, 'GREATER_THAN', a), where(f, 'LESS_THAN', b)] } }), count = async (c, w) => +(await json(':runAggregationQuery', { structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: c }], where: w }, aggregations: [{ alias: 'n', count: {} }] } }))[0].result.aggregateFields.n.integerValue;
  const pub = {
    put: (p, o, stamp, fresh) => write({ update: { name: full(p), fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)])) }, updateTransforms: [{ fieldPath: stamp, setToServerValue: 'REQUEST_TIME' }], ...(fresh ? { currentDocument: { exists: false } } : {}) }),
    turn: (p, st, ver) => write({ update: { name: full(p), fields: { st: enc(st) } }, updateMask: { fieldPaths: ['st'] }, currentDocument: ver ? { updateTime: ver } : { exists: true } }), del: p => write({ delete: full(p) }),
    top: (c, f, n) => ask({ from: [{ collectionId: c }], orderBy: [{ field: { fieldPath: f }, direction: 'DESCENDING' }], limit: n }), find: (c, f, v, n) => ask({ from: [{ collectionId: c }], where: where(f, 'EQUAL', v), limit: n }),
    many: async (c, ids) => (await json(':batchGet', { documents: ids.map(i => full(c + '/' + i)) })).filter(r => r.found).map(r => plainDoc(r.found)),
    range: (c, f, a, b, n) => ask({ from: [{ collectionId: c }], where: span(f, a, b), orderBy: [{ field: { fieldPath: f }, direction: 'DESCENDING' }], limit: n }),
    between: (c, f, a, b) => count(c, span(f, a, b)),
    above: (c, f, v) => count(c, where(f, 'GREATER_THAN', v))
  };
  /* черга: що ще не доїхало до хмари; пробуємо після кожної гри, при старті й коли з’явився інтернет */
  let run = null; const mark = (o = {}) => { const a = acc(); if (!on || !a || !a.cloud) return; const q = store.get('sync', { p: 0, g: [] }); store.set('sync', { p: 1, g: [...new Set([...q.g, ...(o.g || [])])] }); flush().catch(() => {}); };
  function flush() {
    const a = acc(); if (!on || !a || !a.cloud) return Promise.resolve(); if (run) return run;
    return run = (async () => { for (;;) { const q = store.get('sync', { p: 0, g: [] }); if (!q.p && !q.g.length) return; if (q.g.length) { const id = q.g[0], m = Hist.all().find(x => x.id === id); if (m) await doc(`${a.id}/games/${id}`, 'PATCH', pack(m, m.at)); const n = store.get('sync', q); store.set('sync', { ...n, g: n.g.filter(x => x !== id) }); continue; } store.set('sync', { p: 0, g: [] }); try { await push(a); } catch (e) { const n = store.get('sync', q); store.set('sync', { ...n, p: 1 }); throw e; } } })().finally(() => { run = null; });
  }
  addEventListener('online', () => flush().catch(() => {}));
  return {
    on, text, mark, flush, pull, ...pub, get guard() { return !!guard; },
    async signUp(email, password) { const a = keep({ ...await auth('signUp', { email, password, returnSecureToken: true }), kind: 'new' }, 'mail'); auth('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: idt }).catch(() => {}); return a; },
    signIn: async (email, password) => keep({ ...await again(() => auth('signInWithPassword', { email, password, returnSecureToken: true })), kind: '' }, 'mail'),
    google: async cred => { const d = await again(() => auth('signInWithIdp', { postBody: 'id_token=' + encodeURIComponent(cred) + '&providerId=google.com', requestUri: location.origin, returnSecureToken: true })); if (!d.idToken) throw new Error('EMAIL_EXISTS'); return keep(d, 'google'); },
    async addPassword(email, password) { const a = acc(), d = await auth('update', { idToken: await token(), email, password, returnSecureToken: true }); idt = d.idToken || ''; exp = d.idToken ? Date.now() + (+d.expiresIn - 120) * 1000 : 0; if (d.refreshToken) store.set('auth', { ...a, rt: d.refreshToken }); },
    reset: email => auth('sendOobCode', { requestType: 'PASSWORD_RESET', email }), out() { idt = ''; exp = 0; },
    async wipe() { const a = acc(), t = await token(); await Market.wipe().catch(() => {}); for (;;) { const g = await doc(`${a.id}/games?pageSize=100`); if (!g.documents || !g.documents.length) break; for (const x of g.documents) await doc(`${a.id}/games/${x.name.split('/').pop()}`, 'DELETE'); } await blank(a.id).catch(e => { if (e.status !== 404) throw e; }); await auth('delete', { idToken: t }); }
  };
})();
