// 가족 글 주고받기: 창고의 v/{암호를 바꾼 값} 자리에 저장과 같은 모양으로 하나만 쓴다(firestore.rules 는 그대로). 개인 저장과는 절대 섞지 않는다
//  내 칸은 언제나 내 저장(S.sea.fm)에서 새로 만들어 통째로 놓고, 건물 재료만 번호를 붙여 더한다. 그래서 몇 번을 다시 보내도 결과가 같다
import * as B from './fambook.js'; import { hard, call, send, now, str, int, out, ROOT, able } from './net.js'; import { G } from './state.js';
const KEY = 'mouse-dragon-family-v1', GAP = 10000, READ = 60000, sleep = t => new Promise(r => setTimeout(r, t)), ids = {}; // KEY 는 이 기기에만 두는 마지막 모습(인터넷이 끊겨도 섬이 보이게)
export const N = { F: null, ut: '', r: 0, s: '', id: '', st: '', at: 0, busy: 0, quiet: 0 }; // F 는 마지막으로 본 가족 글, st: '' 잘됨, off 끊김, bad 깨짐, none 없음
let mineOf = null, onNew = null, tm = 0, wrote = 0; export const init = h => { mineOf = h.mine; onNew = h.fresh; }; // mine(slot) 내 칸 만들기, fresh(앞, 뒤) 새 소식
export const place = async w => ids[w] ||= await hard(w, 'mouse-dragon/family/1', 300000);
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ id: N.id, s: N.s, r: N.r, ut: N.ut })); } catch { } }, fm = () => G.S?.sea?.fm || null;
const took = (id, d) => { const was = N.F; Object.assign(N, { id, F: B.read(d.s), ut: d.ut, r: d.r, s: d.s, st: '', at: Date.now() }); keep(); return was; };
// 다른 저장으로 바꾸거나 가족을 나오면 비운다. 아는 가족이면 기기에 남은 마지막 모습부터 보여 준다
export async function use() { const m = fm(); clearTimeout(tm); tm = 0; if (!m) { Object.assign(N, { F: null, ut: '', r: 0, s: '', id: '', st: '' }); return; } if (N.F && N.w === m.w) return; Object.assign(N, { F: null, w: m.w, ut: '', r: 0, s: '', at: 0, st: '' }); if (!able()) { N.st = 'off'; return; } const id = await place(m.w); if (fm() !== m) return; N.id = id; try { const o = JSON.parse(localStorage.getItem(KEY)); if (o?.id === id) { const F = B.read(o.s); if (F) Object.assign(N, { F, s: o.s, r: o.r, ut: o.ut }); } } catch { } }
async function get(id) { const r = await call(`${ROOT}/v/${id}`); if (r.st !== 'ok') return { st: r.st === 'no' ? 'none' : r.st }; const f = out(r.j.fields || {}); return { st: 'ok', d: { s: f.s, p: f.p, r: f.r, ut: r.j.updateTime } }; }
const put = (id, d, s, F) => send({ update: { name: `${ROOT}/v/${id}`, fields: { s: str(s), p: str(d ? d.s : ''), v: int(3), lvl: int(1 + Object.values(F.b).reduce((a, q) => a + q.l, 0)), money: int(0), r: int(d ? d.r + 1 : 1) } }, updateTransforms: now('at'), currentDocument: d ? { updateTime: d.ut } : { exists: false } });
// 읽고, 고치고, 올린다. 그사이 다른 가족이 고쳤으면 다시 읽어 내 것만 다시 얹는다(다섯 번까지). change(F) 가 false 면 올리지 않는다
export async function edit(id, change, fresh) {
  let d = fresh || N.id !== id || !N.ut ? null : { s: N.s, r: N.r, ut: N.ut };
  for (let n = 0; n < 5; n++) {
    if (n) await sleep(200 * 2 ** n + Math.random() * 400); if (!d) { const g = await get(id); if (g.st !== 'ok') return g.st; d = g.d; }
    // 깨진 글이면 바로 전 글에서 이어 쓴다. 둘 다 깨졌으면 건드리지 않는다
    const F = B.read(d.s) || B.read(d.p); if (!F) return 'bad'; const a = change(F); if (a === false) { took(id, d); return 'ok'; } if (typeof a === 'string') { took(id, d); return a; }
    const s = JSON.stringify(F); if (s === d.s) { took(id, d); return 'ok'; } if (s.length > B.WHOLE) return 'big';
    const r = await put(id, d, s, F); if (r.st === 'ok') { took(id, { s, r: d.r + 1, ut: r.j.writeResults[0].updateTime }); return 'ok'; } if (r.st === 'off') return 'off'; d = null;
  } return 'busy';
}

