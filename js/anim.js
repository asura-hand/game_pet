// 동작 재생기: 여러 동작을 부드럽게 섞고, 상체만 따로 움직일 수 있다
import { bin } from './state.js';
import * as THREE from 'three';
let META, BIN; const url = n => new URL('../data/' + n, import.meta.url).href;
export async function loadAnim() { if (META) return; const [m, b] = await Promise.all([fetch(url('anim.json')).then(r => r.json()), bin(url('anim.b64.json'))]); BIN = b; META = m; for (const s in m.sets) { const S = m.sets[s], nb = S.bones.length; for (const k in S.clips) { const c = S.clips[k]; c.q = new Int16Array(b, c.off, c.n * nb * 4); c.p = new Int16Array(b, c.off + c.q.byteLength, c.n * 3); } } }
export const clipInfo = (set, k) => META.sets[set].clips[k];
export const restPose = set => META.sets[set];
const K = 1 / 32767, KP = 1 / 8000;
export class Anim {
  // bones: {이름: Bone}, hip: 엉덩이 높이, 기본 자세의 회전은 모두 0
  constructor(set, bones, hip, { pos = 1 } = {}) {
    this.S = META.sets[set]; this.names = this.S.bones.map(b => b[0]); this.n = this.names.length; this.b = this.names.map(k => bones[k] || null); this.hip = hip; this.pk = pos; this.rest = this.b[0].position.clone(); this.Q = new Float32Array(this.n * 4); this.P = new Float32Array(3); this.st = []; this.up = null; this.upW = 0; this.add = {}; this.speed = 1;
    this.mask = this.names.map(k => /^(chest|neck|head|clav|arm|fore|hand)/.test(k) ? 1 : k === 'spine' ? 0.6 : 0);
  }
  cur() { return this.st[this.st.length - 1]; }
  // 하나의 동작. o: fade, speed, at(시작), to(끝), loop, hold(끝 자세 유지), again(같은 동작이라도 다시)
  play(k, o = {}) { const c = this.cur(); if (c && c.key === k && !o.again) { if (o.speed !== undefined) c.speed = o.speed; return c; } const C = this.S.clips[k]; if (!C) { console.warn('동작 없음', k); return c; } const s = { key: k, mix: [[C, 1]], t: o.at || 0, to: o.to || C.dur, loop: o.loop ?? C.loop, speed: o.speed ?? 1, fade: o.fade ?? 0.16, w: this.st.length ? 0 : 1, done: false }; this.st.push(s); if (this.st.length > 4) this.st.shift(); return s; }
  // 빠르기에 따라 걷기, 달리기를 섞는다. list: [[동작, 빠르기, 걸음 배율]]
  loco(list, v, o = {}) { let c = this.cur(); if (!c || c.key !== 'loco') { c = { key: 'loco', mix: [], ph: 0, loop: 1, speed: 1, fade: o.fade ?? 0.18, w: this.st.length ? 0 : 1 }; this.st.push(c); if (this.st.length > 4) this.st.shift(); } let i = 0; while (i < list.length - 2 && v > list[i + 1][1]) i++; const A = list[i], B = list[i + 1] || A, t = A === B ? 0 : Math.max(0, Math.min(1, (v - A[1]) / (B[1] - A[1]))), a = this.S.clips[A[0]], b = this.S.clips[B[0]]; c.mix = [[a, 1 - t], [b, t]]; const va = A[2] || A[1], vb = B[2] || B[1], ra = 1 / a.dur * (va ? Math.max(0.6, v / va) : 1), rb = 1 / b.dur * (vb ? Math.max(0.6, v / vb) : 1); c.rate = ra * (1 - t) + rb * t; return c; }
  upper(k, o = {}) { if (!k) { if (this.up) this.up.out = 1; return; } if (this.up && this.up.key === k && !o.again && !this.up.out) return this.up; const C = this.S.clips[k]; if (!C) return; return this.up = { key: k, mix: [[C, 1]], t: o.at || 0, to: o.to || C.dur, loop: o.loop ?? C.loop, speed: o.speed ?? 1, fade: o.fade ?? 0.12, out: 0, max: o.max ?? 1, full: o.full || 0 }; }
  sample(s, Q, P, w0, first) { // 가중치를 더해 가며 섞기
    for (const [C, w1] of s.mix) { const w = w0 * w1; if (w < 1e-4) continue; const t = s.ph !== undefined ? s.ph * (C.n - 1) : Math.min(C.n - 1, s.t / C.dur * (C.n - 1)), i = Math.min(C.n - 1, t | 0), j = Math.min(C.n - 1, i + 1), f = t - i, q = C.q, n = this.n, a = i * n * 4, b = j * n * 4, wa = w * (1 - f) * K, wb = w * f * K;
      for (let k = 0; k < n; k++) { const o = k * 4, x = q[a + o] * wa + q[b + o] * wb, y = q[a + o + 1] * wa + q[b + o + 1] * wb, z = q[a + o + 2] * wa + q[b + o + 2] * wb, r = q[a + o + 3] * wa + q[b + o + 3] * wb, d = Q[o] * x + Q[o + 1] * y + Q[o + 2] * z + Q[o + 3] * r < 0 ? -1 : 1; Q[o] += x * d; Q[o + 1] += y * d; Q[o + 2] += z * d; Q[o + 3] += r * d; }
      const pa = i * 3, pb = j * 3; for (let k = 0; k < 3; k++) P[k] += (C.p[pa + k] * (1 - f) + C.p[pb + k] * f) * KP * w; } }
  step(s, dt) { if (s.ph !== undefined) { s.ph = (s.ph + dt * s.rate) % 1; return; } s.t += dt * s.speed; if (s.t >= s.to) { if (s.loop) s.t %= s.to; else { s.t = s.to; s.done = true; } } }
  update(dt) {
    dt *= this.speed; const st = this.st; if (!st.length) return; for (const s of st) this.step(s, dt); const top = st[st.length - 1]; top.w = Math.min(1, top.w + dt / Math.max(0.001, top.fade)); if (top.w >= 1 && st.length > 1) st.splice(0, st.length - 1);
    const Q = this.Q.fill(0), P = this.P.fill(0); let rem = 1; for (let i = st.length - 1; i >= 0; i--) { const w = i ? st[i].w * st[i].w * (3 - 2 * st[i].w) * rem : rem; rem -= w; this.sample(st[i], Q, P, w); }
    const u = this.up; if (u) { this.step(u, dt); if (u.done && !u.hold) u.out = 1; this.upW += ((u.out ? -1 : 1) * dt) / u.fade; this.upW = Math.max(0, Math.min(1, this.upW)); if (u.out && this.upW <= 0) this.up = null; else { const U = this.UQ ||= new Float32Array(this.n * 4), UP = this.UP ||= new Float32Array(3); U.fill(0); UP.fill(0); this.sample(u, U, UP, 1); for (let k = 0; k < this.n; k++) { const m = (u.full ? 1 : this.mask[k]) * this.upW * u.max; if (!m) continue; const o = k * 4, d = Q[o] * U[o] + Q[o + 1] * U[o + 1] + Q[o + 2] * U[o + 2] + Q[o + 3] * U[o + 3] < 0 ? -1 : 1; for (let e = 0; e < 4; e++) Q[o + e] = Q[o + e] * (1 - m) + U[o + e] * d * m; } } }
    for (let k = 0; k < this.n; k++) { const b = this.b[k]; if (!b) continue; const o = k * 4; b.quaternion.set(Q[o], Q[o + 1], Q[o + 2], Q[o + 3]).normalize(); const a = this.add[this.names[k]]; if (a) b.quaternion.multiply(a); }
    const r = this.b[0]; r.position.set(this.rest.x + P[0] * this.hip * this.pk, this.rest.y + P[1] * this.hip * this.pk, this.rest.z + P[2] * this.hip * this.pk);
  }
}
