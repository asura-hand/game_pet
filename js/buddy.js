// 별가오리의 넓은 등에 운명의 펫이 함께 타는 모습. 별가오리를 처음 탈 때만 받는다(harbor.js). 만나는 시험은 myth.js 의 TRIAL.starray
import * as THREE from 'three'; import { E, scene } from './engine.js'; import * as Q from './raise.js'; import { freeRig } from './sculpt.js'; import { G, me, pet } from './state.js';
const S = () => G.S;
// ---------- 별가오리의 등 ---------- 운명의 펫이 작아진 모습으로 뒤에 함께 앉는다
let bud = null, load = 0, bk = -1; const drop = () => { if (bud) { scene.remove(bud); freeRig(bud); bud = null; } bk = -1; }, V0 = new THREE.Vector3();
async function call(f) { load = 1; try { const w = Q.read(S(), f), o = await Q.make(w); if (!riding()) freeRig(o); else { bud = o; bk = f; bud.scale.multiplyScalar(Math.min(1, 0.85 / Math.max(0.3, bud.userData.top * bud.scale.x / bud.userData.size))); scene.add(bud); } } catch (e) { console.warn(e); } load = 0; }
const riding = () => me.st === 'ride' && !me.be && pet.w?.id === 'starray' && !!pet.u?.ray;
export function tick(dt) { if (!riding()) { if (bud) drop(); return; } const f = S().form || 0; if (bud && bk !== f) drop(); if (!bud) { if (!load) call(f); return; } const o = pet.o, U = bud.userData; o.updateMatrixWorld(true); V0.copy(pet.u.seat); V0.z -= 0.52; V0.y -= 0.02; o.localToWorld(V0); bud.position.copy(V0); bud.rotation.copy(o.rotation); U.fold = 1; U.wing = 0; U.an.play(Math.abs(me.v) > 14 ? 'idle' : 'sit', { fade: 0.4 }); U.update(E.time, dt); }
