// 눈밭의 발자국: 주인공 둘레 24m 를 256칸 그림에 적고, 땅을 그릴 때 그만큼 눌러 보인다
import * as THREE from 'three'; import { U } from './shape.js'; import { E } from './engine.js';
const M = 256, W = 24, D = new Uint8Array(M * M), tx = new THREE.DataTexture(D, M, M, THREE.RedFormat); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.magFilter = tx.minFilter = THREE.LinearFilter; tx.unpackAlignment = 1; tx.needsUpdate = true; U.trail.value = tx;
const L = []; let dirty = 0; const MAXP = 150;
function stamp(p, sign) { const [x, z, a, w, l, k] = p, r = Math.ceil(l * 1.7 / W * M) + 1, ci = Math.floor(x / W * M), cj = Math.floor(z / W * M), c = Math.cos(a), s = Math.sin(a); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const X = (ci + i + 0.5) / M * W - x, Z = (cj + j + 0.5) / M * W - z, u = (X * c - Z * s) / w, v = (X * s + Z * c) / l, q = Math.sqrt(u * u + v * v), o = (((cj + j) % M + M) % M) * M + ((ci + i) % M + M) % M; if (q > 1.7) continue; if (sign < 0) D[o] = 0; else { const h = q < 1 ? 118 + 118 * k * (1 - q * q * 0.35) : 118 - 44 * Math.sin((q - 1) / 0.7 * Math.PI); D[o] = q < 1 ? Math.max(D[o], h) : D[o] < 119 ? Math.max(1, Math.round(h)) : D[o]; } } dirty = 1; }
// 118 이 평평한 곳, 그보다 크면 눌린 자리, 작으면 가장자리로 밀려 올라온 눈
export function print(x, z, ry, w = 0.11, l = 0.17, k = 1) { const p = [x, z, ry, w, l, k]; L.push(p); stamp(p, 1); if (L.length > MAXP) stamp(L.shift(), -1); }
const foot = { h: -1 }, pw = { x: 0, z: 0, n: 0 };
export function step(me, side) { if (E.q === 'low') return; const s = side ? 0.13 : -0.13; print(me.p.x + Math.cos(me.ry) * s, me.p.z - Math.sin(me.ry) * s, me.ry); }
export function tickSnow(me, pet, onSnow) {
  U.trailC.value.set(me.p.x, me.p.z); for (let i = L.length - 1; i >= 0; i--) if (Math.max(Math.abs(L[i][0] - me.p.x), Math.abs(L[i][1] - me.p.z)) > W / 2 - 0.7) { stamp(L[i], -1); L.splice(i, 1); }
  if (pet.u && pet.o?.visible !== false && E.q !== 'low' && onSnow(pet.p)) { const d = Math.hypot(pet.p.x - pw.x, pet.p.z - pw.z), r = Math.max(0.09, Math.min(0.5, (pet.u.top || 1) * (pet.k || 1) * 0.085)); if (d > r * 4.2) { if (d < 3) { const a = Math.atan2(pet.p.x - pw.x, pet.p.z - pw.z), s = (pw.n++ & 1 ? 1 : -1) * r * 1.5; print(pet.p.x + Math.cos(a) * s, pet.p.z - Math.sin(a) * s, a, r, r * 1.15, 1); } pw.x = pet.p.x; pw.z = pet.p.z; } }
  if (dirty) { tx.needsUpdate = true; dirty = 0; }
}
