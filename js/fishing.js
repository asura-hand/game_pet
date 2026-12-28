// 낚시: 던지기 → 기다리기 → 걸기 → 당기기 → 들어 올리기 → 펫 주기. 노란 버튼 하나로 한다. 숫자는 fishbook.js, 모형은 fishart.js
import * as THREE from 'three'; import { E, V3, PI, TAU, clamp, lerp, ss, damp, angTo, rnd, scene, cam, burst, ring, pop } from './engine.js'; import { G, me, pet } from './state.js'; import * as L from './land.js'; import * as R from './rules.js'; import * as B from './fishbook.js'; import { ripple } from './water.js'; import { SKY } from './sky.js'; import { josa } from './life.js';
import { In, later, hold, showFront, petAnim, petLoco } from './game.js'; import { obj, gain, drop, work, getItem } from './play.js'; import { tal } from './raise.js'; import { strongPet } from './throw.js'; import { feedFish } from './petui.js'; import { grant } from './wear.js'; import { makeHero } from './job.js'; import * as T from './things.js'; import * as UI from './ui.js'; import * as Snd from './audio.js'; import { inMine } from './mine.js'; import { film } from './shape.js';
const S = () => G.S, wy = (x, z) => L.waterAt(x, z), wet = () => ['rain', 'storm'].includes(SKY.k), hyp = Math.hypot, sin = Math.sin, cos = Math.cos;
export const N = { bite: 0.9, early: 0.3, near: 3, foe: 12, cam: 5.6, give: 4, show: 2.3 };
export const FISHER = { x: 46.6, z: 73.5, ry: Math.atan2(64 - 46.6, 58 - 73.5) }; // 큰 호숫가, 마을 쪽
let C = null; // 지금 하는 낚시. ph: aim 힘 모으기, fly 날아가기, wait 기다리기, bite 걸기, fight 당기기, haul 들어 올리기, give 펫 주기

// ---------- 어디에서 할 수 있나 ----------
export const holes = []; let mem = { t: -1 };
const dir = a => [sin(a), cos(a)], wetAt = (x, z) => !(me.big?.boat && G.sea.hull(x, z)) && B.deep(x, z) > 0.35 && B.waterOf(x, z) && B.waterOf(x, z) !== 'ice';
// 그쪽으로 던질 수 있는 가장 가까운 거리와 먼 거리
const reach = (P, a, far) => { const [s, c] = dir(a); let n = 0, f = 0; for (let d = 2.5; d <= far + 0.1; d += 0.75) if (B.deep(P.x + s * d, P.z + c * d) > 0.5 && wetAt(P.x + s * d, P.z + c * d)) { n ||= d; f = d; } return n ? [n, f] : null; };
export function shore() { // 물가에 서 있나. 0.2초마다 한 번만 짚는다
  const P = me.p; if (Math.abs(E.time - mem.t) < 0.2 && hyp(mem.x - P.x, mem.z - P.z) < 0.5) return mem.v; mem = { t: E.time, x: P.x, z: P.z, v: null };
  const h = holes.find(h => hyp(h.x - P.x, h.z - P.z) < 2.1 && Math.abs(P.y - h.y) < 1); if (h) return mem.v = { hole: h, w: 'ice', a: Math.atan2(h.x - P.x, h.z - P.z) }; if (P.y - wy(P.x, P.z) > 6) return null;
  let ok = 0; for (let i = 0; i < 12 && !ok; i++) for (const r of [1.2, 2.1, N.near]) { const [s, c] = dir(i / 12 * TAU); if (wetAt(P.x + s * r, P.z + c * r)) { ok = 1; break; } } if (!ok) return null;
  let b = null; for (let i = 0; i < 24; i++) { const a = me.ry + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * TAU / 24, q = reach(P, a, 9); if (q) { b = { a, w: B.waterOf(P.x + sin(a) * q[0], P.z + cos(a) * q[0]) }; break; } } return mem.v = b;
}
const free = () => !me.be && !G.race && !G.trial && !G.boss && !G.arena && !G.inn && !inMine() && !G.bm && !C;
const foe = r => G.foes.find(f => !f.dead && !f.far && !f.sleep && hyp(f.p.x - me.p.x, f.p.z - me.p.z) < r && Math.abs(f.p.y - me.p.y) < 6);
const onIce = () => L.iceAt(me.p.x, me.p.z) && Math.abs(me.p.y - L.ICE) < 0.6;
// 노란 버튼: 물가에서 '낚시', 얼음 위에서 '구멍 내기'
export function ctx() {
  if (!S().rod || !free() || foe(N.foe)) return null; if (!B.Art) B.art().catch(() => { }); const q = shore(); if (q) return { label: '낚시', x: me.p.x, z: me.p.z, r: 3, can: () => !C, f: () => B.Art ? start() : B.art().then(() => { if (!C && me.st === 'ground' && shore()) start(); }, () => UI.flash('낚시 도구를 받지 못했습니다. 잠시 뒤에 다시 해 주세요')) };
  if (onIce() && hyp(me.p.x - 146, me.p.z + 84) < 9.6) return { label: '구멍 내기', x: me.p.x, z: me.p.z, r: 3, can: () => !C, f: drill }; return null;
}
const LB = { aim: '던지기', fly: '던지기', wait: '기다리기', bite: '걸기', fight: '당기기', haul: '들어 올리기', give: '펫 주기' };
export const busyCtx = () => C && me.st === 'fish' ? { label: LB[C.ph], up: 1, x: me.p.x, z: me.p.z, f: press, hot: C.ph === 'bite' } : null;

