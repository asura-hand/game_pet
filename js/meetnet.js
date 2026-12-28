// 기기끼리 바로 잇기(WebRTC). 창고는 서로를 찾을 때만 쓴다. 여기에는 놀이도 저장도 없다: 글이 오가는 길만 놓는다
//  종(bell) 하나: 지금 섬에 있는 사람의 칸과 시각. 모두 이것 하나만 자주 읽는다. 쪽지: 사람마다 하나, 저마다 자기 것만 쓴다(연결에 필요한 글)
//  칸 번호가 작은 쪽이 먼저 건다. 이어진 뒤에는 번호가 가장 작은 사람만 종을 보고, 새로 온 사람을 모두에게 알려 준다
import { hard, call, send, now, str, int, ROOT, able } from './net.js';
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }]; // 중계 서버는 쓰지 않는다. 그래서 이어지지 않는 인터넷이 있다
export const T = { fresh: 90000, beat: 40000, poll: 8000, ask: 2000, wait: 15000, again: 300000, gone: 20000, len: 2000, rate: 30 }, cnt = { r: 0, w: 0, bad: 0 }; // cnt 는 읽고 쓴 수(시험이 센다)
const BLANK = JSON.stringify({ hero: '', m: 1, memo: '가족 섬에서 서로를 찾는 쪽지입니다. 놀이의 저장은 들어 있지 않습니다. 아무도 없으면 이렇게 비어 있습니다. '.repeat(2) }), rid = () => [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, '0')).join('');
const enc = new TextEncoder(), quick = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(t)))].map(x => x.toString(16).padStart(2, '0')).join(''), root = {};
// 느린 셈은 가족마다 한 번만 하고, 종과 쪽지의 자리는 그 값에서 빠르게 갈라 낸다
export const spot = async (w, k) => quick(await (root[w] ||= hard(w, 'mouse-dragon/meet/1', 300000)) + '/' + k);
let off = 0; export const clock = () => Date.now() + off; // 창고의 시계. 기기의 시계가 틀려도 맞는다
const docs = {}, tm = t => { if (t) off = Date.parse(t) - Date.now(); };
async function get(id) { cnt.r++; const r = await call(ROOT + ':batchGet', { documents: [`${ROOT}/v/${id}`] }); if (r.st !== 'ok') return r.st === 'no' ? 'off' : r.st; const q = r.j[0]; tm(q?.readTime); if (!q?.found) { delete docs[id]; return 'none'; } const f = q.found.fields; docs[id] = { s: f.s.stringValue, p: f.p.stringValue, r: +f.r.integerValue, ut: q.found.updateTime }; return 'ok'; }
const open = id => { try { const o = JSON.parse(docs[id].s); return o && o.m === 1 ? o : { m: o?.m || 1, old: 1 }; } catch { return { m: 1 }; } };
const pack = o => { const s = JSON.stringify({ hero: '', ...o }); return s.length > 160 ? s : JSON.stringify({ hero: '', ...o, memo: ' '.repeat(160) }); }, write = (id, s, d) => ({ update: { name: `${ROOT}/v/${id}`, fields: { s: str(s), p: str(d ? d.p || d.s : ''), v: int(3), lvl: int(1), money: int(0), r: int(d ? d.r + 1 : 1) } }, updateTransforms: now('at'), currentDocument: d ? { updateTime: d.ut } : { exists: false } });
// 고쳐 쓰기. 처음에는 빈 쪽지부터 만든다: '바로 전 글' 칸(p)에 언제나 빈 쪽지만 남아, 옛 연결 글이 창고에 머물지 않는다
async function put(id, make) { for (let n = 0; n < 6; n++) { if (n) await new Promise(r => setTimeout(r, 120 * 2 ** n + Math.random() * 250)); let d = docs[id]; if (!d) { const st = await get(id); if (st === 'off') return 'off'; d = docs[id]; } const s = d ? make(open(id)) : BLANK; if (d && !s) return 'ok'; const t = d ? typeof s === 'string' ? s : pack(s) : BLANK; cnt.w++; const r = await send(write(id, t, d)); if (r.st === 'off') return 'off'; if (r.st !== 'ok') { delete docs[id]; continue; } tm(r.j.commitTime); docs[id] = { s: t, p: d ? d.p || d.s : '', r: d ? d.r + 1 : 1, ut: r.j.writeResults[0].updateTime }; if (d) return 'ok'; n = -1; } return 'busy'; }

// ---------- 지금 누가 있나 ---------- 섬에 가지 않고 한 번만 볼 때
export async function peek(w, me) { if (!able()) return []; const id = await spot(w, 'bell'); if (await get(id) !== 'ok') return []; const b = open(id).b || {}; return Object.keys(b).filter(k => +k !== me && clock() - b[k].t < T.fresh).map(Number); }

