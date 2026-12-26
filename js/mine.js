// 광산 속 모양. 화면과 관계없는 순수 계산만 둔다.
// 산의 땅 높이는 그대로 두고 그 아래에 굴을 따로 둔다. 주인공이 굴에 있는 동안만 land.js 의 heightAt 이 굴 바닥을 돌려준다.
// 자리 표시: w 는 입구에서 오른쪽, d 는 입구에서 안쪽으로 몇 m 인지. y 는 진짜 높이.
import { topAt, noise, ss, setUnder } from './land.js';
const R = 3.15, TOP = 4.4, hyp = Math.hypot; // 굴 반폭, 굴 높이
// path 굴이 지나는 길, halls 채굴장 [w, d, 반폭, 반길이, 높이], fall 바닥이 내려가는 깊이, cut 산의 땅을 잘라 내기 시작하는 곳(보통 -0.35), end 다 내려간 곳
export const mines = [
  { x: -1, z: 155, ry: 3.14, n: '달빛 광산', k: 'emerald', fall: 2.6, end: 17, path: [[0, -6], [0, 0], [0, 6], [4.5, 9.5], [8.8, 13], [8.4, 17.5], [3, 23]], halls: [[0, 27, 10, 9.5, 8]], ore: { stone: 4, emerald: 7 } },
  { x: -156, z: 104, ry: 1.96, n: '고원 광산', k: 'iron', fall: 2.4, end: 14, path: [[0, -6], [0, 0], [0, 4.5], [-4.5, 8], [-8.6, 11.5], [-7.5, 15], [-3, 18.5]], halls: [[1, 21, 8, 6.8, 6.6]], ore: { stone: 4, emerald: 2, iron: 6 } },
  { x: 130, z: 56, ry: 5.5, n: '벚꽃 광산', cut: -1.5, k: 'gold', fall: 4.4, end: 18, path: [[0, -6], [0, 0], [0, 6], [4.5, 9.5], [8.8, 13], [8, 17.5], [2, 23]], halls: [[-1, 27.5, 10.5, 9.5, 8.2]], ore: { stone: 4, iron: 3, gold: 4 } },
  { x: -98, z: -126, ry: 3.53, n: '협곡 광산', k: 'dia', fall: 2.8, end: 17, path: [[0, -6], [0, 0], [0, 6.5], [-3.4, 11], [-7.8, 14.5], [-7.4, 19], [-1, 22.5], [3, 26.5]], halls: [[-7.5, 18.5, 5.4, 4.8, 5.6], [5, 30, 9.5, 8, 8]], ore: { stone: 4, iron: 2, gold: 3, dia: 3 } },
  { x: 42, z: -56, ry: 2.75, n: '눈꽃 광산', k: 'dia', fall: 3.6, end: 18, path: [[0, -6], [0, 0], [0, 6.5], [4.6, 10], [8.8, 13.5], [8, 18], [3, 23.5]], halls: [[0, 28, 10.5, 9.5, 9]], ore: { stone: 4, gold: 3, dia: 4 } },
];
export const toW = (m, w, d) => [m.x - m.s * d + m.c * w, m.z - m.c * d - m.s * w], toL = (m, x, z) => { const X = x - m.x, Z = z - m.z; return [X * m.c - Z * m.s, -(X * m.s + Z * m.c)]; };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; }, smax = (a, b, k) => -smin(-a, -b, k);
const cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
// 길 한가운데까지의 거리
export function pathD(m, w, d) { let q = 99; const P = m.pts; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], x = b[0] - a[0], y = b[1] - a[1], t = Math.min(1, Math.max(0, ((w - a[0]) * x + (d - a[1]) * y) / (x * x + y * y))); q = Math.min(q, hyp(w - a[0] - x * t, d - a[1] - y * t)); } return q; }
const hallD = (m, h, w, d) => { const x = (w - h[0]) / h[2], y = (d - h[1]) / h[3], l = hyp(x, y) || 1e-4; return (l - 1) * Math.min(h[2], h[3]) + (noise(x / l * 1.7 + m.id * 7 + 9, y / l * 1.7 + 9) - 0.5) * 2.4 * Math.min(1, l); };
// 벽까지의 거리(안쪽이 음수)
export function wallD(m, w, d) { let a = pathD(m, w, d) - R; for (const h of m.halls) a = smin(a, hallD(m, h, w, d), 2.4); return a; }
export const topH = (m, w, d) => { let t = TOP; for (const h of m.halls) t = Math.max(t, TOP + (h[4] - TOP) * ss(0, 5, -hallD(m, h, w, d))); return t; };
export const floorY = (m, w, d) => { const e = ss(m.cut + 0.35, 3, d), i = Math.min(7.999, Math.max(0, w + 4)), j = i | 0; return (m.lip[j] + (m.lip[j + 1] - m.lip[j]) * (i - j)) * (1 - e) + (m.y + (noise(w * 0.5 + 40, d * 0.5 + 40) - 0.5) * 0.16) * e - m.fall * ss(2, m.end, d); };
// 빈 곳이면 음수, 바위 속이면 양수
export const voidD = (m, w, y, d, a = wallD(m, w, d), f = floorY(m, w, d), t = topH(m, w, d)) => smax(smax(a, y - f - t, 1.8), f - y, 0.3);
mines.forEach((m, i) => {
  m.id = m.b = i; m.cut ??= -0.35; m.s = Math.sin(m.ry); m.c = Math.cos(m.ry); m.y = topAt(m.x, m.z); m.lip = Array.from({ length: 9 }, (_, k) => topAt(...toW(m, k - 4, m.cut)));
  const p = m.path, P = m.pts = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let s = 0; s < 6; s++) P.push([cat(a[0], b[0], c[0], d[0], s / 6), cat(a[1], b[1], c[1], d[1], s / 6)]); } P.push(p[p.length - 1]);
  m.D = Math.max(...m.halls.map(h => h[1] + h[3])) + 3; m.W = [Math.min(...m.halls.map(h => h[0] - h[2])) - 4.5, Math.max(...m.halls.map(h => h[0] + h[2])) + 4.5]; m.W[0] = Math.min(m.W[0], ...m.path.map(p => p[0] - R - 3)); m.W[1] = Math.max(m.W[1], ...m.path.map(p => p[0] + R + 3)); m.ground = (w, d) => topAt(...toW(m, w, d));
  // 길을 따라 일정한 간격으로 자리를 센다: [w, d, 나아가는 쪽 dw, dd]
  m.walk = gap => { const o = []; let l = 0; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], q = hyp(b[0] - a[0], b[1] - a[1]); while (l < q) { const t = l / q; o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / q, (b[1] - a[1]) / q]); l += gap; } l -= q; } return o; };
  const H = m.halls[m.halls.length - 1], inHall = (w, d) => m.halls.some(h => hallD(m, h, w, d) < 0.5), at = (w, d) => ({ w, d, y: floorY(m, w, d) });
  // 벽 쪽 자리: 채굴장 한가운데서 a 쪽으로 가다가 벽에서 g 만큼 떨어진 곳
  const side = (h, a, g) => { let r = 1; while (r < 16 && wallD(m, h[0] + Math.sin(a) * r, h[1] + Math.cos(a) * r) < -g) r += 0.1; return at(h[0] + Math.sin(a) * r, h[1] + Math.cos(a) * r); };
  // 버팀목과 등불: 굴에는 버팀목마다, 채굴장에는 벽 둘레에
  m.frames = m.walk(3.6).filter(q => q[1] > 1.2 && !inHall(q[0], q[1])); m.lamps = m.frames.map((q, i) => { const k = i % 2 ? 1 : -1, w = q[0] + q[3] * 1.75 * k, d = q[1] - q[2] * 1.75 * k; return { ...at(w, d), h: 2.75, hang: 1 }; });
  // 굴에서 채굴장으로 들어오는 쪽을 비우고 둘레에 광석, 등불, 물건을 번갈아 놓는다
  const Q = m.walk(0.5), en = Q.find(q => hallD(m, H, q[0], q[1]) < 0) || Q[Q.length - 1], a0 = Math.atan2(en[0] - H[0], en[1] - H[1]); m.en = en;
  const plan = ['ore', 'lamp', 'ore', 'prop', 'ore', 'ore', 'lamp', 'ore', 'gem', 'ore', 'lamp', 'ore', 'ore', 'prop', 'ore', 'lamp', 'ore']; m.props = []; const O = [];
  plan.forEach((k, i) => { const a = a0 + 0.62 + (Math.PI * 2 - 1.24) * (i + 0.5) / plan.length; if (k === 'ore') O.push(side(H, a, 1.45)); else if (k === 'lamp') m.lamps.push({ ...side(H, a, 1.0), h: 2.3 }); else m.props.push({ ...side(H, a, k === 'gem' ? 1.3 : 1.7), k, a }); });
  // 작은 방과 굴 벽에도 몇 개
  if (m.halls.length > 1) { const h = m.halls[0]; O.push(side(h, -2.0, 1.4), side(h, -1.0, 1.4)); m.lamps.push({ ...side(h, -1.5, 0.9), h: 2.3 }); }
  for (const [t, k] of [[7.5, 1], [11.5, -1]]) { const q = Q.find(q => q[1] >= t); if (q && hallD(m, H, q[0], q[1]) > 1.5) O.push(at(q[0] + q[3] * 2.25 * k, q[1] - q[2] * 2.25 * k)); }
  // 입구에서 먼 자리일수록 좋은 광석
  const kinds = Object.entries(m.ore).flatMap(([k, n]) => Array(n).fill(k)); O.sort((a, b) => hyp(a.w, a.d) - hyp(b.w, b.d)); while (O.length > kinds.length) O.splice(3, 1); m.spots = O.map((o, i) => ({ ...o, ore: kinds[i] })); m.rocks = [...m.spots, ...m.props.filter(p => p.k === 'gem')];
});
// 입구 앞마당: 풀 대신 흙길. 0 이면 풀밭, 1 이면 흙
export const yard = (x, z) => { for (const m of mines) { if (Math.abs(x - m.x) > 14 || Math.abs(z - m.z) > 14) continue; const [w, d] = toL(m, x, z), q = Math.max(Math.abs(w) - 3.2, d - 5, -6 - d); return 1 - ss(0, 2.6, q); } return 0; };

