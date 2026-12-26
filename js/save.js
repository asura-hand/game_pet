// 저장: 기기마다 칸 4개(즉시) + 이름과 숫자를 정한 칸은 인터넷에도(net.js) + 비상용 저장 코드
import * as Net from './net.js';
const KEY = 'mouse-dragon-v1', N = 4; let slots = [], cur = -1, db = null, path = null, cloud = 'wait', last = '', busy = 0, at = 0, okLocal = true;
const ok = s => s && s.v === 3 && Number.isFinite(s.lvl) && Number.isFinite(s.money) && Array.isArray(s.spirits) && s.hero;
const fix = s => { s.known ||= []; s.dish ||= []; s.stat ||= { atk: 0 }; s.set = { q: 'auto', sfx: 0.7, bgm: 0.4, cam: 1, ...s.set }; s.seen ||= {}; s.cnt ||= {}; s.hp = Math.max(2, s.hp); s.hero.job ||= 'sword'; s.gear = { look: 0, hat: '', back: '', have: [], ...s.gear }; return s; };
export function load() { slots = Array(N).fill(null); try { const j = JSON.parse(localStorage.getItem(KEY)); (j?.slots || []).slice(0, N).forEach((s, i) => { if (ok(s)) slots[i] = fix(s); }); } catch { } return slots; }
const flush = () => { try { localStorage.setItem(KEY, JSON.stringify({ slots })); okLocal = true; } catch { okLocal = false; } return okLocal; };
let body = ''; const plain = s => JSON.stringify({ ...s, t: 0, clock: 0, played: 0, pos: 0 }); export const use = (i, s, now) => { cur = i; slots[i] = s; body = now ? '' : plain(s); }, all = () => slots, now = () => cur, valid = ok, fixed = s => fix(s);
// 칸의 저장을 통째로 바꾼다. 놀던 칸이면 옛 상태가 다시 덮지 않게 손을 뗀다
export function put(i, s) { if (i === cur) cur = -1; slots[i] = s; flush(); }
// t 는 시계, 논 시간, 자리 말고 달라진 것이 있을 때만 바꾼다(그냥 열었다 닫은 기기를 '더 논 기기'로 보지 않게)
export function save(S, force) { if (cur < 0) return; at = Date.now(); const b = plain(S); if (b !== body) { body = b; S.t = at; } slots[cur] = S; flush(); up(force); Net.later(cur, force); }
export function del(i) { Net.unlink(i); slots[i] = null; flush(); last = ''; up(1, i); }
// 계정 저장. 답을 받기 전에는 절대 쓰지 않는다
export async function open() { try { if (!window.claude?.use) { cloud = 'none'; return false; } const [d, u] = await Promise.all([claude.use('db'), claude.use('user')]); if (!d || !u) { cloud = 'none'; return false; } const id = await u.id(); if (!id) { cloud = 'none'; return false; } path = `data/users/${id}/mouse-dragon`; const q = await d.doc(path).get(); if (q.metadata?.fromCache && !q.exists) { cloud = 'none'; return false; } db = d; cloud = 'on'; let ch = false; if (q.exists) { const j = JSON.parse(q.data().save || '{}'); (j.slots || []).slice(0, N).forEach((s, i) => { if (ok(s) && i !== cur && (!slots[i] || slots[i].t < s.t)) { slots[i] = fix(s); ch = true; } }); } if (ch) flush(); return ch; } catch { cloud = 'none'; return false; } }
let lt = 0; async function up(force) { if (!db || busy) return; const n = Date.now(); if (!force && n - lt < 60000) return; if (force && n - lt < 4000) return; const j = JSON.stringify({ slots }); if (j === last || j.length > 900000) return; busy = 1; lt = n; try { await db.doc(path).set({ save: j, t: n }); last = j; cloud = 'on'; } catch { cloud = 'err'; } busy = 0; }
export const info = () => `${okLocal ? `이 기기에 자동 저장됩니다${at ? ` (${new Date(at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })})` : ''}.` : '이 브라우저가 저장을 막고 있습니다. 저장 코드를 복사해 두세요.'} ${Net.state(cur)?.t || '숫자를 정하면 다른 기기에서도 이어 할 수 있습니다.'}`;
const sum = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h.toString(36); };
export const toCode = S => { const u = new TextEncoder().encode(JSON.stringify(S)); let b = ''; for (let i = 0; i < u.length; i += 4096) b += String.fromCharCode(...u.subarray(i, i + 4096)); b = btoa(b); return 'DRAGON1.' + sum(b) + '.' + b; };
export function fromCode(t) { try { const [h, c, b] = t.replace(/\s+/g, '').split('.'); if (h !== 'DRAGON1' || sum(b) !== c) return null; const s = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), x => x.charCodeAt(0)))); return ok(s) ? fix(s) : null; } catch { return null; } }
