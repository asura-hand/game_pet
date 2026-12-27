// 첫 화면: 노을 하늘을 나는 두 용. 저장이 있으면 앞에 그 저장의 지금 펫이 거대한 용의 그림자를 드리우고 서 있다
//  tick(dt, t, slots, on) 첫 화면에 있는 동안 main.js 가 부른다. on 이 0 이면 숨는다(인물 고르기) / close() 놀이를 시작할 때 치운다
//  용 둘은 시작 장면이 준비해 둔 것을 빌려 쓴다(opening.js). 그래서 새로 받는 것이 없다
import * as THREE from 'three'; import { E, cam, scene, compile, damp } from './engine.js'; import { heightAt } from './land.js'; import * as Op from './opening.js'; import * as Q from './raise.js'; import * as Shade from './shade.js'; import { freeRig } from './sculpt.js'; import { prep, petKeys } from './baked.js';
const { sin, cos, max, min, PI } = Math, V = () => new THREE.Vector3(), A = 5.02, X = 6.4, Z = 180.6, fx = sin(A), fz = cos(A), eye = V(), look = V(); let P = null, busy = '', sh = null, k = 0, tm = 0;
const at = (f, s, h, v = V()) => { const x = X + fx * f - fz * s, z = Z + fz * f + fx * s; return v.set(x, (h === undefined ? heightAt(x, z) : h), z); };
export const HOUR = 266; const newest = L => L.filter(Boolean).sort((a, b) => (b.t || 0) - (a.t || 0))[0];
// 마지막에 논 저장의 지금 펫
async function bring(S) { const p = S.pets?.[S.out], key = S.nick + '|' + (p ? 'p' + S.out + p.l : 'f' + S.form) + '|' + S.lvl; if (busy === key) return; busy = key; try { const w = Q.read(S), u = (w.p ? w.p.w : S.wear0) || {}; await prep(petKeys(w.mid)); const o = Q.wearOn(Q.build(w, 1), { hat: u.hat, neck: u.neck, back: u.back, fx: u.aura || null }); if (off || busy !== key) return freeRig(o); drop(); const U = o.userData; U.fold = 1; U.an.play(w.age > 1 ? 'idle' : 'sit', { fade: 0.01 }); const q = min(1, 2.3 / max(0.1, U.top)); o.scale.multiplyScalar(q); P = { o, top: U.top * q }; const g = at(0, 0); o.position.copy(g); o.rotation.y = A + PI - 0.42; await compile(o); if (off) return; scene.add(o); k = 0; } catch (e) { console.warn(e); } }
const drop = () => { if (P) { scene.remove(P.o); freeRig(P.o); P = null; } };
// 펫 뒤 노을 하늘에 서는 거대한 용의 그림자. 화면 크기에 맞춘다
function lay() { if (!sh) { sh = Shade.shade(1, { soft: 0.22, color: '#2a1236' }); sh.renderOrder = 1; scene.add(sh); } const p = innerHeight > innerWidth, F = 4.5 + P.top * 2, v = 2 * Math.tan(cam.fov * PI / 360) * (eye.distanceTo(at(0, 0)) + F), s = min(v * 0.66, v * cam.aspect * 1.12), w = at(F, s * (p ? 0.02 : 0.1), heightAt(X, Z) + s * (p ? 0.54 : 0.42)); sh.scale.setScalar(s); sh.position.copy(w); sh.rotation.set(0, A + PI, 0); } // 화면에 온전히 들어오는 크기
export function tick(dt, t, slots, on) { if (off) return; const K = Op.parts(), S = newest(slots || []); if (!S && P) { drop(); busy = ''; } if (S && (tm -= dt) < 0) { tm = 1; bring(S); }
  if (K && !Op.state.on) { K.g.visible = !!on; if (on) { for (const q of [K.bk, K.deck, K.dark, K.low]) q.visible = false; fly(K, max(dt, 1e-3), t); } }
  if (P) { P.o.visible = !!on; if (on) P.o.userData.update(t, dt); } const s = on && P && Shade.ready(); if (s) { lay(); k = damp(k, 0.62, 1.2, dt); sh.userData.k(k); } if (sh) sh.visible = !!s; }
// 두 용: 앞뒤로 엇갈리며 크게 돈다
function fly(K, dt, t) { [[K.my, 0, 1], [K.wh, 1.25, -1]].forEach(([o, p, q]) => { const u = t * 0.2 + p, W = innerWidth > innerHeight, w = at(56 + 15 * cos(u) + q * 3, (W ? -20 : -3) + (W ? 24 : 15) * sin(u) + q * 4, 0); o.visible = true; Op.put(o, w.x, heightAt(X, Z) + (W ? 8.5 : 5.6) + 2.8 * sin(u * 1.7 + p) + q * 1.6, w.z, undefined, dt); o.userData.mood = 'sharp'; o.userData.update(t, dt); Op.sit(o); }); K.rd.userData.update(dt); K.si.userData.update(dt); K.fire.step(dt); K.fog.step(dt); K.fire.m.visible = false; }
// 세로는 가운데, 가로는 오른쪽에 펫이 온다(왼쪽은 제목, 아래는 저장 칸)
export function camera(t) { const W = innerWidth, H = innerHeight, p = H > W, h = heightAt(X, Z), a = sin(t * 0.11) * 0.45, T = P ? P.top : 1, D = p ? 3.3 + T * 2.6 : 3.4 + T * 2.3; at(-D, a, h + 0.5 + T * 0.5, eye); eye.y = max(eye.y, heightAt(eye.x, eye.z) + 0.45); at(0, 0, h + T * 0.5, look); cam.position.copy(eye); cam.lookAt(look); cam.setViewOffset(W, H, p ? 0 : -W * 0.17, H * (p ? 0.05 : 0.06), W, H); }
let off = 0; export function close() { off = 1; drop(); busy = ''; const K = Op.parts(); if (K && !Op.state.on) K.g.visible = false; if (sh) { sh.visible = false; k = 0; } }
export const state = () => ({ pet: P, sh });
