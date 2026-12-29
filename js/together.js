// 가족과 함께: 대결 같이 보기와 그 자리에서 겨루기, 함께 사진, 물장난과 눈뭉치. 잇는 길은 meetnet.js, 모습은 meet.js
//  받은 신호로는 저장을 고치지 않는다. 대결의 상은 내가 겨루겠다고 누른 판에서만 내 기기가 센다
import * as THREE from 'three'; import { burst, ring, pop } from './engine.js'; import * as L from './land.js'; import * as Net from './meetnet.js'; import * as D from './duelbook.js'; import * as Co from './coliseum.js'; import * as Kin from './kin.js';
import { G, me, pet } from './state.js'; import { later, hold, petAnim } from './game.js'; import * as UI from './ui.js'; import * as Snd from './audio.js'; import { josa } from './life.js';
const { sin, cos, min, max, hypot, atan2, PI, abs, round, random, ceil } = Math, S = () => G.S, near = (a, b) => hypot(a.x - b.x, a.z - b.z), M = () => G.sea.meet, live = () => !!M()?.live() && M().count() > 0, C = k => M()?.C.get(k), root = new THREE.Group(), nm = c => c?.n || '가족', ms = () => performance.now(), now = () => Net.clock(), fin = (...a) => a.every(v => typeof v === 'number' && Number.isFinite(v));
const text = (v, n = 8) => String(typeof v === 'string' ? v : '').replace(/[<>&"'`\n]/g, '').slice(0, n), here = () => [...M()?.C.values() || []].filter(c => c.m && !c.wait), free = () => me.st === 'ground' && !me.lift && !me.be && !me.with && !G.shot && !G.bm && !G.race && !G.dash && !G.sea.play?.playing(), idn = () => 1 + Math.floor(random() * 2 ** 30), isId = v => Number.isInteger(v) && v > 0 && v < 2 ** 31;
let cur = null, see = null /* 같이 보자는 대결 */, dare = null /* 내게 온 겨루기 */, mine = null /* 내가 건 겨루기 */, shot = null /* 함께 사진 */; const N = { wait: 7000, late: 5000, ask: 25000, snap: 3600 };
export const test = { N, get see() { return see; }, get dare() { return dare; }, get mine() { return mine; }, get shot() { return shot; }, balls: [], wet: new Map(), root, splash, toss, watch };

// ---------- 대결 함께 보기 ---------- 기록 한 줄과 시작할 시각을 나누면 모두 같은 장면을 같은 때에 본다
const names = m => [...m.A, ...m.B].map(p => text(Co.nameOf(p)));
// duelui.js 가 겨루기 직전에 부른다. 곁에 가족이 있으면 잠깐 기다렸다가 함께 시작한다
export function share(m, o, w) { if (!live()) return null; const at = now() + N.wait, b = o.live ? o.k : o.u ? 'u:' + o.u : text(o.id, 8); Net.sayAll({ k: 'dw', id: idn(), t: D.pack(m), at, b, na: text(w.a), nb: text(w.b), nm: names(m) }); return { at, now, live: 1 }; }
function readDuel(k, o) { const t = now(); if (!isId(o.id) || typeof o.t !== 'string' || o.t.length > 400 || !fin(o.at) || o.at < t - 2000 || o.at > t + 15000 || !Array.isArray(o.nm) || o.nm.length !== 6) return null; let m; try { m = D.unpack(o.t); } catch { } if (!m) return null; [...m.A, ...m.B].forEach((p, i) => { const n = text(o.nm[i]); if (n) p.n = n; }); return { id: o.id, by: k, m, at: o.at, b: Number.isInteger(o.b) ? o.b : text(o.b, 10), na: text(o.na) || nm(C(k)), nb: text(o.nb) || '상대' }; }
async function manFor(b) { if (Number.isInteger(b)) return null; /* 섬에 있는 가족은 그 자리에 서 있다 */ if (b.startsWith('u:')) { const f = Kin.folk().find(o => o.u === b.slice(2)); return f ? Kin.manOf(f) : null; } return (await import('./duelui.js')).manOf(b); }
const SEAT = [[1.5, 7.9], [1.36, 7.9], [1.64, 7.9], [1.22, 7.8], [1.78, 7.8], [1.5, 9.2], [1.36, 9.2]];
async function watch() { const d = see; see = null; if (!d || Co.playing()) return; if (G.boss || G.race || G.shot || me.lift || me.with || me.prop || G.dash) return UI.flash('지금은 볼 수 없어요'); UI.close?.(); const s = S(), P = me.p, bk = { x: P.x, z: P.z, ry: me.ry }, i = here().filter(c => c.k < Net.slot() && c.k !== d.by).length, [a, r] = SEAT[i % SEAT.length], w = await Co.watch(d.m, { a: d.na, b: d.nb, seat: [cos(a * PI) * r, sin(a * PI) * r], man: () => manFor(d.b), back: bk, at: d.at, now, live: 1 }).catch(e => { console.warn(e); return null; }); if (w && s === S()) later(0.4, () => UI.flash(josa(`${w.win ? d.nb : d.na}(이)가 이겼어요!`))); }

// ---------- 그 자리에서 겨루기 ---------- 청한 사람과 받은 사람이 저마다 펫 셋과 작전을 고른다
export const rivals = () => here().filter(c => !c.zz).map(c => ({ id: 'live', live: 1, k: c.k, n: nm(c), w: '지금 섬에 있어요. 바로 겨뤄요', p: 0, pet: () => [] }));
const team = o => { if (!Array.isArray(o.pk) || o.pk.length !== 3 || !Array.isArray(o.nm) || o.nm.length !== 3) return null; const l = o.pk.map((t, i) => { if (typeof t !== 'string' || t.length > 60) return null; const p = D.readPet(t); if (p) p.n = text(o.nm[i]) || undefined; return p; }); return l.every(Boolean) ? { X: l, p: Number.isInteger(o.p) && D.PLAN[o.p] ? o.p : 0 } : null; };
const pack3 = (X, p) => ({ pk: X.map(D.packPet), nm: X.map(q => text(Co.nameOf(q))), p });
export function challenge(o, X, p, ev) { const c = C(o.k); if (!c) return UI.flash('상대가 섬을 떠났어요'); mine = { id: idn(), k: o.k, X, p, ev, t: ms() }; Net.say(o.k, { k: 'dq', id: mine.id, ev: ev ? 1 : 0 }); Snd.play('bell'); UI.flash(josa(`${nm(c)}에게 겨루자고 했어요. 답을 기다려요`)); }
export function answer(o, X, p) { const c = C(o.k); if (!c || !dare || dare.k !== o.k) return UI.flash('겨루기가 지나갔어요. 다시 해 보세요'); Net.say(o.k, { k: 'da', id: dare.id, ...pack3(X, p) }); dare.said = ms(); dare.X = X; dare.p = p; UI.flash('곧 시작해요!'); }
async function openDare() { const d = dare; if (!d) return; d.open = 1; d.t = ms(); (await import('./duelui.js')).live({ id: 'live', live: 1, answer: 1, k: d.k, n: nm(C(d.k)), w: '펫 셋을 골라 주세요. 고르면 바로 겨뤄요.', ev: d.ev, p: 0, pet: () => [] }); }

// ---------- 함께 사진 ---------- 셋을 세면 모두가 자세를 잡는다. 사진은 찍은 사람의 기기에만 남는다
export const crew = () => live() ? here().filter(c => near(c.p, me.p) < 7.5 && !c.zz).slice(0, 7) : [];
export function count(cb, a = 0) { const at = now() + N.snap; Net.sayAll({ k: 'ph', at, a: Math.round(atan2(sin(a), cos(a)) * 100) / 100 }); /* a: 카메라가 있는 쪽. 모두 그쪽을 본다 */ shot = { at, by: 0, n: 9, cb }; }
function pose(a) { if (!free() || hypot(me.vx || 0, me.vz || 0) > 0.6) return; hold(0); me.st = 'pose'; G.sit = 0; me.t = 0; me.vx = me.vz = 0; me.ry = a; me.u.an.play(['win', 'wave', 'win'][Net.slot() % 3], { fade: 0.18, again: 1 }); later(2, () => { if (me.st === 'pose' && !G.sit && !G.shot) { me.st = 'ground'; me.t = 0; } }); }
export const posing = () => !!shot; // 함께 찍는 동안에도 큰 펫은 작은 모습이 된다
function shotTick() { const q = shot, t = q.at - now(), n = ceil(t / 1000); if (n !== q.n && n > 0 && n < 4) { q.n = n; UI.flash(String(n)); Snd.play('tap', 1 + (3 - n) * 0.15); } if (t < 700 && !q.p) { q.p = 1; if (q.by) { pose(q.a); } else q.cb?.('pose'); } if (t <= 0) { shot = null; Snd.play('camera'); if (q.by) burst(me.p.x, me.p.y + 2, me.p.z, ['#fff', '#fff6c8'], 8, 1.6, 1.4); else q.cb?.('snap'); } }

// ---------- 물장난 ---------- 아프지 않고 잃는 것이 없다. 젖은 옷은 조금 진해지고 물방울이 떨어지다 마른다
const wade = p => L.waterAt(p.x, p.z) - (p.y ?? 0), WET = 8, dark = new WeakMap(); let cd = 0, ballG = null; const { balls, wet } = test;
const deep = m => { let q = dark.get(m); if (!q) { q = m.clone(); q.onBeforeCompile = m.onBeforeCompile; q.customProgramCacheKey = m.customProgramCacheKey; q.color?.multiplyScalar(0.62); dark.set(m, q); dark.set(q, q); } return q; };
function soak(k, U, snow) { const w = wet.get(k); if (w) { w.t = WET; return; } const L1 = (U.all || []).filter(m => m.name !== 'edge').map(m => [m, m.material]); if (!snow) for (const [m, q] of L1) if (!Array.isArray(q)) m.material = deep(q); wet.set(k, { t: snow ? 3 : WET, L1, snow }); }
const dry = k => { const w = wet.get(k); if (!w) return; if (!w.snow) for (const [m, q] of w.L1) if (dark.get(q) === m.material) m.material = q; wet.delete(k); };
const folk = () => [[0, me.p, me.u], ...here().map(c => [c.k, c.p, c.m.userData])];
function shakeOff() { if (!pet.o || pet.sub || pet.act || me.riding || !pet.o.visible) return; let n = 0; pet.act = { t: 0, run(dt, A) { if (!n) { n = 1; petAnim('shake', { again: 1, fade: 0.1 }); Snd.play('splash', 1.5, 0, 0.4); } if (A.t < 0.8 && random() < dt * 40) { const a = random() * PI * 2, h = pet.u.top * 0.5 * (pet.k || 1); burst(pet.p.x + sin(a) * 0.5, pet.p.y + h, pet.p.z + cos(a) * 0.5, ['#dff4ff', '#9fdcff'], 3, 3, 1.4, 0.7); } return A.t < 1.2; } }; }
// p 에서 a 쪽으로 물을 튀긴다. who 는 튀긴 사람(0 이면 나)
function splash(p, a, who) { const y = max(L.waterAt(p.x, p.z), p.y); Snd.play('splash', 1.1 + random() * 0.2); for (let i = 0; i < 7; i++) later(i * 0.035, () => { const d = 0.8 + i * 0.62, w = 0.15 + i * 0.12; for (const s of [-1, 0, 1]) burst(p.x + sin(a) * d + cos(a) * w * s, y + 0.35 + sin(i / 6 * PI) * 1.1, p.z + cos(a) * d - sin(a) * w * s, ['#dff4ff', '#9fdcff', '#fff'], 4, 1.4, 1.6, 0.8); }); ring(p.x + sin(a), y + 0.05, p.z + cos(a), 2.2, '#e8f8ff', 0.5); later(0.22, () => { for (const [k, q, U] of folk()) { if (k === who) continue; const d = near(p, q); if (d > 6 || abs(atan2(sin(atan2(q.x - p.x, q.z - p.z) - a), cos(atan2(q.x - p.x, q.z - p.z) - a))) > 0.75) continue; soak(k, U); pop('흠뻑!', q.x, q.y + 2, q.z, 'exp'); if (k === 0) { shakeOff(); if (me.st === 'ground') me.u.an.upper('wave', { again: 1 }); } } }); }
function toss(p, a, d, who) { if (!ballG) { ballG = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), new THREE.MeshLambertMaterial({ color: '#ffffff' })); ballG.castShadow = true; } const m = ballG.clone(); root.add(m); balls.push({ m, x: p.x + sin(a) * 0.5, y: p.y + 1.4, z: p.z + cos(a) * 0.5, X: p.x + sin(a) * d, Z: p.z + cos(a) * d, t: 0, T: 0.28 + d * 0.045, who }); Snd.play('swing', 1.4); }
function ballsTick(dt) { for (let i = balls.length - 1; i >= 0; i--) { const b = balls[i]; b.t += dt; const k = min(1, b.t / b.T), Y = L.heightAt(b.X, b.Z) + 1; b.m.position.set(b.x + (b.X - b.x) * k, b.y + (Y - b.y) * k + sin(k * PI) * 1.1, b.z + (b.Z - b.z) * k); b.m.rotation.x += dt * 9; const hit = folk().find(([q, p]) => q !== b.who && hypot(p.x - b.m.position.x, p.z - b.m.position.z) < 0.75 && k > 0.35); if (k < 1 && !hit) continue; balls.splice(i, 1); root.remove(b.m); const p = b.m.position; burst(p.x, p.y, p.z, ['#fff', '#eaf4ff'], 18, 2.6, 2, 0.9); Snd.play('hop', 0.7); if (hit) { const [q, w, U] = hit; soak(q, U, 1); pop('퐁!', w.x, w.y + 2, w.z, 'exp'); if (q === 0) { shakeOff(); if (me.st === 'ground') me.u.an.upper('wave', { again: 1 }); } } } }
// 튀길 수 있나: 물에 발을 담그고 가족이 가까이 있거나, 눈이 쌓인 땅에서 조금 떨어져 있을 때
function play() { if (cd > 0 || !['ground', 'swim'].includes(me.st) || me.lift || me.be || G.shot || G.race || G.dash || G.sea.play?.playing()) return null; const l = here().filter(c => c.fl & 1).map(c => [near(c.p, me.p), c]).sort((a, b) => a[0] - b[0])[0]; if (!l) return null; const [d, c] = l; if ((me.st === 'swim' || wade(me.p) > 0.12) && d < 6 && !me.big) return { k: 'sp', c, d }; if (me.st === 'ground' && (G.snow || 0) > 0.35 && d > 2.9 && d < 11 && wade(me.p) < 0) return { k: 'sn', c, d }; return null; }
function go() { const q = play(); if (!q) return; cd = 0.7; const a = atan2(q.c.p.x - me.p.x, q.c.p.z - me.p.z), r = round(a * 100) / 100; me.ry = a; if (me.st === 'ground') { hold(0); me.u.an.upper('push', { again: 1, fade: 0.08 }); } if (q.k === 'sp') { Net.sayAll({ k: 'sp', r }); splash(me.p, a, 0); } else { const d = round(q.d * 10) / 10; Net.sayAll({ k: 'sn', r, d }); toss(me.p, a, d, 0); } }