// ---------- 얼음 ---------- 눈 덮인 섬의 호수는 얼어 있다. 구멍은 두 번 두드리거나 불 펫이 녹인다. 3분 뒤 다시 언다
let iceM = null; const holeG = new THREE.CircleGeometry(0.52, 22).rotateX(-PI / 2), rimG = new THREE.TorusGeometry(0.56, 0.09, 6, 22).rotateX(PI / 2);
function ice() { const g = new THREE.CircleGeometry(17, 56, 0, TAU).rotateX(-PI / 2), c = new Float32Array(g.attributes.position.count * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.Mesh(g, film(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.05, transparent: true, opacity: 0.93 }), { rim: 0.9, back: 0.1, key: 'ice', surf: ` { vec2 q = vP.xz; float a = vn(vec3(q * .35, 2.)), b = abs(vn(vec3(q * .42 + a * 2.2, 7.)) - .5), c = abs(vn(vec3(q * 1.1 + 9., 3.)) - .5); float k = smoothstep(.022, .0, b) + smoothstep(.016, .0, c) * .5; diffuseColor.rgb = mix(vec3(.50, .74, .86), vec3(.80, .92, .97), smoothstep(.25, .75, a)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.97, 1., 1.), clamp(k, 0., 1.) * .8 + smoothstep(.58, .8, vn(vec3(q * .22 + 4., 1.))) * .75); diffuseColor.a = .93; }` })); m.position.set(146, L.ICE - 0.02, -84); m.receiveShadow = true; return m; }
function drill() {
  const a = me.ry, x = me.p.x + sin(a) * 1.15, z = me.p.z + cos(a) * 1.15; if (hyp(x - 146, z + 84) > 10) return UI.flash('얼음 가운데 쪽이 더 깊습니다'); const w = pet.w, hot = w?.el === 'fire' && !pet.sub && !pet.busy && !pet.act && w.age > 1 && hyp(pet.p.x - me.p.x, pet.p.z - me.p.z) < 9 && !pet.sky;
  if (hot) { UI.flash(josa(`${w.name}(이)가 얼음을 녹입니다`)); pet.act = { t: 0, run(dt, q) { pet.ry = angTo(pet.ry, Math.atan2(x - pet.p.x, z - pet.p.z), 1 - Math.exp(-9 * dt)); if (!q.go && q.t > 0.3) { q.go = 1; petAnim('bark', { again: 1 }); Snd.play('fire'); } if (q.go && q.t < 1.1 && Math.random() < dt * 40) { const k = rnd(1); burst(lerp(pet.p.x, x, k), lerp(pet.p.y + pet.u.top * 0.7, L.ICE + 0.1, k), lerp(pet.p.z, z, k), ['#ff9a3a', '#ffe27a', '#ff5a2a'], 2, 0.6, 0.8, 0.9, 1); } if (q.t > 1.1 && !q.ok) { q.ok = 1; dig(x, z); Snd.play('steam'); } return q.t < 1.6; } }; return; }
  let n = 0; const w0 = { x, z, k: 'mine', tool: 'pick', sp: 1, at: 0.33, d: 0.72, more: () => n < 2, f: () => { n++; w0.tap = 1; Snd.play('pick'); burst(x, L.ICE + 0.1, z, ['#dff6ff', '#ffffff', '#9fd8f0'], 12, 2.4, 3.4); E.shake = Math.max(E.shake, 0.12); if (n === 2) dig(x, z); } }; work(w0);
}
export function dig(x, z) { const g = new THREE.Group(), a = new THREE.Mesh(holeG, new THREE.MeshStandardMaterial({ color: '#0d4660', roughness: 0.08, metalness: 0.1 })), r = new THREE.Mesh(rimG, new THREE.MeshStandardMaterial({ color: '#f4fbff', roughness: 0.6 })); r.scale.y = 0.6; g.add(a, r); g.position.set(x, L.ICE + 0.015, z); scene.add(g); const h = { x, z, y: L.ICE, g, t: 180 }; holes.push(h); if (holes.length > 3) fill(holes[0]); burst(x, L.ICE + 0.1, z, ['#dff6ff', '#8fd0ea', '#fff'], 20, 2.6, 4); Snd.play('splash'); mem.t = -1; return h; }
function fill(h) { scene.remove(h.g); h.g.children.forEach(m => m.material.dispose()); holes.splice(holes.indexOf(h), 1); mem.t = -1; }

// ---------- 도구 ----------
let line = null, bob = null, sh = null, gauge = null; const NL = 18, v0 = new V3(), v1 = new V3(), v2 = new V3(), tipP = new V3(), end = new V3(), LP = Array.from({ length: NL }, () => new V3());
export const golden = () => B.kinds(S()) >= B.BASE;
function rod() { const k = S().rod + (golden() ? 10 : 0); let r = me.tools.rod; if (r && r.k === k) return r; if (r) me.sword.remove(r); r = B.Art.buildRod(S().rod, golden()); r.k = k; r.visible = false; me.sword.add(r); return me.tools.rod = r; }
function kit() { if (line) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NL * 6), 3)); const ix = []; for (let i = 0; i < NL - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); g.setIndex(ix); line = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, transparent: true, opacity: 0.88, depthWrite: false })); line.frustumCulled = false; line.renderOrder = 7; bob = B.Art.buildBob(); sh = B.Art.buildShade(); for (const m of [line, bob, sh]) { m.visible = false; scene.add(m); } gauge = document.createElement('div'); gauge.id = 'rodg'; gauge.hidden = true; gauge.innerHTML = '<b></b><i><u></u></i>'; document.body.append(gauge); }
// 줄: 낚싯대 끝에서 찌까지. slack 이 크면 늘어지고 0 이면 팽팽하다
function thread(a, b, slack, col) { const p = line.geometry.attributes.position, wob = E.time * 5; for (let i = 0; i < NL; i++) { const t = i / (NL - 1), k = 4 * t * (1 - t); LP[i].lerpVectors(a, b, t); LP[i].y -= k * slack; if (C?.ten > 0.5) LP[i].x += sin(wob * 9 + i) * 0.012 * k * C.ten; } for (let i = 0; i < NL; i++) { v0.subVectors(LP[Math.min(NL - 1, i + 1)], LP[Math.max(0, i - 1)]); v1.subVectors(cam.position, LP[i]); const w = Math.max(0.006, v1.length() * 0.0014); v0.cross(v1).normalize().multiplyScalar(w); p.setXYZ(i * 2, LP[i].x + v0.x, LP[i].y + v0.y, LP[i].z + v0.z); p.setXYZ(i * 2 + 1, LP[i].x - v0.x, LP[i].y - v0.y, LP[i].z - v0.z); } p.needsUpdate = true; line.material.color.set(col); line.visible = true; }
const pose = (k, o = {}) => me.u.an.play(k, { fade: 0.14, ...o });

