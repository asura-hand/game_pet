// 밤의 불빛: 등불과 창문에서 번지는 빛, 숲의 반딧불. 가까운 것 몇 개만 골라 쓴다
import * as THREE from 'three'; import { U } from './shape.js'; import { E, scene, cam } from './engine.js';
const HN = 28, FN = 90, N = HN + FN, P = new Float32Array(N * 4), C = new Float32Array(N * 4), pA = new THREE.InstancedBufferAttribute(P, 4), cA = new THREE.InstancedBufferAttribute(C, 4);
const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('a', pA); g.setAttribute('b', cA); g.instanceCount = N;
let s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = HN; i < N; i++) { P.set([R(), R(), R(), R()], i * 4); C.set([0.55 + R() * 0.45, 1, 0.22, -1 - R()], i * 4); } // 반딧불은 b.w 가 음수
const u = { t: U.time, n: U.night, c: { value: new THREE.Vector3() }, gy: { value: 0 }, ff: { value: 1 } };
const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: `attribute vec4 a; attribute vec4 b; uniform float t; uniform float n; uniform vec3 c; uniform float gy; uniform float ff; varying vec2 v; varying vec3 k; varying float f;
void main(){ v = position.xy; f = step(b.w, 0.); vec3 w = a.xyz; float sz = b.w, on = 1.; k = b.rgb;
 if (f > .5) { float h = a.w * 40.; vec3 q = vec3(a.x, 0., a.z) * 46. + vec3(sin(t * .23 + h) * 3. + sin(t * .61 + h * 2.) * .9, 0., cos(t * .19 + h * 1.7) * 3. + sin(t * .53 + h) * .8); q.xz = mod(q.xz - c.xz, 46.) - 23. + c.xz; w = vec3(q.x, gy + .35 + a.y * 2.6 + sin(t * .7 + h) * .35, q.z); float bl = pow(.5 + .5 * sin(t * (1.1 + a.w) + h * 3.), 2.5); on = bl * ff * smoothstep(23., 17., length(q.xz - c.xz)); sz = .26; }
 else on *= .93 + .07 * sin(t * 7. + a.x * 3.);
 vec4 mv = viewMatrix * vec4(w, 1.); on *= f > .5 ? 1. : smoothstep(1.2, 5., -mv.z) * smoothstep(150., 90., -mv.z); k *= on * n; mv.xy += position.xy * sz * step(.004, on * n); mv.z += f > .5 ? 0. : .5; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `varying vec2 v; varying vec3 k; varying float f; void main(){ float r = length(v); if (r > 1.) discard; float e = 1. - r, q = f > .5 ? e * e * .7 + smoothstep(.24, .1, r) * 2.4 : e * e * e * .62 + pow(e, 9.) * .9; gl_FragColor = vec4(k * q, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 4; scene.add(mesh);
let T = 0, L = []; const V = new THREE.Vector3(), W = new THREE.Vector3();
const live = o => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === scene) return true; } return false; };
// wet: 비가 오면 반딧불은 숨는다. spots: [모형, 그 안의 자리, 크기, 세기]. 0.4초마다 가까운 것을 다시 고른다
export function tickGlow(dt, me, fires, land, ground, wet) {
  mesh.visible = U.night.value > 0.02; if (!mesh.visible) { for (const l of U.lamp.value) l.w = 0; return; } u.c.value.copy(me); u.gy.value = ground; u.ff.value = land === 4 || wet ? 0 : (E.q === 'low' ? 0.6 : 1) * Math.max(0, 1 - (E.dark || 0) * 6); g.instanceCount = E.q === 'low' ? HN + 36 : N; if ((T -= dt) > 0) return; T = 0.4;
  L = []; const all = U.spots; for (let i = all.length - 1; i >= 0; i--) { const q = all[i], o = q[0].deref(); if (!o) { all.splice(i, 1); continue; } if (!live(o)) continue; o.updateWorldMatrix(true, false); V.copy(q[1]).applyMatrix4(o.matrixWorld); const d = V.distanceToSquared(me); if (d < 19000) L.push([d, V.x, V.y, V.z, q[2], q[3]]); } for (const f of fires || []) { if (f.off) continue; const d = (f.x - me.x) ** 2 + (f.z - me.z) ** 2; if (d < 12000) L.push([d, f.x, f.y + 0.8, f.z, 3.2, 1.2]); } L.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < HN; i++) { const l = L[i]; if (l) { P.set([l[1], l[2], l[3], 0], i * 4); C.set([1.15 * l[5], 0.62 * l[5], 0.24 * l[5], l[4]], i * 4); } else C[i * 4 + 3] = 0; } pA.needsUpdate = cA.needsUpdate = true; U.lamp.value.forEach((q, i) => { const l = L[i]; if (l && l[0] < 5000) q.set(l[1], l[2], l[3], l[5]); else q.w = 0; });
}