// ---------- 받은 것 ----------
export function got(k, o) {
  const c = C(k); if (!c?.m) return; const t = ms(); if (o.k === 'sp' || o.k === 'sn') { if (t < (c.fun || 0) || !fin(o.r) || abs(o.r) > 10) return; c.fun = t + 400; const a = o.r; if (o.k === 'sp') splash(c.p, a, k); else if (fin(o.d) && o.d > 0 && o.d < 14) toss(c.p, a, o.d, k); return; }
  if (o.k === 'ph') { if (!fin(o.at) || o.at < now() || o.at > now() + 6000 || shot || near(c.p, me.p) > 8) return; shot = { at: o.at, by: k, n: 9, a: fin(o.a) ? o.a % 7 : 0 }; return UI.flash(josa(`${nm(c)}(이)가 함께 사진을 찍어요! 하나, 둘, 셋`)); }
  if (o.k === 'dw') { const d = readDuel(k, o); if (!d || Co.playing() || see) return; if (d.b === Net.slot()) { /* 내가 받아 준 겨루기만 */ if (!dare?.said || dare.k !== k || t - dare.said > 15000) return; return bout(d); } see = { ...d, t }; Snd.play('bell'); return UI.flash(josa(`${nm(c)}(이)가 대결을 시작해요. 같이 볼래요?`)); }
  if (o.k === 'dq') { if (!isId(o.id) || dare && t - dare.t < N.ask || Co.playing()) return; dare = { id: o.id, k, ev: o.ev ? 1 : 0, t }; Snd.play('bell'); return UI.flash(josa(`${nm(c)}(이)가 펫 대결을 하자고 해요!`)); }
  if (o.k === 'da') { const q = mine; if (!q || q.id !== o.id || q.k !== k) return; const r = team(o); if (!r) return; mine = null; import('./duelui.js').then(U => U.fight({ id: 'live', live: 1, k, n: nm(c), p: r.p, X: r.X }, q)); }
}
// 받아 준 쪽: 상대가 보낸 기록으로 오른쪽 자리에서 함께 본다
async function bout(d) { const q = dare; dare = null; UI.close?.(); (await import('./duelui.js')).joinLive(d, q, now); }
export function ctx() {
  const t = ms(); if (dare && !dare.open && !Co.playing() && ['ground', 'pose'].includes(me.st) && C(dare.k)) return { label: '겨루기', x: me.p.x, z: me.p.z, up: 1, f: openDare }; if (see && ['ground', 'pose', 'ride'].includes(me.st) && !me.prop) return { label: '같이 보기', x: me.p.x, z: me.p.z, up: 1, f: watch }; if (t < 0) return null;
  const q = play(); return q ? { label: q.k === 'sp' ? '물 튀기기' : '눈뭉치', x: me.p.x, z: me.p.z, up: 1, f: go } : null;
}