// ---------- 내 것 얹기 ----------
const send15 = m => m.q.slice(0, 15); // 한 번에 열다섯까지. 가족 글에는 최근 번호 스무 개가 남으니 확인하기 전에 지워지지 않는다
function mine(F, m, join) { let i = B.slotOf(F, m.u); if (!i) { if (m.bye) return false; for (let k = 1; k <= B.MOST && !i; k++) if (!F.m[k]) i = String(k); if (!i) return 'full'; F.m[i] = { u: m.u }; void join; } const was = F.m[i], q = F.m[i] = { ...mineOf(m, F), u: m.u, ids: was.ids || [], t: was.t || {}, rb: {} }; for (const d of m.q) if (was.rb?.[d.i]) q.rb[d.i] = was.rb[d.i]; for (const d of send15(m)) B.give(F, q, d); if (join) B.lift(F, join); B.nextHunt(F); while (JSON.stringify(q).length > B.SLOT && q.gb.length) q.gb.shift(); return true; }
// 올라간 것을 확인한 기부는 '보내는 중'에서 지우고, 남아서 돌아온 재료를 가방에 넣는다. 저장 한 번에 함께 적으니 두 번 받지 않는다
function settle(m) { const F = N.F, i = F && B.slotOf(F, m.u), q = i && F.m[i]; if (!q) return; const S = G.S, k = m.q.length; m.q = m.q.filter(d => { if (!q.ids?.includes(d.i)) return true; const b = q.rb?.[d.i]; for (const x in b || {}) { if (x === 'star') S.star = (S.star || 0) + b[x]; else S.inv[x] = (S.inv[x] || 0) + b[x]; } return false; }); const live = new Set(); B.others(F, m.u).forEach(o => o.ml.forEach(e => live.add(e.i))); m.got = m.got.filter(v => live.has(v)); const gone = new Set(B.others(F, m.u).flatMap(o => o.got)), who = new Set(Object.values(F.m).map(o => o.u)), n = m.ml.length; m.ml = m.ml.filter(e => { if (gone.has(e.i)) return false; if (who.has(e.to)) return true; S.inv[e.k] = (S.inv[e.k] || 0) + e.c; return false; }); if (k !== m.q.length || n !== m.ml.length) G.save(1); return n !== m.ml.length; }
// 새 소식을 받고, 내 것을 올린다. read 면 바뀐 것이 없어도 읽는다
export async function sync(read, join) {
  const m = fm(); if (!m || !able() || N.busy) return N.st || 'off'; N.busy = 1; clearTimeout(tm); tm = 0; const was = N.F; let st, more = 0;
  try { const id = await place(m.w); if (fm() !== m) return 'off'; st = await edit(id, F => mine(F, m, join), read); if (fm() !== m) return st; if (st === 'ok') { more = settle(m); N.quiet = was && N.F && JSON.stringify(was.m) === JSON.stringify(N.F.m) ? N.quiet + 1 : 0; onNew?.(was, N.F); } N.st = st === 'ok' ? '' : st; wrote = Date.now(); } catch (e) { console.warn(e); st = N.st = 'off'; } finally { N.busy = 0; } if ((m.q.length || more) && st === 'ok') touch(); return st;
}
// 무언가 했을 때: 모아서 10초에 한 번까지 올린다
export function touch(now1) { if (!fm() || tm) return; tm = setTimeout(() => { tm = 0; sync(0); }, now1 ? 50 : Math.max(1500, wrote + GAP - Date.now())); }
// 섬에 있는 동안: 60초에 한 번. 조용하면 5분까지 늘린다(무료로 쓰는 몫을 아낀다)
export function tick(on) { const m = fm(); if (!m || !able() || N.busy || document.hidden) return; const gap = N.st ? 90000 : on ? Math.min(300000, READ * 1.5 ** Math.max(0, N.quiet - 3)) : 1e12; if (Date.now() - Math.max(N.at, wrote) > gap || on && !N.at) sync(1); }

// ---------- 만들기, 들어가기, 나가기 ----------
export async function make(n, b) { if (!able()) return { st: 'off' }; for (let i = 0; i < 4; i++) { const w = B.makeCode(), id = await place(w), F = B.newFam(b), s0 = JSON.stringify(F), r = await put(id, null, s0, F); if (r.st === 'ok') { took(id, { s: s0, r: 1, ut: r.j.writeResults[0].updateTime }); N.w = w; return { st: 'ok', m: B.newMine(w, B.newId(), n) }; } if (r.st === 'off') return { st: 'off' }; } return { st: 'off' }; }
export async function look(w) { if (!able()) return { st: 'off' }; const id = await place(w), g = await get(id); if (g.st !== 'ok') return { st: g.st }; const F = B.read(g.d.s) || B.read(g.d.p); if (!F) return { st: 'none' }; if (Object.keys(F.m).length >= B.MOST) return { st: 'full' }; took(id, g.d); N.w = w; return { st: 'ok', F }; }
// 내 칸을 비운다. 보내는 중인 기부가 있으면 먼저 보낸다
export async function leave() { const m = fm(); if (!m) return 'ok'; for (let i = 0; i < 40 && N.busy; i++) await sleep(250); const st = await sync(1); if (st !== 'ok' && st !== 'none' && st !== 'bad') return st; if (m.q.length) return 'off'; if (st !== 'ok') return 'ok'; m.bye = 1; N.busy = 1; try { const id = await place(m.w), a = await edit(id, F => { const i = B.slotOf(F, m.u); if (!i) return false; const took = new Set(B.others(F, m.u).flatMap(o => o.got)); m.back = m.ml.filter(e => !took.has(e.i)); /* 그사이 받은 우편은 돌려받지 않는다 */ delete F.m[i]; }); if (a !== 'ok') delete m.bye; return a; } finally { N.busy = 0; } }
addEventListener('online', () => { if (fm() && N.st) sync(1); }); addEventListener('pagehide', () => { if (tm && fm() && !N.busy) sync(0); });