// ---------- 시작과 끝 ----------
export function start() {
  const q = shore(); if (!q || C) return; kit(); const s = S(), P = me.p, D = B.ROD[s.rod]; me.st = 'fish'; me.t = 0; me.vx = me.vz = 0; me.ry = q.a; rod(); hold('rod'); C = { ph: 'aim', t: 0, w: q.w, hole: q.hole, a: q.a, far: D.far, D, pw: 0, ten: 0, r: 0, x: P.x, z: P.z, y: q.hole ? q.hole.y : wy(P.x + sin(q.a) * 3, P.z + cos(q.a) * 3), idle: 0, st: [0, 0] }; if (C.w !== 'ice') C.y = 0; C.role = role(); if (C.role === 'fly' && !q.hole) school(); helper(); pose('rodUp'); if ((s.cnt.rod || 0) < 2 && !q.hole) UI.flash('누르고 있으면 더 멀리 던집니다. 떼면 날아갑니다'); if (q.hole) cast();
}
// 물고기 떼: 나는 펫이 찾아 준다. 가까이 던지면 빨리 물고 드문 것이 잘 나온다
function school() { for (let i = 0; i < 20; i++) { const a = C.a + rnd(-0.7, 0.7), d = rnd(4.5, C.far), x = me.p.x + sin(a) * d, z = me.p.z + cos(a) * d; if (B.deep(x, z) > 0.7) { C.sc = { x, z }; return; } } }
export function stop(msg) { if (!C) return; const c = C; C = null; if (line) line.visible = bob.visible = sh.visible = false; if (gauge) gauge.hidden = true; if (c.m) { scene.remove(c.m); } if (me.st === 'fish') { me.st = 'ground'; me.t = 0; me.u.an.upper(null); hold(0); } me.tools?.rod?.userData.bend(0); if (pet.act?.fish) pet.act = null; mem.t = -1; if (msg) UI.flash(msg); }
function to(ph) { C.ph = ph; C.t = 0; }
// 노란 버튼을 눌렀을 때
function press() {
  if (!C) return; if (C.ph === 'bite') return hook(); if (C.ph === 'give') return give();
  if (C.ph === 'wait') { if (C.t > C.T - N.early && C.role === 'watch') return hook(); /* 고양이와 여우가 미리 알려 준 때 */ pop('아직!', me.p.x, me.p.y + 1.7, me.p.z, 'gold'); if (C.t > C.T * 0.5) C.T += 0.7; C.pull = 0.3; Snd.play('tap'); }
}
function cast() { const P = me.p; let x, z; if (C.hole) { x = C.hole.x; z = C.hole.z; } else { const want = 4 + (C.far - 4) * C.pw; let b = 99; for (let d = 2.5; d <= C.far; d += 0.4) { const X = P.x + sin(me.ry) * d, Z = P.z + cos(me.ry) * d; if (B.deep(X, Z) > 0.45 && wetAt(X, Z) && Math.abs(d - want) < b) { b = Math.abs(d - want); x = X; z = Z; } } if (x === undefined) return stop('그쪽은 물이 얕습니다'); C.y = wy(x, z); } C.x = x; C.z = z; C.d0 = hyp(x - P.x, z - P.z); C.a = Math.atan2(x - P.x, z - P.z); to('fly'); C.from = null; pose('rodCast', { again: 1, fade: 0.06 }); Snd.play('swing2'); }
function settle() { // 찌가 물에 닿았다. 무엇이 언제 물지 정한다
  const s = S(), q = B.now(s.day, s.clock, SKY.k), near = C.sc && hyp(C.sc.x - C.x, C.sc.z - C.z) < 2.6 || G.sea.voy?.near(C.x, C.z); C.f = B.byId(C.force || 0) || B.roll(C.w, q, s.fd, near ? 1.6 : 1); Object.assign(C, B.size(C.f)); C.len = B.Art.showLen(C.cm); C.T = B.wait(Math.random(), wet()) * (C.role === 'herd' ? 0.5 : 1) * (near ? 0.6 : 1) * (s.cnt.rod ? 1 : 0.6) * (s.gear?.hat === 'fisher' ? 0.85 : 1); C.fake = [0.52, 0.78].filter(() => Math.random() < 0.7).map(k => k * C.T); C.sa = C.a + rnd(-1.4, 1.4); to('wait'); splash(C.x, C.z, 0.5); Snd.play('plop'); pose('rodWait', { fade: 0.25 }); if ((s.cnt.rod || 0) < 2) UI.flash('찌가 쏙 들어가면 노란 버튼을 누르세요');
}
const splash = (x, z, k) => { ripple(x, z, E.time, Math.min(1, 0.4 + k * 0.5)); burst(x, C.y + 0.05, z, ['#eafaff', '#ffffff', '#9fd8ea'], 5 + k * 16 | 0, 1 + k * 2, 2 + k * 3, 0.5 + k * 0.4); };
function bite() { to('bite'); Snd.play('bite2'); navigator.vibrate?.(60); splash(C.x, C.z, 0.7); pop('!', me.p.x, me.p.y + 1.85, me.p.z, 'gold big'); }
function hook() { C.F = B.fight(C.f, C.cm); C.side = Math.random() < 0.5 ? -1 : 1; C.off = 0; C.pt = 0; C.nx = C.F.n ? C.F.T / (C.F.n + 1) * rnd(0.7, 1.1) : 1e9; C.up = 0; C.r = 0; C.ten = 0.2; C.idle = 0; to('fight'); me.u.squash = -1; pose('rodPull', { fade: 0.08 }); Snd.play('reel'); splash(C.x, C.z, 1); E.shake = Math.max(E.shake, 0.12); if ((S().cnt.rod || 0) < 2) UI.flash('누르고 있으면 감깁니다. 줄이 빨개지면 떼세요'); }
function lost(msg) { Snd.play('deny'); splash(C.x, C.z, 0.8); stop(msg); me.u.an.upper('use', { speed: 1.4 }); }

