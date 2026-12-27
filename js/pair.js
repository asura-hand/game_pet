// 함께 기술: 든 무기와 펫의 특기가 맞으면 8초에 한 번쯤 저절로 나온다. 특기의 표는 petbook.js 의 FIT
//  칼: 마지막 베기에 펫이 반대쪽에서 뛰어들어 X 로 엇갈린다 / 활: 펫이 적을 맴돌며 과녁을 붙이고 다음 화살이 두 배 / 마법: 펫이 숨결을 불어 넣어 다음 구슬이 두 빛깔로 커진다
import * as THREE from 'three';
import { E, PI, TAU, V3, clamp, lerp, angTo, rnd, scene, cam, burst, dust, ring, spark, pop } from './engine.js'; import { G, me, pet } from './state.js'; import { heightAt } from './land.js'; import * as Snd from './audio.js'; import * as Ar from './armory.js';
import { fitOf, fits } from './petbook.js'; import { petAnim, floorAt, later } from './game.js'; import { petAtk } from './raise.js'; import { loose } from './job.js';
const { sin, cos, hypot, min, max, atan2 } = Math, S = () => G.S, kind = () => Ar.kindOf(S());
export const N = { cd: 8, cross: 1.6, stun: 0.6, mark: 2, markT: 6, orb: 1.5 };
export const T = { cd: 0, f: null, mt: 0, orb: 0, name: '' };
// 어떤 기술이 나오나. 모두 특기인 펫은 무기를 따르고, 봉을 들면 펫의 특기를 따른다
export const style = (k = kind(), id = pet.w?.id) => { const f = fitOf(id); return !id || !fits(id, k) ? '' : f !== 'all' ? f : k === 'archer' ? 'bow' : k === 'mage' ? 'magic' : 'blade'; };
const free = () => T.cd <= 0 && !!pet.o && pet.o.visible && !pet.hide && !pet.lap && !pet.sub && !pet.busy && !pet.sky && !me.be && !me.riding && !G.bond?.duo?.on && (!pet.act || pet.act.basic) && hypot(pet.p.x - me.p.x, pet.p.z - me.p.z) < 15 && Math.abs(pet.p.y - me.p.y) < 5;
const col = () => pet.w.col, floor = (x, z) => floorAt(x, z, me.p.y + 1), wide = () => pet.u.wide * 0.55 * (pet.k || 1);
function go(name, f) { T.cd = N.cd; T.name = name; const s = S(); s.cnt.pair = (s.cnt.pair || 0) + 1; pop(name, pet.p.x, pet.p.y + min(3, pet.u.top * (pet.k || 1)) + 0.3, pet.p.z, 'gold big'); void f; }
// 공격이 시작될 때 부른다(game.js startAtk). tg 는 겨눈 적
export function start(C, tg) { if (!tg || tg.mark || tg.dead || !free()) return; const k = style(); if (k === 'blade' && C.last) cross(tg, C.two || C.hit + 0.12); else if (k === 'bow' && !T.f) hunt(tg); else if (k === 'magic' && !T.orb) breathe(tg); }
// ---------- 칼 ----------
function cross(f, H) {
  go('함께 베기', f); const s = pet.p.clone(), a = atan2(f.p.x - me.p.x, f.p.z - me.p.z), R = f.R + 1.9 + wide(), q = new V3(), D = H * 0.56, side = rnd() < 0.5 ? 1 : -1; Snd.play('unfold');
  pet.act = { t: 0, air: 1, pair: 1, run(dt, A) { const P = pet.p, c = col();
    if (A.t < D) { const u = A.t / D, e = u * u * (3 - 2 * u); q.set(f.p.x + sin(a) * R, 0, f.p.z + cos(a) * R); const b = sin(u * PI) * (R + 0.6) * side; P.x = lerp(s.x, q.x, e) + cos(a) * b; P.z = lerp(s.z, q.z, e) - sin(a) * b; P.y = floor(P.x, P.z) + sin(u * PI) * 0.35; pet.ry = atan2(q.x - s.x, q.z - s.z) + side * (0.7 - u * 2.2); if (!A.an) A.an = petAnim('jump', { fade: 0.05, again: 1 }); trail(P, c, 2); return true; }
    if (!A.go) { A.go = 1; A.s = P.clone(); petAnim(pet.w.hit, { fade: 0.04, again: 1 }); Snd.play('jump'); dust(P.x, P.y, P.z, 5, 2); }
    if (!A.hit) { const u = clamp((A.t - D) / (H - D), 0, 1), b = atan2(f.p.x - A.s.x, f.p.z - A.s.z), L = max(0, hypot(f.p.x - A.s.x, f.p.z - A.s.z) - f.R * 0.6); pet.ry = b; P.x = A.s.x + sin(b) * L * u; P.z = A.s.z + cos(b) * L * u; P.y = lerp(A.s.y, f.p.y + min(0.35, f.top * 0.2), u) + sin(u * PI) * 0.35; trail(P, c, 1);
      if (u >= 1) { A.hit = 1; A.ht = A.t; A.b = b; A.s = P.clone(); if (!f.dead) { f.hurt(petAtk() * N.cross, P.x, P.z, 1, { pet: 1, big: 1, stun: N.stun, stop: 0.16 }); f.vx = f.vz = 0; } const y = f.p.y + f.top * 0.55; slashX(f.p.x, y, f.p.z, clamp(f.top * 1.25, 2.1, 5), Ar.colorOf(Ar.cur(S()).r), c); ring(f.p.x, f.p.y, f.p.z, 3.6, c, 0.45); burst(f.p.x, y, f.p.z, [c, '#fff', '#ffe27a'], 18, 5, 4); E.shake = max(E.shake, 0.45); Snd.clang(9, 1); Snd.play('big'); pet.u.squash(-2.4); } return true; }
    const u = (A.t - A.ht) / 0.42; if (u < 1) { P.x = A.s.x - sin(A.b) * 1.9 * u; P.z = A.s.z - cos(A.b) * 1.9 * u; P.y = lerp(A.s.y, floor(P.x, P.z), u) + sin(u * PI) * 0.8; return true; } P.y = floor(P.x, P.z); dust(P.x, P.y, P.z, 4, 1.4); return false; } };
}
// ---------- 활 ----------
function hunt(f) {
  go('함께 겨누기', f); const s = pet.p.clone(), a0 = atan2(s.x - f.p.x, s.z - f.p.z); Snd.play('bark'); f.stun = max(f.stun, f.B || f.k === 'giant' ? 0.2 : 0.5);
  pet.act = { t: 0, air: 1, pair: 1, run(dt, A) { const P = pet.p, R = f.R + 1.25 + wide(), c = col(); if (f.dead) { P.y = floor(P.x, P.z); return false; }
    if (A.t < 0.24) { const u = A.t / 0.24, x = f.p.x + sin(a0) * R, z = f.p.z + cos(a0) * R; P.x = lerp(s.x, x, u); P.z = lerp(s.z, z, u); pet.ry = a0 + PI; if (!A.an) A.an = petAnim('run', { fade: 0.05, speed: 1.6 }) || 1; }
    else { const u = min(1, (A.t - 0.24) / 0.62), a = a0 + u * TAU; P.x = f.p.x + sin(a) * R; P.z = f.p.z + cos(a) * R; pet.ry = a + PI / 2; pet.u.an.loco?.([['walk', 1.4, 1], ['trot', 4, 3], ['run', 9, 7]], 10); if (!T.f) { T.f = f; T.mt = N.markT; T.age = 0; Snd.play('quest'); } if (u >= 1) { petAnim('bark', { again: 1 }); Snd.play('bark'); pet.u.squash(2.4); P.y = floor(P.x, P.z); return false; } }
    P.y = floor(P.x, P.z); trail(P, c, 1); if ((A.r = (A.r || 0) - dt) < 0) { A.r = 0.07; burst(P.x, P.y + 0.2, P.z, [c, '#fff'], 3, 0.6, 1.4, 0.8); } return true; } };
}
// 과녁이 붙은 적을 맞혔나: 화살은 job.js, 봉은 game.js slash 가 묻는다. 돌려주는 것은 세기의 배수
export const marked = f => !!T.f && T.f === f && !f.dead && T.age > 0.35;
export function useMark(f) { if (!marked(f)) return 1; T.f = null; const y = f.p.y + f.top * 0.6, c = col(); ring(f.p.x, f.p.y, f.p.z, 3, c, 0.45); spark(f.p.x, y, f.p.z, 2.8, c); burst(f.p.x, y, f.p.z, [c, '#fff', '#ffe27a'], 20, 5, 4); pop('명중!', f.p.x, f.p.y + f.top + 0.6, f.p.z, 'gold big'); Snd.play('gem'); return N.mark; }
// ---------- 마법 ----------
const tip = new V3(), mouth = new V3(); const staff = () => { const w = me.u.weapon || me.blade; me.o.updateMatrixWorld(true); if (w?.localToWorld) w.localToWorld(tip.set(0, w.userData?.len || 0.7, 0)); if (!w || !Number.isFinite(tip.x) || hypot(tip.x - me.p.x, tip.z - me.p.z) > 2.2) tip.set(me.p.x + sin(me.ry) * 0.6, me.p.y + 1.3, me.p.z + cos(me.ry) * 0.6); return tip; };
function breathe(tg) {
  go('함께 숨결', tg); const s = pet.p.clone(), side = sin(atan2(s.x - me.p.x, s.z - me.p.z) - me.ry) < 0 ? -1 : 1;
  pet.act = { t: 0, air: 1, pair: 1, run(dt, A) { const P = pet.p, c = col(), a = me.ry + side * 1.25, R = 1.35 + wide(), x = me.p.x + sin(a) * R, z = me.p.z + cos(a) * R, u = clamp(A.t / 0.22, 0, 1); P.x = lerp(s.x, x, u); P.z = lerp(s.z, z, u); P.y = floor(P.x, P.z) + sin(u * PI) * 0.4; const t = staff(); pet.ry = angTo(pet.ry, atan2(t.x - P.x, t.z - P.z), 0.4);
    if (u >= 1 && !A.an) { A.an = 1; petAnim('howl', { fade: 0.06, again: 1, speed: 1.5 }); Snd.play('spirit'); }
    if (A.t > 0.26 && A.t < 0.8) { const h = pet.u.top * (pet.k || 1); mouth.set(P.x + sin(pet.ry) * wide(), P.y + h * 0.72, P.z + cos(pet.ry) * wide()); beam(mouth, t, c, A.t); for (let i = 0; i < 2; i++) { const k = rnd(1); burst(lerp(mouth.x, t.x, k), lerp(mouth.y, t.y, k), lerp(mouth.z, t.z, k), [c, '#fff'], 1, 0.5, 0.4, 0.8, 1); } if (!A.on && A.t > 0.44) { A.on = 1; T.orb = 1; T.ot = 7; spark(t.x, t.y, t.z, 1.6, c); Snd.play('gem'); } }
    return A.t < 0.95; } };
}
// 다음 구슬에 숨결을 싣는다. job.js 의 loose 가 부른다
export function useOrb() { if (!T.orb) return 0; T.orb = 0; return 1; }
// 봉과 마법 특기: 셋째 공격에 봉 끝에서 구슬이 나간다
export function whistle(tg, mul) { if (!T.orb) return false; loose({ k: 'whistle', bolt: 'orb', m: 1.7, big: 0 }, tg, mul); return true; }
// ---------- 보이는 것 ----------
const trail = (P, c, n) => { const h = pet.u.top * (pet.k || 1) * 0.45; for (let i = 0; i < n; i++) dust(P.x + rnd(-0.15, 0.15), P.y + h + rnd(-0.2, 0.2), P.z + rnd(-0.15, 0.15), 1, 0.15, i % 2 ? '#ffffff' : c, 0.1); };
const add = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false });
const flat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false });
const leaf = (() => { const s = new THREE.Shape(); s.moveTo(-1, 0); s.quadraticCurveTo(0.25, 0.17, 1, 0); s.quadraticCurveTo(0.25, -0.17, -1, 0); return new THREE.ShapeGeometry(s, 10); })();
const X = new THREE.Group(), XL = [0, 1].map(i => { const g = new THREE.Group(), a = new THREE.Mesh(leaf, flat('#fff')), b = new THREE.Mesh(leaf, flat('#fff')); a.scale.set(1.06, 1.7, 1); b.scale.set(0.96, 0.75, 1); b.position.z = 0.01; g.add(a, b); g.rotation.z = i ? -PI / 4 : PI / 4; g.userData = { a, b }; X.add(g); return g; }); X.visible = false; X.renderOrder = 6; X.traverse(m => { m.renderOrder = 6; }); scene.add(X); let xt = 9, xs = 1, x0 = 0;
function slashX(x, y, z, r, c1, c2) { X.position.set(x, y, z); xs = r; x0 = E.time; xt = 0; XL[0].userData.a.material.color.set(c1).multiplyScalar(1.25); XL[1].userData.a.material.color.set(c2).multiplyScalar(1.25); X.visible = true; }
// 과녁: 고리 둘과 십자 넷. 붙을 때 크게 나타나 조여 든다
const M = new THREE.Group(), MM = [new THREE.MeshBasicMaterial({ color: '#ff5a4a', depthTest: false, depthWrite: false, transparent: true }), new THREE.MeshBasicMaterial({ color: '#fff', depthTest: false, depthWrite: false, transparent: true })]; M.add(new THREE.Mesh(new THREE.RingGeometry(0.42, 0.55, 32), MM[0]), new THREE.Mesh(new THREE.RingGeometry(0.2, 0.28, 24), MM[1]), new THREE.Mesh(new THREE.CircleGeometry(0.09, 16), MM[0])); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.26).translate(0, 0.6, 0), MM[1]); m.rotation.z = i * PI / 2; M.add(m); } M.traverse(m => { m.renderOrder = 6; }); M.visible = false; scene.add(M);
// 숨결: 입에서 지팡이 끝까지 이어지는 빛줄기
const B = new THREE.Group(), BL = [[0.17, 0.09], [0.09, 0.05]].map(([a, b]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(b, a, 1, 10, 1, true).translate(0, 0.5, 0), flat('#fff')); m.renderOrder = 4; m.material.depthTest = true; B.add(m); return m; }), up = new V3(0, 1, 0), bv = new V3(); BL[0].material.opacity = 0.75; B.visible = false; scene.add(B); let bt = -9;
function beam(a, b, c, t) { bv.copy(b).sub(a); B.position.copy(a); B.scale.set(1 + sin(t * 40) * 0.18, bv.length(), 1 + sin(t * 40) * 0.18); B.quaternion.setFromUnitVectors(up, bv.normalize()); BL[0].material.color.set(c); B.visible = true; bt = E.time; }
// 두 빛깔 소용돌이: 지팡이 끝과 날아가는 구슬을 감는다
const W = new THREE.Group(), arm = (() => { const s = new THREE.Shape(); s.moveTo(0.1, 0); s.quadraticCurveTo(0.34, 0.02, 0.5, 0.36); s.quadraticCurveTo(0.24, 0.24, 0.1, 0); return new THREE.ShapeGeometry(s, 8); })(), WL = [flat('#fff'), flat('#fff')], WI = new THREE.Group(); for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(arm, WL[i % 2]); m.rotation.z = i / 6 * TAU; W.add(m); if (i % 2) continue; const q = new THREE.Mesh(arm, WL[1]); q.rotation.z = i / 6 * TAU; WI.add(q); } WI.scale.set(-0.55, 0.55, 1); WI.position.z = 0.02; W.add(WI); W.visible = false; W.traverse(m => { m.renderOrder = 5; }); scene.add(W);
export const ride = { b: null }; // 숨결이 실린 구슬(job.js 가 넣고 뺀다)
let last = 0; export function tick(dt) { dt = clamp(E.time - last, 0, 0.1); last = E.time; T.cd = max(0, T.cd - dt); // 맞는 순간의 멈춤에 늦어지지 않게 실제 시간으로 센다
  if (X.visible) { xt = E.time - x0; /* 맞는 순간의 멈춤에도 빛은 흐른다 */ const u = xt / 0.5; if (u >= 1) X.visible = false; else { X.quaternion.copy(cam.quaternion); XL.forEach((g, i) => { const v = clamp((xt - i * 0.07) / 0.08, 0, 1), f = clamp((u - 0.45) / 0.55, 0, 1); g.scale.set(xs * (0.25 + v * 1.15), xs * (1 - f * 0.9) * v, 1); g.userData.a.material.opacity = g.userData.b.material.opacity = v > 0 ? 1 - f * f : 0; }); } }
  if (T.f) { T.age += dt; T.mt -= dt; if (T.f.dead || T.f.rm || T.mt < 0) T.f = null; } M.visible = !!T.f; if (T.f) { const f = T.f, k = T.age < 0.3 ? 2.4 - T.age / 0.3 * 1.4 : 1 + sin(E.time * 9) * 0.06; M.position.set(f.p.x, f.p.y + f.top + 1.35, f.p.z); M.quaternion.copy(cam.quaternion); M.rotateZ(E.time * 1.5); M.scale.setScalar(k * (f.B ? 2.2 : 1.5)); }
  if (B.visible && E.time - bt > 0.06) B.visible = false;
  if (T.orb && (T.ot -= dt) < 0) T.orb = 0; const b = ride.b; if (b && !b.g.visible) ride.b = null; W.visible = !!(T.orb || ride.b); if (W.visible) { if (ride.b) W.position.copy(ride.b.g.position); else W.position.copy(staff()); W.quaternion.copy(cam.quaternion); W.rotateZ(-E.time * 13); WI.rotation.z = E.time * 30; W.scale.setScalar(ride.b ? (ride.b.C.big ? 3 : 2) : 0.95); WL[0].color.set(pet.w.col); WL[1].color.set(Ar.colorOf(Ar.cur(S()).r)); if (ride.b) { const p = W.position; dust(p.x, p.y - 0.12, p.z, 1, 0.5, Math.random() < 0.5 ? pet.w.col : '#ffffff', 0.2); } }
}
export function clear() { Object.assign(T, { cd: 0, f: null, orb: 0 }); ride.b = null; X.visible = M.visible = W.visible = B.visible = false; }
export const warm = () => { const g = new THREE.Group(); for (const o of [X, M, W, B]) { const c = o.clone(); c.visible = true; g.add(c); } return g; };
G.pair = { start, T, clear, style, tick };
