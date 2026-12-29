// 풀 눌림 지도: 주인공 둘레 32m 를 0.5m 칸 64 x 64 로 나누어, 칸마다 풀이 어느 쪽으로 얼마나 누웠는지 기억한다
//  - 누가 지나가면 그 칸을 바깥으로 민다. 손을 떼면 용수철처럼 두세 번 흔들리며 일어선다
//  - 칸 번호는 땅의 자리에서 바로 나온다(64칸마다 되풀이). 그래서 걸어도 지도를 옮길 필요가 없다
import * as THREE from 'three';
const N = 64, S = 0.5, MAX = 1.2, X = new Float32Array(N * N), Z = new Float32Array(N * N), VX = new Float32Array(N * N), VZ = new Float32Array(N * N), D = new Uint8Array(N * N * 4).fill(128), waves = []; let awake = 0;
export const SPAN = N * S, tex = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
const each = (x, z, r, f) => { const a = Math.floor((x - r) / S), b = Math.floor((x + r) / S), c = Math.floor((z - r) / S), d = Math.floor((z + r) / S); for (let k = c; k <= d; k++) for (let i = a; i <= b; i++) { const dx = (i + 0.5) * S - x, dz = (k + 0.5) * S - z, l = Math.hypot(dx, dz); if (l < r) f((k & N - 1) * N + (i & N - 1), dx, dz, l); } };
// 지나가는 것: x z 자리, r 너비, vx vz 빠르기, k 세기(0~1)
export function press(dt, x, z, r, vx, vz, k = 1) { awake = 3; const v = Math.hypot(vx, vz) || 1, e = 1 - Math.exp(-dt * 20), m = Math.min(1, v / 5); each(x, z, r, (j, dx, dz, l) => { const q = l || 1, w = k * Math.min(1, 1.55 * (1 - l / r)), ux = dx / q + vx / v * 0.45 * m, uz = dz / q + vz / v * 0.45 * m, u = Math.hypot(ux, uz) || 1, tx = ux / u * w * 1.1, tz = uz / u * w * 1.1; if (tx * tx + tz * tz > (X[j] * ux + Z[j] * uz) / u * Math.abs((X[j] * ux + Z[j] * uz) / u)) { X[j] += (tx - X[j]) * e; Z[j] += (tz - Z[j]) * e; VX[j] *= 1 - e; VZ[j] *= 1 - e; } }); }
// 착지: 둥글게 퍼지는 물결
export const wave = (x, z, R = 3, k = 1) => { if (waves.length < 6) waves.push({ x, z, R, k, t: 0 }); };
export function tick(dt) { for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.t += dt / 0.42; if (w.t >= 1) { waves.splice(i, 1); continue; } awake = 3; const q = w.R * (1 - (1 - w.t) ** 2); each(w.x, w.z, w.R + 0.6, (j, dx, dz, l) => { const h = Math.max(0, 1 - Math.abs(l - q) / 0.8) * w.k * (1 - w.t * 0.7); VX[j] += dx / (l || 1) * h * 60 * dt; VZ[j] += dz / (l || 1) * h * 60 * dt; }); }
  if (awake <= 0) return; awake -= dt; const n = dt > 0.02 ? 2 : 1, h = Math.min(dt, 0.06) / n; for (let s = 0; s < n; s++) for (let j = 0; j < N * N; j++) { VX[j] += (-X[j] * 17 - VX[j] * 2.7) * h; VZ[j] += (-Z[j] * 17 - VZ[j] * 2.7) * h; X[j] += VX[j] * h; Z[j] += VZ[j] * h; }
  for (let j = 0; j < N * N; j++) { D[j * 4] = 128 + Math.max(-127, Math.min(127, X[j] / MAX * 127)); D[j * 4 + 1] = 128 + Math.max(-127, Math.min(127, Z[j] / MAX * 127)); } tex.needsUpdate = true; }