// ---------- 매 순간 ---------- step: 움직임(game.js 가 부른다), tick: 찌와 물고기와 줄(play.js 의 tickWorld)
export function step(dt, ix, m, out) {
  const P = me.p; if (!C) { me.st = 'ground'; return; } me.vx = me.vz = 0; C.ix = ix; if (me.big?.boat) G.sea.Bt.sail = 0; else P.y = damp(P.y, L.heightAt(P.x, P.z), 16, dt); me.fallY = P.y; if (out && C.ph !== 'give') { if (C.ph === 'fight') { return lost('줄을 놓았습니다'); } return stop(); }
  if (C.ph === 'aim') { const on = In.actHeld; C.pw = clamp(C.pw + dt / 1.05, 0, 1); if (m > 0.3) { const a = me.ry - ix * dt * 1.5; if (reach(P, a, C.far)) me.ry = a; } if (!on && C.t > 0.12) return cast(); }
  else if (C.ph === 'wait' || C.ph === 'bite') { C.mv = m > 0.6 ? (C.mv || 0) + dt : 0; if (C.mv > 0.35) return stop(); }
  else if (C.ph === 'give' && m > 0.5) { keep(); }
  if (['wait', 'bite', 'fight'].includes(C?.ph)) me.ry = angTo(me.ry, Math.atan2(C.x - P.x, C.z - P.z), 1 - Math.exp(-7 * dt));
}
export function tick(dt) {
  for (const h of holes.slice()) if ((h.t -= dt) < 0 && C?.hole !== h) fill(h); if (!iceM && hyp(me.p.x - 146, me.p.z + 84) < 150) { iceM = ice(); scene.add(iceM); } if (iceM) iceM.visible = hyp(me.p.x - 146, me.p.z + 84) < 190; if (!C) return; if (me.st !== 'fish') return stop(['hit', 'down'].includes(me.st) ? '낚싯줄을 걷었습니다' : ''); C.t += dt;
  if (!['haul', 'give'].includes(C.ph) && foe(N.foe)) return stop('몬스터가 옵니다. 낚싯줄을 걷었습니다');
  const r = me.tools.rod, u = r.userData; r.updateWorldMatrix(true, false); u.tip(tipP); r.localToWorld(tipP); let slack = 0.5, col = '#ffffff', bend = 0.06; end.set(C.x, C.y + 0.05, C.z); bob.visible = true;
  if (C.ph === 'aim') { bend = 0.1 + C.pw * 0.45; end.copy(tipP); end.y -= 0.5; end.x += sin(E.time * 3) * 0.05; slack = 0.02; bob.position.copy(end); bob.rotation.set(0, 0, 0); gaugeShow(C.pw, 0, '던지는 힘'); }
  else if (C.ph === 'fly') { const T = C.hole ? 0.45 : 0.5 + C.d0 * 0.022, k = clamp((C.t - 0.14) / T, 0, 1); C.from ||= tipP.clone(); if (C.t < 0.14) C.from.copy(tipP); end.lerpVectors(C.from, v2.set(C.x, C.y, C.z), k); end.y += sin(k * PI) * (C.hole ? 0.3 : 1.1 + C.d0 * 0.13); bend = 0.5 * (1 - k); slack = -0.35 * sin(k * PI) + 0.3 * k; bob.position.copy(end); bob.rotation.set(k * 9, 0, k * 5); gauge.hidden = true; if (k >= 1) settle(); }
  else if (C.ph === 'wait') { waiting(dt); slack = 0.35 + C.d0 * 0.035; if (C.ph === 'bite') end.y -= 0.1; }
  else if (C.ph === 'bite') { bob.position.set(C.x, C.y - 0.24 - sin(C.t * 30) * 0.05, C.z); bend = 0.35 + sin(C.t * 34) * 0.1; slack = 0.1; end.copy(bob.position).setY(C.y); if (Math.random() < dt * 16) splash(C.x + rnd(-0.3, 0.3), C.z + rnd(-0.3, 0.3), 0.15); if (C.t > N.bite) { UI.flash('아깝습니다. 바로 다시 던져 보세요'); Snd.play('plop'); return stop(); } }
  else if (C.ph === 'fight') { if (fighting(dt)) return; bend = 0.35 + C.ten * 0.65 + sin(E.time * 21) * 0.05 * C.ten; slack = 0.02; col = C.ten > 0.45 ? `rgb(255,${255 - (C.ten - 0.45) * 330 | 0},${255 - (C.ten - 0.45) * 400 | 0})` : '#ffffff'; end.set(C.x, C.y + (C.jy || 0), C.z); bob.visible = false; }
  else { bob.visible = false; if (!hauling(dt)) return; if (C.ph === 'haul' && C.t < 0.55) { end.copy(C.m.position); slack = 0.05; bend = 0.9; } else { line.visible = false; u.bend(0); return; } }
  u.bend(C.b = damp(C.b || 0, bend, 14, dt)); thread(tipP, end, slack, col);
}
function waiting(dt) { // 그림자가 다가온다. 가짜 입질이 한두 번 있다
  const k = C.t / C.T, L2 = C.len; let dip = 0; for (const f of C.fake) { const q = C.t - f; if (q > 0 && q < 0.42) { dip = sin(q / 0.42 * PI) * 0.075; if (!C['f' + f]) { C['f' + f] = 1; ripple(C.x, C.z, E.time, 0.5); Snd.play('drip'); } } } C.pull = Math.max(0, (C.pull || 0) - dt); bob.position.set(C.x, C.y + sin(E.time * 2.1) * 0.018 - dip + (C.pull ? 0.05 : 0), C.z); bob.rotation.set(sin(E.time * 1.7) * 0.1, 0, cos(E.time * 1.3) * 0.1); if (Math.random() < dt * 0.5) ripple(C.x, C.z, E.time, 0.3);
  if (!C.hole) { const a = clamp((k - 0.22) / 0.72, 0, 1), d = lerp(5.5, L2 * 0.5 + 0.12, ss(0, 1, a)) + dip * 4, an = C.sa + sin(C.t * 0.9) * 0.5 * (1 - a), x = C.x + sin(an) * d, z = C.z + cos(an) * d; sh.visible = k > 0.22; sh.material.opacity = 0.42 * ss(0.22, 0.42, k); sh.position.set(x, C.y + 0.03, z); sh.rotation.y = Math.atan2(C.x - x, C.z - z) + sin(C.t * 7) * 0.14; sh.scale.set(L2 * (0.9 + 0.1 * sin(C.t * 7)), 1, L2); C.sx = x; C.sz = z; }
  if (C.role === 'watch' && !C.warn && C.t > C.T - N.early) { C.warn = 1; pop('지금!', pet.p.x, pet.p.y + pet.u.top, pet.p.z, 'gold'); Snd.play('notice'); pet.u.squash(3); } if (C.t >= C.T) bite();
}
const gaugeShow = (k, ten, t) => { gauge.hidden = !!G.shot || UI.isOpen(); gauge.firstChild.textContent = t; const u = gauge.lastChild.firstChild; u.style.width = Math.max(4, k * 100) + '%'; gauge.style.setProperty('--h', Math.round(lerp(150, 0, clamp(ten * 1.15, 0, 1)))); gauge.classList.toggle('hot', ten > 0.55); };
function fighting(dt) {
  const F = C.F, D = C.D, P = me.p, on = !!In.actHeld, grip = C.role === 'pull' ? 1.3 : 1; C.pt += dt; C.idle = on ? 0 : C.idle + dt; if (C.idle > 8) { lost('물고기가 달아났습니다'); return 1; }
  if (!C.up && C.pt > C.nx) { C.up = 1; C.pt = 0; C.side *= -1; if (C.cm > 28 && !C.hole && C.r < 0.86) C.jump = 0; splash(C.x, C.z, 1); Snd.play('strain'); navigator.vibrate?.(30); } else if (C.up && C.pt > F.len) { C.up = 0; C.pt = 0; C.nx = F.T / (F.n + 1) * rnd(0.85, 1.2); }
  // 물고기가 가는 반대쪽으로 스틱을 기울이면 더 빨리 감긴다
  const opp = Math.abs(C.ix || 0) > 0.35 && Math.sign(C.ix) === -C.side; if (C.up) { C.ten += on ? dt / (F.tol * D.hold * (C.role === 'pull' ? 1.15 : 1)) * (opp ? 0.75 : 1) : -dt / 0.6; if (!on) C.r -= dt * 0.025; else C.r += dt / F.T * 0.2; } else { C.ten += ((on ? 0.3 : 0.08) - C.ten) * Math.min(1, dt * 4); if (on) C.r += dt / F.T * D.fast * grip * (opp ? 1.35 : 1); } C.ten = Math.max(0, C.ten); C.r = Math.max(0, C.r); if (on && (C.rl = (C.rl || 0) - dt) < 0) { C.rl = C.up ? 0.2 : 0.11; Snd.play('reel'); }
  if (C.ten >= 1) { lost('줄이 끊어졌습니다. 빨개지면 잠깐 떼 주세요'); return 1; } if (C.r >= 1) { haul(); return 1; }
  if (!C.hole) { C.off = damp(C.off, -C.side * (C.up ? 0.42 : 0.2) * (1 - C.r * 0.5), 1.8, dt); const d = lerp(C.d0, Math.min(C.d0, 2.2), C.r), a = C.a + C.off; let x = P.x + sin(a) * d, z = P.z + cos(a) * d; if (B.deep(x, z) < 0.12) { x = lerp(x, C.x, 0.9); z = lerp(z, C.z, 0.9); } const mx = x - C.x, mz = z - C.z; C.x = x; C.z = z; sh.visible = true; sh.material.opacity = 0.5; sh.position.set(x, C.y + 0.03, z); sh.rotation.y = angTo(sh.rotation.y, C.up ? a + C.side * -1.2 : a + sin(E.time * 3) * 0.5, 1 - Math.exp(-6 * dt)); sh.scale.set(C.len, 1, C.len); if ((C.wk = (C.wk || 0) + hyp(mx, mz)) > 0.35) { C.wk = 0; ripple(x, z, E.time, 0.75); } }
  if (Math.random() < dt * (C.up ? 22 : 7)) splash(C.x + rnd(-0.35, 0.35), C.z + rnd(-0.35, 0.35), C.up ? 0.35 : 0.12); C.jy = 0;
  if (C.jump !== undefined) { C.jump += dt; const k = C.jump / 0.72; if (!C.m) { C.m = B.Art.buildFish(C.f.id); C.m.scale.setScalar(C.len); scene.add(C.m); } C.m.visible = k < 1; if (k < 1) { const y = sin(k * PI) * (0.55 + C.len * 0.45); C.jy = y; C.m.position.set(C.x, C.y + y - 0.12, C.z); C.m.rotation.set(-cos(k * PI) * 0.95, C.a + PI / 2 * C.side, sin(E.time * 20) * 0.3, 'YXZ'); C.m.userData.swim(E.time * 2, 1.8); sh.visible = false; } else { C.jump = undefined; splash(C.x, C.z, 1.3); Snd.play('splash'); } }
  gaugeShow(C.r, C.ten, C.up ? (on ? '떼세요!' : '버팁니다') : on ? '감는 중' : '누르고 있으세요'); return 0;
}
// 들어 올리기: 물에서 솟아 두 손으로 온다. 앞에서 보여 준다
function haul() {
  const s = S(); gauge.hidden = true; sh.visible = false; splash(C.x, C.z, 1.6); Snd.play('splash'); if (!C.m) { C.m = B.Art.buildFish(C.f.id); C.m.scale.setScalar(C.len); scene.add(C.m); } C.m.visible = true; C.h0 = new V3(C.x, C.y, C.z); to('haul'); C.ry = me.ry; pose('rodHaul', { again: 1, fade: 0.06 });
  if (Math.random() < tal('otter') * 0.25) later(0.9, () => { const n = pet.w?.name; if (n) UI.flash(josa(`${n}(이)가 한 마리 더 잡아 왔습니다`)); drop('fish', pet.p.x, pet.p.y + 0.6, pet.p.z); Snd.play('splash'); }); s.cnt.fish = (s.cnt.fish || 0) + 1; s.cnt.rod = (s.cnt.rod || 0) + 1; if (C.f.id > B.BASE) s.cnt.deep = (s.cnt.deep || 0) + 1; if (C.f.p || C.f.w || C.f.star || C.f.after) s.cnt.rodNow = (s.cnt.rodNow || 0) + 1; C.rec = B.put(s, C.f.id, C.cm); G.bond?.note?.('rod', C.f.n);
}
const HOLD = o => { const k = me.k || 1; v2.set(0, 0.98 * k, (0.36 + C.m.userData.w * C.len * 0.5 || 0.42) * k); return o.copy(v2).applyAxisAngle(v1.set(0, 1, 0), me.ry).add(me.p); };
function hauling(dt) {
  const m = C.m, q = m.userData; if (C.ph === 'haul') { const k = clamp(C.t / 0.62, 0, 1); HOLD(v0); if (k < 1) { m.position.lerpVectors(C.h0, v0, k); m.position.y += sin(k * PI) * 1.5; m.rotation.set(k * TAU, me.ry + PI / 2 * k, 0, 'YXZ'); if (Math.random() < dt * 40) burst(m.position.x, m.position.y, m.position.z, ['#eafaff', '#fff'], 1, 0.6, 0.4, 0.6); q.swim(E.time * 2, 1.6); return 1; }
    if (!C.on) { C.on = 1; hold(0); pose('show', { fade: 0.12 }); me.u.squash = -1.5; me.u.joy = 1; Snd.play(C.f.r > 2 || C.rec === 2 ? 'item' : 'gem'); UI.banner(C.f.n, `${C.cm}cm${C.rec === 2 ? ' · 처음 잡았습니다' : C.rec ? ' · 새 기록' : ''}`, 2300); if (C.f.r === 4) for (let i = 0; i < 3; i++) later(i * 0.25, () => ring(me.p.x, me.p.y, me.p.z, 3 + i, '#ffe27a', 0.6)); if (!showFront({ x: me.p.x, y: me.p.y, z: me.p.z, a: me.ry - 0.55, h: 1.55, w: Math.max(1, C.len * 1.25) }, N.show, () => C && giving())) giving(); if (C) cheer(); } }
  if (!C) return 0; HOLD(v0); m.position.copy(v0); m.position.y += sin(E.time * 3) * 0.012 - (q.oct ? 0.2 * C.len : 0); m.rotation.set(0, me.ry + PI / 2, q.lay ? 0.35 : 0, 'YXZ'); if (q.lay) { m.rotation.set(0, me.ry + PI / 2, -PI / 2 + 0.25, 'YXZ'); } q.swim(E.time, 0.55); if (C.ph === 'haul' && C.on && C.t > N.show + 2.5 && !G.shot) giving(); if (C.ph === 'give' && C.t > N.give) { keep(); return 0; } return 1;
}
function giving() { if (!C || C.ph === 'give') return; to('give'); me.u.joy = 0; const s = S(), g = 3 + C.big * 3; gain(Math.round(g * B.RARITY[C.f.r].exp * (1 + s.lvl * 0.05))); if (!s.seen.fishgive && canPet()) { s.seen.fishgive = 1; UI.flash('노란 버튼을 누르면 펫에게 바로 줍니다'); } if (C.f.bad) UI.flash(C.f.id === 19 ? '복어는 독이 있어 먹으면 안 됩니다. 놓아줍니다' : '해파리는 구경만 하고 놓아줍니다'); gifts(); G.save(1); }
const canPet = () => pet.w && !pet.sub && !pet.busy && pet.o;
// 가방에 넣기. 복어는 놓아준다
function keep() { const c = C, P = me.p, bg = S().big; if (!c) return; if (c.f.bad) return letGo(); if (c.f.id === 22 || c.f.id === 23) { bg.k++; later(1.2, () => UI.flash('하늘 고래 등의 샘에 놓아주면 고래가 좋아합니다')); } else if (c.cm >= 60) bg.g++;  drop('fish', P.x + sin(me.ry) * 0.6, P.y + 1, P.z + cos(me.ry) * 0.6, B.grade(c.f, c.cm)); Snd.play('grab'); stop(); }
function letGo() { const m = C.m, h = v0.copy(m.position).clone(), t = new V3(C.h0.x, C.y, C.h0.z), y = C.y; C.m = null; stop(); let k = 0; fx.push(dt => { k += dt / 0.6; m.position.lerpVectors(h, t, Math.min(1, k)); m.position.y += sin(Math.min(1, k) * PI) * 0.8; m.rotation.x += dt * 5; if (k >= 1) { scene.remove(m); ripple(t.x, t.z, E.time, 1); burst(t.x, y, t.z, ['#eafaff', '#fff'], 16, 2, 4); Snd.play('splash'); return false; } }); }
const fx = [];
function give() { // 펫에게 던져 준다. 펫이 뛰어올라 받아먹는다
  if (!canPet()) return keep(); const c = C, m = c.m, w = pet.w; if (c.f.bad) { pet.act = { t: 0, fish: 1, run(dt, q) { faceMe(dt); if (!q.go) { q.go = 1; petAnim('shake', { again: 1 }); pop('싫어!', pet.p.x, pet.p.y + pet.u.top, pet.p.z, 'pink'); Snd.play('deny'); } return q.t < 1.3; } }; later(0.5, () => { if (C === c) letGo(); }); UI.flash(C.f.id === 19 ? '복어는 독이 있어 먹으면 안 됩니다' : '해파리는 먹을 수 없습니다'); to('give'); C.t = 1; return; }
  C.m = null; if (pet.act?.fish) pet.act = null; stop(); me.u.an.upper('toss', { again: 1 }); Snd.play('swing'); const from = m.position.clone(), s0 = m.scale.x, full = feedFish(c.f, B.RARITY[c.f.r].exp * (1 + c.big * 0.6), 1), mouth = () => v2.set(pet.p.x + sin(pet.ry) * pet.u.len * 0.3 * pet.k, pet.p.y + pet.u.top * pet.k * 0.72, pet.p.z + cos(pet.ry) * pet.u.len * 0.3 * pet.k); let done = 0;
  const off = () => { if (!done) { done = 1; scene.remove(m); } }; pet.act = { t: 0, run(dt, q) { faceMe(dt); const k = clamp(q.t / 0.62, 0, 1), M = mouth(); if (k < 1) { m.position.lerpVectors(from, M, k); m.position.y += sin(k * PI) * (1 + pet.u.top * 0.4); m.rotation.x += dt * 6; if (q.t > 0.3 && !q.j) { q.j = 1; petAnim('jump', { again: 1, fade: 0.05 }); pet.vy = 4.2; } return true; }
    if (full) { if (!q.b) { q.b = 1; petAnim('bow', { again: 1 }); pop('자랑!', pet.p.x, pet.p.y + pet.u.top, pet.p.z, 'gold'); Snd.play('purr'); UI.flash(josa(`${w.name}(이)가 배불러서 물고기를 안고 자랑합니다`)); } m.position.copy(M); m.position.y += 0.1 * s0; m.rotation.set(0, pet.ry + PI / 2, 0); m.userData.swim(E.time, 0.4); if (q.t > 2.4) { off(); drop('fish', M.x, M.y, M.z, B.grade(c.f, c.cm)); return false; } return true; }
    if (!q.e) { q.e = 1; petAnim('bite', { again: 1 }); pet.u.squash(3); feedFish(c.f, B.RARITY[c.f.r].exp * (1 + c.big * 0.6)); G.bond?.note('rodpet', c.f.n); S().cnt.fishPet = (S().cnt.fishPet || 0) + 1; for (let i = 0; i < 4; i++) later(i * 0.12, () => pop('♥', pet.p.x + rnd(-0.4, 0.4), pet.p.y + pet.u.top + rnd(0.3), pet.p.z, 'pink')); } const e = clamp((q.t - 0.62) / 0.5, 0, 1); m.scale.setScalar(Math.max(0.01, s0 * (1 - e))); m.position.copy(M); if (e >= 1) { off(); G.save(1); return q.t < 1.6; } return true; } }; later(9, off);
}
const faceMe = dt => { const dx = pet.p.x - me.p.x, dz = pet.p.z - me.p.z, d = hyp(dx, dz) || 0.01, n = room() + 0.15; if (d < n) { const v = Math.min(n - d, dt * 4) / d; pet.p.x += dx * v; pet.p.z += dz * v; } pet.ry = angTo(pet.ry, Math.atan2(me.p.x - pet.p.x, me.p.z - pet.p.z), 1 - Math.exp(-8 * dt)); };
export function tickFx(dt) { for (let i = fx.length - 1; i >= 0; i--) if (fx[i](dt) === false) fx.splice(i, 1); }

