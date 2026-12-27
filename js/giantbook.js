// 거대 생물의 숫자표: 하늘 고래와 숲 거북의 길, 몸의 높이, 상. 화면과 관계없는 계산만 둔다. 균형 조정은 여기
import { topAt, waterAt } from './land.js';
const { sin, cos, abs, hypot, PI, max, min } = Math, TAU = PI * 2, lerp = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => min(b, max(a, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// v 빠르기(초당 m), near 등의 풀과 나무를 그리는 거리, friend 친해지는 데 드는 횟수
export const WH = { v: 3.5, len: 48, near: 62, friend: 3, call: 20, wait: 14, up: 62, see: 60, song: [9, 20], fish: [22, 23] }, TU = { v: 0.8, R: 12, near: 62, friend: 3, berry: 5, sleep: -2.35, wake: 6, x: -10, z: -145, a: 38, b: 20, rock: 3 };

// ---------- 하늘 고래의 길 ---------- [x, 등의 높이, z]. 벚꽃 바람탑과 용의 봉우리 곁을 지난다. 닫힌 곡선
const WP = [[112, 23.5, 118], [92, 23.5, 88], [66, 27, 72], [32, 35, 76], [-8, 44, 94], [-52, 54, 102], [-92, 63, 80], [-102, 72, 38], [-78, 80, 0], [-48, 84.5, -30], [-24, 84.5, -66], [12, 82, -92], [54, 76, -90], [100, 69, -66], [150, 61, -48], [198, 53, -16], [218, 45, 36], [204, 37, 90], [170, 28, 130], [136, 24, 138]];
const cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), bsp = (a, b, c, d, t) => ((1 - t) ** 3 * a + (3 * t * t * t - 6 * t * t + 4) * b + (-3 * t * t * t + 3 * t * t + 3 * t + 1) * c + t * t * t * d) / 6 /* 점 곁을 부드럽게 지난다 */, W = i => WP[(i % WP.length + WP.length) % WP.length];
const TAB = []; let LEN = 0; { let p = null; for (let i = 0; i < WP.length; i++) for (let k = 0; k < 24; k++) { const t = k / 24, q = [0, 1, 2].map(j => bsp(W(i - 1)[j], W(i)[j], W(i + 1)[j], W(i + 2)[j], t)); if (p) LEN += hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); TAB.push([LEN, ...q]); p = q; } const q = TAB[0]; LEN += hypot(q[1] - p[0], q[2] - p[1], q[3] - p[2]); TAB.push([LEN, q[1], q[2], q[3]]); }
export const WLEN = LEN;
// 길 위의 자리: s 는 걸어온 길이(m)
export function whaleAt(s, o = {}) { s = (s % LEN + LEN) % LEN; let a = 0, b = TAB.length - 1; while (b - a > 1) { const m = a + b >> 1; TAB[m][0] <= s ? a = m : b = m; } const A = TAB[a], B = TAB[b], t = (s - A[0]) / (B[0] - A[0] || 1), dx = B[1] - A[1], dy = B[2] - A[2], dz = B[3] - A[3]; o.x = lerp(A[1], B[1], t); o.y = lerp(A[2], B[2], t); o.z = lerp(A[3], B[3], t); o.ry = Math.atan2(dx, dz); o.up = Math.atan2(dy, hypot(dx, dz)); return o; }
export const whaleNear = (x, z) => { let b = 0, bd = 1e9; for (const q of TAB) { const d = hypot(q[1] - x, q[3] - z); if (d < bd) { bd = d; b = q[0]; } } return [b, bd]; };

// ---------- 고래의 몸 ---------- 앞은 +z, 등의 가장 높은 곳이 y = 0. z 마다 [반폭, 등 높이, 배 높이]
const WB = [[24, 0.5, -4.6, -5.4], [22.6, 3.1, -2.9, -7.0], [19.5, 5.0, -1.45, -8.3], [15, 6.3, -0.5, -9.2], [9, 7.0, -0.08, -9.5], [2, 7.0, 0, -9.2], [-5, 6.3, -0.12, -8.2], [-11, 4.9, -0.75, -6.8], [-16, 3.2, -1.7, -5.3], [-20, 1.8, -2.6, -4.3], [-23, 1.05, -3.05, -3.95]];
export function ringW(z) { z = cl(z, -23, 24); let i = 0; while (i < WB.length - 2 && z < WB[i + 1][0]) i++; const g = j => WB[cl(j, 0, WB.length - 1)], t = (z - WB[i][0]) / (WB[i + 1][0] - WB[i][0]); return [1, 2, 3].map(j => cat(g(i - 1)[j], g(i)[j], g(i + 1)[j], g(i + 2)[j], t)); } // [반폭, 등, 배]
// 등은 조금 납작해서 걸을 수 있다. 자기 자리 기준의 높이. 등이 아니면 null
export const BACK = { z0: -15, z1: 20.5, p: 3.2 };
export const crossW = (z, x) => { const [w, t, b] = ringW(z), m = lerp(t, b, 0.5), k = min(1, abs(x) / w); return m + (t - m) * (1 - k ** BACK.p) ** (1 / 2.1); };
// 등 위의 것: 풀밭, 샘, 나무 둘, 고래 꽃, 앉아서 섬을 보는 자리
export const LAWN = { z: 3, a: 11.5, b: 4.7 }, POOL = { x: -1.9, z: 7.6, r: 1.35 }, WTREE = [[2.5, -2.6, 0.72, 0.4], [-2.5, -5.2, 0.6, 2.2]], BLOOM = { x: 1.8, z: 10.6 }, SEAT = { x: 0, z: 15.4 };
export const whaleTop = (x, z) => { if (z < BACK.z0 || z > BACK.z1) return null; const w = ringW(z)[0]; return abs(x) > w * 0.95 ? null : crossW(z, x); };

