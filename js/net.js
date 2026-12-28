// 인터넷 저장: 이름 + 숫자 4자리. Firebase Firestore 를 주소로 직접 부른다(따로 받는 프로그램 없음)
// 프로젝트 이름은 비밀이 아니다. 지키는 일은 firestore.rules 가 한다. 관리자 열쇠는 쓰지 않는다
import { TEST } from './again.js';
const PID = 'gamepet-12feb', ROOT = `projects/${PID}/databases/(default)/documents`, HOST = 'https://firestore.googleapis.com/v1/';
const KEY = 'mouse-dragon-net-v1', MIN = 60000, GAP = MIN, SOON = 8000, ROLL = 10 * MIN;
let L = [], host = null; const wait = {}; // L 칸마다 연결 정보, wait 칸마다 { t 마지막으로 올린 때, b 이때까지 쉼, busy, tm, st }
const W = i => wait[i] ||= { t: 0, b: 0, busy: 0, tm: 0, st: '' }, sleep = t => new Promise(r => setTimeout(r, t));
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ slots: L })); } catch { } };
// h: slot(i) 저장, put(i, s) 저장을 갈아 끼움, ok(s), fix(s), ask(이 기기 것, 인터넷 것, 시각) 고르기, moved(i) 저장이 바뀜, idle() 놀고 있지 않은가, ui() 화면 새로
export function init(h) { host = h; if (TEST) return; try { L = JSON.parse(localStorage.getItem(KEY))?.slots || []; } catch { L = []; } L = [0, 1, 2, 3].map(i => { const q = L[i], s = h.slot(i); return q?.v && s && q.nick === s.nick ? q : null; }); }
export const link = i => L[i] || null, able = () => !TEST && !!globalThis.crypto?.subtle, find = k => L.findIndex(q => q && q.id === k.id);
export const unlink = i => { if (!L[i]) return; clearTimeout(W(i).tm); L[i] = null; delete wait[i]; keep(); };

// ---------- 이름과 숫자를 되돌리기 어려운 값으로 ----------
const enc = new TextEncoder(), clean = s => s.normalize('NFC').replace(/\s+/g, '').toLowerCase(), hexa = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
export async function hard(text, salt, it) { const k = await crypto.subtle.importKey('raw', enc.encode(text), 'PBKDF2', false, ['deriveBits']); return hexa(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: it }, k, 256))); }
export async function key(name, pin) { const c = clean(name), n = await hard(c, 'mouse-dragon/name/1', 120000); return { n, id: await hard(c + '/' + pin, 'mouse-dragon/save/1/' + n, 300000) }; }