// ---------- 잇기 ---------- h: got(칸, 글, 꼭가는길인가), on(칸), off(칸, 까닭), cant(칸), old(칸), taken()
const gone = {}; let me = 0, N = '', W = '', H = null, bell = '', mine = '', to = {}, P = {}, since = 0, lastB = 0, lastP = 0, tick = 0, busy = 0, seenB = {}, hidAt = 0; export const peers = () => P, live = () => !!N, slot = () => me;
const others = () => Object.keys(P).filter(k => P[k].st === 'on').map(Number), lead = () => others().every(k => k > me), same = n => n === N;
export async function start(w, i, h) { if (!able() || !globalThis.RTCPeerConnection) return 'off'; stop(1); const n = N = rid(); W = w; me = i; H = h; to = {}; P = {}; seenB = {}; since = Date.now(); lastB = lastP = 0; bell = await spot(w, 'bell'); mine = await spot(w, me); if (!same(n)) return 'off'; delete docs[bell]; delete docs[mine]; tick = setInterval(beat, 1000); beat(); return 'ok'; }
// 떠날 때: 이어진 사람에게 말하고, 종에서 이름을 빼고, 쪽지를 비운다
export function stop(hush) { if (!N) return; const n = N; for (const k in P) { say(+k, { k: 'bye' }); drop(+k, 'me'); } N = ''; clearInterval(tick); const b = docs[bell], q = docs[mine], L = []; if (!hush && b && q) { const o = open(bell); if (o.b?.[me]?.n === n) { delete o.b[me]; L.push(write(bell, pack(o), b)); } if (q.s !== BLANK) L.push(write(mine, BLANK, q)); if (L.length) { cnt.w += L.length; const A = bell, B = mine, i = me; send(...L).then(r => { if (r.st === 'ok' || r.st === 'off') return; delete docs[A]; put(A, o => { if (o.b?.[i]?.n !== n) return null; delete o.b[i]; return o; }); delete docs[B]; put(B, () => BLANK); }); } } delete docs[bell]; delete docs[mine]; }
async function beat() {
  if (!N || busy || document.hidden) return; busy = 1; const n = N, t = Date.now(); try {
    for (const k in P) { const p = P[k]; if (p.st === 'on' && t - p.at > T.gone) drop(+k, 'lost'); if (p.st === 'try' && t - p.t0 > p.max) fail(+k); }
    const L = lead(), alone = !others().length, gap = !L ? 60000 : alone ? t - since > 1800000 ? 20000 : t - since > 600000 ? 12000 : T.poll : T.poll;
    if (t - lastB > (L ? T.beat : T.beat * 6)) { const st = await put(bell, o => { const b = {}; for (const k in o.b || {}) if (clock() - o.b[k].t < T.fresh) b[k] = o.b[k]; const c = b[me]; if (c && c.n !== n && c.t > clock() - (Date.now() - since)) return null; b[me] = { n, t: clock() }; for (const k of others()) if (P[k].n && (!b[k] || b[k].n === P[k].n)) b[k] = { n: P[k].n, t: clock() }; return { m: 1, b }; }); if (!same(n)) return; if (st === 'ok') { lastB = lastP = Date.now(); look(open(bell).b || {}); } else lastB = t - T.beat + 6000; }
    else if (t - lastP > gap) { lastP = t; if (await get(bell) === 'ok' && same(n)) look(open(bell).b || {}); }
  } catch (e) { console.warn(e); } finally { busy = 0; }
}
// 종을 본다: 새로 온 사람이면 잇기 시작한다. 내 칸을 다른 기기가 더 나중에 차지했으면 물러난다
function look(b) { const o = docs[bell] && open(bell); if (o?.old) { H.old?.(0); return; } const m = b[me]; if (m && m.n !== N && m.t > clock() - (Date.now() - since)) { H.taken?.(); return; } for (const k in b) meet(+k, b[k]); if (lead() && others().length) { const s = JSON.stringify(b); if (s !== seenB.s) { seenB.s = s; for (const k of others()) say(k, { k: 'ring', b }); } } }
function meet(k, q) { if (!(k >= 1 && k <= 8) || k === me || typeof q?.n !== 'string' || !(clock() - q.t < T.fresh)) return; const p = P[k]; if (p) { if (p.n === q.n && (p.st !== 'bad' || Date.now() < p.next)) return; if (p.st !== 'bad' || p.n !== q.n) drop(k, 'new'); } const tries = p?.n === q.n ? p.tries || 0 : 0; dial(k, q.n, tries); }
function fail(k) { const p = P[k]; shut(p); p.st = 'bad'; p.tries = (p.tries || 0) + 1; p.next = Date.now() + (p.tries < 2 ? 4000 : T.again); if (p.tries === 2 && gone[k] !== p.n) H.cant?.(k); /* 이어졌다 말없이 사라진 사람은 못 만나는 것이 아니다 */ delete to[k]; }
const shut = p => { p.dead = 1; try { p.ev?.close(); p.pos?.close(); p.pc?.close(); } catch { } };
export function drop(k, why) { const p = P[k]; if (!p) return; const was = p.st; delete P[k]; delete to[k]; shut(p); if (was === 'on') { if (why === 'lost') { gone[k] = p.n; lastP = 0; } H?.off?.(k, why); } }
const gathered = pc => new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); });
const note = () => put(mine, () => ({ m: 1, n: N, to }));
async function dial(k, n, tries) {
  const first = me < k, p = P[k] = { n, st: 'try', t0: Date.now(), max: T.wait + (first ? 6000 : 14000), tries, at: Date.now(), q: [], rate: 0, sec: 0 }, pc = p.pc = new RTCPeerConnection({ iceServers: globalThis.meetIce || ICE }), alive = () => P[k] === p && !p.dead;
  p.pos = pc.createDataChannel('pos', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 }); p.ev = pc.createDataChannel('ev', { negotiated: true, id: 1 }); p.pos.onmessage = e => take(k, p, e.data, 0); p.ev.onmessage = e => take(k, p, e.data, 1);
  p.ev.onopen = () => { if (!alive()) return; p.st = 'on'; p.at = Date.now(); p.tries = 0; delete to[k]; H.on(k); }; p.ev.onclose = () => { if (alive() && p.st === 'on') drop(k, 'lost'); }; pc.onconnectionstatechange = () => { if (!alive()) return; if (pc.connectionState === 'failed') p.st === 'on' ? drop(k, 'lost') : fail(k); };
  try {
    const at = await spot(W, k), read = async () => await get(at) === 'ok' ? open(at) : null, nap = () => new Promise(r => setTimeout(r, T.ask)); if (!alive()) return;
    if (first) { await pc.setLocalDescription(); await gathered(pc); if (!alive()) return; const i = rid(); to[k] = { i, y: n, s: pc.localDescription.sdp }; await note(); while (alive() && p.st === 'try') { await nap(); if (!alive() || p.st !== 'try') return; const a = (await read())?.to?.[me]; if (a?.a === i && alive()) { await pc.setRemoteDescription({ type: 'answer', sdp: a.s }); return; } } }
    else while (alive() && p.st === 'try') { const o = (await read())?.to?.[me]; if (o && o.y === N && !o.a && alive()) { await pc.setRemoteDescription({ type: 'offer', sdp: o.s }); await pc.setLocalDescription(); await gathered(pc); if (!alive()) return; to[k] = { a: o.i, s: pc.localDescription.sdp }; await note(); return; } await nap(); }
  } catch (e) { if (alive() && p.st === 'try') { console.info('잇지 못함', String(e).slice(0, 120)); fail(k); } }
}
// ---------- 글 주고받기 ---------- 너무 길거나, 너무 잦거나, 글이 아니면 버린다
function take(k, p, d, sure) { if (P[k] !== p) return; const s = Date.now() / 1000 | 0; if (p.sec !== s) { p.sec = s; p.rate = 0; } if (++p.rate > T.rate || typeof d !== 'string' || d.length > T.len) { cnt.bad++; return; } let o; try { o = JSON.parse(d); } catch { cnt.bad++; return; } if (!o || typeof o !== 'object' || Array.isArray(o)) { cnt.bad++; return; } p.at = Date.now(); if (sure && o.k === 'bye') { drop(k, 'bye'); return; } if (sure && o.k === 'ring') { if (o.b && typeof o.b === 'object') for (const i of Object.keys(o.b).slice(0, 8)) meet(+i, o.b[i]); return; } try { H.got(k, o, sure); } catch (e) { console.warn(e); } }
const post = (c, s) => { if (c?.readyState !== 'open') return; const L = globalThis.meetLag; /* 시험: 늦고 잃는 인터넷 흉내 */ if (!L) { try { c.send(s); } catch { } return; } if (!c.ordered && Math.random() < L.lose) return; setTimeout(() => { if (c.readyState === 'open') c.send(s); }, L.ms * (0.7 + Math.random() * 0.6) * (c.ordered ? 1 : 1)); };
export function say(k, o) { const p = P[k]; if (p?.st === 'on') post(p.ev, JSON.stringify(o)); } export const sayAll = o => { for (const k of others()) say(k, o); }, move = (o, far) => { const s = JSON.stringify(o); for (const k of others()) if (!far || !far(k)) post(P[k].pos, s); };
// 화면을 끄면 말없이 쉬고, 오래 껐다 켜면 새 이름표로 다시 시작한다(잠든 사이 끊긴 길은 되살아나지 않는다)
addEventListener('visibilitychange', () => { if (!N) return; if (document.hidden) { hidAt = Date.now(); sayAll({ k: 'nap' }); } else { const d = Date.now() - hidAt; if (d > 15000) { const [w, i, h] = [W, me, H]; start(w, i, h); } else { sayAll({ k: 'up' }); lastP = 0; } } }); addEventListener('pagehide', () => stop());