// ---------- 숲 거북 ---------- 단풍 들판의 타원 길을 걷는다. y 는 등딱지 가장자리가 땅에서 얼마나 높은가
export const TLEN = (() => { let l = 0, p = null; for (let i = 0; i <= 240; i++) { const a = i / 240 * TAU, q = [cos(a) * TU.b, sin(a) * TU.a]; if (p) l += hypot(q[0] - p[0], q[1] - p[1]); p = q; } return l; })();
const TT = (() => { const o = [[0, 0]]; let l = 0, p = [TU.b, 0]; for (let i = 1; i <= 360; i++) { const a = i / 360 * TAU, q = [cos(a) * TU.b, sin(a) * TU.a]; l += hypot(q[0] - p[0], q[1] - p[1]); o.push([l, a]); p = q; } return o; })();
export function turtleAt(s, o = {}) { s = (s % TLEN + TLEN) % TLEN; let i = 0, j = TT.length - 1; while (j - i > 1) { const m = i + j >> 1; TT[m][0] <= s ? i = m : j = m; } const a = lerp(TT[i][1], TT[j][1], (s - TT[i][0]) / (TT[j][0] - TT[i][0] || 1)); o.x = TU.x + cos(a) * TU.b; o.z = TU.z + sin(a) * TU.a; o.ry = Math.atan2(-sin(a) * TU.b, cos(a) * TU.a); return o; }
export const TBED = TLEN * 0.5; // 처음 자는 자리: 길의 서쪽, 협곡 어귀
// 몸이 놓이는 높이: 네 발 자리의 평균. 기울기도 함께
export function groundT(x, z, ry, o = {}) { const s = sin(ry), c = cos(ry), h = (f, r) => { const X = x + s * f + c * r, Z = z + c * f - s * r; return max(topAt(X, Z), waterAt(X, Z) - 0.8); }, F = (h(7.5, 6.5) + h(7.5, -6.5)) / 2, B = (h(-7.5, 6.5) + h(-7.5, -6.5)) / 2, R = (h(7.5, 6.5) + h(-7.5, 6.5)) / 2, L = (h(7.5, -6.5) + h(-7.5, -6.5)) / 2; o.y = (F + B) / 2 * 0.7 + h(0, 0) * 0.3; o.up = Math.atan2(F - B, 15) * 0.6; o.ro = Math.atan2(R - L, 13) * 0.6; return o; }
// 등딱지: 반지름 12, 가운데로 갈수록 높다. 뒤쪽은 꼬리로 이어지는 오르막
export const RIM = 2.5, DOME = 4.4, SPA = { x: -2, z: -1, r: 2.4, y: 6.3 }, PERCH = { x: 4.6, z: 4.4 }, FRUIT = { x: 3.4, z: -3.6 }, ROCKS = [[0.5, 6.6], [-6.4, 3.4], [5.9, -4.8]];
export const dome = r => RIM + DOME * (1 - (min(1, r / TU.R)) ** 2.3);
export const ramp = z => lerp(0.05, dome(TU.R - 1.4), sm(-20.5, -10.6, z)); // 꼬리 오르막의 높이
export function turtleTop(x, z) { const r = hypot(x, z); let h = null; if (r < TU.R) { h = dome(r); const q = hypot(x - SPA.x, z - SPA.z); if (q < SPA.r + 0.6) h = lerp(SPA.y - 0.42, h, sm(SPA.r * 0.7, SPA.r + 0.6, q)); } const w = lerp(1.05, 2.6, sm(-20.5, -11, z)); if (z < -8 && z > -20.6 && abs(x) < w) h = max(h ?? -9, ramp(z)); return h; }
// 지금 거북이 자는가: 밤에는 잔다
export const asleep = clock => clock >= 306 || clock < 8;
// 고래가 나오는 날씨
export const flies = k => ['clear', 'cloud', 'petal', 'star', 'fog', 'snow'].includes(k);
export const FEEL = [[0.6, '작은 친구가 코끝에 올라갑니다'], [1.6, '커다란 코로 살며시 밀어 줍니다'], [3.2, '눈을 맞추고 고개를 끄덕입니다'], [99, '이마를 맞대고 한참 가만히 있습니다']];