// ---------- 지금 주인공이 있는 굴 ----------
export const M = { m: null, d: -99, k: 0, deep: false }; // m 굴(입구 앞마당 포함), d 들어온 깊이, k 어두운 정도 0~1, deep 바깥이 전혀 보이지 않음
const under = (x, z) => { const m = M.m, [w, d] = toL(m, x, z); if (d > m.cut && d < m.D && wallD(m, w, d) < 1.6) return floorY(m, w, d); };
const set = m => { if (m !== M.m) { M.m = m; setUnder(m ? under : null); } };
export const inMine = () => !!M.m && M.d > M.m.cut;
// 매 순간 부른다. 옆이나 위에서는 들어갈 수 없고 입구로만 드나든다. force 는 이어하기처럼 바로 놓을 때
export function track(x, y, z, force) {
  let r = null, D = -99; for (const m of mines) { if (Math.abs(x - m.x) > 46 || Math.abs(z - m.z) > 46) continue; const [w, d] = toL(m, x, z); if (d < m.cut ? d > -9 && Math.abs(w) < 7 && Math.abs(y - m.y) < 4 : d < m.D && (M.m === m || d < 0.9 || force) && wallD(m, w, d) < 1 && y < floorY(m, w, d) + topH(m, w, d) + 0.5) { r = m; D = d; } }
  set(r); M.d = D; M.k = r ? ss(1, 11, D) : 0; if (!r) M.deep = false; return r;
}
export const leave = () => { set(null); M.d = -99; M.k = 0; M.deep = false; };
// 벽 안쪽으로 밀어 넣는다. r 은 몸의 반지름
export function hold(x, z, r) { const m = M.m; if (!m) return [x, z]; let [w, d] = toL(m, x, z); if (d < m.cut - 0.25 || d > m.D + 2) return [x, z]; for (let i = 0; i < 3; i++) { const a = wallD(m, w, d); if (a < -r || a > 2.2) break; const e = 0.12, gx = wallD(m, w + e, d) - wallD(m, w - e, d), gy = wallD(m, w, d + e) - wallD(m, w, d - e), l = hyp(gx, gy) || 1; w -= gx / l * (a + r + 0.01); d -= gy / l * (a + r + 0.01); } return toW(m, w, d); }
// 카메라가 있을 수 있는 곳인가. 입구 앞이면 undefined
export function camOk(x, y, z, r = 0.3) { const m = M.m; if (!m) return; const [w, d] = toL(m, x, z); if (d < m.cut - 0.35 || d > m.D + 1) return; const a = wallD(m, w, d); if (a > 1.6 && d < 1) return; return voidD(m, w, y, d, a) < -r; }
export const ceilAt = (x, z) => { const [w, d] = toL(M.m, x, z); return floorY(M.m, w, d) + topH(M.m, w, d) - 0.5 * ss(-2.4, -0.4, wallD(M.m, w, d)); };
// 이 자리에서 입구가 보이는가(보이지 않으면 바깥을 그리지 않는다). fx, fz 보는 쪽, hv 화면 반각
export function seesOut(x, z, fx, fz, hv = 9) { const m = M.m; if (!m) return true; const [w, d] = toL(m, x, z); if (d < 3) return true; const face = Math.atan2(fx * m.c - fz * m.s, -(fx * m.s + fz * m.c)); for (let i = -2; i <= 2; i++) { const e = Math.atan2(i * 1.6 - w, -d) - face; let ok = hv > 8 || Math.abs(Math.atan2(Math.sin(e), Math.cos(e))) < hv; for (let t = 0.04; t < 1 && ok; t += 0.04) if (wallD(m, w + (i * 1.6 - w) * t, d - d * t) > 0.6) ok = false; if (ok) return true; } return false; }
// 입구 바위에 덮인 자리인가(산을 기어오를 때 바위 속으로 들어가지 않게)
export const covered = (x, z) => mines.some(m => { if (Math.abs(x - m.x) > 12 || Math.abs(z - m.z) > 12) return false; const [w, d] = toL(m, x, z); return d > m.cut - 0.3 && d < 6 && Math.abs(w) < 6 && topAt(x, z) < m.y + 5.6; });
