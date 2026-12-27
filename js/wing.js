// 날개. 어깨, 팔꿈치, 손목, 손가락 넷이 따로 움직이는 뼈대에 막이나 깃을 입힌다
//  makeWing(모양, 왼쪽 -1 오른쪽 1, 뼈 색) 한 짝, flap(날개들, U, 시각, dt) 매 순간의 움직임. beast.js 가 부른다
//  한 번의 날갯짓: 활짝 펴서 힘껏 내려친다(끝이 공기에 밀려 위로 휜다) → 팔꿈치와 손목을 접어 빠르게 올린다(끝이 늦게 따라온다) → 다시 편다
import * as THREE from 'three';
import { Shape, film, mixc, U as SU } from './shape.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { sin, cos, PI, min, max, abs, floor, atan2, hypot } = Math, ss = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, lp = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => a.map((v, i) => lp(v, b[i], t));
// 카메라와 주인공 사이로 들어온 날개는 점점이 비친다. 타고 날 때 앞이 가리지 않게
const SEE = ' { float fl = length(uFoc), k = length(vViewPosition) / fl, ig = fract(52.9829 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711, .00584)))); float ft = dot(-vViewPosition, uFoc) / (fl * fl), side = length(-vViewPosition - uFoc * ft) / max(.001, ft * fl), h = max(1. - smoothstep(.4, .72, k), (1. - smoothstep(.1, .4, side)) * (1. - smoothstep(.72, .92, ft))); if (ig > 1.01 - .74 * h) discard; }', mat = (key, o) => film(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { ...o, key, uni: { uFoc: SU.foc }, fhead: 'uniform vec3 uFoc;', surf: SEE });
export const skinM = mat('wingskin', { rim: 0.55, back: 1.0 }), quillM = mat('wingquill', { rim: 0.5, back: 0.45 });
// ---------- 뼈대 ---------- x 바깥, y 위, z 앞. 크기 1 기준. 0 몸, 1 위팔, 2 아래팔, 3 손, 4~7 손가락, 8~11 손가락 끝
const BAT = { E: [0.6, 0.12, -0.26], W: [1.28, 0.2, 0.14], F: [[2.8, 0.1, -0.3], [2.5, 0.02, -1.08], [1.86, -0.04, -1.55], [1.12, -0.08, -1.62]], H: [0.08, -0.12, -1.3] };
const BIRD = { E: [0.42, 0.1, -0.22], W: [0.98, 0.16, 0.12], F: [[2.55, 0.12, -0.42], [2.2, 0.06, -0.95], [1.66, 0.0, -1.22], [1.1, -0.03, -1.22]], H: [0.06, -0.08, -1.0] };
const ang = (x, z) => atan2(-z, x), bow = (a, b, k, h) => { const p = mix3(a, b, k); p[1] += h * 4 * k * (1 - k); p[2] += h * 2.4 * k * (1 - k); return p; };
class Skin { // 꼭짓점마다 뼈 무게를 함께 적는다
  constructor(s) { Object.assign(this, { s, p: [], n: [], c: [], i: [], w: [], C: new THREE.Color() }); }
  v(p, n, col, w) { const l = Object.entries(w).filter(q => q[1] > 0.001).sort((a, b) => b[1] - a[1]).slice(0, 4), t = l.reduce((a, q) => a + q[1], 0), s = this.s; this.p.push(p[0] * s, p[1], p[2]); this.n.push(n[0] * s, n[1], n[2]); this.C.set(col); this.c.push(this.C.r, this.C.g, this.C.b); for (let k = 0; k < 4; k++) { this.i.push(l[k] ? +l[k][0] : 0); this.w.push(l[k] ? l[k][1] / t : 0); } }
  // 휜 면: P(a,b) 자리, W(a,b) 무게, K(a,b) 색
  sheet(P, W, K, na, nb) { const e = 0.004, q = (a, b) => { const p = P(a, b), x = P(min(1, a + e), b), x0 = P(max(0, a - e), b), y = P(a, min(1, b + e)), y0 = P(a, max(0, b - e)), n = V(x[0] - x0[0], x[1] - x0[1], x[2] - x0[2]).cross(V(y[0] - y0[0], y[1] - y0[1], y[2] - y0[2])).normalize(); if (!(n.lengthSq() > 0.5)) n.set(0, 1, 0); if (n.y < 0) n.negate(); return [p, n.toArray(), K(a, b), W(a, b)]; }, G = []; for (let i = 0; i <= na; i++) G.push(Array.from({ length: nb + 1 }, (_, j) => q(i / na, j / nb))); for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) this.v(...G[a][b]); }
  shape(f, W) { for (let k = 0; k < f.p.length; k += 3) { const p = [f.p[k], f.p[k + 1], f.p[k + 2]], w = W(p); this.p.push(p[0] * this.s, p[1], p[2]); this.n.push(f.n[k] * this.s, f.n[k + 1], f.n[k + 2]); this.c.push(f.c[k], f.c[k + 1], f.c[k + 2]); const l = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), t = l.reduce((a, q) => a + q[1], 0); for (let j = 0; j < 4; j++) { this.i.push(l[j] ? +l[j][0] : 0); this.w.push(l[j] ? l[j][1] / t : 0); } } }
  geo() { const g = new THREE.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); F('position', this.p, 3); F('normal', this.n, 3); F('color', this.c, 3); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.i, 4)); F('skinWeight', this.w, 4); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.5; return g; }
}
const add = (...l) => { const o = {}; for (const [w, k] of l) for (const b in w) o[b] = (o[b] || 0) + w[b] * k; return o; }, fw = (i, k) => { const t = ss(0.3, 0.72, k); return { [4 + i]: 1 - t, [8 + i]: t }; };
const GEO = {}; // 같은 모양은 한 번만 빚는다
export function makeWing(W, s, bone) {
  const D = W.t === 'feather' ? BIRD : BAT, key = [W.t, ...W.c, bone, s].join(), g = GEO[key] ||= (W.t === 'feather' ? feathers : web)(new Skin(s), D, W.c, bone).geo();
  const B = Array.from({ length: 12 }, () => new THREE.Bone()), at = (b, p, q = [0, 0, 0]) => b.position.set((p[0] - q[0]) * s, p[1] - q[1], p[2] - q[2]); B[0].add(B[1]); B[1].add(B[2]); B[2].add(B[3]); at(B[2], D.E); at(B[3], D.W, D.E); D.F.forEach((f, i) => { const m = bow(D.W, f, 0.5, 0.05); B[3].add(B[4 + i]); B[4 + i].add(B[8 + i]); at(B[8 + i], m, D.W); }); for (const b of [1, 2, 3]) B[b].rotation.order = 'YZX';
  const o = new THREE.Group(), m = new THREE.SkinnedMesh(g, W.t === 'feather' ? quillM : skinM); o.add(B[0], m); o.updateMatrixWorld(true); m.bind(new THREE.Skeleton(B), new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; o.userData = { s, B, D, wk: W.k || 1, bird: W.t === 'feather', len: hypot(D.F[0][0], D.F[0][2]) }; return o;
}
// ---------- 가죽 날개 ----------
function web(K, D, c, bone) {
  const [c0, c1] = c, cm = c[2] || mixc(c0, c1, 0.5), S = [0, 0, 0], fin = (i, k) => bow(D.W, D.F[i], k, 0.05), tint = (e, r) => { const t = ss(0.15, 1, e); return mixc(t < 0.6 ? mixc(c1, cm, t / 0.6) : mixc(cm, c0, (t - 0.6) / 0.4), c1, r); };
  for (let i = 0; i < 3; i++) { const cut = (t, k) => k * (1 - 0.2 * sin(t * PI) * k * k); K.sheet((t, k) => { const q = cut(t, k), p = mix3(fin(i, q), fin(i + 1, q), t); p[1] -= sin(t * PI) * k * 0.1; return p; }, (t, k) => add([fw(i, cut(t, k)), 1 - t], [fw(i + 1, cut(t, k)), t]), (t, k) => tint(k, 0.35 * (1 - ss(0, 0.16, min(t, 1 - t)))), 6, 7); }
  // 팔과 몸 사이의 넓은 막. 두 번 오목하게 들어간다
  const L = u => u < 0.46 ? mix3(S, D.E, u / 0.46) : mix3(D.E, D.W, (u - 0.46) / 0.54), Lw = u => u < 0.46 ? add([{ 1: 1 }, 1 - ss(0.36, 0.46, u) * 0.5], [{ 2: 1 }, ss(0.36, 0.46, u) * 0.5]) : add([{ 1: 1 }, (1 - ss(0.46, 0.56, u)) * 0.5], [{ 2: 1 }, 1 - (1 - ss(0.46, 0.56, u)) * 0.5]);
  K.sheet((u, v) => { const T = mix3(D.H, D.F[3], u), q = v * (1 - 0.15 * abs(sin(u * PI * 2)) * v * v), p = mix3(L(u), T, q), f = fin(3, v), l = mix3(D.W, D.F[3], v); for (let k = 0; k < 3; k++) p[k] += (f[k] - l[k]) * u; p[1] -= sin(u * PI) * sin(v * PI * 0.5) * 0.14; return p; }, (u, v) => { const k = u ** 3; return add([Lw(u), (1 - v) * (1 - k)], [{ 0: 1 }, v * (1 - u) * (1 - k)], [{ 11: 1 }, v * u * (1 - k)], [fw(3, v), k]); }, (u, v) => tint(v * 0.9, 0.2 * (1 - ss(0, 0.1, 1 - u))), 9, 7);
  const f = (pts, w0, w1, col, wf) => { const q = new Shape(); q.loft(pts.map((p, i) => ({ x: p[0], y: p[1], z: p[2], w: lp(w0, w1, i / (pts.length - 1)), h: lp(w0, w1, i / (pts.length - 1)) })), 7, col, { up: [0.1, 0.2, 1] }); K.shape(q, wf); }, near = (a, b) => p => { const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.lengthSq(); return V(p[0] - a[0], p[1] - a[1], p[2] - a[2]).dot(d) / l; };
  const n1 = near(S, D.E), n2 = near(D.E, D.W); f([[-0.12, -0.06, 0], mix3(S, D.E, 0.4), D.E], 0.24, 0.145, bone, p => { const t = ss(0.8, 1.1, n1(p)); return add([{ 1: 1 }, 1 - t * 0.5], [{ 2: 1 }, t * 0.5]); }); f([D.E, mix3(D.E, D.W, 0.5), D.W], 0.15, 0.11, bone, p => { const t = 1 - ss(-0.1, 0.2, n2(p)); return add([{ 1: 1 }, t * 0.5], [{ 2: 1 }, 1 - t * 0.5]); });
  for (let i = 0; i < 4; i++) { const n = near(D.W, D.F[i]); f([0, 0.25, 0.5, 0.75, 1].map(k => { const p = fin(i, k); p[1] += 0.012; return p; }), [0.1, 0.085, 0.08, 0.075][i], 0.016, k => mixc(bone, c1, 0.25), p => fw(i, n(p))); }
  const q = new Shape(); q.loft([[0, 0, 0, 0.1], [0.05, 0.1, 0.1, 0.07], [0.04, 0.17, 0.22, 0.008]].map(([x, y, z, w]) => ({ x: D.W[0] + x, y: D.W[1] + y, z: D.W[2] + z, w, h: w })), 7, i => i ? '#fff3dc' : '#e8d8b8', { up: [1, 0, 0] }); q.ball(0.075, bone, bone, { x: D.W[0], y: D.W[1], z: D.W[2] }).ball(0.085, bone, bone, { x: D.E[0], y: D.E[1], z: D.E[2] }); K.shape(q, p => p[0] < 0.9 ? { 1: 0.5, 2: 0.5 } : { 3: 1 }); return K;
}
// ---------- 깃 날개 ---------- 첫째 줄은 긴 날개깃, 그 위에 짧은 덮깃을 겹겹이
function feathers(K, D, c, bone) {
  const [c0, c1] = c, c2 = c[2] || c1, S = [0, 0, 0], one = (o, dir, len, w, up, a, b, W) => { const d = V(...dir).normalize(), x = V(0, 1, 0).cross(d).normalize(); K.sheet((t, k) => { const r = (0.32 + 0.68 * ss(0, 0.35, k)) * (k > 0.78 ? Math.sqrt(max(0.0025, 1 - ((k - 0.78) / 0.22) ** 2)) : 1), q = (t - 0.5) * w * r, l = k * len; return [o[0] + d.x * l + x.x * q, o[1] + up + d.y * l - k * k * len * 0.05 - (t - 0.5) ** 2 * w * 0.35 - q * 0.12, o[2] + d.z * l + x.z * q]; }, (t, k) => W(k), (t, k) => mixc(mixc(a, b, ss(0.42, 1, k)), '#ffffff', abs(t - 0.5) < 0.1 ? 0.12 : 0), 4, 5); };
  const hand = t => mix3(D.W, [D.W[0] + 0.42, D.W[1] + 0.02, D.W[2] - 0.06], t), fan = t => { const q = min(2.999, t * 3), i = floor(q), f = q - i; return { d: mix3(D.F[i], D.F[i + 1], f).map((v, k) => v - D.W[k]), w: k => add([fw(i, k), 1 - f], [fw(i + 1, k), f]) }; }, arm = u => u < 0.4 ? mix3(S, D.E, u / 0.4) : mix3(D.E, D.W, (u - 0.4) / 0.6), aw = u => u < 0.4 ? { 1: 1 } : { 2: 1 };
  for (const [n, k0, w, up, a, b] of [[10, 1, 0.3, 0, c1, c2], [9, 0.6, 0.27, 0.035, mixc(c0, c1, 0.6), c1], [8, 0.34, 0.24, 0.065, c0, mixc(c0, c1, 0.35)]]) for (let i = n - 1; i >= 0; i--) { const t = i / (n - 1), f = fan(t), l = hypot(...f.d) * k0 * (1 - 0.06 * t); one(hand(1 - t), f.d, l, w, up + i * 0.003, a, b, f.w); }
  for (const [n, k0, w, up, a, b] of [[10, 1.12, 0.3, -0.012, c1, c2], [9, 0.72, 0.28, 0.028, mixc(c0, c1, 0.6), c1], [9, 0.42, 0.26, 0.06, c0, mixc(c0, c1, 0.35)]]) for (let i = 0; i < n; i++) { const u = i / (n - 1), o = arm(u * 0.98), q = ss(0.75, 1, u); one(o, [lp(-0.04, 0.12, u), -0.04, -1], k0 * lp(0.92, 1.06, u), w, up + i * 0.003, a, b, k => add([aw(u), 1 - q * k], [{ 7: 1 }, q * k * 0.7], [{ 0: 1 }, k * 0.25 * (1 - u)])); }
  const q = new Shape(), r = (p, w) => ({ x: p[0], y: p[1], z: p[2], w, h: w * 0.8 }); q.loft([r([-0.1, -0.05, 0], 0.22), r(mix3(S, D.E, 0.5), 0.19), r(D.E, 0.17)], 9, c0, { up: [0, 0, 1] }); K.shape(q, p => ({ 1: 1 })); const q2 = new Shape(); q2.loft([r(D.E, 0.17), r(mix3(D.E, D.W, 0.5), 0.15), r(D.W, 0.14)], 9, c0, { up: [0, 0, 1] }); K.shape(q2, p => ({ 2: 1 })); const q3 = new Shape(); q3.loft([r(D.W, 0.14), r(hand(0.6), 0.1), r(hand(1.15), 0.03)], 9, c0, { up: [0, 0, 1] }); K.shape(q3, p => ({ 3: 1 })); return K;
}
// ---------- 움직임 ----------
const dirs = D => { const y = (a, b) => ang(b[0] - a[0], b[2] - a[2]); return { h: y([0, 0, 0], D.E), f: y(D.E, D.W), g: D.F.map(q => y(D.W, q)) }; };
const FOLD = { h: ang(0.42, -0.5), f: ang(0.1, 0.72), g: [ang(0.16, -1), ang(0.1, -1), ang(0.04, -1), ang(0, -1)] };
// U.wing 힘(0 펴고만 있기, 0.35 미끄러지기, 1 제자리 날기, 1.5 솟구치기), U.fold 접기 0~1. U.beat 은 내려칠 때마다 1씩 는다(소리)
export function flap(wings, U, time, dt, G) {
  const w0 = wings[0].userData, f = U.fold, e = U.wing, Z = U.fl ||= { p: Math.random(), a: 0, g: 0, t: 3, span: 0 }; dt = min(dt, 0.1);
  if ((Z.n = (Z.n || 0) - 1) < 0) { Z.n = 40; Z.span = w0.len * wings[0].getWorldScale(V()).x; if (f < 0.1) U.span = Z.span; }
  // 미끄러질 때는 펴고 버티다가 가끔 두세 번 친다
  const gl = 1 - ss(0.4, 0.85, e); if ((Z.t -= dt) < 0) Z.t = 4 + Math.random() * 3; const amp = e < 0.05 ? 0 : lp(ss(0.05, 0.8, e) * 0.35 + 0.65, Z.t < 1.6 ? 0.55 : 0.07, gl) * min(1.15, 0.75 + e * 0.3); Z.a += (amp - Z.a) * min(1, dt * 4); const A = Z.a * (1 - f);
  const hz = min(4.2, max(0.62, 3 / Math.sqrt(max(0.4, Z.span)))) * lp(0.8, 1.12, ss(0.3, 1.5, e)), o = Z.p; Z.p = (Z.p + hz * dt) % 1; if (Z.p < o && A > 0.3) U.beat = (U.beat || 0) + 1;
  const DN = 0.56, p = Z.p, dn = p < DN, u = dn ? p / DN : (p - DN) / (1 - DN), hi = lp(0.95, 0.66, ss(5, 13, Z.span)), lo = -0.62, el = dn ? lp(hi, lo, (1 - cos(u * PI)) / 2) : lp(lo, hi, (1 - cos(u * PI)) / 2), sp = sin(u * PI) * (dn ? -1 : 1.15); // el 어깨 높이, sp 움직이는 빠르기(내려칠 때 -)
  const up = dn ? 0 : sin(u * PI) ** 1.2, late = dn ? -sin(min(1, u * 1.25) * PI) : sin(max(0, u * 1.2 - 0.2) * PI), breath = sin(time * 1.6) * 0.025;
  for (const g of wings) { const q = g.userData, s = q.s, B = q.B, R = q.R ||= dirs(q.D), sh = q.shut; if (sh) { const c = f > 0.55 || (e < 0.3 && !U.air); q.k = (q.k ?? +c) + ((c ? 1 : 0) - (q.k ?? +c)) * min(1, dt * 9); sh.visible = q.k > 0.5; q.open.visible = !sh.visible; if (sh.visible) { const m = max(1, 1.25 * G / g.scale.x); /* 아기 새의 작은 날개가 털에 묻히지 않게 */ sh.scale.setScalar(ss(0.3, 1, q.k) * m); sh.position.x = s * (0.02 + (m - 1) * 0.16); g.rotation.set(sin(time * 2) * 0.02, s * -0.1, s * 0.09); continue; } q.open.scale.setScalar(max(0.01, 1 - ss(0.1, 0.5, q.k) * 0.55)); g.rotation.set(0, 0, 0); }
    else if (q.wk > 1.2) g.scale.setScalar((q.base ||= g.scale.x) * lp(1, max(0.5, 1.1 / q.wk), ss(0.2, 1, f))); // 큰 날개는 접을 때 작게 말아 탄 사람과 화면을 가리지 않는다
    const c = min(1, f + up * A * (q.bird ? 0.42 : 0.34)), y1 = (FOLD.h - R.h), y2 = (FOLD.f - R.f), k1 = lp(c * 0.55, c, f), rest = lp(0.16, 0.06, A) + breath; // c 접힌 정도
    B[1].rotation.set(-sp * 0.34 * A * (1 - f) + f * 0.1, s * (y1 * k1 + sp * 0.12 * A), s * (el * 0.92 * A + rest * (1 - f) + f * (q.bird ? 0.1 : 0.36)));
    B[2].rotation.set(0, s * (y2 * c - y1 * k1), s * (late * 0.16 * A - up * A * 0.3 + f * 0.16));
    B[3].rotation.set(-late * 0.2 * A, s * (-y2 * c), s * (-late * 0.2 * A - up * A * 0.34 - f * 0.85));
    for (let i = 0; i < 4; i++) { const cl = lp(up * A * 0.2, 1, f), bend = -late * A * [0.2, 0.17, 0.13, 0.08][i] * (dn ? 1.25 : 1) + (1 - A) * 0.03 * (1 - f); B[4 + i].rotation.set(0, s * (FOLD.g[i] - R.g[i]) * cl, s * bend * 0.8); B[8 + i].rotation.set(0, s * f * 0.06, s * bend * 1.5); }
  }
  return -el * A * 0.075 * G; // 몸은 내려칠 때 떠오르고 올릴 때 가라앉는다
}
