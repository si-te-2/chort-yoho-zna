// Збирає всі тексти, які Чорт каже вголос: ключ, емоція, текст
import fs from 'fs';
const dir = new URL('../src/', import.meta.url), read = f => fs.readFileSync(new URL(f, dir), 'utf8');
const { TOPICS, LINES, BLITZ, NEWS, SOFT, SOFTNEWS, SOFTC, FIBS } = new Function(`const PICON={},TICON={};${read('questions.js')}\n${read('more.js')}\n${read('lines.js')}\n${read('sharp.js')}\n${read('satire.js')}\n${read('fresh.js')}\n${read('soft.js')}\n${read('wild.js')}\n${read('levels.js')}\n${read('deep.js')}\n${read('extra.js')}\n${read('teams.js')}\nreturn {FIBS,TOPICS,LINES,BLITZ,NEWS,SOFT,SOFTNEWS,SOFTC}`)();
const key = t => { let h = 2166136261; for (const c of new TextEncoder().encode(t)) { h ^= c; h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
const vt = (t, v = {}) => t.replace(/\{(\w)(?:\|([^}]*))?\}/g, (_, k, d) => d !== undefined ? d : v[k] ?? ''), out = new Map(), add = (t, e) => { const k = key(t); if (!out.has(k)) out.set(k, [e, t]); };
const evil = /^(prank|pranks|hurry|help|wheel|P_)/;
for (const src of [LINES, SOFT]) for (const k in src) for (const x of src[k]) { const [e, t] = Array.isArray(x) ? x : [k === 'r_final' ? 'hell' : k === 'hurry' ? 'shock' : k === 'meet' || k.startsWith('T_') || k === 'sound' || k === 'moodAsk' ? 'clap' : evil.test(k) ? 'evil' : 'sly', x]; for (const a of /\{a\}/.test(t) ? ['А', 'Б', 'В', 'Г'] : ['']) add(vt(t, { a }), e); }
for (const t of TOPICS) for (const q of [...t.q, t.fin]) { add(q.q, 'read'); add(q.c, 'sly'); }
for (const b of BLITZ) { add(b.q, 'read'); add(b.c, 'sly'); }
for (const n of [...NEWS, ...SOFTNEWS]) add(n, 'news');
for (const f of FIBS) { add(f.q, 'read'); add(f.c, 'sly'); }
for (const c of Object.values(SOFTC)) add(c, 'sly');
console.log([...out].map(([k, [e, t]]) => `${k}\t${e}\t${t}`).join('\n'));