// ---------- 창고와 주고받기 ----------
export { ROOT }; // 가족 글(famnet.js)도 같은 창고를 쓴다
export const str = v => ({ stringValue: v }), int = v => ({ integerValue: String(Math.round(v)) }), out = f => { const o = {}; for (const k in f) { const v = f[k]; o[k] = v.integerValue !== undefined ? +v.integerValue : v.stringValue ?? v.timestampValue; } return o; };
// st: ok, none 없음, no 거절, off 연결 안 됨이나 오늘 몫을 다 씀
export async function call(path, body) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 9000), b = body && JSON.stringify(body);
  try { const r = await fetch(HOST + path, { method: b ? 'POST' : 'GET', body: b, signal: c.signal, cache: 'no-store', keepalive: !!b && b.length < 40000 }), j = await r.json().catch(() => ({})); return { st: r.ok ? 'ok' : r.status === 429 || r.status >= 500 ? 'off' : r.status === 404 ? 'none' : 'no', full: r.status === 429, j }; } catch { return { st: 'off', j: {} }; } finally { clearTimeout(t); }
}
export const now = (...p) => p.map(fieldPath => ({ fieldPath, setToServerValue: 'REQUEST_TIME' })), send = (...writes) => call(ROOT + ':commit', { writes });
const parse = t => { try { const s = JSON.parse(t); return host.ok(s) && !s.fam && s.hero.id && s.nick && s.lvl >= 1 && s.money >= 0 ? s : null; } catch { return null; } };
// 자리를 아는 기기가 저장을 읽는다. d: 창고의 저장, S 는 풀어 놓은 저장(깨졌으면 없음)
async function read(v) { const r = await call(`${ROOT}/v/${v}`); if (r.st !== 'ok') return { st: r.st === 'no' ? 'none' : r.st }; const f = out(r.j.fields || {}); return { st: 'ok', d: { ...f, v, ut: r.j.updateTime, S: parse(f.s) } }; }
// 이름과 숫자로 열어 보기: 먼저 시도를 적고(여기서 막히면 쉬는 중), 맞으면 자리를 받아 읽는다. st: ok, none, wait, off
export async function open(k) {
  const name = `${ROOT}/t/${k.n}`; let a = await send({ update: { name, fields: { id: str(k.id) } }, updateMask: { fieldPaths: ['id'] }, updateTransforms: [...now('at'), { fieldPath: 'c', increment: int(1) }] });
  if (a.st === 'no') a = await send({ update: { name, fields: { id: str(k.id), c: int(1) } }, updateMask: { fieldPaths: ['id', 'c'] }, updateTransforms: now('at') });
  if (a.st !== 'ok') return { st: a.st === 'off' ? 'off' : 'wait' };
  const r = await call(`${name}/s/${k.id}`); if (r.st !== 'ok') return { st: r.st === 'no' ? 'wait' : r.st };
  send({ update: { name, fields: { id: str(k.id), c: int(0) } }, updateMask: { fieldPaths: ['id', 'c'] }, updateTransforms: now('at', 'z') });
  return read(out(r.j.fields).k);
}
const fields = (s, S, p, r) => ({ s: str(s), p: str(p), v: int(3), lvl: int(S.lvl), money: int(S.money), r: int(r) });
const took = (i, id, d) => { const q = L[i], S = JSON.parse(d.s), same = q?.id === id; L[i] = { v: d.v, id, nick: S.nick, ut: d.ut, r: d.r, s: d.s, p: d.p || '', t: S.t, at: Date.parse(d.at) || Date.now(), pt: same ? q.pt : 0, lost: same ? q.lost : '' }; Object.assign(W(i), { b: 0, st: '' }); keep(); };

// ---------- 새로 만들기와 불러오기 ----------
export async function create(i, k, S) {
  const s = JSON.stringify(S); if (!parse(s)) return 'bad'; const o = await open(k); if (o.st === 'ok') return 'have'; if (o.st !== 'none') return o.st;
  const v = hexa(crypto.getRandomValues(new Uint8Array(32))), one = { currentDocument: { exists: false }, updateTransforms: now('at') };
  const r = await send({ update: { name: `${ROOT}/v/${v}`, fields: fields(s, S, '', 1) }, ...one }, { update: { name: `${ROOT}/t/${k.n}/s/${k.id}`, fields: { k: str(v) } }, ...one }); if (r.st !== 'ok') return r.st === 'off' ? 'off' : 'bad';
  took(i, k.id, { v, ut: r.j.writeResults[0].updateTime, r: 1, s, at: r.j.commitTime }); W(i).t = Date.now(); return 'ok';
}
export const adopt = (i, id, d) => { host.put(i, host.fix(JSON.parse(d.s))); took(i, id, d); };
const dirty = i => { const s = host.slot(i); return !!s && s.t !== L[i].t; }; // 저장할 때마다 t 가 바뀐다

// 두 저장 맞춰 보기. 이어지는 저장이면 그대로 잇고, 갈라졌으면 고르게 한다. 답: same, new(인터넷 것을 받음), mine, later(나중에 고름)
async function meet(i, d, quiet) {
  const q = L[i], w = W(i); if (d.ut === q.ut) return 'same';
  if (!d.S) { w.b = Date.now() + 10 * MIN; w.st = 'err'; return 'same'; } // 인터넷 쪽이 깨져 있으면 건드리지 않는다
  if (d.s === q.tried) { took(i, q.id, d); return 'same'; } // 답을 못 받았을 뿐 내가 올린 것
  if (!dirty(i)) { adopt(i, q.id, d); return 'new'; }
  w.st = 'ask'; if (quiet) return 'later';
  const c = await host.ask(host.slot(i), d.S, Date.parse(d.at)); if (L[i] !== q) return 'same';
  if (c === 'theirs') { const lost = JSON.stringify(host.slot(i)); adopt(i, q.id, d); L[i].lost = lost; keep(); return 'new'; }
  took(i, q.id, d); L[i].pt = 0; keep(); await up(i); return 'mine'; // 인터넷에 있던 것은 '바로 전 저장'으로 남는다
}
// 놀이를 시작하기 전: 다른 기기에서 더 한 것이 있는지 본다. 느리면 기다리지 않고 기기 저장으로 시작한다
export async function check(i, d) {
  const q = L[i], w = W(i); if (!q) return 'same'; for (let n = 0; w.busy && n < 50; n++) await sleep(100); if (L[i] !== q || w.busy) return 'same';
  w.busy = 1; try { if (!d) { const o = await Promise.race([read(q.v), sleep(5000).then(() => ({ st: 'off' }))]); if (o.st !== 'ok' || L[i] !== q) return 'same'; d = o.d; } return await meet(i, d); } finally { w.busy = 0; }
}

