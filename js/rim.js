// 큰 상대가 맞았을 때: 온몸을 하얗게 바꾸지 않고 가장자리만 잠깐 밝힌다. 1초에 두 번을 넘지 않는다
//  hit(foe) 맞는 순간 / step(foe) 매 장면. 우두머리와 키 큰 몬스터만(작은 몬스터의 짧은 번쩍임은 그대로)
import * as THREE from 'three'; import { E } from './engine.js';
const GAP = 0.6, LAST = 0.34, VS = `#include <common>
#include <skinning_pars_vertex>
varying float f; void main(){ vec3 objectNormal = normal, transformed = position;
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
vec3 n = normalize(normalMatrix * objectNormal); vec4 m = modelViewMatrix * vec4(transformed + normalize(objectNormal) * .012, 1.); f = 1. - abs(dot(n, normalize(-m.xyz))); gl_Position = projectionMatrix * m; }`, FS = 'varying float f; uniform float k; void main(){ gl_FragColor = vec4(1., .9, .72, smoothstep(.5, 1., f) * k); }';
export const big = f => !!f.B || f.k === 'giant' || f.k === 'myth' || f.top > 2.3;
function make(f) { const M = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: VS, fragmentShader: FS }), L = (f.ms || []).map(q => q[0]).filter(m => m.isSkinnedMesh && m.name !== 'edge' && !m.geometry.isInstancedBufferGeometry && m.parent).sort((a, b) => b.geometry.attributes.position.count - a.geometry.attributes.position.count).slice(0, 5); f.rim = { M, t: -9, s: E.time, L: L.map(m => { const q = new THREE.SkinnedMesh(m.geometry, M); q.position.copy(m.position); q.quaternion.copy(m.quaternion); q.scale.copy(m.scale); q.bind(m.skeleton, m.bindMatrix); q.frustumCulled = false; m.parent.add(q); return q; }) }; }
export function hit(f) { if (!f.rim) make(f); if (E.time - f.rim.t >= GAP) { f.rim.t = E.time; f.rim.n = (f.rim.n || 0) + 1; } }
export function step(f) { if (!f.rim) make(f); const r = f.rim, u = (E.time - r.t) / LAST, k = u < 1 ? Math.min(1, u * 6) * (1 - u) * 0.62 : 0; r.M.uniforms.k.value = k; const on = k > 0 || E.time - r.s < 0.2; /* 나타날 때 한 번 그려 두어 처음 맞을 때 멈칫하지 않게 */ if (on !== r.on) { r.on = on; for (const m of r.L) m.visible = on; } }