// ---------- 매 순간 ----------
export function clear() { see = dare = mine = shot = null; for (const k of [...wet.keys()]) dry(k); while (balls.length) root.remove(balls.pop().m); }
export function tick(dt, isl) {
  const s = S(); if (cur !== s) { clear(); cur = s; } if (!isl) { if (see || dare || mine || shot || wet.size || balls.length) clear(); return; } if (root.parent !== Kin.group) Kin.group.add(root); if (cd > 0) cd -= dt; const t = ms();
  if (see && (now() > see.at + N.late || !C(see.by))) see = null; if (dare && (t - dare.t > (dare.open ? 60000 : N.ask) || !C(dare.k))) { dare = null; } if (mine && (t - mine.t > 75000 || !C(mine.k))) { mine = null; UI.flash('상대가 지금은 겨루기 어려운가 봐요'); }
  if (shot) shotTick(); ballsTick(dt); for (const [k, w] of wet) { const c = k ? C(k) : null; if (k && !c?.m || (w.t -= dt) < 0) { dry(k); continue; } const p = k ? c.m.position : me.p; if (random() < dt * 7) burst(p.x + random() * 0.5 - 0.25, p.y + 0.5 + random() * 0.9, p.z + random() * 0.5 - 0.25, w.snow ? ['#fff'] : ['#bfe8ff'], 1, 0.3, 0.1, 0.55); }
}