// ---------- 올리기 ----------
// 1분에 한 번, 중요한 순간(force)에는 곧바로. 안 되면 기기에만 두고 나중에 다시
export function later(i, force) { if (!L[i]) return; const w = W(i), t = Date.now(), g = Math.max(w.b, w.t + (force ? SOON : GAP)) - t; if (g <= 0) push(i); else if (force && !w.tm) w.tm = setTimeout(() => { w.tm = 0; push(i); }, g); }
export async function push(i) { const w = W(i); if (!L[i] || w.busy || Date.now() < w.b || !dirty(i)) return; w.busy = 1; try { await up(i); } catch (e) { console.warn(e); } finally { w.busy = 0; host.ui(); } }
async function up(i) {
  const q = L[i], S = host.slot(i), w = W(i), s = JSON.stringify(S); w.t = Date.now(); if (!parse(s) || s.length > 90000) { w.st = 'err'; return; } // 비었거나 깨진 저장은 올리지 않는다
  const roll = Date.now() - (q.pt || 0) > ROLL, p = roll ? q.s : q.p; q.tried = s; keep(); // 바로 전 저장은 10분에 한 번 새것으로
  const r = await send({ update: { name: `${ROOT}/v/${q.v}`, fields: fields(s, S, p, q.r + 1) }, updateTransforms: now('at'), currentDocument: { updateTime: q.ut } }); if (L[i] !== q) return;
  if (r.st === 'ok') { took(i, q.id, { v: q.v, s, p, r: q.r + 1, ut: r.j.writeResults[0].updateTime, at: r.j.commitTime }); if (roll) { L[i].pt = Date.now(); keep(); } return; }
  if (r.st === 'off') { w.b = Date.now() + (r.full ? 10 * MIN : 20000); w.st = 'off'; return; }
  const o = await read(q.v); if (L[i] !== q) return; if (o.st !== 'ok') { w.b = Date.now() + 2 * MIN; w.st = o.st === 'none' ? 'err' : 'off'; return; }
  if (o.d.ut === q.ut) { w.b = Date.now() + 10 * MIN; w.st = 'err'; return; } // 창고는 그대로인데 거절됨: 규칙에 맞지 않는 저장
  if (await meet(i, o.d, host.idle()) === 'new') host.moved(i);
}
export const wake = () => { for (let i = 0; i < 4; i++) if (L[i]) { W(i).b = 0; push(i); } };
export const leave = i => { if (L[i] && Date.now() - W(i).t > 1500) push(i); };
addEventListener('online', () => { if (host) wake(); });

// ---------- 되돌리기와 표시 ----------
export const olds = i => { const q = L[i]; return q ? [['바로 전 저장', q.p], ['고르지 않은 저장', q.lost]].map(([n, t]) => [n, t && parse(t)]).filter(x => x[1]) : []; };
export async function back(i, S) { const q = L[i], lost = JSON.stringify(host.slot(i)); host.put(i, { ...host.fix(JSON.parse(JSON.stringify(S))), t: Date.now() }); Object.assign(q, { pt: 0, lost }); keep(); await push(i); }
export const clock = t => { const d = new Date(t), a = d.toDateString() === new Date().toDateString(); return (a ? '' : `${d.getMonth() + 1}월 ${d.getDate()}일 `) + d.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' }); };
export function state(i) { const q = L[i]; if (!q) return null; const st = W(i).st, d = dirty(i), off = st === 'off' || navigator.onLine === false; return { ok: !st && !(d && off), t: st === 'ask' ? '다른 기기의 저장과 다릅니다. 열면 고를 수 있습니다.' : st === 'err' ? `인터넷 저장을 못 했습니다. 마지막 ${clock(q.at)}` : d && off ? `연결되면 올립니다. 마지막 ${clock(q.at)}` : `인터넷에 저장됨 ${clock(q.at)}` }; }