// ---------- 펫이 돕는다 ----------
export function role(w = pet.w) { if (!w || pet.sub || pet.busy || !pet.o) return null; const id = w.mid || w.id || '', ln = w.line || ''; if (w.el === 'volt' && wet()) return 'volt'; if (w.el === 'sea' || ln === 'turtle' || id === 'hyeonmu') return 'herd'; if (ln === 'fox' || ['cat', 'lion', 'tiger', 'baekho'].includes(id)) return 'watch'; if (strongPet() || ln === 'panda' || id === 'bear') return 'pull'; return w.fly && w.age > 1 ? 'fly' : 'pal'; }
// 몸집만큼 옆으로 떨어진다. 큰 펫이 주인공과 찌를 가리지 않게
const room = () => 0.7 + Math.max(pet.u.wide, pet.u.len * 0.55) * pet.k * 0.62, tall = () => pet.w && !pet.sub && pet.o ? Math.max(0, pet.u.top * pet.k - 1.2) : 0;
const SAY = { herd: '물고기를 이쪽으로 몹니다', watch: '찌를 노려봅니다', pull: '낚싯대를 함께 잡습니다', fly: '물고기 떼를 찾아 맴돕니다', volt: '"감전되면 큰일이다" 하며 멀리 앉습니다' };
function helper() {
  const ro = C.role, w = pet.w, c = C; if (!ro || pet.sky) return; const s = S(), key = 'fh_' + ro; if (SAY[ro] && !s.seen[key] && s.cnt.rod) { s.seen[key] = 1; UI.flash(josa(`${w.name}(이)가 ${SAY[ro]}`)); } let dunk = Math.random() < 0.12 ? 1 : 0;
  pet.act = { t: 0, fish: 1, air: 0, run(dt, q) {
    if (C !== c) return false; const P = pet.p, a = c.a, wd = room(); /* 카메라가 왼쪽 뒤에서 보니 늘 오른쪽에 앉는다 */ let tx = me.p.x + cos(a) * wd + sin(a) * 0.2, tz = me.p.z - sin(a) * wd + cos(a) * 0.2, sp = 4, look = [c.x, c.z]; q.air = 0; const swim = c.ph === 'wait' || c.ph === 'bite';
    if (ro === 'volt') { tx = me.p.x - sin(a) * 5; tz = me.p.z - cos(a) * 5; } if (ro === 'herd' && swim && !c.hole) { const b = E.time * 1.1; tx = c.x + sin(a) * 2.2 + sin(b) * 1.5; tz = c.z + cos(a) * 2.2 + cos(b) * 1.5; sp = 2.6; } if (ro === 'fly' && c.sc && c.ph !== 'fight') { const b = E.time * 1.5; tx = c.sc.x + sin(b) * 1.1; tz = c.sc.z + cos(b) * 1.1; sp = 5; q.air = 1; }
    if (ro === 'pull' && c.ph === 'fight') { tx = me.p.x + cos(a) * wd * 0.82 - sin(a) * 0.25; tz = me.p.z - sin(a) * wd * 0.82 - cos(a) * 0.25; }
    const end = c.ph === 'haul' || c.ph === 'give'; if (end) { /* 앞에서 보여 줄 때는 옆으로 조금 물러나 물고기를 가리지 않는다 */ const b = pet.u.len * 0.45, e = 0.75 + Math.max(pet.u.wide, pet.u.len * 0.55) * 0.62; tx = me.p.x + cos(a) * e - sin(a) * b; tz = me.p.z - sin(a) * e - cos(a) * b; sp = 6; }
    const dx = tx - P.x, dz = tz - P.z, d = hyp(dx, dz), going = d > (q.air || ro === 'herd' && swim ? 0.1 : q.at && !end ? 0.8 : 0.25); if (d > 14) { P.x = tx; P.z = tz; } if (going) { q.at = 0; const v = Math.min(d / dt, sp); P.x += dx / d * v * dt; P.z += dz / d * v * dt; pet.ry = angTo(pet.ry, Math.atan2(dx, dz), 1 - Math.exp(-7 * dt)); petLoco(v); } else { q.at = 1; pet.ry = angTo(pet.ry, Math.atan2(look[0] - P.x, look[1] - P.z), 1 - Math.exp(-5 * dt)); }
    const wv = L.waterAt(P.x, P.z), inW = L.heightAt(P.x, P.z) < wv - 0.2; if (q.air) { P.y = damp(P.y, c.y + 2.3 + sin(E.time * 3) * 0.2, 4, dt); pet.u.fold = damp(pet.u.fold, 0, 6, dt); pet.u.wing = damp(pet.u.wing, 1, 6, dt); petAnim('fall', { fade: 0.3 }); } else if (inW && Math.random() < dt * 5) ripple(P.x, P.z, E.time, 0.6);
    if (!going && !q.air) { if (c.ph === 'fight') { petAnim(ro === 'pull' ? 'bark' : 'bow', { fade: 0.2 }); if (ro === 'pull' && !q.h) { q.h = 1; pop('영차!', P.x, P.y + pet.u.top, P.z, 'pink'); } } else if (c.ph === 'haul' || c.ph === 'give') petAnim('jump', { fade: 0.15 }); else { const near = c.ph === 'wait' && c.t > c.T * 0.6 || c.ph === 'bite'; petAnim(near ? 'idle' : 'sit', { fade: 0.3 }); if (near && !q.n) { q.n = 1; pet.u.squash(2); pop('쫑긋', P.x, P.y + pet.u.top, P.z, 'gold'); } } }
    if (dunk && ro === 'pal' && c.ph === 'haul' && c.on && !c.hole && w.age < 4) { dunk = 0; q.dk = 0.001; pet.vy = 5; } if (q.dk) { q.dk += dt; const k = q.dk / 0.6; if (k < 1) { P.x = lerp(P.x, me.p.x + sin(a) * 3 + cos(a), dt * 5); P.z = lerp(P.z, me.p.z + cos(a) * 3 - sin(a), dt * 5); } else if (!q.wet) { q.wet = 1; q.at = 0; burst(P.x, c.y, P.z, ['#eafaff', '#fff', '#9fd8ea'], 22, 3, 5); Snd.play('splash'); pop('풍덩!', P.x, P.y + pet.u.top, P.z, 'pink'); } }
    return true; } };
}
function cheer() { if (canPet()) { pet.u.squash(3); Snd.play('bark', 1 + rnd(-0.1, 0.1)); } }
// 카메라: 찌가 함께 보이게 조금 앞을 본다
export const look = v => { if (!C || C.ph === 'haul' || C.ph === 'give') return 0; const k = C.ph === 'aim' ? 0.12 : 0.3; v.x += (C.x - me.p.x) * k; v.z += (C.z - me.p.z) * k; v.y += (C.y - me.p.y) * k * 0.4; return 1; };
export const far = () => N.cam + tall() * 1.1;
export const yaw = () => !C || C.ph === 'haul' || C.ph === 'give' ? null : C.a + PI + (innerWidth > innerHeight ? 0.42 : 0.3);

// ---------- 모은 상 ----------
export function gifts() { const s = S(), n = B.kinds(s); for (const [k, t] of B.GIFT) { const id = 'fd' + k; if (n < k || s.seen[id]) continue; s.seen[id] = 1; if (k === 6) grant('hat', 'fisher'); else if (k < 24) { s.room ||= {}; const q = k === 12 ? 'aquarium' : 'fishdoll'; (s.room.store ||= {})[q] = (s.room.store[q] || 0) + 1; } later(k === 24 ? 1.5 : 1.2, () => getItem(t, `물고기 ${k}종을 모은 선물입니다.${k === 6 ? ' 옷장에서 쓸 수 있습니다.' : k < 24 ? ' 집 창고에 넣어 두었습니다.' : ' 낚싯대가 금빛으로 바뀝니다.'}`, '#ffe27a', 1)); } }

// ---------- 물가의 낚시꾼 ----------
function menu() {
  const s = S(), D = B.ROD[s.rod + 1], n = B.kinds(s); if (!s.rod) return UI.talk('낚시꾼 여울', ['어서 와요. 물 냄새 맡으러 왔군요?', '이 대나무 낚싯대를 줄게요. 물가에 서서 노란 버튼을 누르고 있다가 떼면 됩니다.', '찌가 쏙 들어가면 누르고, 줄이 빨개지면 잠깐 떼요. 놓쳐도 잃는 건 없답니다.']).then(() => { s.rod = 1; Snd.play('item'); getItem('대나무 낚싯대', '물가에서 노란 버튼으로 낚시를 합니다.', '#8fd0ea', 1); G.save(1); });
  const q = B.now(s.day, s.clock, SKY.k), left = B.list('lake', q).filter(f => !s.fd?.[f.id]), hint = left.length ? `지금 이 호수에 아직 못 만난 물고기가 ${left.length}종 있어요. ${left[0].cm[1] < 40 ? '작고 날랜' : left[0].cm[1] < 95 ? '제법 큼직한' : '아주 커다란'} 녀석도 있답니다.` : n >= 24 ? '스물넷을 모두 만나다니. 당신은 물의 친구예요.' : '물마다, 날씨마다 나오는 물고기가 달라요. 비 오는 밤에도 나와 봐요.';
  UI.talk('낚시꾼 여울', [hint], [...(D ? [[`${D.n} 만들기`, `${UI.costT(D.cost, D.need)} · 더 멀리 던지고 줄이 튼튼해집니다`, () => { s.money -= D.cost; R.pay(s, D.need); UI.hearts(); s.rod++; rod(); Snd.play('item'); getItem(D.n, '더 멀리 던지고, 줄이 잘 끊어지지 않습니다.', '#8fd0ea', 1); G.save(1); }, !UI.can(D.cost, D.need)]] : []), ['물고기 도감 보기', `${n} / ${B.total(s)}종`, () => G.fishDex()], ['인사하고 가기', '', () => { }]]);
}
// 놀이를 열 때마다 play.js 의 populate 가 부른다
export function settleFisher() {
  stop(); while (holes.length) fill(holes[0]); const F = FISHER, y = L.heightAt(F.x, F.z); const o = obj({ x: F.x, z: F.z, y, far: 56, r: 2.4, label: '대화', can: () => !C, f: menu, mk: () => { const g = new THREE.Group(), c = new T.Shape(); c.box(0.62, 0.42, 0.5, '#8a5a34', { y: 0.2 }).box(0.66, 0.06, 0.54, '#b88250', { y: 0.43 }); g.add(c.mesh(T.wood)); const b = new T.Shape(); b.loft([{ x: -0.8, y: 0, z: 0.1, w: 0.4, h: 0.4 }, { x: -0.8, y: 0.32, z: 0.1, w: 0.5, h: 0.5 }], 12, '#5a8ab0'); g.add(b.mesh(T.solid)); makeHero({ id: 'noah', job: 'sword', hair: '#e8e4da' }, { look: 0, hat: 'fisher' }, { spring: false }).then(async m => { await B.art(); const u = m.userData; u.arms?.forEach(a => a.visible = false); m.position.y = 0.42; u.an.play('rodSit'); const r = B.Art.buildRod(1); (u.arms?.[0]?.parent || m).add(r); u.an.item = r.parent; r.position.set(0, 0, 0); g.add(m); g.userData.m = m; }).catch(e => console.warn(e)); const mk = T.markG(); mk.position.y = 2; g.add(mk); g.userData.mk = mk; g.rotation.y = F.ry; return g; }, tick: (g, dt) => { const s = S(), m = g.userData.m, d = hyp(me.p.x - F.x, me.p.z - F.z), D = B.ROD[s.rod + 1], can = !s.rod || D && UI.can(D.cost, D.need); if (m && d < 45) { const wv = !s.rod && d < 26 && d > 3; m.userData.an.play(wv ? 'waveSit' : 'rodSit', { fade: 0.3 }); m.userData.update(dt); } g.userData.mk.visible = can && d < 40; g.userData.mk.position.y = 1.75 + sin(E.time * 4) * 0.08; g.userData.mk.rotation.y = E.time * 2; } }); return o;
}
export const warm = async () => { await B.art(); kit(); const g = new THREE.Group(); for (const i of [1, 6, 9, 20, 23]) g.add(B.Art.buildFish(i)); g.add(B.Art.buildRod(1), B.Art.buildRod(2), B.Art.buildBob()); return g; };
G.fishing = { N, get on() { return !!C; }, get c() { return C; }, ctx, busyCtx, start, stop, step, tick, far, shore, dig, drill, holes, look, yaw, role, gifts, book: B, FISHER, hook, golden };
